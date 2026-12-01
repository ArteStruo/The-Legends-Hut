"use client";

/**
 * TEMPORARY front-end order store. Until the NestJS API exists, placed orders
 * are kept in this browser's localStorage so the confirmation and tracking
 * pages can be built and tested. Replace placeOrder/getOrder with API calls.
 */

import type { BasketLine } from "@/store/basket";

export type OrderStatus =
  | "PLACED"
  | "CONFIRMED"
  | "PREPARING"
  | "READY"
  | "OUT_FOR_DELIVERY"
  | "COMPLETED"
  | "CANCELLED";

export type Order = {
  token: string;
  orderNumber: string;
  type: "TAKEAWAY" | "DELIVERY";
  status: OrderStatus;
  customer: { name: string; phone: string; email: string };
  pickupTime: string;
  notes?: string;
  lines: BasketLine[];
  subtotal: number;
  total: number;
  paymentMethod: "PAY_AT_PICKUP";
  createdAt: string;
};

const KEY = "lh-orders";

function readAll(): Record<string, Order> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

function randomToken() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function placeOrder(
  input: Omit<Order, "token" | "orderNumber" | "status" | "createdAt">,
): Promise<Order> {
  await new Promise((r) => setTimeout(r, 600));
  const order: Order = {
    ...input,
    token: randomToken(),
    orderNumber: `LH-${String(Date.now()).slice(-6)}`,
    status: "PLACED",
    createdAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [order.token]: order }));
  } catch {
    // Storage unavailable: the confirmation page will show a fallback.
  }
  return order;
}

export function getOrder(token: string): Order | null {
  return readAll()[token] ?? null;
}

/** Simulates a form submission until the API endpoints exist. */
export async function submitRequest(kind: "booking" | "enquiry" | "contact", data: unknown) {
  await new Promise((r) => setTimeout(r, 700));
  if (process.env.NODE_ENV === "development") console.info(`[mock ${kind}]`, data);
  return { reference: `${kind.slice(0, 2).toUpperCase()}-${String(Date.now()).slice(-6)}` };
}
