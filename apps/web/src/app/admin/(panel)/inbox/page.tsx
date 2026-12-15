import type { Metadata } from "next";
import { Suspense } from "react";
import { InboxAdmin } from "@/components/admin/inbox-admin";

// Client-rendered dashboard behind a sign-in: skip instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Inquiries" };

export default function Page() {
  return (
    <Suspense>
      <InboxAdmin />
    </Suspense>
  );
}
