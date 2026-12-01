import type { Metadata } from "next";
import { PolicyPage } from "@/components/site/policy-page";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <PolicyPage title="Terms of use">
      <p>By using this website or placing an order with The Legends Hut, you agree to these terms.</p>
      <h2>Online orders</h2>
      <ul>
        <li>Online orders are for take away. Delivery will be offered once available in your area.</li>
        <li>All prices are in Sri Lankan Rupees (LKR). Prices and availability may change without notice; the price shown at checkout applies.</li>
        <li>Pay at pickup orders are paid in full when you collect.</li>
        <li>Pickup times are estimates and can change during busy periods. We will call you if there is a delay.</li>
      </ul>
      <h2>Room bookings</h2>
      <ul>
        <li>Room requests are not confirmed until you receive a confirmation email from us.</li>
        <li>Unanswered requests may expire automatically, releasing the time slot.</li>
      </ul>
      <h2>Allergies</h2>
      <p>Tell us about allergies in your order notes. Our kitchen handles nuts, seafood, dairy, eggs and gluten, so we cannot guarantee any dish is allergen free.</p>
    </PolicyPage>
  );
}
