import { site } from "@/lib/site";
import { formatTime } from "@/lib/format";
import type { DayHours } from "@/lib/api-types";

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const forDay = (hours: DayHours[], day: string) => hours.find((h) => h.day === day) ?? hours[0];

/** Weekday name and minutes past midnight in Sri Lanka time. */
function colomboClock(at: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: site.timeZone,
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { day: get("weekday"), minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

const yesterdayOf = (day: string) => DAYS[(DAYS.indexOf(day) + 6) % 7];

/** Is the restaurant open at this moment (Sri Lanka time)? Handles closing after midnight. */
export function isOpenAt(hours: DayHours[], at: Date) {
  const { day, minutes } = colomboClock(at);
  const today = forDay(hours, day);
  const yesterday = forDay(hours, yesterdayOf(day));
  const yClose = toMinutes(yesterday.close);
  if (yClose < toMinutes(yesterday.open) && minutes < yClose) return true;
  const open = toMinutes(today.open);
  const close = toMinutes(today.close);
  return close <= open ? minutes >= open : minutes >= open && minutes < close;
}

/** The closing time that applies right now, e.g. "12 AM" or "2 AM". */
export function closingLabel(hours: DayHours[], at: Date) {
  const { day, minutes } = colomboClock(at);
  const yesterday = forDay(hours, yesterdayOf(day));
  if (toMinutes(yesterday.close) < toMinutes(yesterday.open) && minutes < toMinutes(yesterday.close)) {
    return formatTime(yesterday.close);
  }
  return formatTime(forDay(hours, day).close);
}

/** Today's opening time, e.g. "10 AM". */
export function openingLabel(hours: DayHours[], at: Date) {
  return formatTime(forDay(hours, colomboClock(at).day).open);
}

/** Hours for a calendar date ("YYYY-MM-DD"): opening and closing as minutes from that day's midnight. */
export function hoursForDate(hours: DayHours[], isoDate: string) {
  const weekday = new Date(`${isoDate}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long" });
  const h = forDay(hours, weekday);
  const open = toMinutes(h.open);
  let close = toMinutes(h.close);
  if (close <= open) close += 24 * 60;
  return { open, close };
}

/** Consecutive days with the same hours, e.g. "Monday to Thursday: 10 AM to 12 AM". */
export function hoursGroups(hours: DayHours[]) {
  const groups: { days: string[]; time: string }[] = [];
  for (const day of DAYS) {
    const h = forDay(hours, day);
    const time = `${formatTime(h.open)} to ${formatTime(h.close)}`;
    const last = groups.at(-1);
    if (last && last.time === time) last.days.push(day);
    else groups.push({ days: [day], time });
  }
  // Sunday matching Monday's hours reads better first: "Sunday to Thursday".
  if (groups.length > 1 && groups.at(-1)!.time === groups[0].time) {
    const tail = groups.pop()!;
    groups[0].days = [...tail.days, ...groups[0].days];
  }
  return groups.map((g) => ({
    days: g.days.length === 1 ? g.days[0] : g.days.length === 2 ? `${g.days[0]} and ${g.days[1]}` : `${g.days[0]} to ${g.days.at(-1)}`,
    time: g.time,
  }));
}
