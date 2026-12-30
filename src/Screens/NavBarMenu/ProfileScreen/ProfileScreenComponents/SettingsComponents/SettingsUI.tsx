import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS } from '../../../../../lib/responsive';
import { FONT_CAP } from '../../../../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../../../../HomeScreen/HomeScreenComponents/HomeUI';

const SCENE = 146;

interface PageProps {
  title: string;
  onBack?: () => void;
  /** Sits at the right of the header. */
  action?: React.ReactNode;
  /** Sits under the title, on the same blue. */
  under?: React.ReactNode;
  /** Stays at the bottom of the screen. */
  footer?: React.ReactNode;
  /** For a page that brings its own list. */
  fixed?: boolean;
  children: React.ReactNode;
}

/** The blue header and scrolling body shared by the pages behind Settings. */
export const Page: React.FC<PageProps> = ({ title, onBack, action, under, footer, fixed, children }) => {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const navigation = useNavigation<any>();
  const { isDark, palette } = useHomePalette();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.flex, { backgroundColor: palette.background }]}>
      {focused && <StatusBar barStyle="light-content" />}
      <View style={[isDark ? styles.topDark : styles.topLight, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.back} onPress={onBack || navigation.goBack} accessibilityRole="button" accessibilityLabel="Go back">
            <MaterialCommunityIcons name="arrow-left" size={mS(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.headerTitle}>
            {title}
          </Text>
          {action}
        </View>
        {under}
      </View>
      {fixed ? (
        children
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: footer ? 20 : insets.bottom + 28 }}
        >
          {children}
        </ScrollView>
      )}
      {footer && (
        <View style={[styles.footer, { backgroundColor: palette.surface, borderColor: palette.line, paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={styles.fit}>{footer}</View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
};

/** The banner under the header. `children` is art drawn on a 400 by 146 canvas, on its right. */
export const Scene: React.FC<{ title: string; detail: string; children: React.ReactNode }> = ({ title, detail, children }) => {
  const { isDark } = useHomePalette();
  return (
    <LinearGradient colors={isDark ? ['#071C48', '#0B3180'] : ['#0050D0', '#1F78FF']} style={styles.scene}>
      <Svg width="100%" height={SCENE} viewBox={`0 0 400 ${SCENE}`} preserveAspectRatio="xMaxYMid slice" style={StyleSheet.absoluteFill}>
        {children}
      </Svg>
      <View style={styles.sceneText}>
        <Text maxFontSizeMultiplier={FONT_CAP} style={styles.sceneTitle}>
          {title}
        </Text>
        <Text maxFontSizeMultiplier={FONT_CAP} style={styles.sceneDetail}>
          {detail}
        </Text>
      </View>
    </LinearGradient>
  );
};

export const Section: React.FC<{ children: string }> = ({ children }) => {
  const { palette } = useHomePalette();
  return (
    <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.section, { color: palette.heading }]}>
      {children}
    </Text>
  );
};

export const Icon: React.FC<{ name: string; color: string; darkColor: string }> = ({ name, color, darkColor }) => {
  const { isDark } = useHomePalette();
  const tone = isDark ? darkColor : color;
  return (
    <View style={[styles.icon, { backgroundColor: tone + (isDark ? '33' : '1F') }]}>
      <MaterialCommunityIcons name={name} size={mS(22)} color={tone} />
    </View>
  );
};

/** A title and a line of detail, beside an icon. */
export const Words: React.FC<{ title: string; detail: string }> = ({ title, detail }) => {
  const { palette } = useHomePalette();
  return (
    <View style={styles.flex}>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: palette.heading }]}>
        {title}
      </Text>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
        {detail}
      </Text>
    </View>
  );
};

/** A tinted line of advice, which can lead somewhere. */
export const Note: React.FC<{ icon: string; text: string; tone?: 'info' | 'warning'; onPress?: () => void }> = ({
  icon,
  text,
  tone = 'info',
  onPress,
}) => {
  const { isDark, palette } = useHomePalette();
  const amber = isDark ? '#FBBF24' : '#92400E';
  const color = tone === 'warning' ? amber : palette.link;
  return (
    <TouchableOpacity
      style={[styles.note, { backgroundColor: tone === 'warning' ? amber + (isDark ? '26' : '17') : palette.tint }]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.7}
      accessibilityRole={onPress ? 'button' : 'text'}
    >
      <MaterialCommunityIcons name={icon} size={mS(22)} color={color} />
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.noteText, { color: palette.heading }]}>
        {text}
      </Text>
      {onPress && <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={color} />}
    </TouchableOpacity>
  );
};

/** Shared by the pages built from these parts. */
export const shared = StyleSheet.create({
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: GUTTER },
  // Sits over the foot of the scene.
  overlap: { marginTop: -30 },
  card: { borderWidth: 1, borderRadius: 20 },
  row: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  divided: { borderTopWidth: 1 },
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  fit: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  topLight: { backgroundColor: '#0050D0' },
  topDark: { backgroundColor: '#071C48' },
  header: { width: '100%', maxWidth: 720, alignSelf: 'center', minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: GUTTER },
  back: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, color: '#FFFFFF', fontSize: mS(22), lineHeight: mS(29), fontWeight: '800', letterSpacing: -0.5 },
  footer: { paddingHorizontal: GUTTER, paddingTop: 12, borderTopWidth: 1 },
  scene: { height: SCENE, overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  sceneText: { width: '60%', height: SCENE - 34, justifyContent: 'center', paddingLeft: GUTTER },
  sceneTitle: { color: '#FFFFFF', fontSize: mS(23), lineHeight: mS(29), fontWeight: '800', letterSpacing: -0.5 },
  sceneDetail: { marginTop: 4, color: '#DCE9FF', fontSize: mS(14), lineHeight: mS(20) },
  section: { marginTop: 22, marginBottom: 10, fontSize: mS(17), lineHeight: mS(23), fontWeight: '700', letterSpacing: -0.2 },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  detail: { fontSize: mS(13), lineHeight: mS(18) },
  note: { minHeight: 52, marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 18 },
  noteText: { flex: 1, fontSize: mS(14), lineHeight: mS(20) },
});
