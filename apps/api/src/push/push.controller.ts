import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, StaffOnly } from '../auth/roles.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { PushService } from './push.service.js';

const subscriptionSchema = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});
const endpointSchema = z.object({ endpoint: z.string().max(1000) });

@Controller('admin/push')
@StaffOnly()
export class PushController {
  constructor(private readonly push: PushService) {}

  /** The public VAPID key the browser needs to subscribe; null when push is off. */
  @Get('key')
  key() {
    return { publicKey: this.push.publicKey };
  }

  @Post('subscribe')
  async subscribe(
    @CurrentUser() user: AuthUser,
    @Body({ schema: subscriptionSchema }) body: z.infer<typeof subscriptionSchema>,
    @Headers('user-agent') userAgent?: string,
  ) {
    await this.push.subscribe(user.id, body, userAgent?.slice(0, 300));
    return { ok: true };
  }

  @Post('unsubscribe')
  async unsubscribe(@CurrentUser() user: AuthUser, @Body({ schema: endpointSchema }) body: z.infer<typeof endpointSchema>) {
    await this.push.unsubscribe(user.id, body.endpoint);
    return { ok: true };
  }

  /** Sends a test alert to the signed-in person's own devices. */
  @Post('test')
  async test(@CurrentUser() user: AuthUser) {
    const sent = await this.push.notify(
      { title: 'Alerts are working', body: 'You will get a notification like this for new orders, bookings and enquiries.', url: '/admin', tag: 'test' },
      user.id,
    );
    return { sent };
  }
}
