"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { itemsById, type MenuItem } from "@/data/menu";

export type BasketLine = {
  /** itemId plus variant, so Regular and Large are separate lines. */
  key: string;
  itemId: string;
  variantId?: string;
  name: string;
  variantLabel?: string;
  unitPrice: number;
  qty: number;
};

type BasketState = {
  lines: BasketLine[];
  open: boolean;
  setOpen: (open: boolean) => void;
  add: (item: MenuItem, variantId?: string, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const MAX_QTY = 20;

export const useBasket = create<BasketState>()(
  persist(
    (set) => ({
      lines: [],
      open: false,
      setOpen: (open) => set({ open }),
      add: (item, variantId, qty = 1) =>
        set((state) => {
          const variant = item.variants?.find((v) => v.id === variantId) ?? item.variants?.[0];
          const unitPrice = variant?.price ?? item.price;
          if (unitPrice == null) return state;
          const key = variant ? `${item.id}::${variant.id}` : item.id;
          const existing = state.lines.find((l) => l.key === key);
          if (existing) {
            return {
              lines: state.lines.map((l) =>
                l.key === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l,
              ),
            };
          }
          return {
            lines: [
              ...state.lines,
              {
                key,
                itemId: item.id,
                variantId: variant?.id,
                name: item.name,
                variantLabel: variant?.label,
                unitPrice,
                qty,
              },
            ],
          };
        }),
      setQty: (key, qty) =>
        set((state) => ({
          lines:
            qty <= 0
              ? state.lines.filter((l) => l.key !== key)
              : state.lines.map((l) =>
                  l.key === key ? { ...l, qty: Math.min(MAX_QTY, qty) } : l,
                ),
        })),
      remove: (key) => set((state) => ({ lines: state.lines.filter((l) => l.key !== key) })),
      clear: () => set({ lines: [] }),
    }),
    {
      name: "lh-basket",
      version: 1,
      // Rehydrated by <BasketHydrator /> after mount to avoid SSR mismatches.
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ lines: state.lines }),
      // Re-price from the current menu on load and drop items that no longer exist.
      merge: (persisted, current) => {
        const saved = (persisted as { lines?: BasketLine[] })?.lines ?? [];
        const lines = saved.flatMap((l) => {
          const item = itemsById.get(l.itemId);
          if (!item || item.available === false) return [];
          const variant = item.variants?.find((v) => v.id === l.variantId);
          const price = variant?.price ?? item.price;
          return price == null ? [] : [{ ...l, unitPrice: price }];
        });
        return { ...current, lines };
      },
    },
  ),
);

export function basketTotals(lines: BasketLine[]) {
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = lines.reduce((n, l) => n + l.qty * l.unitPrice, 0);
  return { count, subtotal };
}
