import { SetMetadata, createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { Role } from '../generated/prisma/client.js';

export const ROLES_KEY = 'roles';
/** Staff routes: any listed role may call it. SUPER_ADMIN can always call ADMIN routes. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
export const StaffOnly = () => Roles('ADMIN', 'SUPER_ADMIN');
export const SuperAdminOnly = () => Roles('SUPER_ADMIN');

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  return ctx.switchToHttp().getRequest<Request>().user;
});
