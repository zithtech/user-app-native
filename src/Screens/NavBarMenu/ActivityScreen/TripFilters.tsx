import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import DatePicker from '../../../Components/DatePicker';
import { mS, SCREEN_HEIGHT } from '../../../lib/responsive';
import { BRAND, FONT_CAP } from '../../Auth/AuthUI';
import { GUTTER, TRIP_LOOK, TripMode, useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';
import { TripTab } from './EmptyTrips';

export interface Period {
  label: string;
  from: number;
  to: number;
}

export type SortBy = 'date' | 'dateReversed' | 'fare';

export interface Filters {
  type: TripMode | null;
  period: Period | null;
  sort: SortBy;
}

export const NO_FILTERS: Filters = { type: null, period: null, sort: 'date' };

export const typeLabel = (mode: TripMode) => (mode === 'Schedule' ? 'Scheduled' : TRIP_LOOK[mode].title);

const SORT_LABELS: Record<'upcoming' | 'past', Record<SortBy, string>> = {
  upcoming: { date: 'Soonest first', dateReversed: 'Latest first', fare: 'Highest fare' },
  past: { date: 'Newest first', dateReversed: 'Oldest first', fare: 'Highest fare' },
};

export const sortLabel = (sort: SortBy, tab: TripTab) => SORT_LABELS[tab === 'upcoming' ? 'upcoming' : 'past'][sort];

const monthPeriod = (label: string, offset: number): Period => {
  const now = new Date();
  return {
    label,
    from: new Date(now.getFullYear(), now.getMonth() + offset, 1).getTime(),
    to: new Date(now.getFullYear(), now.getMonth() + offset + 1, 1).getTime() - 1,
  };
};

const daysPeriod = (label: string, days: number): Period => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + days);
  end.setHours(23, 59, 59, 999);
  return { label, from: start.getTime(), to: end.getTime() };
};

const periodsFor = (tab: TripTab): Period[] =>
  tab === 'upcoming'
    ? [daysPeriod('Today', 0), daysPeriod('Next 7 days', 7)]
    : [monthPeriod('This month', 0), monthPeriod('Last month', -1)];

const customPeriod = (start: string, end: string): Period => {
  const from = new Date(`${start}T00:00:00`);
  const to = new Date(`${end}T00:00:00`);
  const show = (date: Date) => date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return {
    label: start === end ? show(from) : `${show(from)} – ${show(to)}`,
    from: from.getTime(),
    to: to.setHours(23, 59, 59, 999),
  };
};

const Choice: React.FC<{ label: string; icon?: string; selected: boolean; onPress: () => void }> = ({
  label,
  icon,
  selected,
  onPress,
}) => {
  const { isDark, palette } = useHomePalette();
  const color = selected ? palette.link : palette.body;
  return (
    <TouchableOpacity
      style={[
        styles.choice,
        { backgroundColor: isDark ? palette.background : palette.surface, borderColor: palette.line },
        selected && { backgroundColor: palette.tint, borderColor: palette.link },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      {icon && <MaterialCommunityIcons name={icon} size={mS(18)} color={color} />}
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.choiceText, { color }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const Group: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
  const { palette } = useHomePalette();
  return (
    <>
      <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.group, { color: palette.heading }]}>
        {title}
      </Text>
      <View style={styles.choices}>{children}</View>
    </>
  );
};

interface FilterSheetProps {
  tab: TripTab;
  filters: Filters;
  onChange: (filters: Filters) => void;
  /** Trips that match right now, or null while they load. */
  count: number | null;
  onClose: () => void;
}

/** Choices apply straight away; the button only says how many trips are left and closes the sheet. */
export const FilterSheet: React.FC<FilterSheetProps> = ({ tab, filters, onChange, count, onClose }) => {
  const insets = useSafeAreaInsets();
  const { isDark, palette } = useHomePalette();
  const [pickingDates, setPickingDates] = useState(false);
  const { type, period, sort } = filters;
  const periods = periodsFor(tab);
  const custom = period && !periods.some(item => item.label === period.label) ? period : null;

  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <TouchableOpacity style={styles.dismiss} onPress={onClose} accessibilityLabel="Close filters" />
        <View
          style={[
            styles.sheet,
            { backgroundColor: isDark ? palette.surface : palette.background, paddingBottom: Math.max(insets.bottom, 12) + 8 },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: palette.fieldBorder }]} />
          <View style={styles.sheetHeader}>
            <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.sheetTitle, { color: palette.heading }]}>
              Filter and sort
            </Text>
            <TouchableOpacity style={styles.reset} onPress={() => onChange(NO_FILTERS)} accessibilityRole="button">
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.resetText, { color: palette.link }]}>
                Reset
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.sheetBody} showsVerticalScrollIndicator={false}>
            <Group title="Trip type">
              <Choice label="All" selected={!type} onPress={() => onChange({ ...filters, type: null })} />
              {(Object.keys(TRIP_LOOK) as TripMode[]).map(mode => (
                <Choice
                  key={mode}
                  label={typeLabel(mode)}
                  icon={TRIP_LOOK[mode].icon}
                  selected={type === mode}
                  onPress={() => onChange({ ...filters, type: mode })}
                />
              ))}
            </Group>
            <Group title="Date">
              <Choice label="Any time" selected={!period} onPress={() => onChange({ ...filters, period: null })} />
              {periods.map(item => (
                <Choice
                  key={item.label}
                  label={item.label}
                  selected={period?.label === item.label}
                  onPress={() => onChange({ ...filters, period: item })}
                />
              ))}
              <Choice
                label={custom?.label ?? 'Choose dates'}
                icon="calendar-range"
                selected={!!custom}
                onPress={() => setPickingDates(true)}
              />
            </Group>
            <Group title="Sort by">
              {(['date', 'dateReversed', 'fare'] as SortBy[]).map(item => (
                <Choice
                  key={item}
                  label={sortLabel(item, tab)}
                  selected={sort === item}
                  onPress={() => onChange({ ...filters, sort: item })}
                />
              ))}
            </Group>
          </ScrollView>

          <TouchableOpacity style={styles.show} onPress={onClose} activeOpacity={0.85} accessibilityRole="button">
            <Text maxFontSizeMultiplier={FONT_CAP} style={styles.showText}>
              {count === null ? 'Show trips' : count === 0 ? 'No trips match' : `Show ${count} ${count === 1 ? 'trip' : 'trips'}`}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {pickingDates && (
        <DatePicker
          visible
          mode="range"
          onRangeSelect={(start, end) => onChange({ ...filters, period: customPeriod(start, end) })}
          onClose={() => setPickingDates(false)}
        />
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(2,8,19,0.55)', justifyContent: 'flex-end' },
  dismiss: { flex: 1 },
  sheet: { width: '100%', maxWidth: 720, alignSelf: 'center', borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  handle: { alignSelf: 'center', width: 40, height: 4, marginTop: 10, borderRadius: 2 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, paddingHorizontal: GUTTER },
  sheetTitle: { fontSize: mS(20), lineHeight: mS(26), fontWeight: '800', letterSpacing: -0.3 },
  reset: { minHeight: 48, justifyContent: 'center', paddingLeft: 16 },
  resetText: { fontSize: mS(15), fontWeight: '700' },
  sheetBody: { flexGrow: 0, maxHeight: SCREEN_HEIGHT * 0.55, paddingHorizontal: GUTTER },
  group: { marginTop: 10, marginBottom: 10, fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  choice: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: 21, borderWidth: 1 },
  choiceText: { fontSize: mS(14), fontWeight: '600' },
  show: { minHeight: 52, alignItems: 'center', justifyContent: 'center', marginTop: 12, marginHorizontal: GUTTER, borderRadius: 26, backgroundColor: BRAND },
  showText: { color: '#FFFFFF', fontSize: mS(16), fontWeight: '700' },
});
