import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { mS } from '../../../lib/responsive';
import OutstationMapModal, {
  DEFAULT_OUTSTATION_DESTINATIONS,
  OutstationDestinationItem,
} from '../../MapTrackingScreen/OutstationMapModal';
import { FONT_CAP } from '../../Auth/AuthUI';
import { Destination } from './HomeSections';
import { GUTTER, Section } from './HomeUI';

const WIDTH = 148;
const HEIGHT = 176;

type SceneName = 'Hills' | 'Beach' | 'Palace' | 'Temple';

interface Look {
  scene: SceneName;
  /** Sky from top to horizon. */
  sky: [string, string];
  /** Background shapes, then the foreground the name sits on. */
  far: string;
  near: string;
}

const LOOKS: Record<string, Look> = {
  ooty: { scene: 'Hills', sky: ['#38A3D1', '#BFE8E4'], far: '#4FA98A', near: '#0F5B48' },
  pondicherry: { scene: 'Beach', sky: ['#FF8A5C', '#FFD79A'], far: '#2A9DB0', near: '#0C5468' },
  mysore: { scene: 'Palace', sky: ['#5B3FA8', '#F2A07B'], far: '#F9D9A8', near: '#4A2A6B' },
  coorg: { scene: 'Hills', sky: ['#6C8FD6', '#DCE7F5'], far: '#6B9E78', near: '#24523A' },
  tirupati: { scene: 'Temple', sky: ['#E4572E', '#FFC857'], far: '#FFE7B0', near: '#7A2415' },
  munnar: { scene: 'Hills', sky: ['#F08A6B', '#FBE0B5'], far: '#7FA65A', near: '#33591F' },
  goa: { scene: 'Beach', sky: ['#2F7FE0', '#A9E1F7'], far: '#1FB5B0', near: '#08626B' },
  madurai: { scene: 'Temple', sky: ['#1E7C95', '#A8DCC9'], far: '#F6E3B8', near: '#14485A' },
  jaipur: { scene: 'Palace', sky: ['#E8697D', '#FFD0A8'], far: '#FFE3D3', near: '#8C2F45' },
};

const GETAWAYS = Object.keys(LOOKS)
  .map(id => DEFAULT_OUTSTATION_DESTINATIONS.find(place => place.id === id))
  .filter((place): place is OutstationDestinationItem => !!place);

const HillsScene: React.FC<Look> = ({ far, near }) => (
  <>
    <Circle cx={108} cy={48} r={13} fill="#FFF6DC" opacity={0.95} />
    <Path d="M0 96 L34 58 L58 82 L88 50 L122 88 L148 66 V176 H0 Z" fill={far} opacity={0.55} />
    <Path d="M0 108 Q36 78 74 98 Q112 116 148 88 V176 H0 Z" fill={far} />
    <G stroke="#FFFFFF" strokeOpacity={0.3} strokeWidth={1.4} fill="none">
      <Path d="M0 116 Q36 88 72 107" />
      <Path d="M84 111 Q118 118 148 98" />
    </G>
    <Path d="M0 124 Q50 108 92 122 Q122 131 148 118 V176 H0 Z" fill={near} />
    {[20, 34, 122].map((x, index) => (
      <Path key={x} d={`M${x} ${index === 1 ? 98 : 92} l9 20 h-5 l6 12 h-20 l6 -12 h-5 Z`} fill={near} />
    ))}
  </>
);

const BeachScene: React.FC<Look> = ({ far, near }) => (
  <>
    <Circle cx={86} cy={80} r={19} fill="#FFF3CF" opacity={0.95} />
    <Rect y={84} width={WIDTH} height={92} fill={far} />
    <G fill="#FFFFFF" opacity={0.45}>
      <Rect x={68} y={90} width={36} height={2.4} rx={1.2} />
      <Rect x={75} y={97} width={22} height={2.4} rx={1.2} />
      <Rect x={116} y={102} width={22} height={2.4} rx={1.2} />
    </G>
    <Path d="M112 82 L112 66 L124 82 Z" fill="#FFFFFF" />
    <Path d="M106 84 H128 L124 89 H110 Z" fill="#FFFFFF" />
    <Path d="M0 114 Q30 104 60 116 Q100 131 148 118 V176 H0 Z" fill={near} />
    <Path d="M30 118 Q36 88 28 62" stroke={near} strokeWidth={4.5} strokeLinecap="round" fill="none" />
    <G stroke={near} strokeWidth={5} strokeLinecap="round" fill="none">
      <Path d="M28 62 Q14 50 4 60" />
      <Path d="M28 62 Q20 44 8 42" />
      <Path d="M28 62 Q36 44 50 45" />
      <Path d="M28 62 Q44 52 54 64" />
    </G>
  </>
);

const PalaceScene: React.FC<Look> = ({ far, near }) => (
  <>
    <Circle cx={116} cy={40} r={11} fill="#FFF3DA" opacity={0.9} />
    <G fill={far}>
      <Path d="M56 74 Q56 52 74 45 Q92 52 92 74 Z" />
      <Rect x={73} y={36} width={2} height={11} />
      <Rect x={50} y={74} width={48} height={50} />
      <Rect x={18} y={86} width={112} height={38} />
      {[24, 124].map(x => (
        <G key={x}>
          <Rect x={x - 6} y={68} width={12} height={56} />
          <Path d={`M${x - 8} 68 Q${x - 8} 57 ${x} 53 Q${x + 8} 57 ${x + 8} 68 Z`} />
          <Rect x={x - 0.75} y={47} width={1.5} height={7} />
        </G>
      ))}
    </G>
    <G fill={near} opacity={0.75}>
      <Path d="M66 122 V98 Q66 88 74 84 Q82 88 82 98 V122 Z" />
      {[38, 51, 97, 110].map(x => (
        <Path key={x} d={`M${x - 4} 120 V103 Q${x - 4} 97 ${x} 94 Q${x + 4} 97 ${x + 4} 103 V120 Z`} />
      ))}
      <Circle cx={74} cy={67} r={3} />
    </G>
    <Rect y={120} width={WIDTH} height={56} fill={near} />
  </>
);

const TIERS = [0, 1, 2, 3, 4];

const TempleScene: React.FC<Look> = ({ sky, far, near }) => (
  <>
    <Circle cx={74} cy={66} r={36} fill="#FFFFFF" opacity={0.22} />
    <G fill={far}>
      <Path d="M58 46 Q58 36 74 36 Q90 36 90 46 Z" />
      {[64, 74, 84].map(x => (
        <Path key={x} d={`M${x - 1.5} 37 L${x} 28 L${x + 1.5} 37 Z`} />
      ))}
      {TIERS.map(tier => {
        const half = 17 + tier * 4;
        const y = 46 + tier * 12;
        return (
          <G key={tier}>
            <Rect x={74 - half - 2} y={y} width={half * 2 + 4} height={3} rx={1} />
            <Path d={`M${74 - half} ${y + 3} H${74 + half} L${74 + half + 3} ${y + 12} H${74 - half - 3} Z`} opacity={0.88} />
          </G>
        );
      })}
      <Rect x={36} y={106} width={76} height={18} />
      <Rect x={10} y={112} width={128} height={12} opacity={0.8} />
    </G>
    {TIERS.map(tier => (
      <G key={tier} fill={sky[0]} opacity={0.75}>
        <Rect x={71.5} y={50.5 + tier * 12} width={5} height={6.5} rx={1} />
        <Rect x={61 - tier * 2} y={51 + tier * 12} width={3.5} height={5.5} rx={1} />
        <Rect x={83.5 + tier * 2} y={51 + tier * 12} width={3.5} height={5.5} rx={1} />
      </G>
    ))}
    <Path d="M67 122 V113 Q67 108 74 108 Q81 108 81 113 V122 Z" fill={near} />
    <Rect y={121} width={WIDTH} height={55} fill={near} />
    <Ellipse cx={14} cy={121} rx={16} ry={9} fill={near} />
    <Ellipse cx={136} cy={121} rx={18} ry={11} fill={near} />
  </>
);

const SCENES: Record<SceneName, React.FC<Look>> = {
  Hills: HillsScene,
  Beach: BeachScene,
  Palace: PalaceScene,
  Temple: TempleScene,
};

const Postcard: React.FC<{ id: string }> = ({ id }) => {
  const look = LOOKS[id];
  const Scene = SCENES[look.scene];
  return (
    <Svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={look.sky[0]} />
          <Stop offset="0.65" stopColor={look.sky[1]} />
        </LinearGradient>
      </Defs>
      <Rect width={WIDTH} height={HEIGHT} fill={`url(#sky-${id})`} />
      <Scene {...look} />
    </Svg>
  );
};

export const Getaways: React.FC<{ onSelect: (destination: Destination) => void }> = ({ onSelect }) => {
  const [mapOpen, setMapOpen] = useState(false);

  return (
    <Section title="Popular getaways" action="View map" onAction={() => setMapOpen(true)}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={WIDTH + 12}
        contentContainerStyle={styles.row}
      >
        {GETAWAYS.map(place => (
          <TouchableOpacity
            key={place.id}
            style={styles.card}
            onPress={() =>
              onSelect({ name: place.name, address: `${place.name}, ${place.state}, India`, lat: place.lat, lng: place.lng })
            }
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={`${place.name}, ${place.state}. Book a driver`}
          >
            <Postcard id={place.id} />
            <View style={styles.caption}>
              <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.name}>
                {place.name}
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.state}>
                {place.state}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <OutstationMapModal
        visible={mapOpen}
        onClose={() => setMapOpen(false)}
        onSelectDestination={(name, address, lat, lng) => {
          setMapOpen(false);
          onSelect({ name, address, lat, lng });
        }}
      />
    </Section>
  );
};

const styles = StyleSheet.create({
  row: { paddingHorizontal: GUTTER, gap: 12 },
  card: { width: WIDTH, height: HEIGHT, borderRadius: 20, overflow: 'hidden', justifyContent: 'flex-end' },
  caption: { paddingHorizontal: 14, paddingBottom: 9 },
  name: { color: '#FFFFFF', fontSize: mS(16), lineHeight: mS(21), fontWeight: '700' },
  state: { color: '#FFFFFF', fontSize: mS(12), lineHeight: mS(16) },
});
