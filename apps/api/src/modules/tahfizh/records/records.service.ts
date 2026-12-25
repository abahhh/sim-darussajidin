import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { paginated, toPrismaPage } from '../../../common/pagination/pagination.js';
import { studentScopeWhere } from '../../../common/scope/student-scope.js';
import { parseYmd, todayIn, ymd } from '../../../common/utils/dates.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { CreateRecordDto, RecordsQueryDto } from './dto/records.dto.js';
import { recordRange } from './record-range.js';

@Injectable()
export class TahfizhRecordsService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  private async today(schoolId: string) {
    const school = await this.prisma.school.findUniqueOrThrow({ where: { id: schoolId }, select: { timezone: true } });
    return todayIn(school.timezone);
  }

  async options(access: Access) {
    const students = await this.prisma.student.findMany({
      where: { schoolId: access.schoolId, status: 'ACTIVE', ...studentScopeWhere(access, 'tahfizh.record.read') },
      select: { id: true, name: true, nis: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
    return { students, today: await this.today(access.schoolId) };
  }

  async list(access: Access, query: RecordsQueryDto) {
    const month = query.month ?? (await this.today(access.schoolId)).slice(0, 7);
    const from = parseYmd(month + '-01');
    const to = new Date(from);
    to.setUTCMonth(to.getUTCMonth() + 1);
    const where: Prisma.TahfizhRecordWhereInput = {
      schoolId: access.schoolId,
      student: { schoolId: access.schoolId, ...studentScopeWhere(access, 'tahfizh.record.read') },
      date: { gte: from, lt: to },
      ...(query.studentId ? { studentId: query.studentId } : {}),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.tahfizhRecord.findMany({
        where, ...toPrismaPage(query), orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
        include: { student: { select: { id: true, name: true, nis: true } }, recordedBy: { select: { name: true } } },
      }),
      this.prisma.tahfizhRecord.count({ where }),
    ]);
    return paginated(rows, total, query);
  }

  async create(access: Access, dto: CreateRecordDto) {
    const date = parseYmd(dto.date);
    if (!Number.isFinite(date.valueOf()) || ymd(date) !== dto.date || dto.date > await this.today(access.schoolId))
      throw new BadRequestException('Tanggal setoran tidak valid atau di masa depan');
    const range = recordRange(dto);
    return this.prisma.$transaction(async (tx) => {
      const student = await tx.student.findFirst({
        where: { id: dto.studentId, schoolId: access.schoolId, status: 'ACTIVE', ...studentScopeWhere(access, 'tahfizh.record.create') },
        select: { id: true },
      });
      if (!student) throw new NotFoundException('Santri tidak ditemukan');
      // Serialize changes to this student's accepted Ziyadah intervals.
      await tx.$queryRaw`SELECT id FROM students WHERE id = ${student.id}::uuid AND school_id = ${access.schoolId}::uuid FOR UPDATE`;
      if (dto.kind === 'ZIYADAH' && dto.grade === 'MUMTAZ' && 'startBlock' in range && range.startBlock != null && range.endBlock != null) {
        const overlap = await tx.tahfizhRecord.findFirst({
          where: {
            schoolId: access.schoolId, studentId: student.id, kind: 'ZIYADAH', grade: 'MUMTAZ', voidedAt: null,
            startBlock: { lte: range.endBlock }, endBlock: { gte: range.startBlock },
          },
          select: { id: true },
        });
        if (overlap) throw new ConflictException('Sebagian blok sudah lulus Ziyadah. Gunakan Murojaah atau pilih blok baru.');
      }
      const row = await tx.tahfizhRecord.create({ data: {
        schoolId: access.schoolId, studentId: student.id, recordedById: access.userId, date,
        kind: dto.kind, grade: dto.grade, note: dto.note?.trim() || null, ...range,
      } });
      await this.audit.logAccess(tx, access, { action: 'tahfizh.record.create', entity: 'tahfizh_record', entityId: row.id, after: row });
      return row;
    });
  }

  async void(access: Access, id: string, reason: string) {
    if (!reason.trim()) throw new BadRequestException('Alasan pembatalan wajib diisi');
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.tahfizhRecord.findFirst({
        where: { id, schoolId: access.schoolId, student: { schoolId: access.schoolId, ...studentScopeWhere(access, 'tahfizh.record.void') } },
      });
      if (!before) throw new NotFoundException('Setoran tidak ditemukan');
      await tx.$queryRaw`SELECT id FROM students WHERE id = ${before.studentId}::uuid AND school_id = ${access.schoolId}::uuid FOR UPDATE`;
      const result = await tx.tahfizhRecord.updateMany({ where: { id, schoolId: access.schoolId, voidedAt: null }, data: { voidedAt: new Date(), voidReason: reason.trim() } });
      if (!result.count) throw new ConflictException('Setoran sudah dibatalkan');
      const after = await tx.tahfizhRecord.findFirstOrThrow({ where: { id, schoolId: access.schoolId } });
      await this.audit.logAccess(tx, access, { action: 'tahfizh.record.void', entity: 'tahfizh_record', entityId: id, before, after });
      return after;
    });
  }
}
