import { RideType } from '../src/enums/trip.enum';
import { bookableDays, BookingForm, clockTime, dayKey, dayName, firstSlot, formatMinutes, formatPlate, hourChoices, joinDateTime, mustSchedule, nextStep, timeUntil, toSlot } from '../src/utils/booking';

const now = new Date(2026, 11, 29, 14, 10, 20);
const ready: BookingForm = {
  ride: RideType.ONE_WAY,
  pickup: 'Home',
  destination: 'Office',
  later: false,
  date: null,
  time: null,
  hasCar: true,
};
const at = (day: number, hour: number, minute: number) => {
  const moment = new Date(2026, 11, day, hour, minute);
  return { later: true, date: moment, time: moment };
};

describe('nextStep', () => {
  it('asks for what is missing in page order', () => {
    expect(nextStep({ ...ready, pickup: '', destination: '', hasCar: false }, now)).toBe('pickup');
    expect(nextStep({ ...ready, destination: '', hasCar: false }, now)).toBe('destination');
    expect(nextStep({ ...ready, hasCar: false }, now)).toBe('car');
    expect(nextStep(ready, now)).toBeNull();
  });

  it('asks for hours only on trips booked by the hour', () => {
    expect(nextStep({ ...ready, ride: RideType.ROUND_TRIP }, now)).toBe('hours');
    expect(nextStep({ ...ready, ride: RideType.ROUND_TRIP, packageHours: 4 }, now)).toBeNull();
  });

  it('checks the date and time', () => {
    expect(nextStep({ ...ready, later: true }, now)).toBe('date');
    expect(nextStep({ ...ready, ...at(29, 9, 0), time: null }, now)).toBe('time');
    expect(nextStep({ ...ready, ...at(29, 9, 0) }, now)).toBe('tooSoon');
    expect(nextStep({ ...ready, ...at(29, 14, 39) }, now)).toBe('tooSoon');
    expect(nextStep({ ...ready, ...at(29, 14, 40) }, now)).toBeNull();
    expect(nextStep({ ...ready, ...at(29 + 30, 23, 0) }, now)).toBeNull();
    expect(nextStep({ ...ready, ...at(29 + 31, 1, 0) }, now)).toBe('tooFar');
  });
});

it('knows which trips need a date and hours', () => {
  expect(mustSchedule(RideType.OUTSTATION_ROUND_TRIP)).toBe(true);
  expect(mustSchedule(RideType.ROUND_TRIP)).toBe(false);
  expect(hourChoices(RideType.SCHEDULED)).toEqual([]);
  expect(hourChoices(RideType.OUTSTATION_ROUND_TRIP)[4]).toEqual({ value: 48, amount: '2', unit: 'days' });
});

it('joins and formats times', () => {
  expect(joinDateTime(new Date(2027, 0, 3), new Date(2026, 11, 29, 18, 45, 9))).toEqual(new Date(2027, 0, 3, 18, 45));
  expect(dayKey(new Date(2027, 0, 3, 1, 0))).toBe('2027-01-03');
  expect(formatMinutes(35)).toBe('35 min');
  expect(formatMinutes(85)).toBe('1 hr 25 min');
  expect(formatMinutes(120)).toBe('2 hr');
});

describe('booking slots', () => {
  const d = (day: number, hour: number, minute: number) => new Date(2026, 11, day, hour, minute);

  it('starts at the first quarter hour with enough notice', () => {
    expect(firstSlot(now)).toEqual(d(29, 14, 45));
    expect(firstSlot(d(29, 14, 15))).toEqual(d(29, 14, 45));
    expect(firstSlot(d(29, 23, 40))).toEqual(d(30, 0, 15));
    expect(nextStep({ ...ready, later: true, date: firstSlot(now), time: firstSlot(now) }, now)).toBeNull();
  });

  it('moves a time onto a slot that can be booked', () => {
    expect(toSlot(d(29, 9, 0), now)).toEqual(d(29, 14, 45));
    expect(toSlot(d(30, 9, 37), now)).toEqual(d(30, 9, 45));
    expect(toSlot(new Date(2027, 5, 1), now)).toEqual(new Date(2027, 0, 28, 23, 45));
  });

  it('lists only days that can be booked', () => {
    expect(bookableDays(now)).toHaveLength(31);
    expect(dayKey(bookableDays(d(29, 23, 40))[0])).toBe('2026-12-30');
    const last = bookableDays(now)[30];
    expect(nextStep({ ...ready, later: true, date: last, time: d(29, 23, 45) }, now)).toBeNull();
  });

  it('reads well', () => {
    expect([dayName(d(29, 1, 0), now), dayName(d(30, 1, 0), now), dayName(d(31, 1, 0), now)]).toEqual(['Today', 'Tomorrow', 'Thu']);
    expect([clockTime(d(29, 0, 5)), clockTime(d(29, 12, 0)), clockTime(d(29, 21, 30))]).toEqual(['12:05 AM', '12:00 PM', '9:30 PM']);
    expect([timeUntil(d(29, 14, 55), now), timeUntil(d(30, 9, 0), now), timeUntil(now, now)]).toEqual(['In 45 min', 'In about 19 hours', 'This time has passed']);
  });
});

describe('formatPlate', () => {
  it('spaces Indian plates and leaves others alone', () => {
    expect(formatPlate('tn01ab1234')).toBe('TN 01 AB 1234');
    expect(formatPlate('TN-01 AB-1234')).toBe('TN 01 AB 1234');
    expect(formatPlate('dl3caf0001')).toBe('DL 3 CAF 0001');
    expect(formatPlate('22bh1234aa')).toBe('22 BH 1234 AA');
    expect(formatPlate(' tn 01 ')).toBe('TN 01');
    expect(formatPlate('')).toBe('');
  });
});
