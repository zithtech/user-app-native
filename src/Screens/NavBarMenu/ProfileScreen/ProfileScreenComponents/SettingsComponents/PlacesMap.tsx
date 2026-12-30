import React from 'react';
import { StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useHomePalette } from '../../../../HomeScreen/HomeScreenComponents/HomeUI';

const HEIGHT = 176;

interface PinProps {
  icon: string;
  color: string;
  left: `${number}%`;
  top: number;
  /** Not saved yet, so only its outline is on the map. */
  faint: boolean;
  delay: number;
}

const Pin: React.FC<PinProps> = ({ icon, color, left, top, faint, delay }) => (
  <Animated.View entering={FadeInUp.delay(delay).springify().damping(13)} style={[styles.pin, { left, top }]}>
    <Svg width={48} height={58} viewBox="0 0 48 58" style={StyleSheet.absoluteFill}>
      <Ellipse cx={24} cy={54} rx={9} ry={3} fill="#001B52" opacity={0.35} />
      <Path
        d="M24 52 C18 43 5 35 5 21 A19 19 0 0 1 43 21 C43 35 30 43 24 52 Z"
        fill={faint ? 'rgba(255,255,255,0.22)' : '#FFFFFF'}
        stroke="#FFFFFF"
        strokeWidth={2}
        strokeDasharray={faint ? '4 4' : undefined}
      />
    </Svg>
    <MaterialCommunityIcons name={icon} size={21} color={faint ? '#FFFFFF' : color} />
  </Animated.View>
);

interface PlacesMapProps {
  home: boolean;
  work: boolean;
  others: boolean;
}

/** A little town. Its pins fill in as the customer saves places. */
export const PlacesMap: React.FC<PlacesMapProps> = ({ home, work, others }) => {
  const { isDark } = useHomePalette();
  const [from, to] = isDark ? ['#071C48', '#0B3180'] : ['#0050D0', '#1F78FF'];
  return (
    <LinearGradient colors={[from, to]} style={styles.map} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height={HEIGHT} viewBox="0 0 400 176" preserveAspectRatio="xMidYMid slice">
        <G fill="#FFFFFF" opacity={isDark ? 0.05 : 0.09}>
          <Rect x={-10} y={8} width={84} height={44} rx={8} />
          <Rect x={104} y={4} width={46} height={36} rx={8} />
          <Rect x={160} y={4} width={50} height={36} rx={8} />
          <Rect x={242} y={10} width={60} height={42} rx={8} />
          <Rect x={336} y={56} width={80} height={36} rx={8} />
          <Rect x={104} y={66} width={106} height={32} rx={8} />
        </G>
        <Path d="M300 -10 Q318 26 360 26 T420 44 V-10 Z" fill="#7DD3FC" opacity={isDark ? 0.14 : 0.3} />
        <Rect x={244} y={64} width={54} height={36} rx={12} fill="#4ADE80" opacity={isDark ? 0.16 : 0.34} />
        <G fill="#BBF7D0" opacity={isDark ? 0.3 : 0.7}>
          <Circle cx={258} cy={76} r={4} />
          <Circle cx={270} cy={88} r={5} />
          <Circle cx={284} cy={76} r={4} />
        </G>
        <G stroke="#FFFFFF" opacity={isDark ? 0.1 : 0.2} strokeWidth={10} fill="none" strokeLinecap="round">
          <Path d="M-10 113 H410" />
          <Path d="M88 -10 V113" />
          <Path d="M226 -10 V113" />
          <Path d="M320 -10 V113" />
          <Path d="M-10 66 H88" />
          <Path d="M88 52 H226" />
        </G>
        <G stroke="#FFC93C" strokeWidth={3.5} strokeDasharray="0.1 8" strokeLinecap="round" fill="none">
          <Path d="M88 101 Q88 113 102 113 H306 Q320 113 320 101" />
          <Path d="M226 105 V76" />
        </G>
      </Svg>
      <Pin icon="home" color="#2563EB" left="22%" top={42} faint={!home} delay={80} />
      <Pin icon="star" color="#059669" left="56.5%" top={16} faint={!others} delay={200} />
      <Pin icon="briefcase" color="#7C3AED" left="80%" top={42} faint={!work} delay={320} />
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  map: { height: HEIGHT, overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  pin: { position: 'absolute', width: 48, height: 58, marginLeft: -24, paddingTop: 11, alignItems: 'center' },
});
