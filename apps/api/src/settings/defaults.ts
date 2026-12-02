/**
 * Settings the super admin manages (project plan, section 3.3), with their
 * starting values. Keys are stored one per row in the Setting table.
 */

export type DayHours = { day: string; open: string; close: string };
export type HappyHours = { days: string; from: string; to: string } | null;

export type SiteSettings = {
  /** Opening hours, 24h "HH:MM". A close at or before open runs past midnight. */
  hours: DayHours[];
  /** Room happy hours, when the lower minimum bill applies. null = not set. */
  happyHours: HappyHours;
  /** Accept online food orders at all. */
  orderingEnabled: boolean;
  /** Delivery stays "coming soon" until delivery zones are set up. */
  deliveryEnabled: boolean;
  /** PayHere card payments; off until the merchant account is approved. */
  onlinePaymentEnabled: boolean;
  /** Shown at checkout and in order emails. */
  pickupEstimate: string;
  /** Unanswered room requests expire after this many hours. */
  bookingExpiryHours: number;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  hours: [
    { day: "Monday", open: "10:00", close: "00:00" },
    { day: "Tuesday", open: "10:00", close: "00:00" },
    { day: "Wednesday", open: "10:00", close: "00:00" },
    { day: "Thursday", open: "10:00", close: "00:00" },
    { day: "Friday", open: "10:00", close: "02:00" },
    { day: "Saturday", open: "10:00", close: "02:00" },
    { day: "Sunday", open: "10:00", close: "00:00" },
  ],
  happyHours: null,
  orderingEnabled: true,
  deliveryEnabled: false,
  onlinePaymentEnabled: false,
  pickupEstimate: "20 to 30 minutes",
  bookingExpiryHours: 24,
};

/** Settings any visitor may read (everything here is public). */
export const PUBLIC_SETTING_KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[];
