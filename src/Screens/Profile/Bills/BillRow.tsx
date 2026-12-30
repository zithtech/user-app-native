import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS } from '../../../lib/responsive';
import { Bill, BillStatus } from '../../../utils/bills';
import { FONT_CAP } from '../../Auth/AuthUI';
import { formatRupees, TRIP_LOOK, useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';
import { tripMode } from '../../NavBarMenu/ActivityScreen/TripCard';

export const STATUS_LOOK: Record<BillStatus, { label: string; icon: string; color: string; darkColor: string }> = {
  PAID: { label: 'Paid', icon: 'check-circle', color: '#15803D', darkColor: '#34D399' },
  PENDING: { label: 'Unpaid', icon: 'clock-outline', color: '#B45309', darkColor: '#FBBF24' },
  FAILED: { label: 'Payment failed', icon: 'alert-circle', color: '#DC2626', darkColor: '#F87171' },
  REFUNDED: { label: 'Refunded', icon: 'cash-refund', color: '#6D28D9', darkColor: '#A78BFA' },
};

export const StatusLabel: React.FC<{ status: BillStatus }> = ({ status }) => {
  const { isDark } = useHomePalette();
  const look = STATUS_LOOK[status];
  const color = isDark ? look.darkColor : look.color;
  return (
    <View style={styles.status}>
      <MaterialCommunityIcons name={look.icon} size={mS(14)} color={color} />
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.statusText, { color }]}>
        {look.label}
      </Text>
    </View>
  );
};

interface BillRowProps {
  bill: Bill;
  first: boolean;
  last: boolean;
  onPress: () => void;
}

export const BillRow: React.FC<BillRowProps> = ({ bill, first, last, onPress }) => {
  const { isDark, palette } = useHomePalette();
  const look = TRIP_LOOK[tripMode(bill.trip)];
  const color = isDark ? look.darkColor : look.color;
  const time = new Date(bill.time).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

  return (
    <TouchableOpacity
      style={[
        styles.row,
        { backgroundColor: palette.surface, borderColor: palette.line },
        first && styles.first,
        last && styles.last,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityHint="Opens the bill"
    >
      <View style={[styles.icon, { backgroundColor: color + (isDark ? '33' : '1F') }]}>
        <MaterialCommunityIcons name={look.icon} size={mS(20)} color={color} />
      </View>
      <View style={styles.middle}>
        <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.place, { color: palette.heading }]}>
          {bill.trip.drop_address || look.title}
        </Text>
        <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.detail, { color: palette.body }]}>
          {[time, look.title, bill.method].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <View style={styles.end}>
        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.amount, { color: palette.heading }]}>
          {formatRupees(bill.amount)}
        </Text>
        <StatusLabel status={bill.status} />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderTopWidth: 0,
  },
  first: { borderTopWidth: 1, borderTopLeftRadius: 18, borderTopRightRadius: 18 },
  last: { borderBottomLeftRadius: 18, borderBottomRightRadius: 18 },
  icon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  middle: { flex: 1 },
  place: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '600' },
  detail: { fontSize: mS(13), lineHeight: mS(18) },
  end: { alignItems: 'flex-end' },
  amount: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statusText: { fontSize: mS(12), lineHeight: mS(18), fontWeight: '600' },
});
