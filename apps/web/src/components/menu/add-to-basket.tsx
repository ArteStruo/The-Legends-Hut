"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { isOrderable, type MenuItem } from "@/data/menu";
import { formatLKR } from "@/lib/format";
import { useSettings } from "@/components/site/settings-provider";
import { useBasket } from "@/store/basket";
import { cn } from "@/lib/utils";

export function AddToBasket({ item, className }: { item: MenuItem; className?: string }) {
  const add = useBasket((s) => s.add);
  const setOpen = useBasket((s) => s.setOpen);
  const [variantId, setVariantId] = useState(item.variants?.[0]?.id);
  const { orderingEnabled } = useSettings();

  if (!isOrderable(item)) {
    return (
      <span className={cn("text-sm text-muted-foreground", className)}>
        {item.available === false ? "Sold out" : "Ask in store"}
      </span>
    );
  }

  if (!orderingEnabled) return null;

  const variant = item.variants?.find((v) => v.id === variantId);

  const onAdd = () => {
    add(item, variantId);
    toast.success(`${item.name}${variant ? ` (${variant.label})` : ""} added`, {
      action: { label: "View basket", onClick: () => setOpen(true) },
      duration: 2500,
    });
  };

  return (
    <div className={cn("flex flex-wrap items-center justify-end gap-2", className)}>
      {item.variants && (
        <div role="radiogroup" aria-label={`Size for ${item.name}`} className="inline-flex overflow-hidden rounded-md border border-white/15">
          {item.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={v.id === variantId}
              onClick={() => setVariantId(v.id)}
              className={cn(
                "min-h-11 px-3.5 text-sm font-semibold transition-colors",
                v.id === variantId ? "bg-white text-background" : "text-foreground/75 hover:text-foreground",
              )}
            >
              {v.label} <span className="sr-only">{formatLKR(v.price)}</span>
            </button>
          ))}
        </div>
      )}
      <Button onClick={onAdd} variant="outline" className="border-gold/60 hover:border-gold hover:bg-gold hover:text-primary-foreground" aria-label={`Add ${item.name}${variant ? `, ${variant.label}` : ""} to basket`}>
        <Plus aria-hidden="true" /> Add
      </Button>
    </div>
  );
}

export function ItemPrice({ item }: { item: MenuItem }) {
  if (item.price === null && !item.variants) return null;
  if (item.variants) {
    return (
      <span className="font-display text-lg font-bold text-gold tabular-nums">
        {item.variants.map((v) => formatLKR(v.price)).join(" / ")}
      </span>
    );
  }
  return (
    <span className="font-display text-lg font-bold text-gold tabular-nums">
      {formatLKR(item.price!)}
    </span>
  );
}
