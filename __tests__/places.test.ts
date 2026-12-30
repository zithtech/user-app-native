import { forServer, hasPosition, placeKind, placeProblem, restOfAddress, withPlace } from '../src/utils/places';
import { keepSavedDetails } from '../src/utils/profileDetails';

const place = (id: string, showname?: string, extra = {}) => ({
  id, name: `Place ${id}`, showname, address: `${id} Main Road, Chennai`, lat: 13, lng: 80, ...extra,
});
const home = place('1', 'Home');
const gym = place('2', 'Gym');

test('sends only what the server accepts, from any screen', () => {
  const messy = { ...place('3', ''), icon: 'clock-outline', lat: '13.1' } as any;
  const clean = [{ id: '3', name: 'Place 3', address: '3 Main Road, Chennai', lat: 13.1, lng: 80 }];
  expect(forServer([messy])).toEqual(clean);
  expect(keepSavedDetails({ favourite_places: [messy] }, null).favourite_places).toEqual(clean);
});

test('explains why a place cannot be saved', () => {
  expect(placeProblem([home], gym, '  ')).toBe('Enter a name');
  expect(placeProblem([home], gym, 'home')).toBe('You already have a place called home');
  expect(placeProblem([home], { ...home, id: 'x' }, 'Flat')).toBe('Already saved as Home');
  expect(placeProblem([home], gym, 'Gym')).toBeNull();
});

test('a full list can be changed but not added to', () => {
  const full = Array.from({ length: 10 }, (_, i) => place(`p${i}`, `Name ${i}`));
  expect(placeProblem(full, gym, 'Gym')).toMatch(/up to 10/);
  expect(placeProblem(full, full[0], 'New name', full[0])).toBeNull();
});

test('changing a place keeps its position in the list', () => {
  expect(withPlace([home, gym], place('9'), 'Home', home).map(item => item.id)).toEqual(['9', '2']);
  expect(withPlace([home], gym, ' Gym ')[1].showname).toBe('Gym');
});

test('recognises home and work, and places that cannot be booked', () => {
  expect([home, place('4', 'Office'), gym].map(placeKind)).toEqual(['home', 'work', 'other']);
  expect(hasPosition(place('5', 'Old', { lat: 0, lng: 0 }))).toBe(false);
});

test('does not repeat the name in the address', () => {
  expect(restOfAddress('Adyar Bus Depot Road', 'Adyar Bus Depot Road, Shastri Nagar, Chennai, India')).toBe('Shastri Nagar, Chennai');
  expect(restOfAddress('Home', '1 Main Road, Chennai')).toBe('1 Main Road, Chennai');
  expect(restOfAddress('Pondicherry', 'Pondicherry')).toBe('Pondicherry');
  expect(restOfAddress('X')).toBe('');
});
