import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { todayIn } from '../src/common/utils/dates.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, resetDatabase } from './db.js';
import { createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

describe('Tahfizh setoran', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));
  beforeAll(async () => { app = await createTestApp(); });
  beforeEach(resetDatabase);
  afterAll(async () => { await closeTestApp(app); await disconnectTestPrisma(); });

  it('records attempts, rejects overlapping accepted Ziyadah, and allows audited void', async () => {
    const school = await createSchool({ modules: ['core', 'tahfizh'] });
    const student = await createStudent(school);
    const admin = await signedIn(['tahfizh.record.read', 'tahfizh.record.create', 'tahfizh.record.void'], school);
    const date = todayIn(school.timezone);
    const body = { studentId: student.id, date, kind: 'ZIYADAH', grade: 'JAYYID', pageFrom: 1, pageTo: 1, blockFrom: 1, blockTo: 4 };
    const post = (value: object) => api().post('/api/tahfizh/records').set('Cookie', admin.cookie).send(value);
    await post(body).expect(201);
    const accepted = await post({ ...body, grade: 'MUMTAZ' }).expect(201);
    const { id } = accepted.body as { id: string };
    await post({ ...body, grade: 'MUMTAZ' }).expect(409);
    await post({ ...body, blockFrom: 5 }).expect(400);
    await post({ studentId: student.id, date, kind: 'MUROJAAH_QARIB', grade: 'MUMTAZ', surah: 'Al-Baqarah', ayahFrom: 1, ayahTo: 5 }).expect(201);
    await api().post(`/api/tahfizh/records/${id}/void`).set('Cookie', admin.cookie).send({ reason: 'Koreksi pencatatan' }).expect(201);
    await post({ ...body, grade: 'MUMTAZ' }).expect(201);
    const listed = await api().get(`/api/tahfizh/records?month=${date.slice(0,7)}`).set('Cookie', admin.cookie).expect(200);
    expect((listed.body as { data: unknown[] }).data).toHaveLength(4);
  });

  it('denies foreign-school IDs, missing permission and inactive module', async () => {
    const school = await createSchool({ modules: ['core', 'tahfizh'] });
    const foreign = await createSchool({ modules: ['core', 'tahfizh'] });
    const student = await createStudent(foreign);
    const admin = await signedIn(['tahfizh.record.read', 'tahfizh.record.create'], school);
    const body = { studentId: student.id, date: todayIn(school.timezone), kind: 'MUROJAAH_BAID', grade: 'MUMTAZ', pageFrom: 1, pageTo: 4 };
    await api().post('/api/tahfizh/records').set('Cookie', admin.cookie).send(body).expect(404);
    const none = await signedIn(['core.student.read'], school);
    await api().get('/api/tahfizh/records').set('Cookie', none.cookie).expect(403);
    const disabled = await createSchool({ modules: ['tahfizh'], enabled: false });
    const disabledUser = await signedIn(['tahfizh.record.read'], disabled);
    await api().get('/api/tahfizh/records').set('Cookie', disabledUser.cookie).expect(403);
  });
});
