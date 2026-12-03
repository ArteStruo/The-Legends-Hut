import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { POLICY_UPDATED, PolicyPage } from "@/components/site/policy-page";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description:
    "Your details stay safe with us. How The Legends Hut (Ceybizco (Pvt) Ltd) collects, uses and protects your information when you order, book or get in touch.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <PolicyPage title="Privacy Policy" updated={POLICY_UPDATED}>
      <p>
        {site.name} is owned and operated by {site.legalName} (&quot;we&quot;, &quot;us&quot;). We are committed to protecting
        the privacy and security of your personal information. This policy explains what we collect when you visit{" "}
        {site.url.replace("https://", "")}, place an order, book a room or contact us, how we use it and how we keep it safe.
        By using our website you agree to the practices described here.
      </p>

      <h2>Information we collect</h2>
      <ul>
        <li>
          <strong>Details you give us:</strong> your name, mobile number and email address when you place an order, request a
          room booking, send a party enquiry or a contact message, along with the details of that request (items ordered,
          pickup time, booking date, number of guests and any notes, such as allergies).
        </li>
        <li>
          <strong>Payment information:</strong> when you pay online, your card or wallet details are entered on the secure
          payment page of PayHere, our payment provider. We never see or store your full card number, expiry date or CVV. We
          only receive the payment result, amount and a payment reference.
        </li>
        <li>
          <strong>Technical information:</strong> your IP address, browser and device type, recorded in our server logs to
          keep the website secure and prevent abuse.
        </li>
      </ul>

      <h2>How we use your information</h2>
      <ul>
        <li>To prepare your order, take payment and let you know when it is ready.</li>
        <li>To confirm, change or cancel room bookings, and to plan parties and events you ask about.</li>
        <li>To send emails about your order, booking or enquiry, and to reply to your messages by phone, WhatsApp or email.</li>
        <li>To process refunds and handle complaints.</li>
        <li>To detect and prevent fraud, misuse of the website and unauthorised access.</li>
        <li>To understand which dishes and services are popular so we can improve them, using order totals rather than personal profiles.</li>
      </ul>
      <p>We do not send marketing messages unless you have agreed to receive them.</p>

      <h2>Sharing your information</h2>
      <p>We do not sell, trade or rent your personal information. We share it only with:</p>
      <ul>
        <li>
          <strong>Trusted service providers</strong> who help us run the website and our services: PayHere (online payments),
          our website and database hosting providers, and our email delivery provider. They may use your information only to
          provide their service to us and must keep it secure and confidential.
        </li>
        <li>
          <strong>Authorities,</strong> when we are required to by law or by a valid legal request, or to protect our customers,
          staff or business from fraud.
        </li>
      </ul>

      <h2>Data security</h2>
      <p>
        Our website uses an encrypted (HTTPS) connection. Staff access to customer information is password protected and
        limited to what each role needs, and changes are recorded. Online payments are handled by PayHere, which is PCI DSS
        compliant. No method of transmission over the internet or electronic storage is completely secure, so we cannot
        guarantee absolute security, but we work to protect your information.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep order, payment and booking records for as long as needed to provide our services and to meet tax, accounting
        and legal requirements. Enquiries and contact messages are deleted when they are no longer needed.
      </p>

      <h2>Cookies and similar technologies</h2>
      <p>
        We do not use advertising or tracking cookies. Your browser stores your basket on your own device so it is not lost
        when you leave the page, and staff sign-in uses a secure cookie. PayHere&apos;s payment page may use its own cookies
        to process your payment securely. You can clear or block cookies in your browser settings, but parts of the website,
        such as the basket, may then not work.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask us for a copy of the personal information we hold about you, ask us to correct it, or ask us to delete it
        where we are not required to keep it. Contact us using the details below and we will respond within 14 days.
      </p>

      <h2>Children</h2>
      <p>Orders and bookings must be made by someone aged 18 or over. We do not knowingly collect information from children.</p>

      <h2>Changes to this policy</h2>
      <p>
        We may update this policy from time to time. Changes are posted on this page with a new &quot;last updated&quot; date.
        Please check it periodically.
      </p>
    </PolicyPage>
  );
}
