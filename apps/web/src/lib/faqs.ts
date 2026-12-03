import type { SiteSettings } from "@/lib/api-types";
import type { Room } from "@/data/rooms";
import { hoursGroups } from "@/lib/hours";
import { formatLKR, formatTime } from "@/lib/format";
import type { Faq } from "@/lib/seo";
import { site } from "@/lib/site";

/**
 * Questions people actually type into Google about a place like this.
 * Every answer must stay true: hours and prices come from the dashboard
 * settings; the venue facts were confirmed by the owner (Dec 2026).
 */

function hoursSentence(settings: SiteSettings) {
  return hoursGroups(settings.hours)
    .map((g) => `${g.days}, ${g.time}`)
    .join("; ");
}

function roomLine(r: Room) {
  return `the ${r.name} has a ${formatLKR(r.pricing.minimumBill)} minimum bill covering ${r.pricing.includedHours} hours`;
}

export function homeFaqs(settings: SiteSettings, rooms: Room[]): Faq[] {
  const bookable = rooms.filter((r) => !r.comingSoon);
  return [
    {
      q: "Where is The Legends Hut?",
      a: `You'll find us under the glowing round sign at ${site.address.street}, Nawinna, Maharagama ${site.address.postalCode}. Free parking is available for guests.`,
    },
    {
      q: "What time is The Legends Hut open?",
      a: `We are open every day: ${hoursSentence(settings)}.`,
    },
    {
      q: "Is The Legends Hut a BYOB restaurant?",
      a: "Yes. Bring your own bottle and pay no corkage charge. Alcohol is for guests aged 21 and over. Our own menu has mojitos, milkshakes, fresh juice and soft drinks.",
    },
    {
      q: "What food does The Legends Hut serve?",
      a: "Sri Lankan and Chinese favourites made for sharing: devilled dishes, fried rice, nasi goreng, Mongolian rice, biriyani, soups, BBQ and grills, and sizzling platters that arrive still crackling. Finish with dessert, a mojito or a milkshake. Prices start from about Rs 300.",
    },
    {
      q: "Can I order take away online?",
      a: "Yes. Order on our website, pick a time, and collect from the restaurant. Orders are usually ready in " +
        `${settings.pickupEstimate}. Delivery is coming soon. You can also call ${site.phone.display}.`,
    },
    {
      q: "Do you have private karaoke and VIP rooms?",
      a: `Yes. There is no room charge: what you eat and drink counts towards the room's minimum bill. ${bookable
        .map(roomLine)
        .join(", and ")
        .replace(/^t/, "T")}. All private rooms are air-conditioned. Request a booking online and we confirm by email.`,
    },
    {
      q: "Is it good for families and kids?",
      a: "Absolutely. Families gather at the lantern-lit garden tables downstairs or up on the balcony, children are always welcome, and we host kids' birthday parties.",
    },
    {
      q: "Do you accept card payments?",
      a: "Yes, we accept cash and Visa and Mastercard cards at the restaurant.",
    },
  ];
}

export function roomFaqs(settings: SiteSettings, rooms: Room[]): Faq[] {
  const karaoke = rooms.find((r) => r.type === "karaoke");
  const vip = rooms.find((r) => r.type === "vip");
  const movie = rooms.find((r) => r.type === "movie");
  const hh = settings.happyHours;
  return [
    {
      q: "How much does it cost to book a karaoke room in Maharagama at The Legends Hut?",
      a: karaoke
        ? `There is no room charge. The Karaoke Hut has a minimum bill of ${formatLKR(karaoke.pricing.minimumBill)} on food and drinks, which covers ${karaoke.pricing.includedHours} hours. Extra hours are ${formatLKR(karaoke.pricing.extraHourRate)} each, and during happy hours the minimum bill drops to ${formatLKR(karaoke.pricing.happyHourMinimumBill)}.`
        : "There is no room charge: your food and drinks count towards the room's minimum bill.",
    },
    {
      q: "How many people fit in the private rooms?",
      a: rooms
        .map((r) => `${r.name}: ${r.capacity.replace(/^Up to /i, "").replace("-", " to ")}`)
        .join("; ")
        .replace(/^./, (c) => c.toUpperCase()) + ".",
    },
    {
      q: "When are the happy hours?",
      a: hh
        ? `Happy hours are ${hh.days}, ${formatTime(hh.from)} to ${formatTime(hh.to)}, when each room's minimum bill is lower.`
        : `Happy hour times change from time to time. Call ${site.phone.display} or WhatsApp us for this week's times.`,
    },
    {
      q: "Do I need to pay in advance to book a room?",
      a: "No. Send a request online with the date, time and headcount. We check availability and confirm by email, and you pay at the end of your visit.",
    },
    {
      q: "Can I bring my own drinks into the private rooms?",
      a: "Yes. The Legends Hut is BYOB with no corkage charge, for guests aged 21 and over. All private rooms are air-conditioned.",
    },
    {
      q: "What is the VIP Room for?",
      a: vip
        ? `Quiet, private and all yours: family dinners, business meals and small celebrations with dedicated service. The minimum bill is ${formatLKR(vip.pricing.minimumBill)} for ${vip.pricing.includedHours} hours.`
        : "Private family dinners, business meals and small celebrations, with dedicated service.",
    },
    ...(movie?.comingSoon
      ? [{ q: "When does the Movie Hut open?", a: "The Movie Hut, a private screening room for movie nights and match days, is opening soon. Follow us on Instagram @the.legends.hut for the opening date." }]
      : []),
  ];
}

export const partyFaqs: Faq[] = [
  {
    q: "Can I host a birthday party at The Legends Hut?",
    a: "Yes. We host kids' parties, milestone birthdays, anniversaries, office nights and family get-togethers. Send an enquiry with the date and headcount and we put together the room, food and extras.",
  },
  {
    q: "Can we bring our own birthday cake?",
    a: "Yes, you are welcome to bring your own cake. You can also bring your own drinks: we are BYOB with no corkage charge.",
  },
  {
    q: "How many guests can you host for a party?",
    a: "Our private rooms fit groups of about 10 to 20 guests. For bigger groups, tell us your headcount and we will suggest the best setup.",
  },
  {
    q: "Is there parking for party guests?",
    a: "Yes, free parking is available at the restaurant on Old Kottawa Road, Maharagama.",
  },
];
