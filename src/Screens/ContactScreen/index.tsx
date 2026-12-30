import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  PermissionsAndroid,
  Platform,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Contacts from 'react-native-contacts';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS } from '../../lib/responsive';
import { formatMobile, mobilesOf } from '../../utils/rider';
import { FONT_CAP, PrimaryButton } from '../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';
import { Page } from '../NavBarMenu/ProfileScreen/ProfileScreenComponents/SettingsComponents/SettingsUI';
import { Sheet } from '../NavBarMenu/ProfileScreen/ProfileSheets';

const FAVORITES_KEY = '@favorite_contacts';

interface Person {
  id: string;
  name: string;
  phones: string[];
  photo?: string;
}

type State = 'loading' | 'ready' | 'denied' | 'failed';

const letterOf = (name: string) => {
  const letter = name[0].toUpperCase();
  return /[A-Z]/.test(letter) ? letter : '#';
};

const allowed = async () => {
  if (Platform.OS === 'android') {
    return (await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_CONTACTS)) === PermissionsAndroid.RESULTS.GRANTED;
  }
  return (await Contacts.requestPermission()) !== 'denied';
};

/** Lists the phone's contacts that have an Indian mobile number, and hands the chosen one back. */
const ContactListScreen = ({ navigation, route }: any) => {
  const { palette } = useHomePalette();
  const insets = useSafeAreaInsets();
  const onSelectContact: ((picked: { name: string; phone: string }) => void) | undefined = route.params?.onSelectContact;
  const [state, setState] = useState<State>('loading');
  const [people, setPeople] = useState<Person[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [choosing, setChoosing] = useState<Person | null>(null);

  const load = useCallback(async () => {
    setState('loading');
    try {
      if (!(await allowed())) return setState('denied');
      const all = await Contacts.getAll();
      setPeople(
        all
          .map(contact => {
            const phones = mobilesOf(contact);
            const name = (contact.displayName || [contact.givenName, contact.familyName].filter(Boolean).join(' ')).trim();
            return { id: contact.recordID, name: name || phones[0], phones, photo: contact.thumbnailPath || undefined };
          })
          .filter(person => person.phones.length > 0)
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
      setState('ready');
    } catch {
      setState('failed');
    }
  }, []);

  useEffect(() => {
    load();
    AsyncStorage.getItem(FAVORITES_KEY)
      .then(saved => saved && setFavorites(JSON.parse(saved)))
      .catch(() => {});
  }, [load]);

  const isFavorite = useCallback((person: Person) => person.phones.some(phone => favorites.includes(phone)), [favorites]);

  const sections = useMemo(() => {
    const words = search.trim().toLowerCase();
    const digits = search.replace(/\D/g, '');
    if (words) {
      const found = people.filter(
        ({ name, phones }) => name.toLowerCase().includes(words) || (!!digits && phones.some(phone => phone.includes(digits))),
      );
      return found.length ? [{ title: '', data: found }] : [];
    }
    const letters = new Map<string, Person[]>();
    people.forEach(person => {
      const letter = letterOf(person.name);
      letters.set(letter, [...(letters.get(letter) || []), person]);
    });
    const starred = people.filter(isFavorite);
    return [
      ...(starred.length ? [{ title: 'Favourites', data: starred }] : []),
      ...[...letters.entries()]
        .sort(([a], [b]) => (a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b)))
        .map(([title, data]) => ({ title, data })),
    ];
  }, [people, search, isFavorite]);

  const pick = (person: Person, phone: string) => {
    setChoosing(null);
    navigation.goBack();
    onSelectContact?.({ name: person.name, phone });
  };

  const toggleFavorite = (person: Person) => {
    const others = favorites.filter(phone => !person.phones.includes(phone));
    const next = isFavorite(person) ? others : [...others, person.phones[0]];
    setFavorites(next);
    AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(next)).catch(() => {});
  };

  const create = () =>
    Contacts.openContactForm({ givenName: '', phoneNumbers: [{ label: 'mobile', number: '' }] } as any)
      .then(added => added && load())
      .catch(() => {});

  const message = (icon: string, title: string, detail: string, action?: string, onPress?: () => void) => (
    <View style={styles.message}>
      <MaterialCommunityIcons name={icon} size={mS(44)} color={palette.link} />
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.messageTitle, { color: palette.heading }]}>
        {title}
      </Text>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.messageDetail, { color: palette.body }]}>
        {detail}
      </Text>
      {action && onPress && (
        <View style={styles.messageButton}>
          <PrimaryButton title={action} onPress={onPress} />
        </View>
      )}
    </View>
  );

  const body = () => {
    if (state === 'loading') return <ActivityIndicator style={styles.loading} size="large" color={palette.link} />;
    if (state === 'denied') {
      return message('contacts-outline', 'Contacts are turned off', 'Allow contacts for T2Drive in your phone settings to choose from them.', 'Open settings', () =>
        Linking.openSettings(),
      );
    }
    if (state === 'failed') return message('alert-circle-outline', "Couldn't load your contacts", 'Something went wrong on your phone.', 'Try again', load);
    if (!people.length) {
      return message('contacts-outline', 'No contacts yet', 'Contacts with an Indian mobile number show up here.', 'Add a contact', create);
    }
    return (
      <>
        <View style={[styles.search, { backgroundColor: palette.surface, borderColor: palette.fieldBorder }]}>
          <MaterialCommunityIcons name="magnify" size={mS(22)} color={palette.link} />
          <TextInput
            style={[styles.input, { color: palette.heading }]}
            placeholder="Search name or number"
            placeholderTextColor={palette.placeholder}
            maxFontSizeMultiplier={FONT_CAP}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            accessibilityLabel="Search contacts"
          />
          {!!search && (
            <TouchableOpacity style={styles.clear} onPress={() => setSearch('')} accessibilityRole="button" accessibilityLabel="Clear search">
              <MaterialCommunityIcons name="close-circle" size={mS(20)} color={palette.body} />
            </TouchableOpacity>
          )}
        </View>
        <SectionList
          sections={sections}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          initialNumToRender={14}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
          ListEmptyComponent={message('account-search-outline', 'No one found', 'Check the spelling, or try their number.')}
          renderSectionHeader={({ section }) =>
            section.title ? (
              <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.letter, { color: palette.body }]}>
                {section.title}
              </Text>
            ) : null
          }
          renderItem={({ item, index }) => (
            <View style={styles.row}>
              <TouchableOpacity
                style={styles.person}
                onPress={() => (item.phones.length > 1 ? setChoosing(item) : pick(item, item.phones[0]))}
                activeOpacity={0.6}
                accessibilityRole="button"
              >
                <View style={[styles.avatar, { backgroundColor: palette.tint }]}>
                  {item.photo ? (
                    <Image source={{ uri: item.photo }} style={styles.avatar} />
                  ) : (
                    <Text maxFontSizeMultiplier={1} style={[styles.initial, { color: palette.link }]}>
                      {[...item.name][0].toUpperCase()}
                    </Text>
                  )}
                </View>
                <View style={[styles.words, index > 0 && [styles.divided, { borderColor: palette.line }]]}>
                  <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.name, { color: palette.heading }]}>
                    {item.name}
                  </Text>
                  <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.detail, { color: palette.body }]}>
                    {formatMobile(item.phones[0])}
                    {item.phones.length > 1 ? `  +${item.phones.length - 1} more` : ''}
                  </Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.star}
                onPress={() => toggleFavorite(item)}
                accessibilityRole="button"
                accessibilityState={{ selected: isFavorite(item) }}
                accessibilityLabel={`${item.name}, favourite`}
              >
                <MaterialCommunityIcons
                  name={isFavorite(item) ? 'star' : 'star-outline'}
                  size={mS(21)}
                  color={isFavorite(item) ? '#F59E0B' : palette.placeholder}
                />
              </TouchableOpacity>
            </View>
          )}
        />
      </>
    );
  };

  return (
    <Page
      fixed
      title="Choose a contact"
      action={
        <TouchableOpacity style={styles.create} onPress={create} accessibilityRole="button" accessibilityLabel="Add a contact">
          <MaterialCommunityIcons name="account-plus-outline" size={mS(23)} color="#FFFFFF" />
        </TouchableOpacity>
      }
    >
      <View style={styles.body}>{body()}</View>
      {choosing && (
        <Sheet title={`Which number for ${choosing.name}?`} onClose={() => setChoosing(null)}>
          {choosing.phones.map((phone, index) => (
            <TouchableOpacity
              key={phone}
              style={[styles.number, index > 0 && [styles.divided, { borderColor: palette.line }]]}
              onPress={() => pick(choosing, phone)}
              activeOpacity={0.6}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="phone-outline" size={mS(21)} color={palette.link} />
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.name, { color: palette.heading }]}>
                {formatMobile(phone)}
              </Text>
            </TouchableOpacity>
          ))}
        </Sheet>
      )}
    </Page>
  );
};

const styles = StyleSheet.create({
  body: { flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' },
  loading: { marginTop: 60 },
  create: { width: 48, height: 48, marginRight: -12, alignItems: 'center', justifyContent: 'center' },
  search: { minHeight: 52, margin: GUTTER, marginBottom: 6, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, borderWidth: 1, borderRadius: 16 },
  input: { flex: 1, paddingVertical: 12, fontSize: mS(15) },
  clear: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  list: { paddingHorizontal: GUTTER },
  letter: { marginTop: 14, fontSize: mS(13), lineHeight: mS(18), fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center' },
  person: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: mS(17), fontWeight: '700' },
  words: { flex: 1, minHeight: 64, justifyContent: 'center', paddingVertical: 10 },
  divided: { borderTopWidth: 1 },
  name: { fontSize: mS(16), lineHeight: mS(21), fontWeight: '600' },
  detail: { fontSize: mS(13.5), lineHeight: mS(19) },
  star: { width: 48, height: 48, marginRight: -12, alignItems: 'center', justifyContent: 'center' },
  number: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14 },
  message: { alignItems: 'center', paddingHorizontal: 32, paddingTop: 72 },
  messageTitle: { marginTop: 14, fontSize: mS(18), lineHeight: mS(24), fontWeight: '700', textAlign: 'center' },
  messageDetail: { marginTop: 6, fontSize: mS(14.5), lineHeight: mS(21), textAlign: 'center' },
  messageButton: { alignSelf: 'stretch', marginTop: 24 },
});

export default ContactListScreen;
