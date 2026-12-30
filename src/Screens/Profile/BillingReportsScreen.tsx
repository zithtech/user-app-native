import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  SectionList,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';
import DatePicker from '../../Components/DatePicker';
import { mS } from '../../lib/responsive';
import { RootState } from '../../redux/store';
import { useGetTripQuery } from '../../service/userApi';
import { barsFor, Bill, billsFrom, inPeriod, isCurrent, matches, periodLabel, step, totalsOf, View as Period } from '../../utils/bills';
import { BillingReportPDFData, downloadBillingReportPDF, shareBillingReportPDF } from '../../utils/pdfGenerator';
import { fromDay, toDay } from '../../utils/profileDetails';
import { BRAND, FONT_CAP } from '../Auth/AuthUI';
import { formatRupees, GUTTER, TRIP_LOOK, useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';
import { tripMode } from '../NavBarMenu/ActivityScreen/TripCard';
import { BillRow } from './Bills/BillRow';
import { BillSheet } from './Bills/BillSheet';
import { FirstBill } from './Bills/FirstBill';
import { NoBills } from './Bills/NoBills';
import { SpendChart } from './Bills/SpendChart';

const PERIODS: { view: Period; label: string }[] = [
  { view: 'day', label: 'Day' },
  { view: 'month', label: 'Month' },
  { view: 'year', label: 'Year' },
];

type Filter = 'all' | 'paid' | 'unpaid' | 'refunded';

const FILTERS: { filter: Filter; label: string; keep: (bill: Bill) => boolean }[] = [
  { filter: 'all', label: 'All', keep: () => true },
  { filter: 'paid', label: 'Paid', keep: bill => bill.status === 'PAID' },
  { filter: 'unpaid', label: 'Unpaid', keep: bill => bill.status === 'PENDING' || bill.status === 'FAILED' },
  { filter: 'refunded', label: 'Refunded', keep: bill => bill.status === 'REFUNDED' },
];

const REPORT_TYPE: Record<Period, BillingReportPDFData['reportType']> = { day: 'DAILY', month: 'MONTHLY', year: 'YEARLY' };

/** Below this a search box is more to look at than the bills. */
const SEARCH_FROM = 6;

const count = (bills: number) => `${bills} ${bills === 1 ? 'trip' : 'trips'}`;

export default function BillingReportsScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { isDark, palette } = useHomePalette();
  const user = useSelector((state: RootState) => state.userSlice.user);
  const { data, isLoading, isError, refetch } = useGetTripQuery(
    { id: user?.id },
    { skip: !user?.id, refetchOnMountOrArgChange: true },
  );

  const [view, setView] = useState<Period>('month');
  const [date, setDate] = useState(() => new Date());
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<Bill | null>(null);
  const [pickingDate, setPickingDate] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState<'save' | 'share' | null>(null);

  const trips = data?.data?.data;
  const all = useMemo(() => billsFrom(trips ?? []), [trips]);
  const bills = useMemo(() => inPeriod(all, view, date), [all, view, date]);
  const bars = useMemo(() => barsFor(all, view, date), [all, view, date]);
  const totals = totalsOf(bills);
  const label = periodLabel(view, date);
  const latest = isCurrent(view, date);

  const filters = FILTERS.map(item => ({ ...item, bills: bills.filter(item.keep).length })).filter(item => item.bills > 0);
  const canSearch = bills.length >= SEARCH_FROM;

  const sections = useMemo(() => {
    const keep = FILTERS.find(item => item.filter === filter)!.keep;
    const days = new Map<string, Bill[]>();
    bills
      .filter(bill => keep(bill) && (!canSearch || matches(bill, query)))
      .forEach(bill => days.set(bill.day, [...(days.get(bill.day) ?? []), bill]));
    return [...days].map(([day, items]) => ({ day, data: items }));
  }, [bills, filter, query, canSearch]);

  const show = (nextView: Period, nextDate: Date) => {
    setView(nextView);
    setDate(nextDate);
    setFilter('all');
    setQuery('');
  };

  const refresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const exportReport = async (action: 'save' | 'share') => {
    setExporting(action);
    try {
      const report: BillingReportPDFData = {
        reportType: REPORT_TYPE[view],
        periodLabel: view === 'day' ? date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : label,
        totalTrips: bills.length,
        totalCharges: totals.spent,
        totalPaid: totals.paid,
        totalPending: totals.unpaid,
        items: bills.map(bill => ({
          id: bill.id,
          code: bill.code,
          date: new Date(bill.time).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
          time: new Date(bill.time).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }),
          title: `${TRIP_LOOK[tripMode(bill.trip)].title}${bill.trip.drop_address ? ` to ${bill.trip.drop_address}` : ''}`,
          method: bill.method ?? '–',
          status: bill.status,
          amount: bill.amount,
        })),
      };
      if (action === 'share') {
        await shareBillingReportPDF(user, report);
      } else {
        await downloadBillingReportPDF(user, report);
        Alert.alert('Report saved', `Your ${label} report is in your phone’s files.`);
      }
    } catch {
      Alert.alert('Report not created', 'Please try again.');
    } finally {
      setExporting(null);
    }
  };

  const stats = [
    { label: 'Paid', amount: totals.paid, color: isDark ? '#34D399' : '#16A34A' },
    { label: 'Unpaid', amount: totals.unpaid, color: isDark ? '#FBBF24' : '#D97706' },
    ...(totals.refunded > 0 ? [{ label: 'Refunded', amount: totals.refunded, color: isDark ? '#A78BFA' : '#7C3AED' }] : []),
  ];

  const summary = (
    <>
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
        <View style={styles.totalRow}>
          <View>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.small, { color: palette.body }]}>
              Total bill
            </Text>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.total, { color: palette.heading }]}>
              {formatRupees(totals.spent)}
            </Text>
          </View>
          <View style={[styles.trips, { backgroundColor: palette.tint }]}>
            <MaterialCommunityIcons name="steering" size={mS(16)} color={palette.link} />
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.tripsText, { color: palette.link }]}>
              {count(bills.length)}
            </Text>
          </View>
        </View>

        {bars.some(bar => bar.amount > 0) && (
          <View style={styles.chart}>
            <SpendChart
              bars={bars}
              selected={view === 'day' ? bars.findIndex(bar => toDay(bar.date) === toDay(date)) : undefined}
              pickEmpty={view === 'day'}
              onPick={picked => show(view === 'year' ? 'month' : 'day', picked)}
            />
          </View>
        )}

        {bills.length > 0 && (
          <View style={[styles.stats, { borderColor: palette.line }]}>
            {stats.map(stat => (
              <View key={stat.label} style={styles.stat}>
                <View style={styles.statLabel}>
                  <View style={[styles.dot, { backgroundColor: stat.color }]} />
                  <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.small, { color: palette.body }]}>
                    {stat.label}
                  </Text>
                </View>
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.statAmount, { color: palette.heading }]}>
                  {formatRupees(stat.amount)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {canSearch && (
        <View style={[styles.search, { backgroundColor: palette.field, borderColor: palette.fieldBorder }]}>
          <MaterialCommunityIcons name="magnify" size={mS(20)} color={palette.placeholder} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by place or booking ID"
            placeholderTextColor={palette.placeholder}
            maxFontSizeMultiplier={FONT_CAP}
            autoCorrect={false}
            returnKeyType="search"
            style={[styles.input, { color: palette.heading }]}
          />
          {!!query && (
            <TouchableOpacity style={styles.clear} onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search">
              <MaterialCommunityIcons name="close-circle" size={mS(18)} color={palette.placeholder} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* "All" and one more would be the same list twice. */}
      {filters.length > 2 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.filters}
          contentContainerStyle={styles.filtersContent}
        >
          {filters.map(item => {
            const selected = item.filter === filter;
            return (
              <TouchableOpacity
                key={item.filter}
                style={[
                  styles.filter,
                  { backgroundColor: palette.surface, borderColor: palette.line },
                  selected && { backgroundColor: palette.tint, borderColor: palette.link },
                ]}
                onPress={() => setFilter(item.filter)}
                hitSlop={{ top: 4, bottom: 4 }}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.filterText, { color: selected ? palette.link : palette.body }]}>
                  {item.label} {item.bills}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </>
  );

  const nothing = () => {
    if (bills.length > 0) return <NoBills title="No match" text="Try another place or booking ID." />;
    const last = all[0];
    return (
      <NoBills
        title={view === 'day' ? 'No bills on this day' : `No bills in ${label}`}
        text={`Your latest trip was on ${new Date(last.time).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}.`}
        action="See latest bills"
        onAction={() => show('month', new Date(last.time))}
      />
    );
  };

  const canExport = bills.length > 0 && !exporting;
  const ready = !isLoading && !!data;
  const first = ready && all.length === 0;
  const [skyTop, skyFoot] = isDark ? ['#071C48', '#0B3180'] : ['#0050D0', '#1F78FF'];
  const refreshControl = <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[BRAND]} tintColor={palette.link} />;

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      {focused && <StatusBar barStyle="light-content" />}
      <LinearGradient
        colors={[skyTop, first ? skyTop : skyFoot]}
        style={[!first && styles.hero, { paddingTop: insets.top }]}
      >
        <View style={styles.fit}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back">
              <MaterialCommunityIcons name="arrow-left" size={mS(24)} color="#FFFFFF" />
            </TouchableOpacity>
            <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.title}>
              Bills and reports
            </Text>
            {bills.length > 0 &&
              (['save', 'share'] as const).map(action => (
                <TouchableOpacity
                  key={action}
                  style={styles.export}
                  onPress={() => exportReport(action)}
                  disabled={!canExport}
                  accessibilityRole="button"
                  accessibilityLabel={`${action === 'save' ? 'Save' : 'Share'} ${label} report as PDF`}
                >
                  {exporting === action ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <MaterialCommunityIcons name={action === 'save' ? 'download' : 'share-variant'} size={mS(22)} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              ))}
          </View>

          {!first && (
            <>
              <View style={styles.periods} accessibilityRole="tablist">
                {PERIODS.map(item => {
                  const selected = item.view === view;
                  return (
                    <TouchableOpacity
                      key={item.view}
                      style={[styles.period, selected && styles.periodSelected]}
                      onPress={() => show(item.view, date)}
                      activeOpacity={0.8}
                      hitSlop={{ top: 4, bottom: 4 }}
                      accessibilityRole="tab"
                      accessibilityState={{ selected }}
                    >
                      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.periodText, selected && styles.periodTextSelected]}>
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.stepper}>
                <TouchableOpacity
                  style={styles.step}
                  onPress={() => show(view, step(view, date, -1))}
                  accessibilityRole="button"
                  accessibilityLabel={`Previous ${view}`}
                >
                  <MaterialCommunityIcons name="chevron-left" size={mS(26)} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.when}
                  onPress={() => setPickingDate(true)}
                  disabled={view !== 'day'}
                  accessibilityRole={view === 'day' ? 'button' : 'text'}
                  accessibilityHint={view === 'day' ? 'Opens the calendar' : undefined}
                >
                  <Text maxFontSizeMultiplier={FONT_CAP} style={styles.whenText}>
                    {label}
                  </Text>
                  {view === 'day' && <MaterialCommunityIcons name="calendar-month-outline" size={mS(18)} color="#FFFFFF" />}
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.step, latest && styles.stepOff]}
                  onPress={() => show(view, step(view, date, 1))}
                  disabled={latest}
                  accessibilityRole="button"
                  accessibilityLabel={`Next ${view}`}
                  accessibilityState={{ disabled: latest }}
                >
                  <MaterialCommunityIcons name="chevron-right" size={mS(26)} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </LinearGradient>

      {first ? (
        <FirstBill refreshControl={refreshControl} />
      ) : ready ? (
        <SectionList
          sections={sections}
          keyExtractor={bill => bill.id}
          style={styles.fit}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
          ListHeaderComponent={summary}
          ListEmptyComponent={all.length > 0 ? nothing() : null}
          renderSectionHeader={({ section }) => (
            <View style={styles.dayRow}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.day, { color: palette.heading }]}>
                {view === 'day' ? 'Trips' : periodLabel('day', fromDay(section.day)).replace(/,? \d{4}$/, '')}
              </Text>
              {section.data.length > 1 && (
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.small, { color: palette.body }]}>
                  {count(section.data.length)}
                </Text>
              )}
            </View>
          )}
          renderItem={({ item, index, section }) => (
            <BillRow bill={item} first={index === 0} last={index === section.data.length - 1} onPress={() => setOpen(item)} />
          )}
        />
      ) : isError ? (
        <View style={[styles.fit, styles.content]}>
          <NoBills
            title="Bills not loaded"
            text="Check your internet connection and try again."
            action="Try again"
            onAction={refetch}
          />
        </View>
      ) : (
        <ActivityIndicator size="large" color={palette.link} style={styles.loading} />
      )}

      {open && <BillSheet bill={open} user={user} onClose={() => setOpen(null)} />}
      {pickingDate && (
        <DatePicker
          mode="single"
          visible
          maxDate={toDay(new Date())}
          onClose={() => setPickingDate(false)}
          onSelect={day => {
            setPickingDate(false);
            show('day', fromDay(day));
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fit: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  hero: { paddingBottom: 8, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: GUTTER },
  back: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, color: '#FFFFFF', fontSize: mS(22), lineHeight: mS(29), fontWeight: '800', letterSpacing: -0.5 },
  export: { width: 46, height: 48, marginRight: -6, alignItems: 'center', justifyContent: 'center' },
  periods: {
    flexDirection: 'row',
    marginTop: 4,
    marginHorizontal: GUTTER,
    padding: 4,
    borderRadius: 22,
    backgroundColor: 'rgba(2,20,70,0.28)',
  },
  period: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 18 },
  periodSelected: { backgroundColor: '#FFFFFF' },
  periodText: { color: '#FFFFFF', fontSize: mS(15), fontWeight: '600' },
  periodTextSelected: { color: '#0050D0', fontWeight: '700' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: GUTTER - 6 },
  step: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  stepOff: { opacity: 0.35 },
  when: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  whenText: { color: '#FFFFFF', fontSize: mS(17), lineHeight: mS(23), fontWeight: '700' },
  content: { paddingHorizontal: GUTTER },
  loading: { marginTop: 80 },
  card: { marginTop: 16, padding: 16, borderWidth: 1, borderRadius: 22 },
  totalRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  small: { fontSize: mS(13), lineHeight: mS(18) },
  total: { fontSize: mS(32), lineHeight: mS(40), fontWeight: '800', letterSpacing: -1 },
  trips: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  tripsText: { fontSize: mS(13), lineHeight: mS(18), fontWeight: '700' },
  chart: { marginTop: 6 },
  stats: { flexDirection: 'row', marginTop: 12, paddingTop: 12, borderTopWidth: 1 },
  stat: { flex: 1 },
  statLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statAmount: { fontSize: mS(16), lineHeight: mS(22), fontWeight: '700' },
  search: { minHeight: 48, flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingLeft: 14, borderWidth: 1, borderRadius: 24 },
  input: { flex: 1, minHeight: 48, marginLeft: 8, paddingVertical: 0, fontSize: mS(15) },
  clear: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  filters: { marginTop: 14, marginHorizontal: -GUTTER },
  filtersContent: { gap: 8, paddingHorizontal: GUTTER },
  filter: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 16, borderWidth: 1, borderRadius: 20 },
  filterText: { fontSize: mS(14), fontWeight: '600' },
  dayRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, marginBottom: 8 },
  day: { fontSize: mS(15), lineHeight: mS(21), fontWeight: '700' },
});
