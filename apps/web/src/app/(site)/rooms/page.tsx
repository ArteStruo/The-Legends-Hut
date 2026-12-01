import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Check, Tag, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/site/page-hero";
import { rooms } from "@/data/rooms";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Private rooms",
  description:
    "Book a private karaoke room, movie room or VIP room at The Legends Hut, Maharagama. Send a request online and we confirm by email.",
};

export default function RoomsPage() {
  return (
    <>
      <PageHero
        eyebrow="Private rooms"
        title={<>Karaoke, movies <span className="text-gold">&amp;</span> VIP</>}
        intro="Three private rooms for birthdays, team nights and family dinners. Pick a room, send a request, and we'll confirm by email."
        image="/images/interior-upstairs.jpg"
      />

      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <ol className="grid gap-4 rounded-lg border border-white/10 bg-card p-5 text-sm sm:grid-cols-3">
          {[
            ["1", "Send a request", "Choose a room, date, time and headcount."],
            ["2", "We check and confirm", `We check availability and reply by email. Call ${site.phone.display} if it's urgent.`],
            ["3", "Come and enjoy", "No payment up front. Order food on the night."],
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
              className="grid scroll-mt-24 items-center gap-8 lg:grid-cols-2 lg:gap-14"
            >
              <div className={`relative aspect-[4/3] overflow-hidden rounded-lg border border-white/10 ${i % 2 ? "lg:order-2" : ""}`}>
                <Image src={room.image} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
                {room.placeholder && (
                  <span className="absolute top-3 left-3 rounded bg-black/75 px-2 py-1 text-xs text-foreground/80">
                    Photo coming soon
                  </span>
                )}
              </div>
              <div>
                <h2 id={`${room.type}-h`} className="text-5xl font-bold">{room.name}</h2>
                <p className="mt-2 text-xl text-gold">{room.short}</p>
                <p className="mt-4 text-foreground/80">{room.description}</p>
                <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm">
                  <div className="flex items-center gap-2">
                    <Users className="size-4 text-gold" aria-hidden="true" />
                    <dt className="sr-only">Capacity</dt>
                    <dd>{room.capacity}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <Tag className="size-4 text-gold" aria-hidden="true" />
                    <dt className="sr-only">Rate</dt>
                    <dd>{room.rate}</dd>
                  </div>
                </dl>
                <ul className="mt-6 grid grid-cols-2 gap-2 text-sm">
                  {room.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="size-4 text-gold" aria-hidden="true" /> {f}
                    </li>
                  ))}
                </ul>
                <Button asChild size="lg" className="mt-8">
                  <Link href={`/rooms/${room.type}/book`}>Request the {room.name}</Link>
                </Button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
