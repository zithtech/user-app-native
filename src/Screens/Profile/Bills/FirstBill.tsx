import React from 'react';
import { ScrollView, ScrollViewProps, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS } from '../../../lib/responsive';
import { LocationSearch_Nav, PenaltiesScreen_Nav } from '../../../Navigations/navigations';
import { BRAND, FONT_CAP } from '../../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';

const SCENE = 214;

const FEATURES = [
  { icon: 'chart-bar', title: 'Spending chart', text: 'By day, month and year', color: '#2563EB', darkColor: '#60A5FA' },
  { icon: 'format-list-checks', title: 'Fare breakdown', text: 'What each trip cost', color: '#C2570C', darkColor: '#FB923C' },
  { icon: 'receipt', title: 'Receipts', text: 'One for every trip', color: '#059669', darkColor: '#34D399' },
  { icon: 'file-pdf-box', title: 'PDF reports', text: 'Save or share them', color: '#7C3AED', darkColor: '#A78BFA' },
];

const BARS = [34, 52, 42, 70, 58, 88, 66, 104, 80, 120];

/** A bill standing in front of a chart. The bars carry no figures, so nothing looks like real spending. */
const Scene = () => {
  const { isDark } = useHomePalette();
  return (
    <LinearGradient
      colors={isDark ? ['#071C48', '#0B3180'] : ['#0050D0', '#1F78FF']}
      style={styles.scene}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height={SCENE} viewBox={`0 0 400 ${SCENE}`} preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
        <G stroke="#FFFFFF" opacity={0.12}>
          <Path d="M0 38 H400 M0 78 H400 M0 118 H400" />
        </G>
        <G fill="#FFFFFF" opacity={isDark ? 0.1 : 0.2}>
          {BARS.map((height, index) => (
            <Rect key={index} x={14 + index * 38} y={SCENE - 44 - height} width={24} height={height + 60} rx={6} />
          ))}
        </G>
        <Path
          d="M26 122 L64 106 L102 114 L140 88 L178 98 L216 68 L254 90 L292 52 L330 76 L374 34"
          stroke="#FFC93C"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Circle cx={374} cy={34} r={6} fill="#FFC93C" stroke="#FFFFFF" strokeWidth={2.5} />
      </Svg>

      <Animated.View entering={FadeInUp.delay(80).springify().damping(15)} style={styles.bill}>
        <Svg width={190} height={164} viewBox="0 0 190 164">
          <G transform="rotate(-7 70 80)">
            <Path d="M28 20 Q28 10 38 10 H112 Q122 10 122 20 V150 H28 Z" fill="#9EC5FF" />
          </G>
          <Path d="M44 18 Q44 8 54 8 H130 Q140 8 140 18 V160 H44 Z" fill="#FFFFFF" />
          <Rect x={56} y={21} width={24} height={24} rx={8} fill="#E3EDFF" />
          <Path d="M62 34 L67 39 L75 28" stroke={BRAND} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Rect x={88} y={24} width={40} height={7} rx={3.5} fill={BRAND} />
          <Rect x={88} y={37} width={26} height={5} rx={2.5} fill="#CBDAF3" />
          <Path d="M56 57 H128" stroke="#CBDAF3" strokeWidth={2} strokeDasharray="4 4" />
          {[68, 82, 96].map(y => (
            <G key={y} fill="#D6E2F6">
              <Rect x={56} y={y} width={y === 82 ? 28 : 36} height={5} rx={2.5} />
              <Rect x={112} y={y} width={16} height={5} rx={2.5} />
            </G>
          ))}
          <Ellipse cx={150} cy={112} rx={25} ry={25} fill="#C97A00" />
          <Circle cx={148} cy={108} r={25} fill="#FFC93C" />
          <Circle cx={148} cy={108} r={19.5} fill="none" stroke="#F3AE12" strokeWidth={2} />
          <Path
            d="M141 99 H156 M141 105.5 H156 M141 99 Q152.5 99 152.5 105.5 Q152.5 112 141 112 L151 120"
            stroke="#7A4B00"
            strokeWidth={2.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      </Animated.View>
    </LinearGradient>
  );
};

/** Bills and reports before the first trip. */
export const FirstBill: React.FC<Pick<ScrollViewProps, 'refreshControl'>> = ({ refreshControl }) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { isDark, palette } = useHomePalette();
  const card = { backgroundColor: palette.surface, borderColor: palette.line };

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
      contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
    >
      <Scene />
      <View style={styles.content}>
        <View style={[styles.main, card]}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: palette.heading }]}>
            No bills yet
          </Text>
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.text, { color: palette.body }]}>
            Your first bill will be here as soon as your trip ends.
          </Text>
          <TouchableOpacity
            style={styles.button}
            onPress={() => navigation.navigate(LocationSearch_Nav, { screenName: 'OneWay' })}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="steering" size={mS(20)} color="#FFFFFF" />
            <Text maxFontSizeMultiplier={FONT_CAP} style={styles.buttonText}>
              Book a driver
            </Text>
          </TouchableOpacity>
        </View>

        <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.section, { color: palette.heading }]}>
          What you’ll find here
        </Text>
        <View style={styles.tiles}>
          {FEATURES.map(feature => {
            const color = isDark ? feature.darkColor : feature.color;
            return (
              <View key={feature.title} style={[styles.tile, card]} accessible>
                <View style={[styles.icon, { backgroundColor: color + (isDark ? '33' : '1F') }]}>
                  <MaterialCommunityIcons name={feature.icon} size={mS(22)} color={color} />
                </View>
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.tileTitle, { color: palette.heading }]}>
                  {feature.title}
                </Text>
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
                  {feature.text}
                </Text>
              </View>
            );
          })}
        </View>

        <TouchableOpacity
          style={[styles.refund, { backgroundColor: palette.tint }]}
          onPress={() => navigation.navigate(PenaltiesScreen_Nav)}
          activeOpacity={0.7}
          accessibilityRole="button"
        >
          <View style={[styles.icon, styles.refundIcon]}>
            <MaterialCommunityIcons name="cash-refund" size={mS(22)} color="#FFFFFF" />
          </View>
          <View style={styles.flex}>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.tileTitle, { color: palette.heading }]}>
              Looking for a refund?
            </Text>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
              See your fees and refunds
            </Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={palette.link} />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scene: { height: SCENE, alignItems: 'center', overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  bill: { marginTop: 8 },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: GUTTER },
  // Sits over the foot of the scene.
  main: {
    marginTop: -56,
    padding: 18,
    borderWidth: 1,
    borderRadius: 22,
    elevation: 4,
    shadowColor: '#0B1F44',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  title: { textAlign: 'center', fontSize: mS(21), lineHeight: mS(28), fontWeight: '800', letterSpacing: -0.4 },
  text: { marginTop: 2, textAlign: 'center', fontSize: mS(14), lineHeight: mS(20) },
  button: {
    minHeight: 52,
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 26,
    backgroundColor: BRAND,
  },
  buttonText: { color: '#FFFFFF', fontSize: mS(16), fontWeight: '700' },
  section: { marginTop: 24, marginBottom: 12, fontSize: mS(17), lineHeight: mS(23), fontWeight: '700', letterSpacing: -0.2 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexBasis: '45%', flexGrow: 1, padding: 14, borderWidth: 1, borderRadius: 20 },
  icon: { width: 42, height: 42, marginBottom: 10, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tileTitle: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  detail: { fontSize: mS(13), lineHeight: mS(18) },
  refund: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, padding: 14, borderRadius: 20 },
  refundIcon: { marginBottom: 0, backgroundColor: BRAND },
});
