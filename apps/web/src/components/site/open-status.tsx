"use client";

import { useEffect, useState } from "react";
import { closingLabel, isOpenAt, openingLabel } from "@/lib/hours";
import { useSettings } from "@/components/site/settings-provider";
import { cn } from "@/lib/utils";

type Status = { open: boolean; closes: string; opens: string } | null;

export function OpenStatus({ className }: { className?: string }) {
  const { hours } = useSettings();
  const [status, setStatus] = useState<Status>(null);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setStatus({ open: isOpenAt(hours, now), closes: closingLabel(hours, now), opens: openingLabel(hours, now) });
    };
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, [hours]);

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "size-2 shrink-0 rounded-full",
          status === null ? "bg-white/30" : status.open ? "bg-emerald-400" : "bg-red-400",
        )}
      />
      <span>
        {status === null ? (
          "Opening hours"
        ) : status.open ? (
          <>
            Open now <span className="text-muted-foreground">· until {status.closes}</span>
          </>
        ) : (
          <>
            Closed now <span className="text-muted-foreground">· opens {status.opens}</span>
          </>
        )}
      </span>
    </span>
  );
}
