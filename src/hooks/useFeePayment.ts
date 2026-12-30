import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { useSelector } from 'react-redux';
import { RootState } from '../redux/store';
import { OnlineFeePayment, useConfirmFeeOrderMutation, useCreateFeeOrderMutation } from '../service/financeApi';
import { canPay, openCheckout } from '../service/utils/checkout';
import { dropFeeOrder, getFeeOrders, keepFeeOrder } from '../service/utils/feeOrders';
import { feePaymentMessage } from '../utils/fees';

/** Pays the cancellation fee straight through Razorpay. */
export const useFeePayment = () => {
  const user = useSelector((state: RootState) => state.userSlice.user);
  const userId: string = user?.id || '';
  const [createOrder] = useCreateFeeOrderMutation();
  const [confirmOrder] = useConfirmFeeOrderMutation();
  const [payingOnline, setPayingOnline] = useState(false);

  /** The server asks Razorpay, so this is right even if the app was closed while paying. */
  const confirm = useCallback(
    async (id: string): Promise<OnlineFeePayment | null> => {
      try {
        const { data } = await confirmOrder({ order_id: id }).unwrap();
        if (data.status === 'PAID') await dropFeeOrder(userId, id).catch(() => {});
        return data;
      } catch (error: any) {
        if (error?.status === 404) await dropFeeOrder(userId, id).catch(() => {});
        return null;
      }
    },
    [confirmOrder, userId],
  );

  /** Looks at payments started earlier. Gives back the one that went through, if any. */
  const checkEarlier = useCallback(async (): Promise<OnlineFeePayment | null> => {
    if (!userId) return null;
    let paid: OnlineFeePayment | null = null;
    for (const id of await getFeeOrders(userId)) {
      const result = await confirm(id);
      if (result?.status === 'PAID') paid = result;
    }
    return paid;
  }, [confirm, userId]);

  const payOnline = async () => {
    if (!userId || payingOnline) return;
    setPayingOnline(true);
    const say = (result: OnlineFeePayment | null, finished: boolean) => {
      const { title, detail } = feePaymentMessage(result, finished);
      Alert.alert(title, detail);
    };
    try {
      // Never take a second payment for a fee that an earlier one already covered.
      const earlier = await checkEarlier();
      if (earlier && earlier.still_owed_paise === 0) return say(earlier, true);

      let order;
      try {
        order = (await createOrder().unwrap()).data;
      } catch (error: any) {
        Alert.alert("Couldn't start the payment", error?.data?.message || 'Nothing was charged. Please try again.');
        return;
      }
      if (!canPay(order)) {
        Alert.alert("Can't pay online right now", 'Nothing was charged. Please try again later.');
        return;
      }
      // Kept before paying: money can leave even if the app never comes back.
      await keepFeeOrder(userId, order.id).catch(() => {});
      const finished = await openCheckout(order, 'Cancellation fee', user).then(
        () => true,
        () => false,
      );
      say(await confirm(order.id), finished);
    } finally {
      setPayingOnline(false);
    }
  };

  return { payOnline, payingOnline, checkEarlier };
};
