import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { ymd, parseYmd } from '../../../common/utils/dates.js';
import { examResult } from '../exams/exam-math.js';
import { calendarMonths, finalGrade, percentage, semesterTotals, tahfizhLevel } from './grade-math.js';
import type { GradeQueryDto, SaveGradeDto } from './grades.dto.js';

@Injectable()
export class TahfizhGradesService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}
  private check(access: Access, write = false) {
    if (!access.scopeFor(write ? 'tahfizh.grade.manage' : 'tahfizh.grade.read').all)
      throw new ForbiddenException('Rekap nilai memerlukan izin tingkat sekolah');
  }
  async options(access: Access) {
    this.check(access);
    const schoolId = access.schoolId;
    const [years, groups] = await Promise.all([
      this.prisma.academicYear.findMany({ where: { schoolId }, orderBy: { startDate: 'desc' }, select: {
        id: true, name: true, isActive: true, terms: { where: { schoolId }, orderBy: { startDate: 'asc' }, select: { id: true, name: true, startDate: true, endDate: true } },
      } }),
      this.prisma.tahfizhHalaqah.findMany({ where: { schoolId }, orderBy: [{ isActive: 'desc' }, { name: 'asc' }], select: {
        id: true, name: true, isActive: true, musyrif: { select: { name: true } },
        members: { where: { schoolId, student: { schoolId, status: 'ACTIVE' } }, select: { student: { select: { id: true, name: true, nis: true } } } },
      } }),
    ]);
    return { years, groups: groups.map(({ members, ...group }) => ({
      ...group, students: members.map((m) => m.student).sort((a,b) => a.name.localeCompare(b.name,'id')),
    })) };
  }
  // Only saved snapshots are used; old reports work independently of current membership.
  async reports(access: Access, termId: string) {
    this.check(access);
    const schoolId = access.schoolId;
    const term = await this.prisma.term.findFirst({ where: { id: termId, schoolId }, select: { id: true } });
    if (!term) throw new NotFoundException('Semester tidak ditemukan');
    const rows = await this.prisma.tahfizhSemesterGrade.findMany({
      where: { schoolId, termId },
      select: { id: true, snapshot: true, updatedAt: true },
    });
    const reports = rows.map((row) => {
      // The snapshot is written exclusively by save(), not supplied by the client.
      const s = row.snapshot as unknown as {
        student: { id: string; name: string; nis: string | null };
        halaqah: { id: string; name: string; musyrif: { name: string } };
        result: { score: number; grade: string };
      };
      return { id: row.id, student: s.student, halaqah: s.halaqah, result: s.result, savedAt: row.updatedAt.toISOString() };
    });
    return { reports: reports.sort((a,b) => a.student.name.localeCompare(b.student.name,'id')) };
  }
  async report(access: Access, id: string) {
    this.check(access);
    const schoolId = access.schoolId;
    const row = await this.prisma.tahfizhSemesterGrade.findFirst({
      where: { id, schoolId }, select: { id: true, snapshot: true, updatedAt: true, school: { select: { name: true } } },
    });
    if (!row) throw new NotFoundException('Rapor Tahfizh tidak ditemukan');
    return { id: row.id, snapshot: row.snapshot, savedAt: row.updatedAt.toISOString(), schoolName: row.school.name };
  }

  // The report uses whole calendar months because weekly recaps and targets are month-based.
  private async source(tx: Prisma.TransactionClient, schoolId: string, studentId: string, termId: string, halaqahId: string) {
    const term = await tx.term.findFirst({ where: { id: termId, schoolId }, include: { academicYear: { select: { id: true, name: true } } } });
    if (!term) throw new NotFoundException('Semester tidak ditemukan');
    const member = await tx.tahfizhMembership.findFirst({ where: {
      schoolId, studentId, halaqahId, student: { schoolId, status: 'ACTIVE' }, halaqah: { schoolId, isActive: true },
    }, select: { student: { select: { id: true, name: true, nis: true, nisn: true } }, halaqah: { select: { id: true, name: true, musyrif: { select: { name: true } } } } } });
    if (!member) throw new NotFoundException('Santri bukan anggota aktif halaqah ini');
    const months = calendarMonths(term.startDate, term.endDate);
    if (!months.length || months.length > 12) throw new BadRequestException('Rentang semester tidak valid');
    const first = parseYmd(months[0] + '-01');
    const endExclusive = parseYmd(months[months.length-1] + '-01');
    endExclusive.setUTCMonth(endExclusive.getUTCMonth()+1);
    const [targets, weeks, baseline, cumulative, scores] = await Promise.all([
      tx.tahfizhMonthlyTarget.findMany({ where: { schoolId, studentId, month: { gte: first, lt: endExclusive } } }),
      tx.tahfizhWeeklyRecap.findMany({ where: { schoolId, studentId, periodStart: { gte: first, lt: endExclusive } } }),
      tx.tahfizhBaseline.findUnique({ where: { schoolId_studentId: { schoolId, studentId } } }),
      tx.tahfizhWeeklyRecap.aggregate({ where: { schoolId, studentId, periodStart: { lt: endExclusive } }, _sum: { achievedBlocks: true } }),
      tx.tahfizhExamScore.findMany({ where: { schoolId, studentId }, select: { page: true, score: true } }),
    ]);
    const monthly = months.map((month) => {
      const target = targets.find((t) => ymd(t.month).slice(0,7) === month)?.targetBlocks ?? null;
      const records = weeks.filter((w) => ymd(w.periodStart).slice(0,7) === month);
      const achieved = records.length ? records.reduce((s,w) => s+w.achievedBlocks,0) : null;
      const present = records.length ? records.reduce((s,w) => s+w.present,0) : null;
      const absent = records.length ? records.reduce((s,w) => s+w.absent,0) : null;
      return { month, target, achieved, present, absent, weeks: records.length,
        achievement: achieved !== null && target !== null ? percentage(achieved,target) : null,
        attendance: present !== null && absent !== null ? percentage(present,present+absent) : null,
      };
    });
    const totals = semesterTotals(monthly);
    const exam = examResult(1,scores);
    return {
      student: member.student, halaqah: member.halaqah,
      term: { id: term.id, name: term.name, year: term.academicYear.name, start: ymd(term.startDate), end: ymd(term.endDate) },
      monthly, totals, totalBlocks: baseline && baseline.startMonth < endExclusive ? baseline.initialBlocks + (cumulative._sum.achievedBlocks ?? 0) : null,
      fluency: exam.overall.average, testedPages: exam.overall.count, juzSummaries: exam.juzSummaries,
    };
  }
  async read(access: Access, query: GradeQueryDto) {
    this.check(access);
    const schoolId = access.schoolId;
    const source = await this.source(this.prisma,schoolId,query.studentId,query.termId,query.halaqahId);
    const saved = await this.prisma.tahfizhSemesterGrade.findUnique({ where: { schoolId_studentId_termId: { schoolId, studentId: query.studentId, termId: query.termId } } });
    return { source, saved: saved ? { snapshot: saved.snapshot, version: saved.updatedAt.toISOString() } : null };
  }
  async save(access: Access, studentId: string, dto: SaveGradeDto) {
    this.check(access,true);
    const schoolId = access.schoolId;
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM schools WHERE id = ${schoolId}::uuid FOR UPDATE`;
      const source = await this.source(tx,schoolId,studentId,dto.termId,dto.halaqahId);
      const where = { schoolId_studentId_termId: { schoolId,studentId,termId:dto.termId } };
      const before = await tx.tahfizhSemesterGrade.findUnique({ where });
      if ((before?.updatedAt.toISOString() ?? null) !== dto.previousVersion)
        throw new ConflictException('Rekap nilai telah berubah. Muat ulang sebelum menyimpan.');
      const manual = { tajwid:dto.tajwid,akhlak:dto.akhlak,adab:dto.adab,seriousness:dto.seriousness };
      const result = finalGrade([source.totals.achievement,source.totals.effort,source.fluency,manual.tajwid,manual.akhlak,manual.adab,manual.seriousness]);
      if (!result) throw new BadRequestException('Lengkapi data capaian, kehadiran, dan ujian sebelum menyimpan nilai semester');
      const snapshot = { ...source, manual, level:tahfizhLevel(source.totalBlocks), note:dto.note?.trim() ?? '', result };
      const after = await tx.tahfizhSemesterGrade.upsert({ where,
        create: { schoolId,studentId,termId:dto.termId,snapshot },
        update: { snapshot },
      });
      await this.audit.logAccess(tx,access,{action:'tahfizh.grade.save',entity:'tahfizh_semester_grade',entityId:after.id,before,after});
      return { source, saved: { snapshot: after.snapshot, version: after.updatedAt.toISOString() } };
    }, { timeout: 15000 });
  }
}
