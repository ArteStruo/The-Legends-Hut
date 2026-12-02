import type { Role } from '../generated/prisma/client.js';

export type AuthUser = { id: string; email: string; name: string; role: Role };

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}
