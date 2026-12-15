import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { EmailModule } from './email/email.module.js';
import { MenuModule } from './menu/menu.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { RoomsModule } from './rooms/rooms.module.js';
import { PushModule } from './push/push.module.js';
import { InboxController } from './inbox/inbox.controller.js';
import { UsersController } from './users/users.controller.js';
import { AnalyticsController } from './analytics/analytics.controller.js';
import { HealthController } from './health.controller.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    // Default limit for every route; public forms set stricter limits with @Throttle.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule,
    AuditModule,
    AuthModule,
    SettingsModule,
    EmailModule,
    PushModule,
    MenuModule,
    OrdersModule,
    RoomsModule,
  ],
  controllers: [InboxController, UsersController, AnalyticsController, HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
