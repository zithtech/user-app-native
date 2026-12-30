import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS, SCREEN_WIDTH } from '../../../lib/responsive';
import { clockTime, dayName, formatMinutes, HourChoice, MONTHS, timeUntil } from '../../../utils/booking';
import { FONT_CAP } from '../../Auth/AuthUI';
import { GUTTER, TRIP_LOOK, TripMode, useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';

const MODES: TripMode[] = ['OneWay', 'RoundedTrip', 'Outstation', 'Schedule'];

const ABOUT: Record<TripMode, string> = {
  OneWay: 'A driver takes you there in your own car.',
  RoundedTrip: 'Your driver waits, then drives you back.',
  Outstation: 'Travel to another city, one way or return.',
  Schedule: 'Book from 30 minutes to 30 days ahead.',
};

/** The blue foot of the header: the kind of trip, over a road. */
export const TripScene: React.FC<{ mode: TripMode; onChange: (mode: TripMode) => void }> = ({ mode, onChange }) => {
  const { isDark } = useHomePalette();
  return (
    <LinearGradient colors={isDark ? ['#071C48', '#0B3180'] : ['#0050D0', '#1F78FF']} style={styles.scene}>
      <Svg width="100%" height="100%" viewBox="0 0 400 180" preserveAspectRatio="xMidYMax slice" style={StyleSheet.absoluteFill}>
        <Circle cx={352} cy={96} r={62} fill="#FFFFFF" opacity={0.07} />
        <Path d="M-20 176C70 104 150 190 236 132S352 96 430 118" stroke="#FFFFFF" strokeOpacity={0.1} strokeWidth={34} fill="none" />
        <Path
          d="M-20 176C70 104 150 190 236 132S352 96 430 118"
          stroke="#FFFFFF"
          strokeOpacity={0.35}
          strokeWidth={2.5}
          strokeDasharray="12 12"
          fill="none"
        />
      </Svg>
      <View style={styles.sceneFit}>
        <View style={styles.modes} accessibilityRole="tablist">
          {MODES.map(item => {
            const selected = item === mode;
            const { title, icon, color } = TRIP_LOOK[item];
            return (
              <TouchableOpacity
                key={item}
                style={[styles.mode, selected && styles.modeOn]}
                onPress={() => onChange(item)}
                activeOpacity={0.8}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
              >
                <MaterialCommunityIcons name={icon} size={mS(22)} color={selected ? color : '#FFFFFF'} />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  maxFontSizeMultiplier={1.1}
                  style={[styles.modeText, selected && styles.modeTextOn]}
                >
                  {title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} adjustsFontSizeToFit style={styles.about}>
          {ABOUT[mode]}
        </Text>
      </View>
    </LinearGradient>
  );
};

interface PlaceRowProps {
  label: string;
  value: string;
  address?: string;
  placeholder: string;
  icon: string;
  tone: string;
  onPress: () => void;
}

const PlaceRow: React.FC<PlaceRowProps> = ({ label, value, address, placeholder, icon, tone, onPress }) => {
  const { isDark, palette } = useHomePalette();
  return (
    <TouchableOpacity
      style={styles.place}
      onPress={onPress}
      activeOpacity={0.6}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value || placeholder}`}
    >
      <View style={[styles.placeIcon, { backgroundColor: tone + (isDark ? '33' : '1F') }]}>
        <MaterialCommunityIcons name={icon} size={mS(20)} color={tone} />
      </View>
      <View style={styles.flex}>
        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.small, { color: palette.body }]}>
          {label}
        </Text>
        <Text
          maxFontSizeMultiplier={FONT_CAP}
          numberOfLines={1}
          style={[styles.placeValue, { color: value ? palette.heading : palette.link }]}
        >
          {value || placeholder}
        </Text>
        {!!value && !!address && address !== value && (
          <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.small, { color: palette.body }]}>
            {address}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const Fact: React.FC<{ icon: string; text: string; color: string; darkColor: string }> = ({ icon, text, color, darkColor }) => {
  const { isDark, palette } = useHomePalette();
  const tone = isDark ? darkColor : color;
  return (
    <View style={[styles.fact, { backgroundColor: tone + (isDark ? '26' : '14') }]}>
      <MaterialCommunityIcons name={icon} size={mS(19)} color={tone} />
      <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.routeText, { color: palette.heading }]}>
        {text}
      </Text>
    </View>
  );
};

interface RouteCardProps {
  pickup: string;
  pickupAddress?: string;
  destination: string;
  destinationAddress?: string;
  locating: boolean;
  /** Undefined until both places are known. */
  distanceKm?: number;
  minutes?: number;
  measuring: boolean;
  onPickup: () => void;
  onDestination: () => void;
  onLocate: () => void;
  onSwap: () => void;
}

export const RouteCard: React.FC<RouteCardProps> = props => {
  const { isDark, palette } = useHomePalette();
  const green = isDark ? '#34D399' : '#059669';
  const red = isDark ? '#F87171' : '#DC2626';
  const button = { backgroundColor: palette.tint };
  return (
    <View style={[styles.card, styles.raised, { backgroundColor: palette.surface, borderColor: palette.line }]}>
      <View style={styles.placeLine}>
        <PlaceRow
          label="Pickup"
          value={props.pickup}
          address={props.pickupAddress}
          placeholder={props.locating ? 'Finding your location…' : 'Choose pickup'}
          icon="circle-slice-8"
          tone={green}
          onPress={props.onPickup}
        />
        <TouchableOpacity
          style={[styles.side, button]}
          onPress={props.onLocate}
          disabled={props.locating}
          accessibilityRole="button"
          accessibilityLabel="Use my current location for pickup"
        >
          {props.locating ? (
            <ActivityIndicator size="small" color={palette.link} />
          ) : (
            <MaterialCommunityIcons name="crosshairs-gps" size={mS(22)} color={palette.link} />
          )}
        </TouchableOpacity>
      </View>
      <View style={styles.join}>
        <View style={styles.dots}>
          {[0, 1, 2].map(dot => (
            <View key={dot} style={[styles.dot, { backgroundColor: palette.fieldBorder }]} />
          ))}
        </View>
        <View style={[styles.rule, { backgroundColor: palette.line }]} />
      </View>
      <View style={styles.placeLine}>
        <PlaceRow
          label="Destination"
          value={props.destination}
          address={props.destinationAddress}
          placeholder="Where to?"
          icon="map-marker"
          tone={red}
          onPress={props.onDestination}
        />
        <TouchableOpacity
          style={[styles.side, button]}
          onPress={props.onSwap}
          accessibilityRole="button"
          accessibilityLabel="Swap pickup and destination"
        >
          <MaterialCommunityIcons name="swap-vertical" size={mS(24)} color={palette.link} />
        </TouchableOpacity>
      </View>
      {(props.measuring || !!props.distanceKm) && (
        <View style={styles.route}>
          {props.measuring || !props.distanceKm ? (
            <Fact icon="map-marker-distance" text="Measuring your route…" color="#0066FF" darkColor="#93C5FD" />
          ) : (
            <>
              <Fact icon="map-marker-distance" text={`${props.distanceKm} km`} color="#0066FF" darkColor="#93C5FD" />
              <Fact icon="clock-fast" text={formatMinutes(props.minutes || 0)} color="#C2570C" darkColor="#FB923C" />
            </>
          )}
        </View>
      )}
    </View>
  );
};

/** Big tiles for how long the driver is needed. */
export const HourTiles: React.FC<{ choices: HourChoice[]; value?: number; onChange: (value: number) => void }> = ({
  choices,
  value,
  onChange,
}) => {
  const { palette } = useHomePalette();
  const width = choices.length === 5 ? '18.4%' : '23.4%';
  return (
    <View style={[styles.hours, choices.length === 5 && styles.hoursFive]}>
      {choices.map(choice => {
        const selected = choice.value === value;
        return (
          <TouchableOpacity
            key={choice.value}
            style={[
              styles.hour,
              { width, backgroundColor: palette.surface, borderColor: palette.line },
              selected && styles.on,
            ]}
            onPress={() => onChange(choice.value)}
            activeOpacity={0.8}
            accessibilityRole="radio"
            accessibilityLabel={`${choice.amount} ${choice.unit}`}
            accessibilityState={{ checked: selected }}
          >
            <Text maxFontSizeMultiplier={1.1} style={[styles.hourAmount, { color: selected ? '#FFFFFF' : palette.heading }]}>
              {choice.amount}
            </Text>
            <Text maxFontSizeMultiplier={1.1} style={[styles.hourUnit, { color: selected ? '#FFFFFF' : palette.body }]}>
              {choice.unit}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export interface Choice<T> {
  label: string;
  value: T;
  icon: string;
}

interface SegmentsProps<T> {
  choices: Choice<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** A few choices in one quiet row; the chosen one is raised. */
export const Segments = <T extends string>({ choices, value, onChange }: SegmentsProps<T>) => {
  const { isDark, palette } = useHomePalette();
  return (
    <View style={[styles.track, { backgroundColor: isDark ? '#FFFFFF12' : '#E8EDF4' }]} accessibilityRole="radiogroup">
      {choices.map(choice => {
        const selected = String(choice.value).toLowerCase() === String(value).toLowerCase();
        return (
          <TouchableOpacity
            key={choice.value}
            style={[styles.segment, selected && styles.segmentOn, selected && { backgroundColor: isDark ? '#FFFFFF2E' : '#FFFFFF' }]}
            onPress={() => onChange(choice.value)}
            activeOpacity={0.7}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
          >
            <MaterialCommunityIcons name={choice.icon} size={mS(20)} color={selected ? palette.link : palette.body} />
            <Text
              maxFontSizeMultiplier={1.1}
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.segmentText, { color: palette.body }, selected && { color: palette.heading, fontWeight: '700' }]}
            >
              {choice.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

interface TileProps {
  icon: string;
  title: string;
  detail: string;
  color: string;
  darkColor: string;
  /** Left out for a tile that opens something. */
  selected?: boolean;
  error?: boolean;
  onPress: () => void;
}

/** Half a row: a choice, or something to fill in. */
export const Tile: React.FC<TileProps> = ({ icon, title, detail, color, darkColor, selected, error, onPress }) => {
  const { isDark, palette } = useHomePalette();
  const tone = isDark ? darkColor : color;
  return (
    <TouchableOpacity
      style={[
        styles.tile,
        { backgroundColor: selected ? palette.tint : palette.surface, borderColor: palette.line },
        selected && { borderColor: palette.link },
        error && { borderColor: palette.error },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole={selected === undefined ? 'button' : 'radio'}
      accessibilityState={selected === undefined ? undefined : { checked: selected }}
    >
      <View style={[styles.tileIcon, { backgroundColor: selected ? color : tone + (isDark ? '33' : '1F') }]}>
        <MaterialCommunityIcons name={icon} size={mS(20)} color={selected ? '#FFFFFF' : tone} />
      </View>
      <View style={styles.flex}>
        <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.tileTitle, { color: palette.heading }]}>
          {title}
        </Text>
        <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.small, { color: palette.body }]}>
          {detail}
        </Text>
      </View>
      {selected && (
        <View style={[styles.tileTick, { backgroundColor: palette.surface }]}>
          <MaterialCommunityIcons name="check-circle" size={mS(20)} color={palette.link} />
        </View>
      )}
    </TouchableOpacity>
  );
};

/** A day as a page torn from a calendar. */
const CalendarPage: React.FC<{ day: Date | null }> = ({ day }) => {
  const { isDark, palette } = useHomePalette();
  return (
    <View style={[styles.page, { backgroundColor: isDark ? palette.background : '#FFFFFF', borderColor: palette.line }]}>
      <View style={styles.pageTop}>
        <Text maxFontSizeMultiplier={1} style={styles.pageMonth}>
          {day ? MONTHS[day.getMonth()].toUpperCase() : 'DATE'}
        </Text>
      </View>
      {day ? (
        <Text maxFontSizeMultiplier={1} style={[styles.pageDay, { color: palette.heading }]}>
          {day.getDate()}
        </Text>
      ) : (
        <MaterialCommunityIcons name="plus" size={mS(24)} color={palette.link} style={styles.pagePlus} />
      )}
    </View>
  );
};

/** When the driver should come, or the way to choose it. */
export const MomentCard: React.FC<{ moment: Date | null; error?: boolean; onPress: () => void }> = ({ moment, error, onPress }) => {
  const { palette } = useHomePalette();
  const title = moment ? `${dayName(moment)}, ${clockTime(moment)}` : 'Pick date and time';
  return (
    <TouchableOpacity
      style={[
        styles.moment,
        { backgroundColor: palette.surface, borderColor: error ? palette.error : moment ? palette.line : palette.link },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={moment ? `${title}. Change date and time` : title}
    >
      <CalendarPage day={moment} />
      <View style={styles.flex}>
        <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.momentTitle, { color: moment ? palette.heading : palette.link }]}>
          {title}
        </Text>
        <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.small, { color: error ? palette.error : palette.body }]}>
          {moment ? timeUntil(moment) : 'From 30 minutes to 30 days ahead'}
        </Text>
      </View>
      <MaterialCommunityIcons name={moment ? 'pencil-outline' : 'chevron-right'} size={mS(22)} color={palette.link} />
    </TouchableOpacity>
  );
};

const PROMISES = [
  { icon: 'shield-check-outline', title: 'Verified driver', text: 'Checked before they can take trips' },
  { icon: 'car-key', title: 'Your own car', text: 'You ride, the driver takes the wheel' },
  { icon: 'currency-inr', title: 'Estimated fare first', text: 'You see it before you book' },
];

export const Promises: React.FC = () => {
  const { palette } = useHomePalette();
  return (
    <View style={styles.promises}>
      {PROMISES.map(({ icon, title, text }, index) => (
        <View key={title} style={styles.promise} accessible>
          <MaterialCommunityIcons name={icon} size={mS(22)} color={palette.link} />
          <View style={[styles.promiseText, index > 0 && { borderTopWidth: 1, borderTopColor: palette.line }]}>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.promiseTitle, { color: palette.heading }]}>
              {title}
            </Text>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.small, { color: palette.body }]}>
              {text}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scene: { overflow: 'hidden', paddingTop: 6, paddingBottom: 48, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  sceneFit: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: GUTTER },
  modes: { flexDirection: 'row', padding: 4, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)' },
  mode: { flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 16, paddingHorizontal: 3 },
  modeOn: { backgroundColor: '#FFFFFF' },
  modeText: { color: '#FFFFFF', fontSize: SCREEN_WIDTH < 360 ? 11.5 : mS(13), fontWeight: '600' },
  modeTextOn: { color: '#0F172A', fontWeight: '800' },
  about: { marginTop: 12, color: '#E3EDFF', fontSize: mS(14), lineHeight: mS(20), textAlign: 'center' },

  card: { borderWidth: 1, borderRadius: 22 },
  raised: {
    elevation: 4,
    shadowColor: '#0F172A',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    paddingVertical: 6,
  },
  placeLine: { flexDirection: 'row', alignItems: 'center', paddingRight: 12 },
  place: { flex: 1, minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14, paddingRight: 10, paddingVertical: 6 },
  placeIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  placeValue: { fontSize: mS(16), lineHeight: mS(22), fontWeight: '700' },
  small: { fontSize: mS(12.5), lineHeight: mS(17) },
  side: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  join: { flexDirection: 'row', alignItems: 'center', marginVertical: -4 },
  dots: { width: 38, marginLeft: 14, alignItems: 'center', gap: 3 },
  dot: { width: 3, height: 3, borderRadius: 2 },
  rule: { flex: 1, height: 1, marginLeft: 12, marginRight: 12 },
  route: { flexDirection: 'row', gap: 8, marginTop: 8, marginHorizontal: 10, marginBottom: 4 },
  fact: { flex: 1, minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 8, borderRadius: 14 },
  routeText: { fontSize: mS(14), lineHeight: mS(19), fontWeight: '700' },

  hours: { flexDirection: 'row', flexWrap: 'wrap', gap: '2.13%', rowGap: 8 },
  hoursFive: { gap: '2%' },
  hour: { minHeight: 62, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 16 },
  hourAmount: { fontSize: mS(19), lineHeight: mS(24), fontWeight: '800' },
  hourUnit: { fontSize: mS(12), lineHeight: mS(16), fontWeight: '500' },
  on: { backgroundColor: '#0066FF', borderColor: '#0066FF' },

  track: { flexDirection: 'row', padding: 3, borderRadius: 16 },
  segment: { flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 3, borderRadius: 13 },
  segmentOn: { elevation: 1, shadowColor: '#0F172A', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  segmentText: { fontSize: mS(13), lineHeight: mS(17), fontWeight: '500' },
  tile: { flex: 1, minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1.5, borderRadius: 18 },
  tileIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  tileTick: { position: 'absolute', top: -8, right: -6, borderRadius: 12 },
  moment: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1.5, borderRadius: 20 },
  momentTitle: { fontSize: mS(17), lineHeight: mS(23), fontWeight: '800' },
  page: { width: 52, height: 56, alignItems: 'center', overflow: 'hidden', borderWidth: 1, borderRadius: 14 },
  pageTop: { width: '100%', height: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#7C3AED' },
  pageMonth: { color: '#FFFFFF', fontSize: 11, lineHeight: 14, fontWeight: '800', letterSpacing: 0.6 },
  pageDay: { fontSize: 21, lineHeight: 33, fontWeight: '800' },
  pagePlus: { marginTop: 4 },
  promises: { paddingHorizontal: 4 },
  promise: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  promiseText: { flex: 1, paddingVertical: 12 },
  promiseTitle: { fontSize: mS(15), lineHeight: mS(21), fontWeight: '700' },
  tileTitle: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
});
