import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";

// The dashboard is client-rendered behind a sign-in, so instant-navigation
// prerender validation doesn't apply to it.
export const instant = false;

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="flex min-h-svh items-center justify-center text-muted-foreground">Loading…</div>}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
