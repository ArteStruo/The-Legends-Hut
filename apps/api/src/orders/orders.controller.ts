import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { CurrentUser, StaffOnly } from '../auth/roles.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { email, name, optionalText, phone } from '../common/schemas.js';
import { OrdersService } from './orders.service.js';

const placeSchema = z.object({
  name,
  phone,
  email,
  pickupTime: z.string().min(1, 'Choose a pickup time'),
  notes: optionalText(500),
  lines: z
    .array(z.object({ itemId: z.string().min(1).max(120), variantId: z.string().max(40).optional(), qty: z.number().int().min(1).max(20) }))
    .min(1, 'Your basket is empty')
    .max(40),
});

const listQuery = z.object({
  view: z.enum(['active', 'today', 'history']).default('active'),
  page: z.coerce.number().int().min(1).default(1),
  q: z.string().trim().max(60).optional(),
});
const statusSchema = z.object({ status: z.enum(['CONFIRMED', 'PREPARING', 'READY', 'COMPLETED']) });
const cancelSchema = z.object({
  reason: z.string().trim().min(3, 'Give the customer a reason').max(300),
  refund: z.boolean().default(false),
});

@Controller()
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post('orders')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  place(@Body({ schema: placeSchema }) body: z.infer<typeof placeSchema>) {
    return this.orders.place(body);
  }

  @Get('orders/track/:token')
  track(@Param('token') token: string) {
    return this.orders.track(token);
  }

  @Get('admin/orders')
  @StaffOnly()
  list(@Query({ schema: listQuery }) q: z.infer<typeof listQuery>) {
    return this.orders.list(q.view, q.page, q.q);
  }

  @Get('admin/orders/:id')
  @StaffOnly()
  get(@Param('id') id: string) {
    return this.orders.get(id);
  }

  @Patch('admin/orders/:id/status')
  @StaffOnly()
  setStatus(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: statusSchema }) body: z.infer<typeof statusSchema>) {
    return this.orders.setStatus(user, id, body.status);
  }

  @Post('admin/orders/:id/cancel')
  @StaffOnly()
  cancel(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: cancelSchema }) body: z.infer<typeof cancelSchema>) {
    return this.orders.cancel(user, id, body.reason, body.refund);
  }
}
