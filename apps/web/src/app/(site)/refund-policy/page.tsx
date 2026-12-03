import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { POLICY_UPDATED, PolicyPage } from "@/components/site/policy-page";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Refund Policy",
  description:
    "Plans changed? When you can cancel, how refunds work and how long they take for food orders and room bookings at The Legends Hut, Maharagama.",
  path: "/refund-policy",
});

export default function RefundPolicyPage() {
  return (
    <PolicyPage title="Refund Policy" updated={POLICY_UPDATED}>
      <p>
        Thank you for ordering from {site.name}, operated by {site.legalName}. We want every meal and every visit to be right.
        This policy explains when you can cancel, when you get your money back and how long it takes. It applies to food
        orders placed on this website and to room bookings.
      </p>

      <h2>Food orders</h2>
      <p>
        Our food is prepared fresh for each order, so it is perishable and cannot be returned once it has been made. You are
        entitled to a full refund in these cases:
      </p>
      <ul>
        <li>
          <strong>You cancel before we start preparing it.</strong> Call us on{" "}
          <a href={`tel:${site.phone.tel}`}>{site.phone.display}</a> with your order number. If the kitchen has not started,
          we cancel it and refund you in full.
        </li>
        <li>
          <strong>We cancel your order,</strong> for example because an item is sold out or we cannot prepare it in time.
        </li>
        <li>
          <strong>Your order is wrong or incomplete,</strong> or an item is not fit to eat (for example spoiled, or not what
          you ordered). Tell us at pickup, or within 2 hours of collecting by phone, WhatsApp or email, with your order number
          and a photo if possible. We will replace the item or refund it, whichever you prefer.
        </li>
      </ul>
      <p>We cannot offer a refund in these cases:</p>
      <ul>
        <li>The order is already being prepared or is ready, and you change your mind.</li>
        <li>The order is not collected. We hold ready orders until closing time on the day of the order.</li>
        <li>Personal taste preferences, where the dish was prepared as described on our menu.</li>
        <li>An allergy that was not mentioned in the order notes (see our <Link href="/terms">Terms &amp; Conditions</Link>).</li>
      </ul>

      <h2>Room bookings</h2>
      <ul>
        <li>
          We do not take an advance payment for room bookings at present. Each room has a minimum bill that is spent on food
          and drinks and paid at the venue, so there is nothing to refund if you cancel.
        </li>
        <li>Please tell us as early as possible if you need to cancel or change a booking, so the room can go to another guest.</li>
        <li>
          If we introduce an online advance payment in future, it will be refunded in full when you cancel at least 24 hours
          before the booking starts, or when we cancel the booking. The terms shown when you pay will apply.
        </li>
      </ul>

      <h2>Exchanges</h2>
      <p>
        Food cannot be exchanged once prepared. If you want to change an order, call us before the kitchen starts and we will
        update it, with any price difference added or refunded.
      </p>

      <h2>How refunds are paid</h2>
      <ul>
        <li>
          <strong>Online card payments</strong> (Visa, Mastercard, American Express and other cards, processed by PayHere) are
          refunded to the same card. Refunds are always for the full amount paid for the cancelled order or item.
        </li>
        <li>
          <strong>Mobile wallet or online banking payments</strong> made through PayHere are refunded by bank transfer to an
          account you give us.
        </li>
        <li>
          <strong>Pay at pickup orders</strong> are refunded in cash at the restaurant, or by bank transfer.
        </li>
      </ul>

      <h2>Processing time</h2>
      <p>
        We approve or decline a refund request within 2 business days and let you know by email or phone. Once approved:
      </p>
      <ul>
        <li>If we cancel a card payment on the same day it was made, it usually disappears from your card straight away.</li>
        <li>Otherwise card refunds usually take 5 to 10 business days to appear on your statement, depending on your bank.</li>
        <li>Bank transfer refunds are sent within 5 business days.</li>
      </ul>
      <p>We do not charge any fee for refunds.</p>
    </PolicyPage>
  );
}
