"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Mail, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Empty, ErrorNote, PageHeader, Pager, Segmented, StatusPill, type Tone } from "@/components/admin/ui";
import { api } from "@/lib/client-api";
import { ago } from "@/lib/admin-format";
import { whatsappTo } from "@/lib/site";
import type { InboxStatus, Paged } from "@/lib/api-types";

type Base = { id: string; reference: string; name: string; email: string; phone: string | null; status: InboxStatus; staffNote: string | null; createdAt: string };
type Enquiry = Base & { occasion: string; date: string; guests: number; message: string | null };
type Message = Base & { message: string };

const TONE: Record<InboxStatus, Tone> = { NEW: "gold", IN_PROGRESS: "blue", HANDLED: "grey" };
const LABEL: Record<InboxStatus, string> = { NEW: "New", IN_PROGRESS: "Following up", HANDLED: "Handled" };

export function InboxAdmin() {
  const tab = useSearchParams().get("tab") === "messages" ? "messages" : "Inquiries";
  const [kind, setKind] = useState<"Inquiries" | "messages">(tab);
  // An alert's "View" link can switch the tab while this page is already open.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- following the URL
  useEffect(() => setKind(tab), [tab]);
  const counts = useQuery({
    queryKey: ["inbox-counts"],
    queryFn: () => api<{ Inquiries: number; messages: number }>("/admin/inbox/counts"),
  });
  return (
    <div>
      <PageHeader title="Inquiries" description="Party and event Inquiries, and messages from the contact form. Follow up by phone, WhatsApp or email, then mark them handled." />
      <div className="mb-6">
        <Segmented
          label="Inbox"
          value={kind}
          onChange={setKind}
          options={[
            { value: "Inquiries", label: "Party and events", count: counts.data?.Inquiries },
            { value: "messages", label: "Contact messages", count: counts.data?.messages },
          ]}
        />
      </div>
      <InboxList key={kind} kind={kind} />
    </div>
  );
}

function InboxList({ kind }: { kind: "Inquiries" | "messages" }) {
  const [status, setStatus] = useState<InboxStatus | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const path = kind === "Inquiries" ? "/admin/party-Inquiries" : "/admin/contact-messages";
  const q = useQuery({
    queryKey: ["inbox", kind, status, page],
    queryFn: () => api<Paged<Enquiry | Message>>(`${path}?status=${status}&page=${page}`),
    refetchInterval: 30_000,
  });

  return (
    <div>
      <div className="mb-4">
        <Segmented
          label="Filter by status"
          value={status}
          onChange={(s) => {
            setStatus(s);
            setPage(1);
          }}
          options={[
            { value: "ALL", label: "All" },
            { value: "NEW", label: "New" },
            { value: "IN_PROGRESS", label: "Following up" },
            { value: "HANDLED", label: "Handled" },
          ]}
        />
      </div>
      {q.isPending ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : q.isError ? (
        <ErrorNote error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.rows.length === 0 ? (
        <Empty title="Nothing here" />
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-2">
            {q.data.rows.map((row) => (
              <InboxCard key={row.id} row={row} kind={kind} path={path} />
            ))}
          </div>
          <Pager page={q.data.page} pages={q.data.pages} onPage={setPage} />
        </>
      )}
    </div>
  );
}

function InboxCard({ row, kind, path }: { row: Enquiry | Message; kind: "Inquiries" | "messages"; path: string }) {
  const qc = useQueryClient();
  const [note, setNote] = useState(row.staffNote ?? "");
  const update = useMutation({
    mutationFn: (body: { status?: InboxStatus; staffNote?: string }) => api(`${path}/${row.id}`, { method: "PATCH", body }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["inbox"] });
      void qc.invalidateQueries({ queryKey: ["inbox-counts"] });
      toast.success("Saved");
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const enquiry = kind === "Inquiries" ? (row as Enquiry) : null;
  const first = row.name.split(" ")[0];

  return (
    <article className={`rounded-lg border bg-card p-5 ${row.status === "NEW" ? "border-gold/50" : "border-white/10"}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-display text-2xl font-bold">{enquiry ? enquiry.occasion : row.name}</p>
          <p className="text-sm text-muted-foreground">{row.reference} · {ago(row.createdAt)}</p>
        </div>
        <StatusPill tone={TONE[row.status]}>{LABEL[row.status]}</StatusPill>
      </div>
      {enquiry && (
        <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
          <div><dt className="text-muted-foreground">Name</dt><dd className="font-semibold">{row.name}</dd></div>
          <div><dt className="text-muted-foreground">Date</dt><dd>{enquiry.date}</dd></div>
          <div><dt className="text-muted-foreground">Guests</dt><dd>{enquiry.guests}</dd></div>
        </dl>
      )}
      {(enquiry?.message || (!enquiry && (row as Message).message)) && (
        <p className="mt-3 rounded bg-white/5 px-3 py-2 text-sm whitespace-pre-line">{enquiry ? enquiry.message : (row as Message).message}</p>
      )}
      <div className="mt-2 flex flex-wrap gap-x-4 text-sm">
        {row.phone && (
          <>
            <a href={`tel:${row.phone}`} className="inline-flex min-h-9 items-center gap-1.5 hover:text-gold"><Phone className="size-3.5" aria-hidden="true" />{row.phone}</a>
            <a
              href={whatsappTo(row.phone, `Hi ${first}, this is The Legends Hut about your ${enquiry ? "party enquiry" : "message"} (${row.reference}).`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 items-center hover:text-gold"
            >
              WhatsApp {first}
            </a>
          </>
        )}
        <a href={`mailto:${row.email}?subject=${encodeURIComponent(`The Legends Hut: ${row.reference}`)}`} className="inline-flex min-h-9 items-center gap-1.5 break-all hover:text-gold">
          <Mail className="size-3.5" aria-hidden="true" />{row.email}
        </a>
      </div>
      <div className="mt-4 space-y-2">
        <Label htmlFor={`note-${row.id}`}>Staff note</Label>
        <Textarea id={`note-${row.id}`} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Called on Tuesday, sending package options." />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {note !== (row.staffNote ?? "") && (
          <Button size="sm" variant="outline" onClick={() => update.mutate({ staffNote: note })} disabled={update.isPending}>Save note</Button>
        )}
        {row.status !== "IN_PROGRESS" && row.status !== "HANDLED" && (
          <Button size="sm" variant="outline" onClick={() => update.mutate({ status: "IN_PROGRESS", staffNote: note })} disabled={update.isPending}>Following up</Button>
        )}
        {row.status !== "HANDLED" ? (
          <Button size="sm" onClick={() => update.mutate({ status: "HANDLED", staffNote: note })} disabled={update.isPending}>Mark handled</Button>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => update.mutate({ status: "NEW" })} disabled={update.isPending}>Reopen</Button>
        )}
      </div>
    </article>
  );
}
