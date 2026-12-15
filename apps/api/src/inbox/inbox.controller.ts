import { Body, Controller, Get, NotFoundException, Param, Patch, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { CurrentUser, StaffOnly } from '../auth/roles.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { email, name, optionalText, phone } from '../common/schemas.js';
import { reference } from '../common/ids.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmailService } from '../email/email.service.js';
import { AuditService } from '../audit/audit.service.js';

const enquirySchema = z.object({
  occasion: z.string().trim().min(2, 'Choose the occasion').max(60),
  date: z.string().trim().min(1, 'Choose a date').max(30),
  guests: z.coerce.number().int().min(1, 'At least 1 guest').max(300, 'For more than 300 guests, please call us'),
  name,
  phone,
  email,
  message: optionalText(1000),
});

const contactSchema = z.object({
  name,
  email,
  phone: z.string().trim().max(30).optional(),
  message: z.string().trim().min(10, 'Tell us a little more').max(1000),
});

const listQuery = z.object({
  status: z.enum(['NEW', 'IN_PROGRESS', 'HANDLED', 'ALL']).default('ALL'),
  page: z.coerce.number().int().min(1).default(1),
});
const patchSchema = z.object({
  status: z.enum(['NEW', 'IN_PROGRESS', 'HANDLED']).optional(),
  staffNote: z.string().trim().max(1000).nullish(),
});

const prettyDate = (iso: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
};

/** Party Inquiries and contact messages (project plan, 3.1 and 6.5). */
@Controller()
export class InboxController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly audit: AuditService,
  ) {}

  @Post('party-Inquiries')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async enquiry(@Body({ schema: enquirySchema }) body: z.infer<typeof enquirySchema>) {
    const row = await this.prisma.partyEnquiry.create({ data: { ...body, reference: reference('PE') } });
    await this.email.send('party-enquiry-received', row.email, {
      firstName: row.name.split(' ')[0],
      reference: row.reference,
      occasion: row.occasion,
      date: prettyDate(row.date),
      guests: row.guests,
      message: row.message,
    });
    await this.email.alertStaff({
      kind: 'enquiry',
      reference: row.reference,
      customerName: row.name,
      phone: row.phone,
      email: row.email,
      rows: [
        ['Occasion', row.occasion],
        ['Preferred date', prettyDate(row.date)],
        ['Estimated guests', row.guests],
      ],
      message: row.message,
      path: '/admin/inbox',
    });
    return { reference: row.reference };
  }

  @Post('contact')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async contact(@Body({ schema: contactSchema }) body: z.infer<typeof contactSchema>) {
    const row = await this.prisma.contactMessage.create({ data: { ...body, phone: body.phone || null, reference: reference('CM') } });
    await this.email.send('contact-received', row.email, {
      firstName: row.name.split(' ')[0],
      reference: row.reference,
      message: row.message,
    });
    await this.email.alertStaff({
      kind: 'message',
      reference: row.reference,
      customerName: row.name,
      phone: row.phone,
      email: row.email,
      rows: [],
      message: row.message,
      path: '/admin/inbox?tab=messages',
    });
    return { reference: row.reference };
  }

  @Get('admin/inbox/counts')
  @StaffOnly()
  async counts() {
    const newest = { orderBy: { createdAt: 'desc' as const }, select: { createdAt: true } };
    const [Inquiries, messages, bookings, orders, lastEnquiry, lastMessage, lastBooking, lastOrder] = await Promise.all([
      this.prisma.partyEnquiry.count({ where: { status: 'NEW' } }),
      this.prisma.contactMessage.count({ where: { status: 'NEW' } }),
      this.prisma.roomBooking.count({ where: { status: 'PENDING' } }),
      this.prisma.order.count({ where: { status: 'PLACED' } }),
      this.prisma.partyEnquiry.findFirst(newest),
      this.prisma.contactMessage.findFirst(newest),
      // Website requests only: bookings staff enter themselves need no alert.
      this.prisma.roomBooking.findFirst({ ...newest, where: { source: 'WEBSITE' } }),
      this.prisma.order.findFirst(newest),
    ]);
    return {
      Inquiries,
      messages,
      bookings,
      orders,
      /** When the newest of each arrived, so the dashboard can chime for new ones. */
      latest: {
        enquiry: lastEnquiry?.createdAt ?? null,
        message: lastMessage?.createdAt ?? null,
        booking: lastBooking?.createdAt ?? null,
        order: lastOrder?.createdAt ?? null,
      },
    };
  }

  @Get('admin/party-Inquiries')
  @StaffOnly()
  async Inquiries(@Query({ schema: listQuery }) q: z.infer<typeof listQuery>) {
    const where = q.status === 'ALL' ? {} : { status: q.status };
    const take = 50;
    const [rows, total] = await Promise.all([
      this.prisma.partyEnquiry.findMany({ where, orderBy: { createdAt: 'desc' }, take, skip: (q.page - 1) * take }),
      this.prisma.partyEnquiry.count({ where }),
    ]);
    return { rows, total, page: q.page, pages: Math.max(1, Math.ceil(total / take)) };
  }

  @Patch('admin/party-Inquiries/:id')
  @StaffOnly()
  async updateEnquiry(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: patchSchema }) body: z.infer<typeof patchSchema>) {
    const before = await this.prisma.partyEnquiry.findUnique({ where: { id } });
    if (!before) throw new NotFoundException();
    const row = await this.prisma.partyEnquiry.update({ where: { id }, data: body });
    await this.audit.log(user.id, 'enquiry.update', 'PartyEnquiry', id, { status: before.status, staffNote: before.staffNote }, body);
    return row;
  }

  @Get('admin/contact-messages')
  @StaffOnly()
  async messages(@Query({ schema: listQuery }) q: z.infer<typeof listQuery>) {
    const where = q.status === 'ALL' ? {} : { status: q.status };
    const take = 50;
    const [rows, total] = await Promise.all([
      this.prisma.contactMessage.findMany({ where, orderBy: { createdAt: 'desc' }, take, skip: (q.page - 1) * take }),
      this.prisma.contactMessage.count({ where }),
    ]);
    return { rows, total, page: q.page, pages: Math.max(1, Math.ceil(total / take)) };
  }

  @Patch('admin/contact-messages/:id')
  @StaffOnly()
  async updateMessage(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: patchSchema }) body: z.infer<typeof patchSchema>) {
    const before = await this.prisma.contactMessage.findUnique({ where: { id } });
    if (!before) throw new NotFoundException();
    const row = await this.prisma.contactMessage.update({ where: { id }, data: body });
    await this.audit.log(user.id, 'contact.update', 'ContactMessage', id, { status: before.status, staffNote: before.staffNote }, body);
    return row;
  }
}
