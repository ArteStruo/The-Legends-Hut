/**
 * Private rooms. PLACEHOLDER content: capacity, rates, features and photos
 * still need to be confirmed by the owner (project plan, open item 2).
 */

export type RoomType = "karaoke" | "movie" | "vip";

export type Room = {
  type: RoomType;
  name: string;
  short: string;
  description: string;
  capacity: string;
  rate: string;
  features: string[];
  image: string;
  placeholder: true;
};

export const rooms: Room[] = [
  {
    type: "karaoke",
    name: "Karaoke Room",
    short: "Grab the mic and sing like a legend.",
    description:
      "A private room with a full karaoke system, a big screen and food served to your table. Ideal for birthdays, office nights and friends who never let go of the mic.",
    capacity: "Up to 15 guests",
    rate: "Rates on request",
    features: ["Karaoke system", "Large screen", "Table service", "Air conditioned"],
    image: "/images/interior-upstairs.jpg",
    placeholder: true,
  },
  {
    type: "movie",
    name: "Movie Room",
    short: "Your own screening, your own menu.",
    description:
      "A private screening room for movie nights, match days and celebrations. Bring your film, we bring the food.",
    capacity: "Up to 12 guests",
    rate: "Rates on request",
    features: ["Projector and screen", "Surround sound", "Table service", "Air conditioned"],
    image: "/images/lanterns.jpg",
    placeholder: true,
  },
  {
    type: "vip",
    name: "VIP Room",
    short: "Quiet, private and all yours.",
    description:
      "A private dining room for family occasions, business dinners and small celebrations, with dedicated service.",
    capacity: "Up to 20 guests",
    rate: "Rates on request",
    features: ["Private dining", "Dedicated service", "Custom menus", "Air conditioned"],
    image: "/images/interior-balcony.jpg",
    placeholder: true,
  },
];

export const roomsByType = new Map(rooms.map((r) => [r.type, r]));

export const bookingDurations = [1, 2, 3, 4] as const;
