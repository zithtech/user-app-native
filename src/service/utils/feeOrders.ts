import AsyncStorage from '@react-native-async-storage/async-storage';

/** Fee payments that were started and not seen paid yet, so one is never lost when the app closes. */
interface FeeOrder {
  id: string;
  at: number;
}

const DAY = 24 * 60 * 60 * 1000;
const keyFor = (userId: string) => `fee_orders_${userId}`;

const read = async (userId: string): Promise<FeeOrder[]> => {
  try {
    const saved = JSON.parse((await AsyncStorage.getItem(keyFor(userId))) || '[]');
    return Array.isArray(saved) ? saved.filter(({ at }) => Date.now() - at < DAY) : [];
  } catch {
    return [];
  }
};

export const getFeeOrders = async (userId: string) => (await read(userId)).map(({ id }) => id);

export const keepFeeOrder = async (userId: string, id: string) =>
  AsyncStorage.setItem(keyFor(userId), JSON.stringify([...(await read(userId)), { id, at: Date.now() }]));

export const dropFeeOrder = async (userId: string, id: string) =>
  AsyncStorage.setItem(keyFor(userId), JSON.stringify((await read(userId)).filter(order => order.id !== id)));
