import { ConflictException } from '@nestjs/common';
import { jest } from '@jest/globals';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import type { AuditService } from '../../audit/logs/audit.service.js';
import { StudentDeleteService } from './student-delete.service.js';

const ACCESS = {
  schoolId: 'school-1',
  userId: 'user-1',
  schoolUserId: 'su-1',
  permissions: new Set(['core.student.update']),
} as unknown as Access;

function zeroCounts() {
  return {
    invoices: 0,
    invoiceItems: 0,
    payments: 0,
    studentDiscounts: 0,
    attendanceRecords: 0,
    savingsTransactions: 0,
    disciplineRecords: 0,
    disciplineNotes: 0,
    libraryLoans: 0,
    evotingCandidates: 0,
    evotingBallots: 0,
    academicGrades: 0,
    academicReportCards: 0,
    academicExtracurricularMembers: 0,
    habitJournals: 0,
    alumniRequests: 0,
    cbtAttempts: 0,
    pklPlacements: 0,
  };
}

describe('StudentDeleteService', () => {
  it('blocks single delete when student has invoices or attendance', async () => {
    const tx = {
      student: {
        findFirst: jest.fn<() => Promise<unknown>>().mockResolvedValue({
          id: 'stu-1',
          nis: '1001',
          name: 'Budi',
          savingsAccount: null,
          alumniTracer: null,
          _count: { ...zeroCounts(), invoices: 2, attendanceRecords: 5 },
        }),
        delete: jest.fn(),
      },
      enrollment: { deleteMany: jest.fn() },
      studentProfile: { deleteMany: jest.fn() },
    };
    const prisma = {
      $transaction: jest.fn(async (cb: (t: unknown) => Promise<unknown>) => cb(tx)),
    } as unknown as PrismaService;
    const audit = { logAccess: jest.fn() } as unknown as AuditService;

    const service = new StudentDeleteService(prisma, audit);
    await expect(service.remove(ACCESS, 'stu-1')).rejects.toBeInstanceOf(ConflictException);
    expect(tx.student.delete).not.toHaveBeenCalled();
  });

  it('bulkRemove deletes clean students and skips students with history', async () => {
    const tx = {
      student: {
        findMany: jest.fn<() => Promise<unknown>>().mockResolvedValue([
          {
            id: 'stu-clean',
            nis: '1001',
            name: 'Salah Upload',
            savingsAccount: null,
            alumniTracer: null,
            _count: zeroCounts(),
          },
          {
            id: 'stu-used',
            nis: '1002',
            name: 'Siswa Aktif',
            savingsAccount: null,
            alumniTracer: null,
            _count: { ...zeroCounts(), invoices: 1 },
          },
        ]),
        deleteMany: jest.fn<() => Promise<unknown>>().mockResolvedValue({ count: 1 }),
      },
      enrollment: { deleteMany: jest.fn<() => Promise<unknown>>().mockResolvedValue({ count: 1 }) },
      studentProfile: {
        deleteMany: jest.fn<() => Promise<unknown>>().mockResolvedValue({ count: 1 }),
      },
    };
    const prisma = {
      $transaction: jest.fn(async (cb: (t: unknown) => Promise<unknown>) => cb(tx)),
    } as unknown as PrismaService;
    const audit = { logAccess: jest.fn() } as unknown as AuditService;

    const service = new StudentDeleteService(prisma, audit);
    const res = await service.bulkRemove(ACCESS, ['stu-clean', 'stu-used', 'stu-clean']);

    expect(res.deletedCount).toBe(1);
    expect(res.skipped).toHaveLength(1);
    expect(res.skipped[0]?.id).toBe('stu-used');
    expect(tx.student.deleteMany).toHaveBeenCalledWith({
      where: { schoolId: 'school-1', id: { in: ['stu-clean'] } },
    });
  });
});
