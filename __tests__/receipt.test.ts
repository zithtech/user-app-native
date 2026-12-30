const mockAlert = jest.fn();
const mockSend = jest.fn();
const mockPdf = jest.fn();
jest.mock('react-native', () => ({ Alert: { alert: (...args: any[]) => mockAlert(...args) }, Platform: { OS: 'ios' }, PermissionsAndroid: {} }));
jest.mock('react-native-html-to-pdf', () => ({ generatePDF: (...args: any[]) => mockPdf(...args) }), { virtual: true });
jest.mock('../src/Screens/Invoice/sendInvoiceEmail', () => ({ sendInvoiceEmailApi: (...args: any[]) => mockSend(...args) }));

import generateInvoicePDF from '../src/Screens/Invoice/GenerateInvoice';
import { getInvoiceHTML } from '../src/Screens/Invoice/invoiceTemplate';
import { buildReceipt } from '../src/Screens/Invoice/receiptData';

const user = { full_name: 'Asha', email: 'asha@example.com' };
const trip = {
  trip_id: 'abcdef123', trip_code: 'TRP-1', trip_status: 'COMPLETED', payment_status: 'PAID', is_for_self: true,
  scheduled_start_time: '2026-12-01T10:00:00Z', pickup_address: 'A <b>Street</b>, Chennai', drop_address: 'B Road, Chennai',
  distance_km: '12.34', trip_duration_minutes: 95, base_fare: '400.00', driver_allowance: 50, platform_fee: 20,
  discount: 30, total_fare: '440.00', vehicle_number: 'TN01AB1234', driver_details: { full_name: 'Ravi' },
};

beforeEach(() => {
  jest.clearAllMocks();
  mockPdf.mockResolvedValue({ base64: 'pdf' });
  mockSend.mockResolvedValue('Sent');
});

test('shows the real trip details', () => {
  expect(buildReceipt(trip, user)).toMatchObject({
    receiptId: 'TRP-1', distance: '12.3 km', time: '1 h 35 min', driver: 'Ravi', carNumber: 'TN01AB1234',
    customer: 'Asha', status: 'Completed', totalLabel: 'Total paid', total: '₹440.00',
  });
  expect(buildReceipt(trip, user).lines.map((l) => l.amount)).toEqual(['₹400.00', '₹50.00', '₹20.00', '− ₹30.00']);
  expect(getInvoiceHTML(buildReceipt(trip, user), '')).toContain('A &lt;b&gt;Street&lt;/b&gt;');
});

test('leaves out what the trip does not have', () => {
  const html = getInvoiceHTML(
    buildReceipt({ trip_id: 'abcdef123', trip_status: 'REQUESTED', is_for_self: false, passenger_details: null, driver_details: null, total_fare: 100 }, {}), '');
  expect(html).not.toMatch(/undefined|null|NaN|GST|Roppen|Car number|>Driver<|>Distance</);
  expect(html).toContain('Estimated total');
});

test('uses one fare line when the parts do not add up to the total', () => {
  expect(buildReceipt({ ...trip, total_fare: 999 }, user).lines).toEqual([{ label: 'Trip fare', amount: '₹999.00' }]);
});

test('uses the server fare lines for time-based trips', () => {
  const receipt = buildReceipt({ ...trip, pricing_model: 'time_based', final_total_fare_paise: 50000, final_pickup_fare_paise: 5000,
    final_ride_fare_paise: 45000, actual_ride_seconds: 3600, discount: 0, driver_allowance: 0, total_fare: 500 }, user);
  expect(receipt.lines.map((l) => l.amount)).toEqual(['₹50.00', '₹450.00']);
  expect(receipt.total).toBe('₹500.00');
});

test('emails only the customer, and nobody when there is no email', async () => {
  const loading = jest.fn();
  await generateInvoicePDF({}, 'email', loading, trip, { full_name: 'Asha', email: null });
  expect(mockSend).not.toHaveBeenCalled();
  expect(mockAlert).toHaveBeenCalledWith('Add your email', expect.any(String));
  expect(loading).not.toHaveBeenCalled();

  await generateInvoicePDF({}, 'email', loading, trip, user);
  expect(mockSend).toHaveBeenCalledWith(expect.objectContaining({ recipient: 'asha@example.com', invoiceId: 'TRP-1' }));
  expect(loading).toHaveBeenLastCalledWith(false);
});

test('the route heading skips a door number', () => {
    const html = getInvoiceHTML(buildReceipt({ trip_id: 'a', pickup_address: '12, Anna Nagar, Chennai', drop_address: 'Marina Beach, Chennai' }), '');
    expect(html).toContain('<span class="place">Anna Nagar</span>');
    expect(html).toContain('<span class="place">Marina Beach</span>');
});
