import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { POLICY_UPDATED, PolicyPage } from "@/components/site/policy-page";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Terms & Conditions",
  description:
    "The house rules, in plain English: ordering, paying online with PayHere, pickup, room bookings and BYOB at The Legends Hut, Maharagama.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <PolicyPage title="Terms & Conditions" updated={POLICY_UPDATED}>
      <p>
        Welcome to {site.name}, a family restaurant at {site.address.full}, owned and operated by {site.legalName}
        (&quot;we&quot;, &quot;us&quot;). These Terms &amp; Conditions apply to your use of this website and to every food
        order, payment and room booking you make through it. By using the website or placing an order, you agree to them.
        Please read them carefully.
      </p>

      <h2>1. Using the website</h2>
      <ul>
        <li>You must be at least 18 years old to place an order or make a booking.</li>
        <li>You agree to give accurate, current contact details, so we can reach you about your order or booking.</li>
        <li>You must not use the website for any unlawful purpose, place false orders, or try to interfere with its security.</li>
        <li>Staff accounts are for our team only. Staff are responsible for keeping their passwords confidential.</li>
      </ul>

      <h2>2. Menu, prices and availability</h2>
      <ul>
        <li>All prices are in Sri Lankan Rupees (LKR). The total shown at checkout is the full amount you pay, with no hidden charges.</li>
        <li>
          We try to keep descriptions, photos and prices accurate. Photos are for illustration, and portion presentation may
          vary. If we find a pricing error in your order, we will contact you before preparing it, and you may cancel for a
          full refund.
        </li>
        <li>Prices, menu items and availability may change without notice. The price shown at checkout applies to your order.</li>
        <li>Items can sell out. If something you ordered is not available, we will offer a replacement or refund it.</li>
      </ul>

      <h2>3. Orders</h2>
      <ul>
        <li>Placing an order is an offer to buy. Your order is accepted when we confirm it by email or on the order tracking page.</li>
        <li>
          We may refuse or cancel an order, for example if an item is unavailable, there is a pricing error, we are closing,
          or we suspect fraud. If you have already paid, you will receive a full refund.
        </li>
        <li>Online orders are taken only during our opening hours.</li>
      </ul>

      <h2>4. Payment</h2>
      <ul>
        <li>
          You can pay online by credit or debit card (Visa, Mastercard, American Express), mobile wallet or online banking
          through PayHere, or pay when you collect your order, as offered at checkout.
        </li>
        <li>
          Online payments are processed securely by PayHere (PCI DSS compliant). We do not store or have access to your full
          card details. By paying online, you authorise the full order amount to be charged to your chosen payment method.
        </li>
        <li>An online order is prepared only after the payment is successful. Pay at pickup orders are paid in full on collection.</li>
      </ul>

      <h2>5. Pickup and delivery</h2>
      <ul>
        <li>
          Online orders are currently for take away (pickup) from the restaurant. Delivery is not available yet; when it is,
          delivery areas, fees and times will be shown at checkout.
        </li>
        <li>
          Pickup times are estimates (usually 20 to 30 minutes) and can be longer at busy times. We will contact you if there
          is a significant delay.
        </li>
        <li>Please bring your order number. Orders not collected by closing time on the day of the order may be discarded.</li>
      </ul>

      <h2>6. Room bookings</h2>
      <ul>
        <li>A room request is not a confirmed booking until you receive a confirmation email or call from us.</li>
        <li>
          Each room has a minimum bill, which is spent on food and drinks and paid at the venue. The hours included, the
          rate for extra hours and any happy hour rates are shown on the room&apos;s page. There is no separate room charge.
        </li>
        <li>Requests we have not confirmed may lapse automatically after a set time, which frees the time slot.</li>
        <li>Guests are responsible for any damage to rooms or equipment caused during their booking.</li>
      </ul>

      <h2>7. Bring your own bottle (BYOB)</h2>
      <p>
        Guests may bring their own alcoholic drinks only where we allow it, and only guests of legal drinking age (21 or over
        in Sri Lanka) may consume alcohol. We may refuse service, or ask guests to leave, in case of unsafe or disorderly
        behaviour.
      </p>

      <h2>8. Allergies and dietary needs</h2>
      <p>
        Please tell us about allergies in your order notes or when booking. Our kitchen handles nuts, seafood, dairy, eggs and
        gluten, so we cannot guarantee that any dish is free from allergens. Vegetarian and spicy labels on the menu are a
        guide only.
      </p>

      <h2>9. Cancellations and refunds</h2>
      <p>
        Cancellations and refunds are covered by our <Link href="/refund-policy">Refund Policy</Link>, which forms part of
        these terms.
      </p>

      <h2>10. Privacy</h2>
      <p>
        We handle your personal information as described in our <Link href="/privacy">Privacy Policy</Link>.
      </p>

      <h2>11. Intellectual property</h2>
      <p>
        All content on this website, including text, photos, logos and graphics, belongs to {site.legalName} or its
        licensors. You may not copy, reproduce or use it without our written permission.
      </p>

      <h2>12. Limitation of liability</h2>
      <p>
        To the extent permitted by law, we are not liable for any indirect or consequential loss arising from your use of the
        website or our services. Our total liability for any order is limited to the amount you paid for that order. Nothing
        in these terms limits any rights you have under Sri Lankan consumer protection law.
      </p>

      <h2>13. Governing law</h2>
      <p>These terms are governed by the laws of Sri Lanka, and any disputes fall under the jurisdiction of the courts of Sri Lanka.</p>

      <h2>14. Changes to these terms</h2>
      <p>
        We may update these terms at any time. Changes are posted on this page with a new &quot;last updated&quot; date and
        apply to orders and bookings made after that date.
      </p>
    </PolicyPage>
  );
}
