import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Platform, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import { check, checkNotifications, openSettings, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Rect } from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';
import { useAppTheme } from '../../../../hooks/useAppTheme';
import { mS } from '../../../../lib/responsive';
import {
  AboutVdriveScreen_Nav,
  NotificationScreen_Nav,
  PreferencesScreen_Nav,
} from '../../../../Navigations/navigations';
import { RootState } from '../../../../redux/store';
import { setThemeMode, ThemeMode } from '../../../../redux/themeSlice';
import { useSignOut } from '../../../../service/auth/signout';
import { BRAND, FONT_CAP } from '../../../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../../../HomeScreen/HomeScreenComponents/HomeUI';
import { Sheet } from '../ProfileSheets';

const SCENE = 156;

const THEMES: { mode: ThemeMode; label: string }[] = [
  { mode: 'light', label: 'Light' },
  { mode: 'dark', label: 'Dark' },
  { mode: 'system', label: 'Same as phone' },
];

const LOCATION = Platform.OS === 'ios' ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;

/** true or false once known, null when the phone won't say. */
const isAllowed = (status: string) => {
  if (status === RESULTS.GRANTED || status === RESULTS.LIMITED) return true;
  return status === RESULTS.UNAVAILABLE ? null : false;
};

/** What the phone lets the app do. Checked again whenever they come back from the phone's settings. */
const usePermissions = (focused: boolean) => {
  const [allowed, setAllowed] = useState<{ alerts: boolean | null; location: boolean | null }>({ alerts: null, location: null });
  useEffect(() => {
    if (!focused) return;
    let live = true;
    const read = async () => {
      const [alerts, location] = await Promise.all([
        checkNotifications().then(({ status }) => isAllowed(status)).catch(() => null),
        check(LOCATION).then(isAllowed).catch(() => null),
      ]);
      if (live) setAllowed({ alerts, location });
    };
    read();
    const listener = AppState.addEventListener('change', state => state === 'active' && read());
    return () => {
      live = false;
      listener.remove();
    };
  }, [focused]);
  return allowed;
};

/** Two gears and a switch. */
const Scene = () => {
  const { isDark } = useHomePalette();
  const gear = (x: number, y: number, size: number, color: string, hole: string) => (
    <G x={x} y={y} scale={size}>
      {[0, 45, 90, 135].map(angle => (
        <Rect key={angle} x={-8} y={-38} width={16} height={76} rx={5} fill={color} transform={`rotate(${angle})`} />
      ))}
      <Circle r={29} fill={color} />
      <Circle r={12} fill={hole} />
    </G>
  );
  return (
    <LinearGradient colors={isDark ? ['#071C48', '#0B3180'] : ['#0050D0', '#1F78FF']} style={styles.scene}>
      <Svg width="100%" height={SCENE} viewBox={`0 0 400 ${SCENE}`} preserveAspectRatio="xMaxYMid slice" style={StyleSheet.absoluteFill}>
        <Circle cx={318} cy={58} r={74} fill="#FFFFFF" opacity={isDark ? 0.05 : 0.09} />
        {gear(304, 54, 1, '#FFFFFF', isDark ? '#09276A' : '#0D61E4')}
        {gear(361, 88, 0.62, '#FFC93C', isDark ? '#09276A' : '#0D61E4')}
        <Circle cx={250} cy={24} r={5} fill="#FF8FB1" />
        <Circle cx={376} cy={22} r={6} fill="#5EEAD4" />
      </Svg>
      <View style={styles.sceneText}>
        <Text maxFontSizeMultiplier={FONT_CAP} style={styles.sceneTitle}>
          Make it yours
        </Text>
        <Text maxFontSizeMultiplier={FONT_CAP} style={styles.sceneDetail}>
          Choose your look and alerts
        </Text>
      </View>
    </LinearGradient>
  );
};

/** A tiny picture of the app in one theme, or half of each. */
const ThemeArt: React.FC<{ mode: ThemeMode }> = ({ mode }) => {
  const half = (dark: boolean) => (
    <>
      <Rect width={84} height={56} fill={dark ? '#0A1730' : '#EAF1FC'} />
      <Rect width={84} height={17} fill={dark ? '#0B3180' : BRAND} />
      <Rect x={9} y={12} width={66} height={16} rx={5} fill={dark ? '#1C2F55' : '#FFFFFF'} />
      <Rect x={9} y={33} width={30} height={16} rx={5} fill={dark ? '#1C2F55' : '#FFFFFF'} />
      <Rect x={45} y={33} width={30} height={16} rx={5} fill={dark ? '#1C2F55' : '#FFFFFF'} />
    </>
  );
  return (
    <View style={styles.themeArt}>
      <Svg width="100%" height="100%" viewBox="0 0 84 56" preserveAspectRatio="xMidYMid slice">
        {half(mode === 'dark')}
      </Svg>
      {mode === 'system' && (
        <View style={styles.themeHalf}>
          <Svg width="100%" height="100%" viewBox="42 0 42 56" preserveAspectRatio="xMidYMid slice">
            {half(true)}
          </Svg>
        </View>
      )}
    </View>
  );
};

interface Row {
  title: string;
  detail: string;
  icon: string;
  color: string;
  darkColor: string;
  onPress: () => void;
  allowed?: boolean | null;
}

const Group: React.FC<{ title: string; rows: Row[] }> = ({ title, rows }) => {
  const { isDark, palette } = useHomePalette();
  return (
    <>
      <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.section, { color: palette.heading }]}>
        {title}
      </Text>
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
        {rows.map((row, index) => {
          const color = isDark ? row.darkColor : row.color;
          const status = row.allowed ? palette.success : isDark ? '#FBBF24' : '#B45309';
          return (
            <TouchableOpacity
              key={row.title}
              style={[styles.row, index > 0 && [styles.divided, { borderColor: palette.line }]]}
              onPress={row.onPress}
              activeOpacity={0.7}
              accessibilityRole="button"
            >
              <View style={[styles.icon, { backgroundColor: color + (isDark ? '33' : '1F') }]}>
                <MaterialCommunityIcons name={row.icon} size={mS(22)} color={color} />
              </View>
              <View style={styles.flex}>
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.rowTitle, { color: palette.heading }]}>
                  {row.title}
                </Text>
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
                  {row.detail}
                </Text>
              </View>
              {typeof row.allowed === 'boolean' && (
                <View style={[styles.status, { backgroundColor: status + (isDark ? '26' : '1A') }]}>
                  <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.statusText, { color: status }]}>
                    {row.allowed ? 'On' : 'Off'}
                  </Text>
                </View>
              )}
              <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={palette.link} />
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );
};

const Settings = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const dispatch = useDispatch();
  const { mode } = useAppTheme();
  const { isDark, palette } = useHomePalette();
  const user = useSelector((state: RootState) => state.userSlice.user);
  const { signOut } = useSignOut();
  const allowed = usePermissions(focused);
  const [leaving, setLeaving] = useState<'ask' | 'busy' | null>(null);

  const red = isDark ? '#F87171' : '#DC2626';
  const card = { backgroundColor: palette.surface, borderColor: palette.line };

  const phoneSettings = () =>
    openSettings().catch(() => Alert.alert('Settings didn’t open', 'Open your phone’s settings and look for T2Drive under Apps.'));

  const logOut = async () => {
    setLeaving('busy');
    try {
      await signOut(user?.id);
    } catch {
      setLeaving(null);
      Alert.alert('You’re still logged in', 'Something went wrong. Please try again.');
    }
  };

  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      {focused && <StatusBar barStyle="light-content" />}
      <View style={[isDark ? styles.topDark : styles.topLight, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back">
            <MaterialCommunityIcons name="arrow-left" size={mS(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.headerTitle}>
            Settings
          </Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}>
        <Scene />
        <View style={styles.content}>
          <View style={[styles.themes, card]}>
            <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.themesTitle, { color: palette.heading }]}>
              Theme
            </Text>
            <View style={styles.themeRow} accessibilityRole="radiogroup">
              {THEMES.map(theme => {
                const selected = theme.mode === mode;
                return (
                  <TouchableOpacity
                    key={theme.mode}
                    style={styles.flex}
                    onPress={() => dispatch(setThemeMode(theme.mode))}
                    activeOpacity={0.7}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={theme.label}
                  >
                    <View style={[styles.themeFrame, { borderColor: selected ? palette.link : palette.line }]}>
                      <ThemeArt mode={theme.mode} />
                      {selected && (
                        <View style={styles.tick}>
                          <MaterialCommunityIcons name="check" size={14} color="#FFFFFF" />
                        </View>
                      )}
                    </View>
                    <Text
                      maxFontSizeMultiplier={1.1}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={[styles.themeText, { color: selected ? palette.link : palette.heading }]}
                    >
                      {theme.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <Group
            title="Messages"
            rows={[
              {
                title: 'Email, SMS and app alerts',
                detail: 'Choose what we send you',
                icon: 'tune-variant',
                color: '#7C3AED',
                darkColor: '#A78BFA',
                onPress: () => navigation.navigate(PreferencesScreen_Nav),
              },
              {
                title: 'Your notifications',
                detail: 'See what we’ve sent you',
                icon: 'bell-outline',
                color: '#C2570C',
                darkColor: '#FB923C',
                onPress: () => navigation.navigate(NotificationScreen_Nav),
              },
            ]}
          />

          <Group
            title="Phone permissions"
            rows={[
              {
                title: 'Notifications',
                detail: 'Driver and trip updates',
                icon: 'cellphone-message',
                color: '#2563EB',
                darkColor: '#60A5FA',
                onPress: phoneSettings,
                allowed: allowed.alerts,
              },
              {
                title: 'Location',
                detail: 'To find your pickup point',
                icon: 'map-marker-outline',
                color: '#047857',
                darkColor: '#34D399',
                onPress: phoneSettings,
                allowed: allowed.location,
              },
            ]}
          />

          <Group
            title="App and account"
            rows={[
              {
                title: 'About T2Drive',
                detail: 'App info and delete account',
                icon: 'information-outline',
                color: '#0E7490',
                darkColor: '#22D3EE',
                onPress: () => navigation.navigate(AboutVdriveScreen_Nav),
              },
            ]}
          />

          <TouchableOpacity
            style={[styles.logOut, { backgroundColor: red + (isDark ? '26' : '14') }]}
            onPress={() => setLeaving('ask')}
            activeOpacity={0.7}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="logout" size={mS(20)} color={red} />
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.buttonText, { color: red }]}>
              Log out
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {leaving && (
        <Sheet title="Log out of T2Drive?" onClose={() => leaving === 'ask' && setLeaving(null)}>
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.sheetText, { color: palette.body }]}>
            {user?.phone_number
              ? `To come back, log in with ${user.phone_number} and a new OTP.`
              : 'To come back, log in with your mobile number and a new OTP.'}
          </Text>
          <TouchableOpacity
            style={[styles.button, styles.leave]}
            onPress={logOut}
            disabled={leaving === 'busy'}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityState={{ busy: leaving === 'busy' }}
          >
            {leaving === 'busy' ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.buttonText, styles.white]}>
                Log out
              </Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.stay, { borderColor: palette.fieldBorder }]}
            onPress={() => setLeaving(null)}
            disabled={leaving === 'busy'}
            activeOpacity={0.7}
            accessibilityRole="button"
          >
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.buttonText, { color: palette.heading }]}>
              Stay logged in
            </Text>
          </TouchableOpacity>
        </Sheet>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  white: { color: '#FFFFFF' },
  topLight: { backgroundColor: '#0050D0' },
  topDark: { backgroundColor: '#071C48' },
  header: { width: '100%', maxWidth: 720, alignSelf: 'center', minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: GUTTER },
  back: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, color: '#FFFFFF', fontSize: mS(22), lineHeight: mS(29), fontWeight: '800', letterSpacing: -0.5 },
  scene: { height: SCENE, overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  sceneText: { width: '58%', height: SCENE - 40, justifyContent: 'center', paddingLeft: GUTTER },
  sceneTitle: { color: '#FFFFFF', fontSize: mS(24), lineHeight: mS(30), fontWeight: '800', letterSpacing: -0.5 },
  sceneDetail: { marginTop: 4, color: '#DCE9FF', fontSize: mS(14), lineHeight: mS(20) },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: GUTTER },
  // Sits over the foot of the scene.
  themes: {
    marginTop: -36,
    padding: 14,
    borderWidth: 1,
    borderRadius: 22,
    elevation: 4,
    shadowColor: '#0B1F44',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  themesTitle: { marginBottom: 10, fontSize: mS(17), lineHeight: mS(23), fontWeight: '700', letterSpacing: -0.2 },
  themeRow: { flexDirection: 'row', gap: 10 },
  themeFrame: { padding: 3, borderWidth: 2, borderRadius: 16 },
  themeArt: { width: '100%', aspectRatio: 1.5, borderRadius: 11, overflow: 'hidden' },
  themeHalf: { position: 'absolute', right: 0, top: 0, bottom: 0, width: '50%' },
  tick: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BRAND,
  },
  themeText: { marginTop: 6, textAlign: 'center', fontSize: mS(14), lineHeight: mS(19), fontWeight: '700' },
  section: { marginTop: 22, marginBottom: 10, fontSize: mS(17), lineHeight: mS(23), fontWeight: '700', letterSpacing: -0.2 },
  card: { borderWidth: 1, borderRadius: 20 },
  row: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14, paddingRight: 10, paddingVertical: 10 },
  divided: { borderTopWidth: 1 },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  detail: { fontSize: mS(13), lineHeight: mS(18) },
  status: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 13 },
  statusText: { fontSize: mS(13), lineHeight: mS(17), fontWeight: '700' },
  logOut: { minHeight: 54, marginTop: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 27 },
  buttonText: { fontSize: mS(16), fontWeight: '700' },
  sheetText: { fontSize: mS(15), lineHeight: mS(22) },
  button: { minHeight: 54, marginTop: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 27 },
  leave: { marginTop: 20, backgroundColor: '#DC2626' },
  stay: { borderWidth: 1.5 },
});

export default Settings;
