import { NotificationType } from '../src/notifications/notificationTypes';
import { dayName, kindOf } from '../src/utils/notificationKinds';

describe('kindOf', () => {
  it('puts every trip message under Trips', () => {
    ['TRIP_UPDATE', 'BOOKING_CONFIRMED', 'BOOKING_CANCELLED', 'DRIVER_ASSIGNED', 'RIDE_STARTED', 'RIDE_COMPLETED', 'TRIP_CHAT_MESSAGE'].forEach(type =>
      expect(kindOf(type).group).toBe('Trips'),
    );
  });
  it('puts every offer under Offers', () => {
    ['PROMO_CODE', 'COUPON_EXPIRY', 'PROMOTIONAL_NOTIFICATION'].forEach(type => expect(kindOf(type).group).toBe('Offers'));
  });
  it('gives every known type its own entry, and unknown ones a place too', () => {
    const fallback = kindOf('something new');
    expect(fallback.group).toBe('Account');
    Object.values(NotificationType).forEach(type => expect(kindOf(type)).not.toBe(fallback));
  });
});

describe('dayName', () => {
  const now = new Date(2026, 11, 29, 0, 30).getTime();
  it('goes by the calendar day, not by 24 hours', () => {
    expect(dayName(now - 60000, now)).toBe('Today');
    expect(dayName(now - 3600000, now)).toBe('Yesterday');
    expect(dayName(new Date(2026, 11, 24, 9).getTime(), now)).toContain('24');
  });
});
