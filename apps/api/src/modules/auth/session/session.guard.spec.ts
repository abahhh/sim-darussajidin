import { ConflictException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, jest } from '@jest/globals';
import type { AuthService } from '../login/auth.service.js';
import { SCHOOL_CONTEXT_MISMATCH, SessionGuard } from './session.guard.js';
import { SESSION_COOKIE } from './session-token.js';

function makeContext(opts: {
  method?: string;
  url?: string;
  cookie?: string;
  schoolHeader?: string;
}): ExecutionContext {
  const req = {
    method: opts.method ?? 'PUT',
    originalUrl: opts.url ?? '/api/blog/settings',
    url: opts.url ?? '/api/blog/settings',
    headers: {
      cookie: opts.cookie ?? `${SESSION_COOKIE}=valid-token`,
      ...(opts.schoolHeader !== undefined ? { 'x-school-id': opts.schoolHeader } : {}),
    },
  };
  const res = { cookie: jest.fn() };
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => res,
    }),
  } as unknown as ExecutionContext;
}

function makeGuard(activeSchoolId = 'school-smk') {
  const reflector = {
    getAllAndOverride: jest.fn(() => false),
  } as unknown as Reflector;
  const auth = {
    validateSession: jest.fn(() =>
      Promise.resolve({
        sessionId: 'sess-1',
        userId: 'user-1',
        schoolId: activeSchoolId,
        schoolUserId: 'su-1',
        mustChangePassword: false,
        refreshed: false,
        expiresAt: new Date(Date.now() + 60_000),
      }),
    ),
  } as unknown as AuthService;
  return new SessionGuard(reflector, auth);
}

describe('SessionGuard X-School-Id multi-tab protection', () => {
  it('allows mutating request when X-School-Id matches active session school', async () => {
    const guard = makeGuard('school-smk');
    const ctx = makeContext({
      method: 'PUT',
      url: '/api/blog/settings',
      schoolHeader: 'school-smk',
    });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
  });

  it('rejects mutating request with 409 SCHOOL_CONTEXT_MISMATCH when X-School-Id differs', async () => {
    const guard = makeGuard('school-smk');
    const ctx = makeContext({
      method: 'PUT',
      url: '/api/blog/settings',
      schoolHeader: 'school-smp',
    });
    await expect(guard.canActivate(ctx)).rejects.toThrow(ConflictException);
    try {
      await guard.canActivate(ctx);
    } catch (err) {
      expect(err).toBeInstanceOf(ConflictException);
      expect((err as ConflictException).getResponse()).toMatchObject({
        code: SCHOOL_CONTEXT_MISMATCH,
      });
    }
  });

  it('allows GET requests even when X-School-Id differs', async () => {
    const guard = makeGuard('school-smk');
    const ctx = makeContext({
      method: 'GET',
      url: '/api/blog/settings',
      schoolHeader: 'school-smp',
    });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
  });

  it('allows exempt auth and platform routes regardless of X-School-Id', async () => {
    const guard = makeGuard('school-smk');
    await expect(
      guard.canActivate(
        makeContext({
          method: 'POST',
          url: '/api/auth/switch-school',
          schoolHeader: 'school-smp',
        }),
      ),
    ).resolves.toBe(true);
    await expect(
      guard.canActivate(
        makeContext({
          method: 'PUT',
          url: '/api/platform/institution',
          schoolHeader: 'school-smp',
        }),
      ),
    ).resolves.toBe(true);
  });

  it('allows mutating requests without X-School-Id header (backwards compatible)', async () => {
    const guard = makeGuard('school-smk');
    const ctx = makeContext({
      method: 'POST',
      url: '/api/core/students',
    });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
  });
});
