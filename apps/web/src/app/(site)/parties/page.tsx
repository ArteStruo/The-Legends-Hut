import type { Metadata } from "next";
import Image from "next/image";
import { Cake, Music, Utensils } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { PartyEnquiryForm } from "@/components/parties/party-enquiry-form";

export const metadata: Metadata = {
  title: "Birthday parties",
  description:
    "Host a birthday or celebration at The Legends Hut, Maharagama. Private rooms, karaoke, platters and party food. Send us an enquiry.",
};

const PERKS = [
  { icon: Cake, title: "Birthdays of every size", text: "From kids' parties to milestone birthdays and family celebrations." },
  { icon: Music, title: "Karaoke and movie rooms", text: "Add a private room so the party can sing, watch and stay late." },
  { icon: Utensils, title: "Food for the crowd", text: "Platters, rice, bites and mojitos, planned around your headcount." },
];

export default function PartiesPage() {
  return (
    <>
      <PageHero
        title={<>Party at the <span className="text-gold">Hut</span></>}
        intro="Tell us what you're celebrating, and we'll put together the room, the food and the extras. Packages are tailored for each party."
        image="/images/lanterns.jpg"
      />
      <section className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h2 className="text-4xl font-bold">How it works</h2>
          <ul className="mt-8 space-y-7">
            {PERKS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-gold/50 text-gold">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-2xl font-bold">{title}</h3>
                  <p className="text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-10 border-l-2 border-gold pl-4 text-foreground/80">
            Send the form and our team will get back to you with options and pricing. There&apos;s no
            commitment until you confirm.
          </p>
          <div className="mt-10 grid grid-cols-2 gap-3">
            <div className="relative aspect-[4/5] overflow-hidden rounded-lg border border-white/10">
              <Image src="/images/food-trio.jpg" alt="Three bites served together on a tray" fill sizes="(min-width: 1024px) 20vw, 50vw" className="object-cover" />
            </div>
            <div className="relative aspect-[4/5] overflow-hidden rounded-lg border border-white/10">
              <Image src="/images/interior-balcony.jpg" alt="Upstairs seating beside the music poster wall" fill sizes="(min-width: 1024px) 20vw, 50vw" className="object-cover" />
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-white/10 bg-card p-5 sm:p-8">
          <h2 className="mb-6 text-3xl font-bold">Party enquiry</h2>
          <PartyEnquiryForm />
        </div>
      </section>
    </>
  );
}
