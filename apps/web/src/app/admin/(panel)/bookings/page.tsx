import type { Metadata } from "next";
import { BookingsAdmin } from "@/components/admin/bookings-admin";

// Client-rendered dashboard behind a sign-in: skip instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Room bookings" };

export default function BookingsPage() {
  return <BookingsAdmin />;
}
