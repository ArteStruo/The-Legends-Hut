"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-4xl font-bold">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const TONES = {
  gold: "border-gold/50 text-gold bg-gold/10",
  green: "border-emerald-400/40 text-emerald-300 bg-emerald-400/10",
  red: "border-red-400/40 text-red-300 bg-red-400/10",
  blue: "border-sky-400/40 text-sky-300 bg-sky-400/10",
  grey: "border-white/15 text-foreground/70 bg-white/5",
} as const;
export type Tone = keyof typeof TONES;

export function StatusPill({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold tracking-wide uppercase", TONES[tone])}>
      {children}
    </span>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-white/15 px-6 py-14 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {children && <div className="mt-1 text-muted-foreground">{children}</div>}
    </div>
  );
}

export function ErrorNote({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-4">
      <p className="font-semibold">Couldn&apos;t load this.</p>
      <p className="text-sm text-foreground/80">{(error as Error)?.message}</p>
      {onRetry && (
        <Button size="sm" variant="outline" className="mt-3" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-end gap-2">
      <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </Button>
      <span className="text-sm text-muted-foreground tabular-nums">
        Page {page} of {pages}
      </span>
      <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </Button>
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-lg border border-white/10 bg-card p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "min-h-10 rounded-md px-3 text-sm font-semibold transition-colors",
            value === o.value ? "bg-gold text-primary-foreground" : "text-foreground/75 hover:text-foreground",
          )}
        >
          {o.label}
          {o.count ? <span className="ml-1.5 tabular-nums opacity-80">({o.count})</span> : null}
        </button>
      ))}
    </div>
  );
}

/**
 * A confirm dialog with optional text fields (a required reason, an optional note).
 * onConfirm gets the field values and may throw to keep the dialog open.
 */
export function ActionDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  destructive,
  fields = [],
  extra,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  fields?: { name: string; label: string; required?: boolean; placeholder?: string; hint?: string }[];
  extra?: React.ReactNode;
  onConfirm: (values: Record<string, string>) => Promise<void>;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing = Object.fromEntries(
      fields.filter((f) => f.required && (values[f.name] ?? "").trim().length < 3).map((f) => [f.name, `Add a ${f.label.toLowerCase()}`]),
    );
    setErrors(missing);
    if (Object.keys(missing).length) return;
    setBusy(true);
    try {
      await onConfirm(values);
      setValues({});
      onOpenChange(false);
    } catch {
      /* the caller shows the error */
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setValues({});
          setErrors({});
        }
        onOpenChange(o);
      }}
    >
      <DialogContent className="bg-card sm:max-w-lg">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl uppercase">{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          {fields.map((f) => (
            <div key={f.name} className="space-y-2">
              <Label htmlFor={`ad-${f.name}`}>
                {f.label}
                {!f.required && <span className="font-normal text-muted-foreground"> (optional)</span>}
              </Label>
              <Textarea
                id={`ad-${f.name}`}
                rows={3}
                placeholder={f.placeholder}
                value={values[f.name] ?? ""}
                aria-invalid={errors[f.name] ? true : undefined}
                aria-describedby={errors[f.name] ? `ad-${f.name}-err` : f.hint ? `ad-${f.name}-hint` : undefined}
                onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
              />
              {errors[f.name] ? (
                <p id={`ad-${f.name}-err`} className="text-sm text-destructive">
                  {errors[f.name]}
                </p>
              ) : (
                f.hint && (
                  <p id={`ad-${f.name}-hint`} className="text-sm text-muted-foreground">
                    {f.hint}
                  </p>
                )
              )}
            </div>
          ))}
          {extra}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Back
            </Button>
            <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={busy}>
              {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
              {confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
