"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Empty, ErrorNote, PageHeader, Pager, Segmented, StatusPill, type Tone } from "@/components/admin/ui";
import { api } from "@/lib/client-api";
import { dateTime } from "@/lib/admin-format";
import type { Paged } from "@/lib/api-types";

type Templates = { resendConfigured: boolean; from: string | null; templates: { id: string; label: string }[] };
type Outbox = { id: string; template: string; to: string; subject: string; status: "PENDING" | "SENT" | "FAILED" | "LOGGED"; attempts: number; lastError: string | null; createdAt: string; sentAt: string | null };

const TONE: Record<Outbox["status"], Tone> = { PENDING: "gold", SENT: "green", FAILED: "red", LOGGED: "grey" };
const LABEL: Record<Outbox["status"], string> = { PENDING: "Sending", SENT: "Sent", FAILED: "Failed", LOGGED: "Not sent (no key)" };

export function EmailsAdmin() {
  const [view, setView] = useState<"templates" | "outbox">("templates");
  const t = useQuery({ queryKey: ["email-templates"], queryFn: () => api<Templates>("/admin/emails/templates") });

  return (
    <div>
      <PageHeader title="Emails" description="Every customer email the site sends, each with its own template in the restaurant's colours." />
      {t.data && (
        <div className={`mb-6 flex gap-3 rounded-lg border p-4 ${t.data.resendConfigured ? "border-emerald-400/40 bg-emerald-400/10" : "border-gold/50 bg-gold/10"}`}>
          {t.data.resendConfigured ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-300" aria-hidden="true" /> : <AlertTriangle className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden="true" />}
          <div className="text-sm">
            {t.data.resendConfigured ? (
              <p>Resend is connected. Emails are sent from <strong>{t.data.from}</strong>.</p>
            ) : (
              <p>
                <strong>Emails aren&apos;t being sent yet.</strong> Add the Resend API key to <code className="rounded bg-black/40 px-1">RESEND_API_KEY</code> in{" "}
                <code className="rounded bg-black/40 px-1">apps/api/.env</code> and restart the API. Until then each email is saved below so nothing is lost; use Retry to send them once the key is in.
              </p>
            )}
          </div>
        </div>
      )}
      <div className="mb-6">
        <Segmented
          label="Emails view"
          value={view}
          onChange={setView}
          options={[
            { value: "templates", label: "Templates" },
            { value: "outbox", label: "Sent emails" },
          ]}
        />
      </div>
      {view === "templates" ? <TemplatePreviews data={t.data} error={t.error} /> : <OutboxList />}
    </div>
  );
}

function TemplatePreviews({ data, error }: { data?: Templates; error: unknown }) {
  const [selected, setSelected] = useState("order-placed");
  const html = useQuery({
    queryKey: ["email-preview", selected],
    queryFn: () => api<string>(`/admin/emails/preview/${selected}`),
  });
  if (error) return <ErrorNote error={error} />;
  if (!data) return <p className="text-muted-foreground">Loading…</p>;
  const src = `/backend/admin/emails/preview/${selected}`;
  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <ul className="space-y-1" aria-label="Email templates">
        {data.templates.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              aria-current={selected === t.id ? "true" : undefined}
              onClick={() => setSelected(t.id)}
              className={`min-h-11 w-full rounded-md px-3 py-2 text-left text-sm transition-colors ${selected === t.id ? "bg-gold/15 text-gold" : "hover:bg-white/5"}`}
            >
              {t.label}
            </button>
          </li>
        ))}
      </ul>
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">Preview with sample data</p>
          <Button asChild size="sm" variant="ghost">
            <a href={src} target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden="true" /> Open full size
            </a>
          </Button>
        </div>
        {html.isError ? (
          <ErrorNote error={html.error} onRetry={() => html.refetch()} />
        ) : (
          <iframe
            key={selected}
            title={`Email preview: ${data.templates.find((t) => t.id === selected)?.label ?? selected}`}
            srcDoc={html.data ?? ""}
            sandbox=""
            className="h-[80svh] w-full rounded-lg border border-white/10 bg-[#0b0b0b]"
          />
        )}
      </div>
    </div>
  );
}

function OutboxList() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const q = useQuery({ queryKey: ["outbox", page], queryFn: () => api<Paged<Outbox>>(`/admin/emails?page=${page}`), refetchInterval: 15_000 });
  const retry = useMutation({
    mutationFn: (id: string) => api<Outbox>(`/admin/emails/${id}/retry`, { method: "POST" }),
    onSuccess: (row) => {
      toast[row.status === "SENT" ? "success" : "message"](row.status === "SENT" ? "Email sent" : `Status: ${LABEL[row.status]}`);
      void qc.invalidateQueries({ queryKey: ["outbox"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });
  if (q.isPending) return <p className="text-muted-foreground">Loading…</p>;
  if (q.isError) return <ErrorNote error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data.rows.length) return <Empty title="No emails yet" />;
  return (
    <>
      <div className="overflow-x-auto rounded-lg border border-white/10">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-surface text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">When</th>
              <th className="px-4 py-3 font-medium">To</th>
              <th className="px-4 py-3 font-medium">Subject</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {q.data.rows.map((r) => (
              <tr key={r.id} className="align-top">
                <td className="px-4 py-3 whitespace-nowrap">{dateTime(r.createdAt)}</td>
                <td className="px-4 py-3 break-all">{r.to}</td>
                <td className="px-4 py-3">
                  {r.subject}
                  {r.lastError && <span className="block text-xs text-destructive">{r.lastError}</span>}
                </td>
                <td className="px-4 py-3"><StatusPill tone={TONE[r.status]}>{LABEL[r.status]}</StatusPill></td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Button asChild size="sm" variant="ghost">
                      <a href={`/backend/admin/emails/${r.id}/html`} target="_blank" rel="noopener noreferrer">View</a>
                    </Button>
                    {r.status !== "SENT" && r.status !== "PENDING" && (
                      <Button size="sm" variant="outline" onClick={() => retry.mutate(r.id)} disabled={retry.isPending}>Retry</Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={q.data.page} pages={q.data.pages} onPage={setPage} />
    </>
  );
}
