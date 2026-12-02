"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BellOff, Phone, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActionDialog, Empty, ErrorNote, PageHeader, Pager, Segmented, StatusPill, type Tone } from "@/components/admin/ui";
import { isSuper, useStaff } from "@/components/admin/admin-shell";
import { api, ApiError } from "@/lib/client-api";
import { ago, dateTime } from "@/lib/admin-format";
import { formatLKR } from "@/lib/format";
import type { OrderStatus, Paged } from "@/lib/api-types";
import { cn } from "@/lib/utils";

type AdminOrder = {
  id: string;
  orderNumber: string;
  trackingToken: string;
  type: "TAKEAWAY" | "DELIVERY";
  status: OrderStatus;
  customerName: string;
  phone: string;
  email: string;
  pickupTime: string;
  notes: string | null;
  total: number;
  paymentMethod: string;
  paymentStatus: "UNPAID" | "PAID" | "REFUNDED";
  cancelReason: string | null;
  createdAt: string;
  items: { id: string; nameSnapshot: string; variantLabel: string | null; unitPrice: number; qty: number }[];
};

const COLUMNS: { status: OrderStatus; title: string; next?: { status: OrderStatus; label: string } }[] = [
  { status: "PLACED", title: "New", next: { status: "CONFIRMED", label: "Accept order" } },
  { status: "CONFIRMED", title: "Confirmed", next: { status: "PREPARING", label: "Start preparing" } },
  { status: "PREPARING", title: "Preparing", next: { status: "READY", label: "Mark ready" } },
  { status: "READY", title: "Ready for pickup", next: { status: "COMPLETED", label: "Collected and paid" } },
];

export const ORDER_TONE: Record<OrderStatus, Tone> = {
  PLACED: "gold",
  CONFIRMED: "blue",
  PREPARING: "blue",
  READY: "green",
  OUT_FOR_DELIVERY: "blue",
  COMPLETED: "grey",
  CANCELLED: "red",
};

const SOUND_KEY = "lh-admin-sound";

/** A short two-tone chime made with Web Audio (no sound file needed). */
function chime() {
  try {
    const ctx = new AudioContext();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = "sine";
      const t = ctx.currentTime + i * 0.22;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
    setTimeout(() => void ctx.close(), 1200);
  } catch {
    /* audio blocked */
  }
}

export function OrdersBoard() {
  const [view, setView] = useState<"active" | "today" | "history">("active");
  const [sound, setSound] = useState(false);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reading a stored preference once on mount
      setSound(localStorage.getItem(SOUND_KEY) === "on");
    } catch {
      /* storage blocked */
    }
  }, []);

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    try {
      localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    } catch {
      /* storage blocked */
    }
    if (next) chime(); // also unlocks audio, which browsers allow only after a click
  };

  return (
    <div>
      <PageHeader
        title="Orders"
        description="New online orders appear here within seconds. Move each order along as the kitchen works on it."
        actions={
          <Button variant={sound ? "default" : "outline"} onClick={toggleSound} aria-pressed={sound}>
            {sound ? <Bell aria-hidden="true" /> : <BellOff aria-hidden="true" />}
            {sound ? "Sound alerts on" : "Turn on sound alerts"}
          </Button>
        }
      />
      <div className="mb-6">
        <Segmented
          label="Which orders"
          value={view}
          onChange={setView}
          options={[
            { value: "active", label: "Live board" },
            { value: "today", label: "Today" },
            { value: "history", label: "All orders" },
          ]}
        />
      </div>
      {view === "active" ? <LiveBoard sound={sound} /> : <OrderList view={view} />}
    </div>
  );
}

function LiveBoard({ sound }: { sound: boolean }) {
  const q = useQuery({
    queryKey: ["orders", "active"],
    queryFn: () => api<Paged<AdminOrder>>("/admin/orders?view=active"),
    refetchInterval: 5_000,
    refetchIntervalInBackground: true,
  });

  // Alert for orders we haven't seen yet (skip the very first load).
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!q.data) return;
    const placed = q.data.rows.filter((o) => o.status === "PLACED");
    if (seen.current) {
      const fresh = placed.filter((o) => !seen.current!.has(o.id));
      if (fresh.length) {
        if (sound) chime();
        toast.success(`${fresh.length} new ${fresh.length === 1 ? "order" : "orders"}`, {
          description: fresh.map((o) => `${o.orderNumber} · ${o.customerName}`).join(", "),
        });
      }
    }
    seen.current = new Set(q.data.rows.map((o) => o.id));
    document.title = placed.length ? `(${placed.length}) New orders | Legends Hut admin` : "Orders | Legends Hut admin";
  }, [q.data, sound]);

  if (q.isPending) return <p className="text-muted-foreground">Loading orders…</p>;
  if (q.isError) return <ErrorNote error={q.error} onRetry={() => q.refetch()} />;

  return (
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
      {COLUMNS.map((col) => {
        const orders = q.data.rows.filter((o) => o.status === col.status);
        return (
          <section key={col.status} aria-labelledby={`col-${col.status}`} className="rounded-lg border border-white/10 bg-surface">
            <h2 id={`col-${col.status}`} className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-xl font-bold">
              {col.title}
              <span className={cn("rounded-full px-2.5 text-sm tabular-nums", orders.length && col.status === "PLACED" ? "bg-gold text-primary-foreground" : "bg-white/10")}>
                {orders.length}
              </span>
            </h2>
            <div className="space-y-3 p-3">
              {orders.length === 0 ? (
                <p className="px-1 py-6 text-center text-sm text-muted-foreground">Nothing here</p>
              ) : (
                orders.map((o) => <OrderCard key={o.id} order={o} next={col.next} />)
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function OrderCard({ order, next }: { order: AdminOrder; next?: { status: OrderStatus; label: string } }) {
  const qc = useQueryClient();
  const user = useStaff();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [refund, setRefund] = useState(false);

  const advance = useMutation({
    mutationFn: (status: OrderStatus) => api(`/admin/orders/${order.id}/status`, { method: "PATCH", body: { status } }),
    onSuccess: (_, status) => {
      void qc.invalidateQueries({ queryKey: ["orders"] });
      if (status === "READY") toast.success(`${order.orderNumber} is ready. We've emailed ${order.customerName.split(" ")[0]}.`);
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const canCancel = order.status === "PLACED" || order.status === "CONFIRMED" || isSuper(user);
  const isNew = order.status === "PLACED";

  return (
    <article className={cn("rounded-lg border bg-card p-4", isNew ? "border-gold/60" : "border-white/10")}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-display text-xl font-bold">{order.orderNumber}</p>
          <p className="text-xs text-muted-foreground">{ago(order.createdAt)}</p>
        </div>
        <p className="font-display text-xl font-bold text-gold tabular-nums">{formatLKR(order.total)}</p>
      </div>
      <p className="mt-2 font-semibold">{order.customerName}</p>
      <a href={`tel:${order.phone}`} className="inline-flex min-h-9 items-center gap-1.5 text-sm text-foreground/80 hover:text-gold">
        <Phone className="size-3.5" aria-hidden="true" /> {order.phone}
      </a>
      <p className="text-sm">
        <span className="text-muted-foreground">Pickup:</span> {order.pickupTime}
      </p>
      <ul className="mt-3 space-y-1 border-t border-white/10 pt-3 text-sm">
        {order.items.map((i) => (
          <li key={i.id}>
            <span className="font-bold text-gold">{i.qty}×</span> {i.nameSnapshot}
            {i.variantLabel && <span className="text-muted-foreground"> ({i.variantLabel})</span>}
          </li>
        ))}
      </ul>
      {order.notes && <p className="mt-2 rounded bg-gold/10 px-2 py-1 text-sm">Note: {order.notes}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {next && (
          <Button size="sm" onClick={() => advance.mutate(next.status)} disabled={advance.isPending}>
            {next.label}
          </Button>
        )}
        {canCancel && (
          <Button size="sm" variant="ghost" onClick={() => setCancelOpen(true)}>
            Cancel
          </Button>
        )}
      </div>
      <ActionDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={`Cancel ${order.orderNumber}?`}
        description={`${order.customerName} will get an email with your reason.`}
        confirmLabel="Cancel order"
        destructive
        fields={[{ name: "reason", label: "Reason for the customer", required: true, placeholder: "e.g. We've run out of cuttlefish tonight." }]}
        extra={
          isSuper(user) && order.paymentStatus === "PAID" ? (
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" checked={refund} onChange={(e) => setRefund(e.target.checked)} className="size-4 accent-[var(--gold)]" />
              Mark as refunded
            </label>
          ) : null
        }
        onConfirm={async (v) => {
          try {
            await api(`/admin/orders/${order.id}/cancel`, { body: { reason: v.reason, refund } });
            toast.success(`${order.orderNumber} cancelled. The customer has been emailed.`);
            void qc.invalidateQueries({ queryKey: ["orders"] });
          } catch (e) {
            toast.error(e instanceof ApiError ? e.message : "Couldn't cancel the order.");
            throw e;
          }
        }}
      />
    </article>
  );
}

function OrderList({ view }: { view: "today" | "history" }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const query = useQuery({
    queryKey: ["orders", view, page, q],
    queryFn: () => api<Paged<AdminOrder>>(`/admin/orders?view=${view}&page=${page}${q ? `&q=${encodeURIComponent(q)}` : ""}`),
    refetchInterval: view === "today" ? 15_000 : false,
  });

  return (
    <div>
      <form
        className="mb-4 flex max-w-md gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setQ(search.trim());
        }}
      >
        <label htmlFor="order-search" className="sr-only">Search orders</label>
        <Input id="order-search" placeholder="Order number, name or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Button type="submit" variant="outline" aria-label="Search">
          <Search aria-hidden="true" />
        </Button>
      </form>
      {query.isPending ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : query.isError ? (
        <ErrorNote error={query.error} onRetry={() => query.refetch()} />
      ) : query.data.rows.length === 0 ? (
        <Empty title="No orders found" />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-white/10">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-surface text-left text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Placed</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Items</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {query.data.rows.map((o) => (
                  <tr key={o.id} className="align-top">
                    <td className="px-4 py-3 font-semibold">{o.orderNumber}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{dateTime(o.createdAt)}</td>
                    <td className="px-4 py-3">
                      {o.customerName}
                      <span className="block text-muted-foreground">{o.phone}</span>
                    </td>
                    <td className="px-4 py-3">{o.items.map((i) => `${i.qty}× ${i.nameSnapshot}`).join(", ")}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatLKR(o.total)}</td>
                    <td className="px-4 py-3">
                      <StatusPill tone={ORDER_TONE[o.status]}>{o.status.replace(/_/g, " ")}</StatusPill>
                      {o.cancelReason && <span className="mt-1 block text-xs text-muted-foreground">{o.cancelReason}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={query.data.page} pages={query.data.pages} onPage={setPage} />
        </>
      )}
    </div>
  );
}
