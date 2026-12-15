import type { TemplateName } from './templates.js';

const web = () => process.env.WEB_URL ?? 'http://localhost:3000';

const order = {
  firstName: 'Nimal',
  orderNumber: 'LH-4827',
  trackingUrl: `${web()}/order/sample`,
  pickupTime: 'As soon as possible',
  pickupEstimate: '20 to 30 minutes',
  lines: [
    { qty: 2, name: 'Chicken Fried Rice', variant: 'Large', amount: 'Rs. 4,700' },
    { qty: 1, name: 'Hot Butter Cuttlefish', amount: 'Rs. 2,600' },
    { qty: 2, name: 'Lime Mojito', amount: 'Rs. 1,200' },
  ],
  total: 'Rs. 8,500',
  paymentLabel: 'Cash at pickup',
  notes: 'Less spicy please',
  reason: 'We ran out of cuttlefish tonight. Sorry for the trouble.',
};

const booking = {
  firstName: 'Nimal',
  reference: 'BK-7Q4M2X',
  roomName: 'Karaoke Hut',
  when: 'Saturday 12 December, 7:00 PM',
  duration: '6 hours',
  guests: 12,
  minimumBill: 'Rs. 10,000',
  includedHours: 5,
  extraHours: '1 extra hour: Rs. 1,500',
  reason: 'The room is already booked for a private event that evening.',
  note: 'We have the Karaoke Hut free on Sunday 13 December from 6 PM if that works for you.',
  expiryHours: 24,
};

/** Sample data for the super admin's email previews. */
export const SAMPLES: Record<TemplateName, unknown> = {
  'order-placed': order,
  'order-ready': order,
  'order-cancelled': order,
  'booking-received': booking,
  'booking-confirmed': { ...booking, note: 'Your cake can be kept in our fridge. Just hand it to the staff when you arrive.' },
  'booking-rejected': booking,
  'booking-expired': booking,
  'booking-cancelled': { ...booking, reason: 'Cancelled at your request by phone.' },
  'party-enquiry-received': {
    firstName: 'Nimal',
    reference: 'PE-3KD8RT',
    occasion: "Kids' birthday",
    date: 'Sunday 20 December',
    guests: 25,
    message: 'Superhero theme, cake from outside, 15 kids and 10 adults.',
  },
  'contact-received': {
    firstName: 'Nimal',
    reference: 'CM-8H2Q5W',
    message: 'Do you have parking for about 10 cars on Saturday night?',
  },
  'staff-alert': {
    kind: 'booking',
    reference: 'BK-7Q4M2X',
    customerName: 'Nimal Perera',
    phone: '0771234567',
    email: 'nimal@example.com',
    rows: [
      ['Room', 'Karaoke Hut'],
      ['When', 'Saturday 12 December, 7:00 PM'],
      ['Duration', '6 hours'],
      ['Guests', 12],
    ],
    message: 'Birthday party, we will bring a cake.',
    dashboardUrl: `${web()}/admin/bookings`,
    expiresAt: 'Friday 11 December, 9:30 PM',
  },
};

export const TEMPLATE_LABELS: Record<TemplateName, string> = {
  'order-placed': 'Order placed (items, total, tracking link)',
  'order-ready': 'Order ready for pickup',
  'order-cancelled': 'Order cancelled (with reason)',
  'booking-received': 'Room request received',
  'booking-confirmed': 'Room booking confirmed (with note)',
  'booking-rejected': 'Room request declined (reason and note)',
  'booking-expired': 'Room request lapsed',
  'booking-cancelled': 'Room booking cancelled',
  'party-enquiry-received': 'Party or event enquiry received',
  'contact-received': 'Contact message received',
  'staff-alert': 'Staff alert: new booking, enquiry or message (to the restaurant)',
};
