import type { Metadata } from "next";
import { SettingsAdmin } from "@/components/admin/settings-admin";

// Client-rendered dashboard behind a sign-in: skip instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return <SettingsAdmin />;
}
