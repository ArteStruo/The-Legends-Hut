"use client";

import { use, useMemo } from "react";
import Link from "next/link";
import { Check, Copy, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getOrder, type Order, type OrderStatus } from "@/lib/orders";
import { formatLKR } from "@/lib/format";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { useIsClient } from "@/lib/use-client";

const TAKEAWAY_STEPS: { status: OrderStatus; label: string; text: string }[] = [
  { status: "PLACED", label: "Order placed", text: "We've received your order." },
  { status: "CONFIRMED", label: "Confirmed", text: "The kitchen has accepted it." },
  { status: "PREPARING", label: "Preparing", text: "Your food is being cooked." },
  { status: "READY", label: "Ready for pickup", text: "Come and collect it at the counter." },
  { status: "COMPLETED", label: "Collected", text: "Enjoy your meal!" },
];

export function OrderStatusView({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  // TODO(api): replace with GET /orders/track/:token and live updates (SSE or polling).
  const isClient = useIsClient();
  const order: Order | null | undefined = useMemo(
    () => (isClient ? getOrder(token) : undefined),
    [isClient, token],
  );

  if (order === undefined) {
    return <div className="h-96 animate-pulse rounded-lg bg-card" aria-busy="true" aria-label="Loading your order" />;
  }

  if (order === null) {
    return (
      <div className="rounded-lg border border-white/10 bg-card px-6 py-16 text-center">
        <h1 className="text-4xl font-bold">Order not found</h1>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">
          We couldn&apos;t find this order. Check the link in your confirmation email, or call us on{" "}
          <a href={`tel:${site.phone.tel}`} className="text-gold hover:underline">{site.phone.display}</a>.
        </p>
        <Button asChild className="mt-6">
          <Link href="/menu">Back to the menu</Link>
        </Button>
      </div>
    );
  }

  const currentIndex = TAKEAWAY_STEPS.findIndex((s) => s.status === order.status);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Tracking link copied");
    } catch {
      toast.error("Couldn't copy. Bookmark this page instead.");
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start">
      <div>
        <p className="font-display text-sm font-semibold tracking-[0.2em] text-gold uppercase">Order {order.orderNumber}</p>
        <h1 className="mt-2 text-5xl font-bold sm:text-6xl">Thanks, {order.customer.name.split(" ")[0]}!</h1>
        <p className="mt-3 max-w-xl text-foreground/80">
          {/* TODO(api): once emails are live, add "We've sent a confirmation to {email}". */}
          Your take away order is in. Keep this page&apos;s link to check on your order, and pay in
          cash when you collect.
        </p>

        <ol className="mt-10 space-y-0" aria-label="Order progress">
          {TAKEAWAY_STEPS.map((step, i) => {
            const done = i < currentIndex;
            const current = i === currentIndex;
            return (
              <li key={step.status} className="relative flex gap-4 pb-8 last:pb-0" aria-current={current ? "step" : undefined}>
                {i < TAKEAWAY_STEPS.length - 1 && (
                  <span className={cn("absolute top-10 left-5 h-[calc(100%-2.5rem)] w-px", done ? "bg-gold" : "bg-white/15")} aria-hidden="true" />
                )}
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-full border-2 font-bold",
                    done && "border-gold bg-gold text-primary-foreground",
                    current && "border-gold text-gold",
                    !done && !current && "border-white/20 text-muted-foreground",
                  )}
                >
                  {done ? <Check className="size-5" aria-hidden="true" /> : i + 1}
                </span>
                <div className="pt-1.5">
                  <p className={cn("font-semibold", !done && !current && "text-muted-foreground")}>
                    {step.label}
                    {current && <span className="sr-only"> (current status)</span>}
                  </p>
                  {(done || current) && <p className="text-sm text-muted-foreground">{step.text}</p>}
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-10 flex flex-wrap gap-3">
          <Button variant="outline" onClick={copyLink}>
            <Copy aria-hidden="true" /> Copy tracking link
          </Button>
          <Button asChild variant="ghost">
            <Link href="/menu">Order something else</Link>
          </Button>
        </div>
      </div>

      <aside className="space-y-5 rounded-lg border border-white/10 bg-card p-5">
        <div>
          <h2 className="text-2xl font-bold">Pickup</h2>
          <p className="mt-1 text-sm text-foreground/85">{order.pickupTime}</p>
          <a href={site.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-3 flex gap-2 text-sm text-foreground/85 hover:text-gold">
            <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" /> {site.address.full}
          </a>
          <a href={`tel:${site.phone.tel}`} className="mt-2 flex gap-2 text-sm text-foreground/85 hover:text-gold">
            <Phone className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" /> {site.phone.display}
          </a>
        </div>
        <div className="border-t border-white/10 pt-5">
          <h2 className="text-2xl font-bold">Your order</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {order.lines.map((l) => (
              <li key={l.key} className="flex justify-between gap-3">
                <span>
                  {l.qty} × {l.name}
                  {l.variantLabel && <span className="text-muted-foreground"> ({l.variantLabel})</span>}
                </span>
                <span className="tabular-nums">{formatLKR(l.qty * l.unitPrice)}</span>
              </li>
            ))}
          </ul>
          {order.notes && <p className="mt-3 text-sm text-muted-foreground">Notes: {order.notes}</p>}
          <div className="mt-4 flex items-baseline justify-between border-t border-white/10 pt-4">
            <span className="font-display text-lg font-bold uppercase">Total to pay</span>
            <span className="font-display text-2xl font-bold text-gold tabular-nums">{formatLKR(order.total)}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
