import { BookingType } from '../enums/trip.enum';
import { clockTime, dayName } from './booking';

/** Someone a trip is booked for. */
export interface Rider {
  name: string;
  phone: string;
}

/** The plain 10 digits of an Indian mobile number, however it was written, or null. */
export const mobileOf = (text?: string | null): string | null => {
  const digits = (text || '').replace(/\D/g, '').replace(/^0+/, '');
  const local = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(local) ? local : null;
};

export const formatMobile = (phone: string) => (phone.length === 10 ? `${phone.slice(0, 5)} ${phone.slice(5)}` : phone);

/** Every different mobile number a phone contact has. */
export const mobilesOf = (contact: { phoneNumbers?: { number?: string }[] }): string[] => [
  ...new Set((contact.phoneNumbers || []).map(({ number }) => mobileOf(number)).filter((phone): phone is string => !!phone)),
];

export const riderProblem = (name: string, phone: string): { name?: string; phone?: string } => ({
  ...(name.trim().length < 2 && { name: 'Enter their name' }),
  ...(!mobileOf(phone) && { phone: 'Enter a valid 10-digit mobile number' }),
});

export const MAX_RIDERS = 5;

/** Puts someone first in the list. The one used longest ago makes room. */
export const withRider = (riders: Rider[], rider: Rider) =>
  [rider, ...riders.filter(other => other.phone !== rider.phone)].slice(0, MAX_RIDERS);

/** Who a booked trip is for, or null when it is for the customer. */
export const riderOf = (trip: any): Rider | null => {
  if (!trip || trip.is_for_self !== false) return null;
  let details = trip.passenger_details;
  if (typeof details === 'string') {
    try {
      details = JSON.parse(details);
    } catch {
      details = null;
    }
  }
  return details?.name || details?.phone ? { name: details.name || 'your guest', phone: details.phone || '' } : null;
};

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

/** How a shared message starts: "I'm" or "Amma is". */
export const whoIsTravelling = (trip: any) => {
  const rider = riderOf(trip);
  return rider ? `${rider.name} is` : "I'm";
};

/** What the person travelling needs to know. Unknown things are left out, never guessed. */
export const riderMessage = (trip: any, driver?: { driverName?: string; driverPhone?: string } | null, bookedBy?: string) => {
  const start = trip.booking_type === BookingType.SCHEDULED && trip.scheduled_start_time ? new Date(trip.scheduled_start_time) : null;
  const car = [trip.vehicle_model, trip.vehicle_number].filter(Boolean).join(', ');
  return [
    `Hi ${firstName(riderOf(trip)?.name || '')}, ${bookedBy || 'someone'} booked a T2Drive driver for you.`,
    '',
    driver?.driverName && `Driver: ${[driver.driverName, driver.driverPhone].filter(Boolean).join(', ')}`,
    start && `When: ${dayName(start)}, ${clockTime(start)}`,
    trip.pickup_address && `Pickup: ${trip.pickup_address}`,
    trip.drop_address && `Going to: ${trip.drop_address}`,
    car && `Car: ${car}`,
    trip.otp && `Trip code: ${trip.otp}. Tell it only to your driver, when they arrive.`,
  ]
    .filter((line): line is string => typeof line === 'string')
    .join('\n');
};

/** Links that open a chat with the message already written. */
export const messageLinks = (phone: string, text: string, ios: boolean) => ({
  whatsapp: `whatsapp://send?phone=91${phone}&text=${encodeURIComponent(text)}`,
  sms: `sms:+91${phone}${ios ? '&' : '?'}body=${encodeURIComponent(text)}`,
});
