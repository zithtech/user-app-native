import { toDay } from './profileDetails';
import { timeBasedFareLines } from './tripFare';

export type BillStatus = 'PAID' | 'PENDING' | 'FAILED' | 'REFUNDED';
export type View = 'day' | 'month' | 'year';

export interface Bill {
  id: string;
  code: string;
  trip: any;
  time: number;
  /** YYYY-MM-DD on the customer's own calendar. */
  day: string;
  amount: number;
  status: BillStatus;
  /** How it was paid, once it has been and the trip says so. */
  method?: string;
}

const METHODS: Record<string, string> = {
  WALLET: 'Wallet',
  UPI: 'UPI',
  CARD: 'Card',
  CASH: 'Cash',
  ONLINE: 'Online',
  NET_BANKING: 'Net banking',
};

/**
 * Trips the customer really has to pay, or has paid, for. A cancelled or upcoming trip only
 * carries an estimate, so it counts once money has moved and not before.
 */
export const billsFrom = (trips: any[]): Bill[] =>
  trips
    .map((trip): Bill | null => {
      const settled = trip.payment_status === 'PAID' || trip.payment_status === 'REFUNDED';
      if (!settled && trip.trip_status !== 'COMPLETED') return null;
      const time = new Date(trip.scheduled_start_time || trip.started_at || trip.created_at).getTime();
      const fare = timeBasedFareLines(trip)?.totalPaise;
      const amount = fare === undefined ? Number(trip.total_fare) || 0 : fare / 100;
      if (Number.isNaN(time) || amount <= 0) return null;
      const method = String(trip.payment_method || '').toUpperCase();
      return {
        id: trip.trip_id,
        code: trip.trip_code || `TRP-${String(trip.trip_id).slice(0, 6).toUpperCase()}`,
        trip,
        time,
        day: toDay(new Date(time)),
        amount,
        status: settled || trip.payment_status === 'FAILED' ? trip.payment_status : 'PENDING',
        method: settled ? METHODS[method] : undefined,
      };
    })
    .filter((bill): bill is Bill => bill !== null)
    .sort((a, b) => b.time - a.time);

const sum = (bills: Bill[], statuses: BillStatus[]) =>
  bills.reduce((total, bill) => (statuses.includes(bill.status) ? total + Math.round(bill.amount * 100) : total), 0) / 100;

/** Money that came back was not spent, so refunds are kept apart from the total. */
export const totalsOf = (bills: Bill[]) => {
  const paid = sum(bills, ['PAID']);
  const unpaid = sum(bills, ['PENDING', 'FAILED']);
  return { paid, unpaid, refunded: sum(bills, ['REFUNDED']), spent: Math.round((paid + unpaid) * 100) / 100 };
};

const KEY_LENGTH: Record<View, number> = { day: 10, month: 7, year: 4 };

export const inPeriod = (bills: Bill[], view: View, date: Date) => {
  const key = toDay(date).slice(0, KEY_LENGTH[view]);
  return bills.filter(bill => bill.day.startsWith(key));
};

/** The same place one day, month or year away. */
export const step = (view: View, date: Date, by: number) => {
  const [y, m, d] = [date.getFullYear(), date.getMonth(), date.getDate()];
  if (view === 'day') return new Date(y, m, d + by);
  return view === 'month' ? new Date(y, m + by, 1) : new Date(y + by, 0, 1);
};

export const isCurrent = (view: View, date: Date, now = new Date()) =>
  toDay(date).slice(0, KEY_LENGTH[view]) >= toDay(now).slice(0, KEY_LENGTH[view]);

export const periodLabel = (view: View, date: Date, now = new Date()) => {
  if (view === 'year') return String(date.getFullYear());
  if (view === 'month') return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  if (toDay(date) === toDay(now)) return 'Today';
  if (toDay(date) === toDay(step('day', now, -1))) return 'Yesterday';
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
};

export interface Bar {
  date: Date;
  label: string;
  amount: number;
}

/** A day is shown within its week, a month by day and a year by month. */
export const barsFor = (bills: Bill[], view: View, date: Date): Bar[] => {
  const y = date.getFullYear();
  const m = date.getMonth();
  const spentIn = (part: View, at: Date) => totalsOf(inPeriod(bills, part, at)).spent;

  if (view === 'year') {
    return Array.from({ length: 12 }, (_, i) => {
      const at = new Date(y, i, 1);
      return { date: at, label: 'JFMAMJJASOND'[i], amount: spentIn('month', at) };
    });
  }
  if (view === 'month') {
    return Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => {
      const at = new Date(y, m, i + 1);
      return { date: at, label: i % 7 === 0 ? String(i + 1) : '', amount: spentIn('day', at) };
    });
  }
  const monday = date.getDate() - ((date.getDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, i) => {
    const at = new Date(y, m, monday + i);
    return { date: at, label: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i], amount: spentIn('day', at) };
  });
};

export const matches = (bill: Bill, query: string) => {
  const text = [bill.code, bill.trip.pickup_address, bill.trip.drop_address, bill.method].join(' ').toLowerCase();
  return text.includes(query.trim().toLowerCase());
};
