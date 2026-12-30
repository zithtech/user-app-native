import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoute } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { ResponsiveContainer } from '../../Components/ResponsiveContainer';
import { hS, mS, vS } from '../../lib/responsive';
import { useVerifyOtp } from '../../service/auth/useVerifyOtp';
import { useRequestOtpMutation } from '../../service/authApi';
import { showConfirmDialog } from '../../service/utils/showConfirmDialog';
import { AuthHeader, FONT_CAP, FieldMessage, PrimaryButton, authStyles, useAuthPalette } from './AuthUI';
import WelcomeMap, { MAP_POSITION } from './WelcomeMap';

const HEADER_HEIGHT = 48;
const CODE_LENGTH = 4;
const RESEND_SECONDS = 59;
const LOCKOUT_SECONDS = 300;

const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

const OTPScreen: React.FC<any> = ({ navigation }) => {
  const { isDark, palette } = useAuthPalette();
  const insets = useSafeAreaInsets();
  const { OTPdata, userData, device_id } = useRoute<any>().params;
  const phone: string = userData.phone_number;

  const { handleVerifyOtp, loading, error } = useVerifyOtp(navigation);
  const [requestOtp, { isLoading: sending }] = useRequestOtpMutation();

  const inputRef = useRef<TextInput>(null);
  const [otp, setOtp] = useState('');
  const [focused, setFocused] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(OTPdata ? RESEND_SECONDS : 0);
  const [lockoutTime, setLockoutTime] = useState(0);
  const [devOtp, setDevOtp] = useState<string | undefined>(OTPdata?.otp);

  const isLocked = lockoutTime > 0;

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = setTimeout(() => setResendTimer(t => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendTimer]);

  useEffect(() => {
    if (error?.includes('locked for 5 minutes')) setLockoutTime(LOCKOUT_SECONDS);
  }, [error]);

  useEffect(() => {
    if (lockoutTime <= 0) return;
    const timer = setTimeout(() => setLockoutTime(t => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [lockoutTime]);

  const sendCode = useCallback(
    async (allow_new_device = false): Promise<void> => {
      setSendError(null);
      try {
        const response: any = await requestOtp({
          phone_number: phone,
          role: 'customer',
          device_id,
          allow_new_device,
        }).unwrap();
        setOtp('');
        setResendTimer(RESEND_SECONDS);
        setDevOtp(response?.data?.otp);
      } catch (sendFailure: any) {
        const details = sendFailure?.data?.data || sendFailure?.data?.error;
        if (details?.code === 'DEVICE_CONFLICT' && !allow_new_device) {
          const confirmed = await showConfirmDialog(
            'Account is active on another device. Log out from that device?',
          );
          if (confirmed) return sendCode(true);
          return;
        }
        setSendError(
          sendFailure?.status === 'FETCH_ERROR'
            ? 'No connection. Check your internet and try again.'
            : details?.message || sendFailure?.data?.message || 'Could not send the OTP. Try again.',
        );
      }
    },
    [device_id, phone, requestOtp],
  );

  // Sign Up opens this page without a code when its own request failed.
  const needsFirstCode = useRef(!OTPdata);
  useEffect(() => {
    if (!needsFirstCode.current) return;
    needsFirstCode.current = false;
    sendCode();
  }, [sendCode]);

  const verify = async (code: string) => {
    setSendError(null);
    const outcome = await handleVerifyOtp({
      phone_number: phone,
      otp: code,
      device_id,
      role: 'customer',
      allow_new_device: false,
    });
    if (outcome === 'rejected') {
      setOtp('');
      inputRef.current?.focus();
    }
  };

  const handleChange = (text: string) => {
    if (loading) return;
    const code = text.replace(/[^0-9]/g, '').slice(0, CODE_LENGTH);
    setOtp(code);
    if (code.length === CODE_LENGTH && code !== otp) verify(code);
  };

  const canResend = resendTimer <= 0 && !sending && !isLocked;
  // Hide the last error once a new code is being typed. After a connection problem the
  // full code stays in place, so its message stays too.
  const isTyping = otp.length > 0 && otp.length < CODE_LENGTH;
  const isLockoutError = !!error?.includes('locked for 5 minutes');
  let visibleError: string | null = null;
  if (isLocked) {
    visibleError = `Too many attempts. Try again in ${formatTime(lockoutTime)}.`;
  } else if (!loading && !isTyping) {
    visibleError = sendError || (isLockoutError ? null : error);
  }

  const headerTop = insets.top + vS(8);
  // Each digit brings the car closer to the pin; a rejected code sends it back.
  const mapPosition =
    MAP_POSITION.midway +
    ((MAP_POSITION.almostThere - MAP_POSITION.midway) * otp.length) / CODE_LENGTH;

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
            position={mapPosition}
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
            style={[authStyles.title, styles.center, { color: palette.heading }]}
          >
            Almost there
          </Text>
          <Text
            maxFontSizeMultiplier={FONT_CAP}
            style={[authStyles.body, styles.center, styles.intro, { color: palette.body }]}
          >
            Enter the 4-digit OTP sent to
          </Text>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.phoneTouch}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`Change number, +91 ${phone}`}
          >
            <View style={[styles.phoneChip, { backgroundColor: palette.field, borderColor: palette.fieldBorder }]}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.phone, { color: palette.heading }]}>
                +91 {phone.slice(0, 5)} {phone.slice(5)}
              </Text>
              <MaterialCommunityIcons name="pencil-outline" size={18} color={palette.link} />
            </View>
          </TouchableOpacity>

          {/* One real input over four boxes, so paste and SMS autofill work. */}
          <View style={styles.codeRow}>
            {Array.from({ length: CODE_LENGTH }, (_, index) => {
              const isCurrent = focused && !isLocked && index === otp.length;
              const isFilled = index < otp.length;
              const borderColor = visibleError
                ? palette.error
                : isCurrent || isFilled
                  ? palette.link
                  : palette.fieldBorder;
              return (
                <View
                  key={index}
                  style={[
                    styles.box,
                    { backgroundColor: palette.field, borderColor },
                    isLocked && styles.boxLocked,
                  ]}
                >
                  {isCurrent ? (
                    <View style={[styles.caret, { backgroundColor: palette.link }]} />
                  ) : (
                    <Text allowFontScaling={false} style={[styles.digit, { color: palette.heading }]}>
                      {otp[index] || ''}
                    </Text>
                  )}
                </View>
              );
            })}
            <TextInput
              ref={inputRef}
              value={otp}
              onChangeText={handleChange}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              editable={!isLocked}
              autoFocus
              caretHidden
              keyboardType="number-pad"
              autoComplete="sms-otp"
              textContentType="oneTimeCode"
              accessibilityLabel="4-digit OTP"
              style={styles.hiddenInput}
            />
          </View>

          <View style={styles.status}>
            <FieldMessage text={visibleError} />
            {/* Debug builds only: never show a login code to real users. */}
            {__DEV__ && devOtp && !visibleError ? (
              <Text style={[styles.dev, { color: palette.body }]}>Dev build OTP: {devOtp}</Text>
            ) : null}
          </View>

          <PrimaryButton
            title="Verify"
            onPress={() => verify(otp)}
            loading={loading}
            disabled={otp.length < CODE_LENGTH || isLocked}
          />
          <TouchableOpacity
            onPress={() => sendCode()}
            disabled={!canResend}
            style={styles.resend}
            accessibilityRole="button"
          >
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.resendText, { color: palette.body }]}>
              Didn’t get it?{' '}
              <Text style={[styles.resendAction, { color: canResend ? palette.link : palette.body }]}>
                {sending ? 'Sending…' : resendTimer > 0 ? `Resend in ${formatTime(resendTimer)}` : 'Resend OTP'}
              </Text>
            </Text>
          </TouchableOpacity>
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
  center: { textAlign: 'center' },
  intro: { marginTop: vS(4) },
  phoneTouch: { minHeight: 48, alignSelf: 'center', justifyContent: 'center' },
  phoneChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  phone: { fontSize: mS(16), fontWeight: '700' },
  codeRow: { flexDirection: 'row', gap: 12, marginTop: vS(12), width: '100%', maxWidth: 360, alignSelf: 'center' },
  box: {
    flex: 1,
    height: 70,
    borderWidth: 1.5,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxLocked: { opacity: 0.5 },
  digit: { fontSize: 30, fontWeight: '700' },
  caret: { width: 2, height: 28, borderRadius: 1 },
  hiddenInput: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.02, color: 'transparent' },
  status: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  dev: { fontSize: mS(13) },
  resend: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: vS(8) },
  resendText: { fontSize: mS(15) },
  resendAction: { fontWeight: '700' },
});

export default OTPScreen;
