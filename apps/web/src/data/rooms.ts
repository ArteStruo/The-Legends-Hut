/**
 * Private rooms. Rates confirmed by the owner (Dec 2026). Capacity, features
 * and photos are still placeholders to confirm.
 *
 * Rooms have no separate room charge: using a room requires a minimum food and
 * drink bill, which covers a set number of hours. Extra hours are charged per hour.
 */

export type RoomType = "karaoke" | "movie" | "vip";

export type RoomPricing = {
  /** Minimum food and drink bill to use the room (LKR). */
  minimumBill: number;
  /** Hours covered by the minimum bill. */
  includedHours: number;
  /** Charge for each hour past the included hours (LKR). */
  extraHourRate: number;
  /** Minimum bill during happy hours (LKR). Times are set by admins. */
  happyHourMinimumBill: number;
};

export type Room = {
  type: RoomType;
  name: string;
  /** Short label shown on the room's photo, e.g. "Opening soon". */
  tag?: string;
  /** Not taking bookings yet. */
  comingSoon?: boolean;
  short: string;
  description: string;
  capacity: string;
  pricing: RoomPricing;
  features: string[];
  image: string;
  placeholder: true;
};

export const rooms: Room[] = [
  {
    type: "karaoke",
    name: "Karaoke Hut",
    short: "Grab the mic and sing like a legend.",
    description:
      "A private room with a full karaoke system, a big screen and food served to your table. Ideal for birthdays, office nights and friends who never let go of the mic.",
    capacity: "Up to 10-15 guests",
    pricing: { minimumBill: 10000, includedHours: 5, extraHourRate: 1500, happyHourMinimumBill: 5000 },
    features: ["Karaoke system", "Large screen", "Table service", "Air conditioned"],
    image: "/images/interior-upstairs.jpg",
    placeholder: true,
  },
  {
    type: "movie",
    name: "Movie Hut",
    tag: "Opening soon",
    comingSoon: true,
    short: "Your own screening, your own menu.",
    description:
      "A private screening room for movie nights, match days and celebrations. Bring your film, we bring the food.",
    capacity: "Up to 12-15 guests",
    pricing: { minimumBill: 6000, includedHours: 3, extraHourRate: 1500, happyHourMinimumBill: 4000 },
    features: ["Projector and screen", "Surround sound", "Table service", "Air conditioned"],
    // Generated illustration until the room is finished and photographed.
    image: "/images/movie-hut-placeholder.svg",
    placeholder: true,
  },
  {
    type: "vip",
    name: "VIP Room",
    short: "Quiet, private and all yours.",
    description:
      "A private dining room for family occasions, business dinners and small celebrations, with dedicated service.",
    capacity: "Up to 15-20 guests",
    pricing: { minimumBill: 20000, includedHours: 5, extraHourRate: 1500, happyHourMinimumBill: 10000 },
    features: ["Private dining", "Dedicated service", "Custom menus", "Air conditioned"],
    image: "/images/VipRoom.jpg",
    placeholder: true,
  },
];

export const roomsByType = new Map(rooms.map((r) => [r.type, r]));

export const bookableRooms = rooms.filter((r) => !r.comingSoon);

/** Booking lengths offered for a room: from 1 hour up to 3 hours past the included time. */
export function bookingDurations(room: Room) {
  return Array.from({ length: room.pricing.includedHours + 3 }, (_, i) => i + 1);
}

/** Extra-hour charge for a booking length. */
export function extraHoursCharge(room: Room, hours: number) {
  const extra = Math.max(0, hours - room.pricing.includedHours);
  return { extra, charge: extra * room.pricing.extraHourRate };
}
