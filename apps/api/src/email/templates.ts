/**
 * One template per customer email. Each returns the subject, the HTML and a
 * plain-text version. Data comes in as plain values so templates stay testable
 * and previewable without a database.
 */
import { badge, button, details, esc, heading, itemsTable, label, layout, note, p, type Footer } from './layout.js';

export type Rendered = { subject: string; html: string; text: string };

export type OrderEmailData = {
  firstName: string;
  orderNumber: string;
  trackingUrl: string;
  pickupTime: string;
  pickupEstimate: string;
  lines: { qty: number; name: string; variant?: string | null; amount: string }[];
  total: string;
  paymentLabel: string;
  notes?: string | null;
  reason?: string | null;
};

export type BookingEmailData = {
  firstName: string;
  reference: string;
  roomName: string;
  when: string;
  duration: string;
  guests: number;
  minimumBill: string;
  includedHours: number;
  extraHours: string | null;
  reason?: string | null;
  note?: string | null;
  expiryHours?: number;
};

export type EnquiryEmailData = {
  firstName: string;
  reference: string;
  occasion: string;
  date: string;
  guests: number;
  message?: string | null;
};

export type ContactEmailData = { firstName: string; reference: string; message: string };

/** Alert to the restaurant's own inbox about something waiting in the dashboard. */
export type StaffAlertData = {
  kind: 'booking' | 'enquiry' | 'message';
  reference: string;
  customerName: string;
  phone?: string | null;
  email?: string | null;
  /** Label/value rows describing the request. */
  rows: [string, string | number | null | undefined][];
  message?: string | null;
  dashboardUrl: string;
  /** For room requests: when it lapses if nobody answers. */
  expiresAt?: string | null;
  /** A reminder that a room request is about to lapse. */
  reminder?: boolean;
};

const text = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join('\n');
const footerText = (f: Footer) =>
  `\n--\nThe Legends Hut, ${f.address}\n${f.hours.join(' | ')}\nCall ${f.phone} | WhatsApp https://wa.me/${f.whatsapp}\n${f.web}`;

function wrap(footer: Footer, subject: string, preheader: string, body: string, plain: string): Rendered {
  return { subject, html: layout({ title: subject, preheader, body, footer }), text: plain + footerText(footer) };
}

// ---------- Orders ----------

export function orderPlaced(d: OrderEmailData, f: Footer): Rendered {
  const subject = `Order ${d.orderNumber} received`;
  const body = [
    badge('Order received'),
    heading(`Thanks, ${d.firstName}.`, 'Your order is in.'),
    p(`We've got your take away order and the kitchen will start on it shortly. Here's everything you ordered.`),
    label(`Order ${d.orderNumber}`),
    itemsTable(d.lines, 'Total to pay', d.total),
    label('Pickup'),
    details([
      ['Pickup time', d.pickupTime],
      ['Usually ready in', d.pickupEstimate],
      ['Payment', d.paymentLabel],
      ['Your notes', d.notes],
    ]),
    button('Track your order', d.trackingUrl),
    p(`Keep this email: the button above shows your order's live status at any time.`, true),
  ].join('');
  const plain = text(
    `Thanks, ${d.firstName}. Your order is in.`,
    `Order ${d.orderNumber}`,
    ...d.lines.map((l) => `${l.qty} x ${l.name}${l.variant ? ` (${l.variant})` : ''}  ${l.amount}`),
    `Total to pay: ${d.total}`,
    `Pickup: ${d.pickupTime} (usually ready in ${d.pickupEstimate})`,
    `Payment: ${d.paymentLabel}`,
    d.notes && `Your notes: ${d.notes}`,
    `Track your order: ${d.trackingUrl}`,
  );
  return wrap(f, subject, `Order ${d.orderNumber}, ${d.total}. Track it any time.`, body, plain);
}

export function orderReady(d: OrderEmailData, f: Footer): Rendered {
  const subject = `Order ${d.orderNumber} is ready for pickup`;
  const body = [
    badge('Ready for pickup', 'ok'),
    heading(`Come and get it, ${d.firstName}.`),
    p(`Your order <strong>${esc(d.orderNumber)}</strong> is packed and waiting at the counter. Please have <strong>${esc(d.total)}</strong> ready (${esc(d.paymentLabel.toLowerCase())}).`),
    itemsTable(d.lines, 'Total to pay', d.total),
    button('View your order', d.trackingUrl),
  ].join('');
  const plain = text(`Your order ${d.orderNumber} is ready for pickup.`, `Total to pay: ${d.total}`, `View: ${d.trackingUrl}`);
  return wrap(f, subject, `Order ${d.orderNumber} is waiting at the counter.`, body, plain);
}

export function orderCancelled(d: OrderEmailData, f: Footer): Rendered {
  const subject = `Order ${d.orderNumber} was cancelled`;
  const body = [
    badge('Order cancelled', 'danger'),
    heading(`Sorry, ${d.firstName}.`),
    p(`Your order <strong>${esc(d.orderNumber)}</strong> has been cancelled.`),
    d.reason ? note('Reason', d.reason, 'danger') : '',
    itemsTable(d.lines, 'Order total', d.total),
    p(`If you have questions, reply to this email or call us. We'd love to make it up to you next time.`, true),
  ].join('');
  const plain = text(`Your order ${d.orderNumber} was cancelled.`, d.reason && `Reason: ${d.reason}`);
  return wrap(f, subject, `Order ${d.orderNumber} was cancelled.`, body, plain);
}

// ---------- Room bookings ----------

const bookingDetails = (d: BookingEmailData) =>
  details([
    ['Reference', d.reference],
    ['Room', d.roomName],
    ['When', d.when],
    ['Duration', d.duration],
    ['Guests', d.guests],
    ['Minimum bill', `${d.minimumBill} on food and drinks (covers ${d.includedHours} hours, no room charge)`],
    ['Extra hours', d.extraHours],
  ]);

export function bookingReceived(d: BookingEmailData, f: Footer): Rendered {
  const subject = `We've received your ${d.roomName} request`;
  const body = [
    badge('Request received, not confirmed yet'),
    heading(`Thanks, ${d.firstName}.`),
    p(`We've received your request for the <strong>${esc(d.roomName)}</strong>. Our team is checking availability now and will get back to you by email soon.`),
    note(
      'Please note',
      `Your room is only booked once we confirm it by email.${d.expiryHours ? ` If we haven't replied within ${d.expiryHours} hours, the request lapses and the slot is released.` : ''} No payment is needed now.`,
    ),
    label('Your request'),
    bookingDetails(d),
    p(`Need to change something? Just reply to this email.`, true),
  ].join('');
  const plain = text(
    `Thanks, ${d.firstName}. We've received your request for the ${d.roomName}.`,
    `It is NOT confirmed yet. We'll email you once our team has checked availability.`,
    `Reference: ${d.reference}`,
    `When: ${d.when} (${d.duration})`,
    `Guests: ${d.guests}`,
    `Minimum bill: ${d.minimumBill} on food and drinks`,
  );
  return wrap(f, subject, `Request ${d.reference}: we'll confirm by email soon.`, body, plain);
}

export function bookingConfirmed(d: BookingEmailData, f: Footer): Rendered {
  const subject = `Confirmed: your ${d.roomName} booking`;
  const body = [
    badge('Booking confirmed', 'ok'),
    heading(`You're booked, ${d.firstName}.`),
    p(`Great news: your <strong>${esc(d.roomName)}</strong> booking is confirmed. We can't wait to host you.`),
    d.note ? note('A note from our team', d.note) : '',
    label('Your booking'),
    bookingDetails(d),
    p(`Running late or need to cancel? Reply to this email or call us as early as you can.`, true),
  ].join('');
  const plain = text(
    `Your ${d.roomName} booking is confirmed.`,
    `Reference: ${d.reference}`,
    `When: ${d.when} (${d.duration})`,
    `Guests: ${d.guests}`,
    `Minimum bill: ${d.minimumBill}`,
    d.note && `Note from our team: ${d.note}`,
  );
  return wrap(f, subject, `${d.roomName}, ${d.when}. See you soon.`, body, plain);
}

export function bookingRejected(d: BookingEmailData, f: Footer): Rendered {
  const subject = `About your ${d.roomName} request`;
  const body = [
    badge('Request declined', 'danger'),
    heading(`Sorry, ${d.firstName}.`),
    p(`We're unable to confirm your request for the <strong>${esc(d.roomName)}</strong> on ${esc(d.when)}.`),
    d.reason ? note('Reason', d.reason, 'danger') : '',
    d.note ? note('A note from our team', d.note) : '',
    label('Your request'),
    bookingDetails(d),
    p(`We'd still love to have you. Reply to this email or call us and we'll help you find another time.`, true),
  ].join('');
  const plain = text(
    `We're unable to confirm your ${d.roomName} request for ${d.when}.`,
    d.reason && `Reason: ${d.reason}`,
    d.note && `Note from our team: ${d.note}`,
    `Reference: ${d.reference}`,
  );
  return wrap(f, subject, `We couldn't confirm request ${d.reference}.`, body, plain);
}

export function bookingExpired(d: BookingEmailData, f: Footer): Rendered {
  const subject = `Your ${d.roomName} request has lapsed`;
  const body = [
    badge('Request lapsed', 'danger'),
    heading(`Sorry, ${d.firstName}.`),
    p(`We weren't able to reply to your <strong>${esc(d.roomName)}</strong> request in time, so it has lapsed and the slot has been released. We apologise for that.`),
    label('Your request'),
    bookingDetails(d),
    p(`Please send a new request on our website, or call us and we'll sort it out with you directly.`, true),
  ].join('');
  const plain = text(`Your ${d.roomName} request (${d.reference}) for ${d.when} has lapsed.`, `Please send a new request or call us.`);
  return wrap(f, subject, `Request ${d.reference} has lapsed.`, body, plain);
}

export function bookingCancelled(d: BookingEmailData, f: Footer): Rendered {
  const subject = `Your ${d.roomName} booking was cancelled`;
  const body = [
    badge('Booking cancelled', 'danger'),
    heading(`${d.firstName}, your booking was cancelled.`),
    p(`Your <strong>${esc(d.roomName)}</strong> booking on ${esc(d.when)} has been cancelled.`),
    d.reason ? note('Reason', d.reason, 'danger') : '',
    label('Booking'),
    bookingDetails(d),
    p(`Questions? Reply to this email or call us.`, true),
  ].join('');
  const plain = text(`Your ${d.roomName} booking (${d.reference}) on ${d.when} was cancelled.`, d.reason && `Reason: ${d.reason}`);
  return wrap(f, subject, `Booking ${d.reference} was cancelled.`, body, plain);
}

// ---------- Parties and contact ----------

export function partyEnquiryReceived(d: EnquiryEmailData, f: Footer): Rendered {
  const subject = `We've got your party enquiry`;
  const body = [
    badge('Enquiry received'),
    heading(`Let's plan it, ${d.firstName}.`),
    p(`Thanks for thinking of The Legends Hut for your celebration. Our party team will get in touch shortly by phone or email with options and prices.`),
    label('Your enquiry'),
    details([
      ['Reference', d.reference],
      ['Occasion', d.occasion],
      ['Preferred date', d.date],
      ['Estimated guests', d.guests],
      ['Your message', d.message],
    ]),
    p(`There's no commitment until you confirm the details with us.`, true),
  ].join('');
  const plain = text(
    `Thanks, ${d.firstName}. We've got your party enquiry and will be in touch shortly.`,
    `Reference: ${d.reference}`,
    `Occasion: ${d.occasion}`,
    `Date: ${d.date}`,
    `Guests: ${d.guests}`,
  );
  return wrap(f, subject, `Enquiry ${d.reference}: we'll be in touch shortly.`, body, plain);
}

export function contactReceived(d: ContactEmailData, f: Footer): Rendered {
  const subject = `Thanks for getting in touch`;
  const body = [
    badge('Message received'),
    heading(`Thanks, ${d.firstName}.`),
    p(`We've received your message and a member of our team will reply as soon as we can.`),
    note('Your message', d.message),
    p(`Reference ${esc(d.reference)}. For anything urgent, call or WhatsApp us using the links below.`, true),
  ].join('');
  const plain = text(`Thanks, ${d.firstName}. We've received your message and will reply soon.`, `Your message: ${d.message}`, `Reference: ${d.reference}`);
  return wrap(f, subject, `We'll reply as soon as we can.`, body, plain);
}

// ---------- Staff alerts ----------

const STAFF_TITLES: Record<StaffAlertData['kind'], string> = {
  booking: 'New room booking request',
  enquiry: 'New party enquiry',
  message: 'New contact message',
};

export function staffAlert(d: StaffAlertData, f: Footer): Rendered {
  const title = d.reminder ? 'Room request lapses soon' : STAFF_TITLES[d.kind];
  const subject = `${title}: ${d.customerName} (${d.reference})`;
  const waNumber = d.phone ? d.phone.replace(/\D/g, '').replace(/^0/, '94') : null;
  const body = [
    badge(d.reminder ? 'Still not answered' : d.kind === 'booking' ? 'Waiting for your answer' : 'New in the dashboard', d.reminder ? 'danger' : 'gold'),
    heading(title),
    d.expiresAt
      ? note(
          d.reminder ? 'Answer now' : 'Answer in time',
          `This request lapses automatically on ${d.expiresAt} if nobody confirms or declines it.`,
          d.reminder ? 'danger' : 'gold',
        )
      : '',
    label('Customer'),
    details([
      ['Name', d.customerName],
      ['Phone', d.phone],
      ['Email', d.email],
    ]),
    d.phone
      ? p(`<a href="tel:${esc(d.phone)}" style="color:#d4a537">Call ${esc(d.phone)}</a>${waNumber ? ` &nbsp;|&nbsp; <a href="https://wa.me/${esc(waNumber)}" style="color:#d4a537">WhatsApp</a>` : ''}`)
      : '',
    label('Details'),
    details([['Reference', d.reference], ...d.rows]),
    d.message ? note('Their message', d.message) : '',
    button('Open in the dashboard', d.dashboardUrl),
  ].join('');
  const plain = text(
    `${title} (${d.reference})`,
    d.expiresAt && `Lapses automatically on ${d.expiresAt} if nobody answers.`,
    `Customer: ${d.customerName}`,
    d.phone && `Phone: ${d.phone}`,
    d.email && `Email: ${d.email}`,
    ...d.rows.filter(([, v]) => v !== null && v !== undefined && v !== '').map(([k, v]) => `${k}: ${v}`),
    d.message && `Message: ${d.message}`,
    `Open in the dashboard: ${d.dashboardUrl}`,
  );
  return wrap(f, subject, `${d.customerName}: open the dashboard to reply.`, body, plain);
}

export const TEMPLATES = {
  'order-placed': orderPlaced,
  'order-ready': orderReady,
  'order-cancelled': orderCancelled,
  'booking-received': bookingReceived,
  'booking-confirmed': bookingConfirmed,
  'booking-rejected': bookingRejected,
  'booking-expired': bookingExpired,
  'booking-cancelled': bookingCancelled,
  'party-enquiry-received': partyEnquiryReceived,
  'contact-received': contactReceived,
  'staff-alert': staffAlert,
} as const;

export type TemplateName = keyof typeof TEMPLATES;
