/**
 * Business details for The Legends Hut.
 * Single place to edit contact info, hours and feature toggles until the
 * admin dashboard (settings module) takes over.
 */

export const site = {
  name: "The Legends Hut",
  /** The registered company that owns and operates the restaurant. */
  legalName: "Ceybizco (Pvt) Ltd",
  tagline: "Where Champions Dine",
  kind: "Family Restaurant",
  url: "https://www.thelegendshut.com",
  address: {
    street: "197 Old Kottawa Rd",
    locality: "Nawinna, Maharagama",
    postalCode: "10280",
    country: "Sri Lanka",
    full: "197 Old Kottawa Rd, Maharagama 10280",
  },
  phone: {
    display: "072 496 9969",
    tel: "+94724969969",
    whatsapp: "94724969969",
  },
  email: "thelegendshut@gmail.com",
  mapsUrl: "https://share.google/t44GMUAWw9Ovh5RqM",
  /** Map pin of the restaurant (from Google Maps). */
  geo: { latitude: 6.858825, longitude: 79.915296 },
  /** Google Business Profile "write a review" link. */
  googleReviewUrl: "https://g.page/r/CeLXqltIkfGIEBM/review",
  mapsEmbedUrl:
    "https://www.google.com/maps?q=The+Legends+Hut,+197+Old+Kottawa+Rd,+Maharagama&output=embed",
  social: {
    instagram: "https://www.instagram.com/the.legends.hut",
    facebook: "https://www.facebook.com/share/1LsXAQJMgy/",
  },
  /** Opening hours, 24h clock. A close earlier than open means past midnight ("00:00" = midnight). */
  hours: [
    { day: "Monday", open: "10:00", close: "00:00" },
    { day: "Tuesday", open: "10:00", close: "00:00" },
    { day: "Wednesday", open: "10:00", close: "00:00" },
    { day: "Thursday", open: "10:00", close: "00:00" },
    { day: "Friday", open: "10:00", close: "02:00" },
    { day: "Saturday", open: "10:00", close: "02:00" },
    { day: "Sunday", open: "10:00", close: "00:00" },
  ],
  /** Grouped hours for compact display. Keep in step with `hours`. */
  hoursGroups: [
    { days: "Sunday to Thursday", short: "Sun to Thu", time: "10 AM to 12 AM" },
    { days: "Friday and Saturday", short: "Fri and Sat", time: "10 AM to 2 AM" },
  ],
  hoursSummary: "Open daily from 10 AM, until 2 AM on Fridays and Saturdays",
  timeZone: "Asia/Colombo",
  features: {
    onlineOrdering: true,
    delivery: false, // "Coming soon" until delivery zones are set up
    onlinePayment: false, // PayHere goes live once the merchant account is approved
  },
  /** Shown to customers at checkout. TODO: confirm with the owner. */
  pickupEstimate: "20 to 30 minutes",
} as const;

export const navLinks = [
  { href: "/menu", label: "Menu" },
  { href: "/rooms", label: "Rooms" },
  { href: "/parties", label: "Parties" },
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

/** Opens a WhatsApp chat with the restaurant, optionally with a message already typed. */
export function whatsappUrl(text?: string) {
  return `https://wa.me/${site.phone.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Opens a WhatsApp chat with a customer's Sri Lankan mobile number (staff use). */
export function whatsappTo(phone: string, text?: string) {
  const digits = phone.replace(/\D/g, "").replace(/^0094/, "94").replace(/^0/, "94");
  const number = digits.startsWith("94") ? digits : `94${digits}`;
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
