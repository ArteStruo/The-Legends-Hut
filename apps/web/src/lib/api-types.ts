/** Shapes shared between the website, the admin dashboard and the API's JSON. */

export type DayHours = { day: string; open: string; close: string };
export type HappyHours = { days: string; from: string; to: string } | null;

export type SiteSettings = {
  hours: DayHours[];
  happyHours: HappyHours;
  orderingEnabled: boolean;
  deliveryEnabled: boolean;
  onlinePaymentEnabled: boolean;
  pickupEstimate: string;
  bookingExpiryHours: number;
};

export type Role = "ADMIN" | "SUPER_ADMIN";
export type StaffUser = { id: string; name: string; email: string; role: Role };

export type OrderStatus = "PLACED" | "CONFIRMED" | "PREPARING" | "READY" | "OUT_FOR_DELIVERY" | "COMPLETED" | "CANCELLED";

export type BookingStatus = "PENDING" | "CONFIRMED" | "REJECTED" | "CANCELLED" | "COMPLETED" | "EXPIRED";
export type InboxStatus = "NEW" | "IN_PROGRESS" | "HANDLED";

export type ApiRoom = {
  type: "KARAOKE" | "MOVIE" | "VIP";
  slug: "karaoke" | "movie" | "vip";
  name: string;
  tag: string | null;
  comingSoon: boolean;
  status: "ACTIVE" | "MAINTENANCE";
  short: string;
  description: string;
  capacity: string;
  features: string[];
  image: string;
  minimumBill: number;
  includedHours: number;
  extraHourRate: number;
  happyHourMinimumBill: number;
};

export type Paged<T> = { rows: T[]; total: number; page: number; pages: number };
