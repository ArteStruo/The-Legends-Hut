import { cn } from "@/lib/utils";

/** A small label on a room's photo, e.g. "Opening soon". */
export function RoomTag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "rounded-md bg-gold px-3 py-1.5 font-display text-sm font-bold tracking-wider text-primary-foreground uppercase shadow-lg shadow-black/40",
        className,
      )}
    >
      {children}
    </span>
  );
}
