import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Order, OrderItem, OrderStatus, Role } from '../generated/prisma/client.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { EmailService } from '../email/email.service.js';
import { PushService } from '../push/push.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { token } from '../common/ids.js';
import { formatLKR } from '../common/money.js';
import { colomboInstant, colomboToday, formatColombo } from '../common/time.js';
import type { OrderEmailData } from '../email/templates.js';

export type PlaceOrderInput = {
  name: string;
  phone: string;
  email: string;
  pickupTime: string;
  notes?: string;
  lines: { itemId: string; variantId?: string; qty: number }[];
};

/** The order of the take away workflow (project plan, section 6.1). */
const FLOW: OrderStatus[] = ['PLACED', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED'];
const ACTIVE: OrderStatus[] = ['PLACED', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'];

const PAYMENT_LABEL = { PAY_AT_PICKUP: 'Cash at pickup', CASH_ON_DELIVERY: 'Cash on delivery', PAYHERE: 'Paid online' } as const;

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly email: EmailService,
    private readonly settings: SettingsService,
    private readonly push: PushService,
  ) {}

  /** Prices and availability come from the database; anything the browser sends about prices is ignored. */
  async place(input: PlaceOrderInput) {
    const settings = await this.settings.all();
    if (!settings.orderingEnabled) {
      throw new BadRequestException({ message: 'Online ordering is paused right now. Please call us to order.' });
    }

    const ids = [...new Set(input.lines.map((l) => l.itemId))];
    const items = await this.prisma.menuItem.findMany({ where: { id: { in: ids } }, include: { variants: true } });
    const byId = new Map(items.map((i) => [i.id, i]));

    const lines: Omit<OrderItem, 'id' | 'orderId'>[] = [];
    const problems: string[] = [];
    for (const l of input.lines) {
      const item = byId.get(l.itemId);
      if (!item) {
        problems.push('An item in your basket is no longer on the menu.');
        continue;
      }
      if (!item.isAvailable) {
        problems.push(`${item.name} is sold out right now.`);
        continue;
      }
      let unitPrice = item.price;
      let variantLabel: string | null = null;
      if (item.variants.length) {
        const v = item.variants.find((x) => x.key === l.variantId) ?? null;
        if (!v) {
          problems.push(`Choose a size for ${item.name}.`);
          continue;
        }
        unitPrice = v.price;
        variantLabel = v.label;
      }
      if (unitPrice == null) {
        problems.push(`${item.name} can't be ordered online.`);
        continue;
      }
      lines.push({ menuItemId: item.id, nameSnapshot: item.name, variantLabel, unitPrice, qty: l.qty });
    }
    if (problems.length) throw new BadRequestException({ message: problems.join(' '), code: 'BASKET_CHANGED' });

    const subtotal = lines.reduce((n, l) => n + l.unitPrice * l.qty, 0);
    const pickupTime = this.pickupLabel(input.pickupTime);

    let order: (Order & { items: OrderItem[] }) | null = null;
    for (let attempt = 0; attempt < 5 && !order; attempt++) {
      try {
        order = await this.prisma.order.create({
          data: {
            orderNumber: `LH-${Math.floor(10000 + Math.random() * 90000)}`,
            trackingToken: token(),
            customerName: input.name,
            phone: input.phone,
            email: input.email,
            pickupTime,
            notes: input.notes,
            subtotal,
            total: subtotal,
            items: { create: lines },
          },
          include: { items: true },
        });
      } catch (e) {
        // Order number collision: try another number.
        if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002')) throw e;
      }
    }
    if (!order) throw new BadRequestException({ message: 'Please try placing your order again.' });

    await this.email.send('order-placed', order.email, await this.emailData(order));
    await this.push.notify({
      title: `New order ${order.orderNumber}`,
      body: `${order.customerName}: ${formatLKR(order.total)}, pickup ${this.pickupLabel(order.pickupTime).toLowerCase()}`,
      url: '/admin',
      tag: `order-${order.orderNumber}`,
    });
    return { token: order.trackingToken, orderNumber: order.orderNumber };
  }

  private pickupLabel(value: string) {
    if (value === 'ASAP') return 'As soon as possible';
    const at = new Date(value);
    if (Number.isNaN(at.getTime()) || at.getTime() < Date.now() - 5 * 60_000 || at.getTime() > Date.now() + 2 * 86_400_000) {
      throw new BadRequestException({ message: 'Choose another pickup time.', fieldErrors: { pickupTime: 'Choose another pickup time' } });
    }
    return formatColombo(at, { weekday: 'short', month: 'short' });
  }

  async track(trackingToken: string) {
    const order = await this.prisma.order.findUnique({ where: { trackingToken }, include: { items: true } });
    if (!order) throw new NotFoundException('Order not found');
    const settings = await this.settings.all();
    return {
      orderNumber: order.orderNumber,
      status: order.status,
      type: order.type,
      firstName: order.customerName.split(' ')[0],
      pickupTime: order.pickupTime,
      pickupEstimate: settings.pickupEstimate,
      notes: order.notes,
      total: order.total,
      paymentMethod: order.paymentMethod,
      cancelReason: order.status === 'CANCELLED' ? order.cancelReason : null,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      items: order.items.map((i) => ({ id: i.id, name: i.nameSnapshot, variantLabel: i.variantLabel, unitPrice: i.unitPrice, qty: i.qty })),
    };
  }

  // ---------- Staff ----------

  async list(view: 'active' | 'today' | 'history', page: number, search?: string) {
    const todayUtc = colomboInstant(colomboToday(), 0);

    const where: Prisma.OrderWhereInput =
      view === 'active'
        ? { status: { in: ACTIVE } }
        : view === 'today'
          ? { createdAt: { gte: todayUtc } }
          : {};
    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { customerName: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ];
    }
    const take = view === 'active' ? 200 : 50;
    const [rows, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: { items: true },
        orderBy: { createdAt: view === 'active' ? 'asc' : 'desc' },
        take,
        skip: (page - 1) * take,
      }),
      this.prisma.order.count({ where }),
    ]);
    return { rows, total, page, pages: Math.max(1, Math.ceil(total / take)) };
  }

  async get(id: string) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: { items: true } });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  /** Moves an order one step forward (or straight to COMPLETED from READY). */
  async setStatus(user: { id: string }, id: string, status: OrderStatus) {
    const order = await this.get(id);
    if (order.status === 'CANCELLED' || order.status === 'COMPLETED') {
      throw new BadRequestException({ message: `This order is already ${order.status.toLowerCase()}.` });
    }
    const from = FLOW.indexOf(order.status);
    const to = FLOW.indexOf(status);
    if (to === -1 || to <= from) throw new BadRequestException({ message: 'Orders can only move forward.' });

    const updated = await this.prisma.order.update({
      where: { id },
      data: { status, paymentStatus: status === 'COMPLETED' && order.paymentMethod !== 'PAYHERE' ? 'PAID' : undefined },
      include: { items: true },
    });
    await this.audit.log(user.id, 'order.status', 'Order', id, { status: order.status }, { status });
    if (status === 'READY') await this.email.send('order-ready', updated.email, await this.emailData(updated));
    return updated;
  }

  /**
   * Admins may cancel before the kitchen starts (PREPARING); the super admin may
   * cancel any open order and mark a paid order refunded (project plan, 3.3 and 6.1).
   */
  async cancel(user: { id: string; role: Role }, id: string, reason: string, refund: boolean) {
    const order = await this.get(id);
    if (order.status === 'CANCELLED' || order.status === 'COMPLETED') {
      throw new BadRequestException({ message: `This order is already ${order.status.toLowerCase()}.` });
    }
    const beforeKitchen = order.status === 'PLACED' || order.status === 'CONFIRMED';
    if (!beforeKitchen && user.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Once the kitchen has started, only the super admin can cancel this order.');
    }
    const updated = await this.prisma.order.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancelReason: reason,
        paymentStatus: refund && order.paymentStatus === 'PAID' ? 'REFUNDED' : undefined,
      },
      include: { items: true },
    });
    await this.audit.log(user.id, 'order.cancel', 'Order', id, { status: order.status }, { status: 'CANCELLED', reason, refund });
    await this.email.send('order-cancelled', updated.email, { ...(await this.emailData(updated)), reason });
    return updated;
  }

  async emailData(order: Order & { items: OrderItem[] }): Promise<OrderEmailData> {
    const settings = await this.settings.all();
    return {
      firstName: order.customerName.split(' ')[0],
      orderNumber: order.orderNumber,
      trackingUrl: `${process.env.WEB_URL ?? 'http://localhost:3000'}/order/${order.trackingToken}`,
      pickupTime: order.pickupTime,
      pickupEstimate: settings.pickupEstimate,
      lines: order.items.map((i) => ({ qty: i.qty, name: i.nameSnapshot, variant: i.variantLabel, amount: formatLKR(i.unitPrice * i.qty) })),
      total: formatLKR(order.total),
      paymentLabel: PAYMENT_LABEL[order.paymentMethod],
      notes: order.notes,
      reason: order.cancelReason,
    };
  }
}
