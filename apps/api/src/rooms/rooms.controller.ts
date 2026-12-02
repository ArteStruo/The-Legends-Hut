import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { CurrentUser, StaffOnly } from '../auth/roles.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { email, hhmm, isoDate, name, optionalText, phone } from '../common/schemas.js';
import { colomboToday } from '../common/time.js';
import { BookingsService } from './bookings.service.js';
import { WebRevalidator } from '../common/web-revalidator.js';

const roomSlug = z.enum(['karaoke', 'movie', 'vip']);

const requestSchema = z.object({
  room: roomSlug,
  date: isoDate,
  time: hhmm,
  duration: z.coerce.number().int().min(1).max(12),
  guests: z.coerce.number().int().min(1, 'At least 1 guest').max(50, 'For more than 50 guests, please call us'),
  name,
  phone,
  email,
  notes: optionalText(500),
});

const manualSchema = requestSchema.extend({
  email: z.union([email, z.literal('')]).optional(),
  source: z.enum(['PHONE', 'WALK_IN']).default('PHONE'),
});

const availabilityQuery = z.object({ room: roomSlug, date: isoDate });
const listQuery = z.object({
  view: z.enum(['pending', 'upcoming', 'past', 'all']).default('pending'),
  page: z.coerce.number().int().min(1).default(1),
});
const scheduleQuery = z.object({ from: isoDate.optional(), days: z.coerce.number().int().min(1).max(31).default(7) });
const approveSchema = z.object({ note: optionalText(500) });
const rejectSchema = z.object({ reason: z.string().trim().min(3, 'Give the customer a reason').max(300), note: optionalText(500) });
const cancelSchema = z.object({ reason: z.string().trim().min(3, 'Give a reason').max(300), notify: z.boolean().default(true) });
const blockSchema = z.object({ room: roomSlug, date: isoDate, from: hhmm, to: hhmm, reason: optionalText(200) });
const roomPatch = z
  .object({
    name: z.string().trim().min(2).max(60),
    tag: z.string().trim().max(30).nullable(),
    comingSoon: z.boolean(),
    status: z.enum(['ACTIVE', 'MAINTENANCE']),
    short: z.string().trim().min(2).max(120),
    description: z.string().trim().min(2).max(600),
    capacity: z.string().trim().min(2).max(60),
    features: z.array(z.string().trim().min(1).max(40)).max(8),
    image: z.string().trim().max(300),
    minimumBill: z.number().int().min(0),
    includedHours: z.number().int().min(1).max(12),
    extraHourRate: z.number().int().min(0),
    happyHourMinimumBill: z.number().int().min(0),
  })
  .partial();

@Controller()
export class RoomsController {
  constructor(
    private readonly bookings: BookingsService,
    private readonly web: WebRevalidator,
  ) {}

  // ---------- Public ----------

  @Get('rooms')
  rooms() {
    return this.bookings.rooms();
  }

  @Get('bookings/availability')
  availability(@Query({ schema: availabilityQuery }) q: z.infer<typeof availabilityQuery>) {
    return this.bookings.availability(q.room, q.date);
  }

  @Post('bookings')
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  request(@Body({ schema: requestSchema }) body: z.infer<typeof requestSchema>) {
    return this.bookings.request(body);
  }

  // ---------- Staff ----------

  @Get('admin/bookings')
  @StaffOnly()
  list(@Query({ schema: listQuery }) q: z.infer<typeof listQuery>) {
    return this.bookings.list(q.view, q.page);
  }

  @Get('admin/bookings/schedule')
  @StaffOnly()
  schedule(@Query({ schema: scheduleQuery }) q: z.infer<typeof scheduleQuery>) {
    return this.bookings.schedule(q.from ?? colomboToday(), q.days);
  }

  @Post('admin/bookings')
  @StaffOnly()
  createManual(@CurrentUser() user: AuthUser, @Body({ schema: manualSchema }) body: z.infer<typeof manualSchema>) {
    return this.bookings.createManual(user.id, { ...body, email: body.email || undefined });
  }

  @Post('admin/bookings/:id/approve')
  @StaffOnly()
  approve(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: approveSchema }) body: z.infer<typeof approveSchema>) {
    return this.bookings.approve(user.id, id, body.note);
  }

  @Post('admin/bookings/:id/reject')
  @StaffOnly()
  reject(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: rejectSchema }) body: z.infer<typeof rejectSchema>) {
    return this.bookings.reject(user.id, id, body.reason, body.note);
  }

  @Post('admin/bookings/:id/cancel')
  @StaffOnly()
  cancel(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: cancelSchema }) body: z.infer<typeof cancelSchema>) {
    return this.bookings.cancel(user.id, id, body.reason, body.notify);
  }

  @Get('admin/room-blocks')
  @StaffOnly()
  blocks() {
    return this.bookings.blocks(colomboToday());
  }

  @Post('admin/room-blocks')
  @StaffOnly()
  addBlock(@CurrentUser() user: AuthUser, @Body({ schema: blockSchema }) body: z.infer<typeof blockSchema>) {
    return this.bookings.addBlock(user.id, body);
  }

  @Delete('admin/room-blocks/:id')
  @HttpCode(204)
  @StaffOnly()
  removeBlock(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookings.removeBlock(user.id, id);
  }

  @Get('admin/rooms')
  @StaffOnly()
  adminRooms() {
    return this.bookings.rooms();
  }

  @Patch('admin/rooms/:slug')
  @StaffOnly()
  async updateRoom(
    @CurrentUser() user: AuthUser,
    @Param('slug', { schema: roomSlug }) slug: string,
    @Body({ schema: roomPatch }) body: z.infer<typeof roomPatch>,
  ) {
    const room = await this.bookings.updateRoom(user.id, slug, body);
    void this.web.revalidate(['rooms']);
    return room;
  }
}
