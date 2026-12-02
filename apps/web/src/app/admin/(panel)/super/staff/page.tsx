import type { Metadata } from "next";
import { StaffAdmin } from "@/components/admin/staff-admin";

// Client-rendered dashboard behind a sign-in: skip instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Staff accounts" };

export default function Page() {
  return <StaffAdmin />;
}
