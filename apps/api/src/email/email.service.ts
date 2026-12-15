import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { Resend } from 'resend';
import { PrismaService } from '../prisma/prisma.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { PushService } from '../push/push.service.js';
import type { Footer } from './layout.js';
import { TEMPLATES, type StaffAlertData, type TemplateName } from './templates.js';

const MAX_ATTEMPTS = 5;

/**
 * Customer emails go through an outbox table: a request saves the email and
 * returns at once; a background worker sends it through Resend and retries
 * with backoff on failure (project plan, sections 4.5 and 8).
 *
 * Until RESEND_API_KEY is set, emails are not sent: they are logged to the
 * console and kept in the outbox with status LOGGED so they can be previewed.
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
  private sending = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly push: PushService,
  ) {
    if (!this.resend) this.logger.warn('RESEND_API_KEY is not set: emails will be logged, not sent.');
  }

  async footer(): Promise<Footer> {
    const s = await this.settings.all();
    return {
      address: '197 Old Kottawa Rd, Nawinna, Maharagama 10280',
      phone: '072 496 9969',
      phoneTel: '+94724969969',
      whatsapp: '94724969969',
      web: process.env.WEB_URL ?? 'http://localhost:3000',
      hours: this.settings.hoursLines(s.hours),
    };
  }

  async render<T extends TemplateName>(template: T, data: Parameters<(typeof TEMPLATES)[T]>[0]) {
    const fn = TEMPLATES[template] as (d: typeof data, f: Footer) => { subject: string; html: string; text: string };
    return fn(data, await this.footer());
  }

  /** Queue a customer email. Never throws: an email problem must not fail the order or booking. */
  async send<T extends TemplateName>(template: T, to: string | null | undefined, data: Parameters<(typeof TEMPLATES)[T]>[0]) {
    if (!to) return;
    try {
      const { subject, html, text } = await this.render(template, data);
      await this.prisma.emailOutbox.create({ data: { template, to, subject, html, text } });
      setImmediate(() => void this.flush());
    } catch (e) {
      this.logger.error(`Could not queue ${template} email`, e as Error);
    }
  }

  @Interval(30_000)
  async flush() {
    if (this.sending) return;
    this.sending = true;
    try {
      const due = await this.prisma.emailOutbox.findMany({
        where: { status: 'PENDING', sendAfter: { lte: new Date() } },
        orderBy: { createdAt: 'asc' },
        take: 20,
      });
      for (const email of due) await this.deliver(email.id);
    } finally {
      this.sending = false;
    }
  }

  async deliver(id: string) {
    const email = await this.prisma.emailOutbox.findUnique({ where: { id } });
    if (!email || email.status === 'SENT') return;

    if (!this.resend) {
      this.logger.log(`[email not sent: no RESEND_API_KEY] ${email.template} to ${email.to}: "${email.subject}"`);
      await this.prisma.emailOutbox.update({ where: { id }, data: { status: 'LOGGED', attempts: { increment: 1 } } });
      return;
    }

    try {
      const { data, error } = await this.resend.emails.send({
        from: process.env.EMAIL_FROM ?? 'The Legends Hut <onboarding@resend.dev>',
        to: email.to,
        replyTo: process.env.EMAIL_REPLY_TO || undefined,
        subject: email.subject,
        html: email.html,
        text: email.text,
      });
      if (error) throw new Error(error.message);
      await this.prisma.emailOutbox.update({
        where: { id },
        data: { status: 'SENT', sentAt: new Date(), providerId: data?.id, attempts: { increment: 1 }, lastError: null },
      });
    } catch (e) {
      const attempts = email.attempts + 1;
      const failed = attempts >= MAX_ATTEMPTS;
      this.logger.warn(`Email ${email.template} to ${email.to} failed (attempt ${attempts}): ${(e as Error).message}`);
      await this.prisma.emailOutbox.update({
        where: { id },
        data: {
          attempts,
          lastError: (e as Error).message.slice(0, 500),
          status: failed ? 'FAILED' : 'PENDING',
          sendAfter: new Date(Date.now() + 2 ** attempts * 60_000),
        },
      });
    }
  }

  /**
   * Alert the restaurant: an email to its own inbox (STAFF_ALERT_EMAIL,
   * comma-separated; falls back to EMAIL_REPLY_TO) and a push notification to
   * staff devices. Used for room requests, party enquiries and contact messages;
   * orders only get the push (see OrdersService). Never throws.
   */
  async alertStaff(data: Omit<StaffAlertData, 'dashboardUrl'> & { path: string }) {
    const to = (process.env.STAFF_ALERT_EMAIL || process.env.EMAIL_REPLY_TO || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const { path, ...rest } = data;
    const dashboardUrl = `${process.env.WEB_URL ?? 'http://localhost:3000'}${path}`;
    for (const address of to) await this.send('staff-alert', address, { ...rest, dashboardUrl });

    const titles = { booking: 'New room booking request', enquiry: 'New party enquiry', message: 'New contact message' };
    const summary = rest.rows
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .slice(0, 3)
      .map(([, v]) => v)
      .join(' · ');
    await this.push.notify({
      title: rest.reminder ? 'Room request lapses soon' : titles[rest.kind],
      body: [rest.customerName, summary || rest.message?.slice(0, 120)].filter(Boolean).join(': '),
      url: path,
      tag: `${rest.kind}-${rest.reference}`,
    });
  }

  /** Put a failed or logged email back in the queue (e.g. after adding the Resend key). */
  async retry(id: string) {
    await this.prisma.emailOutbox.update({
      where: { id },
      data: { status: 'PENDING', sendAfter: new Date(), attempts: 0, lastError: null },
    });
    await this.deliver(id);
    return this.prisma.emailOutbox.findUnique({ where: { id }, omit: { html: true, text: true } });
  }
}
