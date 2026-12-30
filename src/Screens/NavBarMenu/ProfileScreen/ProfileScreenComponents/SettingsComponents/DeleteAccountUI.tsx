import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { mS } from '../../../../../lib/responsive';
import { FONT_CAP } from '../../../../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../../../../HomeScreen/HomeScreenComponents/HomeUI';
import { Page, shared } from './SettingsUI';

const STEPS = 3;

/** One step of deleting an account: a progress bar, a heading and its buttons. */
export const DeleteStep: React.FC<{ step: number; title: string; detail: string; footer: React.ReactNode; children: React.ReactNode }> = ({
  step,
  title,
  detail,
  footer,
  children,
}) => {
  const { palette } = useHomePalette();
  const progress = (
    <View style={styles.progress} accessible accessibilityLabel={`Step ${step} of ${STEPS}`}>
      {Array.from({ length: STEPS }, (_, index) => (
        <View key={index} style={[styles.bar, index < step && styles.barDone]} />
      ))}
    </View>
  );
  return (
    <Page title="Delete account" under={progress} footer={footer}>
      <View style={[shared.content, styles.body]}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: palette.heading }]}>
          {title}
        </Text>
        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
          {detail}
        </Text>
        {children}
      </View>
    </Page>
  );
};

export const StepButton: React.FC<{ title: string; onPress: () => void; kind?: 'danger' | 'outline'; disabled?: boolean; loading?: boolean }> = ({
  title,
  onPress,
  kind = 'danger',
  disabled,
  loading,
}) => {
  const { palette } = useHomePalette();
  const danger = kind === 'danger';
  return (
    <TouchableOpacity
      style={[styles.button, danger ? styles.danger : [styles.outline, { borderColor: palette.fieldBorder }], disabled && !loading && styles.disabled]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.buttonText, danger ? styles.white : { color: palette.heading }]}>
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
};

/** What the server said, or that it couldn't be reached. */
export const problemWith = (error: any, fallback: string): string => {
  if (error?.status === 'FETCH_ERROR' || error?.status === 'TIMEOUT_ERROR') return 'No connection. Check your internet and try again.';
  const details = error?.data?.data || error?.data?.error;
  return details?.message || error?.data?.message || fallback;
};

const styles = StyleSheet.create({
  white: { color: '#FFFFFF' },
  progress: { width: '100%', maxWidth: 720, alignSelf: 'center', flexDirection: 'row', gap: 6, paddingHorizontal: GUTTER, paddingBottom: 14 },
  bar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.28)' },
  barDone: { backgroundColor: '#FFC93C' },
  body: { paddingTop: 20 },
  title: { fontSize: mS(24), lineHeight: mS(31), fontWeight: '800', letterSpacing: -0.6 },
  detail: { marginTop: 4, marginBottom: 16, fontSize: mS(15), lineHeight: mS(22) },
  button: { minHeight: 54, marginBottom: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 27 },
  danger: { backgroundColor: '#DC2626' },
  outline: { borderWidth: 1.5 },
  disabled: { opacity: 0.45 },
  buttonText: { fontSize: mS(16), fontWeight: '700' },
});
