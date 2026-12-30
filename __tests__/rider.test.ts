import { firstName, messageLinks, mobileOf, mobilesOf, riderMessage, riderOf, riderProblem, whoIsTravelling, withRider } from '../src/utils/rider';

const amma = { name: 'Amma Devi', phone: '9876543210' };
const trip = { is_for_self: false, passenger_details: amma, booking_type: 'LIVE', pickup_address: 'Anna Nagar', drop_address: 'Airport', otp: '4821' };

test('reads Indian mobile numbers however they are written', () => {
  ['9876543210', '+91 98765 43210', '09876543210', '0091-98765-43210'].forEach(text => expect(mobileOf(text)).toBe('9876543210'));
  ['', undefined, '12345', '+1 650 555 1234', '044 2345 6789', '1234567890'].forEach(text => expect(mobileOf(text)).toBeNull());
});

test('lists each number of a contact once', () => {
  expect(mobilesOf({ phoneNumbers: [{ number: '+919876543210' }, { number: '98765 43210' }, { number: '9000000001' }, { number: '100' }] })).toEqual([
    '9876543210',
    '9000000001',
  ]);
  expect(mobilesOf({})).toEqual([]);
});

test('checks a typed person', () => {
  expect(riderProblem('Amma', '9876543210')).toEqual({});
  expect(Object.keys(riderProblem(' ', '98'))).toEqual(['name', 'phone']);
});

test('keeps the five latest people, each once', () => {
  const six = ['1', '2', '3', '4', '5'].map(digit => ({ name: digit, phone: `900000000${digit}` }));
  expect(withRider(six, amma).map(({ name }) => name)).toEqual(['Amma Devi', '1', '2', '3', '4']);
  expect(withRider(six, { ...six[2], name: 'New' }).map(({ name }) => name)).toEqual(['New', '1', '2', '4', '5']);
});

test('knows who a trip is for', () => {
  expect(riderOf(trip)).toEqual(amma);
  expect(riderOf({ ...trip, passenger_details: JSON.stringify(amma) })).toEqual(amma);
  expect(riderOf({ ...trip, is_for_self: true })).toBeNull();
  expect(riderOf({ ...trip, passenger_details: null })).toBeNull();
  expect(riderOf({ ...trip, passenger_details: '{bad' })).toBeNull();
  expect(riderOf(undefined)).toBeNull();
  expect(whoIsTravelling(trip)).toBe('Amma Devi is');
  expect(whoIsTravelling({ is_for_self: true })).toBe("I'm");
  expect(firstName('  Amma Devi')).toBe('Amma');
});

test('tells the person travelling only what is known', () => {
  const text = riderMessage(trip, { driverName: 'Kumar', driverPhone: '9000000009' }, 'Ravi');
  expect(text).toContain('Hi Amma, Ravi booked a T2Drive driver for you.');
  expect(text).toContain('Driver: Kumar, 9000000009');
  expect(text).toContain('Trip code: 4821');
  const bare = riderMessage({ ...trip, otp: undefined }, null);
  expect(bare).not.toMatch(/Trip code|Driver:|When:|undefined|null/);
});

test('opens a chat with the message written', () => {
  const links = messageLinks('9876543210', 'Hi & bye', false);
  expect(links.whatsapp).toBe('whatsapp://send?phone=919876543210&text=Hi%20%26%20bye');
  expect(links.sms).toBe('sms:+919876543210?body=Hi%20%26%20bye');
  expect(messageLinks('9876543210', 'a', true).sms).toBe('sms:+919876543210&body=a');
});
