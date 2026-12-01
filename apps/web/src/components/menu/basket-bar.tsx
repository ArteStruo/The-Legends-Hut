"use client";

import { ShoppingBag } from "lucide-react";
import { formatLKR } from "@/lib/format";
import { basketTotals, useBasket } from "@/store/basket";

/** Floating basket summary shown on the menu page once something is added. */
export function BasketBar() {
  const lines = useBasket((s) => s.lines);
  const setOpen = useBasket((s) => s.setOpen);
  const { count, subtotal } = basketTotals(lines);
  if (count === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="pointer-events-auto mx-auto flex min-h-14 w-full max-w-md items-center justify-between gap-4 rounded-lg bg-gold px-5 font-semibold text-primary-foreground shadow-2xl shadow-black/60 transition-colors hover:bg-gold-soft"
      >
        <span className="flex items-center gap-3">
          <span className="relative">
            <ShoppingBag className="size-5" aria-hidden="true" />
          </span>
          View basket · {count} {count === 1 ? "item" : "items"}
        </span>
        <span className="tabular-nums">{formatLKR(subtotal)}</span>
      </button>
    </div>
  );
}
