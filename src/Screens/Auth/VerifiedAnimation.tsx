import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  cancelAnimation,
  interpolate,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { BRAND, useAuthPalette } from './AuthUI';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const STAGE = 280;
const BOX = 56;
const BOX_GAP = 12;
const BADGE = 128;
const TICK_PATH = 'M38 66 L57 85 L92 47';
const TICK_LENGTH = 82;
const BOXES = [0, 1, 2, 3];
const SPARKS = Array.from({ length: 10 }, (_, index) => index * 36);

// The code boxes light up one by one, slide into each other, and become the tick.
const LIGHT_MS = 480;
const GATHER_AT = 560;
const GATHER_MS = 340;
const POP_AT = GATHER_AT + GATHER_MS - 60;
const DRAW_AT = POP_AT + 140;
const DRAW_MS = 320;

interface BoxProps {
  index: number;
  light: SharedValue<number>;
  gather: SharedValue<number>;
}

const CodeBox: React.FC<BoxProps> = ({ index, light, gather }) => {
  const { palette } = useAuthPalette();
  const offset = (index - (BOXES.length - 1) / 2) * (BOX + BOX_GAP);
  const from = index * 0.2;
  const emptyColor = palette.field;
  const emptyBorder = palette.fieldBorder;
  const dotColor = palette.placeholder;

  const boxStyle = useAnimatedStyle(() => {
    const lit = interpolate(light.value, [from, from + 0.4], [0, 1], 'clamp');
    return {
      backgroundColor: interpolateColor(lit, [0, 1], [emptyColor, BRAND]),
      borderColor: interpolateColor(lit, [0, 1], [emptyBorder, BRAND]),
      borderRadius: interpolate(gather.value, [0, 1], [16, BOX / 2]),
      transform: [
        { translateX: offset * (1 - gather.value) },
        { translateY: interpolate(lit, [0, 0.5, 1], [0, -8, 0]) },
      ],
    };
  });
  const dotStyle = useAnimatedStyle(() => ({
    opacity: interpolate(gather.value, [0, 0.5], [1, 0], 'clamp'),
    backgroundColor: interpolateColor(
      interpolate(light.value, [from, from + 0.4], [0, 1], 'clamp'),
      [0, 1],
      [dotColor, '#FFFFFF'],
    ),
  }));

  return (
    <Animated.View style={[styles.box, boxStyle]}>
      <Animated.View style={[styles.dot, dotStyle]} />
    </Animated.View>
  );
};

const Spark: React.FC<{ angle: number; burst: SharedValue<number> }> = ({ angle, burst }) => {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(burst.value, [0, 0.1, 0.55, 1], [0, 1, 1, 0]),
    transform: [
      { rotate: `${angle}deg` },
      { translateY: -interpolate(burst.value, [0, 1], [BADGE / 2 - 4, BADGE / 2 + 44]) },
      { scaleY: interpolate(burst.value, [0, 0.35, 1], [0.3, 1, 0.2]) },
    ],
  }));
  return <Animated.View style={[styles.spark, style]} />;
};

interface VerifiedAnimationProps {
  /** Called as the tick appears. */
  onVerified?: () => void;
}

const VerifiedAnimation: React.FC<VerifiedAnimationProps> = ({ onVerified }) => {
  const reduceMotion = useReducedMotion();
  const light = useSharedValue(0);
  const gather = useSharedValue(0);
  const pop = useSharedValue(0);
  const draw = useSharedValue(0);
  const burst = useSharedValue(0);
  const onVerifiedRef = useRef(onVerified);
  onVerifiedRef.current = onVerified;

  useEffect(() => {
    if (reduceMotion) {
      [light, gather, pop, draw, burst].forEach(step => {
        step.value = 1;
      });
      onVerifiedRef.current?.();
      return;
    }
    light.value = withDelay(80, withTiming(1, { duration: LIGHT_MS, easing: Easing.linear }));
    gather.value = withDelay(
      GATHER_AT,
      withTiming(1, { duration: GATHER_MS, easing: Easing.inOut(Easing.cubic) }),
    );
    pop.value = withDelay(POP_AT, withSpring(1, { mass: 1, damping: 14, stiffness: 190 }));
    draw.value = withDelay(
      DRAW_AT,
      withTiming(1, { duration: DRAW_MS, easing: Easing.out(Easing.cubic) }),
    );
    burst.value = withDelay(
      POP_AT + 40,
      withTiming(1, { duration: 750, easing: Easing.out(Easing.cubic) }),
    );
    const timer = setTimeout(() => onVerifiedRef.current?.(), DRAW_AT);
    return () => {
      clearTimeout(timer);
      [light, gather, pop, draw, burst].forEach(cancelAnimation);
    };
  }, [reduceMotion, light, gather, pop, draw, burst]);

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pop.value, [0, 0.05], [0, 1], 'clamp'),
    transform: [{ scale: interpolate(pop.value, [0, 1], [BOX / BADGE, 1]) }],
  }));
  const haloStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pop.value, [0, 1], [0, 0.14], 'clamp'),
    transform: [{ scale: interpolate(pop.value, [0, 1], [0.4, 1]) }],
  }));
  const tickProps = useAnimatedProps(() => ({
    strokeDashoffset: TICK_LENGTH * (1 - draw.value),
    // Round caps would show as a dot before the line starts.
    strokeOpacity: draw.value > 0.01 ? 1 : 0,
  }));

  return (
    <View
      style={styles.stage}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[styles.halo, haloStyle]} />
      {SPARKS.map(angle => (
        <Spark key={angle} angle={angle} burst={burst} />
      ))}
      {BOXES.map(index => (
        <CodeBox key={index} index={index} light={light} gather={gather} />
      ))}
      <Animated.View style={[styles.badge, badgeStyle]}>
        <Svg width={BADGE} height={BADGE} viewBox="0 0 128 128">
          <AnimatedPath
            d={TICK_PATH}
            stroke="#FFFFFF"
            strokeWidth={11}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={[TICK_LENGTH, TICK_LENGTH]}
            animatedProps={tickProps}
            fill="none"
          />
        </Svg>
      </Animated.View>
    </View>
  );
};

const centered = (width: number, height: number) => ({
  position: 'absolute' as const,
  left: (STAGE - width) / 2,
  top: (STAGE - height) / 2,
  width,
  height,
});

const styles = StyleSheet.create({
  stage: { width: STAGE, height: STAGE },
  box: {
    ...centered(BOX, BOX),
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
  badge: { ...centered(BADGE, BADGE), borderRadius: BADGE / 2, backgroundColor: BRAND },
  halo: { ...centered(188, 188), borderRadius: 94, backgroundColor: BRAND },
  spark: { ...centered(5, 18), borderRadius: 2.5, backgroundColor: BRAND },
});

export default VerifiedAnimation;
