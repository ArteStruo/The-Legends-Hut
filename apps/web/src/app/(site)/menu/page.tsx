import type { Metadata } from "next";
import { Bike, Clock, ShoppingBag } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { MenuBrowser } from "@/components/menu/menu-browser";
import { getMenu, getSettings } from "@/lib/data";

export const metadata: Metadata = {
  title: "Menu",
  description:
    "The Legends Hut menu: soups, devilled dishes, fried rice, biriyani, grills, sizzling platters, desserts, mojitos and fresh juice. Order online for take away.",
};

export default async function MenuPage() {
  const [menu, settings] = await Promise.all([getMenu(), getSettings()]);
  return (
    <>
      <PageHero
        title={<>The <span className="text-gold">menu</span></>}
        intro="Pick your dishes, check out in a minute, and collect from the Hut. Pay when you pick up."
        image="/images/batter-fried-cashew.jpg"
      >
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-foreground/85">
          <li className="flex items-center gap-2">
            <ShoppingBag className="size-4 text-gold" aria-hidden="true" /> Take away, pay at pickup
          </li>
          <li className="flex items-center gap-2">
            <Clock className="size-4 text-gold" aria-hidden="true" /> Ready in about {settings.pickupEstimate}
          </li>
          {!settings.deliveryEnabled && (
            <li className="flex items-center gap-2">
              <Bike className="size-4 text-gold" aria-hidden="true" /> Delivery coming soon
            </li>
          )}
        </ul>
      </PageHero>
      <MenuBrowser sections={menu} />
    </>
  );
}
