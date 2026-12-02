import type { Metadata } from "next";
import { OrdersBoard } from "@/components/admin/orders-board";

// Client-rendered dashboard behind a sign-in: skip instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  return <OrdersBoard />;
}
