import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Clock, Mail, MapPin, Phone, Star } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { ContactForm } from "@/components/contact/contact-form";
import { OpenStatus } from "@/components/site/open-status";
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "@/components/site/brand-icons";
import { site, whatsappUrl } from "@/lib/site";
import { getSettings } from "@/lib/data";
import { formatTime } from "@/lib/format";
import { JsonLd } from "@/components/site/json-ld";
import { breadcrumbJsonLd, restaurantJsonLd } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Contact & Directions: Nawinna, Maharagama",
  description:
    "Look for the glowing sign at 197 Old Kottawa Rd, Nawinna, Maharagama. Free parking. Call or WhatsApp 072 496 9969. Open every day from 10 AM until late.",
  path: "/contact",
});

export default async function ContactPage() {
  const settings = await getSettings();
  return (
    <>
      <JsonLd data={[restaurantJsonLd(settings.hours), breadcrumbJsonLd([{ name: "Contact", path: "/contact" }])]} />
      <PageHero title={<>Come find <span className="text-gold">us</span></>} intro="At 197 Old Kottawa Road, Nawinna, Maharagama, with free parking for guests. Call, WhatsApp, or just drop in." image="/images/exterior-night.jpg" />
      <section className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2">
        <div className="space-y-10">
          <ul className="space-y-5">
            <ContactRow icon={<MapPin className="size-5" />} label="Address">
              <a href={site.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-gold">{site.address.full}</a>
            </ContactRow>
            <ContactRow icon={<Phone className="size-5" />} label="Phone">
              <a href={`tel:${site.phone.tel}`} className="inline-flex min-h-11 items-center hover:text-gold">{site.phone.display}</a>
            </ContactRow>
            <ContactRow icon={<WhatsAppIcon className="size-5" />} label="WhatsApp">
              <a href={whatsappUrl("Hi! I have a question for The Legends Hut.")} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-gold">Message us on WhatsApp</a>
            </ContactRow>
            <ContactRow icon={<Mail className="size-5" />} label="Email">
              <a href={`mailto:${site.email}`} className="inline-flex min-h-11 items-center break-all hover:text-gold">{site.email}</a>
            </ContactRow>
          </ul>

          <div>
            <h2 className="flex items-center gap-3 text-3xl font-bold">
              <Clock className="size-6 text-gold" aria-hidden="true" /> Opening hours
            </h2>
            <p className="mt-2 text-sm"><OpenStatus /></p>
            <table className="mt-4 w-full max-w-sm text-sm">
              <tbody className="divide-y divide-white/10">
                {settings.hours.map((h) => (
                  <tr key={h.day}>
                    <th scope="row" className="py-2 text-left font-medium">{h.day}</th>
                    <td className="py-2 text-right text-foreground/80 tabular-nums">
                      {formatTime(h.open)} to {formatTime(h.close)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-3">
            <a href={site.social.instagram} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-white/15 px-4 text-sm font-semibold hover:border-gold hover:text-gold">
              <InstagramIcon className="size-4" /> Instagram
            </a>
            <a href={site.social.facebook} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-white/15 px-4 text-sm font-semibold hover:border-gold hover:text-gold">
              <FacebookIcon className="size-4" /> Facebook
            </a>
            <a href={site.googleReviewUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-white/15 px-4 text-sm font-semibold hover:border-gold hover:text-gold">
              <Star className="size-4" aria-hidden="true" /> Review us
            </a>
          </div>
        </div>

        <div className="space-y-10">
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-white/10">
            <iframe
              title="Map showing The Legends Hut on Old Kottawa Road, Maharagama"
              src={site.mapsEmbedUrl}
              className="absolute inset-0 size-full grayscale invert-[0.9] hue-rotate-180"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <div className="rounded-lg border border-white/10 bg-card p-5 sm:p-8">
            <h2 className="mb-6 text-3xl font-bold">Send a message</h2>
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}

function ContactRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-gold/50 text-gold" aria-hidden="true">
        {icon}
      </span>
      <div>
        <p className="font-display text-sm font-semibold tracking-widest text-muted-foreground uppercase">{label}</p>
        <p className="text-lg">{children}</p>
      </div>
    </li>
  );
}
