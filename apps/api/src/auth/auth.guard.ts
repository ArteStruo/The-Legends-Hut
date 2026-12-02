import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import type { Role } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ROLES_KEY } from './roles.decorator.js';
import { ACCESS_COOKIE, REFRESH_COOKIE, verifyToken } from './tokens.js';
import { AuthService } from './auth.service.js';

/**
 * Global guard. Routes without @Roles are public. Staff routes need a valid
 * session; an expired access cookie is renewed from the refresh cookie. The
 * user's role and active flag are read from the database on every request, so
 * a deactivated or demoted account loses access at once.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (!roles) return true;

    const req = ctx.switchToHttp().getRequest<Request>();
    const res = ctx.switchToHttp().getResponse<Response>();

    let session: { userId: string; tokenVersion: string } | null = null;
    const access = req.cookies?.[ACCESS_COOKIE];
    if (access) session = await verifyToken(access, 'access').catch(() => null);
    let refreshed = false;
    if (!session) {
      const refresh = req.cookies?.[REFRESH_COOKIE];
      if (refresh) session = await verifyToken(refresh, 'refresh').catch(() => null);
      refreshed = !!session;
    }
    if (!session) throw new UnauthorizedException('Please sign in.');

    const user = await this.prisma.user.findUnique({ where: { id: session.userId } });
    if (!user || !user.isActive || this.auth.tokenVersion(user) !== session.tokenVersion) {
      this.auth.clearCookies(res);
      throw new UnauthorizedException('Your session has ended. Please sign in again.');
    }
    if (refreshed) await this.auth.issueCookies(res, user);

    const allowed = roles.includes(user.role) || user.role === 'SUPER_ADMIN';
    if (!allowed) throw new ForbiddenException('You do not have access to this.');

    req.user = { id: user.id, email: user.email, name: user.name, role: user.role };
    return true;
  }
}
