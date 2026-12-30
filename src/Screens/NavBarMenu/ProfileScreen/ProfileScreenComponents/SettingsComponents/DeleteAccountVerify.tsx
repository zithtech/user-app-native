import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';
import { mS } from '../../../../../lib/responsive';
import { DeleteAccountSuccessScreen_Nav } from '../../../../../Navigations/navigations';
import { RootState } from '../../../../../redux/store';
import { useRequestOtpMutation } from '../../../../../service/authApi';
import { useVerifyOTPForDeleteMutation } from '../../../../../service/userApi';
import { getDeviceId } from '../../../../../service/utils/device';
import { FONT_CAP } from '../../../../Auth/AuthUI';
import { useHomePalette } from '../../../../HomeScreen/HomeScreenComponents/HomeUI';
import { DeleteStep, problemWith, StepButton } from './DeleteAccountUI';

const CODE_LENGTH = 4;
const RESEND_SECONDS = 59;

const DeleteAccountVerify = ({ route, navigation }: any) => {
  const { palette } = useHomePalette();
  const user = useSelector((state: RootState) => state.userSlice.user);
  const phone = user?.phone_number || '';
  const role = user?.role || 'customer';
  const reason: string | undefined = route.params?.reason;

  const [requestOtp, { isLoading: sending }] = useRequestOtpMutation();
  const [deleteAccount, { isLoading: deleting }] = useVerifyOTPForDeleteMutation();
  const [otp, setOtp] = useState('');
  const [focused, setFocused] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [wait, setWait] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);

  const send = useCallback(async () => {
    if (!phone) return;
    setProblem(null);
    try {
      await requestOtp({ phone_number: phone, role, device_id: await getDeviceId() }).unwrap();
      setOtp('');
      setWait(RESEND_SECONDS);
    } catch (error) {
      setProblem(problemWith(error, 'We couldn’t send the OTP. Please try again.'));
    }
  }, [phone, requestOtp, role]);

  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    send();
  }, [send]);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(seconds => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const finish = async () => {
    setProblem(null);
    try {
      const response = await deleteAccount({
        id: user?.id,
        otp,
        // The server turns down an empty reason, so leave it out.
        ...(reason ? { reason } : {}),
        phone_number: phone,
        role,
        device_id: await getDeviceId(),
      }).unwrap();
      navigation.replace(DeleteAccountSuccessScreen_Nav, { date: response?.data?.scheduled_date });
    } catch (error) {
      setOtp('');
      setProblem(problemWith(error, 'Your account wasn’t deleted. Please try again.'));
    }
  };

  const canResend = wait <= 0 && !sending;
  return (
    <DeleteStep
      step={3}
      title="Confirm it’s you"
      detail={`Enter the 4-digit OTP sent to +91 ${phone}.`}
      footer={
        <StepButton title="Delete my account" onPress={finish} disabled={otp.length < CODE_LENGTH || !agreed} loading={deleting} />
      }
    >
      {/* One real input over four boxes, so paste and SMS autofill work. */}
      <View style={styles.code}>
        {Array.from({ length: CODE_LENGTH }, (_, index) => {
          const active = index < otp.length || (focused && index === otp.length);
          return (
            <View
              key={index}
              style={[styles.box, { backgroundColor: palette.surface, borderColor: problem ? palette.error : active ? palette.link : palette.fieldBorder }]}
            >
              <Text allowFontScaling={false} style={[styles.digit, { color: palette.heading }]}>
                {otp[index] || ''}
              </Text>
            </View>
          );
        })}
        <TextInput
          value={otp}
          onChangeText={text => {
            setOtp(text.replace(/[^0-9]/g, '').slice(0, CODE_LENGTH));
            if (text) setProblem(null);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          caretHidden
          keyboardType="number-pad"
          autoComplete="sms-otp"
          textContentType="oneTimeCode"
          accessibilityLabel="4-digit OTP"
          style={styles.input}
        />
      </View>
      {problem && (
        <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={FONT_CAP} style={[styles.problem, { color: palette.error }]}>
          {problem}
        </Text>
      )}
      <TouchableOpacity style={styles.resend} onPress={send} disabled={!canResend} accessibilityRole="button">
        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.resendText, { color: canResend ? palette.link : palette.body }]}>
          {sending ? 'Sending…' : wait > 0 ? `Resend in 0:${String(wait).padStart(2, '0')}` : 'Resend OTP'}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.agree, { backgroundColor: palette.surface, borderColor: agreed ? palette.link : palette.line }]}
        onPress={() => setAgreed(!agreed)}
        activeOpacity={0.7}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: agreed }}
      >
        <MaterialCommunityIcons
          name={agreed ? 'checkbox-marked' : 'checkbox-blank-outline'}
          size={mS(24)}
          color={agreed ? palette.link : palette.body}
        />
        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.agreeText, { color: palette.heading }]}>
          I understand that after 30 days I can’t get my account back.
        </Text>
      </TouchableOpacity>
    </DeleteStep>
  );
};

const styles = StyleSheet.create({
  code: { width: '100%', maxWidth: 360, alignSelf: 'center', flexDirection: 'row', gap: 12 },
  box: { flex: 1, height: 66, borderWidth: 1.5, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 28, fontWeight: '700' },
  input: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.02, color: 'transparent' },
  problem: { marginTop: 10, textAlign: 'center', fontSize: mS(14), lineHeight: mS(20), fontWeight: '600' },
  resend: { minHeight: 48, alignSelf: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  resendText: { fontSize: mS(15), fontWeight: '700' },
  agree: { minHeight: 56, marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1.5, borderRadius: 18 },
  agreeText: { flex: 1, fontSize: mS(15), lineHeight: mS(21) },
});

export default DeleteAccountVerify;
