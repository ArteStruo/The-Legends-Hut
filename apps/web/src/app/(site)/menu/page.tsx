import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Bike, Clock, ShoppingBag } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { MenuBrowser } from "@/components/menu/menu-browser";
import { getMenu, getSettings } from "@/lib/data";
import { JsonLd } from "@/components/site/json-ld";
import { breadcrumbJsonLd, menuJsonLd } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Menu & Prices: Take Away in Maharagama",
  description:
    "Sizzling platters that arrive still crackling, devilled cashews, Mongolian rice and mojitos. See every dish and LKR price, order online, collect in Maharagama.",
  path: "/menu",
});

export default async function MenuPage() {
  const [menu, settings] = await Promise.all([getMenu(), getSettings()]);
  return (
    <>
      <JsonLd data={[menuJsonLd(menu), breadcrumbJsonLd([{ name: "Menu", path: "/menu" }])]} />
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
