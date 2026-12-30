import { rupeesFromPaise } from '../utils/money';
import { userApi } from './userApi';

/**
 * Cancellation penalties and refunds (booking API /api/finance/me/*).
 * Always about the signed-in customer: the server takes the id from the token.
 *
 * Rules:
 *  - A fee is paid online with Razorpay. There is no wallet in the app.
 *  - A refund goes back the way it was paid.
 * All amounts are in paise.
 */

export interface FinancePenalty {
  id: string;
  trip_id: string;
  trip_code: string | null;
  reason: string | null;
  amount_paise: number | string;
  outstanding_paise: number | string;
  status: string;
  created_at: string;
  reviewed_at?: string | null;
  /** Paid online and not refunded yet. Left out by an older server. */
  refundable_paise?: number | string;
  refund_requested?: boolean;
}

export interface BookingEligibility {
  eligible: boolean;
  code: 'OUTSTANDING_PENALTY' | null;
  outstanding_penalty_paise: number;
  penalties: FinancePenalty[];
}

export interface FinanceRefund {
  id: string;
  trip_id: string | null;
  trip_code: string | null;
  refund_paise: number | string;
  reason: string | null;
  status: 'PENDING' | 'APPROVED' | 'CREDITED' | 'FAILED' | 'REJECTED';
  /** Why a request was turned down. */
  answer?: string | null;
  created_at: string;
  approved_at: string | null;
}

export interface FeeOrder {
  id: string;
  amount: number;
  currency: string;
  razorpay_key_id: string;
}

export interface OnlineFeePayment {
  status: 'PAID' | 'PENDING' | 'NOT_PAID';
  still_owed_paise: number;
  /** Paid but no longer owed, so it is going back. Left out by an older server. */
  refunded_paise?: number;
}

type Envelope<T> = { success: boolean; message: string; data: T };

export const financeApi = userApi
  .enhanceEndpoints({ addTagTypes: ['Finance'] })
  .injectEndpoints({
    endpoints: builder => ({
      getBookingEligibility: builder.query<Envelope<BookingEligibility>, void>({
        query: () => '/finance/me/eligibility',
        providesTags: ['Finance'],
      }),
      getMyPenalties: builder.query<Envelope<FinancePenalty[]>, void>({
        query: () => '/finance/me/penalties',
        providesTags: ['Finance'],
      }),
      getMyRefunds: builder.query<Envelope<FinanceRefund[]>, void>({
        query: () => '/finance/me/refunds',
        providesTags: ['Finance'],
      }),
      /** An admin decides: no money moves until then. */
      requestFeeRefund: builder.mutation<Envelope<{ requested_paise: number }>, { id: string; reason: string }>({
        query: ({ id, reason }) => ({ url: `/finance/me/penalties/${id}/refund-request`, method: 'POST', body: { reason } }),
        invalidatesTags: ['Finance'],
      }),
      /** Everything owed, in one Razorpay order. The server decides the amount. */
      createFeeOrder: builder.mutation<Envelope<FeeOrder>, void>({
        query: () => ({ url: '/finance/me/penalties/online-order', method: 'POST' }),
      }),
      confirmFeeOrder: builder.mutation<Envelope<OnlineFeePayment>, { order_id: string }>({
        query: body => ({ url: '/finance/me/penalties/online-order/confirm', method: 'POST', body }),
        invalidatesTags: ['Finance'],
      }),
    }),
  });

export const {
  useGetBookingEligibilityQuery,
  useGetMyPenaltiesQuery,
  useGetMyRefundsQuery,
  useCreateFeeOrderMutation,
  useConfirmFeeOrderMutation,
  useRequestFeeRefundMutation,
} = financeApi;

export const rupees = rupeesFromPaise;
