import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { paginated, type PaginationQueryDto, toPrismaPage } from '../../../common/pagination/pagination.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { SaveHalaqahDto } from './dto/halaqahs.dto.js';

const include = {
  musyrif: { select: { id: true, name: true, status: true } },
  members: { include: { student: { select: { id: true, name: true, nis: true, status: true } } } },
} satisfies Prisma.TahfizhHalaqahInclude;

@Injectable()
export class TahfizhHalaqahsService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  private requireSchoolScope(access: Access, write = false) {
    const code = write ? 'tahfizh.halaqah.manage' : 'tahfizh.halaqah.read';
    if (!access.scopeFor(code).all) throw new ForbiddenException('Pengaturan halaqah memerlukan hak akses tingkat sekolah');
  }

  async list(access: Access, query: PaginationQueryDto) {
    this.requireSchoolScope(access);
    const where = { schoolId: access.schoolId };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.tahfizhHalaqah.findMany({
        where, include, ...toPrismaPage(query),
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.tahfizhHalaqah.count({ where }),
    ]);
    return paginated(rows, total, query);
  }

  async options(access: Access) {
    this.requireSchoolScope(access, true);
    const schoolId = access.schoolId;
    const [teachers, students, memberships] = await Promise.all([
      this.prisma.teacher.findMany({ where: { schoolId }, select: { id: true, name: true, status: true }, orderBy: { name: 'asc' } }),
      this.prisma.student.findMany({ where: { schoolId }, select: { id: true, name: true, nis: true, status: true }, orderBy: [{ name: 'asc' }, { nis: 'asc' }] }),
      this.prisma.tahfizhMembership.findMany({ where: { schoolId }, select: { studentId: true, halaqah: { select: { id: true, name: true } } } }),
    ]);
    const assigned = new Map(memberships.map((m) => [m.studentId, m.halaqah]));
    return { teachers, students: students.map((student) => ({ ...student, halaqah: assigned.get(student.id) ?? null })) };
  }

  async save(access: Access, dto: SaveHalaqahDto, id?: string) {
    this.requireSchoolScope(access, true);
    const schoolId = access.schoolId;
    const name = dto.name.trim();
    if (!name) throw new BadRequestException('Nama halaqah wajib diisi');
    if (!dto.isActive && dto.studentIds.length) throw new BadRequestException('Keluarkan anggota sebelum menonaktifkan halaqah');
    return this.prisma.$transaction(async (tx) => {
      // Serialize master-data changes within this school.
      await tx.$queryRaw`SELECT id FROM schools WHERE id = ${schoolId}::uuid FOR UPDATE`;
      const before = id ? await tx.tahfizhHalaqah.findFirst({ where: { id, schoolId }, include }) : null;
      if (id && !before) throw new NotFoundException('Halaqah tidak ditemukan');
      const teacher = await tx.teacher.findFirst({ where: { id: dto.teacherId, schoolId }, select: { id: true, status: true } });
      if (!teacher || (teacher.status !== 'ACTIVE' && (dto.isActive || before?.teacherId !== teacher.id)))
        throw new BadRequestException('Pilih musyrif aktif dari sekolah ini');
      const sameName = await tx.tahfizhHalaqah.findFirst({
        where: { schoolId, name: { equals: name, mode: 'insensitive' }, ...(id ? { id: { not: id } } : {}) },
        select: { id: true },
      });
      if (sameName) throw new ConflictException('Nama halaqah sudah digunakan');
      const oldStudentIds = new Set(before?.members.map((m) => m.studentId) ?? []);
      const students = await tx.student.findMany({
        where: { schoolId, id: { in: dto.studentIds } },
        select: { id: true, status: true },
      });
      if (students.length !== dto.studentIds.length || students.some((s) => s.status !== 'ACTIVE' && !oldStudentIds.has(s.id)))
        throw new BadRequestException('Anggota baru harus santri aktif dari sekolah ini');
      const occupied = await tx.tahfizhMembership.findFirst({
        where: { schoolId, studentId: { in: dto.studentIds }, ...(id ? { halaqahId: { not: id } } : {}) },
        include: { student: { select: { name: true } }, halaqah: { select: { name: true } } },
      });
      if (occupied) throw new ConflictException(`${occupied.student.name} sudah berada di ${occupied.halaqah.name}. Keluarkan dari halaqah lama terlebih dahulu.`);
      const data = { name, teacherId: teacher.id, isActive: dto.isActive };
      // Ownership of an edited id has been checked under the school lock.
      const group = before
        ? await tx.tahfizhHalaqah.update({ where: { id: before.id, schoolId }, data })
        : await tx.tahfizhHalaqah.create({ data: { ...data, schoolId } });
      await tx.tahfizhMembership.deleteMany({ where: { schoolId, halaqahId: group.id, studentId: { notIn: dto.studentIds } } });
      const additions = dto.studentIds.filter((studentId) => !oldStudentIds.has(studentId));
      if (additions.length) await tx.tahfizhMembership.createMany({ data: additions.map((studentId) => ({ schoolId, halaqahId: group.id, studentId })) });
      const after = await tx.tahfizhHalaqah.findFirstOrThrow({ where: { schoolId, id: group.id }, include });
      await this.audit.logAccess(tx, access, { action: before ? 'tahfizh.halaqah.update' : 'tahfizh.halaqah.create', entity: 'tahfizh_halaqah', entityId: group.id, before, after });
      return after;
    }, { timeout: 15000 });
  }
}
