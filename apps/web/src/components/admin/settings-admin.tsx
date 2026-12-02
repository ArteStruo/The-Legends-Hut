"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ErrorNote, PageHeader } from "@/components/admin/ui";
import { api, ApiError } from "@/lib/client-api";
import type { SiteSettings } from "@/lib/api-types";
import { cn } from "@/lib/utils";

export function SettingsAdmin() {
  const q = useQuery({ queryKey: ["settings"], queryFn: () => api<SiteSettings>("/admin/settings") });
  return (
    <div className="max-w-4xl">
      <PageHeader title="Settings" description="Changes apply to the website within seconds and are recorded in the audit log." />
      {q.isPending ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : q.isError ? (
        <ErrorNote error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <SettingsForm initial={q.data} />
      )}
    </div>
  );
}

function Toggle({ id, label, help, checked, onChange, disabled }: { id: string; label: string; help: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <div>
        <p id={`${id}-l`} className="font-semibold">{label}</p>
        <p id={`${id}-h`} className="text-sm text-muted-foreground">{help}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-l`}
        aria-describedby={`${id}-h`}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-50",
          checked ? "border-gold bg-gold" : "border-white/20 bg-white/10",
        )}
      >
        <span className={cn("inline-block size-5 rounded-full bg-white shadow transition-transform", checked ? "translate-x-6" : "translate-x-1")} />
      </button>
    </div>
  );
}

function SettingsForm({ initial }: { initial: SiteSettings }) {
  const qc = useQueryClient();
  const [s, setS] = useState(initial);
  const [hhOn, setHhOn] = useState(!!initial.happyHours);
  const [hh, setHh] = useState(initial.happyHours ?? { days: "Monday to Thursday", from: "15:00", to: "18:00" });
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const saved = await api<SiteSettings>("/admin/settings", {
        method: "PATCH",
        body: {
          hours: s.hours,
          happyHours: hhOn ? hh : null,
          orderingEnabled: s.orderingEnabled,
          deliveryEnabled: s.deliveryEnabled,
          onlinePaymentEnabled: s.onlinePaymentEnabled,
          pickupEstimate: s.pickupEstimate,
          bookingExpiryHours: Number(s.bookingExpiryHours),
        },
      });
      setS(saved);
      qc.setQueryData(["settings"], saved);
      toast.success("Settings saved. The website shows them within seconds.");
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors);
        toast.error(err.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const setDay = (i: number, k: "open" | "close", v: string) => setS((x) => ({ ...x, hours: x.hours.map((h, j) => (j === i ? { ...h, [k]: v } : h)) }));

  return (
    <form onSubmit={save} noValidate className="space-y-6">
      <section className="rounded-lg border border-white/10 bg-card p-5" aria-labelledby="hours-h">
        <h2 id="hours-h" className="text-2xl font-bold">Opening hours</h2>
        <p className="mt-1 text-sm text-muted-foreground">A closing time earlier than the opening time means after midnight (e.g. 10:00 to 02:00).</p>
        <div className="mt-4 divide-y divide-white/10">
          {s.hours.map((h, i) => (
            <div key={h.day} className="grid grid-cols-[7rem_1fr_1fr] items-center gap-3 py-2">
              <span className="font-semibold">{h.day}</span>
              <div>
                <label className="sr-only" htmlFor={`open-${h.day}`}>{h.day} opening</label>
                <Input id={`open-${h.day}`} type="time" value={h.open} onChange={(e) => setDay(i, "open", e.target.value)} />
              </div>
              <div>
                <label className="sr-only" htmlFor={`close-${h.day}`}>{h.day} closing</label>
                <Input id={`close-${h.day}`} type="time" value={h.close} onChange={(e) => setDay(i, "close", e.target.value)} />
              </div>
            </div>
          ))}
        </div>
        {errors.hours && <p className="mt-2 text-sm text-destructive">{errors.hours}</p>}
      </section>

      <section className="rounded-lg border border-white/10 bg-card p-5" aria-labelledby="hh-h">
        <h2 id="hh-h" className="text-2xl font-bold">Room happy hours</h2>
        <p className="mt-1 text-sm text-muted-foreground">During happy hours the lower minimum bill applies to each room (set per room under Rooms). The times show on the rooms pages.</p>
        <Toggle id="hh" label="Show happy hours" help="When off, the website says “Ask us for this week's times”." checked={hhOn} onChange={setHhOn} />
        {hhOn && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="hh-days">Days</Label>
              <Input id="hh-days" value={hh.days} onChange={(e) => setHh({ ...hh, days: e.target.value })} placeholder="Monday to Thursday" />
              {errors["happyHours.days"] && <p className="text-sm text-destructive">{errors["happyHours.days"]}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hh-from">From</Label>
              <Input id="hh-from" type="time" value={hh.from} onChange={(e) => setHh({ ...hh, from: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hh-to">To</Label>
              <Input id="hh-to" type="time" value={hh.to} onChange={(e) => setHh({ ...hh, to: e.target.value })} />
            </div>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-white/10 bg-card p-5" aria-labelledby="ord-h">
        <h2 id="ord-h" className="text-2xl font-bold">Ordering</h2>
        <div className="divide-y divide-white/10">
          <Toggle id="ordering" label="Online ordering" help="Turn off to pause all online orders (e.g. on a very busy night). Customers are asked to call instead." checked={s.orderingEnabled} onChange={(v) => setS({ ...s, orderingEnabled: v })} />
          <Toggle id="delivery" label="Delivery" help="Stays “coming soon” on the website. Delivery areas and fees are the next step before it can go live." checked={s.deliveryEnabled} onChange={(v) => setS({ ...s, deliveryEnabled: v })} disabled />
          <Toggle id="payment" label="Online card payment (PayHere)" help="Can be switched on once the PayHere merchant account is approved and connected." checked={s.onlinePaymentEnabled} onChange={(v) => setS({ ...s, onlinePaymentEnabled: v })} disabled />
        </div>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pickup">Pickup time estimate</Label>
            <Input id="pickup" value={s.pickupEstimate} onChange={(e) => setS({ ...s, pickupEstimate: e.target.value })} />
            <p className="text-sm text-muted-foreground">Shown at checkout and in order emails.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="expiry">Room requests lapse after (hours)</Label>
            <Input id="expiry" type="number" min={1} max={168} value={s.bookingExpiryHours} onChange={(e) => setS({ ...s, bookingExpiryHours: Number(e.target.value) })} />
            <p className="text-sm text-muted-foreground">Unanswered requests expire and the customer is emailed.</p>
          </div>
        </div>
      </section>

      <Button type="submit" size="lg" disabled={busy}>
        {busy && <Loader2 className="animate-spin" aria-hidden="true" />} Save settings
      </Button>
    </form>
  );
}
