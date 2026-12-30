import Config from 'react-native-config';
import RazorpayCheckout from 'react-native-razorpay';
import { BRAND } from '../../Screens/Auth/AuthUI';

interface Order {
  id?: string;
  amount?: number | string;
  currency?: string;
  razorpay_key_id?: string;
}

interface Payer {
  email?: string;
  phone_number?: string;
  full_name?: string;
}

/** The server says which key to pay with, so test and live always match it. */
const keyFor = (order?: Order) => order?.razorpay_key_id || Config.RAZORPAY_KEY_ID;

export const canPay = (order?: Order) => !!order?.id && !!keyFor(order);

/** Opens Razorpay for an order made by the server. Rejects when it is closed or fails. */
export const openCheckout = (order: Order, description: string, payer?: Payer | null): Promise<any> =>
  RazorpayCheckout.open({
    description,
    currency: order.currency || 'INR',
    key: keyFor(order) as string,
    amount: order.amount as number,
    name: 'T2Drive',
    order_id: order.id as string,
    prefill: { email: payer?.email || '', contact: payer?.phone_number || '', name: payer?.full_name || '' },
    theme: { color: BRAND },
  } as any);
