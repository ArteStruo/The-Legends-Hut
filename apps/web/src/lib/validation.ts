import { z } from "zod";

const SL_PHONE = /^(?:\+94|0094|94|0)?7\d{8}$/;

export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Enter your mobile number")
  .refine((v) => SL_PHONE.test(v.replace(/[\s-]/g, "")), {
    message: "Enter a Sri Lankan mobile number, e.g. 072 496 9969",
  });

export const nameSchema = z
  .string()
  .trim()
  .min(2, "Enter your name")
  .max(80, "Name is too long");

export const emailSchema = z.email("Enter a valid email address").trim();

export const notesSchema = z.string().trim().max(500, "Keep notes under 500 characters").optional();

export const checkoutSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  email: emailSchema,
  orderType: z.enum(["TAKEAWAY", "DELIVERY"]),
  pickupTime: z.string().min(1, "Choose a pickup time"),
  notes: notesSchema,
  paymentMethod: z.literal("PAY_AT_PICKUP"),
});
export type CheckoutValues = z.infer<typeof checkoutSchema>;

export const bookingSchema = z.object({
  room: z.enum(["karaoke", "movie", "vip"]),
  date: z.string().min(1, "Choose a date"),
  time: z.string().min(1, "Choose a start time"),
  duration: z.string().min(1, "Choose how long"),
  guests: z.coerce
    .number({ error: "Enter the number of guests" })
    .int()
    .min(1, "At least 1 guest")
    .max(50, "For more than 50 guests, please call us"),
  name: nameSchema,
  phone: phoneSchema,
  email: emailSchema,
  notes: notesSchema,
});
export type BookingValues = z.input<typeof bookingSchema>;

export const partyEnquirySchema = z.object({
  occasion: z.string().min(1, "Choose the occasion"),
  date: z.string().min(1, "Choose a date"),
  guests: z.coerce
    .number({ error: "Enter an estimated headcount" })
    .int()
    .min(1, "At least 1 guest")
    .max(300, "For more than 300 guests, please call us"),
  name: nameSchema,
  phone: phoneSchema,
  email: emailSchema,
  message: z.string().trim().max(1000, "Keep your message under 1000 characters").optional(),
});
export type PartyEnquiryValues = z.input<typeof partyEnquirySchema>;

export const contactSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: z.string().trim().optional(),
  message: z.string().trim().min(10, "Tell us a little more").max(1000),
});
export type ContactValues = z.input<typeof contactSchema>;
