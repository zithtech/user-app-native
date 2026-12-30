import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFeePayment } from '../../hooks/useFeePayment';
import { mS } from '../../lib/responsive';
import {
  rupees,
  useGetBookingEligibilityQuery,
  useGetMyPenaltiesQuery,
  useGetMyRefundsQuery,
} from '../../service/financeApi';
import { feeRows } from '../../utils/fees';
import { RefundRequestSheet } from './RefundRequestSheet';
import { FONT_CAP, PrimaryButton } from '../Auth/AuthUI';
import { useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';
import { Page, Section, shared } from '../NavBarMenu/ProfileScreen/ProfileScreenComponents/SettingsComponents/SettingsUI';

const FACTS = [
  { icon: 'clock-outline', title: 'Free at first', detail: 'Cancelling costs nothing for a short time after a driver accepts.' },
  { icon: 'credit-card-outline', title: 'Pay online', detail: 'Use UPI, card or net banking. Nothing is taken until you tap pay.' },
  { icon: 'cash-refund', title: 'Refunds', detail: 'Money goes back the way you paid. It can take 5 to 7 working days to show in your account.' },
];

const PenaltiesScreen = () => {
  const insets = useSafeAreaInsets();
  const { palette } = useHomePalette();

  const elig = useGetBookingEligibilityQuery(undefined, { refetchOnMountOrArgChange: true });
  const pens = useGetMyPenaltiesQuery(undefined, { refetchOnMountOrArgChange: true });
  const refs = useGetMyRefundsQuery(undefined, { refetchOnMountOrArgChange: true });

  const { payOnline, payingOnline, checkEarlier } = useFeePayment();
  const [refreshing, setRefreshing] = useState(false);
  const [asking, setAsking] = useState<{ id: string; amount: string } | null>(null);

  const e = elig.data?.data;
  const rows = feeRows(pens.data?.data ?? [], refs.data?.data ?? []);
  const owed = e?.outstanding_penalty_paise ?? 0;

  const refreshAll = () =>
    Promise.all([elig.refetch(), pens.refetch(), refs.refetch()]);

  const pull = async () => {
    setRefreshing(true);
    await checkEarlier();
    await refreshAll();
    setRefreshing(false);
  };

  // A payment from last time that the app didn't see finish. Paying it off refreshes this page.
  useEffect(() => {
    checkEarlier();
  }, [checkEarlier]);

  const handleOnline = async () => {
    await payOnline();
    refreshAll();
  };

  const words = (title: string, detail: string) => (
    <View style={styles.flex}>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: palette.heading }]}>
        {title}
      </Text>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
        {detail}
      </Text>
    </View>
  );

  const state = () => {
    if (elig.isLoading) return <ActivityIndicator style={styles.loading} color={palette.link} />;
    if (owed > 0) {
      return (
        <>
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
            Cancellation fee to pay
          </Text>
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.amount, { color: palette.heading }]}>
            {rupees(owed)}
          </Text>
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, styles.about, { color: palette.body }]}>
            Pay it to book your next ride.
          </Text>
          <PrimaryButton title={`Pay ${rupees(owed)} online`} onPress={handleOnline} loading={payingOnline} disabled={payingOnline} />
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, styles.ways, { color: palette.body }]}>
            UPI, card or net banking
          </Text>
        </>
      );
    }
    return (
      <View style={styles.clear}>
        <MaterialCommunityIcons name={e ? 'check-circle' : 'alert-circle-outline'} size={mS(30)} color={e ? palette.success : palette.warning} />
        {e ? words('Nothing to pay', 'You have no unpaid cancellation fees.') : words("Couldn't check for fees", 'Pull down to try again.')}
      </View>
    );
  };

  const history = () => {
    if (pens.isLoading || refs.isLoading) return null;
    if (rows.length > 0) {
      return (
        <>
          <Section>History</Section>
          {rows.map((row, index) => (
            <View key={row.id} style={styles.row} accessible={!row.canAskFor}>
              <MaterialCommunityIcons name={row.kind === 'fee' ? 'calendar-remove-outline' : 'cash-refund'} size={mS(22)} color={palette.link} />
              <View style={[styles.words, index > 0 && [styles.divided, { borderColor: palette.line }]]}>
                <View style={styles.flex}>
                  {words(row.title, row.detail)}
                  {!!row.canAskFor && (
                    <Pressable hitSlop={8} style={styles.ask} onPress={() => setAsking({ id: row.id, amount: row.canAskFor! })} accessibilityRole="button">
                      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.askText, { color: palette.link }]}>
                        Ask for a refund
                      </Text>
                    </Pressable>
                  )}
                </View>
                <View style={styles.right}>
                  <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: row.kind === 'refund' && row.tone === 'success' ? palette.success : palette.heading }]}>
                    {row.amount}
                  </Text>
                  <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette[row.tone] }]}>
                    {row.status}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </>
      );
    }
    return null;
  };

  return (
    <Page fixed title="Fees and refunds">
      <ScrollView
        contentContainerStyle={[shared.content, styles.content, { paddingBottom: insets.bottom + 28 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} />}
      >
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>{state()}</View>
        {(pens.isError || refs.isError) && (
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, styles.failed, { color: palette.warning }]}>
            Some of your history couldn't be loaded. Pull down to try again.
          </Text>
        )}
        {history()}
        <Section>Good to know</Section>
        {FACTS.map(({ icon, title, detail }, index) => (
          <View key={title} style={styles.row}>
            <MaterialCommunityIcons name={icon} size={mS(22)} color={palette.link} />
            <View style={[styles.words, index > 0 && [styles.divided, { borderColor: palette.line }]]}>{words(title, detail)}</View>
          </View>
        ))}
      </ScrollView>
      {asking && <RefundRequestSheet fee={asking} onClose={() => setAsking(null)} />}
    </Page>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingTop: 16 },
  card: { padding: 16, borderWidth: 1, borderRadius: 20 },
  loading: { height: 44 },
  clear: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  amount: { marginVertical: 4, fontSize: mS(32), lineHeight: mS(40), fontWeight: '800', letterSpacing: -0.6 },
  about: { marginBottom: 14 },
  ways: { marginTop: 10, textAlign: 'center' },
  failed: { marginTop: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 4 },
  words: { flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  divided: { borderTopWidth: 1 },
  right: { alignItems: 'flex-end' },
  ask: { alignSelf: 'flex-start', marginTop: 6 },
  askText: { fontSize: mS(13.5), lineHeight: mS(19), fontWeight: '700' },
  title: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  detail: { fontSize: mS(13.5), lineHeight: mS(19) },
});

export default PenaltiesScreen;
