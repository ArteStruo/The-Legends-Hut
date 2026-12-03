import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { Flame, Music, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero, SectionHeading } from "@/components/site/page-hero";

export const metadata: Metadata = pageMetadata({
  title: "About Us: More Than a Restaurant",
  description:
    "A place built for legends: lantern-lit garden tables, a wall of music icons and food made to share. The story behind The Legends Hut, Nawinna, Maharagama.",
  path: "/about",
});

const PILLARS = [
  {
    icon: Trophy,
    title: "Dine like a champion",
    text: "Whoever walks in is treated as the legend they are. From your first order to the last plate, you should feel like a champion dining in.",
  },
  {
    icon: Music,
    title: "Relax and enjoy",
    text: "Sing in the Karaoke Hut, take over the VIP Room, or settle in under the lanterns with the people who matter. Stay as long as the night goes.",
  },
  {
    icon: Flame,
    title: "Food that goes further",
    text: "Sizzling platters that arrive still crackling, BBQ straight off the grill, devilled dishes, fried rice, biriyani and fresh mojitos, made to share.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        title={<>More than a <span className="text-gold">restaurant</span></>}
        intro="The Legends Hut is a place made for legends: somewhere to relax, celebrate and feel like a champion. The food is only the start."
        image="/images/interior-balcony.jpg"
      />

      <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2">
        <div className="space-y-5 text-lg text-foreground/85">
          <SectionHeading title="A place for legends" />
          <p>
            Legends are real. They&apos;re the people who walk through our door: families,
            friends, teams and regulars who deserve a night that feels like their own.
          </p>
          <p>
            We built The Legends Hut for them. It&apos;s more than a restaurant and more than food:
            a place to come and relax, to enjoy yourself, and to feel like a champion while you
            dine. That&apos;s what &ldquo;Where Champions Dine&rdquo; means to us.
          </p>
          <p>
            The walls upstairs belong to the legends of music. The lanterns downstairs glow over
            the garden tables. And the kitchen keeps the sizzling platters and the BBQ coming.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="relative col-span-2 aspect-[16/10] overflow-hidden rounded-lg border border-white/10">
            <Image
              src="/images/lanterns.jpg"
              alt="Lanterns over the ground-floor dining area"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="relative aspect-square overflow-hidden rounded-lg border border-white/10">
            <Image src="/images/food-trio.jpg" alt="Three bites served together on a tray" fill sizes="25vw" className="object-cover" />
          </div>
          <div className="relative aspect-square overflow-hidden rounded-lg border border-white/10">
            <Image src="/images/devilled-cashew.jpg" alt="Devilled cashew nuts" fill sizes="25vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="border-y border-white/10 bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="max-w-4xl font-display text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.08] font-semibold uppercase">
            It goes beyond <span className="text-gold">just food</span>.
          </p>
          <ul className="mt-12 grid gap-10 md:grid-cols-3">
            {PILLARS.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <span className="flex size-12 items-center justify-center rounded-full border border-gold/50 text-gold">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h2 className="mt-4 text-2xl font-bold">{title}</h2>
                <p className="mt-2 text-foreground/80">{text}</p>
              </li>
            ))}
          </ul>
          <div className="mt-12 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/menu">See the menu</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/rooms">Explore the rooms</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
