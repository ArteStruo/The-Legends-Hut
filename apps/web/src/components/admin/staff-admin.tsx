"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ErrorNote, PageHeader, StatusPill } from "@/components/admin/ui";
import { useStaff } from "@/components/admin/admin-shell";
import { selectClass } from "@/components/forms/field";
import { api, ApiError } from "@/lib/client-api";
import { ago } from "@/lib/admin-format";
import { PasswordInput } from "@/components/admin/password-input";
import type { Role } from "@/lib/api-types";

type Staff = { id: string; name: string; email: string; role: Role; isActive: boolean; lastLoginAt: string | null; createdAt: string };

const ROLE_LABEL: Record<Role, string> = { ADMIN: "Admin", SUPER_ADMIN: "Super admin" };

export function StaffAdmin() {
  const me = useStaff();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["staff"], queryFn: () => api<Staff[]>("/admin/users") });
  const [adding, setAdding] = useState(false);
  const [resetting, setResetting] = useState<Staff | null>(null);

  const patch = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<Staff> }) => api(`/admin/users/${id}`, { method: "PATCH", body }),
    onSuccess: () => {
      toast.success("Saved");
      void qc.invalidateQueries({ queryKey: ["staff"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <div>
      <PageHeader
        title="Staff accounts"
        description="Admins run orders, the menu, rooms and Inquiries. Super admins also see sales, settings, staff and the audit log."
        actions={
          <Button onClick={() => setAdding(true)}>
            <UserPlus aria-hidden="true" /> Add staff member
          </Button>
        }
      />
      {q.isPending ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : q.isError ? (
        <ErrorNote error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-white/10">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-surface text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Last sign-in</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {q.data.map((s) => {
                const self = s.id === me.id;
                return (
                  <tr key={s.id}>
                    <td className="px-4 py-3">
                      <span className="font-semibold">{s.name}</span>
                      {self && <span className="text-muted-foreground"> (you)</span>}
                      <span className="block text-muted-foreground">{s.email}</span>
                    </td>
                    <td className="px-4 py-3">
                      <label className="sr-only" htmlFor={`role-${s.id}`}>Role for {s.name}</label>
                      <select
                        id={`role-${s.id}`}
                        className={`${selectClass} w-40`}
                        value={s.role}
                        disabled={self}
                        onChange={(e) => patch.mutate({ id: s.id, body: { role: e.target.value as Role } })}
                      >
                        <option value="ADMIN">{ROLE_LABEL.ADMIN}</option>
                        <option value="SUPER_ADMIN">{ROLE_LABEL.SUPER_ADMIN}</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">{s.lastLoginAt ? ago(s.lastLoginAt) : "Never"}</td>
                    <td className="px-4 py-3">
                      <StatusPill tone={s.isActive ? "green" : "grey"}>{s.isActive ? "Active" : "Deactivated"}</StatusPill>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setResetting(s)}>Reset password</Button>
                        {!self && (
                          <Button size="sm" variant="outline" onClick={() => patch.mutate({ id: s.id, body: { isActive: !s.isActive } })}>
                            {s.isActive ? "Deactivate" : "Reactivate"}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-sm text-muted-foreground">Deactivating someone signs them out straight away. Their past actions stay in the audit log.</p>
      <AddStaffDialog open={adding} onOpenChange={setAdding} />
      <ResetDialog staff={resetting} onClose={() => setResetting(null)} />
    </div>
  );
}

function AddStaffDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const empty = { name: "", email: "", role: "ADMIN" as Role, password: "" };
  const [v, setV] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await api("/admin/users", { body: v });
      toast.success(`${v.name} added. Share the password with them in person and ask them to change it.`);
      void qc.invalidateQueries({ queryKey: ["staff"] });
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

  const field = (k: "name" | "email" | "password", label: string, type = "text", hint?: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`ns-${k}`}>{label}</Label>
      {type === "password" ? (
        <PasswordInput id={`ns-${k}`} autoComplete="new-password" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
      ) : (
        <Input id={`ns-${k}`} type={type} autoComplete="off" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
      )}
      {errors[k] ? <p className="text-sm text-destructive">{errors[k]}</p> : hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card sm:max-w-md">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl uppercase">Add staff member</DialogTitle>
            <DialogDescription>They sign in at /admin with this email and password.</DialogDescription>
          </DialogHeader>
          {field("name", "Name")}
          {field("email", "Email", "email")}
          <div className="space-y-1.5">
            <Label htmlFor="ns-role">Role</Label>
            <select id="ns-role" className={selectClass} value={v.role} onChange={(e) => setV({ ...v, role: e.target.value as Role })}>
              <option value="ADMIN">Admin (orders, menu, rooms, Inquiries)</option>
              <option value="SUPER_ADMIN">Super admin (everything)</option>
            </select>
          </div>
          {field("password", "Temporary password", "password", "At least 10 characters. They can change it under Account.")}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Back</Button>
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden="true" />} Add</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ResetDialog({ staff, onClose }: { staff: Staff | null; onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staff) return;
    if (password.length < 10) {
      setError("Use at least 10 characters");
      return;
    }
    setBusy(true);
    try {
      await api(`/admin/users/${staff.id}/password`, { body: { password } });
      toast.success(`Password reset. ${staff.name} has been signed out everywhere.`);
      setPassword("");
      setError(null);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.fieldErrors.password ?? err.message : "Couldn't reset the password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={!!staff} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-card sm:max-w-md">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl uppercase">Reset password</DialogTitle>
            <DialogDescription>Set a new temporary password for {staff?.name}. They&apos;re signed out of every device.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="rp-password">New password</Label>
            <PasswordInput id="rp-password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Back</Button>
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden="true" />} Reset password</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
