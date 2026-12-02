"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ErrorNote, PageHeader, StatusPill } from "@/components/admin/ui";
import { selectClass } from "@/components/forms/field";
import { api, ApiError } from "@/lib/client-api";
import type { ApiRoom } from "@/lib/api-types";

export function RoomsAdmin() {
  const q = useQuery({ queryKey: ["rooms"], queryFn: () => api<ApiRoom[]>("/admin/rooms") });
  return (
    <div>
      <PageHeader
        title="Rooms"
        description="Rates, opening-soon status and room details shown on the website. Happy hour times are in Settings (owner)."
      />
      {q.isPending ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : q.isError ? (
        <ErrorNote error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className="grid gap-6 2xl:grid-cols-2">
          {q.data.map((r) => <RoomForm key={r.slug} room={r} />)}
        </div>
      )}
    </div>
  );
}

const NUMBER_FIELDS = [
  ["minimumBill", "Minimum bill (Rs.)"],
  ["includedHours", "Hours included"],
  ["extraHourRate", "Each extra hour (Rs.)"],
  ["happyHourMinimumBill", "Happy hours bill (Rs.)"],
] as const;

function RoomForm({ room }: { room: ApiRoom }) {
  const qc = useQueryClient();
  const toDraft = (r: ApiRoom) => ({
    name: r.name,
    tag: r.tag ?? "",
    comingSoon: r.comingSoon,
    status: r.status,
    capacity: r.capacity,
    short: r.short,
    description: r.description,
    image: r.image,
    features: r.features.join(", "),
    minimumBill: String(r.minimumBill),
    includedHours: String(r.includedHours),
    extraHourRate: String(r.extraHourRate),
    happyHourMinimumBill: String(r.happyHourMinimumBill),
  });
  const [d, setD] = useState(() => toDraft(room));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setD((s) => ({ ...s, [k]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    for (const [k, label] of NUMBER_FIELDS) if (!/^\d+$/.test(d[k])) errs[k] = `${label}: numbers only`;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const updated = await api<ApiRoom>(`/admin/rooms/${room.slug}`, {
        method: "PATCH",
        body: {
          name: d.name,
          tag: d.tag.trim() || null,
          comingSoon: d.comingSoon,
          status: d.status,
          capacity: d.capacity,
          short: d.short,
          description: d.description,
          image: d.image,
          features: d.features.split(",").map((f) => f.trim()).filter(Boolean),
          minimumBill: Number(d.minimumBill),
          includedHours: Number(d.includedHours),
          extraHourRate: Number(d.extraHourRate),
          happyHourMinimumBill: Number(d.happyHourMinimumBill),
        },
      });
      setD(toDraft(updated));
      toast.success(`${updated.name} saved. The website updates within seconds.`);
      void qc.invalidateQueries({ queryKey: ["rooms"] });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors);
        toast.error(err.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const id = (k: string) => `${room.slug}-${k}`;

  return (
    <form onSubmit={save} noValidate className="space-y-4 rounded-lg border border-white/10 bg-card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-3xl font-bold">{room.name}</h2>
        {room.comingSoon && <StatusPill tone="gold">Opening soon</StatusPill>}
        {room.status === "MAINTENANCE" && <StatusPill tone="red">Maintenance</StatusPill>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {NUMBER_FIELDS.map(([k, label]) => (
          <div key={k} className="space-y-1.5">
            <Label htmlFor={id(k)}>{label}</Label>
            <Input id={id(k)} inputMode="numeric" value={d[k]} onChange={set(k)} aria-invalid={errors[k] ? true : undefined} />
            {errors[k] && <p className="text-sm text-destructive">{errors[k]}</p>}
          </div>
        ))}
        <div className="space-y-1.5">
          <Label htmlFor={id("status")}>Status</Label>
          <select id={id("status")} className={selectClass} value={d.status} onChange={set("status")}>
            <option value="ACTIVE">Open for bookings</option>
            <option value="MAINTENANCE">Closed for maintenance</option>
          </select>
        </div>
        <label className="flex min-h-11 items-center gap-2 self-end text-sm">
          <input type="checkbox" className="size-4 accent-[var(--gold)]" checked={d.comingSoon} onChange={(e) => setD((s) => ({ ...s, comingSoon: e.target.checked }))} />
          Opening soon (no bookings yet)
        </label>
        <div className="space-y-1.5">
          <Label htmlFor={id("name")}>Room name</Label>
          <Input id={id("name")} value={d.name} onChange={set("name")} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={id("tag")}>Label on the photo (optional)</Label>
          <Input id={id("tag")} value={d.tag} onChange={set("tag")} placeholder="e.g. Opening soon" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={id("capacity")}>Capacity</Label>
          <Input id={id("capacity")} value={d.capacity} onChange={set("capacity")} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={id("image")}>Photo</Label>
          <Input id={id("image")} value={d.image} onChange={set("image")} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor={id("short")}>One-line pitch</Label>
          <Input id={id("short")} value={d.short} onChange={set("short")} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor={id("description")}>Description</Label>
          <Textarea id={id("description")} rows={3} value={d.description} onChange={set("description")} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor={id("features")}>Features (comma separated)</Label>
          <Input id={id("features")} value={d.features} onChange={set("features")} />
        </div>
      </div>
      <Button type="submit" disabled={busy}>
        {busy && <Loader2 className="animate-spin" aria-hidden="true" />} Save {room.name}
      </Button>
    </form>
  );
}
