import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const AnimatedPath = Animated.createAnimatedComponent(Path);

type Point = { x: number; y: number };

const BRAND = '#0066FF';

// --- Geometry -------------------------------------------------------------
// Streets sit on an uneven grid that is tilted as a whole. Routes are written
// in grid coordinates so they always follow a street.
const TILT = -12;
const TILT_RAD = (TILT * Math.PI) / 180;
const EXTENT = 1600;

const STREETS_U = [-860, -700, -560, -430, -330, -210, -110, 10, 130, 240, 360, 430, 560, 680, 830, 960];
const STREETS_V = [-760, -640, -500, -400, -290, -170, -80, 20, 110, 200, 310, 390, 520, 640, 760];
const AVENUES_U = [-430, 130, 560];
const AVENUES_V = [-290, 110, 520];

const toWorld = (u: number, v: number): Point => ({
  x: u * Math.cos(TILT_RAD) - v * Math.sin(TILT_RAD),
  y: u * Math.sin(TILT_RAD) + v * Math.cos(TILT_RAD),
});

const CORNER = 16;
const STEP = 5;

/** Samples a route with rounded corners, with heading and distance at each point. */
const buildRoute = (gridNodes: [number, number][]) => {
  const nodes = gridNodes.map(([u, v]) => toWorld(u, v));
  const points: Point[] = [nodes[0]];

  const towards = (a: Point, b: Point, distance: number): Point => {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    return {
      x: a.x + ((b.x - a.x) * distance) / length,
      y: a.y + ((b.y - a.y) * distance) / length,
    };
  };
  const lineTo = (end: Point) => {
    const start = points[points.length - 1];
    const count = Math.max(1, Math.round(Math.hypot(end.x - start.x, end.y - start.y) / STEP));
    for (let i = 1; i <= count; i++) {
      points.push({
        x: start.x + ((end.x - start.x) * i) / count,
        y: start.y + ((end.y - start.y) * i) / count,
      });
    }
  };

  for (let i = 1; i < nodes.length - 1; i++) {
    const enter = towards(nodes[i], nodes[i - 1], CORNER);
    const exit = towards(nodes[i], nodes[i + 1], CORNER);
    lineTo(enter);
    for (let k = 1; k <= 6; k++) {
      const t = k / 6;
      const a = (1 - t) * (1 - t);
      const b = 2 * (1 - t) * t;
      const c = t * t;
      points.push({
        x: a * enter.x + b * nodes[i].x + c * exit.x,
        y: a * enter.y + b * nodes[i].y + c * exit.y,
      });
    }
  }
  lineTo(nodes[nodes.length - 1]);

  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    distances.push(
      distances[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y),
    );
  }
  const length = distances[distances.length - 1];

  return {
    length,
    stops: distances.map(d => d / length),
    xs: points.map(p => p.x),
    ys: points.map(p => p.y),
    headings: points.map((p, i) => {
      const from = points[Math.max(0, i - 1)];
      const to = points[Math.min(points.length - 1, i + 1)];
      return (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI + 90;
    }),
    d: points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '),
  };
};

const TRIP = buildRoute([[10, 200], [130, 200], [130, 110], [240, 110], [240, 20], [325, 20]]);
const APPROACH = buildRoute([[10, 60], [10, 182]]);
const DESTINATION = toWorld(325, 20);

// The part of the map that must stay visible on every screen size.
const CORE = { x: 0, y: -90, width: 345, height: 325 };

// --- Timeline (fractions of one loop) --------------------------------------
const LOOP_MS = 10000;
const DRIVER_ARRIVES = 0.28;
const CAR_LEAVES = 0.36;
const CAR_ARRIVES = 0.84;

export const MAP_POSITION = { midway: 0.6, almostThere: 0.77 };

const PALETTE = {
  light: {
    land: '#E6EDF6',
    street: '#FFFFFF',
    water: '#C5DCF8',
    park: '#D3E8D6',
    route: '#A9C8F7',
    label: '#FFFFFF',
    labelText: '#0F172A',
    carOutline: '#64748B',
  },
  dark: {
    land: '#071326',
    street: '#162745',
    water: '#0A2B57',
    park: '#0C2A2B',
    route: '#24497F',
    label: '#14284A',
    labelText: '#F8FAFC',
    carOutline: '#020813',
  },
};

const MIN_TRIP_HEIGHT = 120;

const CAR_W = 24;
const CAR_H = 46;
const BADGE = 38;
const PIN = 44;

interface WelcomeMapProps {
  isDark: boolean;
  backgroundColor: string;
  /** Space at the top taken by the status bar and logo. */
  topInset: number;
  /**
   * Hold the car at this point of the trip (see MAP_POSITION) instead of looping.
   * Changing it drives the car there.
   */
  position?: number;
}

const WelcomeMap: React.FC<WelcomeMapProps> = ({ isDark, backgroundColor, topInset, position }) => {
  const palette = isDark ? PALETTE.dark : PALETTE.light;
  const isFocused = useIsFocused();
  const reduceMotion = useReducedMotion();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const progress = useSharedValue(position ?? 0);
  const hasPosition = useRef(false);

  useEffect(() => {
    if (position !== undefined) {
      // Jump to the first position; animate only later changes.
      const shouldDrive = hasPosition.current && !reduceMotion;
      hasPosition.current = true;
      progress.value = shouldDrive
        ? withTiming(position, { duration: 450, easing: Easing.out(Easing.cubic) })
        : position;
      return;
    }
    if (reduceMotion) {
      progress.value = MAP_POSITION.midway;
      return;
    }
    if (!isFocused) {
      return;
    }
    progress.value = 0;
    progress.value = withRepeat(
      withTiming(1, { duration: LOOP_MS, easing: Easing.linear }),
      -1,
    );
    return () => cancelAnimation(progress);
  }, [isFocused, reduceMotion, position, progress]);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  // Fit CORE into the space under the logo; streets run on past the edges.
  const view = useMemo(() => {
    const usableHeight = Math.max(size.height - topInset - 32, 80);
    const fit = Math.min(size.width / CORE.width, usableHeight / CORE.height, 1.5) || 1;
    return {
      scale: fit,
      left: (size.width - CORE.width * fit) / 2 - CORE.x * fit,
      top: topInset + (usableHeight - CORE.height * fit) / 2 - CORE.y * fit,
    };
  }, [size, topInset]);
  const { scale, left, top } = view;
  // With the keyboard open there's no space for the trip, only for the streets.
  const hasRoomForTrip = size.height - topInset - 32 >= MIN_TRIP_HEIGHT;

  const sceneStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.04, 0.95, 1], [0, 1, 1, 0]),
  }));

  const driverStyle = useAnimatedStyle(() => {
    const walked = interpolate(progress.value, [0.03, DRIVER_ARRIVES], [0, 1], 'clamp');
    const boarded = interpolate(
      progress.value,
      [DRIVER_ARRIVES, CAR_LEAVES],
      [1, 0],
      'clamp',
    );
    return {
      opacity: boarded,
      transform: [
        { translateX: left + interpolate(walked, APPROACH.stops, APPROACH.xs) * scale - BADGE / 2 },
        { translateY: top + interpolate(walked, APPROACH.stops, APPROACH.ys) * scale - BADGE / 2 },
        { scale: 0.6 + boarded * 0.4 },
      ],
    };
  });

  const carStyle = useAnimatedStyle(() => {
    const linear = interpolate(progress.value, [CAR_LEAVES, CAR_ARRIVES], [0, 1], 'clamp');
    const driven = linear * linear * (3 - 2 * linear);
    return {
      transform: [
        { translateX: left + interpolate(driven, TRIP.stops, TRIP.xs) * scale - CAR_W / 2 },
        { translateY: top + interpolate(driven, TRIP.stops, TRIP.ys) * scale - CAR_H / 2 },
        { rotate: `${interpolate(driven, TRIP.stops, TRIP.headings)}deg` },
      ],
    };
  });

  const carLabelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [CAR_LEAVES - 0.03, CAR_LEAVES + 0.02], [1, 0], 'clamp'),
  }));

  const approachProps = useAnimatedProps(() => ({
    strokeOpacity: interpolate(progress.value, [DRIVER_ARRIVES, CAR_LEAVES], [1, 0], 'clamp'),
  }));

  const trailProps = useAnimatedProps(() => {
    const linear = interpolate(progress.value, [CAR_LEAVES, CAR_ARRIVES], [0, 1], 'clamp');
    const driven = linear * linear * (3 - 2 * linear);
    return { strokeDashoffset: TRIP.length * (1 - driven) };
  });

  const labelBox = [styles.label, { backgroundColor: palette.label }];
  const labelText = [styles.labelText, { color: palette.labelText }];
  const viewBox = `${-left / scale} ${-top / scale} ${size.width / scale} ${size.height / scale}`;
  const clearBackground = `${backgroundColor}00`;

  return (
    <View
      style={[styles.fill, { backgroundColor: palette.land }]}
      onLayout={onLayout}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {size.width > 0 && (
        <>
          <Svg width={size.width} height={size.height} viewBox={viewBox} style={styles.layer}>
            <G transform={`rotate(${TILT})`}>
              <Rect x={130} y={110} width={110} height={90} fill={palette.park} />
              <Rect x={-210} y={-170} width={220} height={90} fill={palette.park} />
              <Rect x={360} y={-290} width={200} height={120} fill={palette.park} />
            </G>
            <Path
              d="M-900 400 C-300 330 40 330 190 262 S330 95 460 60 S900 40 1300 -60"
              stroke={palette.water}
              strokeWidth={54}
              fill="none"
            />
            <G transform={`rotate(${TILT})`} stroke={palette.street}>
              {STREETS_U.map(u => (
                <Path
                  key={`u${u}`}
                  d={`M${u} ${-EXTENT}V${EXTENT}`}
                  strokeWidth={AVENUES_U.includes(u) ? 15 : 8}
                />
              ))}
              {STREETS_V.map(v => (
                <Path
                  key={`v${v}`}
                  d={`M${-EXTENT} ${v}H${EXTENT}`}
                  strokeWidth={AVENUES_V.includes(v) ? 15 : 8}
                />
              ))}
            </G>
            {hasRoomForTrip && (
              <Path d={TRIP.d} stroke={palette.route} strokeWidth={6} strokeLinecap="round" fill="none" />
            )}
          </Svg>

          <Animated.View style={[styles.layer, styles.fill, sceneStyle, !hasRoomForTrip && styles.hidden]}>
            <Svg width={size.width} height={size.height} viewBox={viewBox} style={styles.layer}>
              <AnimatedPath
                d={APPROACH.d}
                animatedProps={approachProps}
                stroke={BRAND}
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeDasharray="0.1 8"
                fill="none"
              />
              <AnimatedPath
                d={TRIP.d}
                stroke={BRAND}
                strokeWidth={6}
                strokeDasharray={[TRIP.length, TRIP.length]}
                animatedProps={trailProps}
                fill="none"
              />
            </Svg>

            <Animated.View
              style={[
                styles.anchor,
                { left: left + TRIP.xs[0] * scale + 2, top: top + TRIP.ys[0] * scale + 20 },
                carLabelStyle,
              ]}
            >
              <View style={labelBox}>
                <Text allowFontScaling={false} style={labelText}>Your car</Text>
              </View>
            </Animated.View>

            <Animated.View style={[styles.car, carStyle]}>
              <Svg width={CAR_W} height={CAR_H} viewBox="0 0 24 46">
                <Rect x={1} y={1} width={22} height={44} rx={8} fill="#FFFFFF" stroke={palette.carOutline} strokeWidth={1.2} />
                <Path d="M4.5 15 Q12 10.5 19.5 15 L18 20.5 H6 Z" fill="#1E293B" />
                <Path d="M6 34 H18 L19 38.5 Q12 41 5 38.5 Z" fill="#1E293B" />
                <Path d="M4 18 L5.2 22 V32 L4 35 Z M20 18 L18.8 22 V32 L20 35 Z" fill="#475569" />
                <Circle cx={5.5} cy={4.5} r={1.5} fill="#FBBF24" />
                <Circle cx={18.5} cy={4.5} r={1.5} fill="#FBBF24" />
              </Svg>
            </Animated.View>

            <Animated.View style={[styles.driver, driverStyle]}>
              <View style={styles.badge}>
                <MaterialCommunityIcons name="account-tie-hat" size={22} color="#FFFFFF" />
              </View>
              <View style={[labelBox, styles.driverLabel]}>
                <Text allowFontScaling={false} style={labelText}>Our driver</Text>
              </View>
            </Animated.View>
          </Animated.View>

          <View
            style={[
              styles.anchor,
              !hasRoomForTrip && styles.hidden,
              {
                left: left + DESTINATION.x * scale - PIN / 2,
                top: top + DESTINATION.y * scale - PIN * 0.92,
              },
            ]}
          >
            <MaterialCommunityIcons name="map-marker" size={PIN} color={BRAND} />
          </View>
        </>
      )}

      <LinearGradient
        colors={[backgroundColor, clearBackground]}
        style={[styles.topFade, { height: topInset + 24 }]}
      />
      <LinearGradient colors={[clearBackground, backgroundColor]} style={styles.bottomFade} />
    </View>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  layer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  anchor: { position: 'absolute' },
  hidden: { display: 'none' },
  car: { position: 'absolute', left: 0, top: 0, width: CAR_W, height: CAR_H },
  driver: { position: 'absolute', left: 0, top: 0, width: BADGE, height: BADGE },
  badge: {
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    backgroundColor: BRAND,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverLabel: { position: 'absolute', left: BADGE + 6, top: 5, width: 84, alignItems: 'center' },
  label: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    elevation: 4,
    shadowColor: '#0F172A',
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  labelText: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  topFade: { position: 'absolute', top: 0, left: 0, right: 0 },
  bottomFade: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 96 },
});

export default WelcomeMap;
