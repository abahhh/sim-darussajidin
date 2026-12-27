import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createStudent } from './factories.js';
import { httpOf } from './helpers.js';
import { portalLogin, portalLoginAs } from './portal-helpers.js';

describe('Tahfizh read-only student portal', () => {
  let app: INestApplication;
  const path = '/api/portal/tahfizh';
  const api = () => request(httpOf(app));
  beforeAll(async () => { app = await createTestApp(); });
  beforeEach(resetDatabase);
  afterAll(async () => { await closeTestApp(app); await disconnectTestPrisma(); });

  it('returns only the session student, preserves missing data and cumulative exam scores', async () => {
    const prisma = getTestPrisma();
    const { school, student, cookie } = await portalLogin(app, ['core', 'tahfizh']);
    const otherStudent = await createStudent(school);
    const otherSession = await portalLoginAs(app, school, otherStudent);
    const outsider = await portalLogin(app, ['core', 'tahfizh']);
    const teacher = await prisma.teacher.create({ data: { schoolId: school.id, name: 'Musyrif', gender: 'MALE' } });
    const halaqah = await prisma.tahfizhHalaqah.create({ data: { schoolId: school.id, teacherId: teacher.id, name: 'A' } });
    await prisma.tahfizhMembership.create({ data: { schoolId: school.id, studentId: student.id, halaqahId: halaqah.id } });
    const date = new Date('2025-09-01T00:00:00.000Z');
    const scope = { schoolId: school.id, studentId: student.id };
    await prisma.tahfizhBaseline.create({ data: { ...scope, startMonth: date, initialBlocks: 175 } });
    await prisma.tahfizhMonthlyTarget.create({ data: { ...scope, month: date, targetBlocks: 20 } });
    await prisma.tahfizhWeeklyRecap.create({ data: { ...scope, halaqahId: halaqah.id, periodStart: date, present: 9, absent: 1, baid: 7, qarib: 8, ziyadah: 9, achievedBlocks: 30 } });
    await prisma.tahfizhExamScore.createMany({ data: [{ ...scope, page: 2, score: 80 }, { ...scope, page: 22, score: 100 }] });
    await prisma.tahfizhExamScore.create({ data: { schoolId: school.id, studentId: otherStudent.id, page: 2, score: 5 } });

    await api().get(path).expect(401);
    const res = await api().get(path).query({ month: '2025-09' }).set('Cookie', cookie).expect(200);
    expect(res.headers['cache-control']).toContain('no-store');
    expect(res.body).toMatchObject({ totalBlocks: 205, level: 1, halaqah: { name: 'A' }, monthly: { attendance: 90, achievedBlocks: 30, targetBlocks: 20, achievement: 150, baid: 7, qarib: 8, ziyadah: 9 }, exams: { testedPages: 2, average: 90 } });
    expect(res.body.weeks[1].record).toBeNull();
    const other = await api().get(path).query({ month: '2025-09' }).set('Cookie', otherSession.cookie).expect(200);
    expect(other.body).toMatchObject({ totalBlocks: null, halaqah: null, monthly: { recordCount: 0, attendance: null, achievedBlocks: null, achievement: null }, exams: { testedPages: 1, average: 5 } });
    const outside = await api().get(path).query({ month: '2025-09' }).set('Cookie', outsider.cookie).expect(200);
    expect(outside.body).toMatchObject({ totalBlocks: null, halaqah: null, exams: { testedPages: 0, average: null } });
    await api().get(path).query({ month: '2025-09', studentId: student.id }).set('Cookie', otherSession.cookie).expect(400);
    await api().get(path).query({ month: '2099-01' }).set('Cookie', cookie).expect(400);
  });

  it('rejects disabled modules and invalid month format', async () => {
    const disabled = await portalLogin(app, ['core']);
    await api().get(path).set('Cookie', disabled.cookie).expect(403);
    const enabled = await portalLogin(app, ['core', 'tahfizh']);
    await api().get(path).query({ month: '2025-99' }).set('Cookie', enabled.cookie).expect(400);
  });
});
