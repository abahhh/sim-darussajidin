import type { Request } from 'express';
import { env } from '../../config/env.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { isAppDomain } from '../../modules/domains/shared/domain-dns.js';

export function normalizeRequestHost(raw?: string): string {
  if (!raw) return '';
  const first = raw.split(',')[0]?.trim() ?? '';
  return first
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/:\d+$/, '')
    .replace(/\.$/, '');
}

export function extractRequestHost(req: Pick<Request, 'hostname' | 'headers'>): string {
  const fromExpress = normalizeRequestHost(req.hostname);
  if (fromExpress) return fromExpress;
  const hostHeader = typeof req.headers.host === 'string' ? req.headers.host : undefined;
  return normalizeRequestHost(hostHeader);
}

export function isPrimaryOrLocalHost(
  host: string,
  appDomain: string = env.PUBLIC_APP_DOMAIN,
): boolean {
  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.localhost')) return true;
  if (/^[\d.]+$/.test(host) || host.includes(':')) return true;
  return isAppDomain(host, appDomain);
}

/**
 * Returns:
 * - `undefined`: request is on primary app domain, institution portal custom domain, or localhost/IP (no single-school lock).
 * - `string`: verified active schoolId bound to this custom domain.
 * - `null`: unknown, unverified, or suspended custom domain (caller must reject login).
 */
export async function resolveCustomDomainSchoolId(
  prisma: PrismaService,
  rawHost?: string,
): Promise<string | null | undefined> {
  const host = normalizeRequestHost(rawHost);
  if (isPrimaryOrLocalHost(host)) return undefined;
  const apexHost = host.replace(/^www\./, '');
  const candidates = host === apexHost ? [host] : [host, apexHost];
  const school = await prisma.school.findFirst({
    where: {
      customDomain: candidates.length === 1 ? host : { in: candidates },
      customDomainVerifiedAt: { not: null },
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  if (school) return school.id;

  const instRow = await prisma.platformSetting?.findUnique({
    where: { key: 'institution_portal' },
    select: { value: true },
  });
  const instRaw =
    instRow?.value && typeof instRow.value === 'object'
      ? (instRow.value as Record<string, unknown>).customDomain
      : undefined;
  const instDomain =
    typeof instRaw === 'string'
      ? normalizeRequestHost(instRaw.replace(/^https?:\/\//i, '').replace(/\/.*$/, ''))
      : '';
  const instApex = instDomain.replace(/^www\./, '');
  if (instApex && instApex === apexHost) {
    return undefined;
  }
  return null;
}
