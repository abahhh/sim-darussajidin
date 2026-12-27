import { jest } from '@jest/globals';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { resolveCustomDomainSchoolId } from './request-host.js';

describe('resolveCustomDomainSchoolId', () => {
  it('returns schoolId for verified school custom domain including www prefix', async () => {
    const findFirst = jest.fn<() => Promise<unknown>>().mockResolvedValueOnce({ id: 'school-1' });
    const prisma = {
      school: { findFirst },
      platformSetting: { findUnique: jest.fn() },
    } as unknown as PrismaService;

    const result = await resolveCustomDomainSchoolId(prisma, 'www.smk.ypkm-ashshiddiqiyah.sch.id');
    expect(result).toBe('school-1');
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          customDomain: {
            in: ['www.smk.ypkm-ashshiddiqiyah.sch.id', 'smk.ypkm-ashshiddiqiyah.sch.id'],
          },
          customDomainVerifiedAt: { not: null },
          status: 'ACTIVE',
        },
      }),
    );
  });

  it('returns undefined (allows login) for configured institution portal custom domain', async () => {
    const prisma = {
      school: { findFirst: jest.fn<() => Promise<unknown>>().mockResolvedValue(null) },
      platformSetting: {
        findUnique: jest.fn<() => Promise<unknown>>().mockResolvedValue({
          value: { customDomain: 'ypkm-ashshiddiqiyah.sch.id' },
        }),
      },
    } as unknown as PrismaService;

    await expect(
      resolveCustomDomainSchoolId(prisma, 'ypkm-ashshiddiqiyah.sch.id'),
    ).resolves.toBeUndefined();
    await expect(
      resolveCustomDomainSchoolId(prisma, 'www.ypkm-ashshiddiqiyah.sch.id'),
    ).resolves.toBeUndefined();
  });

  it('returns null (rejects login) for unknown domain', async () => {
    const prisma = {
      school: { findFirst: jest.fn<() => Promise<unknown>>().mockResolvedValue(null) },
      platformSetting: {
        findUnique: jest.fn<() => Promise<unknown>>().mockResolvedValue({
          value: { customDomain: 'ypkm-ashshiddiqiyah.sch.id' },
        }),
      },
    } as unknown as PrismaService;

    await expect(resolveCustomDomainSchoolId(prisma, 'evil.example.com')).resolves.toBeNull();
  });
});
