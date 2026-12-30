import { RideType } from '../src/enums/trip.enum';
import { hoursTooShort } from '../src/utils/booking';
import { fareRange, isFareEstimate } from '../src/utils/tripFare';

describe('fareRange', () => {
  it('shows a range only when staying longer costs more', () => {
    expect(fareRange(112.86, 820.4)).toBe('₹113 – ₹820');
    expect(fareRange(56.43)).toBe('₹56.43');
    expect(fareRange(56.43, 56.4)).toBe('₹56.43');
    expect(fareRange(1500, 12500)).toBe('₹1,500 – ₹12,500');
  });
});

describe('hoursTooShort', () => {
  it('counts both ways of a round trip', () => {
    expect(hoursTooShort(RideType.ROUND_TRIP, 4, 189)).toBe(true);
    expect(hoursTooShort(RideType.ROUND_TRIP, 8, 189)).toBe(false);
    expect(hoursTooShort(RideType.OUTSTATION_ONE_WAY, 4, 189)).toBe(false);
    expect(hoursTooShort(RideType.ONE_WAY, undefined, 189)).toBe(false);
  });
});

describe('isFareEstimate', () => {
  it('is an estimate until the ride ends', () => {
    expect(isFareEstimate({ trip_status: 'REQUESTED' })).toBe(true);
    expect(isFareEstimate({ trip_status: 'STARTED', final_total_fare_paise: 5643 })).toBe(false);
    expect(isFareEstimate({ trip_status: 'COMPLETED' })).toBe(false);
  });
});
