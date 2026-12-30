import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { RideDetails_Nav } from '../../../Navigations/navigations';
import { useGetAvailableCouponsQuery } from '../../../service/couponApi';
import { SavedLocation } from '../../../service/utils/storage';
import { mS } from '../../../lib/responsive';
import { Trip } from '../../../types/trip';
import { offersFrom } from '../../../utils/offers';
import { FONT_CAP } from '../../Auth/AuthUI';
import { formatRupees, GUTTER, Section, useHomePalette } from './HomeUI';

export interface Destination {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

type OnDestination = (destination: Destination) => void;

/** Rounded surface holding rows separated by hairlines. */
const Card: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { palette } = useHomePalette();
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>{children}</View>
  );
};

const Divider: React.FC = () => {
  const { palette } = useHomePalette();
  return <View style={[styles.divider, { backgroundColor: palette.line }]} />;
};

const PLACE_ICONS: Record<string, string> = { home: 'home-outline', work: 'briefcase-outline', office: 'briefcase-outline' };

export const SavedPlaces: React.FC<{ places: SavedLocation[]; onSelect: OnDestination }> = ({ places, onSelect }) => {
  const { palette } = useHomePalette();
  const shown = places.filter(place => place.address && place.lat && place.lng).slice(0, 3);
  if (!shown.length) return null;

  return (
    <Section title="Saved places">
      <Card>
        {shown.map((place, index) => {
          const name = place.showname || place.name;
          return (
            <React.Fragment key={place.id || place.address}>
              {index > 0 && <Divider />}
              <TouchableOpacity
                style={styles.row}
                onPress={() => onSelect(place)}
                activeOpacity={0.6}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons
                  name={PLACE_ICONS[name?.toLowerCase()] ?? 'star-outline'}
                  size={mS(24)}
                  color={palette.link}
                />
                <View style={styles.rowText}>
                  <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.rowTitle, { color: palette.heading }]}>
                    {name}
                  </Text>
                  <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.rowDetail, { color: palette.body }]}>
                    {place.address}
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={palette.body} />
              </TouchableOpacity>
            </React.Fragment>
          );
        })}
      </Card>
    </Section>
  );
};

const tripDate = (trip: Trip) => {
  const value = trip.scheduled_start_time || trip.created_at;
  return value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : null;
};

interface RecentTripsProps {
  trips: Trip[];
  onSeeAll: () => void;
  onBookAgain: (trip: Trip) => void;
}

export const RecentTrips: React.FC<RecentTripsProps> = ({ trips, onSeeAll, onBookAgain }) => {
  const { palette } = useHomePalette();
  const navigation = useNavigation<any>();
  if (!trips.length) return null;

  return (
    <Section title="Recent trips" action="See all" onAction={onSeeAll}>
      <Card>
        {trips.slice(0, 3).map((trip, index) => (
          <React.Fragment key={trip.trip_id}>
            {index > 0 && <Divider />}
            <View style={styles.tripRow}>
              <TouchableOpacity
                style={styles.tripMain}
                onPress={() => navigation.navigate(RideDetails_Nav, { rideData: trip })}
                activeOpacity={0.6}
                accessibilityRole="button"
                accessibilityHint="Opens trip details"
              >
                <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.rowTitle, { color: palette.heading }]}>
                  {trip.drop_address || trip.pickup_address}
                </Text>
                <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.rowDetail, { color: palette.body }]}>
                  {[tripDate(trip), formatRupees(trip.total_fare)].filter(Boolean).join(' · ')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.again, { backgroundColor: palette.tint }]}
                onPress={() => onBookAgain(trip)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`Book again to ${trip.drop_address}`}
              >
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.againText, { color: palette.link }]}>
                  Book again
                </Text>
              </TouchableOpacity>
            </View>
          </React.Fragment>
        ))}
      </Card>
    </Section>
  );
};

export const Offer: React.FC = () => {
  const { palette } = useHomePalette();
  const focused = useIsFocused();
  const { data, isUninitialized, refetch } = useGetAvailableCouponsQuery();
  const [copied, setCopied] = useState('');

  // Home stays open behind a booking, so an offer may have been used since it was last seen.
  useEffect(() => {
    if (focused && !isUninitialized) refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused]);

  const offer = useMemo(() => offersFrom(data).find(item => item.state === 'ready'), [data]);
  if (!offer) return null;

  return (
    <View style={[styles.offer, { backgroundColor: palette.tint }]}>
      <MaterialCommunityIcons name="tag-outline" size={mS(24)} color={palette.link} />
      <View style={styles.rowText}>
        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.rowTitle, { color: palette.heading }]}>
          {offer.value} off your trip
        </Text>
        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.rowDetail, { color: palette.body }]}>
          Use code {offer.code}
        </Text>
      </View>
      <TouchableOpacity
        style={styles.copy}
        onPress={() => {
          Clipboard.setString(offer.code);
          setCopied(offer.code);
        }}
        accessibilityRole="button"
        accessibilityLabel={`Copy code ${offer.code}`}
      >
        <Text
          maxFontSizeMultiplier={FONT_CAP}
          accessibilityLiveRegion="polite"
          style={[styles.againText, { color: palette.link }]}
        >
          {copied === offer.code ? 'Copied' : 'Copy'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const STEPS = [
  { icon: 'map-marker-path', color: '#3B82F6', title: 'Set your trip', detail: 'Add pickup, drop and your car' },
  { icon: 'account-check', color: '#D97706', title: 'Pick a driver', detail: 'Basic, Elite or Premium' },
  { icon: 'steering', color: '#10B981', title: 'Sit back', detail: 'They come to you and drive your car' },
];

export const HowItWorks: React.FC = () => {
  const { isDark, palette } = useHomePalette();
  return (
    <Section title="How it works">
      <View style={[styles.card, styles.steps, { backgroundColor: palette.surface, borderColor: palette.line }]}>
        {STEPS.map((step, index) => (
          <View
            key={step.title}
            style={styles.step}
            accessible
            accessibilityLabel={`Step ${index + 1}. ${step.title}. ${step.detail}`}
          >
            {index > 0 && (
              <View style={styles.path}>
                {[0, 1, 2, 3].map(dot => (
                  <View key={dot} style={[styles.pathDot, { backgroundColor: palette.fieldBorder }]} />
                ))}
              </View>
            )}
            <View style={[styles.stepIcon, { backgroundColor: step.color + (isDark ? '33' : '1F') }]}>
              <MaterialCommunityIcons name={step.icon} size={mS(26)} color={step.color} />
              <View style={[styles.badge, { backgroundColor: palette.heading, borderColor: palette.surface }]}>
                <Text allowFontScaling={false} style={[styles.badgeText, { color: palette.surface }]}>
                  {index + 1}
                </Text>
              </View>
            </View>
            <Text maxFontSizeMultiplier={1.1} style={[styles.stepTitle, { color: palette.heading }]}>
              {step.title}
            </Text>
            <Text maxFontSizeMultiplier={1.1} style={[styles.stepDetail, { color: palette.body }]}>
              {step.detail}
            </Text>
          </View>
        ))}
      </View>
    </Section>
  );
};

const STEP_ICON = 56;

const styles = StyleSheet.create({
  card: { marginHorizontal: GUTTER, borderRadius: 18, borderWidth: 1, paddingHorizontal: 16 },
  divider: { height: StyleSheet.hairlineWidth },
  row: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  rowText: { flex: 1 },
  rowTitle: { fontSize: mS(15), lineHeight: mS(21), fontWeight: '600' },
  rowDetail: { fontSize: mS(13), lineHeight: mS(19) },
  tripRow: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12 },
  tripMain: { flex: 1, minHeight: 72, justifyContent: 'center' },
  again: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 24 },
  againText: { fontSize: mS(14), fontWeight: '700' },
  offer: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 24,
    marginHorizontal: GUTTER,
    paddingLeft: 16,
    paddingVertical: 8,
    borderRadius: 18,
  },
  copy: { minHeight: 48, minWidth: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 },
  steps: { flexDirection: 'row', paddingHorizontal: 6, paddingVertical: 18 },
  step: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  stepIcon: { width: STEP_ICON, height: STEP_ICON, borderRadius: STEP_ICON / 2, alignItems: 'center', justifyContent: 'center' },
  // Sits between this icon and the one before it.
  path: {
    position: 'absolute',
    top: STEP_ICON / 2 - 2,
    left: '-50%',
    right: '50%',
    marginHorizontal: STEP_ICON / 2 + 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pathDot: { width: 4, height: 4, borderRadius: 2 },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 11, lineHeight: 14, fontWeight: '700' },
  stepTitle: { marginTop: 10, fontSize: mS(14), lineHeight: mS(19), fontWeight: '700', textAlign: 'center' },
  stepDetail: { marginTop: 2, fontSize: mS(12), lineHeight: mS(17), textAlign: 'center' },
});
