import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { ResponsiveContainer } from '../../Components/ResponsiveContainer';
import { OnboardingStatus } from '../../enums/user.enum';
import { hS, vS } from '../../lib/responsive';
import { LoginScreen_Nav, SignUpScreen_Nav, TabNavigation_Nav } from '../../Navigations/navigations';
import { RootState } from '../../redux/store';
import {
  AuthLink,
  AuthLogo,
  FONT_CAP,
  LOGO_HEIGHT,
  PrimaryButton,
  authStyles,
  useAuthPalette,
} from './AuthUI';
import WelcomeMap from './WelcomeMap';

// App.tsx handles all session validation, so this screen makes no requests.
const WelcomeScreen: React.FC<any> = ({ navigation }) => {
  const { isDark, palette } = useAuthPalette();
  const user = useSelector((state: RootState) => state.userSlice.user);
  const insets = useSafeAreaInsets();

  const logoTop = insets.top + vS(12);

  const handleGetStarted = () => {
    if (!user) {
      navigation.navigate(SignUpScreen_Nav);
      return;
    }

    const onboarding_status = user?.onboarding_status?.toLowerCase();
    const status = user?.status?.toLowerCase();

    if (
      onboarding_status === OnboardingStatus.PROFILE_COMPLETED &&
      status === 'active'
    ) {
      navigation.replace(TabNavigation_Nav);
      return;
    }

    if (onboarding_status === OnboardingStatus.PHONE_VERIFIED) {
      navigation.replace(SignUpScreen_Nav);
      return;
    }

    navigation.navigate(SignUpScreen_Nav);
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={styles.hero}>
        <WelcomeMap
          isDark={isDark}
          backgroundColor={palette.background}
          topInset={logoTop + LOGO_HEIGHT}
        />
        <View style={[styles.logo, { top: logoTop }]}>
          <AuthLogo />
        </View>
      </View>

      <ResponsiveContainer
        maxWidth={560}
        style={styles.contentOuter}
        contentContainerStyle={{ ...styles.content, paddingBottom: Math.max(insets.bottom, 12) + vS(8) }}
      >
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={FONT_CAP}
          style={[authStyles.title, { color: palette.heading }]}
        >
          Sit back.{'\n'}
          <Text style={{ color: palette.link }}>We’ll drive your car.</Text>
        </Text>
        <Text maxFontSizeMultiplier={FONT_CAP} style={[authStyles.body, styles.intro, { color: palette.body }]}>
          Hire a verified driver for city rides, round trips and outstation journeys.
        </Text>

        <PrimaryButton title="Get started" onPress={handleGetStarted} />
        <AuthLink
          prompt="Already have an account?"
          action="Log in"
          onPress={() => navigation.navigate(LoginScreen_Nav)}
        />
      </ResponsiveContainer>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: { flex: 1 },
  logo: { position: 'absolute', left: hS(24) },
  contentOuter: { flex: 0 },
  content: { flex: 0, paddingHorizontal: hS(24), paddingTop: vS(8) },
  intro: { marginTop: vS(12), marginBottom: vS(28) },
});

export default WelcomeScreen;
