/** Sri Lanka is UTC+05:30 all year (no daylight saving). */
export const COLOMBO_OFFSET_MIN = 330;
export const TIME_ZONE = 'Asia/Colombo';

/** Builds a UTC instant from a Sri Lanka calendar date and minutes after that date's midnight. */
export function colomboInstant(isoDate: string, minutesFromMidnight: number) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, minutesFromMidnight - COLOMBO_OFFSET_MIN));
}

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export function weekdayOf(isoDate: string) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
}

/** "Monday 7 December, 7:00 PM" in Sri Lanka time. */
export function formatColombo(date: Date, opts: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    ...opts,
  }).format(date);
}

/** Today's date in Sri Lanka as YYYY-MM-DD. */
export function colomboToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now);
}

/** Minutes after midnight (may pass 24:00) as "10 AM", "12 AM", "1:30 PM". */
export function clockLabel(minutes: number) {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}${mm ? `:${String(mm).padStart(2, '0')}` : ''} ${h >= 12 ? 'PM' : 'AM'}`;
}
