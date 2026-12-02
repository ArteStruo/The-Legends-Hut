import { SignJWT, jwtVerify } from 'jose';

const secret = () => {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new Error('JWT_SECRET must be set to at least 32 characters');
  return new TextEncoder().encode(s);
};

export const ACCESS_COOKIE = 'lh_access';
export const REFRESH_COOKIE = 'lh_refresh';
export const ACCESS_TTL_S = 15 * 60;
export const REFRESH_TTL_S = 7 * 24 * 60 * 60;

type Kind = 'access' | 'refresh';

export async function signToken(userId: string, kind: Kind, tokenVersion: string) {
  return new SignJWT({ kind, v: tokenVersion })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${kind === 'access' ? ACCESS_TTL_S : REFRESH_TTL_S}s`)
    .setIssuer('legends-hut-api')
    .sign(secret());
}

export async function verifyToken(token: string, kind: Kind) {
  const { payload } = await jwtVerify(token, secret(), { issuer: 'legends-hut-api', algorithms: ['HS256'] });
  if (payload.kind !== kind || typeof payload.sub !== 'string') throw new Error('Wrong token');
  return { userId: payload.sub, tokenVersion: typeof payload.v === 'string' ? payload.v : '' };
}
