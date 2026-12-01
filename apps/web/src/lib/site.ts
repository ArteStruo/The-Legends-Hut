/**
 * Business details for The Legends Hut.
 * Single place to edit contact info, hours and feature toggles until the
 * admin dashboard (settings module) takes over.
 */

export const site = {
  name: "The Legends Hut",
  tagline: "Where Champions Dine",
  kind: "Family Restaurant",
  url: "https://thelegendshut.lk", // TODO: confirm the real domain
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
  mapsEmbedUrl:
    "https://www.google.com/maps?q=The+Legends+Hut,+197+Old+Kottawa+Rd,+Maharagama&output=embed",
  social: {
    instagram: "https://www.instagram.com/the.legends.hut",
    facebook: "https://www.facebook.com/share/1LsXAQJMgy/",
  },
  /** Opening hours, 24h clock. A close earlier than open means past midnight. */
  hours: [
    { day: "Monday", open: "10:00", close: "02:00" },
    { day: "Tuesday", open: "10:00", close: "02:00" },
    { day: "Wednesday", open: "10:00", close: "02:00" },
    { day: "Thursday", open: "10:00", close: "02:00" },
    { day: "Friday", open: "10:00", close: "02:00" },
    { day: "Saturday", open: "10:00", close: "02:00" },
    { day: "Sunday", open: "10:00", close: "02:00" },
  ],
  hoursSummary: "Open daily, 10 AM to 2 AM",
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
