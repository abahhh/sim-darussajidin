import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { examResult, juzPages } from './exam-math.js';
import type { ExamQueryDto, SaveExamDto } from './exams.dto.js';

@Injectable()
export class TahfizhExamsService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  private check(access: Access, write = false) {
    if (!access.scopeFor(write ? 'tahfizh.exam.manage' : 'tahfizh.exam.read').all)
      throw new ForbiddenException('Ujian Tahfizh memerlukan izin tingkat sekolah');
  }

  async options(access: Access) {
    this.check(access);
    const schoolId = access.schoolId;
    const groups = await this.prisma.tahfizhHalaqah.findMany({
      where: { schoolId, isActive: true },
      select: {
        id: true, name: true, musyrif: { select: { name: true } },
        members: {
          where: { schoolId, student: { schoolId, status: 'ACTIVE' } },
          select: { student: { select: { id: true, name: true, nis: true } } },
        },
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
    return { groups: groups.map(({ members, ...group }) => ({
      ...group, students: members.map((m) => m.student).sort((a, b) => a.name.localeCompare(b.name, 'id')),
    })) };
  }

  private async assertMember(tx: Prisma.TransactionClient, schoolId: string, studentId: string, halaqahId: string) {
    const member = await tx.tahfizhMembership.findFirst({
      where: { schoolId, studentId, halaqahId, student: { schoolId, status: 'ACTIVE' }, halaqah: { schoolId, isActive: true } },
      select: { id: true },
    });
    if (!member) throw new NotFoundException('Santri bukan anggota aktif halaqah ini');
  }

  private async result(tx: Prisma.TransactionClient, schoolId: string, studentId: string, juz: number) {
    const scores = await tx.tahfizhExamScore.findMany({ where: { schoolId, studentId }, select: { page: true, score: true } });
    return examResult(juz, scores);
  }

  async read(access: Access, query: ExamQueryDto) {
    this.check(access);
    await this.assertMember(this.prisma, access.schoolId, query.studentId, query.halaqahId);
    return this.result(this.prisma, access.schoolId, query.studentId, query.juz);
  }

  async save(access: Access, studentId: string, dto: SaveExamDto) {
    this.check(access, true);
    const schoolId = access.schoolId;
    const allowed = new Set(juzPages(dto.juz));
    if (new Set(dto.scores.map((s) => s.page)).size !== dto.scores.length || dto.scores.some((s) => !allowed.has(s.page)))
      throw new BadRequestException('Halaman harus unik dan termasuk juz yang dipilih');
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM schools WHERE id = ${schoolId}::uuid FOR UPDATE`;
      await this.assertMember(tx, schoolId, studentId, dto.halaqahId);
      const previous = await tx.tahfizhExamScore.findMany({
        where: { schoolId, studentId, page: { in: dto.scores.map((s) => s.page) } },
      });
      const byPage = new Map(previous.map((s) => [s.page, s]));
      for (const change of dto.scores) {
        const before = byPage.get(change.page) ?? null;
        if ((before?.score ?? null) !== change.previousScore)
          throw new ConflictException('Nilai telah berubah. Muat ulang sebelum menyimpan kembali.');
        if (before?.score === change.score) continue;
        const after = await tx.tahfizhExamScore.upsert({
          where: { schoolId_studentId_page: { schoolId, studentId, page: change.page } },
          create: { schoolId, studentId, page: change.page, score: change.score },
          update: { score: change.score },
        });
        await this.audit.logAccess(tx, access, { action: 'tahfizh.exam.save', entity: 'tahfizh_exam_score', entityId: after.id, before, after });
      }
      return this.result(tx, schoolId, studentId, dto.juz);
    }, { timeout: 15000 });
  }
}
