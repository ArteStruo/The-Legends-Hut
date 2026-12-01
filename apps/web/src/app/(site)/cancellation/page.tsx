import type { Metadata } from "next";
import { PolicyPage } from "@/components/site/policy-page";

export const metadata: Metadata = { title: "Cancellation policy" };

export default function CancellationPage() {
  return (
    <PolicyPage title="Cancellation policy">
      <h2>Food orders</h2>
      <ul>
        <li>You can cancel an order by calling us before the kitchen starts preparing it.</li>
        <li>Once an order is being prepared it cannot be cancelled.</li>
        <li>If something is wrong with your order, tell us at pickup and we will put it right.</li>
      </ul>
      <h2>Room bookings</h2>
      <ul>
        <li>Please let us know as early as possible if you need to cancel or change a booking.</li>
        <li>No advance payment is taken for room bookings.</li>
      </ul>
      <h2>Refunds</h2>
      <p>When online payment is available, approved refunds are returned to the original payment method.</p>
    </PolicyPage>
  );
}
