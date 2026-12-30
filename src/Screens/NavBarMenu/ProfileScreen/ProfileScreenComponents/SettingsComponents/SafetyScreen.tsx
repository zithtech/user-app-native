import React from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Path } from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';
import { TripStatus } from '../../../../../enums/trip.enum';
import { mS } from '../../../../../lib/responsive';
import { BookedTripScreen_Nav, HelpContactScreen_Nav } from '../../../../../Navigations/navigations';
import { RootState } from '../../../../../redux/store';
import { FONT_CAP } from '../../../../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../../../../HomeScreen/HomeScreenComponents/HomeUI';
import { EmergencyContacts } from '../EmergencyContacts';

const SCENE = 146;

// All three are on the trip page itself.
const ON_TRIP = [
  { icon: 'alarm-light', title: 'SOS', text: 'Alerts our safety team', color: '#DC2626', darkColor: '#F87171' },
  { icon: 'share-variant', title: 'Share trip', text: 'Send your trip details', color: '#2563EB', darkColor: '#60A5FA' },
  { icon: 'phone', title: 'Call driver', text: 'Reach them any time', color: '#059669', darkColor: '#34D399' },
];

const TIPS = [
  { icon: 'account-check', title: 'Match the driver', text: 'Their face and name should match the app.', color: '#2563EB', darkColor: '#60A5FA' },
  { icon: 'lock-check', title: 'Keep your OTP private', text: 'Share it only when the driver is with you.', color: '#7C3AED', darkColor: '#A78BFA' },
  { icon: 'camera', title: 'Take photos of your car', text: 'Note the fuel level and take out valuables.', color: '#C2570C', darkColor: '#FB923C' },
];

/** The trip states in which the trip page shows its SOS button. */
const WITH_SOS: string[] = [
  TripStatus.ACCEPTED,
  TripStatus.ARRIVING,
  TripStatus.ARRIVED,
  TripStatus.LIVE,
  TripStatus.WAITING,
  TripStatus.DAY_HALT,
  TripStatus.RETURN_STARTED,
];

const Scene = () => {
  const { isDark } = useHomePalette();
  return (
    <LinearGradient colors={isDark ? ['#071C48', '#0B3180'] : ['#0050D0', '#1F78FF']} style={styles.scene}>
      <Svg width="100%" height={SCENE} viewBox={`0 0 400 ${SCENE}`} preserveAspectRatio="xMaxYMid slice" style={StyleSheet.absoluteFill}>
        <G fill="none" stroke="#FFFFFF">
          <Circle cx={312} cy={70} r={66} opacity={0.2} strokeWidth={1.5} />
          <Circle cx={312} cy={70} r={92} opacity={0.13} strokeWidth={1.5} strokeDasharray="5 7" />
          <Circle cx={312} cy={70} r={120} opacity={0.08} strokeWidth={1.5} />
        </G>
        <Path d="M312 16 L356 31 V69 C356 97 337 116 312 126 C287 116 268 97 268 69 V31 Z" fill="#FFFFFF" />
        <Path d="M312 26 L347 38 V69 C347 91 332 107 312 115 C292 107 277 91 277 69 V38 Z" fill="#2F7DFF" />
        <Path d="M312 26 L347 38 V69 C347 91 332 107 312 115 Z" fill="#0B57D8" />
        <Path d="M296 70 L308 82 L330 57" stroke="#FFFFFF" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <G>
          <Circle cx={233} cy={96} r={13} fill="#FFC93C" />
          <Path d="M233 90 a3.3 3.3 0 1 1 0 6.6 a3.3 3.3 0 1 1 0 -6.6 M227 102.5 q6 -6 12 0" fill="#5B3A00" />
          <Circle cx={384} cy={28} r={12} fill="#34D399" />
          <Path d="M379 28 l4 4 l7 -8" stroke="#064E3B" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Circle cx={248} cy={26} r={5} fill="#FF8FB1" />
        </G>
      </Svg>
      <View style={styles.sceneText}>
        <Text maxFontSizeMultiplier={FONT_CAP} style={styles.sceneTitle}>
          Help is close by
        </Text>
        <Text maxFontSizeMultiplier={FONT_CAP} style={styles.sceneDetail}>
          Quick help on every trip
        </Text>
      </View>
    </LinearGradient>
  );
};

export default function SafetyScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const focused = useIsFocused();
  const { isDark, palette } = useHomePalette();
  const trip = useSelector((state: RootState) => state.tripSlice.activeTrips).find(item => WITH_SOS.includes(item.trip_status));
  const card = { backgroundColor: palette.surface, borderColor: palette.line };
  const pick = (item: { color: string; darkColor: string }) => (isDark ? item.darkColor : item.color);
  const soft = (color: string) => ({ backgroundColor: color + (isDark ? '33' : '1F') });

  const heading = (title: string) => (
    <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.section, { color: palette.heading }]}>
      {title}
    </Text>
  );

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      {focused && <StatusBar barStyle="light-content" />}
      <View style={[isDark ? styles.topDark : styles.topLight, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back">
            <MaterialCommunityIcons name="arrow-left" size={mS(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.headerTitle}>
            Safety
          </Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}>
        <Scene />
        <View style={styles.content}>
          <View style={styles.contacts}>
            <EmergencyContacts invite />
          </View>

          {heading('On every trip')}
          <View style={[styles.box, card]}>
            <View style={styles.tools}>
              {ON_TRIP.map(tool => {
                const color = pick(tool);
                return (
                  <View key={tool.title} style={styles.tool} accessible>
                    <View style={[styles.icon, soft(color)]}>
                      <MaterialCommunityIcons name={tool.icon} size={mS(24)} color={color} />
                    </View>
                    <Text maxFontSizeMultiplier={1.1} style={[styles.toolTitle, { color: palette.heading }]}>
                      {tool.title}
                    </Text>
                    <Text maxFontSizeMultiplier={1.1} style={[styles.toolText, { color: palette.body }]}>
                      {tool.text}
                    </Text>
                  </View>
                );
              })}
            </View>
            {trip && (
              <TouchableOpacity
                style={styles.open}
                onPress={() => navigation.navigate(BookedTripScreen_Nav, trip)}
                activeOpacity={0.85}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="car" size={mS(20)} color="#FFFFFF" />
                <Text maxFontSizeMultiplier={FONT_CAP} style={styles.openText}>
                  Open your current trip
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {heading('Before you hand over the keys')}
          <View style={[styles.box, styles.tips, card]}>
            {TIPS.map(tip => {
              const color = pick(tip);
              return (
                <View key={tip.title} style={styles.tip} accessible>
                  <View style={[styles.tipIcon, soft(color)]}>
                    <MaterialCommunityIcons name={tip.icon} size={mS(22)} color={color} />
                  </View>
                  <View style={styles.flex}>
                    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.tipTitle, { color: palette.heading }]}>
                      {tip.title}
                    </Text>
                    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.tipText, { color: palette.body }]}>
                      {tip.text}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          <TouchableOpacity
            style={[styles.report, { backgroundColor: palette.tint }]}
            onPress={() => navigation.navigate(HelpContactScreen_Nav)}
            activeOpacity={0.7}
            accessibilityRole="button"
          >
            <View style={[styles.tipIcon, styles.reportIcon]}>
              <MaterialCommunityIcons name="flag" size={mS(20)} color="#FFFFFF" />
            </View>
            <View style={styles.flex}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.tipTitle, { color: palette.heading }]}>
                Something didn’t feel right?
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.tipText, { color: palette.body }]}>
                Tell our support team
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={palette.link} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1 },
  topLight: { backgroundColor: '#0050D0' },
  topDark: { backgroundColor: '#071C48' },
  header: { width: '100%', maxWidth: 720, alignSelf: 'center', minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: GUTTER },
  back: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, color: '#FFFFFF', fontSize: mS(22), lineHeight: mS(29), fontWeight: '800', letterSpacing: -0.5 },
  scene: { height: SCENE, overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  sceneText: { width: '52%', height: SCENE - 10, justifyContent: 'center', paddingLeft: GUTTER },
  sceneTitle: { color: '#FFFFFF', fontSize: mS(24), lineHeight: mS(30), fontWeight: '800', letterSpacing: -0.5 },
  sceneDetail: { marginTop: 4, color: '#DCE9FF', fontSize: mS(14), lineHeight: mS(20) },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: GUTTER },
  contacts: { marginTop: 20 },
  section: { marginTop: 22, marginBottom: 10, fontSize: mS(17), lineHeight: mS(23), fontWeight: '700', letterSpacing: -0.2 },
  box: { padding: 14, borderWidth: 1, borderRadius: 20 },
  tools: { flexDirection: 'row' },
  tool: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  icon: { width: 52, height: 52, marginBottom: 8, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  toolTitle: { textAlign: 'center', fontSize: mS(14), lineHeight: mS(19), fontWeight: '700' },
  toolText: { marginTop: 1, textAlign: 'center', fontSize: mS(13), lineHeight: mS(17) },
  open: {
    minHeight: 50,
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 25,
    backgroundColor: '#0066FF',
  },
  openText: { color: '#FFFFFF', fontSize: mS(15), fontWeight: '700' },
  tips: { gap: 14 },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tipIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tipTitle: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  tipText: { fontSize: mS(13), lineHeight: mS(18) },
  report: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, padding: 14, borderRadius: 20 },
  reportIcon: { backgroundColor: '#0066FF' },
});
