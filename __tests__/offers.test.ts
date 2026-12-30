jest.mock('../src/Screens/HomeScreen/HomeScreenComponents/HomeUI', () => ({
  formatRupees: (amount: number) => `₹${amount.toLocaleString('en-IN')}`,
}));
import { offersFrom, worksOn } from '../src/utils/offers';

const NOW = new Date(2026, 11, 29, 13, 0).getTime();
const at = (day: number, hour = 23) => new Date(2026, 11, day, hour, 59).toISOString();
const coupon = (extra: object = {}) => ({
  id: 'a',
  code: 'SAVE20',
  discount_type: 'PERCENTAGE',
  discount_value: '20.00',
  max_discount_amount: '150.00',
  min_ride_amount: '500.00',
  per_user_limit: 1,
  user_usage_count: '0',
  valid_from: at(1),
  valid_until: at(31),
  ...extra,
});
const one = (extra: object = {}) => offersFrom({ coupons: [coupon(extra)] }, NOW)[0];

describe('offersFrom', () => {
  it('reads the cap and minimum the server really uses', () => {
    expect(one()).toMatchObject({
      value: '20%',
      saving: 'Up to ₹150 off your fare',
      cap: '₹150',
      minimum: 'On fares of ₹500 or more',
      when: '2 days left',
      hurry: true,
      usesLeft: 1,
      state: 'ready',
    });
  });

  it('never makes up a cap, minimum or limit', () => {
    const offer = one({ max_discount_amount: null, min_ride_amount: '0', per_user_limit: null });
    expect(offer.saving).toBe('Off your trip fare');
    expect(offer.cap).toBeUndefined();
    expect(offer.minimum).toBeUndefined();
    expect(offer.usesLeft).toBeUndefined();
    expect(offer.state).toBe('ready');
  });

  it('shows a fixed amount in rupees', () => {
    expect(one({ discount_type: 'FIXED', discount_value: '100.00' })).toMatchObject({ kind: 'rupees', value: '₹100', saving: 'Off your trip fare' });
  });

  it('knows which fares an offer works on', () => {
    expect(worksOn(one(), 500)).toBe(true);
    expect(worksOn(one(), 499.99)).toBe(false);
    expect(worksOn(one({ user_usage_count: '1' }), 900)).toBe(false);
    expect(worksOn(one({ valid_from: at(30) }), 900)).toBe(false);
    expect(worksOn(one({ min_ride_amount: null }), 1)).toBe(true);
  });

  it('counts calendar days', () => {
    expect(one({ valid_until: at(29) }).when).toBe('Ends today');
    expect(one({ valid_until: at(30, 1) }).when).toBe('Ends tomorrow');
    expect(one({ valid_until: null }).when).toBe('No end date');
  });

  it('drops ended, broken and missing coupons', () => {
    expect(offersFrom({ coupons: [coupon({ valid_until: at(28) }), coupon({ code: '' }), null] }, NOW)).toEqual([]);
    expect(offersFrom(undefined, NOW)).toEqual([]);
  });

  it('puts usable offers first, soonest to end on top', () => {
    const list = offersFrom(
      [
        coupon({ id: 'used', user_usage_count: '1' }),
        coupon({ id: 'soon', valid_from: at(30) }),
        coupon({ id: 'later', valid_until: null }),
        coupon({ id: 'first' }),
      ],
      NOW,
    );
    expect(list.map(offer => offer.id)).toEqual(['first', 'later', 'soon', 'used']);
  });
});
