import type { SavedLocation } from '../service/utils/storage';

export const PLACE_LIMIT = 10;

/** Names people often want, besides Home and Work. */
export const COMMON_NAMES = ['Gym', 'School', 'Parents', 'Hospital', 'Restaurant'];

export type PlaceKind = 'home' | 'work' | 'other';

export const placeTitle = (place: SavedLocation) => place.showname || place.name;

const KINDS: Record<string, PlaceKind> = { home: 'home', work: 'work', office: 'work' };

export const placeKind = (place: SavedLocation): PlaceKind => KINDS[placeTitle(place)?.trim().toLowerCase()] ?? 'other';

/** Can a driver be booked to it? Some older entries were saved without a position. */
export const hasPosition = (place: SavedLocation) => !!place.address && !!Number(place.lat) && !!Number(place.lng);

const sameText = (a?: string, b?: string) => !!a && a.trim().toLowerCase() === b?.trim().toLowerCase();

export const isSamePlace = (a: SavedLocation, b: SavedLocation) => a.id === b.id || sameText(a.address, b.address);

/** The server refuses the whole list if a place carries anything it doesn't know, or an empty name. */
export const forServer = (places: SavedLocation[]) =>
  places.map(({ id, name, showname, address, lat, lng }) => ({
    id: String(id),
    name: name || showname || address,
    ...(showname?.trim() ? { showname: showname.trim() } : {}),
    address,
    lat: Number(lat),
    lng: Number(lng),
  }));

/** Why this place can't be saved under this name, or null if it can. `replacing` is the entry being changed. */
export const placeProblem = (
  places: SavedLocation[],
  place: SavedLocation,
  title: string,
  replacing?: SavedLocation,
): string | null => {
  const others = places.filter(item => item.id !== replacing?.id);
  if (!title.trim()) return 'Enter a name';
  if (others.some(item => sameText(placeTitle(item), title))) return `You already have a place called ${title.trim()}`;
  const same = others.find(item => isSamePlace(item, place));
  if (same) return `Already saved as ${placeTitle(same)}`;
  if (others.length >= PLACE_LIMIT) return `You can save up to ${PLACE_LIMIT} places. Remove one first.`;
  return null;
};

/** Adds the place, or puts it where the old one was. */
export const withPlace = (places: SavedLocation[], place: SavedLocation, title: string, replacing?: SavedLocation) => {
  const next = { ...place, showname: title.trim() };
  return replacing ? places.map(item => (item.id === replacing.id ? next : item)) : [...places, next];
};

/** The part of an address that its name doesn't already say: "Shastri Nagar, Adyar, Chennai". */
export const restOfAddress = (title: string, address = '') => {
  const parts = address.split(',').map(part => part.trim()).filter(Boolean);
  if (parts.length > 1 && sameText(parts[0], title)) parts.shift();
  if (parts.length > 1 && parts[parts.length - 1] === 'India') parts.pop();
  return parts.join(', ');
};
