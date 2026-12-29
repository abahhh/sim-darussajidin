import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type {
  BulkDeleteResult,
  BulkDeleteSkippedItem,
} from '../students/student-delete.service.js';

const TEACHER_HISTORY_COUNT_SELECT = {
tahfizhHalaqahs: true,
  homeroomClassrooms: true,
  hrisAssignments: true,
  staffAttendances: true,
  libraryLoans: true,
  guestVisits: true,
  academicClassSubjects: true,
  pklPlacements: true,
  timetableLessons: true,
} as const;

type TeacherHistoryCounts = Record<keyof typeof TEACHER_HISTORY_COUNT_SELECT, number>;

function describeTeacherHistory(counts: TeacherHistoryCounts): string | null {
  const parts: string[] = [];
  if (counts.homeroomClassrooms > 0) parts.push(`${counts.homeroomClassrooms} kelas wali`);
  if (counts.academicClassSubjects > 0) parts.push(`${counts.academicClassSubjects} jadwal mapel`);
  if (counts.timetableLessons > 0) parts.push(`${counts.timetableLessons} jadwal pelajaran`);
  if (counts.hrisAssignments > 0) parts.push(`${counts.hrisAssignments} penugasan HRIS`);
  if (counts.staffAttendances > 0) parts.push(`${counts.staffAttendances} catatan presensi`);
  if (counts.libraryLoans > 0) parts.push('peminjaman perpustakaan');
  if (counts.guestVisits > 0) parts.push('kunjungan buku tamu');
  if (counts.pklPlacements > 0) parts.push('bimbingan PKL');
if (counts.tahfizhHalaqahs > 0) parts.push("halaqah Tahfizh");
  return parts.length > 0 ? parts.join(', ') : null;
}

@Injectable()
export class TeacherDeleteService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async remove(access: Access, id: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const teacher = await tx.teacher.findFirst({
        where: { id, schoolId: access.schoolId },
        select: {
          id: true,
          name: true,
          nip: true,
          _count: { select: TEACHER_HISTORY_COUNT_SELECT },
        },
      });
      if (!teacher) throw new NotFoundException('Guru/PTK tidak ditemukan');

      const reason = describeTeacherHistory(teacher._count);
      if (reason) {
        throw new ConflictException({
          code: 'TEACHER_IN_USE',
          message: `Guru "${teacher.name}" tidak dapat dihapus permanen karena masih terkait dengan ${reason}. Ubah status menjadi Nonaktif.`,
        });
      }

      await tx.employeeProfile.deleteMany({
        where: { schoolId: access.schoolId, teacherId: teacher.id },
      });
      await tx.teacher.delete({ where: { id: teacher.id } });
      await this.audit.logAccess(tx, access, {
        action: 'core.teacher.delete',
        entity: 'teacher',
        entityId: teacher.id,
        before: { name: teacher.name, nip: teacher.nip },
      });
    });
  }

  async bulkRemove(access: Access, rawIds: string[]): Promise<BulkDeleteResult> {
    const ids = Array.from(new Set(rawIds));
    return this.prisma.$transaction(async (tx) => {
      const teachers = await tx.teacher.findMany({
        where: { schoolId: access.schoolId, id: { in: ids } },
        select: {
          id: true,
          name: true,
          _count: { select: TEACHER_HISTORY_COUNT_SELECT },
        },
      });

      const deletedIds: string[] = [];
      const skipped: BulkDeleteSkippedItem[] = [];

      for (const t of teachers) {
        const reason = describeTeacherHistory(t._count);
        if (reason) {
          skipped.push({ id: t.id, name: t.name, reason: `Terkait dengan ${reason}` });
        } else {
          deletedIds.push(t.id);
        }
      }

      if (deletedIds.length > 0) {
        await tx.employeeProfile.deleteMany({
          where: { schoolId: access.schoolId, teacherId: { in: deletedIds } },
        });
        await tx.teacher.deleteMany({
          where: { schoolId: access.schoolId, id: { in: deletedIds } },
        });
        await this.audit.logAccess(tx, access, {
          action: 'core.teacher.bulk_delete',
          entity: 'teacher',
          entityId: deletedIds[0],
          before: { deletedCount: deletedIds.length, skippedCount: skipped.length },
        });
      }

      return { deletedCount: deletedIds.length, skipped };
    });
  }
}
