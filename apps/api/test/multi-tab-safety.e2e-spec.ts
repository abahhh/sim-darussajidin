import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createSession, createUser } from './factories.js';
import { errOf, httpOf } from './helpers.js';

const ADMIN_PERMS: PermissionCode[] = [
  'blog.post.read',
  'blog.post.write',
  'blog.category.manage',
  'core.student.read',
  'core.student.manage',
  'attendance.settings.manage',
];

async function grantMembership(
  userId: string,
  schoolId: string,
  permissions: PermissionCode[],
): Promise<void> {
  const prisma = getTestPrisma();
  const schoolUser = await prisma.schoolUser.create({
    data: { schoolId, userId, status: 'ACTIVE' },
  });
  const perms = await prisma.permission.findMany({
    where: { code: { in: permissions } },
  });
  const role = await prisma.role.create({
    data: {
      schoolId,
      name: `Admin ${schoolId.slice(0, 6)}`,
      isSystem: false,
      permissions: { create: perms.map((p) => ({ permissionId: p.id })) },
    },
  });
  await prisma.schoolUserRole.create({
    data: { schoolId, schoolUserId: schoolUser.id, roleId: role.id, scopeType: 'SCHOOL' },
  });
}

describe('multi-tab school isolation, optimistic locking, and resilient config (E2E)', () => {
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

  it('blocks cross-school overwrite on website, student, and attendance when another tab switches school', async () => {
    const prisma = getTestPrisma();
    const smp = await createSchool({
      name: 'SMP Yayasan',
      modules: ['core', 'blog', 'attendance'],
    });
    const smk = await createSchool({
      name: 'SMK Yayasan',
      modules: ['core', 'blog', 'attendance'],
    });

    // Seed real SMK website data first
    await prisma.schoolModule.update({
      where: { schoolId_moduleKey: { schoolId: smk.id, moduleKey: 'blog' } },
      data: {
        config: {
          heroTitle: 'SMK Ash Shiddiqiyah Asli',
          tagline: 'Siap Kerja & Berakhlak',
          layoutPreset: 'vocational',
        },
      },
    });

    const { user } = await createUser({ school: smp, permissions: ADMIN_PERMS });
    await grantMembership(user.id, smk.id, ADMIN_PERMS);
    const { cookie: sharedBrowserCookie } = await createSession({ user, school: smp });

    // Tab 1 opens SMP settings (locked to smp.id)
    const tab1Get = await api().get('/api/blog/settings').set('Cookie', sharedBrowserCookie);
    expect(tab1Get.status).toBe(200);

    // Tab 2 switches the shared session cookie to SMK
    const switchRes = await api()
      .post('/api/auth/switch-school')
      .set('Cookie', sharedBrowserCookie)
      .send({ schoolId: smk.id });
    expect(switchRes.status).toBe(200);

    // Tab 1 tries to save SMP website settings (sending X-School-Id: smp.id) -> MUST be blocked!
    const staleWebsiteSave = await api()
      .put('/api/blog/settings')
      .set('Cookie', sharedBrowserCookie)
      .set('X-School-Id', smp.id)
      .send({
        heroTitle: 'SMP Data Menimpa SMK',
        tagline: 'Salah Sekolah',
        layoutPreset: 'classic',
      });
    expect(staleWebsiteSave.status).toBe(409);
    expect(errOf(staleWebsiteSave).code).toBe('SCHOOL_CONTEXT_MISMATCH');

    // Tab 1 tries to create a student (core module) with X-School-Id: smp.id -> MUST be blocked!
    const staleStudentCreate = await api()
      .post('/api/core/students')
      .set('Cookie', sharedBrowserCookie)
      .set('X-School-Id', smp.id)
      .send({ nis: '99001', name: 'Siswa Salah Sekolah', gender: 'MALE' });
    expect(staleStudentCreate.status).toBe(409);
    expect(errOf(staleStudentCreate).code).toBe('SCHOOL_CONTEXT_MISMATCH');

    // Tab 1 tries to update attendance settings with X-School-Id: smp.id -> MUST be blocked!
    const staleAttendanceSave = await api()
      .put('/api/attendance/settings')
      .set('Cookie', sharedBrowserCookie)
      .set('X-School-Id', smp.id)
      .send({ schoolDays: [1, 2, 3, 4, 5], correctionDays: 14 });
    expect(staleAttendanceSave.status).toBe(409);
    expect(errOf(staleAttendanceSave).code).toBe('SCHOOL_CONTEXT_MISMATCH');

    // Verify SMK website data & student count are 100% untouched!
    const smkCheck = await api().get('/api/blog/settings').set('Cookie', sharedBrowserCookie);
    expect(smkCheck.status).toBe(200);
    expect(
      (smkCheck.body as { config: { heroTitle: string; layoutPreset: string } }).config,
    ).toMatchObject({
      heroTitle: 'SMK Ash Shiddiqiyah Asli',
      layoutPreset: 'vocational',
    });
    const smkStudents = await prisma.student.count({ where: { schoolId: smk.id } });
    expect(smkStudents).toBe(0);
  });

  it('prevents same-school concurrent overwrite across two tabs/browsers via expectedUpdatedAt optimistic locking', async () => {
    const smk = await createSchool({ name: 'SMK Bersama', modules: ['core', 'blog'] });
    const admin1 = await createUser({ school: smk, permissions: ADMIN_PERMS });
    const admin2 = await createUser({ school: smk, permissions: ADMIN_PERMS });
    const { cookie: browser1 } = await createSession({ user: admin1.user, school: smk });
    const { cookie: browser2 } = await createSession({ user: admin2.user, school: smk });

    // Both browsers load SMK website settings at T1
    const load1 = await api().get('/api/blog/settings').set('Cookie', browser1);
    const load2 = await api().get('/api/blog/settings').set('Cookie', browser2);
    expect(load1.status).toBe(200);
    expect(load2.status).toBe(200);
    const t1 = (load1.body as { updatedAt: string }).updatedAt;
    expect(typeof t1).toBe('string');

    // Browser 2 saves gallery/hero update first with expectedUpdatedAt = T1 -> succeeds!
    const save2 = await api()
      .put('/api/blog/settings')
      .set('Cookie', browser2)
      .set('X-School-Id', smk.id)
      .send({
        heroTitle: 'Update Terbaru dari Browser 2',
        expectedUpdatedAt: t1,
      });
    expect(save2.status).toBe(200);
    const t2 = (save2.body as { updatedAt: string }).updatedAt;
    expect(t2).not.toBe(t1);

    // Browser 1 tries to save its stale form (expectedUpdatedAt = T1) -> MUST be blocked with 409!
    const staleSave1 = await api()
      .put('/api/blog/settings')
      .set('Cookie', browser1)
      .set('X-School-Id', smk.id)
      .send({
        heroTitle: 'Data Lama Browser 1',
        expectedUpdatedAt: t1,
      });
    expect(staleSave1.status).toBe(409);
    expect(errOf(staleSave1).code).toBe('WEBSITE_CONFIG_CONFLICT');

    // Verify Browser 2's data is preserved intact
    const verify = await api().get('/api/blog/settings').set('Cookie', browser1);
    expect((verify.body as { config: { heroTitle: string } }).config.heroTitle).toBe(
      'Update Terbaru dari Browser 2',
    );

    // After Browser 1 reloads (gets T2), saving with T2 succeeds!
    const retrySave1 = await api()
      .put('/api/blog/settings')
      .set('Cookie', browser1)
      .set('X-School-Id', smk.id)
      .send({
        heroTitle: 'Update Setelah Reload',
        expectedUpdatedAt: t2,
      });
    expect(retrySave1.status).toBe(200);
    expect((retrySave1.body as { config: { heroTitle: string } }).config.heroTitle).toBe(
      'Update Setelah Reload',
    );
  });

  it('recovers valid website fields even if one field in DB JSON is corrupted', async () => {
    const prisma = getTestPrisma();
    const smk = await createSchool({ name: 'SMK Resilient', modules: ['core', 'blog'] });
    await prisma.school.update({ where: { id: smk.id }, data: { slug: 'smk-resilient' } });
    await prisma.schoolModule.update({
      where: { schoolId_moduleKey: { schoolId: smk.id, moduleKey: 'blog' } },
      data: {
        config: {
          layoutPreset: 'non-existent-theme',
          latitude: 'corrupted-coord',
          heroTitle: 'SMK Data Tetap Selamat',
          tagline: 'Tidak Hilang ke Default',
          principalName: 'Kepala Sekolah Asli',
          vision: 'Visi Tetap Utuh',
        },
      },
    });

    const { user } = await createUser({ school: smk, permissions: ADMIN_PERMS });
    const { cookie } = await createSession({ user, school: smk });

    const settingsRes = await api().get('/api/blog/settings').set('Cookie', cookie);
    expect(settingsRes.status).toBe(200);
    const cfg = (settingsRes.body as { config: Record<string, unknown> }).config;
    expect(cfg.layoutPreset).toBe('classic');
    expect(cfg.latitude).toBeNull();
    expect(cfg.heroTitle).toBe('SMK Data Tetap Selamat');
    expect(cfg.tagline).toBe('Tidak Hilang ke Default');
    expect(cfg.principalName).toBe('Kepala Sekolah Asli');
    expect(cfg.vision).toBe('Visi Tetap Utuh');

    // Public endpoint also preserves all valid fields
    const pubRes = await api().get('/api/public/blog/smk-resilient/home');
    expect(pubRes.status).toBe(200);
    expect(
      (pubRes.body as { website: { heroTitle: string; vision: string } }).website,
    ).toMatchObject({
      heroTitle: 'SMK Data Tetap Selamat',
      vision: 'Visi Tetap Utuh',
    });
  });

  it('allows two different browsers to edit two different schools in parallel with zero conflict', async () => {
    const smp = await createSchool({ name: 'SMP Paralel', modules: ['core', 'blog'] });
    const smk = await createSchool({ name: 'SMK Paralel', modules: ['core', 'blog'] });
    const { user } = await createUser({ school: smp, permissions: ADMIN_PERMS });
    await grantMembership(user.id, smk.id, ADMIN_PERMS);

    // Two separate browser sessions (Chrome on SMP, Firefox on SMK)
    const { cookie: chromeOnSmp } = await createSession({ user, school: smp });
    const { cookie: firefoxOnSmk } = await createSession({ user, school: smk });

    const [resSmp, resSmk] = await Promise.all([
      api()
        .put('/api/blog/settings')
        .set('Cookie', chromeOnSmp)
        .set('X-School-Id', smp.id)
        .send({ heroTitle: 'Hero SMP Paralel' }),
      api()
        .put('/api/blog/settings')
        .set('Cookie', firefoxOnSmk)
        .set('X-School-Id', smk.id)
        .send({ heroTitle: 'Hero SMK Paralel' }),
    ]);

    expect(resSmp.status).toBe(200);
    expect(resSmk.status).toBe(200);
    expect((resSmp.body as { config: { heroTitle: string } }).config.heroTitle).toBe(
      'Hero SMP Paralel',
    );
    expect((resSmk.body as { config: { heroTitle: string } }).config.heroTitle).toBe(
      'Hero SMK Paralel',
    );
  });
});
