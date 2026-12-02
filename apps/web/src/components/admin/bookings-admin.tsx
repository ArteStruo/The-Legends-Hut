"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, Loader2, Lock, Mail, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ActionDialog, Empty, ErrorNote, PageHeader, Pager, Segmented, StatusPill, type Tone } from "@/components/admin/ui";
import { api, ApiError } from "@/lib/client-api";
import { ago, dateTime, dayLabel, isoDay, timeOnly } from "@/lib/admin-format";
import { formatLKR } from "@/lib/format";
import type { ApiRoom, BookingStatus, Paged } from "@/lib/api-types";
import { selectClass } from "@/components/forms/field";

type Booking = {
  id: string;
  reference: string;
  roomType: ApiRoom["type"];
  room: { name: string; slug: string };
  startAt: string;
  endAt: string;
  durationHours: number;
  guests: number;
  customerName: string;
  phone: string;
  email: string | null;
  notes: string | null;
  status: BookingStatus;
  decisionReason: string | null;
  decisionNote: string | null;
  expiresAt: string | null;
  source: string;
  createdAt: string;
};

type Block = { id: string; room: { name: string; slug: string }; startAt: string; endAt: string; reason: string | null };

const TONE: Record<BookingStatus, Tone> = {
  PENDING: "gold",
  CONFIRMED: "green",
  REJECTED: "red",
  CANCELLED: "red",
  COMPLETED: "grey",
  EXPIRED: "grey",
};

type View = "pending" | "upcoming" | "schedule" | "past" | "blocks";

export function BookingsAdmin() {
  const [view, setView] = useState<View>("pending");
  const [newOpen, setNewOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const counts = useQuery({
    queryKey: ["inbox-counts"],
    queryFn: () => api<{ bookings: number }>("/admin/inbox/counts"),
  });

  return (
    <div>
      <PageHeader
        title="Room bookings"
        description="Approve or decline requests. Customers get an email either way, with your reason or note."
        actions={
          <>
            <Button variant="outline" onClick={() => setBlockOpen(true)}>
              <Lock aria-hidden="true" /> Block a time
            </Button>
            <Button onClick={() => setNewOpen(true)}>
              <CalendarPlus aria-hidden="true" /> New booking
            </Button>
          </>
        }
      />
      <div className="mb-6">
        <Segmented
          label="Bookings view"
          value={view}
          onChange={setView}
          options={[
            { value: "pending", label: "Requests", count: counts.data?.bookings },
            { value: "upcoming", label: "Upcoming" },
            { value: "schedule", label: "Next 7 days" },
            { value: "past", label: "Past" },
            { value: "blocks", label: "Blocked times" },
          ]}
        />
      </div>
      {view === "schedule" ? <Schedule /> : view === "blocks" ? <Blocks /> : <BookingList view={view} />}
      <NewBookingDialog open={newOpen} onOpenChange={setNewOpen} />
      <BlockDialog open={blockOpen} onOpenChange={setBlockOpen} />
    </div>
  );
}

function BookingList({ view }: { view: "pending" | "upcoming" | "past" }) {
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ["bookings", view, page],
    queryFn: () => api<Paged<Booking>>(`/admin/bookings?view=${view}&page=${page}`),
    refetchInterval: view === "pending" ? 20_000 : false,
  });
  if (q.isPending) return <p className="text-muted-foreground">Loading…</p>;
  if (q.isError) return <ErrorNote error={q.error} onRetry={() => q.refetch()} />;
  if (q.data.rows.length === 0) {
    return (
      <Empty title={view === "pending" ? "No requests waiting" : "Nothing here yet"}>
        {view === "pending" && "New room requests from the website will appear here."}
      </Empty>
    );
  }
  return (
    <>
      <div className="grid gap-4 xl:grid-cols-2">
        {q.data.rows.map((b) => (
          <BookingCard key={b.id} booking={b} />
        ))}
      </div>
      <Pager page={q.data.page} pages={q.data.pages} onPage={setPage} />
    </>
  );
}

function BookingCard({ booking: b }: { booking: Booking }) {
  const qc = useQueryClient();
  const [dialog, setDialog] = useState<"approve" | "reject" | "cancel" | null>(null);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["bookings"] });
    void qc.invalidateQueries({ queryKey: ["schedule"] });
    void qc.invalidateQueries({ queryKey: ["inbox-counts"] });
  };
  const act = async (path: string, body: Record<string, unknown>, success: string) => {
    try {
      await api(`/admin/bookings/${b.id}/${path}`, { body });
      toast.success(success);
      refresh();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Something went wrong.");
      throw e;
    }
  };
  const first = b.customerName.split(" ")[0];
  const emailNote = b.email ? `${first} will get an email.` : "This booking has no email address, so no email will be sent.";

  return (
    <article className={`rounded-lg border bg-card p-5 ${b.status === "PENDING" ? "border-gold/50" : "border-white/10"}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-display text-2xl font-bold">{b.room.name}</p>
          <p className="text-lg">{dateTime(b.startAt)} to {timeOnly(b.endAt)}</p>
        </div>
        <StatusPill tone={TONE[b.status]}>{b.status}</StatusPill>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
        <div><dt className="text-muted-foreground">Reference</dt><dd className="font-semibold">{b.reference}</dd></div>
        <div><dt className="text-muted-foreground">Duration</dt><dd>{b.durationHours} h</dd></div>
        <div><dt className="text-muted-foreground">Guests</dt><dd>{b.guests}</dd></div>
        <div className="col-span-2 sm:col-span-3"><dt className="text-muted-foreground">Customer</dt><dd className="font-semibold">{b.customerName}</dd></div>
      </dl>
      <div className="mt-1 flex flex-wrap gap-x-4 text-sm">
        <a href={`tel:${b.phone}`} className="inline-flex min-h-9 items-center gap-1.5 hover:text-gold"><Phone className="size-3.5" aria-hidden="true" />{b.phone}</a>
        {b.email && <a href={`mailto:${b.email}`} className="inline-flex min-h-9 items-center gap-1.5 break-all hover:text-gold"><Mail className="size-3.5" aria-hidden="true" />{b.email}</a>}
      </div>
      {b.notes && <p className="mt-2 rounded bg-white/5 px-3 py-2 text-sm">“{b.notes}”</p>}
      {b.decisionReason && <p className="mt-2 text-sm"><span className="text-muted-foreground">Reason:</span> {b.decisionReason}</p>}
      {b.decisionNote && <p className="text-sm"><span className="text-muted-foreground">Note sent:</span> {b.decisionNote}</p>}
      <p className="mt-2 text-xs text-muted-foreground">
        {b.source === "WEBSITE" ? "Website request" : b.source === "PHONE" ? "Phone booking" : "Walk-in"} · received {ago(b.createdAt)}
        {b.status === "PENDING" && b.expiresAt && ` · lapses ${dateTime(b.expiresAt)}`}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {b.status === "PENDING" && (
          <>
            <Button size="sm" onClick={() => setDialog("approve")}>Approve</Button>
            <Button size="sm" variant="outline" onClick={() => setDialog("reject")}>Decline</Button>
          </>
        )}
        {b.status === "CONFIRMED" && new Date(b.endAt) > new Date() && (
          <Button size="sm" variant="ghost" onClick={() => setDialog("cancel")}>Cancel booking</Button>
        )}
      </div>

      <ActionDialog
        open={dialog === "approve"}
        onOpenChange={(o) => setDialog(o ? "approve" : null)}
        title="Approve this request?"
        description={`${b.room.name}, ${dateTime(b.startAt)}. ${emailNote}`}
        confirmLabel="Approve and email"
        fields={[{ name: "note", label: "Note to include in the email", placeholder: "e.g. Your cake can go in our fridge when you arrive." }]}
        onConfirm={(v) => act("approve", { note: v.note }, `Approved. ${b.email ? `${first} has been emailed.` : ""}`)}
      />
      <ActionDialog
        open={dialog === "reject"}
        onOpenChange={(o) => setDialog(o ? "reject" : null)}
        title="Decline this request?"
        description={emailNote}
        confirmLabel="Decline and email"
        destructive
        fields={[
          { name: "reason", label: "Reason", required: true, placeholder: "e.g. The room is booked for a private event that evening." },
          { name: "note", label: "Extra information", placeholder: "e.g. We have Sunday from 6 PM free if that works." },
        ]}
        onConfirm={(v) => act("reject", { reason: v.reason, note: v.note }, "Request declined.")}
      />
      <ActionDialog
        open={dialog === "cancel"}
        onOpenChange={(o) => setDialog(o ? "cancel" : null)}
        title="Cancel this booking?"
        description={`This frees the slot. ${emailNote}`}
        confirmLabel="Cancel booking"
        destructive
        fields={[{ name: "reason", label: "Reason", required: true, placeholder: "e.g. Cancelled at the customer's request by phone." }]}
        onConfirm={(v) => act("cancel", { reason: v.reason, notify: true }, "Booking cancelled.")}
      />
    </article>
  );
}

function Schedule() {
  const [from, setFrom] = useState(isoDay(0));
  const q = useQuery({
    queryKey: ["schedule", from],
    queryFn: () => api<{ bookings: Booking[]; blocks: Block[] }>(`/admin/bookings/schedule?from=${from}&days=7`),
  });
  const days = Array.from({ length: 7 }, (_, i) => isoDay(i, new Date(`${from}T12:00:00+05:30`)));
  const dayOf = (iso: string) => isoDay(0, new Date(new Date(iso).getTime() - 4 * 3_600_000)); // after-midnight hours count as the night before

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label htmlFor="sched-from">Starting</Label>
          <Input id="sched-from" type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} className="w-auto" />
        </div>
        <Button variant="ghost" onClick={() => setFrom(isoDay(0))}>Today</Button>
      </div>
      {q.isPending ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : q.isError ? (
        <ErrorNote error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className="space-y-4">
          {days.map((d) => {
            const bookings = q.data.bookings.filter((b) => dayOf(b.startAt) === d);
            const blocks = q.data.blocks.filter((b) => dayOf(b.startAt) === d);
            return (
              <section key={d} className="rounded-lg border border-white/10 bg-card">
                <h2 className="border-b border-white/10 px-4 py-3 text-xl font-bold">{dayLabel(`${d}T12:00:00+05:30`)}</h2>
                {bookings.length + blocks.length === 0 ? (
                  <p className="px-4 py-4 text-sm text-muted-foreground">All rooms free.</p>
                ) : (
                  <ul className="divide-y divide-white/10">
                    {bookings.map((b) => (
                      <li key={b.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                        <span className="w-36 font-semibold tabular-nums">{timeOnly(b.startAt)} to {timeOnly(b.endAt)}</span>
                        <span className="w-28">{b.room.name}</span>
                        <span className="flex-1">{b.customerName} · {b.guests} guests · {b.phone}</span>
                        <StatusPill tone={TONE[b.status]}>{b.status}</StatusPill>
                      </li>
                    ))}
                    {blocks.map((b) => (
                      <li key={b.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm text-muted-foreground">
                        <span className="w-36 font-semibold tabular-nums">{timeOnly(b.startAt)} to {timeOnly(b.endAt)}</span>
                        <span className="w-28">{b.room.name}</span>
                        <span className="flex-1">Blocked{b.reason ? `: ${b.reason}` : ""}</span>
                        <StatusPill tone="grey">Blocked</StatusPill>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Blocks() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["blocks"], queryFn: () => api<Block[]>("/admin/room-blocks") });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/admin/room-blocks/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Block removed. The time is bookable again.");
      void qc.invalidateQueries({ queryKey: ["blocks"] });
      void qc.invalidateQueries({ queryKey: ["schedule"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });
  if (q.isPending) return <p className="text-muted-foreground">Loading…</p>;
  if (q.isError) return <ErrorNote error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data.length) return <Empty title="No blocked times">Block a room for maintenance or private events with “Block a time”.</Empty>;
  return (
    <ul className="divide-y divide-white/10 rounded-lg border border-white/10 bg-card">
      {q.data.map((b) => (
        <li key={b.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
          <span className="font-semibold">{b.room.name}</span>
          <span className="flex-1 text-sm">{dateTime(b.startAt)} to {timeOnly(b.endAt)}{b.reason ? ` · ${b.reason}` : ""}</span>
          <Button size="sm" variant="ghost" onClick={() => remove.mutate(b.id)} disabled={remove.isPending} aria-label={`Remove block for ${b.room.name} on ${dateTime(b.startAt)}`}>
            <Trash2 aria-hidden="true" /> Remove
          </Button>
        </li>
      ))}
    </ul>
  );
}

function useRooms() {
  return useQuery({ queryKey: ["rooms"], queryFn: () => api<ApiRoom[]>("/admin/rooms") });
}

function FieldRow({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p id={`${id}-err`} className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function NewBookingDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const rooms = useRooms();
  const empty = { room: "karaoke", date: isoDay(0), time: "19:00", duration: "3", guests: "6", name: "", phone: "", email: "", notes: "", source: "PHONE" };
  const [v, setV] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await api("/admin/bookings", { body: { ...v, duration: Number(v.duration), guests: Number(v.guests) } });
      toast.success("Booking added and confirmed.");
      void qc.invalidateQueries({ queryKey: ["bookings"] });
      void qc.invalidateQueries({ queryKey: ["schedule"] });
      setV(empty);
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors);
        toast.error(err.message);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto bg-card sm:max-w-xl">
        <form onSubmit={submit} className="space-y-4" noValidate>
          <DialogHeader>
            <DialogTitle className="font-display text-2xl uppercase">New booking</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">For phone and walk-in customers. It&apos;s confirmed straight away; if you add an email, they get the confirmation.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldRow id="nb-room" label="Room" error={errors.room}>
              <select id="nb-room" className={selectClass} value={v.room} onChange={set("room")}>
                {rooms.data?.map((r) => (
                  <option key={r.slug} value={r.slug}>{r.name} ({formatLKR(r.minimumBill)} min. bill)</option>
                ))}
              </select>
            </FieldRow>
            <FieldRow id="nb-source" label="Booked by" error={errors.source}>
              <select id="nb-source" className={selectClass} value={v.source} onChange={set("source")}>
                <option value="PHONE">Phone</option>
                <option value="WALK_IN">Walk-in</option>
              </select>
            </FieldRow>
            <FieldRow id="nb-date" label="Date" error={errors.date}><Input id="nb-date" type="date" value={v.date} onChange={set("date")} /></FieldRow>
            <FieldRow id="nb-time" label="Start time" error={errors.time}><Input id="nb-time" type="time" step={1800} value={v.time} onChange={set("time")} /></FieldRow>
            <FieldRow id="nb-duration" label="Hours" error={errors.duration}><Input id="nb-duration" type="number" min={1} max={12} value={v.duration} onChange={set("duration")} /></FieldRow>
            <FieldRow id="nb-guests" label="Guests" error={errors.guests}><Input id="nb-guests" type="number" min={1} max={50} value={v.guests} onChange={set("guests")} /></FieldRow>
            <FieldRow id="nb-name" label="Customer name" error={errors.name}><Input id="nb-name" value={v.name} onChange={set("name")} /></FieldRow>
            <FieldRow id="nb-phone" label="Mobile number" error={errors.phone}><Input id="nb-phone" type="tel" value={v.phone} onChange={set("phone")} /></FieldRow>
            <div className="sm:col-span-2"><FieldRow id="nb-email" label="Email (optional)" error={errors.email}><Input id="nb-email" type="email" value={v.email} onChange={set("email")} /></FieldRow></div>
            <div className="sm:col-span-2"><FieldRow id="nb-notes" label="Notes (optional)" error={errors.notes}><Textarea id="nb-notes" rows={2} value={v.notes} onChange={set("notes")} /></FieldRow></div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Back</Button>
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden="true" />} Add booking</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function BlockDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const rooms = useRooms();
  const empty = { room: "karaoke", date: isoDay(0), from: "18:00", to: "22:00", reason: "" };
  const [v, setV] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/admin/room-blocks", { body: v });
      toast.success("Time blocked. Customers can't request it now.");
      void qc.invalidateQueries({ queryKey: ["blocks"] });
      void qc.invalidateQueries({ queryKey: ["schedule"] });
      setV(empty);
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors);
        toast.error(err.message);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card sm:max-w-md">
        <form onSubmit={submit} className="space-y-4" noValidate>
          <DialogHeader>
            <DialogTitle className="font-display text-2xl uppercase">Block a time</DialogTitle>
          </DialogHeader>
          <FieldRow id="bl-room" label="Room" error={errors.room}>
            <select id="bl-room" className={selectClass} value={v.room} onChange={set("room")}>
              {rooms.data?.map((r) => <option key={r.slug} value={r.slug}>{r.name}</option>)}
            </select>
          </FieldRow>
          <FieldRow id="bl-date" label="Date" error={errors.date}><Input id="bl-date" type="date" value={v.date} onChange={set("date")} /></FieldRow>
          <div className="grid grid-cols-2 gap-4">
            <FieldRow id="bl-from" label="From" error={errors.from}><Input id="bl-from" type="time" value={v.from} onChange={set("from")} /></FieldRow>
            <FieldRow id="bl-to" label="To" error={errors.to}><Input id="bl-to" type="time" value={v.to} onChange={set("to")} /></FieldRow>
          </div>
          <FieldRow id="bl-reason" label="Reason (optional)" error={errors.reason}><Input id="bl-reason" value={v.reason} onChange={set("reason")} placeholder="e.g. Maintenance, private event" /></FieldRow>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Back</Button>
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden="true" />} Block time</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
