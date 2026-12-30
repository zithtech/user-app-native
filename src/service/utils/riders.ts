import AsyncStorage from '@react-native-async-storage/async-storage';
import { mobileOf, Rider } from '../../utils/rider';

const SHARED_KEY = '@recent_contacts';

const keyFor = (userId?: string) => `${SHARED_KEY}:${userId || 'guest'}`;

export const saveRiders = (userId: string | undefined, riders: Rider[]) =>
  AsyncStorage.setItem(keyFor(userId), JSON.stringify(riders)).catch(() => {});

/** The people this account has booked for. They used to be kept for the whole phone, whoever was logged in. */
export const loadRiders = async (userId?: string): Promise<Rider[]> => {
  try {
    const own = await AsyncStorage.getItem(keyFor(userId));
    const raw = own ?? (await AsyncStorage.getItem(SHARED_KEY));
    const saved = raw ? JSON.parse(raw) : [];
    const riders: Rider[] = (Array.isArray(saved) ? saved : []).filter(rider => rider?.name && mobileOf(rider.phone));
    if (own === null && raw) {
      await saveRiders(userId, riders);
      await AsyncStorage.removeItem(SHARED_KEY);
    }
    return riders;
  } catch {
    return [];
  }
};
