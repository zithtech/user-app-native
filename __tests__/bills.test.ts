import { barsFor, billsFrom, inPeriod, matches, periodLabel, step, totalsOf } from '../src/utils/bills';

const at = (y: number, m: number, d: number, h = 10) => new Date(y, m - 1, d, h).toISOString();
const trip = (id: string, extra: any = {}) => ({
  trip_id: id, trip_code: `T-${id}`, trip_status: 'COMPLETED', payment_status: 'PAID',
  total_fare: '500.50', created_at: at(2026, 12, 12), drop_address: 'Marina Beach', ...extra,
});

test('cancelled and upcoming trips are not bills until money has moved', () => {
  const bills = billsFrom([
    trip('done'),
    trip('cancelled', { trip_status: 'CANCELLED', payment_status: 'PENDING' }),
    trip('ended-early', { trip_status: 'MID_CANCELLED', payment_status: 'PENDING' }),
    trip('upcoming', { trip_status: 'ACCEPTED', payment_status: 'PENDING' }),
    trip('refunded', { trip_status: 'CANCELLED', payment_status: 'REFUNDED' }),
    trip('free', { total_fare: 0 }),
  ]);
  expect(bills.map(bill => bill.id)).toEqual(['done', 'refunded']);
});

test('totals keep refunds apart and count failed payments as unpaid', () => {
  const bills = billsFrom([
    trip('a', { total_fare: 0.1 }), trip('b', { total_fare: 0.2 }),
    trip('c', { payment_status: 'PENDING', total_fare: 100 }),
    trip('d', { payment_status: 'FAILED', total_fare: 50 }),
    trip('e', { payment_status: 'REFUNDED', total_fare: 75 }),
  ]);
  expect(totalsOf(bills)).toEqual({ paid: 0.3, unpaid: 150, refunded: 75, spent: 150.3 });
});

test('a trip just after midnight belongs to that day, whatever the date in UTC', () => {
  const [bill] = billsFrom([trip('early', { created_at: at(2026, 12, 1, 1) })]);
  expect(bill.day).toBe('2026-12-01');
  expect(inPeriod([bill], 'month', new Date(2026, 11, 20))).toHaveLength(1);
  expect(inPeriod([bill], 'day', new Date(2026, 10, 30))).toHaveLength(0);
});

test('never guesses how a trip was paid', () => {
  expect(billsFrom([trip('a')])[0].method).toBeUndefined();
  expect(billsFrom([trip('a', { payment_method: 'upi' })])[0].method).toBe('UPI');
  expect(billsFrom([trip('a', { payment_method: 'UPI', payment_status: 'PENDING' })])[0].method).toBeUndefined();
});

test('stepping back from the 31st does not skip a month', () => {
  expect(periodLabel('month', step('month', new Date(2026, 11, 31), -1))).toBe('November 2026');
  expect(periodLabel('month', step('month', new Date(2026, 0, 31), 1))).toBe('February 2026');
});

test('bars add up to the period they show', () => {
  const bills = billsFrom([trip('a'), trip('b', { created_at: at(2026, 12, 31) }), trip('c', { created_at: at(2026, 3, 5) })]);
  const add = (view: 'day' | 'month' | 'year', date: Date) => barsFor(bills, view, date).reduce((sum, bar) => sum + bar.amount, 0);
  expect(barsFor(bills, 'month', new Date(2026, 1, 1))).toHaveLength(28);
  expect(add('month', new Date(2026, 11, 1))).toBe(1001);
  expect(add('year', new Date(2026, 0, 1))).toBe(1501.5);
  const week = barsFor(bills, 'day', new Date(2026, 11, 13)); // a Sunday
  expect(week[0].date.getDate()).toBe(7);
  expect(week[5].amount).toBe(500.5);
});

test('search finds places and booking IDs', () => {
  const [bill] = billsFrom([trip('9')]);
  expect(matches(bill, ' marina ')).toBe(true);
  expect(matches(bill, 't-9')).toBe(true);
  expect(matches(bill, 'airport')).toBe(false);
});
