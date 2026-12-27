import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { ALLOW_PASSWORD_CHANGE_PENDING_KEY } from '../../../common/decorators/allow-password-change-pending.decorator.js';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator.js';
import { parseCookies } from '../../../common/http/cookies.js';
import { AuthService } from '../login/auth.service.js';
import { setSessionCookie } from './session-cookie.js';
import { SESSION_COOKIE } from './session-token.js';

export const PASSWORD_CHANGE_REQUIRED = 'PASSWORD_CHANGE_REQUIRED';
export const SCHOOL_CONTEXT_MISMATCH = 'SCHOOL_CONTEXT_MISMATCH';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const SCHOOL_CONTEXT_EXEMPT_PREFIXES = ['/api/auth/', '/api/platform/', '/api/public/'];

function isSchoolContextExempt(req: Request): boolean {
  const path = (req.originalUrl || req.url || '').split('?')[0];
  return SCHOOL_CONTEXT_EXEMPT_PREFIXES.some((prefix) => path.startsWith(prefix));
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, targets);
    if (isPublic) return true;

    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
    const session = token ? await this.auth.validateSession(token) : null;
    if (!token || !session) throw new UnauthorizedException('Sesi tidak valid atau sudah berakhir');

    if (MUTATING_METHODS.has(req.method.toUpperCase()) && !isSchoolContextExempt(req)) {
      const rawSchoolHeader = req.headers['x-school-id'];
      const expectedSchoolId = typeof rawSchoolHeader === 'string' ? rawSchoolHeader.trim() : '';
      if (expectedSchoolId && expectedSchoolId !== session.schoolId) {
        throw new ConflictException({
          code: SCHOOL_CONTEXT_MISMATCH,
          message:
            'Sekolah aktif sudah berpindah di tab lain. Muat ulang halaman sebelum menyimpan agar data sekolah tidak tertimpa.',
        });
      }
    }

    req.authSession = {
      sessionId: session.sessionId,
      userId: session.userId,
      schoolId: session.schoolId,
      schoolUserId: session.schoolUserId,
    };
    if (session.refreshed) setSessionCookie(http.getResponse<Response>(), token, session.expiresAt);

    if (
      session.mustChangePassword &&
      !this.reflector.getAllAndOverride<boolean | undefined>(
        ALLOW_PASSWORD_CHANGE_PENDING_KEY,
        targets,
      )
    ) {
      throw new ForbiddenException({
        code: PASSWORD_CHANGE_REQUIRED,
        message: 'Anda wajib mengganti kata sandi sebelum melanjutkan',
      });
    }
    return true;
  }
}
