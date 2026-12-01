import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/checkout-form";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-5xl font-bold sm:text-6xl">Checkout</h1>
      <p className="mt-2 text-muted-foreground">No account needed. Take away only for now; pay when you collect.</p>
      <div className="mt-10">
        <CheckoutForm />
      </div>
    </div>
  );
}
