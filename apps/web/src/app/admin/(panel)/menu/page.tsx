import type { Metadata } from "next";
import { MenuAdmin } from "@/components/admin/menu-admin";

// Client-rendered dashboard behind a sign-in: skip instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Menu" };

export default function Page() {
  return <MenuAdmin />;
}
