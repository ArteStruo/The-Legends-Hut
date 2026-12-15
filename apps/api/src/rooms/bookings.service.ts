import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import type { BookingStatus, Room, RoomBooking } from '../generated/prisma/client.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { EmailService } from '../email/email.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { reference } from '../common/ids.js';
import { formatLKR } from '../common/money.js';
import { clockLabel, colomboInstant, formatColombo, toMinutes } from '../common/time.js';
import type { BookingEmailData } from '../email/templates.js';

export type BookingRequest = {
  room: string;
  date: string;
  time: string;
  duration: number;
  guests: number;
  name: string;
  phone: string;
  email?: string;
  notes?: string;
};

const ACTIVE: BookingStatus[] = ['PENDING', 'CONFIRMED'];

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly email: EmailService,
    private readonly settings: SettingsService,
  ) {}

  // ---------- Rooms ----------

  rooms() {
    return this.prisma.room.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  async roomBySlug(slug: string) {
    const room = await this.prisma.room.findUnique({ where: { slug } });
    if (!room) throw new NotFoundException('Room not found');
    return room;
  }

  // ---------- Availability ----------

  /** The business day's opening window and the busy stretches in it, in minutes after the date's midnight. */
  async availability(slug: string, date: string) {
    const room = await this.roomBySlug(slug);
    const settings = await this.settings.all();
    const { open, close } = this.settings.hoursForDate(settings.hours, date);
    const from = colomboInstant(date, open);
    const to = colomboInstant(date, close);
    const [bookings, blocks] = await Promise.all([
      this.prisma.roomBooking.findMany({
        where: { roomType: room.type, status: { in: ACTIVE }, startAt: { lt: to }, endAt: { gt: from } },
        select: { startAt: true, endAt: true },
      }),
      this.prisma.roomBlock.findMany({
        where: { roomType: room.type, startAt: { lt: to }, endAt: { gt: from } },
        select: { startAt: true, endAt: true },
      }),
    ]);
    const toMin = (d: Date) => Math.round((d.getTime() - colomboInstant(date, 0).getTime()) / 60_000);
    const busy = [...bookings, ...blocks].map((b) => ({ from: Math.max(open, toMin(b.startAt)), to: Math.min(close, toMin(b.endAt)) }));
    return {
      open,
      close,
      bookable: room.status === 'ACTIVE' && !room.comingSoon,
      busy: busy.sort((a, b) => a.from - b.from),
    };
  }

  // ---------- Requests ----------

  async request(input: BookingRequest) {
    const room = await this.roomBySlug(input.room);
    if (room.comingSoon) throw new BadRequestException({ message: `The ${room.name} is opening soon and isn't taking bookings yet.` });
    if (room.status !== 'ACTIVE') throw new BadRequestException({ message: `The ${room.name} is closed for maintenance. Please choose another room.` });

    const { startAt, endAt } = await this.window(input.date, input.time, input.duration);
    if (startAt.getTime() < Date.now()) {
      throw new BadRequestException({ message: 'That time has already passed.', fieldErrors: { time: 'Choose a later time' } });
    }
    const settings = await this.settings.all();
    const booking = await this.create(room, input, startAt, endAt, {
      status: 'PENDING',
      expiresAt: new Date(Date.now() + settings.bookingExpiryHours * 3_600_000),
    });
    const data = this.emailData(booking, room);
    await this.email.send('booking-received', booking.email, { ...data, expiryHours: settings.bookingExpiryHours });
    await this.email.alertStaff({
      kind: 'booking',
      reference: booking.reference,
      customerName: booking.customerName,
      phone: booking.phone,
      email: booking.email,
      rows: [
        ['Room', room.name],
        ['When', data.when],
        ['Duration', data.duration],
        ['Guests', booking.guests],
        ['Minimum bill', data.minimumBill],
        ['Extra hours', data.extraHours],
      ],
      message: booking.notes,
      path: '/admin/bookings',
      expiresAt: booking.expiresAt ? formatColombo(booking.expiresAt) : null,
    });
    return { reference: booking.reference, status: booking.status };
  }

  /** Staff booking for phone or walk-in customers: confirmed straight away. */
  async createManual(userId: string, input: BookingRequest & { source: 'PHONE' | 'WALK_IN' }) {
    const room = await this.roomBySlug(input.room);
    const { startAt, endAt } = await this.window(input.date, input.time, input.duration);
    const booking = await this.create(room, input, startAt, endAt, {
      status: 'CONFIRMED',
      decidedById: userId,
      decidedAt: new Date(),
      source: input.source,
    });
    await this.audit.log(userId, 'booking.create_manual', 'RoomBooking', booking.id, undefined, booking);
    await this.email.send('booking-confirmed', booking.email, this.emailData(booking, room));
    return booking;
  }

  private async window(date: string, time: string, duration: number) {
    const settings = await this.settings.all();
    const { open, close } = this.settings.hoursForDate(settings.hours, date);
    let start = toMinutes(time);
    if (start < open) start += 24 * 60; // after midnight belongs to the same business day
    const end = start + duration * 60;
    if (start < open || end > close) {
      const closeLabel = clockLabel(close);
      throw new BadRequestException({
        message: `We close at ${closeLabel} that night. Choose an earlier start or fewer hours.`,
        fieldErrors: { duration: `We close at ${closeLabel} that night` },
      });
    }
    return { startAt: colomboInstant(date, start), endAt: colomboInstant(date, end) };
  }

  private async create(
    room: Room,
    input: BookingRequest,
    startAt: Date,
    endAt: Date,
    extra: Partial<Prisma.RoomBookingUncheckedCreateInput>,
  ) {
    const blocked = await this.prisma.roomBlock.findFirst({
      where: { roomType: room.type, startAt: { lt: endAt }, endAt: { gt: startAt } },
    });
    if (blocked) throw new ConflictException({ message: `The ${room.name} isn't available at that time. Please choose another time.` });

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.prisma.roomBooking.create({
          data: {
            reference: reference('BK'),
            roomType: room.type,
            startAt,
            endAt,
            durationHours: input.duration,
            guests: input.guests,
            customerName: input.name,
            phone: input.phone,
            email: input.email || null,
            notes: input.notes,
            ...extra,
          },
        });
      } catch (e) {
        if (isOverlap(e)) {
          throw new ConflictException({
            message: `Someone has already requested the ${room.name} at that time. Please choose another time.`,
            fieldErrors: { time: 'This time is taken' },
          });
        }
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') continue; // reference clash
        throw e;
      }
    }
    throw new BadRequestException({ message: 'Please try again.' });
  }

  // ---------- Staff decisions ----------

  async list(view: 'pending' | 'upcoming' | 'past' | 'all', page: number) {
    const now = new Date();
    const where: Prisma.RoomBookingWhereInput =
      view === 'pending'
        ? { status: 'PENDING' }
        : view === 'upcoming'
          ? { status: 'CONFIRMED', endAt: { gte: now } }
          : view === 'past'
            ? { OR: [{ endAt: { lt: now } }, { status: { in: ['REJECTED', 'CANCELLED', 'EXPIRED', 'COMPLETED'] } }] }
            : {};
    const take = 50;
    const [rows, total] = await Promise.all([
      this.prisma.roomBooking.findMany({
        where,
        include: { room: { select: { name: true, slug: true } } },
        orderBy: view === 'past' || view === 'all' ? { startAt: 'desc' } : { startAt: 'asc' },
        take,
        skip: (page - 1) * take,
      }),
      this.prisma.roomBooking.count({ where }),
    ]);
    return { rows, total, page, pages: Math.max(1, Math.ceil(total / take)) };
  }

  async schedule(fromDate: string, days: number) {
    const from = colomboInstant(fromDate, 0);
    const to = new Date(from.getTime() + days * 86_400_000 + 4 * 3_600_000); // include after-midnight hours
    const [bookings, blocks] = await Promise.all([
      this.prisma.roomBooking.findMany({
        where: { status: { in: ACTIVE }, startAt: { lt: to }, endAt: { gt: from } },
        include: { room: { select: { name: true, slug: true } } },
        orderBy: { startAt: 'asc' },
      }),
      this.prisma.roomBlock.findMany({
        where: { startAt: { lt: to }, endAt: { gt: from } },
        include: { room: { select: { name: true, slug: true } } },
        orderBy: { startAt: 'asc' },
      }),
    ]);
    return { bookings, blocks };
  }

  private async getWithRoom(id: string) {
    const booking = await this.prisma.roomBooking.findUnique({ where: { id }, include: { room: true } });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  async approve(userId: string, id: string, note?: string) {
    const b = await this.getWithRoom(id);
    if (b.status !== 'PENDING') throw new BadRequestException({ message: `This request is already ${b.status.toLowerCase()}.` });
    const updated = await this.prisma.roomBooking.update({
      where: { id },
      data: { status: 'CONFIRMED', decisionNote: note, decidedById: userId, decidedAt: new Date(), expiresAt: null },
    });
    await this.audit.log(userId, 'booking.approve', 'RoomBooking', id, { status: b.status }, { status: 'CONFIRMED', note });
    await this.email.send('booking-confirmed', updated.email, { ...this.emailData(updated, b.room), note });
    return updated;
  }

  async reject(userId: string, id: string, reason: string, note?: string) {
    const b = await this.getWithRoom(id);
    if (b.status !== 'PENDING') throw new BadRequestException({ message: `This request is already ${b.status.toLowerCase()}.` });
    const updated = await this.prisma.roomBooking.update({
      where: { id },
      data: { status: 'REJECTED', decisionReason: reason, decisionNote: note, decidedById: userId, decidedAt: new Date(), expiresAt: null },
    });
    await this.audit.log(userId, 'booking.reject', 'RoomBooking', id, { status: b.status }, { status: 'REJECTED', reason, note });
    await this.email.send('booking-rejected', updated.email, { ...this.emailData(updated, b.room), reason, note });
    return updated;
  }

  async cancel(userId: string, id: string, reason: string, notify: boolean) {
    const b = await this.getWithRoom(id);
    if (!ACTIVE.includes(b.status)) throw new BadRequestException({ message: `This booking is already ${b.status.toLowerCase()}.` });
    const updated = await this.prisma.roomBooking.update({
      where: { id },
      data: { status: 'CANCELLED', decisionReason: reason, decidedById: userId, decidedAt: new Date() },
    });
    await this.audit.log(userId, 'booking.cancel', 'RoomBooking', id, { status: b.status }, { status: 'CANCELLED', reason });
    if (notify) await this.email.send('booking-cancelled', updated.email, { ...this.emailData(updated, b.room), reason });
    return updated;
  }

  // ---------- Blocks ----------

  blocks(fromDate: string) {
    return this.prisma.roomBlock.findMany({
      where: { endAt: { gte: colomboInstant(fromDate, 0) } },
      include: { room: { select: { name: true, slug: true } } },
      orderBy: { startAt: 'asc' },
      take: 200,
    });
  }

  async addBlock(userId: string, input: { room: string; date: string; from: string; to: string; reason?: string }) {
    const room = await this.roomBySlug(input.room);
    const start = toMinutes(input.from);
    let end = toMinutes(input.to);
    if (end <= start) end += 24 * 60;
    const block = await this.prisma.roomBlock.create({
      data: { roomType: room.type, startAt: colomboInstant(input.date, start), endAt: colomboInstant(input.date, end), reason: input.reason },
    });
    await this.audit.log(userId, 'room.block.create', 'RoomBlock', block.id, undefined, block);
    return block;
  }

  async removeBlock(userId: string, id: string) {
    const block = await this.prisma.roomBlock.findUnique({ where: { id } });
    if (!block) throw new NotFoundException('Block not found');
    await this.prisma.roomBlock.delete({ where: { id } });
    await this.audit.log(userId, 'room.block.delete', 'RoomBlock', id, block);
  }

  async updateRoom(userId: string, slug: string, patch: Prisma.RoomUpdateInput) {
    const before = await this.roomBySlug(slug);
    const room = await this.prisma.room.update({ where: { slug }, data: patch });
    await this.audit.log(userId, 'room.update', 'Room', slug, before, room);
    return room;
  }

  // ---------- Background jobs ----------

  /** Unanswered requests lapse (plan 6.3, step 6); finished confirmed bookings are marked completed. */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async housekeeping() {
    const now = new Date();
    const expired = await this.prisma.roomBooking.findMany({
      where: { status: 'PENDING', expiresAt: { lt: now } },
      include: { room: true },
    });
    for (const b of expired) {
      const updated = await this.prisma.roomBooking.updateMany({ where: { id: b.id, status: 'PENDING' }, data: { status: 'EXPIRED' } });
      if (updated.count) {
        await this.audit.log(null, 'booking.expire', 'RoomBooking', b.id, { status: 'PENDING' }, { status: 'EXPIRED' });
        await this.email.send('booking-expired', b.email, this.emailData(b, b.room));
      }
    }
    await this.remindStaff(now);
    const done = await this.prisma.roomBooking.updateMany({
      where: { status: 'CONFIRMED', endAt: { lt: now } },
      data: { status: 'COMPLETED' },
    });
    if (expired.length || done.count) this.logger.log(`Bookings: ${expired.length} expired, ${done.count} completed`);
  }

  /**
   * Remind staff about room requests that lapse within REMIND_BEFORE_MS and are
   * still unanswered (once per request, and not in the first half hour).
   */
  private async remindStaff(now: Date) {
    const due = await this.prisma.roomBooking.findMany({
      where: {
        status: 'PENDING',
        reminderSentAt: null,
        expiresAt: { gt: now, lte: new Date(now.getTime() + REMIND_BEFORE_MS) },
        createdAt: { lte: new Date(now.getTime() - 30 * 60_000) },
      },
      include: { room: true },
    });
    for (const b of due) {
      const claimed = await this.prisma.roomBooking.updateMany({ where: { id: b.id, reminderSentAt: null }, data: { reminderSentAt: now } });
      if (!claimed.count) continue;
      const data = this.emailData(b, b.room);
      await this.email.alertStaff({
        kind: 'booking',
        reminder: true,
        reference: b.reference,
        customerName: b.customerName,
        phone: b.phone,
        email: b.email,
        rows: [
          ['Room', b.room.name],
          ['When', data.when],
          ['Duration', data.duration],
          ['Guests', b.guests],
        ],
        message: b.notes,
        path: '/admin/bookings',
        expiresAt: b.expiresAt ? formatColombo(b.expiresAt) : null,
      });
    }
  }

  emailData(b: RoomBooking, room: Room): BookingEmailData {
    const extra = Math.max(0, b.durationHours - room.includedHours);
    return {
      firstName: b.customerName.split(' ')[0],
      reference: b.reference,
      roomName: room.name,
      when: formatColombo(b.startAt),
      duration: `${b.durationHours} ${b.durationHours === 1 ? 'hour' : 'hours'}`,
      guests: b.guests,
      minimumBill: formatLKR(room.minimumBill),
      includedHours: room.includedHours,
      extraHours: extra ? `${extra} extra ${extra === 1 ? 'hour' : 'hours'}: ${formatLKR(extra * room.extraHourRate)}` : null,
      reason: b.decisionReason,
      note: b.decisionNote,
    };
  }
}

/** How long before an unanswered room request lapses staff get a reminder. */
const REMIND_BEFORE_MS = 3 * 3_600_000;

/** Postgres exclusion_violation from the RoomBooking_no_overlap constraint. */
function isOverlap(e: unknown) {
  const text = `${(e as Error)?.message ?? ''} ${JSON.stringify((e as { meta?: unknown })?.meta ?? {})}`;
  return text.includes('RoomBooking_no_overlap') || text.includes('23P01');
}
