import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS } from '../../../lib/responsive';
import { BRAND, FONT_CAP } from '../../Auth/AuthUI';
import { GUTTER, TRIP_LOOK, TripMode, useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';
import { DriverPortrait } from '../ServiceScreen/ServiceArt';
import { RouteMap } from './RouteMap';

export type TripTab = 'upcoming' | 'completed' | 'cancelled';

const ART_WIDTH = 280;
const ART_HEIGHT = 156;

const useArtColors = () => {
  const { isDark } = useHomePalette();
  return isDark
    ? { glow: '#0C2147', shape: '#16325F', page: '#1D3C70', grid: '#3B5C94' }
    : { glow: '#E3EDFD', shape: '#CFE0FB', page: '#FFFFFF', grid: '#D5E1F3' };
};

/** A calendar with a clock while there's nothing booked, or a tick when nothing was cancelled. */
const CalendarArt: React.FC<{ tick?: boolean }> = ({ tick }) => {
  const colors = useArtColors();
  const badge = tick ? '#16A34A' : '#F59E0B';
  return (
    <>
      <Svg width={ART_WIDTH} height={ART_HEIGHT} style={styles.layer}>
        <Ellipse cx={140} cy={82} rx={118} ry={70} fill={colors.glow} />
        <G fill={colors.shape}>
          <Circle cx={44} cy={52} r={6} />
          <Circle cx={240} cy={40} r={8} />
          <Circle cx={62} cy={116} r={4} />
          <Rect x={226} y={104} width={14} height={14} rx={4} transform="rotate(20 233 111)" />
        </G>
        <Ellipse cx={140} cy={148} rx={58} ry={5} fill={colors.shape} />
      </Svg>
      <View style={styles.layer}>
        <Svg width={ART_WIDTH} height={ART_HEIGHT}>
          <Rect x={86} y={26} width={108} height={104} rx={16} fill={colors.page} />
          <Path d="M86 52 V42 Q86 26 102 26 H178 Q194 26 194 42 V52 Z" fill={BRAND} />
          <Rect x={108} y={16} width={7} height={20} rx={3.5} fill="#0A3C9E" />
          <Rect x={165} y={16} width={7} height={20} rx={3.5} fill="#0A3C9E" />
          {[0, 1, 2].map(row =>
            [0, 1, 2, 3].map(column => (
              <Rect
                key={`${row}${column}`}
                x={100 + column * 22}
                y={64 + row * 20}
                width={14}
                height={12}
                rx={4}
                fill={!tick && row === 1 && column === 1 ? BRAND : colors.grid}
              />
            )),
          )}
          <Circle cx={192} cy={118} r={25} fill={colors.page} />
          <Circle cx={192} cy={118} r={20} fill={badge} />
          <Path
            d={tick ? 'M183 118 L190 125 L202 111' : 'M192 107 V119 L200 124'}
            stroke="#FFFFFF"
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      </View>
    </>
  );
};

const COPY: Record<TripTab, { title: string; detail: string; action?: string; mode: TripMode }> = {
  upcoming: {
    title: 'Where to next?',
    detail: 'You have no upcoming trips. Book a driver for today, or up to 30 days ahead.',
    action: 'Schedule a trip',
    mode: 'Schedule',
  },
  completed: {
    title: 'Your first trip starts here',
    detail: 'Book a driver for your own car. Your finished trips and receipts will be kept here.',
    action: 'Book a driver',
    mode: 'OneWay',
  },
  cancelled: { title: 'Nothing cancelled', detail: 'If a trip is ever cancelled, you will find it here.', mode: 'OneWay' },
};

interface EmptyTripsProps {
  tab: TripTab;
  onBook: (mode: TripMode) => void;
}

export const EmptyTrips: React.FC<EmptyTripsProps> = ({ tab, onBook }) => {
  const { isDark, palette } = useHomePalette();
  const { title, detail, action, mode } = COPY[tab];

  return (
    <View style={styles.empty}>
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
        <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {tab === 'completed' ? (
            <>
              <RouteMap />
              <View style={[styles.driver, { backgroundColor: palette.surface, borderColor: palette.line }]}>
                <View style={[styles.face, { backgroundColor: palette.tint }]}>
                  <DriverPortrait level="Elite" size={30} />
                </View>
                <Text maxFontSizeMultiplier={1.1} style={[styles.driverText, { color: palette.heading }]}>
                  Verified driver
                </Text>
                <MaterialCommunityIcons name="check-decagram" size={mS(18)} color="#16A34A" />
              </View>
            </>
          ) : (
            <View style={[styles.panel, { backgroundColor: palette.tint }]}>
              <View style={styles.art}>
                <CalendarArt tick={tab === 'cancelled'} />
              </View>
            </View>
          )}
        </View>
        <View style={styles.words}>
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: palette.heading }]}>
            {title}
          </Text>
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
            {detail}
          </Text>
          {action && (
            <TouchableOpacity
              style={[styles.button, styles.wide]}
              onPress={() => onBook(mode)}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Text maxFontSizeMultiplier={FONT_CAP} style={styles.buttonText}>
                {action}
              </Text>
              <MaterialCommunityIcons name="arrow-right" size={mS(20)} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>
      </View>
      {action && (
          <View style={styles.types}>
            {(Object.keys(TRIP_LOOK) as TripMode[])
              .filter(item => item !== mode)
              .map(item => {
                const look = TRIP_LOOK[item];
                const color = isDark ? look.darkColor : look.color;
                return (
                  <TouchableOpacity
                    key={item}
                    style={[styles.type, { backgroundColor: palette.surface, borderColor: palette.line }]}
                    onPress={() => onBook(item)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={`Book: ${look.title}`}
                  >
                    <View style={[styles.typeIcon, { backgroundColor: color + (isDark ? '33' : '1F') }]}>
                      <MaterialCommunityIcons name={look.icon} size={mS(20)} color={color} />
                    </View>
                    <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={[styles.typeText, { color: palette.heading }]}>
                      {look.title}
                    </Text>
                  </TouchableOpacity>
                );
              })}
          </View>
      )}
    </View>
  );
};

/** Shown when trips can't be loaded, or a search finds none. */
export const TripsMessage: React.FC<{ icon: string; title: string; detail: string; action: string; onAction: () => void }> = ({
  icon,
  title,
  detail,
  action,
  onAction,
}) => {
  const { palette } = useHomePalette();
  return (
    <View style={styles.empty}>
      <View style={[styles.messageIcon, { backgroundColor: palette.tint }]}>
        <MaterialCommunityIcons name={icon} size={mS(38)} color={palette.link} />
      </View>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: palette.heading }]}>
        {title}
      </Text>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
        {detail}
      </Text>
      <TouchableOpacity style={styles.button} onPress={onAction} activeOpacity={0.85} accessibilityRole="button">
        <Text maxFontSizeMultiplier={FONT_CAP} style={styles.buttonText}>
          {action}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: GUTTER, paddingBottom: 16 },
  art: { width: ART_WIDTH, height: ART_HEIGHT },
  layer: { position: 'absolute', left: 0, top: 0 },
  card: { width: '100%', maxWidth: 440, borderRadius: 24, borderWidth: 1, overflow: 'hidden' },
  panel: { alignItems: 'center', paddingVertical: 12 },
  driver: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: -21,
    padding: 5,
    paddingRight: 12,
    borderRadius: 21,
    borderWidth: 1,
  },
  face: { width: 30, height: 30, borderRadius: 15, overflow: 'hidden' },
  driverText: { fontSize: mS(13), lineHeight: mS(18), fontWeight: '700' },
  words: { alignItems: 'center', paddingHorizontal: 20, paddingBottom: 20 },
  title: { marginTop: 14, textAlign: 'center', fontSize: mS(20), lineHeight: mS(26), fontWeight: '800', letterSpacing: -0.3 },
  detail: { maxWidth: 320, marginTop: 6, textAlign: 'center', fontSize: mS(14), lineHeight: mS(20) },
  button: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 18,
    paddingHorizontal: 28,
    borderRadius: 25,
    backgroundColor: BRAND,
  },
  wide: { alignSelf: 'stretch', justifyContent: 'center' },
  buttonText: { color: '#FFFFFF', fontSize: mS(15), fontWeight: '700' },
  types: { width: '100%', maxWidth: 440, flexDirection: 'row', gap: 10, marginTop: 12 },
  type: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 16, borderWidth: 1 },
  typeIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  typeText: { fontSize: mS(13), lineHeight: mS(18), fontWeight: '600' },
  messageIcon: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
});
