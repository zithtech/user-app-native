import { NotificationType as Type } from '../notifications/notificationTypes';

export type NotificationGroup = 'Trips' | 'Offers' | 'Account';

export interface NotificationKind {
  group: NotificationGroup;
  icon: string;
  color: string;
  darkColor: string;
}

const kind = (group: NotificationGroup, icon: string, color: string, darkColor: string): NotificationKind => ({ group, icon, color, darkColor });

const TRIP = kind('Trips', 'steering', '#2563EB', '#60A5FA');
const OFFER = kind('Offers', 'ticket-percent-outline', '#C2570C', '#FB923C');
const PAID = kind('Account', 'credit-card-check-outline', '#047857', '#34D399');
const SAFE = kind('Account', 'shield-check-outline', '#7C3AED', '#A78BFA');
const OTHER = kind('Account', 'bell-outline', '#0E7490', '#22D3EE');

// The lower case names come from older versions of the server.
const KINDS: Record<string, NotificationKind> = {
  [Type.TRIP_UPDATE]: TRIP,
  [Type.BOOKING_CONFIRM]: kind('Trips', 'calendar-check', '#047857', '#34D399'),
  [Type.BOOKING_CANCEL]: kind('Trips', 'calendar-remove', '#DC2626', '#F87171'),
  [Type.DRIVER_ASSIGNED]: kind('Trips', 'account-check-outline', '#7C3AED', '#A78BFA'),
  [Type.RIDE_STARTED]: TRIP,
  [Type.RIDE_COMPLETED]: kind('Trips', 'flag-checkered', '#047857', '#34D399'),
  [Type.TRIP_CHAT_MESSAGE]: kind('Trips', 'message-text-outline', '#2563EB', '#60A5FA'),
  ride: TRIP,
  car: TRIP,
  [Type.PROMO_CODE]: OFFER,
  [Type.COUPON_EXPIRY]: OFFER,
  [Type.PROMOTIONAL_NOTIFICATION]: OFFER,
  promo: OFFER,
  offer: OFFER,
  [Type.PAYMENT_SUCCESS]: PAID,
  [Type.PAYMENT_FAILED]: kind('Account', 'credit-card-off-outline', '#DC2626', '#F87171'),
  wallet: PAID,
  [Type.SUPPORT_TICKET_UPDATE]: kind('Account', 'headset', '#7C3AED', '#A78BFA'),
  [Type.FORCE_LOGOUT]: SAFE,
  otp: SAFE,
  security: SAFE,
  shield: SAFE,
};

export const kindOf = (type: string): NotificationKind => KINDS[type] || OTHER;

const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);

/** "Today", "Yesterday" or a date like "24 Dec". */
export const dayName = (time: number, now = Date.now()) => {
  const days = Math.round((startOfDay(now) - startOfDay(time)) / 86400000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return new Date(time).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
