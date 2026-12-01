"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Phone, ShoppingBag } from "lucide-react";
import { formatLKR } from "@/lib/format";
import { site } from "@/lib/site";
import { basketTotals, useBasket } from "@/store/basket";
import { cn } from "@/lib/utils";

const HIDDEN_ON = ["/checkout", "/order/"];

/**
 * Phone-only bar at the foot of the screen. With an empty basket: Order online
 * and Call. With items: Call and View basket. Kept off the first screen so it
 * never repeats the hero's own buttons.
 */
export function ActionBar() {
  const pathname = usePathname();
  const lines = useBasket((s) => s.lines);
  const setOpen = useBasket((s) => s.setOpen);
  const { count, subtotal } = basketTotals(lines);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  if (HIDDEN_ON.some((p) => pathname.startsWith(p))) return null;
  const onMenu = pathname === "/menu";
  if (count === 0 && onMenu) return null;
  const visible = count > 0 || scrolled;

  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform duration-300 md:hidden",
        visible ? "translate-y-0" : "pointer-events-none translate-y-full",
      )}
      aria-hidden={visible ? undefined : true}
    >
      <div className="mx-auto flex max-w-md gap-3">
        {count > 0 ? (
          <>
            <a
              href={`tel:${site.phone.tel}`}
              aria-label={`Call ${site.phone.display}`}
              tabIndex={visible ? undefined : -1}
              className="flex size-12 shrink-0 items-center justify-center rounded-md border border-white/20 transition-colors hover:border-gold hover:text-gold"
            >
              <Phone className="size-5" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => setOpen(true)}
              tabIndex={visible ? undefined : -1}
              className="flex min-h-12 flex-1 items-center justify-between gap-3 rounded-md bg-gold px-4 font-semibold text-primary-foreground transition-[transform,background-color] hover:bg-gold-soft active:translate-y-0.5"
            >
              <span className="flex items-center gap-2">
                <ShoppingBag className="size-5" aria-hidden="true" />
                View basket · {count}
              </span>
              <span className="tabular-nums">{formatLKR(subtotal)}</span>
            </button>
          </>
        ) : (
          <>
            <Link
              href="/menu"
              tabIndex={visible ? undefined : -1}
              className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md bg-gold font-semibold text-primary-foreground transition-[transform,background-color] hover:bg-gold-soft active:translate-y-0.5"
            >
              <ShoppingBag className="size-5" aria-hidden="true" /> Order online
            </Link>
            <a
              href={`tel:${site.phone.tel}`}
              tabIndex={visible ? undefined : -1}
              className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md border border-white/25 font-semibold transition-colors hover:border-gold hover:text-gold"
            >
              <Phone className="size-5" aria-hidden="true" /> Call us
            </a>
          </>
        )}
      </div>
    </div>
  );
}
