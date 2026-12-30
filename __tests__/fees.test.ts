import { feePaymentMessage, feeReason, feeRows } from '../src/utils/fees';

const fee = (more: object) =>
  ({ id: 'f', trip_id: 't', trip_code: 'T2Drive-1', reason: 'Cancellation after accept (CHANGE_OF_PLANS)', amount_paise: '2000', outstanding_paise: '2000', status: 'APPROVED', created_at: '2026-12-01T06:00:00Z', ...more }) as any;
const refund = (more: object) =>
  ({ id: 'r', trip_id: null, trip_code: null, refund_paise: '15050', reason: 'x', status: 'CREDITED', created_at: '2026-12-02T06:00:00Z', approved_at: null, ...more }) as any;

test('says why in plain words, never a code', () => {
  expect(feeReason('Cancellation after accept (CHANGE_OF_PLANS)')).toBe('Cancelled after a driver accepted');
  expect(feeReason('Cancellation after arrival')).toBe('Cancelled after your driver arrived');
  expect(feeReason(null)).toBe('Cancelled trip');
});

test('puts fees and refunds in one list, newest first', () => {
  const rows = feeRows([fee({})], [refund({}), refund({ id: 'old', approved_at: '2026-11-01T06:00:00Z' })]);
  expect(rows.map(({ id }) => id)).toEqual(['r', 'f', 'old']);
  expect(rows[0]).toMatchObject({ amount: '+₹150.50', status: 'Refunded' });
  expect(rows[1]).toMatchObject({ amount: '₹20', status: 'Due' });
});

test('shows what is left of a partly paid fee', () => {
  expect(feeRows([fee({ status: 'PARTIALLY_PAID', outstanding_paise: 500 })], [])[0].status).toBe('₹5 left');
});

test('says a fee is paid only when the server saw the money', () => {
  const title = (status: any, owed = 0, finished = false) => feePaymentMessage(status && { status, still_owed_paise: owed }, finished).title;
  expect(title('PAID')).toBe('Fee paid');
  expect(title('PAID', 500)).toBe('Part paid');
  expect(title('PENDING')).toBe('Payment is being confirmed');
  expect(title('NOT_PAID', 2000, true)).toBe('Payment is being confirmed');
  expect(title(null, 0, true)).toBe('Payment is being confirmed');
  expect(title('NOT_PAID', 2000)).toBe('Fee not paid');
  expect(title(null)).toBe('Fee not paid');
});

test('says when money is going back instead of paying a fee', () => {
  const said = feePaymentMessage({ status: 'PAID', still_owed_paise: 0, refunded_paise: 2000 }, true);
  expect(said.title).toBe('Refund on its way');
  expect(said.detail).toContain('₹20');
});

test('a paid fee can be asked back once, and a no says why', () => {
  const ask = (more: object) => feeRows([fee({ status: 'PAID', refundable_paise: '2000', ...more })], [])[0].canAskFor;
  expect(ask({})).toBe('₹20');
  expect(ask({ refund_requested: true })).toBeUndefined();
  expect(ask({ refundable_paise: 0 })).toBeUndefined();
  expect(ask({ refundable_paise: undefined })).toBeUndefined();
  const [row] = feeRows([], [refund({ status: 'REJECTED', answer: 'The driver had arrived' })]);
  expect(row).toMatchObject({ status: 'Not approved', detail: 'The driver had arrived' });
});
