import { Injectable, Logger } from '@nestjs/common';

/**
 * Asks the Next.js site to drop its cached copy of public data (menu, rooms,
 * settings) after staff change it, so customers see updates within seconds
 * (project plan, section 6.4). Failures are logged, never thrown: the site's
 * own cache lifetime still refreshes the data.
 */
@Injectable()
export class WebRevalidator {
  private readonly logger = new Logger(WebRevalidator.name);

  async revalidate(tags: string[]) {
    const url = process.env.WEB_URL;
    const secret = process.env.WEB_REVALIDATE_SECRET;
    if (!url || !secret) return;
    try {
      const res = await fetch(`${url}/revalidate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-revalidate-secret': secret },
        body: JSON.stringify({ tags }),
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) this.logger.warn(`Website revalidate returned ${res.status}`);
    } catch (e) {
      this.logger.warn(`Website revalidate failed: ${(e as Error).message}`);
    }
  }
}
