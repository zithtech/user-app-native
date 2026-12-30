import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { PickupStatus } from '../../../hooks/usePickupLocation';
import { mS, SCREEN_WIDTH } from '../../../lib/responsive';
import { BRAND, FONT_CAP } from '../../Auth/AuthUI';
import { GUTTER, TripMode, useHomePalette } from './HomeUI';

const MODES: { mode: TripMode; label: string; icon: string; about: string }[] = [
  { mode: 'OneWay', label: 'One way', icon: 'arrow-right', about: 'A driver takes you there in your own car.' },
  { mode: 'RoundedTrip', label: 'Round trip', icon: 'swap-horizontal', about: 'Your driver waits, then drives you back.' },
  { mode: 'Outstation', label: 'Outstation', icon: 'highway', about: 'Travel to another city, one way or return.' },
  { mode: 'Schedule', label: 'Schedule', icon: 'calendar-month-outline', about: 'Book from 30 minutes to 30 days ahead.' },
];

const PICKUP_TEXT: Record<Exclude<PickupStatus, 'ready'>, string> = {
  locating: 'Finding your location…',
  denied: 'Turn on location',
  failed: "Couldn't find you. Try again",
};

interface TripPlannerProps {
  mode: TripMode;
  onModeChange: (mode: TripMode) => void;
  pickupStatus: PickupStatus;
  pickupAddress: string | null;
  onLocate: () => void;
  onWhereTo: () => void;
}

export const TripPlanner: React.FC<TripPlannerProps> = ({
  mode,
  onModeChange,
  pickupStatus,
  pickupAddress,
  onLocate,
  onWhereTo,
}) => {
  const { palette } = useHomePalette();
  const locating = pickupStatus === 'locating';
  const pickup =
    pickupStatus === 'ready' ? pickupAddress ?? 'Your current location' : PICKUP_TEXT[pickupStatus];

  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
      <View style={styles.modes} accessibilityRole="tablist">
        {MODES.map(item => {
          const selected = item.mode === mode;
          const color = selected ? palette.link : palette.body;
          return (
            <TouchableOpacity
              key={item.mode}
              style={[styles.mode, selected && { backgroundColor: palette.tint }]}
              onPress={() => onModeChange(item.mode)}
              activeOpacity={0.7}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
            >
              <MaterialCommunityIcons name={item.icon} size={mS(24)} color={color} />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.1}
                style={[styles.modeLabel, { color }, selected && styles.modeSelected]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.about, { color: palette.body }]}>
        {MODES.find(item => item.mode === mode)?.about}
      </Text>

      <TouchableOpacity
        style={styles.pickup}
        onPress={onLocate}
        disabled={locating}
        activeOpacity={0.6}
        accessibilityRole="button"
        accessibilityLabel={`Pickup: ${pickup}`}
        accessibilityHint="Finds your location again"
      >
        <View style={[styles.dot, { borderColor: palette.link }]} />
        <View style={styles.pickupText}>
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.pickupLabel, { color: palette.body }]}>
            Pickup
          </Text>
          <Text
            maxFontSizeMultiplier={FONT_CAP}
            numberOfLines={1}
            style={[styles.pickupValue, { color: palette.heading }]}
          >
            {pickup}
          </Text>
        </View>
        {locating ? (
          <ActivityIndicator size="small" color={palette.link} />
        ) : (
          <MaterialCommunityIcons name="crosshairs-gps" size={mS(22)} color={palette.link} />
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.whereTo}
        onPress={onWhereTo}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Where to? Choose your destination"
      >
        <MaterialCommunityIcons name="magnify" size={mS(24)} color="#FFFFFF" />
        <Text maxFontSizeMultiplier={FONT_CAP} style={styles.whereToText}>
          Where to?
        </Text>
        <MaterialCommunityIcons name="arrow-right" size={mS(22)} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: GUTTER,
    padding: 12,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 6,
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  modes: { flexDirection: 'row' },
  mode: {
    flex: 1,
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 14,
    paddingHorizontal: 2,
  },
  modeLabel: { fontSize: SCREEN_WIDTH < 360 ? 11.5 : mS(13), fontWeight: '500' },
  modeSelected: { fontWeight: '700' },
  about: { fontSize: mS(14), lineHeight: mS(20), marginTop: 12, marginHorizontal: 6 },
  pickup: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14, marginVertical: 8, paddingHorizontal: 8 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 4 },
  pickupText: { flex: 1 },
  pickupLabel: { fontSize: mS(12), lineHeight: mS(16) },
  pickupValue: { fontSize: mS(15), lineHeight: mS(21), fontWeight: '600' },
  whereTo: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    borderRadius: 29,
    backgroundColor: BRAND,
  },
  whereToText: { flex: 1, color: '#FFFFFF', fontSize: mS(18), fontWeight: '700' },
});
