"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Empty, ErrorNote, PageHeader, Pager } from "@/components/admin/ui";
import { selectClass } from "@/components/forms/field";
import { api } from "@/lib/client-api";
import { dateTime } from "@/lib/admin-format";
import type { Paged } from "@/lib/api-types";

type Entry = {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  createdAt: string;
  user: { name: string; email: string } | null;
};

const ACTIONS: Record<string, string> = {
  "auth.login": "Signed in",
  "auth.change_password": "Changed their password",
  "order.status": "Moved an order",
  "order.cancel": "Cancelled an order",
  "booking.approve": "Approved a room request",
  "booking.reject": "Declined a room request",
  "booking.cancel": "Cancelled a booking",
  "booking.create_manual": "Added a booking",
  "booking.expire": "Room request lapsed (automatic)",
  "room.update": "Edited a room",
  "room.block.create": "Blocked a room time",
  "room.block.delete": "Removed a room block",
  "menu.item.create": "Added a menu item",
  "menu.item.update": "Edited a menu item",
  "menu.item.availability": "Changed sold-out status",
  "menu.item.delete": "Deleted a menu item",
  "menu.item.reorder": "Reordered menu items",
  "menu.category.create": "Added a menu category",
  "menu.category.update": "Edited a menu category",
  "settings.update": "Changed settings",
  "user.create": "Added a staff member",
  "user.update": "Edited a staff member",
  "user.reset_password": "Reset a staff password",
  "user.reset_password_developer": "Super admin password reset by the developer",
  "user.create_developer": "Super admin created by the developer",
  "enquiry.update": "Updated a party enquiry",
  "contact.update": "Updated a contact message",
  "analytics.export": "Exported orders (CSV)",
};

const ENTITIES = ["", "Order", "RoomBooking", "MenuItem", "Room", "Setting", "User", "PartyEnquiry", "ContactMessage"];

/** A short "what changed" line from the before/after snapshots. */
function summary(e: Entry) {
  const a = e.after as Record<string, unknown> | null;
  const b = e.before as Record<string, unknown> | null;
  if (!a) return e.entityId ?? "";
  if (e.action === "order.status" && b) return `${b.status} → ${a.status}`;
  if (e.action === "menu.item.availability") return `${(a as { name?: string }).name}: ${a.isAvailable ? "available" : "sold out"}`;
  if ("reason" in a && a.reason) return `Reason: ${a.reason}`;
  if (e.action === "settings.update") return `Changed: ${e.entityId}`;
  if ("name" in a && typeof a.name === "string") return a.name;
  return e.entityId ?? "";
}

export function AuditAdmin() {
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ["audit", page, entity],
    queryFn: () => api<Paged<Entry>>(`/admin/audit?page=${page}${entity ? `&entity=${entity}` : ""}`),
  });

  return (
    <div>
      <PageHeader title="Audit log" description="Who changed what, and when. Entries can't be edited or deleted." />
      <div className="mb-4 max-w-xs">
        <label htmlFor="audit-filter" className="sr-only">Filter by type</label>
        <select id="audit-filter" className={selectClass} value={entity} onChange={(e) => { setEntity(e.target.value); setPage(1); }}>
          {ENTITIES.map((x) => <option key={x} value={x}>{x ? x.replace(/([a-z])([A-Z])/g, "$1 $2") : "Everything"}</option>)}
        </select>
      </div>
      {q.isPending ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : q.isError ? (
        <ErrorNote error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.rows.length === 0 ? (
        <Empty title="Nothing recorded yet" />
      ) : (
        <>
          <ul className="divide-y divide-white/10 rounded-lg border border-white/10 bg-card">
            {q.data.rows.map((e) => (
              <li key={e.id} className="px-4 py-3">
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <span className="w-40 shrink-0 text-sm text-muted-foreground tabular-nums">{dateTime(e.createdAt)}</span>
                  <span className="font-semibold">{e.user?.name ?? "System"}</span>
                  <span>{ACTIONS[e.action] ?? e.action}</span>
                  <span className="text-sm text-muted-foreground">{summary(e)}</span>
                  {(e.before != null || e.after != null) && (
                    <button type="button" className="ml-auto min-h-9 text-sm text-gold hover:underline" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)}>
                      {open === e.id ? "Hide details" : "Details"}
                    </button>
                  )}
                </div>
                {open === e.id && (
                  <div className="mt-2 grid gap-2 text-xs md:grid-cols-2">
                    <pre className="overflow-x-auto rounded bg-black/40 p-2"><span className="text-muted-foreground">Before</span>{"\n"}{JSON.stringify(e.before, null, 2)}</pre>
                    <pre className="overflow-x-auto rounded bg-black/40 p-2"><span className="text-muted-foreground">After</span>{"\n"}{JSON.stringify(e.after, null, 2)}</pre>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <Pager page={q.data.page} pages={q.data.pages} onPage={setPage} />
        </>
      )}
    </div>
  );
}
