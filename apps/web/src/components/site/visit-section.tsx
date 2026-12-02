import { MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OpenStatus } from "@/components/site/open-status";
import { WhatsAppIcon } from "@/components/site/brand-icons";
import { formatTime } from "@/lib/format";
import { site, whatsappUrl } from "@/lib/site";
import type { DayHours } from "@/lib/api-types";

/** Home screen 2: where we are and when we're open. */
export function VisitSection({ hours }: { hours: DayHours[] }) {
  return (
    <section id="visit" aria-labelledby="visit-h" className="scroll-mt-20 border-b border-white/10">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <h2 id="visit-h" className="text-4xl font-bold sm:text-5xl">Find us</h2>
        <p className="mt-4">
          <a
            href={site.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="link-draw font-display text-[clamp(2.75rem,7vw,6.5rem)] leading-[0.95] font-extrabold uppercase"
          >
            {site.address.street},<br />
            <span className="text-gold">Maharagama</span>
          </a>
        </p>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-white/10 bg-card p-6 sm:p-10">
            <p className="text-sm sm:text-base">
              <OpenStatus />
            </p>
            <div className="mt-6 grid gap-8 sm:grid-cols-2">
              <div>
                <h3 className="text-xl font-bold text-gold">Address</h3>
                <p className="mt-2 text-lg leading-snug">
                  {site.address.street}
                  <br />
                  {site.address.locality} {site.address.postalCode}
                </p>
                <a
                  href={`tel:${site.phone.tel}`}
                  className="mt-3 inline-flex min-h-11 items-center gap-2 text-lg hover:text-gold"
                >
                  <Phone className="size-4 text-gold" aria-hidden="true" /> {site.phone.display}
                </a>
              </div>
              <div>
                <h3 className="text-xl font-bold text-gold">Hours</h3>
                <table className="mt-2 w-full text-base">
                  <tbody>
                    {hours.map((h) => (
                      <tr key={h.day}>
                        <th scope="row" className="py-0.5 pr-3 text-left font-normal text-foreground/80">
                          {h.day.slice(0, 3)}
                        </th>
                        <td className="py-0.5 text-right tabular-nums">
                          {formatTime(h.open)} to {formatTime(h.close)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild variant="secondary">
                <a href={site.mapsUrl} target="_blank" rel="noopener noreferrer">
                  <MapPin aria-hidden="true" /> Get directions
                </a>
              </Button>
              <Button asChild variant="outline">
                <a href={whatsappUrl("Hi! I have a question for The Legends Hut.")} target="_blank" rel="noopener noreferrer">
                  <WhatsAppIcon className="size-4" /> WhatsApp us
                </a>
              </Button>
            </div>
          </div>
          <div className="relative min-h-80 overflow-hidden rounded-lg border border-white/10 lg:min-h-0">
            <iframe
              title="Map showing The Legends Hut on Old Kottawa Road, Maharagama"
              src={site.mapsEmbedUrl}
              className="absolute inset-0 size-full grayscale invert-[0.9] hue-rotate-180"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
