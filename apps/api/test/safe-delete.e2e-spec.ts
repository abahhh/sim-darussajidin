import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createSession, createUser } from './factories.js';
import { httpOf } from './helpers.js';

type BulkDeleteRes = { deletedCount: number; skipped: Array<{ id: string }> };

const ALL_DELETE_PERMS: PermissionCode[] = [
  'core.student.read',
  'core.student.create',
  'core.student.update',
  'core.teacher.manage',
  'core.classroom.read',
  'core.classroom.manage',
  'core.academic_year.manage',
  'library.book.read',
  'library.book.manage',
  'finance.fee_type.read',
  'finance.fee_type.manage',
  'academic.extracurricular.manage',
  'pkl.partner.read',
  'pkl.partner.manage',
  'pkl.placement.read',
  'pkl.placement.manage',
  'letters.settings.manage',
  'ppdb.applicant.read',
  'ppdb.applicant.write',
];

async function setupAdmin() {
  const school = await createSchool({
    name: 'SMK Safe Delete Test',
    modules: ['core', 'library', 'finance', 'academic', 'pkl', 'letters', 'ppdb'],
  });
  const { user } = await createUser({
    school,
    email: 'admin-del@example.com',
    permissions: ALL_DELETE_PERMS,
  });
  const { cookie } = await createSession({ user, school });
  return { school, user, cookie };
}

describe('Safe Delete & Bulk Delete across Core and Master Modules (E2E)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  it('handles Core Master safe delete & bulk delete (students, teachers, classrooms, grade-levels, guardians)', async () => {
    const prisma = getTestPrisma();
    const { school, user, cookie } = await setupAdmin();

    const ay = await prisma.academicYear.create({
      data: {
        schoolId: school.id,
        name: '2026/2027',
        startDate: new Date('2026-07-01'),
        endDate: new Date('2027-06-30'),
        isActive: true,
      },
    });
    const glUsed = await prisma.gradeLevel.create({
      data: { schoolId: school.id, name: 'Kelas X', order: 1 },
    });
    const glEmpty = await prisma.gradeLevel.create({
      data: { schoolId: school.id, name: 'Kelas XI', order: 2 },
    });
    const roomUsed = await prisma.classroom.create({
      data: {
        schoolId: school.id,
        academicYearId: ay.id,
        gradeLevelId: glUsed.id,
        name: 'X-RPL-1',
      },
    });
    const roomEmpty = await prisma.classroom.create({
      data: {
        schoolId: school.id,
        academicYearId: ay.id,
        gradeLevelId: glUsed.id,
        name: 'X-RPL-2',
      },
    });

    // Grade level with classroom is blocked; empty grade level succeeds
    await api().delete(`/api/core/grade-levels/${glUsed.id}`).set('Cookie', cookie).expect(409);
    await api().delete(`/api/core/grade-levels/${glEmpty.id}`).set('Cookie', cookie).expect(204);

    // Students: clean enrolled student vs student with discipline history
    const sClean1 = await prisma.student.create({
      data: { schoolId: school.id, nis: '2026001', name: 'Siswa Bersih 1', gender: 'MALE' },
    });
    const sClean2 = await prisma.student.create({
      data: { schoolId: school.id, nis: '2026002', name: 'Siswa Bersih 2', gender: 'FEMALE' },
    });
    const sBusy = await prisma.student.create({
      data: { schoolId: school.id, nis: '2026003', name: 'Siswa Ada Riwayat', gender: 'MALE' },
    });
    await prisma.enrollment.createMany({
      data: [
        {
          schoolId: school.id,
          academicYearId: ay.id,
          classroomId: roomUsed.id,
          studentId: sClean1.id,
          startDate: new Date('2026-07-01'),
        },
        {
          schoolId: school.id,
          academicYearId: ay.id,
          classroomId: roomUsed.id,
          studentId: sBusy.id,
          startDate: new Date('2026-07-01'),
        },
      ],
    });
    await prisma.disciplineNote.create({
      data: {
        schoolId: school.id,
        studentId: sBusy.id,
        action: 'Pembinaan',
        note: 'Catatan uji',
        createdById: user.id,
      },
    });

    // Classroom with enrollment is blocked; empty classroom succeeds
    await api().delete(`/api/core/classrooms/${roomUsed.id}`).set('Cookie', cookie).expect(409);
    await api().delete(`/api/core/classrooms/${roomEmpty.id}`).set('Cookie', cookie).expect(204);

    // Single student delete: busy blocked, clean enrolled succeeds
    await api().delete(`/api/core/students/${sBusy.id}`).set('Cookie', cookie).expect(409);
    await api().delete(`/api/core/students/${sClean1.id}`).set('Cookie', cookie).expect(204);

    // Bulk student delete: deletes clean2, skips busy
    const bulkStu = await api()
      .post('/api/core/students/bulk-delete')
      .set('Cookie', cookie)
      .send({ ids: [sClean2.id, sBusy.id] })
      .expect(201);
    const bulkStuBody = bulkStu.body as BulkDeleteRes;
    expect(bulkStuBody.deletedCount).toBe(1);
    expect(bulkStuBody.skipped).toHaveLength(1);
    expect(bulkStuBody.skipped[0]?.id).toBe(sBusy.id);

    // Teachers: homeroom teacher blocked, clean teacher deleted via bulk
    const tClean = await prisma.teacher.create({
      data: { schoolId: school.id, name: 'Guru Baru', gender: 'MALE' },
    });
    const tHomeroom = await prisma.teacher.create({
      data: { schoolId: school.id, name: 'Wali Kelas', gender: 'FEMALE' },
    });
    await prisma.classroom.update({
      where: { id: roomUsed.id },
      data: { homeroomTeacherId: tHomeroom.id },
    });

    await api().delete(`/api/core/teachers/${tHomeroom.id}`).set('Cookie', cookie).expect(409);
    const bulkTea = await api()
      .post('/api/core/teachers/bulk-delete')
      .set('Cookie', cookie)
      .send({ ids: [tClean.id, tHomeroom.id] })
      .expect(201);
    const bulkTeaBody = bulkTea.body as BulkDeleteRes;
    expect(bulkTeaBody.deletedCount).toBe(1);
    expect(bulkTeaBody.skipped).toHaveLength(1);

    // Guardians: linked blocked, unlinked succeeds
    const gLinked = await prisma.guardian.create({
      data: { schoolId: school.id, name: 'Wali Terhubung' },
    });
    const gEmpty = await prisma.guardian.create({
      data: { schoolId: school.id, name: 'Wali Kosong' },
    });
    await prisma.studentGuardian.create({
      data: {
        schoolId: school.id,
        studentId: sBusy.id,
        guardianId: gLinked.id,
        relation: 'FATHER',
      },
    });
    await api().delete(`/api/core/guardians/${gLinked.id}`).set('Cookie', cookie).expect(409);
    await api().delete(`/api/core/guardians/${gEmpty.id}`).set('Cookie', cookie).expect(204);
  });

  it('handles Safe Delete across Library, Finance, Extracurricular, PKL, Letters, and PPDB', async () => {
    const prisma = getTestPrisma();
    const { school, user, cookie } = await setupAdmin();

    const ay = await prisma.academicYear.create({
      data: {
        schoolId: school.id,
        name: '2026/2027',
        startDate: new Date('2026-07-01'),
        endDate: new Date('2027-06-30'),
        isActive: true,
      },
    });
    const term = await prisma.term.create({
      data: {
        schoolId: school.id,
        academicYearId: ay.id,
        name: 'Ganjil',
        startDate: new Date('2026-07-01'),
        endDate: new Date('2026-12-31'),
        isActive: true,
      },
    });
    const student = await prisma.student.create({
      data: { schoolId: school.id, nis: '2026100', name: 'Siswa Relasi', gender: 'FEMALE' },
    });

    // 1. Library Books (single + bulk)
    const bookClean1 = await prisma.libraryBook.create({
      data: { schoolId: school.id, code: 'BK-01', title: 'Buku Bersih 1', copies: 2 },
    });
    const bookClean2 = await prisma.libraryBook.create({
      data: { schoolId: school.id, code: 'BK-02', title: 'Buku Bersih 2', copies: 2 },
    });
    const bookLoaned = await prisma.libraryBook.create({
      data: { schoolId: school.id, code: 'BK-03', title: 'Buku Dipinjam', copies: 2 },
    });
    await prisma.libraryLoan.create({
      data: {
        schoolId: school.id,
        number: 'LN-2026-0001',
        bookId: bookLoaned.id,
        borrowerType: 'STUDENT',
        studentId: student.id,
        borrowedAt: new Date('2026-08-01'),
        dueDate: new Date('2026-08-08'),
        recordedById: user.id,
      },
    });
    await api().delete(`/api/library/books/${bookLoaned.id}`).set('Cookie', cookie).expect(409);
    await api().delete(`/api/library/books/${bookClean1.id}`).set('Cookie', cookie).expect(200);
    const bulkBooks = await api()
      .post('/api/library/books/bulk-delete')
      .set('Cookie', cookie)
      .send({ ids: [bookClean2.id, bookLoaned.id] })
      .expect(201);
    const bulkBooksBody = bulkBooks.body as BulkDeleteRes;
    expect(bulkBooksBody.deletedCount).toBe(1);
    expect(bulkBooksBody.skipped).toHaveLength(1);

    // 2. Finance FeeType
    const ftUsed = await prisma.feeType.create({
      data: { schoolId: school.id, code: 'SPP', name: 'SPP Bulanan', recurrence: 'MONTHLY' },
    });
    const ftClean = await prisma.feeType.create({
      data: { schoolId: school.id, code: 'SERAGAM', name: 'Seragam', recurrence: 'MONTHLY' },
    });
    await prisma.feeRule.create({
      data: { schoolId: school.id, feeTypeId: ftUsed.id, academicYearId: ay.id, amount: 150000 },
    });
    await api().delete(`/api/finance/fee-types/${ftUsed.id}`).set('Cookie', cookie).expect(409);
    await api().delete(`/api/finance/fee-types/${ftClean.id}`).set('Cookie', cookie).expect(200);

    // 3. Academic Extracurricular
    const exUsed = await prisma.academicExtracurricular.create({
      data: { schoolId: school.id, name: 'Pramuka' },
    });
    const exClean = await prisma.academicExtracurricular.create({
      data: { schoolId: school.id, name: 'Robotik' },
    });
    await prisma.academicExtracurricularMember.create({
      data: {
        schoolId: school.id,
        extracurricularId: exUsed.id,
        termId: term.id,
        studentId: student.id,
      },
    });
    await api()
      .delete(`/api/academic/extracurriculars/${exUsed.id}`)
      .set('Cookie', cookie)
      .expect(409);
    await api()
      .delete(`/api/academic/extracurriculars/${exClean.id}`)
      .set('Cookie', cookie)
      .expect(200);

    // 4. PKL Partner, Period, Placement
    const period = await prisma.pklPeriod.create({
      data: {
        schoolId: school.id,
        academicYearId: ay.id,
        name: 'PKL Gelombang 1',
        startDate: new Date('2026-08-01'),
        endDate: new Date('2026-11-01'),
      },
    });
    const periodEmpty = await prisma.pklPeriod.create({
      data: {
        schoolId: school.id,
        academicYearId: ay.id,
        name: 'PKL Gelombang 2',
        startDate: new Date('2027-01-01'),
        endDate: new Date('2027-04-01'),
      },
    });
    const partner = await prisma.pklPartner.create({
      data: { schoolId: school.id, name: 'PT Mitra Jaya' },
    });
    const partnerEmpty = await prisma.pklPartner.create({
      data: { schoolId: school.id, name: 'CV Salah Input' },
    });
    const placement = await prisma.pklPlacement.create({
      data: {
        schoolId: school.id,
        periodId: period.id,
        partnerId: partner.id,
        studentId: student.id,
        startDate: new Date('2026-08-01'),
        endDate: new Date('2026-11-01'),
      },
    });
    await api().delete(`/api/pkl/partners/${partner.id}`).set('Cookie', cookie).expect(409);
    await api().delete(`/api/pkl/periods/${period.id}`).set('Cookie', cookie).expect(409);
    await api().delete(`/api/pkl/partners/${partnerEmpty.id}`).set('Cookie', cookie).expect(200);
    await api().delete(`/api/pkl/periods/${periodEmpty.id}`).set('Cookie', cookie).expect(200);
    // Clean placement without journal/score can be deleted, then partner & period become deletable!
    await api().delete(`/api/pkl/placements/${placement.id}`).set('Cookie', cookie).expect(200);
    await api().delete(`/api/pkl/partners/${partner.id}`).set('Cookie', cookie).expect(200);
    await api().delete(`/api/pkl/periods/${period.id}`).set('Cookie', cookie).expect(200);

    // 5. Letters Classification & Template
    const clsUsed = await prisma.letterClassification.create({
      data: { schoolId: school.id, code: '005', name: 'Undangan' },
    });
    const clsClean = await prisma.letterClassification.create({
      data: { schoolId: school.id, code: '999', name: 'Salah Input' },
    });
    const tpl = await prisma.letterTemplate.create({
      data: {
        schoolId: school.id,
        name: 'Template Undangan',
        subject: 'Undangan Rapat',
        body: 'Dengan hormat...',
        classificationId: clsUsed.id,
      },
    });
    await api()
      .delete(`/api/letters/settings/classifications/${clsUsed.id}`)
      .set('Cookie', cookie)
      .expect(409);
    await api()
      .delete(`/api/letters/settings/classifications/${clsClean.id}`)
      .set('Cookie', cookie)
      .expect(200);
    await api()
      .delete(`/api/letters/settings/templates/${tpl.id}`)
      .set('Cookie', cookie)
      .expect(200);
    await api()
      .delete(`/api/letters/settings/classifications/${clsUsed.id}`)
      .set('Cookie', cookie)
      .expect(200);

    // 6. PPDB Applicant
    const ppdbPeriod = await prisma.ppdbPeriod.create({
      data: {
        schoolId: school.id,
        academicYearId: ay.id,
        name: 'SPMB 2026',
        registrationStart: new Date('2026-05-01'),
        registrationEnd: new Date('2026-07-01'),
      },
    });
    const appClean = await prisma.ppdbApplicant.create({
      data: {
        schoolId: school.id,
        periodId: ppdbPeriod.id,
        registrationNo: 'PPDB-2026-0001',
        accessCode: 'ABC123',
        fullName: 'Pendaftar Duplikat',
        gender: 'MALE',
        guardianName: 'Budi',
        status: 'SUBMITTED',
      },
    });
    const appEnrolled = await prisma.ppdbApplicant.create({
      data: {
        schoolId: school.id,
        periodId: ppdbPeriod.id,
        registrationNo: 'PPDB-2026-0002',
        accessCode: 'XYZ789',
        fullName: 'Pendaftar Sudah Siswa',
        gender: 'FEMALE',
        guardianName: 'Siti',
        status: 'ENROLLED',
        convertedStudentId: student.id,
      },
    });
    await api().delete(`/api/ppdb/applicants/${appEnrolled.id}`).set('Cookie', cookie).expect(409);
    await api().delete(`/api/ppdb/applicants/${appClean.id}`).set('Cookie', cookie).expect(200);
  });
});
