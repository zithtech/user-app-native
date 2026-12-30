import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import formatDate from '../../Components/FormatDate';
import { mS } from '../../lib/responsive';
import { useCheckReferralEligibilityQuery } from '../../service/referralApi';
import { Trip } from '../../types/trip';
import { formatMinutes } from '../../utils/booking';
import { formatMobile, riderOf } from '../../utils/rider';
import { FONT_CAP } from '../Auth/AuthUI';
import { useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';
import DriverSelectionPage from './DriverSelectionPage';

interface SelectionPageProps {
  TripPayload: Partial<Trip>;
  setTripPayload: React.Dispatch<React.SetStateAction<Partial<Trip>>>;
}

const Fact: React.FC<{ icon: string; label: string; value: string; color: string; darkColor: string }> = ({
  icon,
  label,
  value,
  color,
  darkColor,
}) => {
  const { isDark, palette } = useHomePalette();
  const tone = isDark ? darkColor : color;
  return (
    <View style={[styles.fact, { backgroundColor: tone + (isDark ? '26' : '14') }]}>
      <MaterialCommunityIcons name={icon} size={mS(20)} color={tone} />
      <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} adjustsFontSizeToFit style={[styles.value, { color: palette.heading }]}>
        {value}
      </Text>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.label, { color: palette.body }]}>
        {label}
      </Text>
    </View>
  );
};

/** The last step of booking: the trip in short, then its fare. */
const SelectionPage: React.FC<SelectionPageProps> = ({ TripPayload, setTripPayload }) => {
  const { isDark, palette } = useHomePalette();
  const { data: eligibility } = useCheckReferralEligibilityQuery();
  const firstRide = eligibility?.data?.isReferred && eligibility?.data?.isEligible;
  const green = isDark ? '#34D399' : '#047857';

  const start = TripPayload.booking_type === 'SCHEDULED' && TripPayload.scheduled_start_time ? new Date(TripPayload.scheduled_start_time) : null;
  const car = [TripPayload.vehicle_model || TripPayload.vehicle_name, TripPayload.vehicle_number].filter(Boolean).join('  ·  ');
  const passenger = riderOf(TripPayload);

  const line = (icon: string, text: string) => (
    <View style={styles.line}>
      <MaterialCommunityIcons name={icon} size={mS(20)} color={palette.link} />
      <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.lineText, { color: palette.heading }]}>
        {text}
      </Text>
    </View>
  );

  return (
    <DriverSelectionPage TripPayload={TripPayload} setTripPayload={setTripPayload}>
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
        <View style={styles.facts}>
          <Fact icon="map-marker-distance" label="Distance" value={`${TripPayload.distance_km ?? '–'} km`} color="#2563EB" darkColor="#60A5FA" />
          <Fact
            icon="clock-fast"
            label={TripPayload.ride_type?.includes('ROUND_TRIP') ? 'Drive each way' : 'Drive time'}
            value={TripPayload.trip_duration_minutes ? formatMinutes(TripPayload.trip_duration_minutes) : '–'}
            color="#C2570C"
            darkColor="#FB923C"
          />
          <Fact
            icon={start ? 'calendar-clock' : 'flash'}
            label={start ? start.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }) : 'Next free driver'}
            // The year is never in doubt: trips are at most 30 days away.
            value={start ? formatDate(start).split(' ').slice(0, 2).join(' ') : 'Now'}
            color="#7C3AED"
            darkColor="#A78BFA"
          />
        </View>
        {!!car && line('car-side', car)}
        {passenger && line('account-heart-outline', `For ${passenger.name}  ·  ${formatMobile(passenger.phone)}`)}
      </View>
      {firstRide && (
        <View style={[styles.offer, { backgroundColor: green + (isDark ? '26' : '17') }]}>
          <MaterialCommunityIcons name="gift-outline" size={mS(22)} color={green} />
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.offerText, { color: palette.heading }]}>
            You have a first ride offer
          </Text>
        </View>
      )}
    </DriverSelectionPage>
  );
};

const styles = StyleSheet.create({
  card: { padding: 10, borderWidth: 1, borderRadius: 22 },
  facts: { flexDirection: 'row', gap: 8 },
  fact: { flex: 1, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 6, borderRadius: 16 },
  value: { marginTop: 4, fontSize: mS(15), lineHeight: mS(20), fontWeight: '800' },
  label: { fontSize: mS(12), lineHeight: mS(16) },
  line: { minHeight: 34, marginTop: 4, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6 },
  lineText: { flex: 1, fontSize: mS(14), lineHeight: mS(19), fontWeight: '600' },
  offer: { minHeight: 48, marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: 16 },
  offerText: { flex: 1, fontSize: mS(14), lineHeight: mS(20), fontWeight: '700' },
});

export default SelectionPage;
