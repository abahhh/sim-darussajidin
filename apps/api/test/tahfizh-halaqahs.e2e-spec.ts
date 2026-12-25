import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

describe('Tahfizh halaqahs', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));
  const path = '/api/tahfizh/halaqahs';
  beforeAll(async () => { app = await createTestApp(); });
  beforeEach(resetDatabase);
  afterAll(async () => { await closeTestApp(app); await disconnectTestPrisma(); });

  it('assigns one active musyrif and unique current members, edits and deactivates empty groups', async () => {
    const school = await createSchool({ modules: ['core', 'tahfizh'] });
    const teacher = await getTestPrisma().teacher.create({ data: { schoolId: school.id, name: 'Musyrif 1', gender: 'MALE' } });
    const s = await createStudent(school);
    const admin = await signedIn(['tahfizh.halaqah.read', 'tahfizh.halaqah.manage'], school);
    const body = { name: 'Halaqah A', teacherId: teacher.id, isActive: true, studentIds: [s.id] };
    const post = (value: object) => api().post(path).set('Cookie', admin.cookie).send(value);
    const created = await post(body).expect(201);
    const { id } = created.body as { id: string };
    await post({ ...body, name: 'halaqah a', studentIds: [] }).expect(409);
    await post({ ...body, name: 'B' }).expect(409);
    const put = (value: object) => api().put(path + '/' + id).set('Cookie', admin.cookie).send(value);
    await put({ ...body, isActive: false }).expect(400);
    await put({ ...body, studentIds: [], isActive: false }).expect(200);
    await post({ ...body, name: 'B' }).expect(201);
    const listed = await api().get(path).set('Cookie', admin.cookie).expect(200);
    expect((listed.body as { data: unknown[] }).data).toHaveLength(2);
  });

  it('denies foreign school records, unauthorized writes and unauthorized reads', async () => {
    const school = await createSchool({ modules: ['core', 'tahfizh'] });
    const foreign = await createSchool({ modules: ['core', 'tahfizh'] });
    const teacher = await getTestPrisma().teacher.create({ data: { schoolId: school.id, name: 'Musyrif 1', gender: 'MALE' } });
    const s = await createStudent(foreign);
    const admin = await signedIn(['tahfizh.halaqah.read', 'tahfizh.halaqah.manage'], school);
    const body = { name: 'A', teacherId: teacher.id, isActive: true, studentIds: [s.id] };
    await api().post(path).set('Cookie', admin.cookie).send(body).expect(400);
    const foreignAdmin = await signedIn(['tahfizh.halaqah.read', 'tahfizh.halaqah.manage'], foreign);
    await api().post(path).set('Cookie', foreignAdmin.cookie).send({ ...body, studentIds: [] }).expect(400);
    const readOnly = await signedIn(['tahfizh.halaqah.read'], school);
    await api().get(path).set('Cookie', readOnly.cookie).expect(200);
    await api().get(path + '/options').set('Cookie', readOnly.cookie).expect(403);
    await api().post(path).set('Cookie', readOnly.cookie).send(body).expect(403);
    const noAccess = await signedIn(['core.student.read'], school);
    await api().get(path).set('Cookie', noAccess.cookie).expect(403);
  });
});
