import React, { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ResponsiveContainer } from '../../Components/ResponsiveContainer';
import { useHaptic } from '../../hooks/useHaptic';
import { hS, vS } from '../../lib/responsive';
import { SignUpScreen_Nav } from '../../Navigations/navigations';
import { AuthHeader, FONT_CAP, PrimaryButton, authStyles, useAuthPalette } from './AuthUI';
import VerifiedAnimation from './VerifiedAnimation';

// Leaves over a second to see the finished tick.
const AUTO_CONTINUE_MS = 2800;

const OTPSuccessScreen: React.FC = () => {
  const { palette } = useAuthPalette();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { targetScreen } = useRoute<any>().params || {};
  const { trigger } = useHaptic('notificationSuccess');

  const needsProfile = targetScreen === SignUpScreen_Nav;

  // The button and the timer can both fire; only the first one counts.
  const hasContinued = useRef(false);
  const handleContinue = useCallback(() => {
    if (hasContinued.current) return;
    hasContinued.current = true;
    if (targetScreen) {
      navigation.replace(targetScreen);
    } else {
      navigation.goBack();
    }
  }, [navigation, targetScreen]);

  useEffect(() => {
    const timer = setTimeout(handleContinue, AUTO_CONTINUE_MS);
    return () => clearTimeout(timer);
  }, [handleContinue]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + vS(8), backgroundColor: palette.background }]}>
      <AuthHeader />
      <View style={styles.hero}>
        <VerifiedAnimation onVerified={() => trigger()} />
      </View>

      <ResponsiveContainer
        maxWidth={560}
        style={styles.contentOuter}
        contentContainerStyle={{ ...styles.content, paddingBottom: Math.max(insets.bottom, 12) + vS(20) }}
      >
        <View accessibilityLiveRegion="polite">
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={FONT_CAP}
            style={[authStyles.title, styles.center, { color: palette.heading }]}
          >
            {needsProfile ? 'Number verified' : 'You’re in!'}
          </Text>
          <Text
            maxFontSizeMultiplier={FONT_CAP}
            style={[authStyles.body, styles.center, styles.intro, { color: palette.body }]}
          >
            {needsProfile
              ? 'Next, add a few details to finish your account.'
              : 'Your number is verified. Let’s find you a driver.'}
          </Text>
        </View>
        <PrimaryButton title="Continue" onPress={handleContinue} />
      </ResponsiveContainer>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  contentOuter: { flex: 0 },
  content: { flex: 0, paddingHorizontal: hS(24), paddingTop: vS(8) },
  center: { textAlign: 'center' },
  intro: { marginTop: vS(8), marginBottom: vS(28) },
});

export default OTPSuccessScreen;
