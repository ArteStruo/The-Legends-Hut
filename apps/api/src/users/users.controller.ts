import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Patch, Post } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { CurrentUser, SuperAdminOnly } from '../auth/roles.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { email, name } from '../common/schemas.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { Prisma } from '../generated/prisma/client.js';

const password = z.string().min(10, 'Use at least 10 characters').max(200);
const createSchema = z.object({ name, email, role: z.enum(['ADMIN', 'SUPER_ADMIN']).default('ADMIN'), password });
const patchSchema = z.object({ name: name.optional(), role: z.enum(['ADMIN', 'SUPER_ADMIN']).optional(), isActive: z.boolean().optional() });
const resetSchema = z.object({ password });

const select = { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true, createdAt: true } as const;

/** Staff accounts, managed by the super admin only (project plan, 3.4). */
@Controller('admin/users')
@SuperAdminOnly()
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  list() {
    return this.prisma.user.findMany({ select, orderBy: [{ isActive: 'desc' }, { createdAt: 'asc' }] });
  }

  @Post()
  async create(@CurrentUser() me: AuthUser, @Body({ schema: createSchema }) body: z.infer<typeof createSchema>) {
    try {
      const user = await this.prisma.user.create({
        data: { name: body.name, email: body.email, role: body.role, passwordHash: await bcrypt.hash(body.password, 12) },
        select,
      });
      await this.audit.log(me.id, 'user.create', 'User', user.id, undefined, user);
      return user;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new BadRequestException({ message: 'That email already has an account.', fieldErrors: { email: 'Already in use' } });
      }
      throw e;
    }
  }

  @Patch(':id')
  async update(@CurrentUser() me: AuthUser, @Param('id') id: string, @Body({ schema: patchSchema }) body: z.infer<typeof patchSchema>) {
    const before = await this.prisma.user.findUnique({ where: { id }, select });
    if (!before) throw new NotFoundException();
    if (id === me.id && (body.isActive === false || body.role === 'ADMIN')) {
      throw new BadRequestException({ message: "You can't deactivate or demote your own account." });
    }
    if (before.role === 'SUPER_ADMIN' && (body.role === 'ADMIN' || body.isActive === false)) {
      const supers = await this.prisma.user.count({ where: { role: 'SUPER_ADMIN', isActive: true } });
      if (supers <= 1) throw new BadRequestException({ message: 'There must always be at least one active super admin.' });
    }
    const user = await this.prisma.user.update({ where: { id }, data: body, select });
    await this.audit.log(me.id, 'user.update', 'User', id, before, user);
    return user;
  }

  @Post(':id/password')
  async resetPassword(@CurrentUser() me: AuthUser, @Param('id') id: string, @Body({ schema: resetSchema }) body: z.infer<typeof resetSchema>) {
    const exists = await this.prisma.user.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException();
    // A new hash changes the token version, which signs the user out everywhere.
    await this.prisma.user.update({ where: { id }, data: { passwordHash: await bcrypt.hash(body.password, 12) } });
    await this.audit.log(me.id, 'user.reset_password', 'User', id);
    return { ok: true };
  }
}
