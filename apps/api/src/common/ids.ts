import { randomBytes, randomInt } from 'node:crypto';

/** Unguessable token for private links (order tracking). */
export const token = () => randomBytes(18).toString('base64url');

/** Short human reference, e.g. "BK-7Q4M2X". No 0/O or 1/I to avoid misreading. */
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export function reference(prefix: string, length = 6) {
  let out = '';
  for (let i = 0; i < length; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return `${prefix}-${out}`;
}
