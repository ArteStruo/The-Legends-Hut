import type { Metadata } from "next";
import type { DayHours } from "@/lib/api-types";
import type { MenuSection } from "@/data/menu";
import type { Room } from "@/data/rooms";
import { site } from "@/lib/site";

/**
 * SEO helpers: per-page metadata (canonical URL, social previews) and the
 * Schema.org JSON-LD that Google, AI Overviews and assistants read.
 * Only verified facts go in here: if something is unconfirmed, leave it out.
 */

export const RESTAURANT_ID = `${site.url}/#restaurant`;
const WEBSITE_ID = `${site.url}/#website`;

/**
 * Metadata for one page. Next merges metadata shallowly, so each page repeats
 * the shared Open Graph fields; the share image comes from app/opengraph-image.jpg.
 */
export function pageMetadata({
  title,
  description,
  path,
  absoluteTitle,
  noIndex,
}: {
  /** Page title; " | The Legends Hut" is added unless absoluteTitle is set. */
  title: string;
  description: string;
  /** Path starting with "/", used for the canonical URL. */
  path: string;
  absoluteTitle?: boolean;
  noIndex?: boolean;
}): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${site.name}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "en_LK",
      url: path,
      title: fullTitle,
      description,
    },
    twitter: { card: "summary_large_image", title: fullTitle, description },
    ...(noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** The restaurant itself: name, address, hours, contact and amenities. */
export function restaurantJsonLd(hours: DayHours[]) {
  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "@id": RESTAURANT_ID,
    name: site.name,
    alternateName: "Legends Hut",
    slogan: site.tagline,
    description:
      "A family and BYOB restaurant in Nawinna, Maharagama, open until 2 AM on weekends. Lantern-lit garden tables, a music legends wall upstairs, private air-conditioned karaoke and VIP rooms, birthday parties and online take away. Sri Lankan and Chinese favourites, BBQ, sizzling platters and mojitos, with no corkage charge and free parking.",
    url: site.url,
    telephone: site.phone.tel,
    email: site.email,
    logo: `${site.url}/images/logo.jpg`,
    image: [
      `${site.url}/images/exterior-closeup.jpg`,
      `${site.url}/images/exterior-night.jpg`,
      `${site.url}/images/lanterns.jpg`,
      `${site.url}/images/food-trio.jpg`,
    ],
    servesCuisine: ["Sri Lankan", "Chinese", "Grill", "BBQ"],
    priceRange: "Rs 300 - Rs 9,650",
    currenciesAccepted: "LKR",
    paymentAccepted: "Cash, Credit Card, Debit Card",
    acceptsReservations: true,
    hasMenu: `${site.url}/menu`,
    hasMap: site.mapsUrl,
    geo: { "@type": "GeoCoordinates", latitude: site.geo.latitude, longitude: site.geo.longitude },
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      addressLocality: "Maharagama",
      addressRegion: "Western Province",
      postalCode: site.address.postalCode,
      addressCountry: "LK",
    },
    areaServed: ["Maharagama", "Nawinna", "Kottawa", "Pannipitiya"].map((name) => ({ "@type": "Place", name })),
    openingHoursSpecification: hours.map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${h.day}`,
      opens: h.open,
      closes: h.close,
    })),
    amenityFeature: [
      "Free parking",
      "Bring your own bottle (no corkage charge)",
      "Family and kid friendly",
      "Private karaoke room",
      "Private VIP dining room",
      "Air-conditioned private rooms",
      "Upstairs and balcony seating",
      "Garden seating",
    ].map((name) => ({ "@type": "LocationFeatureSpecification", name, value: true })),
    sameAs: [site.social.instagram, site.social.facebook],
    parentOrganization: { "@type": "Organization", name: site.legalName },
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: site.name,
    url: site.url,
    inLanguage: "en-LK",
    publisher: { "@id": RESTAURANT_ID },
  };
}

/** The full menu with LKR prices, so search engines can answer "how much is…". */
export function menuJsonLd(menu: MenuSection[]) {
  return {
    "@context": "https://schema.org",
    "@type": "Menu",
    "@id": `${site.url}/menu#menu`,
    name: `${site.name} menu`,
    url: `${site.url}/menu`,
    inLanguage: "en",
    hasMenuSection: menu.flatMap((section) =>
      section.categories.map((category) => ({
        "@type": "MenuSection",
        name: category.name,
        hasMenuItem: category.items
          .filter((item) => item.price != null || item.variants?.length)
          .map((item) => ({
            "@type": "MenuItem",
            name: item.name,
            ...(item.description ? { description: item.description } : {}),
            ...(item.tags?.includes("veg") ? { suitableForDiet: "https://schema.org/VegetarianDiet" } : {}),
            offers: (item.variants?.length ? item.variants : [{ label: undefined, price: item.price! }]).map((v) => ({
              "@type": "Offer",
              ...(v.label ? { name: v.label } : {}),
              price: v.price,
              priceCurrency: "LKR",
            })),
          })),
      })),
    ),
  };
}

/** Each bookable room as a service of the restaurant, with its minimum bill. */
export function roomsJsonLd(rooms: Room[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Private rooms at ${site.name}`,
    itemListElement: rooms.map((room, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Service",
        name: `${room.name} at ${site.name}`,
        serviceType: room.type === "karaoke" ? "Private karaoke room" : room.type === "movie" ? "Private movie room" : "Private dining room",
        description: `${room.description} ${room.capacity}.`,
        provider: { "@id": RESTAURANT_ID },
        areaServed: "Maharagama",
        url: `${site.url}/rooms#${room.type}`,
        ...(room.comingSoon
          ? {}
          : {
              offers: {
                "@type": "Offer",
                description: `Minimum bill of Rs ${room.pricing.minimumBill.toLocaleString("en-LK")} spent on food and drinks, covering ${room.pricing.includedHours} hours. Extra hours Rs ${room.pricing.extraHourRate.toLocaleString("en-LK")} each. No room charge.`,
                price: room.pricing.minimumBill,
                priceCurrency: "LKR",
              },
            }),
      },
    })),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "" }, ...items].map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${site.url}${item.path}`,
    })),
  };
}

export type Faq = { q: string; a: string };

export function faqJsonLd(faqs: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}
