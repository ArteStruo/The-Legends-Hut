import { Controller, Get, Query } from '@nestjs/common';
import { z } from 'zod';
import { SuperAdminOnly } from '../auth/roles.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';

const query = z.object({
  page: z.coerce.number().int().min(1).default(1),
  entity: z.string().optional(),
});

@Controller('admin/audit')
@SuperAdminOnly()
export class AuditController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Query({ schema: query }) q: z.infer<typeof query>) {
    const take = 50;
    const where = q.entity ? { entity: q.entity } : {};
    const [rows, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        skip: (q.page - 1) * take,
        include: { user: { select: { name: true, email: true } } },
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return { rows, total, page: q.page, pages: Math.max(1, Math.ceil(total / take)) };
  }
}
