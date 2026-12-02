import { Injectable, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import type { Response } from 'express';
import type { User } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { ACCESS_COOKIE, ACCESS_TTL_S, REFRESH_COOKIE, REFRESH_TTL_S, signToken } from './tokens.js';

/** A real bcrypt hash of a random string, compared when the email is unknown so timing doesn't reveal accounts. */
const DUMMY_HASH = bcrypt.hashSync('legends-hut-timing-guard', 12);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Changes when the password changes, which signs out every other session. */
  tokenVersion(user: Pick<User, 'passwordHash'>) {
    return user.passwordHash.slice(-12);
  }

  async login(emailInput: string, password: string, res: Response) {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok || !user.isActive) throw new UnauthorizedException('Email or password is incorrect.');
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await this.issueCookies(res, user);
    await this.audit.log(user.id, 'auth.login', 'User', user.id);
    return this.publicUser(user);
  }

  async issueCookies(res: Response, user: User) {
    const v = this.tokenVersion(user);
    const secure = process.env.NODE_ENV === 'production';
    const base = { httpOnly: true, sameSite: 'lax' as const, secure, path: '/' };
    res.cookie(ACCESS_COOKIE, await signToken(user.id, 'access', v), { ...base, maxAge: ACCESS_TTL_S * 1000 });
    res.cookie(REFRESH_COOKIE, await signToken(user.id, 'refresh', v), { ...base, maxAge: REFRESH_TTL_S * 1000 });
  }

  clearCookies(res: Response) {
    res.clearCookie(ACCESS_COOKIE, { path: '/' });
    res.clearCookie(REFRESH_COOKIE, { path: '/' });
  }

  async changePassword(userId: string, current: string, next: string, res: Response) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!(await bcrypt.compare(current, user.passwordHash))) {
      throw new UnauthorizedException('Your current password is incorrect.');
    }
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await bcrypt.hash(next, 12) },
    });
    await this.issueCookies(res, updated);
    await this.audit.log(userId, 'auth.change_password', 'User', userId);
  }

  publicUser(u: User) {
    return { id: u.id, name: u.name, email: u.email, role: u.role };
  }
}
