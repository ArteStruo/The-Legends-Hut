"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { QtyStepper } from "@/components/site/qty-stepper";
import { formatLKR } from "@/lib/format";
import { basketTotals, useBasket } from "@/store/basket";

export function BasketSheet() {
  const { lines, open, setOpen, setQty } = useBasket();
  const { count, subtotal } = basketTotals(lines);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="w-full bg-background sm:max-w-md">
        <SheetHeader className="border-b border-white/10">
          <SheetTitle className="font-display text-2xl uppercase">Your basket</SheetTitle>
          <SheetDescription>
            {count === 0 ? "Nothing here yet." : `${count} ${count === 1 ? "item" : "items"} for take away`}
          </SheetDescription>
        </SheetHeader>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <ShoppingBag className="size-12 text-muted-foreground" aria-hidden="true" />
            <p className="text-muted-foreground">Add a few dishes from the menu to get started.</p>
            <Button asChild onClick={() => setOpen(false)}>
              <Link href="/menu">Browse the menu</Link>
            </Button>
          </div>
        ) : (
          <ul className="flex-1 divide-y divide-white/10 overflow-y-auto px-4">
            {lines.map((l) => (
              <li key={l.key} className="flex items-center gap-3 py-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug">{l.name}</p>
                  {l.variantLabel && (
                    <p className="text-sm text-muted-foreground">{l.variantLabel}</p>
                  )}
                  <p className="mt-1 text-sm font-semibold text-gold tabular-nums">
                    {formatLKR(l.unitPrice * l.qty)}
                  </p>
                </div>
                <QtyStepper
                  value={l.qty}
                  onChange={(q) => setQty(l.key, q)}
                  label={l.variantLabel ? `${l.name}, ${l.variantLabel}` : l.name}
                />
              </li>
            ))}
          </ul>
        )}

        {lines.length > 0 && (
          <SheetFooter className="border-t border-white/10">
            <div className="flex items-baseline justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-display text-2xl font-bold text-gold tabular-nums">
                {formatLKR(subtotal)}
              </span>
            </div>
            <Button asChild size="lg" onClick={() => setOpen(false)}>
              <Link href="/checkout">Go to checkout</Link>
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
