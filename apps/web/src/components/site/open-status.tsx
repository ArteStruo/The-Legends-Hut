"use client";

import { useEffect, useState } from "react";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Returns whether the restaurant is open right now in Sri Lanka time. */
function isOpenNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: site.timeZone,
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = get("weekday");
  const minutes = Number(get("hour")) * 60 + Number(get("minute"));
  const days = site.hours.map((h) => h.day as string);
  const today = site.hours[days.indexOf(day)];
  const yesterday = site.hours[(days.indexOf(day) + 6) % 7];

  // Still inside yesterday's late-night window?
  const yClose = toMinutes(yesterday.close);
  if (toMinutes(yesterday.close) < toMinutes(yesterday.open) && minutes < yClose) return true;

  const open = toMinutes(today.open);
  const close = toMinutes(today.close);
  return close < open ? minutes >= open : minutes >= open && minutes < close;
}

export function OpenStatus({ className }: { className?: string }) {
  const [open, setOpen] = useState<boolean | null>(null);

  useEffect(() => {
    const update = () => setOpen(isOpenNow());
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "size-2 rounded-full",
          open === null ? "bg-white/30" : open ? "bg-emerald-400" : "bg-red-400",
        )}
      />
      <span>
        {open === null ? site.hoursSummary : open ? "Open now" : "Closed now"}
        {open !== null && <span className="text-muted-foreground"> · 10 AM to 2 AM daily</span>}
      </span>
    </span>
  );
}
