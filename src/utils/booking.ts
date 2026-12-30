import { RideType } from '../enums/trip.enum';

export interface HourChoice {
  value: number;
  amount: string;
  unit: string;
}

const hours = (...values: number[]): HourChoice[] => values.map(value => ({ value, amount: `${value}`, unit: 'hours' }));
const days = (...values: number[]): HourChoice[] =>
  values.map(value => ({ value: value * 24, amount: `${value}`, unit: value === 1 ? 'day' : 'days' }));

/** How long a driver can be booked for. Empty when the trip isn't booked by the hour. */
export const hourChoices = (ride: RideType): HourChoice[] => {
  switch (ride) {
    case RideType.ROUND_TRIP:
      return hours(2, 4, 6, 8, 12);
    case RideType.OUTSTATION_ONE_WAY:
      return hours(4, 6, 8, 10, 12, 14, 16, 18);
    case RideType.OUTSTATION_ROUND_TRIP:
      return [...hours(12, 16, 20), ...days(1, 2, 3, 4, 5)];
    default:
      return [];
  }
};

export const isOutstation = (ride: RideType) =>
  ride === RideType.OUTSTATION_ONE_WAY || ride === RideType.OUTSTATION_ROUND_TRIP;

/** Trips that always need a date and time. */
export const mustSchedule = (ride: RideType) => isOutstation(ride) || ride === RideType.SCHEDULED;

/** One day with another moment's time of day. */
export const joinDateTime = (date: Date, time: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), time.getHours(), time.getMinutes());

/** The local day as YYYY-MM-DD, which is what the calendar takes. */
export const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const MIN_NOTICE_MINUTES = 30;
export const MAX_DAYS_AHEAD = 30;

export interface BookingForm {
  ride: RideType;
  pickup: string;
  destination: string;
  packageHours?: number;
  later: boolean;
  date: Date | null;
  time: Date | null;
  hasCar: boolean;
}

export type BookingStep = 'pickup' | 'destination' | 'hours' | 'date' | 'time' | 'tooSoon' | 'tooFar' | 'car';

/** The first thing still missing or wrong, in the order the page asks for it. */
export const nextStep = (form: BookingForm, now = new Date()): BookingStep | null => {
  if (!form.pickup) return 'pickup';
  if (!form.destination) return 'destination';
  if (hourChoices(form.ride).length > 0 && !form.packageHours) return 'hours';
  if (form.later) {
    if (!form.date) return 'date';
    if (!form.time) return 'time';
    const start = joinDateTime(form.date, form.time);
    // Whole minutes, so the earliest time the clock offers is accepted.
    const earliest = new Date(now.getTime() + MIN_NOTICE_MINUTES * 60000);
    earliest.setSeconds(0, 0);
    if (start < earliest) return 'tooSoon';
    const lastDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + MAX_DAYS_AHEAD + 1);
    if (start >= lastDay) return 'tooFar';
  }
  return form.hasCar ? null : 'car';
};

/** Driving minutes for the whole trip; a round trip is driven both ways. */
export const drivingMinutes = (ride: RideType, oneWayMinutes = 0) =>
  ride === RideType.ROUND_TRIP || ride === RideType.OUTSTATION_ROUND_TRIP ? oneWayMinutes * 2 : oneWayMinutes;

/** True when the hours picked don't even cover the driving. */
export const hoursTooShort = (ride: RideType, packageHours?: number, oneWayMinutes?: number) =>
  !!packageHours && hourChoices(ride).length > 0 && drivingMinutes(ride, oneWayMinutes) > packageHours * 60;

/** "35 min", "1 hr 25 min" */
export const formatMinutes = (minutes: number) => {
  const whole = Math.max(1, Math.round(minutes));
  const h = Math.floor(whole / 60);
  const m = whole % 60;
  return [h > 0 && `${h} hr`, m > 0 && `${m} min`].filter(Boolean).join(' ');
};

const SLOT_MINUTES = 15;

/** The first quarter hour a driver can be booked for. */
export const firstSlot = (now = new Date()) => {
  const slot = new Date(now.getTime() + MIN_NOTICE_MINUTES * 60000);
  slot.setMinutes(Math.ceil((slot.getMinutes() + (slot.getSeconds() > 0 ? 1 : 0)) / SLOT_MINUTES) * SLOT_MINUTES, 0, 0);
  return slot;
};

/** A moment moved onto a quarter hour that can be booked. */
export const toSlot = (moment: Date, now = new Date()) => {
  const first = firstSlot(now);
  const last = new Date(now.getFullYear(), now.getMonth(), now.getDate() + MAX_DAYS_AHEAD, 23, 60 - SLOT_MINUTES);
  const slot = new Date(moment);
  slot.setMinutes(Math.ceil(slot.getMinutes() / SLOT_MINUTES) * SLOT_MINUTES, 0, 0);
  if (slot < first) return first;
  return slot > last ? last : slot;
};

/** The days a driver can be booked for, first to last. */
export const bookableDays = (now = new Date()) => {
  const days: Date[] = [];
  const first = firstSlot(now);
  const last = new Date(now.getFullYear(), now.getMonth(), now.getDate() + MAX_DAYS_AHEAD);
  for (let day = new Date(first.getFullYear(), first.getMonth(), first.getDate()); day <= last; ) {
    days.push(day);
    day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
  }
  return days;
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Today", "Tomorrow" or "Thu" */
export const dayName = (day: Date, now = new Date()) => {
  if (dayKey(day) === dayKey(now)) return 'Today';
  if (dayKey(day) === dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))) return 'Tomorrow';
  return WEEKDAYS[day.getDay()];
};

/** "9:30 AM" */
export const clockTime = (moment: Date) =>
  `${moment.getHours() % 12 || 12}:${String(moment.getMinutes()).padStart(2, '0')} ${moment.getHours() < 12 ? 'AM' : 'PM'}`;

/** "In 45 min", "In 16 hr", "In 3 days" */
export const timeUntil = (moment: Date, now = new Date()) => {
  const minutes = Math.round((moment.getTime() - now.getTime()) / 60000);
  if (minutes <= 0) return 'This time has passed';
  if (minutes < 180) return `In ${formatMinutes(minutes)}`;
  if (minutes < 36 * 60) return `In about ${Math.round(minutes / 60)} hours`;
  return `In ${Math.round(minutes / 1440)} days`;
};

/** "tn01ab1234" as "TN 01 AB 1234". Anything that isn't an Indian plate is only tidied. */
export const formatPlate = (text: string) => {
  const plain = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
  // State plates, then the Bharat series (22 BH 1234 AA).
  const parts = plain.match(/^([A-Z]{2})(\d{1,2})(?:([A-Z]{1,3})(\d{1,4})|(\d{4}))$/) || plain.match(/^(\d{2})(BH)(\d{4})([A-Z]{1,2})$/);
  return parts ? parts.slice(1).filter(Boolean).join(' ') : text.toUpperCase().replace(/\s+/g, ' ').trim();
};
