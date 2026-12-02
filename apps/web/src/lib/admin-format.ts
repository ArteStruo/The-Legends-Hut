const TZ = "Asia/Colombo";

/** "Sat 12 Dec, 7:00 PM" in Sri Lanka time. */
export function dateTime(iso: string | Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

/** "7:00 PM" in Sri Lanka time. */
export function timeOnly(iso: string | Date) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));
}

/** "Saturday 12 December" in Sri Lanka time. */
export function dayLabel(iso: string | Date) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
}

/** "5 min ago", "2 h ago", or a date for older times. */
export function ago(iso: string | Date, now = Date.now()) {
  const mins = Math.round((now - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  if (mins < 24 * 60) return `${Math.floor(mins / 60)} h ago`;
  return dateTime(iso);
}

/** YYYY-MM-DD for a date in Sri Lanka time, offset by whole days. */
export function isoDay(offsetDays = 0, from = new Date()) {
  const d = new Date(from.getTime() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
}
