import type { Metadata } from "next";
import { EmailsAdmin } from "@/components/admin/emails-admin";

// Client-rendered dashboard behind a sign-in: skip instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Emails" };

export default function Page() {
  return <EmailsAdmin />;
}
