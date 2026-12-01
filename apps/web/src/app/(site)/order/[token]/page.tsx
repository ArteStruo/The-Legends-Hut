import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderStatusView } from "@/components/checkout/order-status-view";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
};

export default function OrderPage({ params }: PageProps<"/order/[token]">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-card" />}>
        <OrderStatusView params={params} />
      </Suspense>
    </div>
  );
}
