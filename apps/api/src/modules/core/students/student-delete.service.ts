import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';

export interface BulkDeleteSkippedItem {
  id: string;
  name: string;
  reason: string;
}

export interface BulkDeleteResult {
  deletedCount: number;
  skipped: BulkDeleteSkippedItem[];
}

const STUDENT_HISTORY_COUNT_SELECT = {
studentPermits: true,
tahfizhRecords: true,
  tahfizhMemberships: true,
  tahfizhBaseline: true,
  tahfizhMonthlyTargets: true,
  tahfizhWeeklyRecaps: true,
  tahfizhExamScores: true,
  tahfizhSemesterGrades: true,
  invoices: true,
  invoiceItems: true,
  payments: true,
  studentDiscounts: true,
  attendanceRecords: true,
  savingsTransactions: true,
  disciplineRecords: true,
  disciplineNotes: true,
  libraryLoans: true,
  evotingCandidates: true,
  evotingBallots: true,
  academicGrades: true,
  academicReportCards: true,
  academicExtracurricularMembers: true,
  habitJournals: true,
  alumniRequests: true,
  cbtAttempts: true,
  pklPlacements: true,
} as const;

type StudentHistoryCounts = Record<keyof typeof STUDENT_HISTORY_COUNT_SELECT, number>;

function describeStudentHistory(
  counts: StudentHistoryCounts,
  hasSavingsAccount: boolean,
  hasAlumniTracer: boolean,
): string | null {
  const parts: string[] = [];
  const financeCount =
    counts.invoices + counts.invoiceItems + counts.payments + counts.studentDiscounts;
  if (financeCount > 0) parts.push('riwayat keuangan/SPP');
  if (hasSavingsAccount || counts.savingsTransactions > 0)
    parts.push('rekening/transaksi tabungan');
  if (counts.attendanceRecords > 0) parts.push(`${counts.attendanceRecords} catatan absensi`);
  const academicCount =
    counts.academicGrades + counts.academicReportCards + counts.academicExtracurricularMembers;
  if (academicCount > 0) parts.push('nilai/rapor/ekskul');
  if (counts.cbtAttempts > 0) parts.push(`${counts.cbtAttempts} ujian CBT`);
  if (counts.disciplineRecords + counts.disciplineNotes > 0) parts.push('catatan tata tertib');
  if (counts.libraryLoans > 0) parts.push('peminjaman perpustakaan');
  if (counts.evotingCandidates + counts.evotingBallots > 0) parts.push('riwayat e-voting');
  if (counts.habitJournals > 0) parts.push('jurnal 7 kebiasaan');
  if (counts.pklPlacements > 0) parts.push('penempatan PKL');
  if (hasAlumniTracer || counts.alumniRequests > 0) parts.push('data alumni');
if (counts.tahfizhRecords + counts.tahfizhMemberships + counts.tahfizhBaseline + counts.tahfizhMonthlyTargets + counts.tahfizhWeeklyRecaps + counts.tahfizhExamScores + counts.tahfizhSemesterGrades > 0) parts.push("riwayat Tahfizh");
if (counts.studentPermits > 0) parts.push("riwayat perizinan");
  return parts.length > 0 ? parts.join(', ') : null;
}

@Injectable()
export class StudentDeleteService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async deleteCleanStudent(
    tx: Prisma.TransactionClient,
    schoolId: string,
    studentId: string,
  ): Promise<void> {
    await tx.enrollment.deleteMany({ where: { schoolId, studentId } });
    await tx.studentProfile.deleteMany({ where: { schoolId, studentId } });
    await tx.student.delete({ where: { id: studentId } });
  }

  async remove(access: Access, id: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const student = await tx.student.findFirst({
        where: { id, schoolId: access.schoolId },
        select: {
          id: true,
          nis: true,
          name: true,
          savingsAccount: { select: { id: true } },
          alumniTracer: { select: { id: true } },
          _count: { select: STUDENT_HISTORY_COUNT_SELECT },
        },
      });
      if (!student) throw new NotFoundException('Siswa tidak ditemukan');

      const reason = describeStudentHistory(
        student._count,
        Boolean(student.savingsAccount),
        Boolean(student.alumniTracer),
      );
      if (reason) {
        throw new ConflictException({
          code: 'STUDENT_IN_USE',
          message: `Siswa "${student.name}" tidak dapat dihapus permanen karena sudah memiliki ${reason}. Ubah status menjadi Keluar/Pindah/Lulus.`,
        });
      }

      await this.deleteCleanStudent(tx, access.schoolId, student.id);
      await this.audit.logAccess(tx, access, {
        action: 'core.student.delete',
        entity: 'student',
        entityId: student.id,
        before: { nis: student.nis, name: student.name },
      });
    });
  }

  async bulkRemove(access: Access, rawIds: string[]): Promise<BulkDeleteResult> {
    const ids = Array.from(new Set(rawIds));
    return this.prisma.$transaction(async (tx) => {
      const students = await tx.student.findMany({
        where: { schoolId: access.schoolId, id: { in: ids } },
        select: {
          id: true,
          nis: true,
          name: true,
          savingsAccount: { select: { id: true } },
          alumniTracer: { select: { id: true } },
          _count: { select: STUDENT_HISTORY_COUNT_SELECT },
        },
      });

      const deletedIds: string[] = [];
      const skipped: BulkDeleteSkippedItem[] = [];

      for (const s of students) {
        const reason = describeStudentHistory(
          s._count,
          Boolean(s.savingsAccount),
          Boolean(s.alumniTracer),
        );
        if (reason) {
          skipped.push({ id: s.id, name: s.name, reason: `Memiliki ${reason}` });
        } else {
          deletedIds.push(s.id);
        }
      }

      if (deletedIds.length > 0) {
        await tx.enrollment.deleteMany({
          where: { schoolId: access.schoolId, studentId: { in: deletedIds } },
        });
        await tx.studentProfile.deleteMany({
          where: { schoolId: access.schoolId, studentId: { in: deletedIds } },
        });
        await tx.student.deleteMany({
          where: { schoolId: access.schoolId, id: { in: deletedIds } },
        });
        await this.audit.logAccess(tx, access, {
          action: 'core.student.bulk_delete',
          entity: 'student',
          entityId: deletedIds[0],
          before: { deletedCount: deletedIds.length, skippedCount: skipped.length },
        });
      }

      return { deletedCount: deletedIds.length, skipped };
    });
  }
}
