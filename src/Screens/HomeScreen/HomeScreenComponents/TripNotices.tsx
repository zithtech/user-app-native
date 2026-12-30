import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { RootState } from '../../../redux/store';
import {
  BookedTripScreen_Nav,
  OngoingTripsList_Nav,
  ScheduledTripsList_Nav,
} from '../../../Navigations/navigations';
import { mS } from '../../../lib/responsive';
import { BRAND, FONT_CAP } from '../../Auth/AuthUI';
import { GUTTER, useHomePalette } from './HomeUI';

export const STATUS_TEXT: Record<string, string> = {
  REQUESTED: 'Finding your driver',
  ACCEPTED: 'Driver confirmed',
  ARRIVING: 'Your driver is on the way',
  ARRIVED: 'Your driver has arrived',
  VERIFICATION_PENDING: 'Your driver has arrived',
  LIVE: 'Trip in progress',
  DESTINATION_REACHED: 'You have arrived',
  WAITING: 'Your driver is waiting',
  DAY_HALT: 'Halted for the night',
  RETURN_STARTED: 'On the way back',
  RETURN_REACHED: 'Back where you started',
};

const formatStart = (value: unknown) => {
  const date = new Date(value as string);
  if (!value || Number.isNaN(date.getTime())) return null;
  const day = date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const time = date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  return `${day}, ${time}`;
};

const startTime = (trip: any) => new Date(trip.scheduled_start_time || 0).getTime();

interface NoticeProps {
  icon: string;
  title: string;
  detail?: string | null;
  strong?: boolean;
  onPress: () => void;
}

const Notice: React.FC<NoticeProps> = ({ icon, title, detail, strong, onPress }) => {
  const { palette } = useHomePalette();
  return (
    <TouchableOpacity
      style={[styles.notice, { backgroundColor: strong ? BRAND : palette.surface }]}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
    >
      <MaterialCommunityIcons name={icon} size={mS(24)} color={strong ? '#FFFFFF' : palette.link} />
      <View style={styles.text}>
        <Text
          maxFontSizeMultiplier={FONT_CAP}
          numberOfLines={1}
          style={[styles.title, { color: strong ? '#FFFFFF' : palette.heading }]}
        >
          {title}
        </Text>
        {!!detail && (
          <Text
            maxFontSizeMultiplier={FONT_CAP}
            numberOfLines={1}
            style={[styles.detail, { color: strong ? '#FFFFFF' : palette.body }]}
          >
            {detail}
          </Text>
        )}
      </View>
      <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={strong ? '#FFFFFF' : palette.body} />
    </TouchableOpacity>
  );
};

/** The trip happening now and, unless `activeOnly`, the next one booked. Renders nothing when there are none. */
export const TripNotices: React.FC<{ activeOnly?: boolean }> = ({ activeOnly }) => {
  const navigation = useNavigation<any>();
  const active = useSelector((state: RootState) => state.tripSlice.activeTrips);
  const scheduled = useSelector((state: RootState) => state.tripSlice.scheduledTrips);
  const next = [...scheduled].sort((a, b) => startTime(a) - startTime(b))[0];

  return (
    <>
      {active.length === 1 && (
        <Notice
          strong
          icon="car"
          title={STATUS_TEXT[active[0].trip_status] ?? 'Trip in progress'}
          detail={active[0].drop_address ? `To ${active[0].drop_address}` : null}
          onPress={() => navigation.navigate(BookedTripScreen_Nav, active[0])}
        />
      )}
      {active.length > 1 && (
        <Notice
          strong
          icon="car-multiple"
          title={`${active.length} trips in progress`}
          detail="See them all"
          onPress={() => navigation.navigate(OngoingTripsList_Nav)}
        />
      )}
      {next && !activeOnly && (
        <Notice
          icon="calendar-clock"
          title={scheduled.length === 1 ? 'Upcoming trip' : `${scheduled.length} upcoming trips`}
          detail={formatStart(next.scheduled_start_time) ?? next.drop_address}
          onPress={() => navigation.navigate(ScheduledTripsList_Nav)}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  notice: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: GUTTER,
    marginBottom: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    elevation: 3,
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  text: { flex: 1 },
  title: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  detail: { fontSize: mS(13), lineHeight: mS(18) },
});
