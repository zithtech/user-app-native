import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { ResponsiveContainer } from '../../../Components/ResponsiveContainer';
import { mS } from '../../../lib/responsive';
import {
  HelpContactScreen_Nav,
  LocationSearch_Nav,
  ProfilescreenComponents_Nav,
  ReferAndEarnScreen_Nav,
  SafetyScreen_Nav,
} from '../../../Navigations/navigations';
import { FONT_CAP } from '../../Auth/AuthUI';
import { GUTTER, TRIP_LOOK, TripMode, useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';
import { DriverLevel, DriverPortrait, GiftArt } from './ServiceArt';

// The limits below are the ones the booking screen enforces.
const TRIPS: { mode: TripMode; detail: string }[] = [
  { mode: 'OneWay', detail: 'Under 4 hours' },
  { mode: 'RoundedTrip', detail: '2 to 12 hours' },
  { mode: 'Outstation', detail: 'Up to 5 days' },
  { mode: 'Schedule', detail: 'Book ahead' },
];

// Same figures as the driver choice step of a booking.
const LEVELS: { level: DriverLevel; rating: string; years: string; bestFor: string }[] = [
  { level: 'Basic', rating: '4.0+', years: '2+ yrs', bestFor: 'Best for errands, smaller cars and the lowest fare' },
  { level: 'Elite', rating: '4.7+', years: '5+ yrs', bestFor: 'Best for highways, night drives, hill roads and SUVs' },
  { level: 'Premium', rating: '4.9+', years: '10+ yrs', bestFor: 'Best for luxury cars, weddings and business guests' },
];

const ServiceScreen: React.FC<any> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { isDark, palette } = useHomePalette();
  const [level, setLevel] = useState<DriverLevel>('Elite');
  const chosen = LEVELS.find(item => item.level === level)!;

  return (
    <View style={[styles.screen, { paddingTop: insets.top, backgroundColor: palette.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <ResponsiveContainer>
          <View style={styles.header}>
            <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: palette.heading }]}>
              Services
            </Text>
            <TouchableOpacity
              style={[styles.help, { backgroundColor: palette.tint }]}
              onPress={() => navigation.navigate(HelpContactScreen_Nav)}
              activeOpacity={0.7}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="headphones" size={mS(20)} color={palette.link} />
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.helpText, { color: palette.link }]}>
                Help
              </Text>
            </TouchableOpacity>
          </View>

          <LinearGradient
            colors={isDark ? ['#0B3180', '#164CA8'] : ['#0050D0', '#2F80FF']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={styles.heroText}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={styles.heroTitle}>
                {'Your car,\nour trusted driver'}
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} style={styles.heroDetail}>
                Every driver is verified.
              </Text>
            </View>
            <View style={styles.heroDriver} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <View style={styles.halo} />
              <DriverPortrait level="Elite" size={92} />
            </View>
          </LinearGradient>

          <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.sectionTitle, { color: palette.heading }]}>
            Choose your trip
          </Text>
          <View style={styles.grid}>
            {TRIPS.map(({ mode, detail }) => {
              const trip = { mode, detail, ...TRIP_LOOK[mode] };
              const color = isDark ? trip.darkColor : trip.color;
              return (
                <TouchableOpacity
                  key={trip.mode}
                  style={[styles.trip, { backgroundColor: palette.surface, borderColor: palette.line }]}
                  onPress={() => navigation.navigate(LocationSearch_Nav, { screenName: trip.mode })}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={`${trip.title}. ${trip.detail}`}
                >
                  <View style={[styles.tripIcon, { backgroundColor: color + (isDark ? '33' : '1F') }]}>
                    <MaterialCommunityIcons name={trip.icon} size={mS(21)} color={color} />
                  </View>
                  <View style={styles.tripText}>
                    <Text maxFontSizeMultiplier={1.1} style={[styles.tripTitle, { color: palette.heading }]}>
                      {trip.title}
                    </Text>
                    <Text maxFontSizeMultiplier={1.1} style={[styles.tripDetail, { color: palette.body }]}>
                      {trip.detail}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.sectionTitle, { color: palette.heading }]}>
            Meet our drivers
          </Text>
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
            <View style={styles.levels} accessibilityRole="tablist">
              {LEVELS.map(item => {
                const selected = item.level === level;
                return (
                  <TouchableOpacity
                    key={item.level}
                    style={[styles.level, selected && { backgroundColor: palette.tint, borderColor: palette.link }]}
                    onPress={() => setLevel(item.level)}
                    activeOpacity={0.75}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${item.level}, rated ${item.rating}, ${item.years} experience`}
                  >
                    <View style={[styles.portrait, { backgroundColor: selected ? palette.surface : palette.tint }]}>
                      <DriverPortrait level={item.level} size={42} />
                    </View>
                    <Text maxFontSizeMultiplier={1.1} style={[styles.levelName, { color: selected ? palette.link : palette.heading }]}>
                      {item.level}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.facts}>
              <View style={styles.fact}>
                <MaterialCommunityIcons name="star" size={mS(20)} color="#F59E0B" />
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.factText, { color: palette.heading }]}>
                  {chosen.rating} <Text style={[styles.factLabel, { color: palette.body }]}>rating</Text>
                </Text>
              </View>
              <View style={[styles.factDivider, { backgroundColor: palette.line }]} />
              <View style={styles.fact}>
                <MaterialCommunityIcons name="steering" size={mS(20)} color={palette.link} />
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.factText, { color: palette.heading }]}>
                  {chosen.years} <Text style={[styles.factLabel, { color: palette.body }]}>driving</Text>
                </Text>
              </View>
            </View>

            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.bestFor, { color: palette.body }]}>
              {chosen.bestFor}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.card, styles.safety, { backgroundColor: palette.surface, borderColor: palette.line }]}
            onPress={() => navigation.navigate(SafetyScreen_Nav)}
            activeOpacity={0.75}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="shield-check-outline" size={mS(24)} color={palette.success} />
            <View style={styles.safetyText}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.tripTitle, { color: palette.heading }]}>
                Your safety
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.tripDetail, { color: palette.body }]}>
                Emergency contacts, SOS and trip sharing
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={palette.body} />
          </TouchableOpacity>

          {/* Same amounts as the Refer & Earn page. */}
          <TouchableOpacity
            style={[styles.card, styles.refer, isDark ? styles.referDark : styles.referLight]}
            onPress={() => navigation.navigate(ProfilescreenComponents_Nav, { screen: ReferAndEarnScreen_Nav })}
            activeOpacity={0.75}
            accessibilityRole="button"
          >
            <View style={styles.safetyText}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.referTitle, { color: palette.heading }]}>
                Refer a friend, earn ₹100
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.tripDetail, { color: palette.body }]}>
                They get ₹50 off their first ride. You earn when they complete it.
              </Text>
            </View>
            <GiftArt size={64} />
          </TouchableOpacity>
        </ResponsiveContainer>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // Room for the raised button in the tab bar.
  content: { paddingBottom: 52 },
  header: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: GUTTER,
  },
  title: { fontSize: mS(24), lineHeight: mS(31), fontWeight: '800', letterSpacing: -0.6 },
  help: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, borderRadius: 24 },
  helpText: { fontSize: mS(15), fontWeight: '700' },
  hero: { minHeight: 100, flexDirection: 'row', marginTop: 8, marginHorizontal: GUTTER, borderRadius: 20, overflow: 'hidden' },
  heroText: { flex: 1, justifyContent: 'center', paddingLeft: 16, paddingRight: 8, paddingVertical: 12 },
  heroTitle: { color: '#FFFFFF', fontSize: mS(18), lineHeight: mS(24), fontWeight: '800', letterSpacing: -0.4 },
  heroDetail: { color: '#FFFFFF', fontSize: mS(13), lineHeight: mS(18), marginTop: 4 },
  heroDriver: { width: 112, alignItems: 'center', justifyContent: 'flex-end' },
  halo: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 56,
    bottom: -20,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  sectionTitle: { marginTop: 20, marginBottom: 10, marginHorizontal: GUTTER, fontSize: mS(17), lineHeight: mS(23), fontWeight: '700', letterSpacing: -0.2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: GUTTER },
  trip: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  tripIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tripText: { flex: 1 },
  tripTitle: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  tripDetail: { marginTop: 1, fontSize: mS(13), lineHeight: mS(18) },
  card: { marginHorizontal: GUTTER, padding: 10, borderRadius: 18, borderWidth: 1 },
  levels: { flexDirection: 'row', gap: 8 },
  level: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  portrait: { width: 46, height: 46, borderRadius: 23, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end' },
  levelName: { fontSize: mS(14), lineHeight: mS(19), fontWeight: '700' },
  facts: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  fact: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  factDivider: { width: 1, height: 20 },
  factText: { fontSize: mS(15), lineHeight: mS(22), fontWeight: '700' },
  factLabel: { fontSize: mS(13), fontWeight: '400' },
  bestFor: { marginTop: 8, marginBottom: 2, textAlign: 'center', fontSize: mS(13), lineHeight: mS(18) },
  safety: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12, paddingHorizontal: 14 },
  safetyText: { flex: 1 },
  refer: { minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12, paddingLeft: 16 },
  referLight: { backgroundColor: '#FFF6DC', borderColor: '#F7E2A6' },
  referDark: { backgroundColor: '#2A2110', borderColor: '#5C4718' },
  referTitle: { fontSize: mS(16), lineHeight: mS(22), fontWeight: '700' },
});

export default ServiceScreen;
