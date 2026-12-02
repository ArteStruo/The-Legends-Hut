import { z } from 'zod';

const SL_PHONE = /^(?:\+94|0094|94|0)?7\d{8}$/;

export const phone = z
  .string()
  .trim()
  .min(1, 'Enter a mobile number')
  .refine((v) => SL_PHONE.test(v.replace(/[\s-]/g, '')), 'Enter a Sri Lankan mobile number, e.g. 072 496 9969');
export const name = z.string().trim().min(2, 'Enter a name').max(80);
export const email = z.email('Enter a valid email address').trim().toLowerCase();
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
export const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM');
export const id = z.string().min(1).max(100);
