import { Injectable, Logger } from '@nestjs/common';
import webpush from 'web-push';
import { PrismaService } from '../prisma/prisma.service.js';

export type PushPayload = {
  title: string;
  body: string;
  /** Dashboard page to open when the notification is tapped. */
  url: string;
  /** Notifications with the same tag replace each other instead of stacking. */
  tag?: string;
};

/**
 * Web push to staff phones and computers (the installed dashboard app or a
 * browser with notifications turned on). Needs VAPID_PUBLIC_KEY and
 * VAPID_PRIVATE_KEY; without them push is simply off. Never throws.
 */
@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);
  readonly publicKey = process.env.VAPID_PUBLIC_KEY || null;
  private readonly enabled: boolean;

  constructor(private readonly prisma: PrismaService) {
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    this.enabled = !!(this.publicKey && privateKey);
    if (this.enabled) {
      webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:thelegendshut@gmail.com', this.publicKey!, privateKey!);
    } else {
      this.logger.warn('VAPID keys are not set: phone and desktop push alerts are off.');
    }
  }

  async subscribe(userId: string, sub: { endpoint: string; keys: { p256dh: string; auth: string } }, userAgent?: string) {
    await this.prisma.pushSubscription.upsert({
      where: { endpoint: sub.endpoint },
      update: { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth, userAgent },
      create: { userId, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, userAgent },
    });
  }

  async unsubscribe(userId: string, endpoint: string) {
    await this.prisma.pushSubscription.deleteMany({ where: { userId, endpoint } });
  }

  /** Send to every active staff member's devices, or only to one user's. */
  async notify(payload: PushPayload, onlyUserId?: string) {
    if (!this.enabled) return 0;
    try {
      const subs = await this.prisma.pushSubscription.findMany({
        where: onlyUserId ? { userId: onlyUserId } : { user: { isActive: true } },
      });
      const body = JSON.stringify(payload);
      const results = await Promise.all(
        subs.map(async (s) => {
          try {
            await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, {
              TTL: 60 * 60,
              urgency: 'high',
              topic: payload.tag?.slice(0, 32),
            });
            return true;
          } catch (e) {
            const status = (e as { statusCode?: number }).statusCode;
            // The device unsubscribed or the subscription expired: forget it.
            if (status === 404 || status === 410) await this.prisma.pushSubscription.delete({ where: { id: s.id } }).catch(() => undefined);
            else this.logger.warn(`Push failed (${status ?? 'no status'}): ${(e as Error).message}`);
            return false;
          }
        }),
      );
      return results.filter(Boolean).length;
    } catch (e) {
      this.logger.error('Could not send push alerts', e as Error);
      return 0;
    }
  }
}
