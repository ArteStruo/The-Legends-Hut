import type { Room } from "@/data/rooms";
import type { HappyHours } from "@/lib/api-types";
import { formatLKR, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/** The room's terms: minimum bill, hours covered, extra hours and happy hours. */
export function RoomRates({ room, happyHours, className }: { room: Room; happyHours: HappyHours; className?: string }) {
  const p = room.pricing;
  return (
    <div className={cn("rounded-lg border border-white/10 bg-card p-5", className)}>
      <p className="text-sm text-muted-foreground">Minimum bill to use the room</p>
      <p className="font-display text-4xl font-bold text-gold tabular-nums">{formatLKR(p.minimumBill)}</p>
      <p className="mt-1 text-foreground/85">
        No room charge. Spend it on food and drinks.
      </p>
      <dl className="mt-4 divide-y divide-white/10 border-t border-white/10 text-base">
        <div className="flex justify-between gap-4 py-2.5">
          <dt className="text-foreground/80">Time included</dt>
          <dd className="font-semibold">{p.includedHours} hours</dd>
        </div>
        <div className="flex justify-between gap-4 py-2.5">
          <dt className="text-foreground/80">Each extra hour</dt>
          <dd className="font-semibold tabular-nums">{formatLKR(p.extraHourRate)}</dd>
        </div>
        <div className="flex justify-between gap-4 py-2.5">
          <dt className="text-foreground/80">
            Happy hours
            <span className="block text-sm text-muted-foreground">
              {happyHours
                ? `${happyHours.days}, ${formatTime(happyHours.from)} to ${formatTime(happyHours.to)}`
                : "Ask us for this week's times"}
            </span>
          </dt>
          <dd className="font-semibold text-gold tabular-nums">{formatLKR(p.happyHourMinimumBill)} bill</dd>
        </div>
      </dl>
    </div>
  );
}
