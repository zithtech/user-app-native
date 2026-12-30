import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS, SCREEN_HEIGHT } from '../../../lib/responsive';
import { TransactionDetailsScreen_Nav } from '../../../Navigations/navigations';
import { Bill } from '../../../utils/bills';
import { BRAND, FONT_CAP } from '../../Auth/AuthUI';
import { formatRupees, TRIP_LOOK, useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';
import generateInvoicePDF from '../../Invoice/GenerateInvoice';
import { buildReceipt } from '../../Invoice/receiptData';
import { tripMode } from '../../NavBarMenu/ActivityScreen/TripCard';
import { Sheet } from '../../NavBarMenu/ProfileScreen/ProfileSheets';
import { StatusLabel } from './BillRow';

const Line: React.FC<{ label: string; value: string; strong?: boolean }> = ({ label, value, strong }) => {
  const { palette } = useHomePalette();
  const color = strong ? palette.heading : palette.body;
  return (
    <View style={styles.line}>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.lineText, { color }, strong && styles.strong]}>
        {label}
      </Text>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.lineText, styles.value, { color: palette.heading }, strong && styles.strong]}>
        {value}
      </Text>
    </View>
  );
};

/** One bill, with the same amounts as its receipt. */
export const BillSheet: React.FC<{ bill: Bill; user: any; onClose: () => void }> = ({ bill, user, onClose }) => {
  const navigation = useNavigation<any>();
  const { palette } = useHomePalette();
  const [opening, setOpening] = useState(false);
  const { trip } = bill;
  const receipt = buildReceipt(trip, user);
  const type = TRIP_LOOK[tripMode(trip)].title;
  const when = new Date(bill.time);
  const date = when.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const time = when.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

  const openReceipt = async () => {
    await generateInvoicePDF(navigation, 'display', setOpening, trip, user);
    onClose();
  };

  const report = () => {
    onClose();
    navigation.navigate(TransactionDetailsScreen_Nav, {
      transaction: {
        id: trip.payment_order_id || trip.transaction_id || bill.code,
        title: `${type} trip`,
        amount: -bill.amount,
        type: 'TRIP_PAYMENT',
        status: bill.status,
        paymentMethod: bill.method,
        date,
        time,
        rideId: bill.id,
        description: [trip.pickup_address, trip.drop_address].filter(Boolean).join(' to '),
      },
    });
  };

  return (
    <Sheet title={formatRupees(bill.amount)} onClose={onClose}>
      <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.summary}>
          <StatusLabel status={bill.status} />
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.when, { color: palette.body }]}>
            {date}, {time}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
          {[
            { icon: 'circle-slice-8', color: palette.link, place: trip.pickup_address || 'Pickup not available' },
            { icon: 'map-marker', color: palette.error, place: trip.drop_address || 'Destination not available' },
          ].map(({ icon, color, place }) => (
            <View key={icon} style={styles.stop}>
              <MaterialCommunityIcons name={icon} size={mS(18)} color={color} />
              <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={2} style={[styles.place, { color: palette.heading }]}>
                {place}
              </Text>
            </View>
          ))}
        </View>

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
          {receipt.lines.map(line => (
            <Line key={line.label} label={line.label} value={line.amount} />
          ))}
          <View style={[styles.rule, { backgroundColor: palette.line }]} />
          <Line label={receipt.totalLabel} value={receipt.total} strong />
        </View>

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
          <Line label="Trip type" value={type} />
          {bill.method && <Line label="Paid with" value={bill.method} />}
          {receipt.driver && <Line label="Driver" value={receipt.driver} />}
          <Line label="Booking ID" value={bill.code} />
        </View>
      </ScrollView>

      <TouchableOpacity
        style={styles.button}
        onPress={openReceipt}
        disabled={opening}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityState={{ busy: opening }}
      >
        {opening ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <MaterialCommunityIcons name="receipt" size={mS(20)} color="#FFFFFF" />
            <Text maxFontSizeMultiplier={FONT_CAP} style={styles.buttonText}>
              View receipt
            </Text>
          </>
        )}
      </TouchableOpacity>
      <TouchableOpacity style={styles.report} onPress={report} disabled={opening} accessibilityRole="button">
        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.reportText, { color: palette.link }]}>
          Something wrong with this bill?
        </Text>
      </TouchableOpacity>
    </Sheet>
  );
};

const styles = StyleSheet.create({
  body: { flexGrow: 0, maxHeight: SCREEN_HEIGHT * 0.58 },
  summary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  when: { fontSize: mS(13), lineHeight: mS(18) },
  card: { marginBottom: 10, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderRadius: 18 },
  stop: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  place: { flex: 1, fontSize: mS(14), lineHeight: mS(19) },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 4 },
  lineText: { fontSize: mS(14), lineHeight: mS(20) },
  value: { flexShrink: 1, textAlign: 'right' },
  strong: { fontSize: mS(16), fontWeight: '700' },
  rule: { height: 1, marginVertical: 4 },
  button: {
    minHeight: 52,
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 26,
    backgroundColor: BRAND,
  },
  buttonText: { color: '#FFFFFF', fontSize: mS(16), fontWeight: '700' },
  report: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  reportText: { fontSize: mS(14), fontWeight: '600' },
});
