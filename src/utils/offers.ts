import { formatRupees } from '../Screens/HomeScreen/HomeScreenComponents/HomeUI';

export type OfferState = 'ready' | 'soon' | 'used';

export interface Offer {
  id: string;
  code: string;
  kind: 'percent' | 'rupees';
  /** "20%" or "₹100". */
  value: string;
  /** What it takes off, with its cap: "Up to ₹150 off your fare". */
  saving: string;
  /** The most a percentage can take off: "₹150". */
  cap?: string;
  /** The smallest fare it works on, when there is one. */
  minimum?: string;
  minimumFare: number;
  /** "Ends today", "3 days left" or "Until 14 Feb". */
  when: string;
  /** Ends within three days. */
  hurry: boolean;
  /** How many more times this customer can use it, when that is limited. */
  usesLeft?: number;
  state: OfferState;
}

const DAY = 24 * 60 * 60 * 1000;
const midnight = (time: number) => new Date(time).setHours(0, 0, 0, 0);
const shortDate = (time: number) => new Date(time).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const ORDER: OfferState[] = ['ready', 'soon', 'used'];

/** Whether a trip with this base fare can use the offer now. */
export const worksOn = (offer: Offer, fare: number) => offer.state === 'ready' && fare >= offer.minimumFare;

/** The server's coupons as the customer needs to read them: usable ones first, then by what ends soonest. */
export const offersFrom = (response: any, now = Date.now()): Offer[] => {
  const coupons = Array.isArray(response) ? response : response?.coupons || response?.data || [];
  if (!Array.isArray(coupons)) return [];

  return coupons
    .map((coupon: any) => {
      const amount = Number(coupon?.discount_value);
      const from = coupon?.valid_from ? new Date(coupon.valid_from).getTime() : 0;
      const until = coupon?.valid_until ? new Date(coupon.valid_until).getTime() : Infinity;
      if (!coupon?.code || !(amount > 0) || until <= now) return null;

      const kind: Offer['kind'] = coupon.discount_type === 'PERCENTAGE' ? 'percent' : 'rupees';
      const cap = kind === 'percent' ? Number(coupon.max_discount_amount) || 0 : 0;
      const minimum = Number(coupon.min_ride_amount) || 0;
      const limit = Number(coupon.per_user_limit) || 0;
      const usesLeft = limit ? Math.max(0, limit - (Number(coupon.user_usage_count) || 0)) : undefined;
      const state: OfferState = usesLeft === 0 ? 'used' : from > now ? 'soon' : 'ready';
      const days = Math.round((midnight(until) - midnight(now)) / DAY);

      let when = 'No end date';
      if (state === 'soon') when = `Starts ${shortDate(from)}`;
      else if (days === 0) when = 'Ends today';
      else if (days === 1) when = 'Ends tomorrow';
      else if (days <= 7) when = `${days} days left`;
      else if (until !== Infinity) when = `Until ${shortDate(until)}`;

      const offer: Offer = {
        id: String(coupon.id || coupon.code),
        code: String(coupon.code),
        kind,
        value: kind === 'percent' ? `${amount}%` : formatRupees(amount),
        saving: cap ? `Up to ${formatRupees(cap)} off your fare` : 'Off your trip fare',
        cap: cap ? formatRupees(cap) : undefined,
        minimum: minimum ? `On fares of ${formatRupees(minimum)} or more` : undefined,
        minimumFare: minimum,
        when,
        hurry: state === 'ready' && days <= 3,
        usesLeft,
        state,
      };
      return { offer, until };
    })
    .filter((item): item is { offer: Offer; until: number } => item !== null)
    .sort((a, b) => ORDER.indexOf(a.offer.state) - ORDER.indexOf(b.offer.state) || (a.until === b.until ? 0 : a.until - b.until))
    .map(({ offer }) => offer);
};
