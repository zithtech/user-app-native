import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

export const SCENE_HEIGHT = 138;
const ROAD_HEIGHT = 30;
const HORIZON = SCENE_HEIGHT - ROAD_HEIGHT;
const TILE = 440;
const DASH = 56;
const CAR_WIDTH = 196;
const CAR_SCALE = CAR_WIDTH / 200;
const WHEEL = 26 * CAR_SCALE;

/** 0 → 1 over and over while `running`. */
const useLoop = (duration: number, running: boolean) => {
  const progress = useSharedValue(0);
  useEffect(() => {
    if (!running) return;
    progress.value = 0;
    progress.value = withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1);
    return () => cancelAnimation(progress);
  }, [duration, progress, running]);
  return progress;
};

interface LayerProps {
  tile: number;
  height: number;
  duration: number;
  running: boolean;
  bottom: number;
  children: React.ReactNode;
}

/** A strip of identical tiles that slides left by one tile, then starts over unnoticed. */
const Layer: React.FC<LayerProps> = ({ tile, height, duration, running, bottom, children }) => {
  const { width } = useWindowDimensions();
  const progress = useLoop(duration, running);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: -progress.value * tile }] }));
  const copies = Math.ceil(width / tile) + 1;
  return (
    <Animated.View style={[styles.layer, { bottom, height, width: copies * tile }, slide]}>
      {Array.from({ length: copies }, (_, index) => (
        <Svg key={index} width={tile} height={height}>
          {children}
        </Svg>
      ))}
    </Animated.View>
  );
};

// x, width, height
const TOWERS = [
  [0, 34, 58], [38, 26, 84], [68, 40, 46], [112, 30, 72], [146, 22, 98], [172, 38, 60],
  [216, 28, 80], [248, 44, 50], [296, 24, 90], [324, 34, 64], [362, 28, 76], [394, 42, 52],
];
const TREES = [24, 96, 128, 206, 282, 304, 390];

const City = () => (
  <>
    {TOWERS.map(([x, width, height]) => (
      <G key={x}>
        <Rect x={x} y={HORIZON - height} width={width} height={height} rx={3} fill="#FFFFFF" opacity={0.16} />
        {[12, 24, 36].map(row => (
          <G key={row}>
            <Rect x={x + width * 0.25 - 2} y={HORIZON - height + row} width={4} height={5} fill="#FFFFFF" opacity={0.28} />
            <Rect x={x + width * 0.7 - 2} y={HORIZON - height + row} width={4} height={5} fill="#FFFFFF" opacity={0.28} />
          </G>
        ))}
      </G>
    ))}
  </>
);

const Hills = () => (
  <>
    <Path
      d={`M0 ${HORIZON} L0 62 Q60 20 120 58 Q170 88 220 44 Q270 4 330 50 Q390 92 440 62 L440 ${HORIZON} Z`}
      fill="#FFFFFF"
      opacity={0.14}
    />
    <Path
      d={`M0 ${HORIZON} L0 86 Q80 56 150 84 Q220 106 300 74 Q370 50 440 86 L440 ${HORIZON} Z`}
      fill="#FFFFFF"
      opacity={0.16}
    />
  </>
);

const Trees = () => (
  <>
    {TREES.map((x, index) => (
      <G key={x} opacity={0.4}>
        <Rect x={x - 1.5} y={26} width={3} height={14} fill="#FFFFFF" />
        <Ellipse cx={x} cy={18} rx={index % 2 ? 9 : 11} ry={index % 2 ? 12 : 14} fill="#FFFFFF" />
      </G>
    ))}
  </>
);

const Wheel: React.FC<{ x: number; running: boolean }> = ({ x, running }) => {
  const progress = useLoop(900, running);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${progress.value * 360}deg` }] }));
  return (
    <Animated.View style={[styles.wheel, { left: x * CAR_SCALE - WHEEL / 2 }, spin]}>
      <Svg width={WHEEL} height={WHEEL} viewBox="0 0 26 26">
        <Circle cx={13} cy={13} r={13} fill="#0B1220" />
        <Circle cx={13} cy={13} r={8} fill="#CBD5E1" />
        {[0, 60, 120].map(angle => (
          <Line key={angle} x1={13} y1={6} x2={13} y2={20} stroke="#64748B" strokeWidth={2} transform={`rotate(${angle} 13 13)`} />
        ))}
        <Circle cx={13} cy={13} r={2.4} fill="#0B1220" />
      </Svg>
    </Animated.View>
  );
};

/** The customer's own car: they sit in the back, a T2Drive driver in a cap is at the wheel. */
const Car: React.FC<{ running: boolean }> = ({ running }) => {
  const progress = useLoop(1400, running);
  const bob = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.sin(progress.value * Math.PI * 2) * 0.8 }],
  }));
  return (
    <View style={styles.car}>
      <Animated.View style={bob}>
        <Svg width={CAR_WIDTH} height={78 * CAR_SCALE} viewBox="0 0 200 78">
          <Ellipse cx={100} cy={72} rx={92} ry={4} fill="#000000" opacity={0.25} />
          <Path
            d="M8 52 Q6 40 20 37 L48 33 Q66 11 92 10 L118 10 Q138 11 156 32 L180 37 Q194 40 193 52 L192 57 Q191 61 187 61 L14 61 Q9 61 8 52 Z"
            fill="#FFFFFF"
          />
          <Path d="M8 52 L193 52 L192 57 Q191 61 187 61 L14 61 Q9 61 8 52 Z" fill="#DCE6F5" />
          <Path d="M57 33 Q72 16 92 15 L99 15 L99 33 Z" fill="#173A7A" />
          <Path d="M104 15 L117 15 Q133 16 148 33 L104 33 Z" fill="#173A7A" />
          {/* Passenger */}
          <Path d="M73 33 Q74 27 81 27 Q88 27 89 33 Z" fill="#FBBF24" />
          <Circle cx={81} cy={22.5} r={4.8} fill="#E8B48C" />
          <Path d="M76 22 Q76 17 81 17 Q86 17 86 21 Q81 19.5 76 22 Z" fill="#2A1A12" />
          {/* Driver */}
          <Path d="M111 33 Q112 27 119 27 Q126 27 127 33 Z" fill="#0066FF" />
          <Circle cx={119} cy={22.8} r={4.8} fill="#C68A5E" />
          <Path d="M114 21 Q114 16.5 119 16.5 Q124 16.5 124 20 L128 21.4 L114 21.4 Z" fill="#0B1220" />
          <Line x1={101.5} y1={34} x2={101.5} y2={58} stroke="#B8C7DE" strokeWidth={1} />
          <Rect x={84} y={39} width={10} height={2.4} rx={1.2} fill="#94A3B8" />
          <Rect x={130} y={39} width={10} height={2.4} rx={1.2} fill="#94A3B8" />
          <Path d="M182 40 Q191 41 192 47 L183 46 Z" fill="#FDE68A" />
          <Path d="M10 42 L18 41 L17 48 L8 48 Z" fill="#EF4444" />
          <Circle cx={48} cy={60} r={15} fill="#0A2A66" />
          <Circle cx={154} cy={60} r={15} fill="#0A2A66" />
        </Svg>
      </Animated.View>
      <Wheel x={48} running={running} />
      <Wheel x={154} running={running} />
    </View>
  );
};

interface DriveSceneProps {
  hills: boolean;
  active: boolean;
  roadColor: string;
}

/** Decorative. Holds still when Home is hidden or the phone asks for reduced motion. */
export const DriveScene: React.FC<DriveSceneProps> = ({ hills, active, roadColor }) => {
  const running = !useReducedMotion() && active;
  return (
    <View
      style={styles.scene}
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <Layer tile={TILE} height={HORIZON} bottom={ROAD_HEIGHT} duration={45000} running={running}>
        {hills ? <Hills /> : <City />}
      </Layer>
      <Layer tile={TILE} height={40} bottom={ROAD_HEIGHT} duration={16000} running={running}>
        <Trees />
      </Layer>
      <View style={[styles.road, { backgroundColor: roadColor }]} />
      <Layer tile={DASH} height={3} bottom={8} duration={900} running={running}>
        <Rect width={DASH * 0.5} height={3} rx={1.5} fill="#FFFFFF" opacity={0.55} />
      </Layer>
      <Car running={running} />
    </View>
  );
};

const styles = StyleSheet.create({
  scene: { height: SCENE_HEIGHT, overflow: 'hidden' },
  layer: { position: 'absolute', left: 0, flexDirection: 'row' },
  road: { position: 'absolute', left: 0, right: 0, bottom: 0, height: ROAD_HEIGHT },
  car: { position: 'absolute', bottom: 12, alignSelf: 'center', width: CAR_WIDTH },
  wheel: { position: 'absolute', top: 60 * CAR_SCALE - WHEEL / 2, width: WHEEL, height: WHEEL },
});
