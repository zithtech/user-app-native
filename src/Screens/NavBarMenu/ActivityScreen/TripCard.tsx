import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Skeleton from '../../../Components/Skeleton';
import { CancelBy, RideType, TripStatus } from '../../../enums/trip.enum';
import { mS } from '../../../lib/responsive';
import { Trip } from '../../../types/trip';
import { firstName, riderOf } from '../../../utils/rider';
import { isFareEstimate } from '../../../utils/tripFare';
import { FONT_CAP } from '../../Auth/AuthUI';
import { formatRupees, GUTTER, TRIP_LOOK, TripMode, useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';
import { STATUS_TEXT } from '../../HomeScreen/HomeScreenComponents/TripNotices';

const MODES: Record<RideType, TripMode> = {
  [RideType.ONE_WAY]: 'OneWay',
  [RideType.ROUND_TRIP]: 'RoundedTrip',
  [RideType.OUTSTATION_ONE_WAY]: 'Outstation',
  [RideType.OUTSTATION_ROUND_TRIP]: 'Outstation',
  [RideType.SCHEDULED]: 'Schedule',
};

export const tripMode = (trip: Trip): TripMode => MODES[trip.ride_type] ?? 'OneWay';

export const tripTime = (trip: Trip) => {
  const value = trip.scheduled_start_time || trip.original_scheduled_start_time || trip.created_at;
  const time = value ? new Date(value).getTime() : NaN;
  return Number.isNaN(time) ? null : time;
};

const DAY = 86400000;

const midnight = (time: number) => new Date(time).setHours(0, 0, 0, 0);

/** "Today", "Tomorrow" and "Yesterday" where they apply, otherwise the date. */
const formatTime = (time: number | null) => {
  if (time === null) return 'Date not available';
  const date = new Date(time);
  const days = Math.round((midnight(time) - midnight(Date.now())) / DAY);
  const day =
    { '0': 'Today', '1': 'Tomorrow', '-1': 'Yesterday' }[String(days)] ??
    date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  return `${day}, ${date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`;
};

/** How long until a trip starts, or null once its time has come. */
export const timeUntil = (time: number | null) => {
  const minutes = time === null ? 0 : Math.round((time - Date.now()) / 60000);
  if (minutes <= 0) return null;
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `in ${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  const days = Math.round((midnight(time!) - midnight(Date.now())) / DAY);
  return `in ${days} ${days === 1 ? 'day' : 'days'}`;
};

const CANCELLED_BY: Record<string, string> = {
  [CancelBy.USER]: 'Cancelled by you',
  [CancelBy.DRIVER]: 'Cancelled by driver',
  [CancelBy.ADMIN]: 'Cancelled by T2Drive',
  [CancelBy.SYSTEM]: 'Cancelled by T2Drive',
};

const describeStatus = (trip: Trip): { text: string; icon: string; tone: 'success' | 'error' | 'link' } => {
  switch (trip.trip_status) {
    case TripStatus.COMPLETED:
      return { text: 'Completed', icon: 'check-circle', tone: 'success' };
    case TripStatus.CANCELLED:
      return { text: CANCELLED_BY[trip.cancel_by ?? ''] ?? 'Cancelled', icon: 'close-circle', tone: 'error' };
    case TripStatus.MID_CANCELLED:
      return { text: 'Ended early', icon: 'close-circle', tone: 'error' };
    default:
      return { text: STATUS_TEXT[trip.trip_status] ?? 'Booked', icon: 'clock-outline', tone: 'link' };
  }
};

interface TripCardProps {
  trip: Trip;
  onPress: () => void;
  /** The button at the bottom right, such as "Book again". */
  action?: string;
  onAction?: () => void;
  /** Outlines the next trip to come. */
  highlight?: boolean;
}

export const TripCard: React.FC<TripCardProps> = ({ trip, onPress, action, onAction, highlight }) => {
  const { isDark, palette } = useHomePalette();
  const look = TRIP_LOOK[tripMode(trip)];
  const color = isDark ? look.darkColor : look.color;
  const title = trip.ride_type === RideType.SCHEDULED ? 'Scheduled' : look.title;
  const status = describeStatus(trip);
  const rider = riderOf(trip);
  const driver = status.tone === 'error' ? null : trip.driver_details?.full_name;

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: palette.surface, borderColor: highlight ? palette.link : palette.line }]}
      onPress={onPress}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityHint="Opens trip details"
    >
      <View style={styles.top}>
        <View style={[styles.icon, { backgroundColor: color + (isDark ? '33' : '1F') }]}>
          <MaterialCommunityIcons name={look.icon} size={mS(21)} color={color} />
        </View>
        <View style={styles.flex}>
          <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.title, { color: palette.heading }]}>
            {title}
          </Text>
          <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.detail, { color: palette.body }]}>
            {formatTime(tripTime(trip))}
            {rider ? ` · For ${firstName(rider.name)}` : ''}
          </Text>
        </View>
        <Text
          maxFontSizeMultiplier={FONT_CAP}
          style={[
            styles.fare,
            { color: palette.heading },
            trip.trip_status === TripStatus.CANCELLED && [styles.struck, { color: palette.body }],
          ]}
        >
          {isFareEstimate(trip) ? 'Est. ' : ''}
          {formatRupees(trip.total_fare)}
        </Text>
      </View>

      <View style={styles.route}>
        <View style={styles.rail}>
          <View style={[styles.start, { borderColor: palette.link }]} />
          <View style={[styles.line, { backgroundColor: palette.line }]} />
          <MaterialCommunityIcons name="map-marker" size={mS(17)} color={palette.error} />
        </View>
        <View style={[styles.flex, styles.stops]}>
          <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.pickup, { color: palette.body }]}>
            {trip.pickup_address || 'Pickup not available'}
          </Text>
          <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.drop, { color: palette.heading }]}>
            {trip.drop_address || 'Destination not available'}
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <MaterialCommunityIcons name={status.icon} size={mS(17)} color={palette[status.tone]} />
        <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.status, { color: palette[status.tone] }]}>
          {driver ? `${status.text} · ${driver}` : status.text}
        </Text>
        {action ? (
          <TouchableOpacity
            style={[styles.again, { backgroundColor: palette.tint }]}
            onPress={onAction}
            hitSlop={8}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`${action}, trip to ${trip.drop_address}`}
          >
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.againText, { color: palette.link }]}>
              {action}
            </Text>
          </TouchableOpacity>
        ) : (
          <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={palette.body} />
        )}
      </View>
    </TouchableOpacity>
  );
};

export const TripCardSkeleton: React.FC = () => {
  const { palette } = useHomePalette();
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
      <View style={styles.top}>
        <Skeleton width={40} height={40} borderRadius={12} />
        <View style={[styles.flex, styles.skeletonLines]}>
          <Skeleton width="45%" height={14} />
          <Skeleton width="65%" height={12} />
        </View>
        <Skeleton width={52} height={16} />
      </View>
      <View style={[styles.skeletonLines, styles.skeletonRoute]}>
        <Skeleton width="80%" height={12} />
        <Skeleton width="70%" height={14} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { marginHorizontal: GUTTER, marginBottom: 12, padding: 12, paddingBottom: 10, borderRadius: 18, borderWidth: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  detail: { marginTop: 1, fontSize: mS(13), lineHeight: mS(18) },
  fare: { fontSize: mS(16), lineHeight: mS(22), fontWeight: '800' },
  struck: { fontWeight: '600', textDecorationLine: 'line-through' },
  route: { flexDirection: 'row', gap: 12, marginTop: 8 },
  rail: { width: 40, alignItems: 'center', paddingTop: 5 },
  start: { width: 10, height: 10, borderRadius: 5, borderWidth: 3 },
  line: { flex: 1, width: 2, marginVertical: 3, borderRadius: 1 },
  stops: { gap: 4 },
  pickup: { fontSize: mS(13), lineHeight: mS(19) },
  drop: { fontSize: mS(14), lineHeight: mS(20), fontWeight: '600' },
  footer: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, paddingLeft: 11 },
  status: { flex: 1, marginLeft: 18, fontSize: mS(13), lineHeight: mS(18), fontWeight: '600' },
  again: { minHeight: 34, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 17 },
  againText: { fontSize: mS(13), fontWeight: '700' },
  skeletonLines: { gap: 8 },
  skeletonRoute: { marginTop: 18, marginBottom: 12 },
});
