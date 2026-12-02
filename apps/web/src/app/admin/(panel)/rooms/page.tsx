import type { Metadata } from "next";
import { RoomsAdmin } from "@/components/admin/rooms-admin";

// Client-rendered dashboard behind a sign-in: skip instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Rooms" };

export default function Page() {
  return <RoomsAdmin />;
}
