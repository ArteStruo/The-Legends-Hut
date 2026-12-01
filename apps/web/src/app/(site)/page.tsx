import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Cake, Clock, MapPin, Phone, ShoppingBag, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow, SectionHeading } from "@/components/site/page-hero";
import { OpenStatus } from "@/components/site/open-status";
import { AddToBasket, ItemPrice } from "@/components/menu/add-to-basket";
import { TagBadges } from "@/components/menu/tag-badges";
import { popularItems } from "@/data/menu";
import { rooms } from "@/data/rooms";
import { site } from "@/lib/site";

export default function HomePage() {
  const featured = popularItems.filter((i) => i.image);
  const more = popularItems.filter((i) => !i.image);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: site.name,
    slogan: site.tagline,
    url: site.url,
    telephone: site.phone.tel,
    email: site.email,
    image: `${site.url}/images/exterior-night.jpg`,
    servesCuisine: ["Sri Lankan", "Chinese", "Grill"],
    priceRange: "Rs. 300 - Rs. 9,650",
    acceptsReservations: true,
    hasMenu: `${site.url}/menu`,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      addressLocality: "Maharagama",
      postalCode: site.address.postalCode,
      addressCountry: "LK",
    },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: site.hours.map((h) => h.day),
      opens: "10:00",
      closes: "02:00",
    },
    sameAs: [site.social.instagram, site.social.facebook],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      {/* Hero */}
      <section className="relative isolate flex min-h-[calc(100svh-4rem)] items-end overflow-hidden sm:min-h-[calc(100svh-4.5rem)]">
        <Image
          src="/images/exterior-night.jpg"
          alt="The Legends Hut lit up at night on Old Kottawa Road"
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover object-[30%_center]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/70 to-background/10" />
        <div className="mx-auto w-full max-w-6xl px-4 pt-40 pb-12 sm:px-6 sm:pb-16">
          <Eyebrow>Family restaurant · Nawinna, Maharagama</Eyebrow>
          <h1 className="mt-4 max-w-4xl text-6xl font-extrabold sm:text-7xl lg:text-8xl">
            Where champions <span className="text-gold">dine</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-foreground/85">
            Devilled bites, sizzling platters, fried rice and fresh mojitos. Order for take
            away, or book a private room for karaoke, movies and birthdays.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/menu">
                <ShoppingBag aria-hidden="true" /> Order for take away
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/rooms">Reserve a room</Link>
            </Button>
          </div>
          <ul className="mt-10 flex flex-col gap-3 text-sm text-foreground/85 sm:flex-row sm:flex-wrap sm:gap-x-8">
            <li className="flex items-center gap-2">
              <Clock className="size-4 text-gold" aria-hidden="true" />
              <OpenStatus />
            </li>
            <li>
              <a href={site.mapsUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-gold">
                <MapPin className="size-4 text-gold" aria-hidden="true" />
                {site.address.full}
              </a>
            </li>
            <li>
              <a href={`tel:${site.phone.tel}`} className="flex items-center gap-2 hover:text-gold">
                <Phone className="size-4 text-gold" aria-hidden="true" />
                {site.phone.display}
              </a>
            </li>
          </ul>
        </div>
      </section>

      {/* Popular dishes */}
      <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <SectionHeading
            eyebrow="House favourites"
            title="Plates that made legends"
            intro="The dishes regulars order again and again. All prices in LKR."
          />
          <Link href="/menu" className="inline-flex min-h-11 items-center gap-2 font-semibold text-gold hover:text-gold-soft">
            Full menu <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((item) => (
            <li key={item.id} className="group flex flex-col overflow-hidden rounded-lg border border-white/10 bg-card">
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image
                  src={item.image!}
                  alt={item.name}
                  fill
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-2xl font-bold">{item.name}</h3>
                  <TagBadges tags={item.tags} />
                </div>
                <div className="mt-auto flex items-center justify-between gap-2">
                  <ItemPrice item={item} />
                  <AddToBasket item={item} />
                </div>
              </div>
            </li>
          ))}
        </ul>

        {more.length > 0 && (
          <ul className="mt-5 grid gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10 md:grid-cols-2">
            {more.map((item) => (
              <li key={item.id} className="flex flex-col gap-3 bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-xl font-bold">{item.name}</h3>
                  <ItemPrice item={item} />
                </div>
                <AddToBasket item={item} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Rooms */}
      <section className="border-y border-white/10 bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <SectionHeading
            eyebrow="Private rooms"
            title="Your room, your rules"
            intro="Karaoke, a private movie night or a quiet VIP dinner. Send a request and our team confirms by email."
          />
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {rooms.map((room) => (
              <li key={room.type}>
                <Link
                  href={`/rooms#${room.type}`}
                  className="group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-lg border border-white/10 p-5"
                >
                  <Image
                    src={room.image}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="-z-20 object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/60 to-transparent" />
                  <p className="flex items-center gap-2 text-sm text-foreground/80">
                    <Users className="size-4 text-gold" aria-hidden="true" /> {room.capacity}
                  </p>
                  <h3 className="mt-2 text-3xl font-bold">{room.name}</h3>
                  <p className="mt-1 text-foreground/80">{room.short}</p>
                  <span className="mt-4 inline-flex items-center gap-2 font-semibold text-gold">
                    Request a booking
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Parties */}
      <section className="relative isolate overflow-hidden">
        <Image src="/images/lanterns.jpg" alt="" fill sizes="100vw" className="-z-20 object-cover" />
        <div className="absolute inset-0 -z-10 bg-black/70" />
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-24 sm:px-6 sm:py-32">
          <Cake className="size-10 text-gold" aria-hidden="true" />
          <h2 className="max-w-2xl text-5xl font-bold sm:text-6xl">
            Birthdays at the <span className="text-gold">Hut</span>
          </h2>
          <p className="max-w-xl text-lg text-foreground/85">
            Kids&apos; parties, milestone birthdays and family get-togethers. Tell us the date and
            the headcount, and we&apos;ll put together food, room and extras.
          </p>
          <Button asChild size="lg">
            <Link href="/parties">Plan a party</Link>
          </Button>
        </div>
      </section>

      {/* Atmosphere */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-2">
        <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-white/10">
          <Image
            src="/images/interior-balcony.jpg"
            alt="Upstairs dining area with pop-art music posters and warm pendant lights"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div>
          <SectionHeading
            eyebrow="The place"
            title="Lantern light and music legends"
            intro="Downstairs, woven lanterns glow over the garden tables. Upstairs, the walls belong to the legends of music. Bring the family, bring the team, stay late. We're open until 2 AM every night."
          />
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link href="/gallery">See the gallery</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/about">Our story</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Visit */}
      <section className="border-t border-white/10 bg-surface">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <SectionHeading eyebrow="Find us" title="Visit the Hut" />
            <dl className="mt-8 space-y-6">
              <div>
                <dt className="font-display text-lg font-bold uppercase text-gold">Address</dt>
                <dd className="mt-1 text-foreground/85">{site.address.full}</dd>
              </div>
              <div>
                <dt className="font-display text-lg font-bold uppercase text-gold">Hours</dt>
                <dd className="mt-1 text-foreground/85">Monday to Sunday, 10 AM to 2 AM</dd>
              </div>
              <div>
                <dt className="font-display text-lg font-bold uppercase text-gold">Call or WhatsApp</dt>
                <dd className="mt-1">
                  <a href={`tel:${site.phone.tel}`} className="text-foreground/85 hover:text-gold">{site.phone.display}</a>
                </dd>
              </div>
            </dl>
            <Button asChild variant="outline" className="mt-8">
              <a href={site.mapsUrl} target="_blank" rel="noopener noreferrer">
                <MapPin aria-hidden="true" /> Get directions
              </a>
            </Button>
          </div>
          <div className="relative min-h-80 overflow-hidden rounded-lg border border-white/10">
            <iframe
              title="Map showing The Legends Hut on Old Kottawa Road, Maharagama"
              src={site.mapsEmbedUrl}
              className="absolute inset-0 size-full grayscale invert-[0.9] hue-rotate-180"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>
    </>
  );
}
