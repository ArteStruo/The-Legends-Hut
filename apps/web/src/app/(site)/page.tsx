import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Cake, Clock, MapPin, ShoppingBag, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/site/page-hero";
import { VisitSection } from "@/components/site/visit-section";
import { WordHighlight } from "@/components/site/word-highlight";
import { OpenStatus } from "@/components/site/open-status";
import { AddToBasket, ItemPrice } from "@/components/menu/add-to-basket";
import { TagBadges } from "@/components/menu/tag-badges";
import { getMenu, getRooms, getSettings } from "@/lib/data";
import { site } from "@/lib/site";
import { formatLKR } from "@/lib/format";
import { RoomTag } from "@/components/rooms/room-tag";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

export default async function HomePage() {
  const [menu, rooms, settings] = await Promise.all([getMenu(), getRooms(), getSettings()]);
  const popularItems = menu.flatMap((s) => s.categories.flatMap((c) => c.items)).filter((i) => i.popular);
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
    image: `${site.url}/images/exterior-closeup.jpg`,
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
    openingHoursSpecification: settings.hours.map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: h.day,
      opens: h.open,
      closes: h.close,
    })),
    sameAs: [site.social.instagram, site.social.facebook],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      {/* Hero: enters once on load */}
      <section
        data-hero
        className="relative isolate flex min-h-[calc(100svh-4rem)] items-end overflow-hidden sm:min-h-[calc(100svh-4.5rem)]"
      >
        <Image
          src="/images/exterior-closeup.jpg"
          alt="The Legends Hut lit up at night on Old Kottawa Road"
          fill
          priority
          sizes="100vw"
          className="enter-photo -z-20 object-cover object-[30%_center]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/75 to-background/10" />
        <div className="mx-auto w-full max-w-6xl px-4 pt-48 pb-12 sm:px-6 sm:pb-16">
          <h1 className="enter max-w-4xl text-[clamp(3rem,8.5vw,6.5rem)] font-extrabold">
            Family & BYOB restaurant on <span className="text-gold">Old Kottawa Road</span>
          </h1>
          <p className="enter mt-3 font-display text-2xl font-semibold tracking-wide uppercase sm:text-3xl" style={delay(80)}>
            Where champions dine
          </p>
          <p className="enter mt-5 max-w-xl text-lg text-foreground/85" style={delay(160)}>
            Devilled bites, sizzling platters, fried rice and fresh mojitos. Order for take
            away, or book a private room for karaoke, movies and birthdays.
          </p>
          <div className="enter mt-8 flex flex-col gap-3 sm:flex-row" style={delay(240)}>
            <Button asChild size="lg">
              <Link href="/menu" data-hero-action>
                <ShoppingBag aria-hidden="true" /> Order for take away
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/rooms">Reserve a room</Link>
            </Button>
          </div>
          <ul
            className="enter mt-6 flex flex-col text-sm text-foreground/85 sm:flex-row sm:flex-wrap sm:gap-x-8"
            style={delay(320)}
          >
            <li className="flex min-h-11 items-center gap-2">
              <Clock className="size-4 text-gold" aria-hidden="true" />
              <OpenStatus />
            </li>
            <li>
              <a href="#visit" className="flex min-h-11 items-center gap-2 hover:text-gold">
                <MapPin className="size-4 text-gold" aria-hidden="true" />
                {site.address.full}
              </a>
            </li>
          </ul>
        </div>
      </section>

      <VisitSection hours={settings.hours} />

      {/* Popular dishes */}
      <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <SectionHeading
            title="Plates that made legends"
            intro="The dishes regulars order again and again. All prices in LKR."
          />
          <Link
            href="/menu"
            className="group inline-flex min-h-11 items-center gap-2 font-semibold text-gold hover:text-gold-soft"
          >
            Full menu
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-[3px]" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid gap-3 sm:gap-5 lg:grid-cols-[1.2fr_1fr]">
          <ul className="grid grid-cols-2 gap-3 sm:gap-5">
            {featured.map((item) => (
              <li
                key={item.id}
                className="card-lift group flex flex-col overflow-hidden rounded-lg border border-white/10 bg-card"
              >
                <div className="relative aspect-square overflow-hidden sm:aspect-[4/5]">
                  <Image
                    src={item.image!}
                    alt={item.name}
                    fill
                    sizes="(min-width: 1024px) 30vw, 50vw"
                    className="photo-zoom object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
                  <h3 className="text-xl font-bold sm:text-2xl">{item.name}</h3>
                  <ItemPrice item={item} />
                  <div className="mt-auto pt-2">
                    <AddToBasket item={item} />
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {more.length > 0 && (
            <ul className="divide-y divide-white/10 rounded-lg border border-white/10 bg-card px-4 sm:px-5">
              {more.map((item) => (
                <li key={item.id} className="flex items-start gap-3 py-4">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold sm:text-xl">
                      {item.name} <TagBadges tags={item.tags} />
                    </h3>
                    <ItemPrice item={item} />
                    {item.variants && <AddToBasket item={item} className="mt-2 justify-between" />}
                  </div>
                  {!item.variants && <AddToBasket item={item} className="shrink-0" />}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Rooms */}
      <section className="border-y border-white/10 bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <SectionHeading
            title="Your room, your rules"
            intro="Karaoke, a private movie night or a VIP dinner. No room charge: your food and drinks cover the room."
          />
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {rooms.map((room) => (
              <li key={room.type}>
                <Link
                  href={room.comingSoon ? `/rooms#${room.type}` : `/rooms/${room.type}/book`}
                  className="card-lift group relative isolate flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-lg border border-white/10 p-5 md:aspect-[4/5]"
                >
                  <Image
                    src={room.image}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    unoptimized={room.image.endsWith(".svg")}
                    className="photo-zoom -z-20 object-cover"
                  />
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/60 to-transparent" />
                  {room.tag && <RoomTag className="absolute top-4 left-4">{room.tag}</RoomTag>}
                  <p className="flex items-center gap-2 text-sm text-foreground/85">
                    <Users className="size-4 text-gold" aria-hidden="true" /> {room.capacity}
                  </p>
                  <h3 className="mt-2 text-3xl font-bold">{room.name}</h3>
                  <p className="mt-1 text-foreground/85">
                    {formatLKR(room.pricing.minimumBill)} minimum bill · {room.pricing.includedHours} hours
                  </p>
                  <span className="mt-3 inline-flex items-center gap-2 font-semibold text-gold">
                    {room.comingSoon ? "See what's coming" : "Request a booking"}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-[3px]" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* The place: the page's one scroll moment */}
      <section aria-labelledby="place-h" className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6 sm:py-32">
        <h2 id="place-h" className="text-4xl font-bold sm:text-5xl">
          The place
        </h2>
        <WordHighlight
          className="mt-8 max-w-5xl font-display text-[clamp(2rem,4.6vw,3.75rem)] leading-[1.08] font-semibold uppercase"
          text="Downstairs, woven lanterns glow over the garden tables. Upstairs, the walls belong to the legends of music. Bring the family, bring the team, and stay late: we're open until late night every night."
        />
        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/gallery">See the gallery</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/about">Read our story</Link>
          </Button>
        </div>
      </section>

      {/* Parties */}
      <section className="relative isolate overflow-hidden border-t border-white/10">
        <Image src="/images/food-trio.jpg" alt="" fill sizes="100vw" className="-z-20 object-cover" />
        <div className="absolute inset-0 -z-10 bg-black/75" />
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
    </>
  );
}
