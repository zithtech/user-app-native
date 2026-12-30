import type { FinancePenalty, FinanceRefund, OnlineFeePayment } from '../service/financeApi';
import { rupeesFromPaise } from './money';

export type Tone = 'body' | 'warning' | 'success' | 'error';

export interface FeeRow {
  id: string;
  kind: 'fee' | 'refund';
  title: string;
  detail: string;
  amount: string;
  status: string;
  tone: Tone;
  at: string;
  /** What the customer can ask to get back, or nothing. */
  canAskFor?: string;
}

const FEE_STATUS: Record<string, [string, Tone]> = {
  PENDING_REVIEW: ['Being checked', 'body'],
  APPROVED: ['Due', 'warning'],
  PARTIALLY_PAID: ['Partly paid', 'warning'],
  PAID: ['Paid', 'success'],
  WAIVED: ['Waived', 'success'],
  REJECTED: ['Not charged', 'success'],
  REVERSED: ['Cancelled', 'success'],
};

const REFUND_STATUS: Record<string, [string, Tone]> = {
  PENDING: ['Being checked', 'body'],
  APPROVED: ['On its way', 'body'],
  CREDITED: ['Refunded', 'success'],
  FAILED: ['Failed, contact us', 'error'],
  REJECTED: ['Not approved', 'error'],
};

const STAGES: [RegExp, string][] = [
  [/after arrival/i, 'Cancelled after your driver arrived'],
  [/after accept/i, 'Cancelled after a driver accepted'],
  [/mid trip/i, 'Cancelled during the trip'],
];

/** The server's reason reads like "Cancellation after accept (CHANGE_OF_PLANS)". */
export const feeReason = (reason?: string | null) => STAGES.find(([stage]) => stage.test(reason || ''))?.[1] || 'Cancelled trip';

/**
 * What to say after paying online. `result` is null when the server couldn't be asked;
 * `finished` is whether Razorpay itself said the payment went through.
 */
export const feePaymentMessage = (result: OnlineFeePayment | null, finished: boolean) => {
  if (result?.status === 'PAID') {
    if (result.refunded_paise) {
      return {
        title: 'Refund on its way',
        detail: `${rupeesFromPaise(result.refunded_paise)} was more than you owed. It is going back to the way you paid.`,
      };
    }
    return result.still_owed_paise > 0
      ? { title: 'Part paid', detail: `${rupeesFromPaise(result.still_owed_paise)} is still due.` }
      : { title: 'Fee paid', detail: 'You can book your next ride.' };
  }
  if (finished || result?.status === 'PENDING') {
    return { title: 'Payment is being confirmed', detail: "Don't pay again. Pull down on this page in a few minutes to check." };
  }
  return {
    title: 'Fee not paid',
    detail: 'The payment was cancelled or did not go through. If money left your bank, wait a few minutes and pull down to check before you try again.',
  };
};

const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** Fees and refunds as one list, newest first. */
export const feeRows = (fees: FinancePenalty[], refunds: FinanceRefund[]): FeeRow[] =>
  [
    ...fees.map((fee): FeeRow => {
      const [status, tone] = FEE_STATUS[fee.status] || ['', 'body'];
      return {
        id: fee.id,
        kind: 'fee',
        title: feeReason(fee.reason),
        detail: [day(fee.created_at), fee.trip_code].filter(Boolean).join(', '),
        amount: rupeesFromPaise(fee.amount_paise),
        status: fee.status === 'PARTIALLY_PAID' ? `${rupeesFromPaise(fee.outstanding_paise)} left` : status,
        tone,
        at: fee.created_at,
        canAskFor: Number(fee.refundable_paise) > 0 && !fee.refund_requested && fee.status !== 'REVERSED' ? rupeesFromPaise(fee.refundable_paise!) : undefined,
      };
    }),
    ...refunds.map((refund): FeeRow => {
      const [status, tone] = REFUND_STATUS[refund.status] || ['', 'body'];
      const at = refund.approved_at || refund.created_at;
      return {
        id: refund.id,
        kind: 'refund',
        title: 'Refund',
        detail: refund.status === 'REJECTED' && refund.answer ? refund.answer : [day(at), refund.trip_code].filter(Boolean).join(', '),
        amount: `${refund.status === 'REJECTED' ? '' : '+'}${rupeesFromPaise(refund.refund_paise)}`,
        status,
        tone,
        at,
      };
    }),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
