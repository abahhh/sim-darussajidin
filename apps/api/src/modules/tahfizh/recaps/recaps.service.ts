import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { parseYmd, todayIn, ymd } from '../../../common/utils/dates.js';
import { attendancePercent, monthPeriods, percent } from './period.js';
import type { RecapQueryDto, RecapTargetDto, SaveRecapDto } from './recaps.dto.js';

const studentSelect = { id: true, name: true, nis: true } as const;

@Injectable()
export class TahfizhRecapsService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}
  private check(access: Access, write = false) {
    if (!access.scopeFor(write ? 'tahfizh.recap.manage' : 'tahfizh.recap.read').all)
      throw new ForbiddenException('Rekap tahfizh memerlukan izin tingkat sekolah');
  }
  private async today(schoolId: string) {
    const school = await this.prisma.school.findUniqueOrThrow({ where: { id: schoolId }, select: { timezone: true } });
    return todayIn(school.timezone);
  }
  async options(access: Access, monthChoice?: string) {
    this.check(access);
    const today = await this.today(access.schoolId);
    const month = monthChoice ?? today.slice(0, 7);
    const periods = monthPeriods(month);
    const groups = await this.prisma.tahfizhHalaqah.findMany({
      where: { schoolId: access.schoolId },
      select: { id: true, name: true, isActive: true, musyrif: { select: { name: true } } },
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    });
    return { today, month, periods, groups };
  }
  // Dashboard uses the current active roster. All monthly recaps follow the student even after a transfer.
  async dashboard(access: Access, monthChoice?: string) {
    this.check(access);
    const schoolId = access.schoolId;
    const today = await this.today(schoolId);
    const month = monthChoice ?? today.slice(0, 7);
    const periods = monthPeriods(month).filter((p) => p.start <= today);
    if (periods.length === 0) throw new BadRequestException('Bulan belum dimulai');
    const latest = periods[periods.length - 1]!;
    const start = parseYmd(month + '-01');
    const until = parseYmd(latest.start);
    const [groups, members] = await Promise.all([
      this.prisma.tahfizhHalaqah.findMany({
        where: { schoolId, isActive: true },
        select: { id: true, name: true, musyrif: { select: { name: true } } },
        orderBy: { name: 'asc' },
      }),
      this.prisma.tahfizhMembership.findMany({
        where: { schoolId, halaqah: { schoolId, isActive: true }, student: { schoolId, status: 'ACTIVE' } },
        select: { halaqahId: true, student: { select: studentSelect } },
      }),
    ]);
    const studentIds = members.map((m) => m.student.id);
    const [baselines, targets, monthly, lifetime, latestRecaps] = await Promise.all([
      this.prisma.tahfizhBaseline.findMany({ where: { schoolId, studentId: { in: studentIds } } }),
      this.prisma.tahfizhMonthlyTarget.findMany({ where: { schoolId, studentId: { in: studentIds }, month: start } }),
      this.prisma.tahfizhWeeklyRecap.groupBy({ by: ['studentId'], where: { schoolId, studentId: { in: studentIds }, periodStart: { gte: start, lte: until } }, _sum: { present: true, absent: true, baid: true, qarib: true, ziyadah: true, achievedBlocks: true }, _count: { _all: true } }),
      this.prisma.tahfizhWeeklyRecap.groupBy({ by: ['studentId'], where: { schoolId, studentId: { in: studentIds }, periodStart: { lte: until } }, _sum: { achievedBlocks: true } }),
      this.prisma.tahfizhWeeklyRecap.findMany({ where: { schoolId, studentId: { in: studentIds }, periodStart: until }, select: { studentId: true } }),
    ]);
    const baselineById = new Map(baselines.map((r) => [r.studentId, r]));
    const targetById = new Map(targets.map((r) => [r.studentId, r.targetBlocks]));
    const monthById = new Map(monthly.map((r) => [r.studentId, r]));
    const totalById = new Map(lifetime.map((r) => [r.studentId, r._sum.achievedBlocks ?? 0]));
    const latestIds = new Set(latestRecaps.map((r) => r.studentId));
    return { today, month, latest, weekCount: periods.length, groups, students: members.map(({ student, halaqahId }) => {
      const baseline = baselineById.get(student.id);
      const applicable = !!baseline && baseline.startMonth <= start;
      const target = targetById.get(student.id) ?? null;
      const recap = monthById.get(student.id);
      const achieved = recap ? recap._sum.achievedBlocks ?? 0 : null;
      const present = recap?._sum.present ?? 0;
      const absent = recap?._sum.absent ?? 0;
      return {
        student, halaqahId, target, achieved, present, absent,
        baid: recap?._sum.baid ?? 0, qarib: recap?._sum.qarib ?? 0, ziyadah: recap?._sum.ziyadah ?? 0,
        weeks: recap?._count._all ?? 0, latestRecorded: latestIds.has(student.id),
        totalBlocks: baseline && applicable ? baseline.initialBlocks + (totalById.get(student.id) ?? 0) : null,
        attendance: attendancePercent(present, absent),
        achievement: applicable && target !== null && achieved !== null ? percent(achieved, target) : null,
      };
    }).sort((a, b) => a.student.name.localeCompare(b.student.name, 'id')) };
  }
  private period(month: string, week: number) {
    const period = monthPeriods(month)[week - 1];
    if (!period) throw new BadRequestException('Pekan tidak valid untuk bulan ini');
    return period;
  }
  async list(access: Access, query: RecapQueryDto) {
    this.check(access);
    const schoolId = access.schoolId;
    const today = await this.today(schoolId);
    const month = query.month ?? today.slice(0, 7);
    const period = this.period(month, query.week);
    const start = parseYmd(period.start);
    const monthStart = parseYmd(month + '-01');
    const group = await this.prisma.tahfizhHalaqah.findFirst({ where: { id: query.halaqahId, schoolId }, select: { id: true, name: true, isActive: true } });
    if (!group) throw new NotFoundException('Halaqah tidak ditemukan');
    const [members, historical] = await Promise.all([
      this.prisma.tahfizhMembership.findMany({ where: { schoolId, halaqahId: group.id, student: { schoolId, status: 'ACTIVE' } }, select: { student: { select: studentSelect } } }),
      this.prisma.tahfizhWeeklyRecap.findMany({ where: { schoolId, halaqahId: group.id, periodStart: start }, select: { student: { select: studentSelect } } }),
    ]);
    // Historical saved recaps remain visible after a student moves halaqah.
    const roster = new Map([...members, ...historical].map((r) => [r.student.id, r.student]));
    const studentIds = [...roster.keys()];
    const activeIds = new Set(members.map((m) => m.student.id));
    const [baselines, targets, weekly, monthTotals, allTotals] = await Promise.all([
      this.prisma.tahfizhBaseline.findMany({ where: { schoolId, studentId: { in: studentIds } } }),
      this.prisma.tahfizhMonthlyTarget.findMany({ where: { schoolId, studentId: { in: studentIds }, month: monthStart } }),
      this.prisma.tahfizhWeeklyRecap.findMany({ where: { schoolId, studentId: { in: studentIds }, periodStart: start }, include: { halaqah: { select: { name: true } } } }),
      this.prisma.tahfizhWeeklyRecap.groupBy({ by: ['studentId'], where: { schoolId, studentId: { in: studentIds }, periodStart: { gte: monthStart, lte: start } }, _sum: { present: true, absent: true, achievedBlocks: true } }),
      this.prisma.tahfizhWeeklyRecap.groupBy({ by: ['studentId'], where: { schoolId, studentId: { in: studentIds }, periodStart: { lte: start } }, _sum: { achievedBlocks: true } }),
    ]);
    const baselineById = new Map(baselines.map((b) => [b.studentId, b]));
    const targetById = new Map(targets.map((t) => [t.studentId, t]));
    const weeklyById = new Map(weekly.map((w) => [w.studentId, w]));
    const monthById = new Map(monthTotals.map((m) => [m.studentId, m._sum]));
    const totalById = new Map(allTotals.map((m) => [m.studentId, m._sum.achievedBlocks ?? 0]));
    return { group, month, period, rows: [...roster.values()].filter((student) => {
      const record = weeklyById.get(student.id);
      return !record || record.halaqahId === group.id;
    }).sort((a, b) => a.name.localeCompare(b.name, 'id')).map((student) => {
      const baseline = baselineById.get(student.id);
      const target = targetById.get(student.id)?.targetBlocks ?? null;
      const record = weeklyById.get(student.id);
      const monthly = monthById.get(student.id);
      const monthlyBlocks = monthly?.achievedBlocks ?? 0;
      const baselineMonth = baseline ? ymd(baseline.startMonth).slice(0, 7) : null;
      const baselineApplicable = baselineMonth !== null && baselineMonth <= month;
      const targetDisabledReason = baselineMonth && !baselineApplicable
        ? 'Bulan ini sebelum awal rekap (' + baselineMonth + ')'
        : record
          ? record.halaqahId !== group.id ? 'Rekap tersimpan pada halaqah lain' : null
          : !group.isActive ? 'Halaqah tidak aktif'
            : !activeIds.has(student.id) ? 'Santri bukan anggota aktif' : null;
      const recapDisabledReason = targetDisabledReason ?? (period.start > today ? 'Pekan belum dimulai' : null);
      return {
        student,
        canEdit: targetDisabledReason === null,
        recapDisabledReason,
        targetDisabledReason,
        baselineMonth,
        initialBlocks: baseline?.initialBlocks ?? null,
        targetBlocks: target,
        record: record ?? null,
        attendancePercent: record ? attendancePercent(record.present, record.absent) : null,
        monthlyAttendancePercent: monthly ? attendancePercent(monthly.present ?? 0, monthly.absent ?? 0) : null,
        monthlyBlocks: monthly ? monthlyBlocks : null,
        targetPercent: target === null || !baselineApplicable || !monthly ? null : percent(monthlyBlocks, target),
        totalBlocks: baseline && baselineApplicable ? baseline.initialBlocks + (totalById.get(student.id) ?? 0) : null,
      };
    }) };
  }
  private async assertMember(tx: Prisma.TransactionClient, schoolId: string, studentId: string, halaqahId: string, historicalStart?: Date, historicalEnd?: Date) {
    const member = await tx.tahfizhMembership.findFirst({ where: { schoolId, studentId, halaqahId, student: { schoolId, status: 'ACTIVE' }, halaqah: { schoolId, isActive: true } } });
    if (member) return;
    if (historicalStart && historicalEnd && await tx.tahfizhWeeklyRecap.findFirst({ where: { schoolId, studentId, halaqahId, periodStart: { gte: historicalStart, lt: historicalEnd } } })) return;
    throw new NotFoundException('Santri bukan anggota aktif halaqah ini');
  }
  async target(access: Access, studentId: string, dto: RecapTargetDto) {
    this.check(access, true);
    const schoolId = access.schoolId;
    monthPeriods(dto.month);
    const month = parseYmd(dto.month + '-01');
    const nextMonth = new Date(month); nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM schools WHERE id = ${schoolId}::uuid FOR UPDATE`;
      await this.assertMember(tx, schoolId, studentId, dto.halaqahId, month, nextMonth);
      const baseline = await tx.tahfizhBaseline.findUnique({ where: { schoolId_studentId: { schoolId, studentId } } });
      if (baseline && ymd(baseline.startMonth).slice(0, 7) > ymd(month).slice(0, 7)) throw new BadRequestException('Bulan ini sebelum mulai rekap hafalan santri');
      const all = await tx.tahfizhWeeklyRecap.aggregate({ where: { schoolId, studentId }, _sum: { achievedBlocks: true } });
      if (dto.initialBlocks + (all._sum.achievedBlocks ?? 0) > 2400) throw new BadRequestException('Total hafalan melebihi 30 juz');
      const oldTarget = await tx.tahfizhMonthlyTarget.findUnique({ where: { schoolId_studentId_month: { schoolId, studentId, month } } });
      const savedBaseline = await tx.tahfizhBaseline.upsert({
        where: { schoolId_studentId: { schoolId, studentId } },
        create: { schoolId, studentId, startMonth: month, initialBlocks: dto.initialBlocks },
        update: { initialBlocks: dto.initialBlocks },
      });
      const target = await tx.tahfizhMonthlyTarget.upsert({
        where: { schoolId_studentId_month: { schoolId, studentId, month } },
        create: { schoolId, studentId, month, targetBlocks: dto.targetBlocks },
        update: { targetBlocks: dto.targetBlocks },
      });
      await this.audit.logAccess(tx, access, { action: 'tahfizh.recap.target', entity: 'tahfizh_monthly_target', entityId: target.id, before: { baseline, target: oldTarget }, after: { baseline: savedBaseline, target } });
      return { baseline: savedBaseline, target };
    });
  }
  async save(access: Access, studentId: string, dto: SaveRecapDto) {
    this.check(access, true);
    if (!dto.month) throw new BadRequestException('Bulan wajib diisi');
    const period = this.period(dto.month, dto.week);
    const schoolId = access.schoolId;
    if (period.start > await this.today(schoolId)) throw new BadRequestException('Pekan belum dimulai');
    const periodStart = parseYmd(period.start);
    const month = parseYmd(dto.month + '-01');
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM schools WHERE id = ${schoolId}::uuid FOR UPDATE`;
      const before = await tx.tahfizhWeeklyRecap.findUnique({ where: { schoolId_studentId_periodStart: { schoolId, studentId, periodStart } } });
      if (before && before.halaqahId !== dto.halaqahId) throw new ConflictException('Rekap pekan ini sudah dicatat pada halaqah sebelumnya');
      if (!before) await this.assertMember(tx, schoolId, studentId, dto.halaqahId);
      const baseline = await tx.tahfizhBaseline.findUnique({ where: { schoolId_studentId: { schoolId, studentId } } });
      const target = await tx.tahfizhMonthlyTarget.findUnique({ where: { schoolId_studentId_month: { schoolId, studentId, month } } });
      if (baseline && ymd(baseline.startMonth).slice(0, 7) > ymd(month).slice(0, 7)) throw new BadRequestException('Bulan ini sebelum mulai rekap hafalan santri');
      // First recap may initialize baseline and monthly target in the same transaction.
      // Never silently overwrite existing settings from an out-of-date dialog.
      if (baseline && dto.initialBlocks != null && dto.initialBlocks !== baseline.initialBlocks)
        throw new ConflictException('Hafalan awal telah berubah. Muat ulang lalu gunakan Atur target.');
      if (target && dto.targetBlocks != null && dto.targetBlocks !== target.targetBlocks)
        throw new ConflictException('Target bulanan telah berubah. Muat ulang lalu gunakan Atur target.');
      const initialBlocks = baseline?.initialBlocks ?? dto.initialBlocks;
      const targetBlocks = target?.targetBlocks ?? dto.targetBlocks;
      if (initialBlocks == null || targetBlocks == null) throw new BadRequestException('Isi hafalan awal dan target bulanan dalam blok');
      const total = await tx.tahfizhWeeklyRecap.aggregate({ where: { schoolId, studentId, periodStart: { not: periodStart } }, _sum: { achievedBlocks: true } });
      if (initialBlocks + (total._sum.achievedBlocks ?? 0) + dto.achievedBlocks > 2400) throw new BadRequestException('Total hafalan melebihi 30 juz');
      if (!baseline || !target) {
        const savedBaseline = baseline ?? await tx.tahfizhBaseline.create({ data: { schoolId, studentId, startMonth: month, initialBlocks } });
        const savedTarget = target ?? await tx.tahfizhMonthlyTarget.create({ data: { schoolId, studentId, month, targetBlocks } });
        await this.audit.logAccess(tx, access, { action: 'tahfizh.recap.target', entity: 'tahfizh_monthly_target', entityId: savedTarget.id, before: { baseline, target }, after: { baseline: savedBaseline, target: savedTarget } });
      }
      const data = { present: dto.present, absent: dto.absent, baid: dto.baid, qarib: dto.qarib, ziyadah: dto.ziyadah, achievedBlocks: dto.achievedBlocks };
      const after = await tx.tahfizhWeeklyRecap.upsert({
        where: { schoolId_studentId_periodStart: { schoolId, studentId, periodStart } },
        create: { schoolId, studentId, halaqahId: dto.halaqahId, periodStart, ...data },
        update: data,
      });
      await this.audit.logAccess(tx, access, { action: before ? 'tahfizh.recap.update' : 'tahfizh.recap.create', entity: 'tahfizh_weekly_recap', entityId: after.id, before, after });
      return after;
    });
  }
}
