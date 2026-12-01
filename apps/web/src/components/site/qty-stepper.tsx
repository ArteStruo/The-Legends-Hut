"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function QtyStepper({
  value,
  onChange,
  label,
  className,
  max = 20,
}: {
  value: number;
  onChange: (qty: number) => void;
  label: string;
  className?: string;
  max?: number;
}) {
  const btn =
    "flex size-11 items-center justify-center text-foreground transition-colors hover:bg-white/10 hover:text-gold disabled:opacity-40 disabled:hover:bg-transparent";
  return (
    <div
      role="group"
      aria-label={`Quantity for ${label}`}
      className={cn("inline-flex items-center rounded-md border border-white/15", className)}
    >
      <button
        type="button"
        className={btn}
        onClick={() => onChange(value - 1)}
        aria-label={value === 1 ? `Remove ${label}` : `Decrease ${label}`}
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <span className="w-7 text-center font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={btn}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Increase ${label}`}
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
