import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

describe('Tahfizh weekly recaps', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));
  const path = '/api/tahfizh/recaps';
  beforeAll(async () => { app = await createTestApp(); });
  beforeEach(resetDatabase);
  afterAll(async () => { await closeTestApp(app); await disconnectTestPrisma(); });
  it('calculates weekly and cumulative percentages, preserves zero/no-data distinction and updates without duplicates', async () => {
    const prisma = getTestPrisma();
    const school = await createSchool({ modules: ['core', 'tahfizh'] });
    const student = await createStudent(school);
    const teacher = await prisma.teacher.create({ data: { schoolId: school.id, name: 'Musyrif', gender: 'MALE' } });
    const group = await prisma.tahfizhHalaqah.create({ data: { schoolId: school.id, teacherId: teacher.id, name: 'A' } });
    await prisma.tahfizhMembership.create({ data: { schoolId: school.id, studentId: student.id, halaqahId: group.id } });
    const admin = await signedIn(['tahfizh.recap.read','tahfizh.recap.manage'], school);
    const month = '2025-09';
    const settings = { month, halaqahId: group.id, initialBlocks: 1840, targetBlocks: 80 };
    const week = { month, halaqahId: group.id, week: 1, present: 14, absent: 1, baid: 5, qarib: 5, ziyadah: 5, achievedBlocks: 18 };
    const put = (b: object) => api().put(path+'/'+student.id).set('Cookie', admin.cookie).send(b);
    const read = (w: number) => api().get(path).query({ month, halaqahId: group.id, week: w }).set('Cookie', admin.cookie).expect(200);
    await put(week).expect(400);
    await api().put(path+'/'+student.id+'/target').set('Cookie', admin.cookie).send(settings).expect(200);
    expect((await read(1)).body.rows[0]).toMatchObject({ record: null, attendancePercent: null, targetPercent: null, totalBlocks: 1840 });
    await put(week).expect(200);
    await put({ ...week, week: 2, present: 10, absent: 0, achievedBlocks: 30 }).expect(200);
    expect((await read(1)).body.rows[0]).toMatchObject({ canEdit: true, recapDisabledReason: null, targetDisabledReason: null, attendancePercent: 93.33, monthlyBlocks: 18, targetPercent: 22.5, totalBlocks: 1858 });
    expect((await read(2)).body.rows[0]).toMatchObject({ attendancePercent: 100, monthlyAttendancePercent: 96, monthlyBlocks: 48, targetPercent: 60, totalBlocks: 1888 });
    await put({ ...week, achievedBlocks: 10 }).expect(200);
    expect((await read(2)).body.rows[0]).toMatchObject({ monthlyBlocks: 40, targetPercent: 50, totalBlocks: 1880 });
    expect(await prisma.tahfizhWeeklyRecap.count()).toBe(2);
    await put({ ...week, present: -1 }).expect(400);
    await put({ ...week, week: 6 }).expect(400);
    await put({ ...week, achievedBlocks: 2400 }).expect(400);
    const dashboard = () => api().get(path+'/dashboard').query({ month }).set('Cookie', admin.cookie).expect(200);
    const blank = await createStudent(school);
    await prisma.tahfizhMembership.create({ data: { schoolId: school.id, studentId: blank.id, halaqahId: group.id } });
    const summary = (await dashboard()).body;
    expect(summary.students).toEqual(expect.arrayContaining([
      expect.objectContaining({ student: expect.objectContaining({ id: student.id }), achieved: 40, target: 80, attendance: 96, achievement: 50, present: 24, absent: 1, weeks: 2, baid: 10, qarib: 10, ziyadah: 10, totalBlocks: 1880 }),
      expect.objectContaining({ student: expect.objectContaining({ id: blank.id }), achieved: null, target: null, attendance: null, achievement: null, weeks: 0, latestRecorded: false }),
    ]));
    await put({ ...week, achievedBlocks: 100 }).expect(200);
    expect((await dashboard()).body.students).toEqual(expect.arrayContaining([
      expect.objectContaining({ student: expect.objectContaining({ id: student.id }), achievement: 162.5 }),
    ]));
    await put({ ...week, achievedBlocks: 10 }).expect(200);
    const other = await createSchool({ modules: ['core','tahfizh'] });
    const outsider = await signedIn(['tahfizh.recap.read','tahfizh.recap.manage'], other);
    await api().get(path).query({ month, halaqahId: group.id, week: 1 }).set('Cookie', outsider.cookie).expect(404);
    expect((await api().get(path+'/dashboard').query({ month }).set('Cookie', outsider.cookie).expect(200)).body.students).toEqual([]);
    await api().put(path+'/'+student.id+'/target').set('Cookie', outsider.cookie).send(settings).expect(404);
    const reader = await signedIn(['tahfizh.recap.read'], school);
    await api().put(path+'/'+student.id).set('Cookie', reader.cookie).send(week).expect(403);
    const newStudent = await createStudent(school);
    await prisma.tahfizhMembership.create({ data: { schoolId: school.id, studentId: newStudent.id, halaqahId: group.id } });
    const putNew = (body: object) => api().put(path+'/'+newStudent.id).set('Cookie', admin.cookie).send(body);
    await putNew({ ...week, initialBlocks: 2400, targetBlocks: 80 }).expect(400);
    expect(await prisma.tahfizhBaseline.count({ where: { studentId: newStudent.id } })).toBe(0);
    expect(await prisma.tahfizhMonthlyTarget.count({ where: { studentId: newStudent.id } })).toBe(0);
    await putNew({ ...week, initialBlocks: 175, targetBlocks: 40, achievedBlocks: 10 }).expect(200);
    const newRows = (await read(1)).body.rows as { student: { id: string } }[];
    expect(newRows.find((r) => r.student.id === newStudent.id)).toMatchObject({
      canEdit: true, recapDisabledReason: null, targetDisabledReason: null, initialBlocks: 175, targetBlocks: 40, totalBlocks: 185, targetPercent: 25,
    });
    await putNew({ ...week, initialBlocks: 180, targetBlocks: 40 }).expect(409);
    await putNew({ ...week, month: '2025-10', targetBlocks: 50 }).expect(200);
    expect(await prisma.tahfizhBaseline.count({ where: { studentId: newStudent.id } })).toBe(1);
    expect(await prisma.tahfizhMonthlyTarget.count({ where: { studentId: newStudent.id } })).toBe(2);
    const prior = await api().get(path).query({ month: '2025-08', halaqahId: group.id, week: 1 }).set('Cookie', admin.cookie).expect(200);
    expect((prior.body.rows as { student: { id: string } }[]).find((r) => r.student.id === newStudent.id)).toMatchObject({
      canEdit: false, recapDisabledReason: 'Bulan ini sebelum awal rekap (2025-09)',
    });
    const future = await api().get(path).query({ month: '2099-01', halaqahId: group.id, week: 1 }).set('Cookie', admin.cookie).expect(200);
    expect((future.body.rows as { student: { id: string } }[]).find((r) => r.student.id === newStudent.id)).toMatchObject({
      canEdit: true, recapDisabledReason: 'Pekan belum dimulai',
    });
    await prisma.tahfizhMembership.deleteMany({ where: { schoolId: school.id, studentId: newStudent.id } });
    expect(((await read(1)).body.rows as { student: { id: string } }[]).find((r) => r.student.id === newStudent.id)).toMatchObject({
      canEdit: true, recapDisabledReason: null,
    });


  });
});
