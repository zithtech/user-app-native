import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS } from '../../lib/responsive';
import { Offer } from '../../utils/offers';
import { FONT_CAP } from '../Auth/AuthUI';
import { useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';

const NOTCH = 22;

/** A gold seal with sixteen points. */
const SEAL = Array.from({ length: 32 }, (_, i) => {
  const angle = (i * Math.PI) / 16;
  const radius = i % 2 ? 41 : 48;
  return `${i ? 'L' : 'M'}${(50 + radius * Math.sin(angle)).toFixed(1)} ${(50 - radius * Math.cos(angle)).toFixed(1)}`;
}).join(' ');

const Seal: React.FC<{ kind: Offer['kind'] }> = ({ kind }) => (
  <Svg width={92} height={92} viewBox="0 0 100 100">
    <Path d={`${SEAL} Z`} fill="#FFC93C" strokeLinejoin="round" stroke="#FFC93C" strokeWidth={3} />
    <Circle cx={50} cy={50} r={33} fill="none" stroke="#B77900" strokeWidth={1.8} strokeDasharray="3 4" />
    <G stroke="#5B3A00" strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
      {kind === 'percent' ? (
        <>
          <Path d="M62 36 L38 64" />
          <Circle cx={39} cy={39} r={5} />
          <Circle cx={61} cy={61} r={5} />
        </>
      ) : (
        <Path d="M38 34 H62 M38 44 H62 M38 34 Q55 34 55 44 Q55 54 38 54 L54 69" />
      )}
    </G>
  </Svg>
);

interface Props {
  offer: Offer;
  copied: boolean;
  onCopy: () => void;
  onOpen: () => void;
}

/** The usable offer that ends first, given the most room. */
export const TopOffer: React.FC<Props> = ({ offer, copied, onCopy, onOpen }) => {
  const { palette } = useHomePalette();
  const notch = { backgroundColor: palette.background };
  return (
    <Animated.View entering={FadeInDown.duration(350)} style={styles.shadow}>
      <LinearGradient colors={['#6D28D9', '#B21FB8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.ticket}>
        <View style={styles.glow} />
        <TouchableOpacity
          style={styles.top}
          onPress={onOpen}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={[`${offer.value} off`, offer.saving, offer.minimum, offer.when].filter(Boolean).join('. ')}
          accessibilityHint="Shows how to use this offer"
        >
          <View style={styles.flex}>
            <View style={styles.when}>
              <MaterialCommunityIcons name="clock-outline" size={mS(14)} color="#4A2F00" />
              <Text maxFontSizeMultiplier={FONT_CAP} style={styles.whenText}>
                {offer.when}
              </Text>
            </View>
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={styles.value}>
              {offer.value} off
            </Text>
            <Text maxFontSizeMultiplier={FONT_CAP} style={styles.saving}>
              {offer.saving}
            </Text>
            {offer.minimum && (
              <Text maxFontSizeMultiplier={FONT_CAP} style={styles.minimum}>
                {offer.minimum}
              </Text>
            )}
          </View>
          <View style={styles.seal}>
            <Seal kind={offer.kind} />
          </View>
        </TouchableOpacity>

        <View style={styles.seam}>
          <View style={[styles.notch, styles.notchLeft, notch]} />
          <View style={styles.dashes}>
            {Array.from({ length: 60 }, (_, i) => (
              <View key={i} style={styles.dash} />
            ))}
          </View>
          <View style={[styles.notch, styles.notchRight, notch]} />
        </View>

        <View style={styles.foot}>
          <View style={styles.flex}>
            <Text maxFontSizeMultiplier={FONT_CAP} style={styles.label}>
              Your code
            </Text>
            <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} adjustsFontSizeToFit style={styles.code}>
              {offer.code}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.button}
            onPress={onCopy}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={copied ? `Code ${offer.code} copied` : `Copy code ${offer.code}`}
            accessibilityLiveRegion="polite"
          >
            <MaterialCommunityIcons name={copied ? 'check-bold' : 'content-copy'} size={mS(17)} color={copied ? '#047857' : '#6D28D9'} />
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.buttonText, copied && styles.copied]}>
              {copied ? 'Copied' : 'Copy'}
            </Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  // Sits over the foot of the scene.
  shadow: {
    marginTop: -44,
    borderRadius: 24,
    elevation: 6,
    backgroundColor: '#8B24C8',
    shadowColor: '#4C1D95',
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  ticket: { borderRadius: 24, overflow: 'hidden' },
  glow: { position: 'absolute', top: -50, right: -50, width: 210, height: 210, borderRadius: 105, backgroundColor: 'rgba(255,255,255,0.09)' },
  top: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 16, paddingTop: 16, paddingBottom: 6 },
  when: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 13,
    backgroundColor: '#FFC93C',
  },
  whenText: { color: '#4A2F00', fontSize: mS(13), lineHeight: mS(18), fontWeight: '700' },
  value: { marginTop: 6, color: '#FFFFFF', fontSize: mS(38), lineHeight: mS(46), fontWeight: '800', letterSpacing: -1.2 },
  saving: { color: '#FFFFFF', fontSize: mS(15), lineHeight: mS(21), fontWeight: '700' },
  minimum: { color: '#F6E9FF', fontSize: mS(13), lineHeight: mS(19) },
  seal: { transform: [{ rotate: '10deg' }] },
  seam: { height: NOTCH, flexDirection: 'row', alignItems: 'center' },
  notch: { width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2 },
  notchLeft: { marginLeft: -NOTCH / 2 },
  notchRight: { marginRight: -NOTCH / 2 },
  dashes: { flex: 1, height: 2, flexDirection: 'row', gap: 6, marginHorizontal: 8, overflow: 'hidden' },
  dash: { width: 7, height: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.55)' },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 20, paddingRight: 16, paddingTop: 4, paddingBottom: 16 },
  label: { color: '#F6E9FF', fontSize: mS(13), lineHeight: mS(18) },
  code: { color: '#FFFFFF', fontSize: mS(19), lineHeight: mS(25), fontWeight: '800', letterSpacing: 1.2 },
  button: {
    minWidth: 116,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 16,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
  },
  buttonText: { color: '#6D28D9', fontSize: mS(15), fontWeight: '800' },
  copied: { color: '#047857' },
});
