import type { MetadataRoute } from "next";
import { bookableRooms } from "@/data/rooms";
import { site } from "@/lib/site";

type Freq = "weekly" | "monthly" | "yearly";

/** Public, indexable pages only. Checkout, order tracking and /admin are excluded (see robots.ts). */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-12-03");
  const pages: [string, number, Freq][] = [
    ["", 1, "weekly"],
    ["/menu", 0.9, "weekly"],
    ["/rooms", 0.9, "monthly"],
    ["/parties", 0.8, "monthly"],
    ["/contact", 0.7, "yearly"],
    ["/about", 0.6, "yearly"],
    ["/gallery", 0.5, "monthly"],
    ["/terms", 0.2, "yearly"],
    ["/privacy", 0.2, "yearly"],
    ["/refund-policy", 0.2, "yearly"],
  ];
  return [
    ...pages.map(([path, priority, changeFrequency]) => ({ url: `${site.url}${path}`, lastModified, changeFrequency, priority })),
    ...bookableRooms.map((r) => ({
      url: `${site.url}/rooms/${r.type}/book`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
