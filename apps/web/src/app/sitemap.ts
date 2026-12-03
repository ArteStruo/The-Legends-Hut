import type { MetadataRoute } from "next";
import { rooms } from "@/data/rooms";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/menu", "/rooms", "/parties", "/gallery", "/about", "/contact", "/privacy", "/terms", "/refund-policy"];
  return [
    ...paths.map((p) => ({ url: `${site.url}${p}` })),
    ...rooms.map((r) => ({ url: `${site.url}/rooms/${r.type}/book` })),
  ];
}
