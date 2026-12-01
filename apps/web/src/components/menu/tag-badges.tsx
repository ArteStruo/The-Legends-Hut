import { Flame, Leaf } from "lucide-react";
import type { MenuTag } from "@/data/menu";

export function TagBadges({ tags }: { tags?: MenuTag[] }) {
  if (!tags?.length) return null;
  return (
    <span className="inline-flex gap-1.5 align-middle">
      {tags.includes("veg") && (
        <span className="inline-flex items-center gap-1 rounded-sm border border-emerald-400/40 px-1.5 py-0.5 text-[13px] font-medium text-emerald-300">
          <Leaf className="size-3" aria-hidden="true" /> Veg
        </span>
      )}
      {tags.includes("spicy") && (
        <span className="inline-flex items-center gap-1 rounded-sm border border-red-400/40 px-1.5 py-0.5 text-[13px] font-medium text-red-300">
          <Flame className="size-3" aria-hidden="true" /> Spicy
        </span>
      )}
    </span>
  );
}
