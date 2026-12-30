import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FONT_CAP, useAuthPalette } from '../../Auth/AuthUI';
import { mS } from '../../../lib/responsive';

export const GUTTER = 20;

const LIGHT = { surface: '#FFFFFF', line: '#E2E8F0', tint: '#E8F0FF', warning: '#B45309' };
const DARK: typeof LIGHT = { surface: '#0A1931', line: '#1B3157', tint: '#10284F', warning: '#FBBF24' };

/** The log in / sign up palette plus the surfaces Home needs. */
export const useHomePalette = () => {
  const { isDark, palette } = useAuthPalette();
  return { isDark, palette: { ...palette, ...(isDark ? DARK : LIGHT) } };
};

export type TripMode = 'OneWay' | 'RoundedTrip' | 'Outstation' | 'Schedule';

/** Name, icon and colour of each kind of trip, wherever it is shown. */
export const TRIP_LOOK: Record<TripMode, { title: string; icon: string; color: string; darkColor: string }> = {
  OneWay: { title: 'One way', icon: 'arrow-right', color: '#2563EB', darkColor: '#60A5FA' },
  RoundedTrip: { title: 'Round trip', icon: 'swap-horizontal', color: '#059669', darkColor: '#34D399' },
  Outstation: { title: 'Outstation', icon: 'highway', color: '#C2570C', darkColor: '#FB923C' },
  Schedule: { title: 'Schedule', icon: 'calendar-month-outline', color: '#7C3AED', darkColor: '#A78BFA' },
};

export const formatRupees = (amount: unknown) => {
  const value = Number(amount) || 0;
  const digits = Number.isInteger(value) ? 0 : 2;
  return `₹${value.toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
};

interface SectionProps {
  title: string;
  action?: string;
  onAction?: () => void;
  children: React.ReactNode;
}

export const Section: React.FC<SectionProps> = ({ title, action, onAction, children }) => {
  const { palette } = useHomePalette();
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={FONT_CAP}
          style={[styles.title, { color: palette.heading }]}
        >
          {title}
        </Text>
        {action && (
          <TouchableOpacity style={styles.action} onPress={onAction} accessibilityRole="button">
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.actionText, { color: palette.link }]}>
              {action}
            </Text>
          </TouchableOpacity>
        )}
      </View>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  section: { marginTop: 24 },
  header: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: GUTTER,
  },
  title: { flexShrink: 1, fontSize: mS(18), fontWeight: '700', letterSpacing: -0.2 },
  action: { minHeight: 48, justifyContent: 'center', paddingLeft: 16 },
  actionText: { fontSize: mS(14), fontWeight: '600' },
});
