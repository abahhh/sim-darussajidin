// Workflow adapted from Cipansor IMS permits.service.ts. Apache-2.0; modified for Darussajidin.
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { studentScopeWhere } from '../../common/scope/student-scope.js';
import { paginated, toPrismaPage } from '../../common/pagination/pagination.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { Access } from '../access/permissions/access.js';
import type { PermissionCode } from '../access/permissions/permissions.js';
import { AuditService } from '../audit/logs/audit.service.js';
import type { CreatePermitDto, PermitActionDto, PermitQueryDto, PortalPermitDto } from './perizinan.dto.js';
import { canTransition, offCampusOf, permitCode } from './permit-rules.js';

const studentSelect = { id: true, name: true, nis: true } as const;
const include = { student: { select: studentSelect } } as const;
const outside = { status: 'APPROVED', offCampus: true, departedAt: { not: null }, returnedAt: null } as const;

@Injectable()
export class PerizinanService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}
  private scope(access: Access, code: PermissionCode): Prisma.StudentPermitWhereInput {
    return { schoolId: access.schoolId, student: { schoolId: access.schoolId, ...studentScopeWhere(access, code) } };
  }
  async options(access: Access) {
    return this.prisma.student.findMany({ where: { schoolId: access.schoolId, status: 'ACTIVE', ...studentScopeWhere(access, 'perizinan.permit.read') }, select: studentSelect, orderBy: { name: 'asc' } });
  }
  async summary(access: Access) {
    const scope = this.scope(access, 'perizinan.permit.read');
    const [pending, approved, out, overdue, completed] = await Promise.all([
      this.prisma.studentPermit.count({ where: { ...scope, status: 'PENDING' } }),
      this.prisma.studentPermit.count({ where: { ...scope, status: 'APPROVED' } }),
      this.prisma.studentPermit.count({ where: { ...scope, ...outside } }),
      this.prisma.studentPermit.count({ where: { ...scope, ...outside, endDate: { lt: new Date() } } }),
      this.prisma.studentPermit.count({ where: { ...scope, status: 'COMPLETED' } }),
    ]);
    return { pending, approved, outside: out, overdue, completed };
  }
  async list(access: Access, q: PermitQueryDto) {
    const where: Prisma.StudentPermitWhereInput = {
      ...this.scope(access, 'perizinan.permit.read'),
      ...(q.studentId ? { studentId: q.studentId } : {}),
      ...(q.type ? { type: q.type } : {}),
      ...(q.status ? { status: q.status } : {}),
      ...(q.view === 'outside' || q.view === 'overdue' ? outside : {}),
      ...(q.view === 'overdue' ? { endDate: { lt: new Date() } } : {}),
      ...(q.view === 'history' && !q.status ? { status: { in: ['COMPLETED','REJECTED','CANCELLED'] } } : {}),
      ...(q.code ? { code: q.code.trim().toUpperCase() } : {}),
    };
    const [rows, count] = await this.prisma.$transaction([
      this.prisma.studentPermit.findMany({ where, ...toPrismaPage(q), include, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] }),
      this.prisma.studentPermit.count({ where }),
    ]);
    return paginated(rows, count, q);
  }
  async create(access: Access, dto: CreatePermitDto) {
    return this.insert(access.schoolId, dto.studentId, dto, access.userId, null, studentScopeWhere(access, 'perizinan.permit.create'));
  }
  async portalList(schoolId: string, studentId: string, q: PermitQueryDto) {
    const where = { schoolId, studentId };
    const [rows, count] = await this.prisma.$transaction([
      this.prisma.studentPermit.findMany({ where, ...toPrismaPage(q), include, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] }),
      this.prisma.studentPermit.count({ where }),
    ]);
    // Keep staff/portal account IDs out of the student-facing response.
    return paginated(rows.map(({ createdById: _a, decidedById: _b, studentAccountId: _c, ...row }) => row), count, q);
  }
  async portalCreate(schoolId: string, studentId: string, accountId: string, dto: PortalPermitDto) {
    const row = await this.insert(schoolId, studentId, dto, null, accountId, {});
    return { id: row.id, status: row.status };
  }
  private async insert(schoolId: string, studentId: string, dto: PortalPermitDto, userId: string | null, studentAccountId: string | null, scope: Prisma.StudentWhereInput) {
    const startDate = new Date(dto.startDate), endDate = new Date(dto.endDate);
    const offCampus = offCampusOf(dto.type, dto.offCampus);
    if (!dto.reason.trim() || !Number.isFinite(startDate.valueOf()) || !Number.isFinite(endDate.valueOf()) || endDate <= startDate || endDate <= new Date() || endDate.valueOf() - startDate.valueOf() > 60 * 86400000)
      throw new BadRequestException('Alasan dan waktu izin harus valid; maksimal 60 hari dan belum berakhir.');
    if (offCampus && !dto.destination?.trim()) throw new BadRequestException('Tujuan wajib diisi untuk izin keluar pondok.');
    return this.prisma.$transaction(async tx => {
      const student = await tx.student.findFirst({ where: { id: studentId, schoolId, status: 'ACTIVE', ...scope }, select: { id: true } });
      if (!student) throw new NotFoundException('Santri tidak ditemukan');
      await tx.$queryRaw`SELECT id FROM students WHERE id = ${studentId}::uuid AND school_id = ${schoolId}::uuid FOR UPDATE`;
      const clash = await tx.studentPermit.findFirst({ where: { schoolId, studentId, status: { in: ['PENDING','APPROVED'] }, OR: [{ startDate: { lt: endDate }, endDate: { gt: startDate } }, { ...outside, endDate: { lt: new Date() } }] } });
      if (clash) throw new ConflictException('Santri masih memiliki izin aktif atau jadwal izin bertabrakan.');
      const row = await tx.studentPermit.create({ data: { schoolId, studentId, type: dto.type, reason: dto.reason.trim(), destination: dto.destination?.trim() || null, offCampus, startDate, endDate, code: permitCode(), source: userId ? 'STAFF' : 'PORTAL', createdById: userId, studentAccountId } });
      await this.audit.log(tx, { schoolId, userId, action: 'perizinan.permit.create', entity: 'student_permit', entityId: row.id, after: row });
      return row;
    });
  }
  async transition(access: Access, id: string, dto: PermitActionDto) {
    const code: PermissionCode = dto.action === 'cancel' ? 'perizinan.permit.create' : ['approve','reject'].includes(dto.action) ? 'perizinan.permit.decide' : 'perizinan.permit.gate';
    if (!access.has(code)) throw new ForbiddenException('Tidak memiliki izin untuk tindakan ini');
    if (dto.action === 'reject' && !dto.note?.trim()) throw new BadRequestException('Alasan penolakan wajib diisi');
    return this.prisma.$transaction(async tx => {
      const where = { id, AND: [this.scope(access, code), this.scope(access, 'perizinan.permit.read')] };
      const before = await tx.studentPermit.findFirst({ where });
      if (!before) throw new NotFoundException('Izin tidak ditemukan');
      await tx.$queryRaw`SELECT id FROM students WHERE id = ${before.studentId}::uuid AND school_id = ${access.schoolId}::uuid FOR UPDATE`;
      const current = await tx.studentPermit.findFirst({ where });
      if (!current) throw new NotFoundException('Izin tidak ditemukan');
      const now = new Date();
      if (!canTransition(current, dto.action, now)) throw new ConflictException('Tindakan tidak sesuai status atau waktu izin');
      if (dto.action === 'depart' && await tx.studentPermit.findFirst({ where: { schoolId: access.schoolId, studentId: current.studentId, id: { not: id }, ...outside }, select: { id: true } })) throw new ConflictException('Santri sudah berada di luar pondok');
      const data: Prisma.StudentPermitUpdateManyMutationInput =
        dto.action === 'approve' ? { status: 'APPROVED', decidedById: access.userId, decidedAt: now } :
        dto.action === 'reject' ? { status: 'REJECTED', decidedById: access.userId, decidedAt: now, rejectionNote: dto.note!.trim() } :
        dto.action === 'cancel' ? { status: 'CANCELLED' } :
        dto.action === 'depart' ? { departedAt: now } :
        dto.action === 'return' ? { status: 'COMPLETED', returnedAt: now, completedAt: now } :
        { status: 'COMPLETED', completedAt: now };
      const result = await tx.studentPermit.updateMany({ where: { id, schoolId: access.schoolId, status: current.status, departedAt: current.departedAt, returnedAt: current.returnedAt }, data });
      if (!result.count) throw new ConflictException('Izin sudah berubah. Muat ulang.');
      const after = await tx.studentPermit.findFirstOrThrow({ where: { id, schoolId: access.schoolId } });
      await this.audit.logAccess(tx, access, { action: 'perizinan.permit.' + dto.action, entity: 'student_permit', entityId: id, before: current, after });
      return after;
    });
  }
}
