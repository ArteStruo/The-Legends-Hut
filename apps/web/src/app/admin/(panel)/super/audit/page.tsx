import type { Metadata } from "next";
import { AuditAdmin } from "@/components/admin/audit-admin";

// Client-rendered dashboard behind a sign-in: skip instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Audit log" };

export default function Page() {
  return <AuditAdmin />;
}
