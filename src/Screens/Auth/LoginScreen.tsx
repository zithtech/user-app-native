import React, { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ResponsiveContainer } from '../../Components/ResponsiveContainer';
import { hS, vS } from '../../lib/responsive';
import { SignUpScreen_Nav } from '../../Navigations/navigations';
import { useLogin } from '../../service/auth/login';
import {
  AuthHeader,
  AuthLink,
  FONT_CAP,
  PhoneField,
  PrimaryButton,
  authStyles,
  useAuthPalette,
} from './AuthUI';
import WelcomeMap, { MAP_POSITION } from './WelcomeMap';

const HEADER_HEIGHT = 48;

const LoginScreen: React.FC<any> = ({ navigation }) => {
  const { isDark, palette } = useAuthPalette();
  const insets = useSafeAreaInsets();
  const [mobileNumber, setMobileNumber] = useState('');
  const { handleRequestOtp, loading } = useLogin(navigation);

  const headerTop = insets.top + vS(8);

  const handleSendOtp = useCallback(async () => {
    await handleRequestOtp(mobileNumber);
  }, [mobileNumber, handleRequestOtp]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.screen, { backgroundColor: palette.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        {/* Shrinks to just the header when the keyboard opens. */}
        <View style={[styles.hero, { minHeight: headerTop + HEADER_HEIGHT + vS(12) }]}>
          <WelcomeMap
            position={MAP_POSITION.midway}
            isDark={isDark}
            backgroundColor={palette.background}
            topInset={headerTop + HEADER_HEIGHT}
          />
          <View style={[styles.header, { top: headerTop }]}>
            <AuthHeader />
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
            Welcome back
          </Text>
          <Text
            maxFontSizeMultiplier={FONT_CAP}
            style={[authStyles.body, styles.intro, { color: palette.body }]}
          >
            Enter your mobile number and we’ll send you a 4-digit OTP.
          </Text>

          <PhoneField value={mobileNumber} onChangeText={setMobileNumber} />
          <PrimaryButton
            title="Send OTP"
            onPress={handleSendOtp}
            loading={loading}
            disabled={mobileNumber.length < 10}
          />
          <AuthLink
            prompt="New to T2Drive?"
            action="Create an account"
            onPress={() => navigation.navigate(SignUpScreen_Nav)}
          />
        </ResponsiveContainer>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1 },
  hero: { flex: 1 },
  header: { position: 'absolute', left: 0, right: 0 },
  contentOuter: { flex: 0 },
  content: { flex: 0, paddingHorizontal: hS(24), paddingTop: vS(8) },
  intro: { marginTop: vS(8), marginBottom: vS(20) },
});

export default LoginScreen;
