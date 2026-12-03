import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { Check, Clock, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/site/page-hero";
import { RoomRates } from "@/components/rooms/room-rates";
import { RoomTag } from "@/components/rooms/room-tag";
import { getRooms, getSettings } from "@/lib/data";
import { site } from "@/lib/site";
import { JsonLd } from "@/components/site/json-ld";
import { FaqSection } from "@/components/site/faq-section";
import { breadcrumbJsonLd, roomsJsonLd } from "@/lib/seo";
import { roomFaqs } from "@/lib/faqs";

export const metadata: Metadata = pageMetadata({
  title: "Private Karaoke & VIP Rooms in Maharagama",
  description:
    "Grab the mic or take over the VIP Room. Private, air-conditioned rooms in Maharagama with no room charge: your food and drinks cover it. BYOB, free parking.",
  path: "/rooms",
});

export default async function RoomsPage() {
  const [rooms, settings] = await Promise.all([getRooms(), getSettings()]);
  return (
    <>
      <JsonLd data={[roomsJsonLd(rooms), breadcrumbJsonLd([{ name: "Private rooms", path: "/rooms" }])]} />
      <PageHero
        title={<>Karaoke, movies <span className="text-gold">&amp;</span> VIP</>}
        intro="Private, air-conditioned karaoke and VIP rooms in Maharagama for birthdays, team nights and family dinners. No room charge: your food and drinks cover the room, and you can bring your own bottle. Send a request and we'll confirm by email."
      />

      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <ol className="grid gap-4 rounded-lg border border-white/10 bg-card p-5 text-sm sm:grid-cols-3">
          {[
            ["1", "Send a request", "Choose a room, date, time and headcount."],
            ["2", "We check and confirm", `We check availability and reply by email. Call ${site.phone.display} if it's urgent.`],
            ["3", "Come and enjoy", "No payment up front. What you eat and drink counts towards the room's minimum bill."],
          ].map(([n, t, d]) => (
            <li key={n} className="flex gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-gold font-bold text-gold">{n}</span>
              <span>
                <span className="block font-semibold">{t}</span>
                <span className="text-muted-foreground">{d}</span>
              </span>
            </li>
          ))}
        </ol>

        <div className="mt-16 space-y-20">
          {rooms.map((room, i) => (
            <article
              key={room.type}
              id={room.type}
              aria-labelledby={`${room.type}-h`}
              className="grid scroll-mt-24 items-start gap-8 lg:grid-cols-2 lg:gap-14"
            >
              <div className={i % 2 ? "lg:order-2" : undefined}>
                <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-white/10">
                  <Image
                    src={room.image}
                    alt={`${room.name} at The Legends Hut, Maharagama`}
                    fill
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    unoptimized={room.image.endsWith(".svg")}
                    className="object-cover"
                  />
                  {room.tag && <RoomTag className="absolute top-4 left-4">{room.tag}</RoomTag>}
                </div>
                <RoomRates room={room} happyHours={settings.happyHours} className="mt-5" />
              </div>
              <div>
                <h2 id={`${room.type}-h`} className="text-5xl font-bold">{room.name}</h2>
                <p className="mt-2 text-xl text-gold">{room.short}</p>
                <p className="mt-4 text-foreground/80">{room.description}</p>
                <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-base">
                  <div className="flex items-center gap-2">
                    <Users className="size-4 text-gold" aria-hidden="true" />
                    <dt className="sr-only">Capacity</dt>
                    <dd>{room.capacity}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="size-4 text-gold" aria-hidden="true" />
                    <dt className="sr-only">Time included</dt>
                    <dd>{room.pricing.includedHours} hours included</dd>
                  </div>
                </dl>
                <ul className="mt-6 grid grid-cols-2 gap-2 text-base">
                  {room.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="size-4 text-gold" aria-hidden="true" /> {f}
                    </li>
                  ))}
                </ul>
                {room.comingSoon ? (
                  <p className="mt-8 inline-flex min-h-12 items-center rounded-md border border-gold/50 px-5 font-semibold text-gold">
                    Opening soon. Bookings open when the room is ready.
                  </p>
                ) : (
                  <Button asChild size="lg" className="mt-8">
                    <Link href={`/rooms/${room.type}/book`}>Request the {room.name}</Link>
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
      <FaqSection
        title="Room questions"
        intro="Prices, happy hours and what to expect when you book a private room."
        faqs={roomFaqs(settings, rooms)}
        className="pt-0 sm:pt-0"
      />
    </>
  );
}
