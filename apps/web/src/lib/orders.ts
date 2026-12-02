"use client";

import { api } from "@/lib/client-api";
import type { OrderStatus } from "@/lib/api-types";
import type { BasketLine } from "@/store/basket";

export type { OrderStatus };

export type TrackedOrder = {
  orderNumber: string;
  status: OrderStatus;
  type: "TAKEAWAY" | "DELIVERY";
  firstName: string;
  pickupTime: string;
  pickupEstimate: string;
  notes: string | null;
  total: number;
  paymentMethod: "PAY_AT_PICKUP" | "CASH_ON_DELIVERY" | "PAYHERE";
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  items: { id: string; name: string; variantLabel: string | null; unitPrice: number; qty: number }[];
};

/** Places a take away order. The server re-prices every line from the live menu. */
export function placeOrder(input: {
  name: string;
  phone: string;
  email: string;
  pickupTime: string;
  notes?: string;
  lines: BasketLine[];
}) {
  return api<{ token: string; orderNumber: string }>("/orders", {
    body: {
      name: input.name,
      phone: input.phone,
      email: input.email,
      pickupTime: input.pickupTime,
      notes: input.notes,
      lines: input.lines.map((l) => ({ itemId: l.itemId, variantId: l.variantId, qty: l.qty })),
    },
  });
}

export function trackOrder(token: string, signal?: AbortSignal) {
  return api<TrackedOrder>(`/orders/track/${encodeURIComponent(token)}`, { signal });
}

export function requestBooking(body: Record<string, unknown>) {
  return api<{ reference: string; status: string }>("/bookings", { body });
}

export function sendPartyEnquiry(body: Record<string, unknown>) {
  return api<{ reference: string }>("/party-enquiries", { body });
}

export function sendContactMessage(body: Record<string, unknown>) {
  return api<{ reference: string }>("/contact", { body });
}

export type Availability = { open: number; close: number; bookable: boolean; busy: { from: number; to: number }[] };

export function roomAvailability(room: string, date: string, signal?: AbortSignal) {
  return api<Availability>(`/bookings/availability?room=${room}&date=${date}`, { signal });
}
