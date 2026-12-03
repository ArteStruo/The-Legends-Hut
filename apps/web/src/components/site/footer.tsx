import Link from "next/link";
import { Clock, Mail, MapPin, Phone, Star } from "lucide-react";
import { Logo } from "@/components/site/logo";
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "@/components/site/brand-icons";
import { navLinks, site, whatsappUrl } from "@/lib/site";
import { hoursGroups } from "@/lib/hours";
import type { DayHours } from "@/lib/api-types";

export function Footer({ hours }: { hours: DayHours[] }) {
  return (
    <footer className="mt-auto border-t border-white/10 bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo size={56} />
          <p className="max-w-xs text-sm text-muted-foreground">
            {site.kind} in Nawinna, Maharagama. Take away, private karaoke, movie and VIP
            rooms, and birthday parties.
          </p>
          <div className="flex gap-2">
            <SocialLink href={site.social.instagram} label="Instagram">
              <InstagramIcon className="size-5" />
            </SocialLink>
            <SocialLink href={site.social.facebook} label="Facebook">
              <FacebookIcon className="size-5" />
            </SocialLink>
            <SocialLink href={whatsappUrl("Hi! I have a question for The Legends Hut.")} label="WhatsApp">
              <WhatsAppIcon className="size-5" />
            </SocialLink>
          </div>
        </div>

        <div>
          <h2 className="mb-4 text-lg font-bold text-gold">Explore</h2>
          <ul className="grid grid-cols-2 gap-x-4 text-sm md:grid-cols-1">
            {navLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-11 items-center text-foreground/80 hover:text-gold">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="mb-4 text-lg font-bold text-gold">Visit us</h2>
          <ul className="space-y-1 text-sm text-foreground/80">
            <li className="flex items-center gap-3">
              <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
              <a href={site.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-gold">
                {site.address.full}
              </a>
            </li>
            <li className="flex items-center gap-3">
              <Phone className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
              <a href={`tel:${site.phone.tel}`} className="inline-flex min-h-11 items-center hover:text-gold">
                {site.phone.display}
              </a>
            </li>
            <li className="flex items-center gap-3">
              <Mail className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
              <a href={`mailto:${site.email}`} className="inline-flex min-h-11 items-center break-all hover:text-gold">
                {site.email}
              </a>
            </li>
            <li className="flex items-center gap-3">
              <Star className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
              <a href={site.googleReviewUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-gold">
                Review us on Google
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="mb-4 text-lg font-bold text-gold">Opening hours</h2>
          <p className="flex gap-3 text-sm text-foreground/80">
            <Clock className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
            <span className="space-y-1">
              {hoursGroups(hours).map((g) => (
                <span key={g.days} className="block">
                  {g.days}: {g.time}
                </span>
              ))}
            </span>
          </p>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 pb-28 text-sm text-muted-foreground md:pb-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {site.name}, operated by {site.legalName}. {site.tagline}.
          </p>
          <ul className="flex flex-wrap gap-x-5">
            <li><Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-foreground">Privacy Policy</Link></li>
            <li><Link href="/terms" className="inline-flex min-h-11 items-center hover:text-foreground">Terms &amp; Conditions</Link></li>
            <li><Link href="/refund-policy" className="inline-flex min-h-11 items-center hover:text-foreground">Refund Policy</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

function SocialLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="flex size-11 items-center justify-center rounded-full border border-white/15 text-foreground/80 transition-colors hover:border-gold hover:text-gold"
    >
      {children}
    </a>
  );
}
