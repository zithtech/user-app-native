import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS } from '../lib/responsive';
import { BRAND, FONT_CAP } from '../Screens/Auth/AuthUI';
import { GUTTER, useHomePalette } from '../Screens/HomeScreen/HomeScreenComponents/HomeUI';
import { OfferTicket } from '../Screens/Offers/OfferTicket';
import { useGetAvailableCouponsQuery, useValidateCouponMutation } from '../service/couponApi';
import { offersFrom, worksOn } from '../utils/offers';

interface CouponModalProps {
  visible: boolean;
  onClose: () => void;
  onApply: (coupon: any, discountAmount: number) => void;
  onRemove: () => void;
  /** The base fare, which is what the server checks. */
  rideAmount: number;
  currentCouponId?: string;
}

const CouponModal: React.FC<CouponModalProps> = ({ visible, onClose, onApply, onRemove, rideAmount, currentCouponId }) => {
  const insets = useSafeAreaInsets();
  const { isDark, palette } = useHomePalette();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [validateCoupon, { isLoading: isValidating }] = useValidateCouponMutation();
  const { data, isLoading } = useGetAvailableCouponsQuery(undefined, { skip: !visible, refetchOnMountOrArgChange: true });

  const offers = useMemo(() => offersFrom(data), [data]);
  const usable = offers.filter(offer => worksOn(offer, rideAmount) || offer.id === currentCouponId);
  const needMore = offers.filter(offer => offer.state === 'ready' && !usable.includes(offer)).length;
  const background = isDark ? palette.surface : palette.background;
  const typed = code.trim();

  // KeyboardAvoidingView leaves a gap under the sheet on Android once the keyboard closes.
  const [keyboard, setKeyboard] = useState(0);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', event => setKeyboard(event.endCoordinates.height));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  const close = () => {
    setError('');
    onClose();
  };

  const apply = async (wanted: string) => {
    const known = offers.find(offer => offer.code.toLowerCase() === wanted.toLowerCase());
    if (known && known.id === currentCouponId) {
      setError('This coupon is already applied');
      return;
    }
    setError('');
    try {
      const result = await validateCoupon({ code: known?.code || wanted, rideAmount }).unwrap();
      if (result.success) {
        onApply(result.coupon, result.discount_amount);
        setCode('');
        onClose();
      }
    } catch (err: any) {
      setError(err?.data?.error || 'Could not apply this coupon. Please try again.');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      <View style={[styles.overlay, { paddingBottom: keyboard }]}>
        <TouchableOpacity style={styles.dismiss} onPress={close} accessibilityRole="button" accessibilityLabel="Close" />
        <View
          style={[
            styles.sheet,
            { backgroundColor: background, paddingBottom: Math.max(insets.bottom, 12) + 8 },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: palette.fieldBorder }]} />
          <View style={styles.header}>
            <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: palette.heading }]}>
              Apply a coupon
            </Text>
            <TouchableOpacity style={styles.close} onPress={close} accessibilityRole="button" accessibilityLabel="Close coupons">
              <MaterialCommunityIcons name="close" size={mS(22)} color={palette.body} />
            </TouchableOpacity>
          </View>

          <View style={[styles.field, { backgroundColor: palette.surface, borderColor: error ? palette.error : palette.fieldBorder }]}>
            <MaterialCommunityIcons name="ticket-percent-outline" size={mS(20)} color={palette.link} />
            <TextInput
              style={[styles.input, { color: palette.heading }]}
              placeholder="Enter coupon code"
              placeholderTextColor={palette.placeholder}
              value={code}
              onChangeText={text => {
                setCode(text);
                // The keyboard reports the same code again when it turns it into capitals.
                if (text.toLowerCase() !== code.toLowerCase()) setError('');
              }}
              onSubmitEditing={() => typed && !isValidating && apply(typed)}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="done"
              maxFontSizeMultiplier={FONT_CAP}
              accessibilityLabel="Coupon code"
            />
            <TouchableOpacity
              style={[styles.apply, !typed && styles.applyOff]}
              onPress={() => apply(typed)}
              disabled={!typed || isValidating}
              hitSlop={{ top: 4, bottom: 4 }}
              accessibilityRole="button"
              accessibilityLabel="Apply this code"
              accessibilityState={{ disabled: !typed || isValidating }}
            >
              {isValidating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text maxFontSizeMultiplier={FONT_CAP} style={styles.applyText}>
                  Apply
                </Text>
              )}
            </TouchableOpacity>
          </View>
          {!!error && (
            <Text maxFontSizeMultiplier={FONT_CAP} accessibilityLiveRegion="polite" style={[styles.error, { color: palette.error }]}>
              {error}
            </Text>
          )}

          {isLoading ? (
            <ActivityIndicator style={styles.loading} color={palette.link} />
          ) : (
            <FlatList
              style={styles.list}
              data={usable}
              keyExtractor={offer => offer.id}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              ListHeaderComponent={
                usable.length > 0 ? (
                  <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.section, { color: palette.heading }]}>
                    Available offers
                  </Text>
                ) : null
              }
              renderItem={({ item, index }) => {
                const applied = item.id === currentCouponId;
                return (
                  <OfferTicket
                    offer={item}
                    index={index}
                    background={background}
                    applied={applied}
                    action={{
                      label: applied ? 'Remove' : 'Apply',
                      icon: applied ? 'close' : 'check',
                      tone: applied ? 'bad' : 'normal',
                      onPress: applied ? onRemove : () => apply(item.code),
                      disabled: isValidating,
                      accessibilityLabel: `${applied ? 'Remove' : 'Apply'} code ${item.code}`,
                    }}
                  />
                );
              }}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <View style={[styles.emptyIcon, { backgroundColor: palette.tint }]}>
                    <MaterialCommunityIcons name="ticket-percent-outline" size={mS(28)} color={palette.link} />
                  </View>
                  <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.emptyText, { color: palette.heading }]}>
                    No offers for this trip
                  </Text>
                </View>
              }
              ListFooterComponent={
                needMore > 0 ? (
                  <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.needMore, { color: palette.body }]}>
                    {needMore === 1 ? '1 more offer needs' : `${needMore} more offers need`} a higher trip fare.
                  </Text>
                ) : null
              }
            />
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(2,8,23,0.55)' },
  dismiss: { flex: 1, minHeight: 60 },
  sheet: { flexShrink: 1, paddingHorizontal: GUTTER, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  handle: { width: 40, height: 4, marginTop: 10, borderRadius: 2, alignSelf: 'center' },
  header: { minHeight: 52, flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, fontSize: mS(20), lineHeight: mS(27), fontWeight: '800', letterSpacing: -0.4 },
  close: { width: 48, height: 48, marginRight: -13, alignItems: 'center', justifyContent: 'center' },
  field: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 14, paddingRight: 5, borderWidth: 1, borderRadius: 26 },
  input: { flex: 1, minHeight: 48, paddingVertical: 0, fontSize: mS(15), fontWeight: '600' },
  apply: { minWidth: 80, minHeight: 42, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, borderRadius: 21, backgroundColor: BRAND },
  applyOff: { opacity: 0.45 },
  applyText: { color: '#FFFFFF', fontSize: mS(14), fontWeight: '700' },
  error: { marginTop: 6, marginLeft: 14, fontSize: mS(13), lineHeight: mS(18) },
  loading: { marginVertical: 40 },
  list: { flexGrow: 0, flexShrink: 1 },
  section: { marginTop: 16, marginBottom: 10, fontSize: mS(15), lineHeight: mS(21), fontWeight: '700' },
  empty: { alignItems: 'center', paddingVertical: 28 },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  emptyText: { marginTop: 10, fontSize: mS(15), lineHeight: mS(21), fontWeight: '700' },
  needMore: { marginTop: 2, marginBottom: 6, textAlign: 'center', fontSize: mS(13), lineHeight: mS(18) },
});

export default CouponModal;
