import Config from 'react-native-config';
import type { SavedLocation } from './utils/storage';

const URL = 'https://maps.googleapis.com/maps/api/place';

export interface PlaceResult {
  id: string;
  name: string;
  area: string;
  address: string;
}

const get = async (path: string, params: Record<string, string>) => {
  const query = Object.entries({ ...params, key: Config.GOOGLE_API_KEY || '', language: 'en' })
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
  const response = await fetch(`${URL}/${path}/json?${query}`);
  const data = await response.json();
  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') throw new Error(data.status);
  return data;
};

/** One search, from first letter to chosen place, is billed as one when it shares a session. */
export const newSearchSession = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export interface Point {
  lat: number;
  lng: number;
}

/** Only places in India can be booked, so being near anywhere else doesn't help the search. */
const inIndia = ({ lat, lng }: Point) => lat > 6 && lat < 37.5 && lng > 68 && lng < 97.5;

/** Places near `near` come first when it is given; others are still found. */
export const searchPlaces = async (text: string, sessiontoken: string, near?: Point): Promise<PlaceResult[]> => {
  const data = await get('autocomplete', {
    input: text,
    components: 'country:in',
    sessiontoken,
    ...(near && inIndia(near) && { location: `${near.lat},${near.lng}`, radius: '40000' }),
  });
  return data.predictions.map((item: any) => ({
    id: item.place_id,
    name: item.structured_formatting?.main_text || item.description,
    area: item.structured_formatting?.secondary_text || '',
    address: item.description,
  }));
};

export const locatePlace = async ({ id, name, address }: PlaceResult, sessiontoken: string): Promise<SavedLocation> => {
  const data = await get('details', { place_id: id, fields: 'geometry/location', sessiontoken });
  const { lat, lng } = data.result.geometry.location;
  return { id, name, address, lat, lng };
};

/** For a full address the place search doesn't know. Null when the map doesn't either. */
export const findAddress = async (text: string): Promise<SavedLocation | null> => {
  const query = `address=${encodeURIComponent(text)}&components=country:IN&key=${encodeURIComponent(Config.GOOGLE_API_KEY || '')}`;
  const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?${query}`);
  const data = await response.json();
  const found = data.status === 'OK' ? data.results[0] : null;
  // Asked for something it can't find, the map answers with the whole country.
  if (!found || found.types?.includes('country')) return null;
  const { lat, lng } = found.geometry.location;
  return { id: found.place_id, name: found.formatted_address.split(',')[0], address: found.formatted_address, lat, lng };
};
