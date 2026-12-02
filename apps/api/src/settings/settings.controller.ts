import { Body, Controller, Get, Patch } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, StaffOnly, SuperAdminOnly } from '../auth/roles.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { hhmm } from '../common/schemas.js';
import { SettingsService } from './settings.service.js';
import { WebRevalidator } from '../common/web-revalidator.js';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

const patchSchema = z
  .object({
    hours: z
      .array(z.object({ day: z.enum(DAYS), open: hhmm, close: hhmm }))
      .length(7)
      .refine((rows) => DAYS.every((d) => rows.some((r) => r.day === d)), 'Give hours for every day of the week'),
    happyHours: z
      .object({ days: z.string().trim().min(2).max(60), from: hhmm, to: hhmm })
      .nullable(),
    orderingEnabled: z.boolean(),
    deliveryEnabled: z.boolean(),
    onlinePaymentEnabled: z.boolean(),
    pickupEstimate: z.string().trim().min(3).max(60),
    bookingExpiryHours: z.number().int().min(1).max(168),
  })
  .partial();

@Controller()
export class SettingsController {
  constructor(
    private readonly settings: SettingsService,
    private readonly web: WebRevalidator,
  ) {}

  /** Public: hours, toggles and happy hours the website shows. */
  @Get('settings')
  publicSettings() {
    return this.settings.all();
  }

  @Get('admin/settings')
  @StaffOnly()
  adminSettings() {
    return this.settings.all();
  }

  @Patch('admin/settings')
  @SuperAdminOnly()
  async update(@CurrentUser() user: AuthUser, @Body({ schema: patchSchema }) body: z.infer<typeof patchSchema>) {
    const result = await this.settings.update(user.id, body);
    void this.web.revalidate(['settings', 'rooms']);
    return result;
  }
}
