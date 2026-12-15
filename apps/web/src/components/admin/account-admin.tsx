"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/admin/ui";
import { useStaff } from "@/components/admin/admin-shell";
import { PasswordInput } from "@/components/admin/password-input";
import { DeviceAlertsCard } from "@/components/admin/alerts";
import { api, ApiError } from "@/lib/client-api";

export function AccountAdmin() {
  const user = useStaff();
  const [v, setV] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!v.currentPassword) errs.currentPassword = "Enter your current password";
    if (v.newPassword.length < 10) errs.newPassword = "Use at least 10 characters";
    if (v.newPassword !== v.confirm) errs.confirm = "The passwords don't match";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await api("/auth/password", { body: { currentPassword: v.currentPassword, newPassword: v.newPassword } });
      toast.success("Password changed. Other devices have been signed out.");
      setV({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.status === 401 ? { currentPassword: err.message } : err.fieldErrors);
        if (err.status !== 401) toast.error(err.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const field = (name: keyof typeof v, label: string, autoComplete: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`acc-${name}`}>{label}</Label>
      <PasswordInput
        id={`acc-${name}`}
        autoComplete={autoComplete}
        value={v[name]}
        onChange={(e) => setV((s) => ({ ...s, [name]: e.target.value }))}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `acc-${name}-err` : undefined}
      />
      {errors[name] && <p id={`acc-${name}-err`} className="text-sm text-destructive">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="max-w-lg">
      <PageHeader title="Your account" description={`${user.name} · ${user.email} · ${user.role === "SUPER_ADMIN" ? "Super admin" : "Admin"}`} />
      <form onSubmit={submit} noValidate className="space-y-4 rounded-lg border border-white/10 bg-card p-6">
        <h2 className="text-2xl font-bold">Change password</h2>
        {field("currentPassword", "Current password", "current-password")}
        {field("newPassword", "New password", "new-password")}
        {field("confirm", "Repeat new password", "new-password")}
        <Button type="submit" disabled={busy}>
          {busy && <Loader2 className="animate-spin" aria-hidden="true" />} Change password
        </Button>
      </form>
      <DeviceAlertsCard />
    </div>
  );
}
