import { ConflictException } from '@nestjs/common';
import { describe, expect, it, jest } from '@jest/globals';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import type { AuditService } from '../../audit/logs/audit.service.js';
import { WebsiteSettingsService } from './website-settings.service.js';

function makeAccess(schoolId = 'school-smk'): Access {
  return {
    sessionId: 'sess-1',
    userId: 'user-1',
    schoolId,
    schoolUserId: 'su-1',
    permissions: new Set(['blog.category.manage']),
    modules: new Set(['core', 'blog']),
  } as unknown as Access;
}

describe('WebsiteSettingsService optimistic locking', () => {
  const initialDate = new Date('2026-12-27T10:00:00.000Z');
  const nextDate = new Date('2026-12-27T10:05:00.000Z');

  function makeService(currentUpdatedAt = initialDate) {
    const updateMock = jest.fn(() => Promise.resolve({ updatedAt: nextDate }));
    const findUniqueModule = jest.fn(() =>
      Promise.resolve({
        config: { heroTitle: 'SMK Ash Shiddiqiyah', tagline: 'Unggul' },
        updatedAt: currentUpdatedAt,
      }),
    );

    const tx = {
      schoolModule: { findUnique: findUniqueModule, update: updateMock },
      school: { update: jest.fn(() => Promise.resolve({})) },
    };

    const prisma = {
      school: {
        findUnique: jest.fn(() => Promise.resolve({ slug: 'smk-ash', institutionType: 'smk' })),
      },
      schoolModule: { findUnique: findUniqueModule },
      major: { findMany: jest.fn(() => Promise.resolve([])) },
      teacher: { findMany: jest.fn(() => Promise.resolve([])) },
      academicExtracurricular: { findMany: jest.fn(() => Promise.resolve([])) },
      $transaction: jest.fn((cb: (client: typeof tx) => Promise<unknown>) => cb(tx)),
    } as unknown as PrismaService;

    const audit = {
      logAccess: jest.fn(() => Promise.resolve()),
    } as unknown as AuditService;

    return { service: new WebsiteSettingsService(prisma, audit), updateMock };
  }

  it('rejects stale update with 409 WEBSITE_CONFIG_CONFLICT without modifying DB', async () => {
    const { service, updateMock } = makeService(nextDate);

    await expect(
      service.updateWebsiteSettings(makeAccess(), {
        heroTitle: 'Versi Lama',
        expectedUpdatedAt: initialDate.toISOString(),
      }),
    ).rejects.toThrow(ConflictException);

    expect(updateMock).not.toHaveBeenCalled();
  });

  it('allows update when expectedUpdatedAt matches and returns new updatedAt', async () => {
    const { service, updateMock } = makeService(initialDate);

    const res = await service.updateWebsiteSettings(makeAccess(), {
      heroTitle: 'Versi Baru',
      expectedUpdatedAt: initialDate.toISOString(),
    });

    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(res.config.heroTitle).toBe('Versi Baru');
    expect(res.updatedAt).toBe(nextDate.toISOString());
  });
});
