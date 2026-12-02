import type { Metadata } from "next";
import { SalesAdmin } from "@/components/admin/sales-admin";

// Client-rendered dashboard behind a sign-in: skip instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Sales" };

export default function Page() {
  return <SalesAdmin />;
}
