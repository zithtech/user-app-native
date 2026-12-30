import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';
import DateTimePickerComponent from '../../../../Components/DateTimePicker';
import { mS } from '../../../../lib/responsive';
import { RootState } from '../../../../redux/store';
import { updateUserStore } from '../../../../redux/userSlice';
import { useUpdateUserMutation } from '../../../../service/userApi';
import { getEmailTypoError } from '../../../../utils/email';
import {
  changesFrom,
  checkProfile,
  formFromUser,
  fromDay,
  latestBirthday,
  nextEditDate,
  ProfileErrors,
  ProfileForm,
  saveProblem,
  toDay,
} from '../../../../utils/profileDetails';
import { AuthField, BRAND, FieldLabel, FieldMessage, FONT_CAP, PrimaryButton } from '../../../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../../../HomeScreen/HomeScreenComponents/HomeUI';
import { PhotoSheet, SavingOverlay } from '../ProfileSheets';
import { useProfilePhoto } from '../useProfilePhoto';
import { EmergencyContacts } from './EmergencyContacts';

const GENDERS = [
  { value: 'male', label: 'Male', icon: 'gender-male' },
  { value: 'female', label: 'Female', icon: 'gender-female' },
  { value: 'other', label: 'Other', icon: 'gender-non-binary' },
];

const OLDEST = new Date(new Date().getFullYear() - 100, 0, 1);

const longDate = (date: Date) => date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

const savedAtKey = (userId: string) => `@details_saved_at:${userId}`;

/** Saving starts the 7-day wait, so the customer agrees to it first. */
const confirmSave = (emailHint: string | null) => {
  const opensOn = nextEditDate([new Date().toISOString()])!;
  const wait = `You won’t be able to change your name, email, date of birth or gender again until ${longDate(opensOn)}.`;
  return new Promise<boolean>(resolve =>
    Alert.alert(
      emailHint ? 'Is your email correct?' : 'Save these changes?',
      emailHint ? `${emailHint}\n\n${wait}` : wait,
      [
        { text: 'Go back', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Save', onPress: () => resolve(true) },
      ],
      { cancelable: false },
    ),
  );
};

const ProfileUpdateScreen: React.FC<ScreenProps> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const dispatch = useDispatch();
  const { isDark, palette } = useHomePalette();
  const user = useSelector((state: RootState) => state.userSlice.user);
  const [updateUser, { isLoading: saving }] = useUpdateUserMutation();
  const photo = useProfilePhoto();

  const [form, setForm] = useState<ProfileForm>(() => formFromUser(user));
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [pickingDate, setPickingDate] = useState(false);
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const scroll = useRef<ScrollView>(null);

  const saved = formFromUser(user);
  const changes = changesFrom(form, saved);
  const changed = Object.keys(changes).length > 0;
  const opensOn = nextEditDate([savedAt, user?.details_updated_at]);
  const locked = !!opensOn;
  const showPhoto = !!photo.uri && photo.uri !== failedUri;
  const joined = user?.created_at ? new Date(user.created_at) : null;

  const change = (key: keyof ProfileForm) => (value: string) => {
    setForm(current => ({ ...current, [key]: value }));
    setErrors(current => ({ ...current, [key]: undefined }));
  };

  const check = (key: keyof ProfileForm) => () =>
    setErrors(current => ({ ...current, [key]: checkProfile(form, saved)[key] }));

  useEffect(() => {
    if (!user?.id) return;
    AsyncStorage.getItem(savedAtKey(user.id)).then(setSavedAt).catch(() => {});
  }, [user?.id]);

  useEffect(
    () =>
      navigation.addListener('beforeRemove', (event: any) => {
        // Logging out replaces every screen, and must not be held up.
        if (!user || (!changed && !saving)) return;
        event.preventDefault();
        if (saving) return;
        Alert.alert('Leave without saving?', 'Your changes will be lost.', [
          { text: 'Keep editing', style: 'cancel' },
          { text: 'Leave', style: 'destructive', onPress: () => navigation.dispatch(event.data.action) },
        ]);
      }),
    [navigation, changed, saving, user],
  );

  const save = async () => {
    Keyboard.dismiss();
    const problems = checkProfile(form, saved);
    setErrors(problems);
    if (Object.keys(problems).length > 0) {
      scroll.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    const emailHint = changes.email ? getEmailTypoError(changes.email) : null;
    if (!(await confirmSave(emailHint))) return;

    try {
      const response = await updateUser({ id: user.id, ...changes }).unwrap();
      if (!response?.success || !response.data) throw response;
      // Show what the database now holds, not what was typed.
      const { first_name, last_name, full_name, email, gender, date_of_birth } = response.data;
      const stored = { first_name, last_name, full_name, email, gender, date_of_birth };
      dispatch(updateUserStore(stored));
      setForm(formFromUser(stored));
      const now = new Date().toISOString();
      setSavedAt(now);
      AsyncStorage.setItem(savedAtKey(user.id), now).catch(() => {});
      if (Platform.OS === 'android') ToastAndroid.show('Changes saved', ToastAndroid.SHORT);
      else Alert.alert('Changes saved');
    } catch (error) {
      Alert.alert('Changes not saved', saveProblem(error));
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.screen, { backgroundColor: palette.background }]}
    >
      {focused && <StatusBar barStyle="light-content" />}
      <LinearGradient
        colors={isDark ? ['#071C48', '#0B3180'] : ['#0050D0', '#1F78FF']}
        style={[styles.hero, { paddingTop: insets.top }]}
      >
        <View style={[styles.fit, styles.header]}>
          <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back">
            <MaterialCommunityIcons name="arrow-left" size={mS(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={styles.title}>
            Edit profile
          </Text>
        </View>
      </LinearGradient>

      <ScrollView
        ref={scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.fit, styles.content]}
      >
        <View style={styles.person}>
          <TouchableOpacity
            onPress={() => setPickingPhoto(true)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={showPhoto ? 'Change photo' : 'Add a photo'}
          >
            <View style={[styles.avatar, { backgroundColor: palette.tint, borderColor: palette.surface }]}>
              {showPhoto ? (
                <Image source={{ uri: photo.uri }} style={styles.photo} onError={() => setFailedUri(photo.uri!)} />
              ) : (
                <Text allowFontScaling={false} style={[styles.initial, { color: palette.link }]}>
                  {(user?.full_name || '?').trim().charAt(0).toUpperCase()}
                </Text>
              )}
            </View>
            <View style={styles.camera}>
              <MaterialCommunityIcons name="camera" size={16} color="#0F172A" />
            </View>
          </TouchableOpacity>
          <View style={styles.personText}>
            <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.name, { color: palette.heading }]}>
              {user?.full_name || 'Your name'}
            </Text>
            {joined && (
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.note, { color: palette.body }]}>
                With T2Drive since {joined.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
              </Text>
            )}
          </View>
        </View>

        <View style={[styles.notice, { backgroundColor: palette.tint }]}>
          <MaterialCommunityIcons
            name={opensOn ? 'calendar-lock-outline' : 'calendar-sync-outline'}
            size={mS(24)}
            color={palette.link}
          />
          <View style={styles.noticeText}>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.noticeTitle, { color: palette.heading }]}>
              {opensOn ? `Locked until ${longDate(opensOn)}` : 'You can edit once every 7 days'}
            </Text>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.note, { color: palette.body }]}>
              {opensOn
                ? 'You’ve used this week’s edit. You can still change your photo and emergency contacts.'
                : 'This is for your name, email, date of birth and gender. Change everything you need before saving.'}
            </Text>
          </View>
        </View>

        <View style={[styles.names, locked && styles.locked]}>
          <View style={styles.half}>
            <AuthField
              label="First name"
              placeholder="First name"
              value={form.firstName}
              editable={!locked}
              onChangeText={change('firstName')}
              onBlur={check('firstName')}
              maxLength={30}
              autoCapitalize="words"
              autoComplete="name-given"
              error={errors.firstName}
            />
          </View>
          <View style={styles.half}>
            <AuthField
              label="Last name"
              optional
              placeholder="Last name"
              value={form.lastName}
              editable={!locked}
              onChangeText={change('lastName')}
              onBlur={check('lastName')}
              maxLength={30}
              autoCapitalize="words"
              autoComplete="name-family"
              error={errors.lastName}
            />
          </View>
        </View>

        <View style={locked && styles.locked}>
          <AuthField
            label="Email"
            placeholder="name@example.com"
            value={form.email}
            editable={!locked}
            onChangeText={change('email')}
            onBlur={check('email')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            error={errors.email}
          />
        </View>

        <View style={locked && styles.locked}>
          <AuthField
            label="Date of birth"
            placeholder="Choose a date"
            value={form.dob ? longDate(fromDay(form.dob)) : ''}
            editable={false}
            error={errors.dob}
            right={<MaterialCommunityIcons name="calendar-month-outline" size={22} color={palette.link} />}
          />
          <Pressable
            style={StyleSheet.absoluteFill}
            disabled={locked}
            onPress={() => {
              Keyboard.dismiss();
              setPickingDate(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={form.dob ? `Date of birth, ${longDate(fromDay(form.dob))}. Change` : 'Choose date of birth'}
          />
        </View>

        <View style={[styles.group, locked && styles.locked]}>
          <FieldLabel label="Gender" />
          <View style={styles.genders} accessibilityRole="radiogroup">
            {GENDERS.map(({ value, label, icon }) => {
              const selected = form.gender === value;
              const color = selected ? '#FFFFFF' : palette.heading;
              return (
                <TouchableOpacity
                  key={value}
                  style={[
                    styles.gender,
                    { backgroundColor: palette.field, borderColor: palette.fieldBorder },
                    selected && styles.genderSelected,
                  ]}
                  onPress={() => change('gender')(value)}
                  activeOpacity={0.8}
                  accessibilityRole="radio"
                  disabled={locked}
                  accessibilityState={{ checked: selected, disabled: locked }}
                >
                  <MaterialCommunityIcons name={icon} size={mS(18)} color={color} />
                  <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.genderText, { color }]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <FieldMessage text={errors.gender} />
        </View>

        {/* The number is how the customer logs in, so it can't be changed here. */}
        <View style={styles.group}>
          <FieldLabel label="Mobile number" />
          <View style={[styles.phone, { backgroundColor: palette.tint }]}>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.phoneText, { color: palette.heading }]}>
              {user?.phone_number}
            </Text>
            <MaterialCommunityIcons name="lock-outline" size={mS(18)} color={palette.body} />
          </View>
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.note, styles.phoneNote, { color: palette.body }]}>
            You log in with this number, so it can’t be changed here.
          </Text>
        </View>

        <EmergencyContacts />
      </ScrollView>

      {(changed || saving) && (
        <View
          style={[
            styles.bar,
            { backgroundColor: palette.surface, borderColor: palette.line, paddingBottom: Math.max(insets.bottom, 12) },
          ]}
        >
          <View style={styles.fit}>
            <PrimaryButton title="Save changes" onPress={save} loading={saving} />
          </View>
        </View>
      )}

      {pickingDate && (
        <DateTimePickerComponent
          value={form.dob ? fromDay(form.dob) : new Date(2000, 0, 1)}
          mode="date"
          isVisible
          onChange={date => change('dob')(toDay(date))}
          onClose={() => setPickingDate(false)}
          minimumDate={OLDEST}
          maximumDate={latestBirthday()}
        />
      )}
      {pickingPhoto && (
        <PhotoSheet
          hasPhoto={!!photo.uri}
          onClose={() => setPickingPhoto(false)}
          onTake={photo.take}
          onChoose={photo.choose}
          onRemove={photo.remove}
        />
      )}
      {photo.saving && <SavingOverlay />}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fit: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  hero: { paddingBottom: 6, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: GUTTER },
  back: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#FFFFFF', fontSize: mS(22), lineHeight: mS(29), fontWeight: '800', letterSpacing: -0.5 },
  content: { paddingHorizontal: GUTTER, paddingTop: 18, paddingBottom: 32 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20 },
  personText: { flex: 1 },
  avatar: { width: 80, height: 80, borderRadius: 40, borderWidth: 3, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  photo: { width: 80, height: 80 },
  initial: { fontSize: 34, fontWeight: '800' },
  camera: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#FFC93C',
  },
  name: { fontSize: mS(19), lineHeight: mS(25), fontWeight: '800', letterSpacing: -0.3 },
  note: { fontSize: mS(13), lineHeight: mS(18) },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20, padding: 14, borderRadius: 16 },
  noticeText: { flex: 1 },
  noticeTitle: { fontSize: mS(15), lineHeight: mS(21), fontWeight: '700' },
  locked: { opacity: 0.65 },
  names: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  group: { marginBottom: 20 },
  genders: { flexDirection: 'row', gap: 10 },
  gender: {
    flex: 1,
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderRadius: 14,
  },
  genderSelected: { backgroundColor: BRAND, borderColor: BRAND },
  genderText: { fontSize: mS(15), fontWeight: '600' },
  phone: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, borderRadius: 14 },
  phoneText: { fontSize: mS(16) },
  phoneNote: { marginTop: 5 },
  bar: { paddingHorizontal: GUTTER, paddingTop: 12, borderTopWidth: 1 },
});

export default ProfileUpdateScreen;
