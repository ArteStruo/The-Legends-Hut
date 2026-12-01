import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHero, SectionHeading } from "@/components/site/page-hero";

export const metadata: Metadata = {
  title: "About",
  description: "The Legends Hut is a family restaurant in Nawinna, Maharagama. Where champions dine.",
};

// TODO: replace with the owner's own story (founding year, the people behind it).
export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="Our story"
        title={<>Where champions <span className="text-gold">dine</span></>}
        intro="A family restaurant on Old Kottawa Road, built for long dinners, loud birthdays and late nights."
        image="/images/interior-balcony.jpg"
      />
      <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2">
        <div className="space-y-5 text-lg text-foreground/85">
          <SectionHeading title="Made for everyone's legends" />
          <p>
            The Legends Hut started with a simple idea: a place where the whole family can eat
            well, celebrate together and feel like champions.
          </p>
          <p>
            The kitchen cooks Sri Lankan favourites and grill-house classics, from devilled
            dishes and biriyani to sizzling platters and fresh mojitos. Upstairs, the walls
            celebrate the music legends; downstairs, the lanterns glow over the garden tables.
          </p>
          <p>
            Come for a quick take away, stay for karaoke, or book a private room for the people
            who matter. We&apos;re open every day until 2 AM.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild><Link href="/menu">See the menu</Link></Button>
            <Button asChild variant="outline"><Link href="/contact">Find us</Link></Button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="relative col-span-2 aspect-[16/10] overflow-hidden rounded-lg border border-white/10">
            <Image src="/images/lanterns.jpg" alt="Lanterns over the ground-floor dining area" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="relative aspect-square overflow-hidden rounded-lg border border-white/10">
            <Image src="/images/devilled-cashew.jpg" alt="Devilled cashew nuts" fill sizes="25vw" className="object-cover" />
          </div>
          <div className="relative aspect-square overflow-hidden rounded-lg border border-white/10">
            <Image src="/images/garden-salad.jpg" alt="Creamy vegetable salad" fill sizes="25vw" className="object-cover" />
          </div>
        </div>
      </section>
    </>
  );
}
