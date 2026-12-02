"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, MapPin, Phone, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { trackOrder, type OrderStatus, type TrackedOrder } from "@/lib/orders";
import { ApiError } from "@/lib/client-api";
import { formatLKR } from "@/lib/format";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const TAKEAWAY_STEPS: { status: OrderStatus; label: string; text: string }[] = [
  { status: "PLACED", label: "Order placed", text: "We've received your order." },
  { status: "CONFIRMED", label: "Confirmed", text: "The kitchen has accepted it." },
  { status: "PREPARING", label: "Preparing", text: "Your food is being cooked." },
  { status: "READY", label: "Ready for pickup", text: "Come and collect it at the counter." },
  { status: "COMPLETED", label: "Collected", text: "Enjoy your meal!" },
];

const REFRESH_MS = 15_000;

type State = { kind: "loading" } | { kind: "missing" } | { kind: "error" } | { kind: "ok"; order: TrackedOrder };

export function OrderStatusView({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [state, setState] = useState<State>({ kind: "loading" });

  // Live status: refresh every 15 seconds until the order is finished.
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      try {
        const order = await trackOrder(token, controller.signal);
        setState({ kind: "ok", order });
        if (order.status !== "COMPLETED" && order.status !== "CANCELLED") timer = setTimeout(load, REFRESH_MS);
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        setState((s) => (s.kind === "ok" ? s : e instanceof ApiError && e.status === 404 ? { kind: "missing" } : { kind: "error" }));
        if (!(e instanceof ApiError && e.status === 404)) timer = setTimeout(load, REFRESH_MS);
      }
    };
    void load();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [token]);

  if (state.kind === "loading") {
    return <div className="h-96 animate-pulse rounded-lg bg-card" aria-busy="true" aria-label="Loading your order" />;
  }

  if (state.kind === "missing" || state.kind === "error") {
    return (
      <div className="rounded-lg border border-white/10 bg-card px-6 py-16 text-center">
        <h1 className="text-4xl font-bold">{state.kind === "missing" ? "Order not found" : "We couldn't load your order"}</h1>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">
          {state.kind === "missing"
            ? "Check the link in your confirmation email, or call us on "
            : "Please refresh the page in a moment, or call us on "}
          <a href={`tel:${site.phone.tel}`} className="text-gold hover:underline">{site.phone.display}</a>.
        </p>
        <Button asChild className="mt-6">
          <Link href="/menu">Back to the menu</Link>
        </Button>
      </div>
    );
  }

  const { order } = state;
  const cancelled = order.status === "CANCELLED";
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
        <h1 className="mt-2 text-5xl font-bold sm:text-6xl">
          {cancelled ? "Order cancelled" : `Thanks, ${order.firstName}!`}
        </h1>
        {cancelled ? (
          <div className="mt-6 flex gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-4">
            <XCircle className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
            <div>
              <p className="font-semibold">This order was cancelled.</p>
              {order.cancelReason && <p className="mt-1 text-foreground/85">{order.cancelReason}</p>}
            </div>
          </div>
        ) : (
          <p className="mt-3 max-w-xl text-foreground/80">
            Your take away order is in. We&apos;ve emailed you a confirmation with this tracking link. This page updates
            by itself as the kitchen works on your order. Pay in cash when you collect.
          </p>
        )}

        {!cancelled && (
          <ol className="mt-10 space-y-0" aria-label="Order progress" aria-live="polite">
            {TAKEAWAY_STEPS.map((step, i) => {
              const done = i < currentIndex || order.status === "COMPLETED";
              const current = i === currentIndex && order.status !== "COMPLETED";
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
        )}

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
          <p className="text-sm text-muted-foreground">Usually ready in {order.pickupEstimate}</p>
          <a href={site.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-3 flex min-h-11 items-center gap-2 text-sm text-foreground/85 hover:text-gold">
            <MapPin className="size-4 shrink-0 text-gold" aria-hidden="true" /> {site.address.full}
          </a>
          <a href={`tel:${site.phone.tel}`} className="flex min-h-11 items-center gap-2 text-sm text-foreground/85 hover:text-gold">
            <Phone className="size-4 shrink-0 text-gold" aria-hidden="true" /> {site.phone.display}
          </a>
        </div>
        <div className="border-t border-white/10 pt-5">
          <h2 className="text-2xl font-bold">Your order</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {order.items.map((l) => (
              <li key={l.id} className="flex justify-between gap-3">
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
            <span className="font-display text-lg font-bold uppercase">{cancelled ? "Order total" : "Total to pay"}</span>
            <span className="font-display text-2xl font-bold text-gold tabular-nums">{formatLKR(order.total)}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
