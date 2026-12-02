import { Controller, Get, Header, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { SuperAdminOnly } from '../auth/roles.decorator.js';
import { isoDate } from '../common/schemas.js';
import { colomboInstant, colomboToday } from '../common/time.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { CurrentUser } from '../auth/roles.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';

const rangeQuery = z.object({ range: z.enum(['7d', '30d', '90d', '12m']).default('30d') });
const csvQuery = z.object({ from: isoDate, to: isoDate });

/** Revenue counts COMPLETED orders: the cash has been collected. */
@Controller('admin/analytics')
@SuperAdminOnly()
export class AnalyticsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async sales(@Query({ schema: rangeQuery }) q: z.infer<typeof rangeQuery>) {
    const today = colomboToday();
    const days = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 }[q.range];
    const monthly = q.range === '12m';
    const from = new Date(colomboInstant(today, 0).getTime() - (days - 1) * 86_400_000);
    const bucket = monthly ? 'month' : 'day';

    const series = await this.prisma.$queryRawUnsafe<{ bucket: Date; revenue: bigint; orders: bigint }[]>(
      `SELECT date_trunc('${bucket}', "createdAt" + interval '5 hours 30 minutes') AS bucket,
              COALESCE(SUM(total) FILTER (WHERE status = 'COMPLETED'), 0) AS revenue,
              COUNT(*) FILTER (WHERE status <> 'CANCELLED') AS orders
         FROM "Order" WHERE "createdAt" >= $1
        GROUP BY 1 ORDER BY 1`,
      from,
    );

    const [completed, placed, cancelled, topItems, split] = await Promise.all([
      this.prisma.order.aggregate({ where: { createdAt: { gte: from }, status: 'COMPLETED' }, _sum: { total: true }, _count: true }),
      this.prisma.order.count({ where: { createdAt: { gte: from }, status: { not: 'CANCELLED' } } }),
      this.prisma.order.count({ where: { createdAt: { gte: from }, status: 'CANCELLED' } }),
      this.prisma.$queryRaw<{ name: string; qty: bigint; revenue: bigint }[]>`
        SELECT oi."nameSnapshot" AS name, SUM(oi.qty) AS qty, SUM(oi.qty * oi."unitPrice") AS revenue
          FROM "OrderItem" oi JOIN "Order" o ON o.id = oi."orderId"
         WHERE o."createdAt" >= ${from} AND o.status = 'COMPLETED'
         GROUP BY oi."nameSnapshot" ORDER BY qty DESC, revenue DESC LIMIT 10`,
      this.prisma.order.groupBy({
        by: ['type'],
        where: { createdAt: { gte: from }, status: { not: 'CANCELLED' } },
        _count: true,
        _sum: { total: true },
      }),
    ]);

    const periodStart = (n: number) => new Date(colomboInstant(today, 0).getTime() - (n - 1) * 86_400_000);
    const quick = async (start: Date) =>
      (await this.prisma.order.aggregate({ where: { createdAt: { gte: start }, status: 'COMPLETED' }, _sum: { total: true } }))._sum.total ?? 0;

    const revenue = completed._sum.total ?? 0;
    return {
      range: q.range,
      bucket,
      quick: { today: await quick(periodStart(1)), week: await quick(periodStart(7)), month: await quick(periodStart(30)) },
      totals: {
        revenue,
        completedOrders: completed._count,
        orders: placed,
        cancelled,
        averageOrder: completed._count ? Math.round(revenue / completed._count) : 0,
      },
      series: series.map((s) => ({ bucket: s.bucket.toISOString().slice(0, monthly ? 7 : 10), revenue: Number(s.revenue), orders: Number(s.orders) })),
      topItems: topItems.map((t) => ({ name: t.name, qty: Number(t.qty), revenue: Number(t.revenue) })),
      typeSplit: split.map((s) => ({ type: s.type, orders: s._count, total: s._sum.total ?? 0 })),
    };
  }

  @Get('orders.csv')
  @Header('content-type', 'text/csv; charset=utf-8')
  async csv(@CurrentUser() user: AuthUser, @Query({ schema: csvQuery }) q: z.infer<typeof csvQuery>, @Res({ passthrough: true }) res: Response) {
    const from = colomboInstant(q.from, 0);
    const to = colomboInstant(q.to, 24 * 60);
    const orders = await this.prisma.order.findMany({
      where: { createdAt: { gte: from, lt: to } },
      include: { items: true },
      orderBy: { createdAt: 'asc' },
    });
    await this.audit.log(user.id, 'analytics.export', 'Order', null, undefined, { from: q.from, to: q.to, rows: orders.length });
    res.setHeader('content-disposition', `attachment; filename="legends-hut-orders-${q.from}-to-${q.to}.csv"`);
    const cell = (v: string | number | null) => {
      const s = String(v ?? '');
      // Quote everything; neutralise spreadsheet formulas.
      const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const header = ['Order', 'Placed (Sri Lanka time)', 'Status', 'Type', 'Customer', 'Phone', 'Email', 'Items', 'Total (LKR)', 'Payment', 'Payment status', 'Cancel reason'];
    const lines = orders.map((o) =>
      [
        o.orderNumber,
        new Date(o.createdAt.getTime() + 330 * 60_000).toISOString().replace('T', ' ').slice(0, 16),
        o.status,
        o.type,
        o.customerName,
        o.phone,
        o.email,
        o.items.map((i) => `${i.qty} x ${i.nameSnapshot}${i.variantLabel ? ` (${i.variantLabel})` : ''}`).join('; '),
        o.total,
        o.paymentMethod,
        o.paymentStatus,
        o.cancelReason,
      ]
        .map(cell)
        .join(','),
    );
    return '﻿' + [header.map(cell).join(','), ...lines].join('\r\n');
  }
}
