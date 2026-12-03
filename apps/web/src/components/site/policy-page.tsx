import Link from "next/link";
import { site } from "@/lib/site";

/** Shared layout for the Terms, Privacy and Refund pages (required by PayHere's partner banks). */
export function PolicyPage({
  title,
  updated,
  children,
}: {
  title: string;
  /** Shown as "Last updated", e.g. "3 December 2026". */
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="text-5xl font-bold sm:text-6xl">{title}</h1>
      <p className="mt-3 text-sm text-muted-foreground">Last updated: {updated}</p>
      <div className="mt-8 space-y-5 text-foreground/85 [&_a]:text-gold [&_a:hover]:underline [&_h2]:mt-10 [&_h2]:text-3xl [&_h2]:font-bold [&_h2]:text-foreground [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
        {children}
        <h2>Contact us</h2>
        <p>If you have any questions about this policy, an order or a booking, please contact us:</p>
        <address className="not-italic">
          <span className="block font-semibold text-foreground">
            {site.name} ({site.legalName})
          </span>
          <span className="block">{site.address.street}, {site.address.locality} {site.address.postalCode}, {site.address.country}</span>
          <span className="block">
            Phone: <a href={`tel:${site.phone.tel}`}>{site.phone.display}</a>
          </span>
          <span className="block">
            Email: <a href={`mailto:${site.email}`}>{site.email}</a>
          </span>
        </address>
        <p className="text-sm text-muted-foreground">
          See also our <Link href="/terms">Terms &amp; Conditions</Link>, <Link href="/privacy">Privacy Policy</Link> and{" "}
          <Link href="/refund-policy">Refund Policy</Link>.
        </p>
      </div>
    </article>
  );
}

export const POLICY_UPDATED = "3 December 2026";
