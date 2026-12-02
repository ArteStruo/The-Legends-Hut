import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { menu as staticMenu, type MenuSection } from "@/data/menu";
import { rooms as staticRooms, type Room } from "@/data/rooms";
import { happyHours as staticHappyHours } from "@/data/settings";
import { site } from "@/lib/site";
import type { ApiRoom, SiteSettings } from "@/lib/api-types";

/**
 * Public data for the website, read from the API on the server and cached.
 * Staff changes refresh it at once (the API calls /revalidate with these tags);
 * otherwise it refreshes every few minutes. If the API can't be reached, the
 * site falls back to the data files it shipped with, so pages never break.
 */

const API = process.env.API_URL ?? "http://localhost:4000";

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const FALLBACK_SETTINGS: SiteSettings = {
  hours: site.hours.map((h) => ({ ...h })),
  happyHours: staticHappyHours,
  orderingEnabled: site.features.onlineOrdering,
  deliveryEnabled: site.features.delivery,
  onlinePaymentEnabled: site.features.onlinePayment,
  pickupEstimate: site.pickupEstimate,
  bookingExpiryHours: 24,
};

export async function getMenu(): Promise<MenuSection[]> {
  "use cache";
  cacheTag("menu");
  cacheLife("minutes");
  return (await get<MenuSection[]>("/menu")) ?? staticMenu;
}

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag("settings");
  cacheLife("minutes");
  return (await get<SiteSettings>("/settings")) ?? FALLBACK_SETTINGS;
}

export function toRoom(r: ApiRoom): Room {
  return {
    type: r.slug,
    name: r.name,
    tag: r.tag ?? undefined,
    comingSoon: r.comingSoon || r.status === "MAINTENANCE",
    short: r.short,
    description: r.description,
    capacity: r.capacity,
    features: r.features,
    image: r.image,
    pricing: {
      minimumBill: r.minimumBill,
      includedHours: r.includedHours,
      extraHourRate: r.extraHourRate,
      happyHourMinimumBill: r.happyHourMinimumBill,
    },
    placeholder: true,
  };
}

export async function getRooms(): Promise<Room[]> {
  "use cache";
  cacheTag("rooms");
  cacheLife("minutes");
  const rows = await get<ApiRoom[]>("/rooms");
  return rows ? rows.map(toRoom) : staticRooms;
}
