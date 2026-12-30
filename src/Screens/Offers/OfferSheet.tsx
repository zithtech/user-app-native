import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS, SCREEN_HEIGHT } from '../../lib/responsive';
import { Offer } from '../../utils/offers';
import { BRAND, FONT_CAP } from '../Auth/AuthUI';
import { useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';
import { Sheet } from '../NavBarMenu/ProfileScreen/ProfileSheets';
import { CopyCode } from './OfferTicket';

// The names here are the ones on the booking page.
const STEPS = [
  { icon: 'content-copy', title: 'Copy code', text: 'From any offer', color: '#2563EB', darkColor: '#60A5FA' },
  { icon: 'steering', title: 'Book a driver', text: 'Set your trip', color: '#C2570C', darkColor: '#FB923C' },
  { icon: 'brightness-percent', title: 'Tap Offers', text: 'Apply, then confirm', color: '#059669', darkColor: '#34D399' },
];

export const HowToUse: React.FC = () => {
  const { isDark, palette } = useHomePalette();
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
      {STEPS.map((step, index) => {
        const color = isDark ? step.darkColor : step.color;
        return (
          <View key={step.title} style={styles.step} accessible accessibilityLabel={`Step ${index + 1}. ${step.title}. ${step.text}`}>
            {index > 0 && (
              <View style={styles.path}>
                {[0, 1, 2, 3].map(dot => (
                  <View key={dot} style={[styles.pathDot, { backgroundColor: palette.fieldBorder }]} />
                ))}
              </View>
            )}
            <View style={[styles.icon, { backgroundColor: color + (isDark ? '33' : '1F') }]}>
              <MaterialCommunityIcons name={step.icon} size={mS(24)} color={color} />
            </View>
            <Text maxFontSizeMultiplier={1.1} style={[styles.stepTitle, { color: palette.heading }]}>
              {step.title}
            </Text>
            <Text maxFontSizeMultiplier={1.1} style={[styles.text, { color: palette.body }]}>
              {step.text}
            </Text>
          </View>
        );
      })}
    </View>
  );
};

interface Props {
  offer: Offer;
  copied: boolean;
  onCopy: () => void;
  onBook: () => void;
  onClose: () => void;
}

export const OfferSheet: React.FC<Props> = ({ offer, copied, onCopy, onBook, onClose }) => {
  const { palette } = useHomePalette();
  const ready = offer.state === 'ready';
  const uses = offer.usesLeft === 1 ? '1 use left' : `${offer.usesLeft} uses left`;
  const rules = [
    { icon: 'tag-outline', text: offer.saving },
    ...(offer.minimum ? [{ icon: 'currency-inr', text: offer.minimum }] : []),
    { icon: 'clock-outline', text: offer.state === 'used' ? 'You’ve already used this offer' : offer.when },
    ...(offer.usesLeft ? [{ icon: 'repeat', text: uses }] : []),
  ];

  return (
    <Sheet title={`${offer.value} off`} onClose={onClose}>
      <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
        {ready && <CopyCode code={offer.code} copied={copied} onPress={onCopy} />}
        <View style={styles.rules}>
          {rules.map(rule => (
            <View key={rule.icon} style={styles.rule}>
              <MaterialCommunityIcons name={rule.icon} size={mS(18)} color={palette.link} />
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.ruleText, { color: palette.heading }]}>
                {rule.text}
              </Text>
            </View>
          ))}
        </View>
        {offer.state !== 'used' && (
          <>
            <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.heading, { color: palette.heading }]}>
              How to use it
            </Text>
            <HowToUse />
          </>
        )}
      </ScrollView>
      {ready && (
        <TouchableOpacity style={styles.button} onPress={onBook} activeOpacity={0.85} accessibilityRole="button">
          <MaterialCommunityIcons name="steering" size={mS(20)} color="#FFFFFF" />
          <Text maxFontSizeMultiplier={FONT_CAP} style={styles.buttonText}>
            Book a driver
          </Text>
        </TouchableOpacity>
      )}
    </Sheet>
  );
};

const styles = StyleSheet.create({
  body: { flexGrow: 0, maxHeight: SCREEN_HEIGHT * 0.6 },
  rules: { gap: 10, marginTop: 16 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ruleText: { flex: 1, fontSize: mS(15), lineHeight: mS(21) },
  heading: { marginTop: 20, marginBottom: 10, fontSize: mS(16), lineHeight: mS(22), fontWeight: '700' },
  card: { flexDirection: 'row', paddingHorizontal: 8, paddingVertical: 16, borderWidth: 1, borderRadius: 20 },
  step: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  path: { position: 'absolute', top: 24, left: '-22%', width: '44%', flexDirection: 'row', justifyContent: 'space-evenly' },
  pathDot: { width: 4, height: 4, borderRadius: 2 },
  icon: { width: 52, height: 52, marginBottom: 8, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  stepTitle: { textAlign: 'center', fontSize: mS(14), lineHeight: mS(19), fontWeight: '700' },
  text: { marginTop: 1, textAlign: 'center', fontSize: mS(13), lineHeight: mS(17) },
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
});
