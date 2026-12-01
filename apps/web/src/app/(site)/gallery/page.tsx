import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-hero";
import { GalleryGrid } from "@/components/gallery/gallery-grid";
import { InstagramIcon } from "@/components/site/brand-icons";
import { Button } from "@/components/ui/button";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Food, lanterns and music legends: photos from The Legends Hut in Nawinna, Maharagama.",
};

export default function GalleryPage() {
  return (
    <>
      <PageHero eyebrow="Gallery" title={<>Inside the <span className="text-gold">Hut</span></>} intro="The food, the lanterns and the legends on the walls." />
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <GalleryGrid />
        <div className="mt-12 flex flex-col items-center gap-4 text-center">
          <p className="text-muted-foreground">More photos and specials on Instagram.</p>
          <Button asChild variant="outline">
            <a href={site.social.instagram} target="_blank" rel="noopener noreferrer">
              <InstagramIcon className="size-4" /> @the.legends.hut
            </a>
          </Button>
        </div>
      </section>
    </>
  );
}
