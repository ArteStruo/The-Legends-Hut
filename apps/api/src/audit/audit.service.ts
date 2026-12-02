import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const json = (v: unknown) =>
  v === undefined ? Prisma.JsonNull : (JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue);

/** Records who changed what (project plan, section 3.3). Never blocks the change it records. */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  constructor(private readonly prisma: PrismaService) {}

  async log(userId: string | null, action: string, entity: string, entityId?: string | null, before?: unknown, after?: unknown) {
    try {
      await this.prisma.auditLog.create({
        data: { userId, action, entity, entityId: entityId ?? null, before: json(before), after: json(after) },
      });
    } catch (e) {
      this.logger.error(`Audit log failed for ${action}`, e as Error);
    }
  }
}
