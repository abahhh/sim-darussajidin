import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import {
  createAcademicYear,
  createClassroom,
  createGradeLevel,
  createSchool,
  createStudent,
} from './factories.js';
import { httpOf, signedIn } from './helpers.js';
import { portalLoginAs } from './portal-helpers.js';

describe('modul Jadwal Pelajaran / Timetable (e2e)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(resetDatabase);
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  it('menjalankan alur penuh konfigurasi, sync akademik, semi-blok ganjil/genap, simpan slot, publikasi, jadwal guru & portal siswa', async () => {
    const prisma = getTestPrisma();
    const school = await createSchool({ modules: ['core', 'academic', 'timetable'] });
    const ay = await createAcademicYear(school, { isActive: true });
    const grade = await createGradeLevel(school, { name: 'X', order: 1 });
    const classA = await createClassroom(school, {
      name: 'X-A',
      academicYearId: ay.id,
      gradeLevelId: grade.id,
    });
    const classB = await createClassroom(school, {
      name: 'X-B',
      academicYearId: ay.id,
      gradeLevelId: grade.id,
    });

    const admin = await signedIn(
      [
        'timetable.schedule.read',
        'timetable.schedule.manage',
        'timetable.schedule.publish',
      ],
      school,
    );

    const teacherUser = await signedIn(['timetable.schedule.read'], school);
    const teacher = await prisma.teacher.create({
      data: {
        schoolId: school.id,
        userId: teacherUser.user.id,
        name: 'Pak Hendra',
        gender: 'MALE',
      },
    });

    const subjMath = await prisma.academicSubject.create({
      data: { schoolId: school.id, code: 'MTK', name: 'Matematika' },
    });
    const subjProd = await prisma.academicSubject.create({
      data: { schoolId: school.id, code: 'PRD', name: 'Produktif TKJ' },
    });

    // Assign 1 class-subject in Academic so sync can pull it
    await prisma.academicClassSubject.create({
      data: {
        schoolId: school.id,
        classroomId: classA.id,
        subjectId: subjMath.id,
        teacherId: teacher.id,
        kkm: 75,
      },
    });

    const student = await createStudent(school, {
      name: 'Aulia Putri',
      classroomId: classA.id,
    });

    // 1. Workspace auto-creates DRAFT plan
    const ws1 = (
      await api()
        .get('/api/timetable/workspace')
        .set('Cookie', admin.cookie)
        .expect(200)
    ).body as {
      plan: { id: string; status: string; dayPattern: string };
      classrooms: { id: string }[];
      teachers: { id: string }[];
      subjects: { id: string }[];
    };
    expect(ws1.plan.status).toBe('DRAFT');
    expect(ws1.classrooms.length).toBe(2);

    const planId = ws1.plan.id;

    // 2. Update plan with per-day duration override (Jumat 35m) & school block
    const updatedPlan = (
      await api()
        .patch(`/api/timetable/plans/${planId}`)
        .set('Cookie', admin.cookie)
        .send({
          name: 'Jadwal Semester Ganjil',
          dayPattern: 'MON_FRI',
          daysConfigJson: [
            { day: 1, label: 'Senin', periods: 8 },
            { day: 2, label: 'Selasa', periods: 8 },
            { day: 3, label: 'Rabu', periods: 8 },
            { day: 4, label: 'Kamis', periods: 8 },
            { day: 5, label: 'Jumat', periods: 5, startTime: '07:30', periodDuration: 35 },
          ],
          schoolBlocksJson: [{ day: 1, period: 1, label: 'Upacara' }],
          signatureJson: { curriculumHeadName: 'Ibu Sari, M.Pd' },
        })
        .expect(200)
    ).body as { name: string; daysConfigJson: { day: number; periodDuration?: number }[] };
    expect(updatedPlan.name).toBe('Jadwal Semester Ganjil');
    expect(updatedPlan.daysConfigJson.find((d) => d.day === 5)?.periodDuration).toBe(35);

    // 3. Create campus & room
    const campus = (
      await api()
        .post(`/api/timetable/plans/${planId}/campuses`)
        .set('Cookie', admin.cookie)
        .send({ code: 'G1', name: 'Gedung Utama' })
        .expect(201)
    ).body as { id: string; code: string };
    expect(campus.code).toBe('G1');

    const room = (
      await api()
        .post(`/api/timetable/plans/${planId}/rooms`)
        .set('Cookie', admin.cookie)
        .send({ code: 'LAB1', name: 'Lab Komputer 1', campusId: campus.id })
        .expect(201)
    ).body as { id: string; code: string };
    expect(room.code).toBe('LAB1');

    // 4. Sync lessons from AcademicClassSubject
    const syncRes = (
      await api()
        .post(`/api/timetable/plans/${planId}/lessons/sync`)
        .set('Cookie', admin.cookie)
        .send({ defaultCount: 2, defaultLength: 2 })
        .expect(201)
    ).body as { ok: boolean; created: number };
    expect(syncRes.created).toBe(1);

    // 5. Create semi-block ODD & EVEN lessons (same teacher/class/slot allowed on different week parity)
    const oddLesson = (
      await api()
        .post(`/api/timetable/plans/${planId}/lessons`)
        .set('Cookie', admin.cookie)
        .send({
          teacherId: teacher.id,
          subjectId: subjProd.id,
          classroomIds: [classA.id],
          count: 1,
          length: 2,
          roomId: room.id,
          weekType: 'ODD',
        })
        .expect(201)
    ).body as { id: string; weekType: string };
    expect(oddLesson.weekType).toBe('ODD');

    const evenLesson = (
      await api()
        .post(`/api/timetable/plans/${planId}/lessons`)
        .set('Cookie', admin.cookie)
        .send({
          teacherId: teacher.id,
          subjectId: subjMath.id,
          classroomIds: [classA.id, classB.id], // Kelas Gabungan
          count: 1,
          length: 2,
          weekType: 'EVEN',
        })
        .expect(201)
    ).body as { id: string; weekType: string; classroomIds: string[] };
    expect(evenLesson.weekType).toBe('EVEN');
    expect(evenLesson.classroomIds).toHaveLength(2);

    // 6. Cannot publish before slots are saved
    await api()
      .patch(`/api/timetable/plans/${planId}/status`)
      .set('Cookie', admin.cookie)
      .send({ status: 'PUBLISHED' })
      .expect(400);

    // 7. Save slots atomically
    const saveRes = (
      await api()
        .put(`/api/timetable/plans/${planId}/slots`)
        .set('Cookie', admin.cookie)
        .send({
          slots: [
            {
              lessonId: oddLesson.id,
              cardIndex: 0,
              day: 2,
              startPeriod: 1,
              length: 2,
              roomId: room.id,
              locked: true,
            },
            {
              lessonId: evenLesson.id,
              cardIndex: 0,
              day: 2,
              startPeriod: 1,
              length: 2,
              locked: false,
            },
          ],
        })
        .expect(200)
    ).body as { ok: boolean; count: number };
    expect(saveRes.count).toBe(2);

    // 8. Publish plan
    const pubRes = (
      await api()
        .patch(`/api/timetable/plans/${planId}/status`)
        .set('Cookie', admin.cookie)
        .send({ status: 'PUBLISHED' })
        .expect(200)
    ).body as { status: string; publishedAt: string | null };
    expect(pubRes.status).toBe('PUBLISHED');
    expect(pubRes.publishedAt).toBeTruthy();

    // 9. Teacher sees their published schedule (/api/timetable/my-schedule)
    const mySched = (
      await api()
        .get('/api/timetable/my-schedule')
        .set('Cookie', teacherUser.cookie)
        .expect(200)
    ).body as {
      published: boolean;
      slots: { weekType: string; subjectCode: string }[];
    };
    expect(mySched.published).toBe(true);
    expect(mySched.slots).toHaveLength(2);
    expect(mySched.slots.map((s) => s.weekType).sort()).toEqual(['EVEN', 'ODD']);

    // 10. Student portal sees published schedule (/api/portal/timetable)
    const portal = await portalLoginAs(app, school, student);
    const portalSched = (
      await api()
        .get('/api/portal/timetable')
        .set('Cookie', portal.cookie)
        .expect(200)
    ).body as {
      published: boolean;
      classroom: { name: string };
      slots: { weekType: string; teacherName: string }[];
    };
    expect(portalSched.published).toBe(true);
    expect(portalSched.classroom.name).toBe('X-A');
    expect(portalSched.slots).toHaveLength(2);
    expect(portalSched.slots[0].teacherName).toBe('Pak Hendra');

    // 11. Archive plan -> student portal no longer sees it as published
    await api()
      .patch(`/api/timetable/plans/${planId}/status`)
      .set('Cookie', admin.cookie)
      .send({ status: 'ARCHIVED' })
      .expect(200);

    const portalAfterArchive = (
      await api()
        .get('/api/portal/timetable')
        .set('Cookie', portal.cookie)
        .expect(200)
    ).body as { published: boolean; slots: unknown[] };
    expect(portalAfterArchive.published).toBe(false);
    expect(portalAfterArchive.slots).toHaveLength(0);

    // 12. Tenant isolation: another school cannot access planId
    const otherSchool = await createSchool({ modules: ['core', 'timetable'] });
    const otherAdmin = await signedIn(
      ['timetable.schedule.read', 'timetable.schedule.manage'],
      otherSchool,
    );
    await api()
      .patch(`/api/timetable/plans/${planId}`)
      .set('Cookie', otherAdmin.cookie)
      .send({ name: 'Hijack' })
      .expect(404);
  });
});
