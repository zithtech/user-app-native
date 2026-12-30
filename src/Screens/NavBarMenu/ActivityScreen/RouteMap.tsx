import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { BRAND } from '../../Auth/AuthUI';
import { useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';

export const MAP_HEIGHT = 190;
/** Wider than any card, so only the middle shows on small phones. */
const WIDTH = 560;
const TILT = 9;

const HOME = { x: 172, y: 146 };
const PIN = { x: 384, y: 82 };
const ROUTE = 'M172 146 H230 A16 16 0 0 0 246 130 V98 A16 16 0 0 1 262 82 H384';
// The car has driven this much of it.
const DRIVEN = 'M172 146 H230 A16 16 0 0 0 246 130 V98 A16 16 0 0 1 262 82 H305';
const CAR = { x: 305, y: 82 };

const LIGHT = { land: '#DCE9FD', block: '#C9DCFA', road: '#FFFFFF', park: '#BFE8CF', tree: '#86D0A3', water: '#A9D3FB', route: '#9DBFF5' };
const DARK = { land: '#0E2348', block: '#183463', road: '#2A4A80', park: '#14493F', tree: '#23705B', water: '#12508A', route: '#4F78B8' };

const BLOCKS = [
  [20, 96, 72, 36], [108, 96, 42, 36], [166, 96, 66, 36], [108, 32, 60, 36], [182, 32, 50, 36], [260, 32, 50, 36],
  [326, 32, 34, 36], [326, 96, 60, 36], [402, 96, 60, 36], [478, 32, 70, 100], [108, 160, 60, 60], [182, 160, 50, 60],
  [402, 160, 60, 60], [20, -30, 212, 48], [260, -30, 100, 48],
];
const TREES = [[272, 172], [290, 184], [308, 170], [338, 180], [360, 170], [374, 188]];

/** A map with a car on its way from home to a pin. Decorative. */
export const RouteMap: React.FC = () => {
  const { isDark } = useHomePalette();
  const colors = isDark ? DARK : LIGHT;

  return (
    <View style={[styles.frame, { backgroundColor: colors.land }]}>
      <View style={styles.map}>
        <Svg width={WIDTH} height={MAP_HEIGHT + 100} viewBox={`0 -50 ${WIDTH} ${MAP_HEIGHT + 100}`} style={styles.ground}>
          <G fill={colors.block}>
            {BLOCKS.map(([x, y, width, height]) => (
              <Rect key={`${x},${y}`} x={x} y={y} width={width} height={height} rx={7} />
            ))}
          </G>
          <Rect x={260} y={96} width={50} height={36} rx={7} fill={colors.park} />
          <Rect x={260} y={160} width={126} height={80} rx={7} fill={colors.park} />
          <G fill={colors.tree}>
            <Circle cx={274} cy={110} r={6} />
            <Circle cx={294} cy={118} r={7} />
            {TREES.map(([x, y]) => (
              <Circle key={x} cx={x} cy={y} r={6} />
            ))}
          </G>
          <Path d="M20 -50 C70 0 60 40 92 74 C60 90 20 70 -10 80 V-50 Z" fill={colors.water} />
          <Path d="M0 146 H560 M0 82 H560 M246 -50 V240" stroke={colors.road} strokeWidth={18} />
          <Path d="M0 25 H560 M100 -50 V240 M175 25 V82 M318 25 V146 M394 82 V240 M470 -50 V240" stroke={colors.road} strokeWidth={8} />
          <Path d={ROUTE} stroke={colors.route} strokeWidth={5} strokeLinecap="round" strokeDasharray="1 10" fill="none" />
          <Path d={DRIVEN} stroke={BRAND} strokeWidth={6} strokeLinejoin="round" fill="none" />
        </Svg>

        <View style={styles.home}>
          <Svg width={34} height={34} viewBox="0 0 34 34">
            <Circle cx={17} cy={17} r={17} fill={BRAND} opacity={0.18} />
            <Circle cx={17} cy={17} r={12.5} fill="#FFFFFF" />
            <Path d="M17 10.5 L24 16.5 H22 V22.5 H18.8 V18.5 H15.2 V22.5 H12 V16.5 H10 Z" fill={BRAND} />
          </Svg>
        </View>

        <View style={styles.car}>
          <Svg width={40} height={24} viewBox="0 0 40 24">
            <Rect x={3} y={4} width={35} height={18} rx={7} fill="#061A40" opacity={0.18} />
            <Rect x={8} y={1.5} width={7} height={21} rx={2} fill="#0B1220" />
            <Rect x={26} y={1.5} width={7} height={21} rx={2} fill="#0B1220" />
            <Rect x={2} y={3} width={36} height={18} rx={7} fill="#0F2F6E" stroke="#FFFFFF" strokeWidth={1.5} />
            <Path d="M25 5.5 Q30.5 12 25 18.5 L21.5 16.5 V7.5 Z" fill="#BFDBFE" />
            <Path d="M9 6.5 Q6.5 12 9 17.5 L12 16 V8 Z" fill="#BFDBFE" />
            <Rect x={12.5} y={6} width={8.5} height={12} rx={2.5} fill="#1E4796" />
            <Rect x={35} y={5.5} width={2.6} height={4} rx={1.3} fill="#FBBF24" />
            <Rect x={35} y={14.5} width={2.6} height={4} rx={1.3} fill="#FBBF24" />
            <Rect x={2.4} y={5.5} width={2} height={4} rx={1} fill="#EF4444" />
            <Rect x={2.4} y={14.5} width={2} height={4} rx={1} fill="#EF4444" />
          </Svg>
        </View>
        <View style={styles.pin}>
          <Svg width={40} height={52} viewBox="0 0 40 52">
            <Ellipse cx={20} cy={49} rx={7} ry={2.5} fill="#061A40" opacity={0.25} />
            <Path d="M20 49 C6 31 3 26 3 18 A17 17 0 0 1 37 18 C37 26 34 31 20 49 Z" fill="#F04438" />
            <Circle cx={20} cy={18} r={7} fill="#FFFFFF" />
          </Svg>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  frame: { height: MAP_HEIGHT, alignItems: 'center', overflow: 'hidden' },
  map: { width: WIDTH, height: MAP_HEIGHT, transform: [{ rotate: `-${TILT}deg` }] },
  ground: { position: 'absolute', left: 0, top: -50 },
  home: { position: 'absolute', left: HOME.x - 17, top: HOME.y - 17, transform: [{ rotate: `${TILT}deg` }] },
  car: { position: 'absolute', left: CAR.x - 20, top: CAR.y - 12 },
  pin: { position: 'absolute', left: PIN.x - 20, top: PIN.y - 49, transform: [{ rotate: `${TILT}deg` }], transformOrigin: '50% 94%' },
});
