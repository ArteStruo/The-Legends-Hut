import { BadRequestException } from '@nestjs/common';
import type { StandardSchemaV1 } from '@standard-schema/spec';

/** Turns schema issues into { message, fieldErrors } so forms can show each error under its field. */
export function validationException(issues: readonly StandardSchemaV1.Issue[]) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const path = (issue.path ?? [])
      .map((p) => (typeof p === 'object' && p !== null ? String(p.key) : String(p)))
      .join('.');
    if (path && !fieldErrors[path]) fieldErrors[path] = issue.message;
  }
  return new BadRequestException({ message: 'Please check the highlighted fields.', fieldErrors });
}
