"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Banknote, Bike, CreditCard, Loader2, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, fieldAria, selectClass } from "@/components/forms/field";
import { QtyStepper } from "@/components/site/qty-stepper";
import { checkoutSchema, type CheckoutValues } from "@/lib/validation";
import { formatLKR } from "@/lib/format";
import { placeOrder } from "@/lib/orders";
import { site } from "@/lib/site";
import { basketTotals, useBasket } from "@/store/basket";
import { cn } from "@/lib/utils";
import { useBasketHydrated, useIsClient } from "@/lib/use-client";
import { isOpenAt, openingLabel } from "@/lib/hours";
import { useSettings } from "@/components/site/settings-provider";
import { applyFieldErrors, ApiError } from "@/lib/client-api";
import type { DayHours } from "@/lib/api-types";

/** Pickup slots every 15 minutes for the next few hours, within opening hours. */
function buildPickupSlots(hours: DayHours[], pickupEstimate: string, now = new Date()) {
  const slots: { value: string; label: string }[] = [
    {
      value: "ASAP",
      label: isOpenAt(hours, now) ? `As soon as possible (about ${pickupEstimate})` : `As soon as we open at ${openingLabel(hours, now)}`,
    },
  ];
  const start = new Date(now.getTime() + 45 * 60_000);
  start.setMinutes(Math.ceil(start.getMinutes() / 15) * 15, 0, 0);
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: site.timeZone, hour: "numeric", minute: "2-digit", hour12: true });
  // Up to 16 slots over the next 24 hours, skipping times we're closed.
  for (let t = start.getTime(), n = 0; slots.length < 17 && n < 96; t += 15 * 60_000, n++) {
    const d = new Date(t);
    if (!isOpenAt(hours, d)) continue;
    slots.push({ value: d.toISOString(), label: fmt.format(d).toUpperCase() });
  }
  return slots;
}

export function CheckoutForm() {
  const router = useRouter();
  const { lines, setQty, clear } = useBasket();
  const { count, subtotal } = basketTotals(lines);
  const hydrated = useBasketHydrated();
  const isClient = useIsClient();
  const { hours, pickupEstimate, orderingEnabled } = useSettings();
  const slots = useMemo(() => (isClient ? buildPickupSlots(hours, pickupEstimate) : []), [isClient, hours, pickupEstimate]);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      orderType: "TAKEAWAY",
      pickupTime: "ASAP",
      paymentMethod: "PAY_AT_PICKUP",
    },
  });

  const onSubmit = async (values: CheckoutValues) => {
    if (lines.length === 0) return;
    try {
      const order = await placeOrder({
        name: values.name,
        phone: values.phone,
        email: values.email,
        pickupTime: values.pickupTime,
        notes: values.notes,
        lines,
      });
      clear();
      router.push(`/order/${order.token}`);
    } catch (e) {
      if (applyFieldErrors(e, setError, ["name", "phone", "email", "pickupTime", "notes"])) return;
      const message = e instanceof ApiError ? e.message : "We couldn't place your order. Please try again or call us.";
      toast.error(message, { duration: 8000 });
    }
  };

  if (!hydrated) {
    return <div className="h-96 animate-pulse rounded-lg bg-card" aria-busy="true" aria-label="Loading your basket" />;
  }

  if (!orderingEnabled) {
    return (
      <div className="rounded-lg border border-gold/50 bg-gold/5 px-6 py-16 text-center">
        <h2 className="text-3xl font-bold">Online ordering is paused</h2>
        <p className="mt-2 text-muted-foreground">
          Please call us on <a href={`tel:${site.phone.tel}`} className="text-gold hover:underline">{site.phone.display}</a> to order.
        </p>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-lg border border-white/10 bg-card px-6 py-20 text-center">
        <ShoppingBag className="size-12 text-muted-foreground" aria-hidden="true" />
        <h2 className="text-3xl font-bold">Your basket is empty</h2>
        <p className="text-muted-foreground">Add some dishes from the menu, then come back here to check out.</p>
        <Button asChild size="lg">
          <Link href="/menu">Browse the menu</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-10 lg:grid-cols-[1fr_380px] lg:items-start">
      <div className="space-y-10">
        {/* Order type */}
        <fieldset className="space-y-4">
          <legend className="font-display text-2xl font-bold uppercase">1. How would you like it?</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <OptionCard checked icon={<ShoppingBag className="size-5" />} title="Take away" text={`Collect from ${site.address.street}`}>
              <input type="radio" value="TAKEAWAY" className="sr-only" {...register("orderType")} />
            </OptionCard>
            <OptionCard disabled icon={<Bike className="size-5" />} title="Delivery" text="Coming soon" />
          </div>
        </fieldset>

        {/* Details */}
        <fieldset className="space-y-4">
          <legend className="font-display text-2xl font-bold uppercase">2. Your details</legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="name" label="Full name" error={errors.name?.message} className="sm:col-span-2">
              <Input autoComplete="name" {...fieldAria("name", errors.name?.message)} {...register("name")} />
            </Field>
            <Field id="phone" label="Mobile number" error={errors.phone?.message} hint="We'll call if there's a problem with your order.">
              <Input type="tel" inputMode="tel" autoComplete="tel" {...fieldAria("phone", errors.phone?.message, "x")} {...register("phone")} />
            </Field>
            <Field id="email" label="Email" error={errors.email?.message} hint="Your confirmation and tracking link go here.">
              <Input type="email" autoComplete="email" {...fieldAria("email", errors.email?.message, "x")} {...register("email")} />
            </Field>
            <Field id="pickupTime" label="Pickup time" error={errors.pickupTime?.message} className="sm:col-span-2">
              <select className={selectClass} {...fieldAria("pickupTime", errors.pickupTime?.message)} {...register("pickupTime")}>
                {slots.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </Field>
            <Field id="notes" label="Notes for the kitchen" optional error={errors.notes?.message} className="sm:col-span-2">
              <Textarea rows={3} placeholder="Allergies, less spicy, extra sauce..." {...fieldAria("notes", errors.notes?.message)} {...register("notes")} />
            </Field>
          </div>
        </fieldset>

        {/* Payment */}
        <fieldset className="space-y-4">
          <legend className="font-display text-2xl font-bold uppercase">3. Payment</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <OptionCard checked icon={<Banknote className="size-5" />} title="Pay at pickup" text="Cash when you collect your order">
              <input type="radio" value="PAY_AT_PICKUP" className="sr-only" {...register("paymentMethod")} />
            </OptionCard>
            <OptionCard disabled icon={<CreditCard className="size-5" />} title="Pay online" text="Card payments coming soon" />
          </div>
        </fieldset>
      </div>

      {/* Summary */}
      <aside className="rounded-lg border border-white/10 bg-card p-5 lg:sticky lg:top-24" aria-labelledby="summary-h">
        <h2 id="summary-h" className="text-2xl font-bold">Order summary</h2>
        <p className="text-sm text-muted-foreground">{count} {count === 1 ? "item" : "items"}</p>
        <ul className="mt-4 divide-y divide-white/10">
          {lines.map((l) => (
            <li key={l.key} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-snug">{l.name}</p>
                {l.variantLabel && <p className="text-xs text-muted-foreground">{l.variantLabel}</p>}
                <p className="text-sm text-gold tabular-nums">{formatLKR(l.unitPrice * l.qty)}</p>
              </div>
              <QtyStepper value={l.qty} onChange={(q) => setQty(l.key, q)} label={l.name} />
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-white/10 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="tabular-nums">{formatLKR(subtotal)}</dd>
          </div>
          <div className="flex items-baseline justify-between pt-2">
            <dt className="font-display text-xl font-bold uppercase">Total</dt>
            <dd className="font-display text-3xl font-bold text-gold tabular-nums">{formatLKR(subtotal)}</dd>
          </div>
        </dl>
        <Button type="submit" size="lg" className="mt-5 w-full" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="animate-spin" aria-hidden="true" /> Placing order...
            </>
          ) : (
            <>Place order · {formatLKR(subtotal)}</>
          )}
        </Button>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          By placing your order you agree to our{" "}
          <Link href="/terms" className="underline hover:text-foreground">Terms &amp; Conditions</Link> and{" "}
          <Link href="/refund-policy" className="underline hover:text-foreground">Refund Policy</Link>.
        </p>
      </aside>
    </form>
  );
}

function OptionCard({
  checked,
  disabled,
  icon,
  title,
  text,
  children,
}: {
  checked?: boolean;
  disabled?: boolean;
  icon: React.ReactNode;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <label
      aria-disabled={disabled || undefined}
      className={cn(
        "relative flex min-h-20 items-center gap-4 rounded-lg border p-4",
        checked && "border-gold bg-gold/10",
        disabled && "cursor-not-allowed border-white/10 opacity-55",
        !checked && !disabled && "border-white/15",
      )}
    >
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", checked ? "bg-gold text-primary-foreground" : "bg-white/10")} aria-hidden="true">
        {icon}
      </span>
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-muted-foreground">{text}</span>
      </span>
      {children}
      {disabled && <span className="sr-only">(unavailable)</span>}
    </label>
  );
}
