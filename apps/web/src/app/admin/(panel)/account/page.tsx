import type { Metadata } from "next";
import { AccountAdmin } from "@/components/admin/account-admin";

// Client-rendered dashboard behind a sign-in: skip instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Your account" };

export default function Page() {
  return <AccountAdmin />;
}
