import React, { useEffect, useState } from 'react';
import { Alert, AppState, StyleSheet, Switch, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { checkNotifications, openSettings, requestNotifications, RESULTS } from 'react-native-permissions';
import { Circle, G, Path, Rect } from 'react-native-svg';
import { useDispatch, useSelector } from 'react-redux';
import { ProfilescreenComponents_Nav, ProfileUpdateScreen_Nav } from '../../../../../Navigations/navigations';
import { RootState } from '../../../../../redux/store';
import { updateUserStore } from '../../../../../redux/userSlice';
import { useGetUserQuery, useUpdateUserMutation } from '../../../../../service/userApi';
import { BRAND } from '../../../../Auth/AuthUI';
import { useHomePalette } from '../../../../HomeScreen/HomeScreenComponents/HomeUI';
import { Icon, Note, Page, Scene, Section, shared, Words } from './SettingsUI';

const NONE = {
  invoice_email: false,
  promo_email: false,
  whatsapp_updates: false,
  push_notifications: false,
  sms_alerts: false,
};
type Choices = typeof NONE;

interface Choice {
  key: keyof Choices;
  title: string;
  detail: string;
  icon: string;
  color: string;
  darkColor: string;
}

const GROUPS: { title: string; choices: Choice[] }[] = [
  {
    title: 'On your phone',
    choices: [
      { key: 'push_notifications', title: 'App notifications', detail: 'Driver and trip updates', icon: 'bell-ring-outline', color: '#7C3AED', darkColor: '#A78BFA' },
      { key: 'whatsapp_updates', title: 'WhatsApp', detail: 'Booking and trip updates', icon: 'whatsapp', color: '#047857', darkColor: '#34D399' },
      { key: 'sms_alerts', title: 'SMS', detail: 'Account updates by text', icon: 'message-text-outline', color: '#2563EB', darkColor: '#60A5FA' },
    ],
  },
  {
    title: 'By email',
    choices: [
      { key: 'invoice_email', title: 'Trip receipts', detail: 'Sent when you’ve paid for a trip', icon: 'receipt', color: '#0E7490', darkColor: '#22D3EE' },
      { key: 'promo_email', title: 'Offers and news', detail: 'Discounts and new features', icon: 'ticket-percent-outline', color: '#C2570C', darkColor: '#FB923C' },
    ],
  },
];

const askForNotifications = async () => {
  let { status } = await checkNotifications();
  if (status === RESULTS.DENIED) ({ status } = await requestNotifications(['alert', 'sound', 'badge']));
  if (status === RESULTS.GRANTED || status === RESULTS.LIMITED) return true;
  Alert.alert('Notifications are off', 'Turn them on for T2Drive in your phone’s settings.', [
    { text: 'Not now', style: 'cancel' },
    { text: 'Open settings', onPress: () => openSettings().catch(() => {}) },
  ]);
  return false;
};

const Preferences = () => {
  const navigation = useNavigation<any>();
  const dispatch = useDispatch();
  const { isDark, palette } = useHomePalette();
  const user = useSelector((state: RootState) => state.userSlice.user);
  const { data } = useGetUserQuery();
  const [updateUser] = useUpdateUserMutation();

  const [choices, setChoices] = useState<Choices>({ ...NONE, ...user?.settings_preferences });
  const [saving, setSaving] = useState(false);
  const [phoneAllows, setPhoneAllows] = useState(true);

  const latest = (data as any)?.data?.settings_preferences ?? (data as any)?.settings_preferences;
  useEffect(() => {
    if (latest) setChoices({ ...NONE, ...latest });
  }, [latest]);

  // They can turn notifications off in the phone's settings and come back.
  useEffect(() => {
    const read = () =>
      checkNotifications()
        .then(({ status }) => setPhoneAllows(status === RESULTS.GRANTED || status === RESULTS.LIMITED))
        .catch(() => {});
    read();
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') read();
    });
    return () => listener.remove();
  }, []);

  const isOn = (key: keyof Choices) => choices[key] && (key !== 'push_notifications' || phoneAllows);

  const change = async (key: keyof Choices) => {
    if (saving || !user?.id) return;
    const turnOn = !isOn(key);
    if (key === 'push_notifications' && turnOn) {
      if (!(await askForNotifications().catch(() => false))) return;
      setPhoneAllows(true);
    }
    const before = choices;
    const after = { ...choices, [key]: turnOn };
    setChoices(after);
    setSaving(true);
    try {
      const response = await updateUser({ id: user.id, settings_preferences: after }).unwrap();
      if (!response?.success) throw new Error('not saved');
      dispatch(updateUserStore({ settings_preferences: after }));
    } catch {
      setChoices(before);
      Alert.alert('Change not saved', 'Check your internet connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page title="Messages">
      <Scene title="Stay in the loop" detail="Choose what we send you">
        <Circle cx={318} cy={56} r={70} fill="#FFFFFF" opacity={isDark ? 0.05 : 0.09} />
        <Rect x={262} y={30} width={86} height={60} rx={12} fill="#FFFFFF" />
        <Path d="M268 40 L305 66 L342 40" stroke={BRAND} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <G x={350} y={70}>
          <Circle r={25} fill="#FFC93C" />
          <Path d="M-11 7 H11 Q7 3 7 -4 Q7 -12 0 -12 Q-7 -12 -7 -4 Q-7 3 -11 7 Z" fill="#0B2A6B" />
          <Circle cy={11} r={3} fill="#0B2A6B" />
        </G>
        <Circle cx={248} cy={22} r={5} fill="#FF8FB1" />
        <Circle cx={384} cy={26} r={6} fill="#5EEAD4" />
      </Scene>
      <View style={shared.content}>
        {GROUPS.map((group, index) => (
          <React.Fragment key={group.title}>
            {index > 0 && <Section>{group.title}</Section>}
            <View style={[shared.card, index === 0 && shared.overlap, { backgroundColor: palette.surface, borderColor: palette.line }]}>
              {group.choices.map((choice, position) => (
                <TouchableOpacity
                  key={choice.key}
                  style={[shared.row, position > 0 && [shared.divided, { borderColor: palette.line }]]}
                  onPress={() => change(choice.key)}
                  activeOpacity={0.7}
                  accessibilityRole="switch"
                  accessibilityLabel={`${choice.title}. ${choice.detail}`}
                  accessibilityState={{ checked: isOn(choice.key), busy: saving }}
                >
                  <Icon name={choice.icon} color={choice.color} darkColor={choice.darkColor} />
                  <Words title={choice.title} detail={choice.detail} />
                  <View style={styles.switch} importantForAccessibility="no-hide-descendants">
                    <Switch
                      value={isOn(choice.key)}
                      trackColor={{ false: palette.fieldBorder, true: BRAND }}
                      thumbColor="#FFFFFF"
                      ios_backgroundColor={palette.fieldBorder}
                    />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </React.Fragment>
        ))}
        {!!user && !user.email && (
          <Note
            icon="email-plus-outline"
            tone="warning"
            text="Add your email so we can send receipts"
            onPress={() => navigation.navigate(ProfilescreenComponents_Nav, { screen: ProfileUpdateScreen_Nav })}
          />
        )}
        <Note icon="shield-check-outline" text="Login codes are always sent, whatever you choose here." />
      </View>
    </Page>
  );
};

const styles = StyleSheet.create({
  // The whole row is the button.
  switch: { pointerEvents: 'none' },
});

export default Preferences;
