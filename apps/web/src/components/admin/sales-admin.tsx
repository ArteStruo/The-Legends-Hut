"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Empty, ErrorNote, PageHeader, Segmented } from "@/components/admin/ui";
import { api } from "@/lib/client-api";
import { isoDay } from "@/lib/admin-format";
import { formatLKR } from "@/lib/format";

type Range = "7d" | "30d" | "90d" | "12m";
type Sales = {
  range: Range;
  bucket: "day" | "month";
  quick: { today: number; week: number; month: number };
  totals: { revenue: number; completedOrders: number; orders: number; cancelled: number; averageOrder: number };
  series: { bucket: string; revenue: number; orders: number }[];
  topItems: { name: string; qty: number; revenue: number }[];
  typeSplit: { type: "TAKEAWAY" | "DELIVERY"; orders: number; total: number }[];
};

/** Chart fill: the brand gold one step deeper, validated for the dark surface (dataviz checks). */
const BAR = "#bf902a";
const compact = new Intl.NumberFormat("en-LK", { notation: "compact", maximumFractionDigits: 1 });

export function SalesAdmin() {
  const [range, setRange] = useState<Range>("30d");
  const q = useQuery({ queryKey: ["sales", range], queryFn: () => api<Sales>(`/admin/analytics?range=${range}`) });

  return (
    <div>
      <PageHeader title="Sales" description="Revenue counts orders marked collected and paid. Cancelled orders are left out." />
      {q.isPending ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : q.isError ? (
        <ErrorNote error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Today" value={formatLKR(q.data.quick.today)} />
            <Stat label="Last 7 days" value={formatLKR(q.data.quick.week)} />
            <Stat label="Last 30 days" value={formatLKR(q.data.quick.month)} />
          </div>

          <div>
            <Segmented
              label="Period"
              value={range}
              onChange={setRange}
              options={[
                { value: "7d", label: "7 days" },
                { value: "30d", label: "30 days" },
                { value: "90d", label: "90 days" },
                { value: "12m", label: "12 months" },
              ]}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat small label="Revenue in period" value={formatLKR(q.data.totals.revenue)} />
            <Stat small label="Orders collected" value={String(q.data.totals.completedOrders)} />
            <Stat small label="Average order" value={formatLKR(q.data.totals.averageOrder)} />
            <Stat small label="Cancelled" value={String(q.data.totals.cancelled)} />
          </div>

          <RevenueChart data={q.data} />

          <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
            <TopItems items={q.data.topItems} />
            <TypeSplit split={q.data.typeSplit} />
          </div>

          <CsvExport />
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="rounded-lg border border-white/10 bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`mt-1 font-display font-bold tabular-nums ${small ? "text-3xl" : "text-4xl text-gold"}`}>{value}</p>
    </div>
  );
}

function bucketLabel(b: string, bucket: "day" | "month", long = false) {
  const d = new Date(bucket === "month" ? `${b}-01T12:00:00Z` : `${b}T12:00:00Z`);
  return bucket === "month"
    ? d.toLocaleDateString("en-GB", { month: long ? "long" : "short", year: long ? "numeric" : undefined, timeZone: "UTC" })
    : d.toLocaleDateString("en-GB", { weekday: long ? "long" : undefined, day: "numeric", month: "short", timeZone: "UTC" });
}

/** Fills in empty days or months so the time axis is continuous. */
function fill(data: Sales) {
  const map = new Map(data.series.map((s) => [s.bucket, s]));
  const out: { bucket: string; revenue: number; orders: number }[] = [];
  if (data.bucket === "month") {
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const key = d.toISOString().slice(0, 7);
      out.push(map.get(key) ?? { bucket: key, revenue: 0, orders: 0 });
    }
  } else {
    const n = { "7d": 7, "30d": 30, "90d": 90, "12m": 0 }[data.range];
    for (let i = n - 1; i >= 0; i--) {
      const key = isoDay(-i);
      out.push(map.get(key) ?? { bucket: key, revenue: 0, orders: 0 });
    }
  }
  return out;
}

function RevenueChart({ data }: { data: Sales }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const rows = fill(data);
  const max = Math.max(...rows.map((r) => r.revenue), 1);
  // A tidy axis top: round up to 1, 2 or 5 × a power of ten.
  const pow = 10 ** Math.floor(Math.log10(max));
  const top = [1, 2, 5, 10].map((m) => m * pow).find((v) => v >= max) ?? max;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * top);

  const W = 960;
  const H = 300;
  const pad = { l: 64, r: 8, t: 12, b: 32 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const slot = plotW / rows.length;
  const barW = Math.min(24, slot - 2); // ≤24px, the rest of the slot is air (and the 2px gap)
  const y = (v: number) => pad.t + plotH - (v / top) * plotH;
  const labelEvery = Math.ceil(rows.length / 10);
  const h = hover !== null ? rows[hover] : null;

  return (
    <section className="rounded-lg border border-white/10 bg-card p-5" aria-labelledby="rev-h">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="rev-h" className="text-2xl font-bold">
          Revenue by {data.bucket}
        </h2>
        <Button size="sm" variant="ghost" onClick={() => setTable((t) => !t)} aria-pressed={table}>
          {table ? "Show chart" : "Show as table"}
        </Button>
      </div>
      {data.totals.orders === 0 && data.totals.revenue === 0 ? (
        <Empty title="No sales in this period yet" />
      ) : table ? (
        <div className="max-h-96 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card text-left text-muted-foreground">
              <tr>
                <th className="py-2 font-medium">{data.bucket === "month" ? "Month" : "Day"}</th>
                <th className="py-2 text-right font-medium">Orders</th>
                <th className="py-2 text-right font-medium">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {rows.map((r) => (
                <tr key={r.bucket}>
                  <td className="py-1.5">{bucketLabel(r.bucket, data.bucket, true)}</td>
                  <td className="py-1.5 text-right tabular-nums">{r.orders}</td>
                  <td className="py-1.5 text-right tabular-nums">{formatLKR(r.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Revenue by ${data.bucket}. Use “Show as table” for the values.`} onMouseLeave={() => setHover(null)}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="rgb(255 255 255 / 0.08)" strokeWidth={1} />
                <text x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={14} fill="var(--muted-foreground)">
                  {t === 0 ? "0" : compact.format(t)}
                </text>
              </g>
            ))}
            {rows.map((r, i) => {
              const x = pad.l + i * slot + (slot - barW) / 2;
              const bh = Math.max(0, y(0) - y(r.revenue));
              const rad = Math.min(4, bh);
              return (
                <g key={r.bucket}>
                  {bh > 0 && (
                    // 4px rounded data-end, square at the baseline.
                    <path
                      d={`M${x},${y(0)} V${y(r.revenue) + rad} Q${x},${y(r.revenue)} ${x + rad},${y(r.revenue)} H${x + barW - rad} Q${x + barW},${y(r.revenue)} ${x + barW},${y(r.revenue) + rad} V${y(0)} Z`}
                      fill={BAR}
                      opacity={hover === null || hover === i ? 1 : 0.45}
                    />
                  )}
                  {i % labelEvery === 0 && (
                    <text x={pad.l + i * slot + slot / 2} y={H - 8} textAnchor="middle" fontSize={14} fill="var(--muted-foreground)">
                      {bucketLabel(r.bucket, data.bucket)}
                    </text>
                  )}
                  {/* Hit target: the whole slot, bigger than the bar. */}
                  <rect x={pad.l + i * slot} y={pad.t} width={slot} height={plotH} fill="transparent" onMouseEnter={() => setHover(i)} />
                </g>
              );
            })}
            <line x1={pad.l} x2={W - pad.r} y1={y(0)} y2={y(0)} stroke="rgb(255 255 255 / 0.25)" strokeWidth={1} />
          </svg>
          {h && hover !== null && (
            <div
              className="pointer-events-none absolute top-2 z-10 -translate-x-1/2 rounded-md border border-white/15 bg-popover px-3 py-2 text-sm shadow-lg"
              style={{ left: `${((pad.l + hover * slot + slot / 2) / W) * 100}%` }}
            >
              <p className="font-semibold">{bucketLabel(h.bucket, data.bucket, true)}</p>
              <p className="tabular-nums">{formatLKR(h.revenue)}</p>
              <p className="text-muted-foreground tabular-nums">{h.orders} {h.orders === 1 ? "order" : "orders"}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function TopItems({ items }: { items: Sales["topItems"] }) {
  const max = Math.max(...items.map((i) => i.qty), 1);
  return (
    <section className="rounded-lg border border-white/10 bg-card p-5" aria-labelledby="top-h">
      <h2 id="top-h" className="mb-4 text-2xl font-bold">Top dishes</h2>
      {items.length === 0 ? (
        <p className="text-muted-foreground">No collected orders in this period yet.</p>
      ) : (
        <ol className="space-y-3">
          {items.map((it, i) => (
            <li key={it.name}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span>
                  <span className="mr-2 text-muted-foreground tabular-nums">{i + 1}.</span>
                  {it.name}
                </span>
                <span className="tabular-nums">
                  {it.qty} sold · {formatLKR(it.revenue)}
                </span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-white/5" aria-hidden="true">
                <div className="h-2 rounded-full" style={{ width: `${(it.qty / max) * 100}%`, background: BAR }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function TypeSplit({ split }: { split: Sales["typeSplit"] }) {
  const total = split.reduce((n, s) => n + s.orders, 0);
  const label = { TAKEAWAY: "Take away", DELIVERY: "Delivery" } as const;
  return (
    <section className="rounded-lg border border-white/10 bg-card p-5" aria-labelledby="split-h">
      <h2 id="split-h" className="mb-4 text-2xl font-bold">Order types</h2>
      {total === 0 ? (
        <p className="text-muted-foreground">No orders in this period yet.</p>
      ) : (
        <dl className="space-y-3">
          {(["TAKEAWAY", "DELIVERY"] as const).map((t) => {
            const s = split.find((x) => x.type === t);
            const n = s?.orders ?? 0;
            return (
              <div key={t} className="flex items-baseline justify-between gap-3">
                <dt>{label[t]}</dt>
                <dd className="text-right tabular-nums">
                  <span className="font-display text-2xl font-bold">{Math.round((n / total) * 100)}%</span>
                  <span className="block text-sm text-muted-foreground">
                    {n} orders · {formatLKR(s?.total ?? 0)}
                  </span>
                </dd>
              </div>
            );
          })}
        </dl>
      )}
      <p className="mt-4 text-sm text-muted-foreground">Delivery shows here once it&apos;s switched on in Settings.</p>
    </section>
  );
}

function CsvExport() {
  const [from, setFrom] = useState(isoDay(-29));
  const [to, setTo] = useState(isoDay(0));
  return (
    <section className="rounded-lg border border-white/10 bg-card p-5" aria-labelledby="csv-h">
      <h2 id="csv-h" className="text-2xl font-bold">Export orders</h2>
      <p className="mt-1 text-sm text-muted-foreground">A CSV file of every order in the period, for Excel or your accountant.</p>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label htmlFor="csv-from">From</Label>
          <Input id="csv-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-auto" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="csv-to">To</Label>
          <Input id="csv-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-auto" />
        </div>
        <Button asChild>
          <a href={`/backend/admin/analytics/orders.csv?from=${from}&to=${to}`} download>
            <Download aria-hidden="true" /> Download CSV
          </a>
        </Button>
      </div>
    </section>
  );
}
