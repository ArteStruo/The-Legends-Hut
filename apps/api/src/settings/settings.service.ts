import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { DEFAULT_SETTINGS, type DayHours, type SiteSettings } from './defaults.js';
import { toMinutes, weekdayOf } from '../common/time.js';

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async all(): Promise<SiteSettings> {
    const rows = await this.prisma.setting.findMany();
    const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    return { ...DEFAULT_SETTINGS, ...stored } as SiteSettings;
  }

  async update(userId: string, patch: Partial<SiteSettings>) {
    const before = await this.all();
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined) continue;
      await this.prisma.setting.upsert({
        where: { key },
        update: { value: value as Prisma.InputJsonValue },
        create: { key, value: value as Prisma.InputJsonValue },
      });
    }
    const after = await this.all();
    const changed = Object.keys(patch).filter((k) => JSON.stringify(before[k as keyof SiteSettings]) !== JSON.stringify(after[k as keyof SiteSettings]));
    if (changed.length) {
      await this.audit.log(
        userId,
        'settings.update',
        'Setting',
        changed.join(','),
        Object.fromEntries(changed.map((k) => [k, before[k as keyof SiteSettings]])),
        Object.fromEntries(changed.map((k) => [k, after[k as keyof SiteSettings]])),
      );
    }
    return after;
  }

  /** Opening and closing for a calendar date as minutes after that date's midnight (close may pass 24:00). */
  hoursForDate(hours: DayHours[], isoDate: string) {
    const day = hours.find((h) => h.day === weekdayOf(isoDate)) ?? hours[0];
    const open = toMinutes(day.open);
    let close = toMinutes(day.close);
    if (close <= open) close += 24 * 60;
    return { open, close };
  }

  /** "Sun to Thu 10 AM to 12 AM" style lines for emails. */
  hoursLines(hours: DayHours[]) {
    const fmt = (hhmm: string) => {
      const [h, m] = hhmm.split(':').map(Number);
      const suffix = h >= 12 ? 'PM' : 'AM';
      const hour = h % 12 === 0 ? 12 : h % 12;
      return m ? `${hour}:${String(m).padStart(2, '0')} ${suffix}` : `${hour} ${suffix}`;
    };
    const groups: { days: string[]; time: string }[] = [];
    for (const h of hours) {
      const time = `${fmt(h.open)} to ${fmt(h.close)}`;
      const last = groups.at(-1);
      if (last && last.time === time) last.days.push(h.day.slice(0, 3));
      else groups.push({ days: [h.day.slice(0, 3)], time });
    }
    return groups.map((g) => `${g.days.length > 2 ? `${g.days[0]} to ${g.days.at(-1)}` : g.days.join(' & ')}: ${g.time}`);
  }
}
