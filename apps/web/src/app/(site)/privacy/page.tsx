import type { Metadata } from "next";
import { PolicyPage } from "@/components/site/policy-page";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <PolicyPage title="Privacy policy">
      <p>The Legends Hut collects only the personal information needed to handle your orders, room bookings and enquiries.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Your name, mobile number and email address when you order, book a room or send an enquiry.</li>
        <li>Order details, pickup times and any notes you add.</li>
        <li>Basic technical data needed to keep the website secure, such as your IP address.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To prepare your order and contact you about it.</li>
        <li>To confirm, change or cancel room bookings and party plans.</li>
        <li>To send order and booking emails. We do not send marketing without your consent.</li>
      </ul>
      <h2>Payments</h2>
      <p>We never store card details. When online payment is available, card payments are handled by our payment provider.</p>
      <h2>Sharing and retention</h2>
      <p>We do not sell your information. We keep it only as long as needed for the purposes above and our legal obligations.</p>
      <h2>Your choices</h2>
      <p>You can ask us to see, correct or delete the information we hold about you.</p>
    </PolicyPage>
  );
}
