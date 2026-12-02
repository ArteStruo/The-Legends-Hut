import { Controller, Get, Header, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { SuperAdminOnly } from '../auth/roles.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmailService } from './email.service.js';
import { SAMPLES, TEMPLATE_LABELS } from './samples.js';
import { TEMPLATES, type TemplateName } from './templates.js';

const listQuery = z.object({ page: z.coerce.number().int().min(1).default(1) });

@Controller('admin/emails')
@SuperAdminOnly()
export class EmailController {
  constructor(
    private readonly email: EmailService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('templates')
  templates() {
    return {
      resendConfigured: !!process.env.RESEND_API_KEY,
      from: process.env.EMAIL_FROM ?? null,
      templates: (Object.keys(TEMPLATES) as TemplateName[]).map((id) => ({ id, label: TEMPLATE_LABELS[id] })),
    };
  }

  /** Renders a template with sample data, for the preview page. */
  @Get('preview/:template')
  @Header('content-type', 'text/html; charset=utf-8')
  async preview(@Param('template') template: string) {
    if (!(template in TEMPLATES)) throw new NotFoundException('No such template');
    const t = template as TemplateName;
    const rendered = await this.email.render(t, SAMPLES[t] as never);
    return rendered.html;
  }

  @Get()
  async outbox(@Query({ schema: listQuery }) q: z.infer<typeof listQuery>) {
    const take = 50;
    const [rows, total] = await Promise.all([
      this.prisma.emailOutbox.findMany({
        orderBy: { createdAt: 'desc' },
        take,
        skip: (q.page - 1) * take,
        omit: { html: true, text: true },
      }),
      this.prisma.emailOutbox.count(),
    ]);
    return { rows, total, page: q.page, pages: Math.max(1, Math.ceil(total / take)) };
  }

  @Get(':id/html')
  @Header('content-type', 'text/html; charset=utf-8')
  async html(@Param('id') id: string) {
    const row = await this.prisma.emailOutbox.findUnique({ where: { id }, select: { html: true } });
    if (!row) throw new NotFoundException();
    return row.html;
  }

  @Post(':id/retry')
  retry(@Param('id') id: string) {
    return this.email.retry(id);
  }
}
