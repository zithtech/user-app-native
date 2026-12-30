import React, { useCallback, useRef, useState } from 'react';
import { BackHandler, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';
import { mS } from '../../../../../lib/responsive';
import { RootState } from '../../../../../redux/store';
import { useSignOut } from '../../../../../service/auth/signout';
import { FONT_CAP, PrimaryButton } from '../../../../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../../../../HomeScreen/HomeScreenComponents/HomeUI';
import { shared } from './SettingsUI';

const in30Days = () => {
  const date = new Date();
  date.setDate(date.getDate() + 30);
  return date;
};

const DeleteAccountSuccess = ({ route }: any) => {
  const insets = useSafeAreaInsets();
  const { isDark, palette } = useHomePalette();
  const user = useSelector((state: RootState) => state.userSlice.user);
  const { signOut } = useSignOut();
  const [leaving, setLeaving] = useState(false);
  const left = useRef(false);
  const [date] = useState(() => (route.params?.date ? new Date(route.params.date) : in30Days()));

  const leave = useCallback(async () => {
    if (left.current) return;
    left.current = true;
    setLeaving(true);
    try {
      await signOut(user?.id);
    } catch {
      left.current = false;
      setLeaving(false);
    }
  }, [signOut, user?.id]);

  // Going back would leave them logged in to an account that is being deleted.
  useFocusEffect(
    useCallback(() => {
      const listener = BackHandler.addEventListener('hardwareBackPress', () => {
        leave();
        return true;
      });
      return () => listener.remove();
    }, [leave]),
  );

  return (
    <View style={[styles.screen, { backgroundColor: palette.background, paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <ScrollView contentContainerStyle={[styles.body, shared.content]} showsVerticalScrollIndicator={false}>
        <View style={[styles.ring, { backgroundColor: palette.tint }]}>
          <MaterialCommunityIcons name="calendar-check" size={56} color={palette.link} />
        </View>
        <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: palette.heading }]}>
          Your account will be deleted
        </Text>
        <View style={[shared.card, styles.date, { backgroundColor: palette.surface, borderColor: palette.line }]}>
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.text, { color: palette.body }]}>
            On
          </Text>
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.day, { color: palette.link }]}>
            {date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
        </View>
        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.text, { color: palette.body }]}>
          Changed your mind? Log back in before this date and choose to restore your account.
        </Text>
      </ScrollView>
      <View style={[shared.content, { paddingBottom: Math.max(insets.bottom, 12) + 12 }]}>
        <PrimaryButton title="Log out" onPress={leave} loading={leaving} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 24 },
  ring: { width: 116, height: 116, borderRadius: 58, alignItems: 'center', justifyContent: 'center' },
  title: { marginTop: GUTTER, textAlign: 'center', fontSize: mS(24), lineHeight: mS(31), fontWeight: '800', letterSpacing: -0.6 },
  date: { alignSelf: 'stretch', alignItems: 'center', marginVertical: 18, paddingVertical: 16 },
  day: { fontSize: mS(22), lineHeight: mS(29), fontWeight: '800', letterSpacing: -0.4 },
  text: { textAlign: 'center', fontSize: mS(15), lineHeight: mS(22) },
});

export default DeleteAccountSuccess;
