import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS, SCREEN_HEIGHT } from '../../../lib/responsive';
import { bookableDays, clockTime, dayKey, dayName, firstSlot, MONTHS, timeUntil, toSlot } from '../../../utils/booking';
import { FONT_CAP, PrimaryButton } from '../../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';
import { Sheet } from '../../NavBarMenu/ProfileScreen/ProfileSheets';

const PARTS = [
  { label: 'Early', hours: 'Before 6 AM', from: 0, icon: 'weather-night', color: '#4F46E5', darkColor: '#A5B4FC' },
  { label: 'Morning', hours: '6 AM–noon', from: 6, icon: 'weather-sunset-up', color: '#C2570C', darkColor: '#FB923C' },
  { label: 'Afternoon', hours: 'Noon–6 PM', from: 12, icon: 'white-balance-sunny', color: '#B45309', darkColor: '#FBBF24' },
  { label: 'Evening', hours: 'After 6 PM', from: 18, icon: 'weather-sunset-down', color: '#BE185D', darkColor: '#F472B6' },
];
const DAY_WIDTH = 68;
const DAY_GAP = 8;

interface WhenSheetProps {
  value: Date | null;
  onClose: () => void;
  onChange: (moment: Date) => void;
}

/** The day and the time a driver should come, on one sheet. Only times that can be booked can be chosen. */
const WhenSheet: React.FC<WhenSheetProps> = ({ value, onClose, onChange }) => {
  const { isDark, palette } = useHomePalette();
  const [first] = useState(() => firstSlot());
  const [days] = useState(() => bookableDays());
  const [moment, setMoment] = useState(() => toSlot(value ?? first));

  const hour = moment.getHours();
  const part = Math.floor(hour / 6) * 6;
  const at = (h: number, m: number, day = moment) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
  /** Moves a choice that is too early to the first time that isn't. */
  const choose = (next: Date) => setMoment(next < first ? first : next);

  const box = (selected: boolean, open = true) => [
    { backgroundColor: palette.surface, borderColor: palette.line },
    selected && styles.on,
    !open && styles.closed,
  ];
  const ink = (selected: boolean, color = palette.heading) => ({ color: selected ? '#FFFFFF' : color });
  const heading = (text: string) => (
    <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.heading, { color: palette.heading }]}>
      {text}
    </Text>
  );

  const selectedDay = days.findIndex(day => dayKey(day) === dayKey(moment));

  return (
    <Sheet title="When should the driver come?" onClose={onClose}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={isDark ? ['#0B3180', '#1D4ED8'] : ['#0050D0', '#1F78FF']} style={styles.summary}>
          <View style={styles.summaryIcon}>
            <MaterialCommunityIcons name="calendar-clock" size={mS(24)} color="#FFFFFF" />
          </View>
          <View style={styles.flex} accessibilityLiveRegion="polite">
            <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} adjustsFontSizeToFit style={styles.summaryTitle}>
              {`${dayName(moment)}, ${moment.getDate()} ${MONTHS[moment.getMonth()]}  ·  ${clockTime(moment)}`}
            </Text>
            <Text maxFontSizeMultiplier={FONT_CAP} style={styles.summaryText}>
              {timeUntil(moment)}
            </Text>
          </View>
        </LinearGradient>

        {heading('Day')}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.days}
          contentContainerStyle={styles.daysContent}
          contentOffset={{ x: Math.max(0, selectedDay - 1) * (DAY_WIDTH + DAY_GAP), y: 0 }}
        >
          {days.map((day, index) => {
            const selected = index === selectedDay;
            return (
              <TouchableOpacity
                key={dayKey(day)}
                style={[styles.day, box(selected)]}
                onPress={() => choose(at(hour, moment.getMinutes(), day))}
                activeOpacity={0.8}
                accessibilityRole="radio"
                accessibilityLabel={`${dayName(day)}, ${day.getDate()} ${MONTHS[day.getMonth()]}`}
                accessibilityState={{ checked: selected }}
              >
                <Text maxFontSizeMultiplier={1} numberOfLines={1} style={[styles.dayName, ink(selected, palette.body)]}>
                  {dayName(day)}
                </Text>
                <Text maxFontSizeMultiplier={1} style={[styles.dayNumber, ink(selected)]}>
                  {day.getDate()}
                </Text>
                <Text maxFontSizeMultiplier={1} style={[styles.dayName, ink(selected, palette.body)]}>
                  {MONTHS[day.getMonth()]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {heading('Time')}
        <View style={styles.row}>
          {PARTS.map(({ label, hours, from, icon, color, darkColor }) => {
            const selected = from === part;
            const open = at(from + 5, 45) >= first;
            return (
              <TouchableOpacity
                key={label}
                style={[styles.part, box(selected, open)]}
                onPress={() => choose(at(from + (hour % 6), moment.getMinutes()))}
                disabled={!open}
                activeOpacity={0.8}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected, disabled: !open }}
              >
                <MaterialCommunityIcons name={icon} size={mS(22)} color={selected ? '#FFFFFF' : isDark ? darkColor : color} />
                <Text maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit style={[styles.partName, ink(selected)]}>
                  {label}
                </Text>
                <Text maxFontSizeMultiplier={1} numberOfLines={1} style={[styles.partHours, ink(selected, palette.body)]}>
                  {hours}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <View style={[styles.row, styles.next]}>
          {[0, 1, 2, 3, 4, 5].map(step => {
            const h = part + step;
            const selected = h === hour;
            const open = at(h, 45) >= first;
            return (
              <TouchableOpacity
                key={h}
                style={[styles.slot, box(selected, open)]}
                onPress={() => choose(at(h, moment.getMinutes()))}
                disabled={!open}
                activeOpacity={0.8}
                accessibilityRole="radio"
                accessibilityLabel={`${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`}
                accessibilityState={{ checked: selected, disabled: !open }}
              >
                <Text maxFontSizeMultiplier={1} style={[styles.hour, ink(selected)]}>
                  {h % 12 || 12}
                </Text>
                <Text maxFontSizeMultiplier={1} style={[styles.partHours, ink(selected, palette.body)]}>
                  {h < 12 ? 'AM' : 'PM'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <View style={[styles.row, styles.next]}>
          {[0, 15, 30, 45].map(minute => {
            const option = at(hour, minute);
            const selected = minute === moment.getMinutes();
            const open = option >= first;
            return (
              <TouchableOpacity
                key={minute}
                style={[styles.slot, box(selected, open)]}
                onPress={() => choose(option)}
                disabled={!open}
                activeOpacity={0.8}
                accessibilityRole="radio"
                accessibilityLabel={clockTime(option)}
                accessibilityState={{ checked: selected, disabled: !open }}
              >
                <Text maxFontSizeMultiplier={1.1} style={[styles.minute, ink(selected)]}>
                  {clockTime(option).split(' ')[0]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        {/* The sheet may have been open for a while. */}
        <PrimaryButton title="Set date and time" onPress={() => onChange(toSlot(moment))} />
      </View>
    </Sheet>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 0, maxHeight: SCREEN_HEIGHT * 0.68 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20 },
  summaryIcon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' },
  summaryTitle: { color: '#FFFFFF', fontSize: mS(18), lineHeight: mS(24), fontWeight: '800' },
  summaryText: { color: '#E3EDFF', fontSize: mS(13.5), lineHeight: mS(19) },
  heading: { marginTop: 16, marginBottom: 8, fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  on: { backgroundColor: '#0066FF', borderColor: '#0066FF' },
  closed: { opacity: 0.35 },
  days: { flexGrow: 0, marginHorizontal: -GUTTER },
  daysContent: { gap: DAY_GAP, paddingHorizontal: GUTTER },
  day: { width: DAY_WIDTH, minHeight: 80, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 18 },
  dayName: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  dayNumber: { fontSize: 22, lineHeight: 28, fontWeight: '800' },
  row: { flexDirection: 'row', gap: 8 },
  next: { marginTop: 8 },
  part: { flex: 1, minHeight: 78, alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: 4, borderWidth: 1, borderRadius: 18 },
  partName: { fontSize: 13, lineHeight: 18, fontWeight: '700' },
  partHours: { fontSize: 11.5, lineHeight: 15, fontWeight: '500' },
  slot: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 16 },
  hour: { fontSize: 18, lineHeight: 22, fontWeight: '800' },
  minute: { fontSize: mS(16), lineHeight: mS(21), fontWeight: '700' },
  footer: { marginTop: 16 },
});

export default WhenSheet;
