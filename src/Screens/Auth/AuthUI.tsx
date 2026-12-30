import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import { useAppTheme } from '../../hooks/useAppTheme';
import { mS, vS } from '../../lib/responsive';

export const BRAND = '#0066FF';
export const LOGO_HEIGHT = vS(40);
export const FONT_CAP = 1.2;

const LIGHT = {
  background: '#F4F7FB',
  heading: '#0F172A',
  body: '#475569',
  link: '#0066FF',
  field: '#FFFFFF',
  fieldBorder: '#CBD5E1',
  placeholder: '#64748B',
  error: '#DC2626',
  success: '#15803D',
  disabled: '#CBD8EA',
  disabledText: '#52627A',
};

const DARK: typeof LIGHT = {
  background: '#020813',
  heading: '#FFFFFF',
  body: '#CBD5E1',
  link: '#60A5FA',
  field: '#0A1931',
  fieldBorder: '#25406B',
  placeholder: '#94A3B8',
  error: '#F87171',
  success: '#34D399',
  disabled: '#12233F',
  disabledText: '#8FA3C0',
};

export const useAuthPalette = () => {
  const { isDark } = useAppTheme();
  return { isDark, palette: isDark ? DARK : LIGHT };
};

export const AuthLogo: React.FC = () => {
  const { isDark } = useAuthPalette();
  return (
    <Image
      source={
        isDark
          ? require('../../assets/png/T2DriveLogo.png')
          : require('../../assets/png/T2DriveDarkLogo.png')
      }
      style={styles.logo}
      accessibilityLabel="T2Drive"
    />
  );
};

/** Centred logo at the top of the log in and sign up screens. */
export const AuthHeader: React.FC = () => (
  <View style={styles.header}>
    <AuthLogo />
  </View>
);

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({ title, onPress, loading, disabled }) => {
  const { palette } = useAuthPalette();
  const dimmed = disabled && !loading;
  return (
    <TouchableOpacity
      style={[styles.button, dimmed && { backgroundColor: palette.disabled }]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text
          maxFontSizeMultiplier={FONT_CAP}
          style={[styles.buttonText, dimmed && { color: palette.disabledText }]}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
};

export const AuthLink: React.FC<{ prompt: string; action: string; onPress: () => void }> = ({
  prompt,
  action,
  onPress,
}) => {
  const { palette } = useAuthPalette();
  return (
    <TouchableOpacity
      style={styles.linkRow}
      onPress={onPress}
      activeOpacity={0.6}
      accessibilityRole="button"
    >
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.linkText, { color: palette.body }]}>
        {prompt} <Text style={[styles.linkAction, { color: palette.link }]}>{action}</Text>
      </Text>
    </TouchableOpacity>
  );
};

export const FieldLabel: React.FC<{ label: string; optional?: boolean }> = ({ label, optional }) => {
  const { palette } = useAuthPalette();
  return (
    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.label, { color: palette.heading }]}>
      {label}
      {optional && <Text style={[styles.optional, { color: palette.body }]}> (optional)</Text>}
    </Text>
  );
};

export const FieldMessage: React.FC<{ text?: string | null; tone?: 'error' | 'success' }> = ({
  text,
  tone = 'error',
}) => {
  const { palette } = useAuthPalette();
  if (!text) return null;
  return (
    <Text
      maxFontSizeMultiplier={FONT_CAP}
      accessibilityLiveRegion="polite"
      style={[styles.message, { color: palette[tone] }]}
    >
      {text}
    </Text>
  );
};

interface AuthFieldProps extends TextInputProps {
  label: string;
  optional?: boolean;
  error?: string | null;
  success?: string | null;
  left?: React.ReactNode;
  right?: React.ReactNode;
  inputRef?: React.Ref<TextInput>;
}

export const AuthField: React.FC<AuthFieldProps> = ({
  label,
  optional,
  error,
  success,
  left,
  right,
  inputRef,
  onFocus,
  onBlur,
  ...inputProps
}) => {
  const { isDark, palette } = useAuthPalette();
  const [focused, setFocused] = useState(false);
  const borderColor = error
    ? palette.error
    : success
      ? palette.success
      : focused
        ? palette.link
        : palette.fieldBorder;

  return (
    <View style={styles.fieldGroup}>
      <FieldLabel label={label} optional={optional} />
      <View style={[styles.field, { backgroundColor: palette.field, borderColor }]}>
        {left}
        <TextInput
          ref={inputRef}
          accessibilityLabel={label}
          maxFontSizeMultiplier={FONT_CAP}
          placeholderTextColor={palette.placeholder}
          selectionColor={palette.link}
          keyboardAppearance={isDark ? 'dark' : 'light'}
          {...inputProps}
          onFocus={event => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={event => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, { color: palette.heading }]}
        />
        {right}
      </View>
      <FieldMessage text={error} />
      {!error && <FieldMessage text={success} tone="success" />}
    </View>
  );
};

const IndiaCode: React.FC = () => {
  const { palette } = useAuthPalette();
  return (
    <View style={styles.code}>
      <Svg width={24} height={16} viewBox="0 0 24 16">
        <Rect width={24} height={16} fill="#FFFFFF" />
        <Rect width={24} height={5.33} fill="#FF9933" />
        <Rect y={10.67} width={24} height={5.33} fill="#138808" />
        <Circle cx={12} cy={8} r={2} fill="none" stroke="#000080" strokeWidth={0.7} />
      </Svg>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.codeText, { color: palette.heading }]}>
        +91
      </Text>
      <View style={[styles.codeDivider, { backgroundColor: palette.fieldBorder }]} />
    </View>
  );
};

interface PhoneFieldProps {
  value: string;
  onChangeText: (digits: string) => void;
  error?: string | null;
  /** Already verified by OTP, so it can't be edited here. */
  verified?: boolean;
}

/** T2Drive only operates in India, so the country code is fixed. */
export const PhoneField: React.FC<PhoneFieldProps> = ({ value, onChangeText, error, verified }) => (
  <AuthField
    label="Mobile number"
    left={<IndiaCode />}
    placeholder="10-digit number"
    keyboardType="phone-pad"
    autoComplete="tel-national"
    value={value}
    onChangeText={text => onChangeText(text.replace(/[^0-9]/g, ''))}
    maxLength={10}
    error={error}
    editable={!verified}
    success={verified ? 'Verified' : null}
  />
);

export const authStyles = StyleSheet.create({
  title: { fontSize: mS(35), lineHeight: mS(43), fontWeight: '800', letterSpacing: -0.8 },
  body: { fontSize: mS(16), lineHeight: mS(24) },
});

const styles = StyleSheet.create({
  logo: { width: LOGO_HEIGHT * 2.25, height: LOGO_HEIGHT, resizeMode: 'contain' },
  header: { height: 48, alignItems: 'center', justifyContent: 'center' },
  button: {
    minHeight: 56,
    borderRadius: 28,
    backgroundColor: BRAND,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: '#FFFFFF', fontSize: mS(17), fontWeight: '700' },
  linkRow: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: vS(8) },
  linkText: { fontSize: mS(15) },
  linkAction: { fontWeight: '700' },
  fieldGroup: { marginBottom: vS(18) },
  label: { fontSize: mS(14), lineHeight: mS(20), fontWeight: '600', marginBottom: 6 },
  optional: { fontWeight: '400' },
  field: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  input: { flex: 1, minHeight: 50, paddingVertical: 0, paddingHorizontal: 0, fontSize: mS(16) },
  message: { fontSize: mS(13), lineHeight: mS(18), marginTop: 5 },
  code: { flexDirection: 'row', alignItems: 'center' },
  codeText: { fontSize: mS(16), fontWeight: '600', marginLeft: 8 },
  codeDivider: { width: 1, height: 24, marginHorizontal: 12 },
});
