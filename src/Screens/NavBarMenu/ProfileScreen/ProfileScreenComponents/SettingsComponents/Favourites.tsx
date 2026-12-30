import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';
import { mS } from '../../../../../lib/responsive';
import { LocationSearch_Nav } from '../../../../../Navigations/navigations';
import { RootState } from '../../../../../redux/store';
import { updateUserStore } from '../../../../../redux/userSlice';
import { useUpdateUserMutation } from '../../../../../service/userApi';
import { RECENT_LOCATIONS_KEY, SavedLocation } from '../../../../../service/utils/storage';
import {
  COMMON_NAMES,
  hasPosition,
  isSamePlace,
  PLACE_LIMIT,
  placeKind,
  placeTitle,
  withPlace,
} from '../../../../../utils/places';
import { saveProblem } from '../../../../../utils/profileDetails';
import { FONT_CAP } from '../../../../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../../../../HomeScreen/HomeScreenComponents/HomeUI';
import { Sheet } from '../../ProfileSheets';
import { PlaceEdit, PlaceEditor } from './PlaceEditor';
import { PlacesMap } from './PlacesMap';

const LOOKS = [
  { words: ['parents', 'mom', 'dad', 'family'], icon: 'account-heart', color: '#BE185D', darkColor: '#F472B6' },
  { words: ['home', 'house'], icon: 'home', color: '#2563EB', darkColor: '#60A5FA' },
  { words: ['work', 'office'], icon: 'briefcase', color: '#7C3AED', darkColor: '#A78BFA' },
  { words: ['gym', 'fitness'], icon: 'dumbbell', color: '#C2570C', darkColor: '#FB923C' },
  { words: ['airport'], icon: 'airplane', color: '#4F46E5', darkColor: '#818CF8' },
  { words: ['school', 'college'], icon: 'school', color: '#0E7490', darkColor: '#22D3EE' },
  { words: ['hospital', 'clinic'], icon: 'hospital-box', color: '#DC2626', darkColor: '#F87171' },
  { words: ['restaurant', 'food', 'cafe'], icon: 'silverware-fork-knife', color: '#A16207', darkColor: '#FBBF24' },
];
const OTHER = { icon: 'star', color: '#059669', darkColor: '#34D399' };

const lookOf = (title: string) => LOOKS.find(look => look.words.some(word => title.toLowerCase().includes(word))) ?? OTHER;

const PlaceIcon: React.FC<{ title: string }> = ({ title }) => {
  const { isDark } = useHomePalette();
  const look = lookOf(title);
  const color = isDark ? look.darkColor : look.color;
  return (
    <View style={[styles.icon, { backgroundColor: color + (isDark ? '33' : '1F') }]}>
      <MaterialCommunityIcons name={look.icon} size={mS(21)} color={color} />
    </View>
  );
};

const Favourites: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const focused = useIsFocused();
  const dispatch = useDispatch();
  const { isDark, palette } = useHomePalette();
  const user = useSelector((state: RootState) => state.userSlice.user);
  const [updateUser, { isLoading: saving }] = useUpdateUserMutation();

  const [recents, setRecents] = useState<SavedLocation[]>([]);
  const [edit, setEdit] = useState<PlaceEdit | null>(null);
  const [options, setOptions] = useState<SavedLocation | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(RECENT_LOCATIONS_KEY)
      .then(data => setRecents(data ? JSON.parse(data) : []))
      .catch(() => {});
  }, []);

  const places: SavedLocation[] = user?.favourite_places || [];
  const home = places.find(place => placeKind(place) === 'home');
  const work = places.find(place => placeKind(place) === 'work');
  const others = places.filter(place => place !== home && place !== work);
  const unsaved = recents.filter(item => hasPosition(item) && !places.some(place => isSamePlace(place, item)));
  const tiles = COMMON_NAMES.filter(name => !places.some(place => placeTitle(place).toLowerCase() === name.toLowerCase()));
  const full = places.length >= PLACE_LIMIT;

  const store = async (next: SavedLocation[], done: string) => {
    try {
      const response = await updateUser({ id: user.id, favourite_places: next }).unwrap();
      if (!response?.success) throw response;
      dispatch(updateUserStore({ favourite_places: response.data.favourite_places }));
      setEdit(null);
      if (Platform.OS === 'android') ToastAndroid.show(done, ToastAndroid.SHORT);
    } catch (error) {
      Alert.alert('Not saved', saveProblem(error));
    }
  };

  const add = (next: PlaceEdit) => {
    if (full) Alert.alert('Your list is full', `You can save up to ${PLACE_LIMIT} places. Remove one to add another.`);
    else setEdit(next);
  };

  const book = (place: SavedLocation) => {
    if (!hasPosition(place)) {
      Alert.alert('Address needed', `Choose the address for ${placeTitle(place)} again before booking.`);
      return;
    }
    navigation.navigate(LocationSearch_Nav, {
      screenName: 'OneWay',
      selectedDropOff: place.name && !place.address.startsWith(place.name) ? `${place.name}, ${place.address}` : place.address,
      dropoffLocation: { dropLat: Number(place.lat), dropLng: Number(place.lng) },
    });
  };

  const remove = (place: SavedLocation) =>
    Alert.alert('Remove place?', `${placeTitle(place)} will be removed from your saved places.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () =>
          store(
            places.filter(item => item.id !== place.id),
            'Place removed',
          ),
      },
    ]);

  const menuButton = (place: SavedLocation) => (
    <TouchableOpacity
      style={styles.menu}
      onPress={() => setOptions(place)}
      disabled={saving}
      accessibilityRole="button"
      accessibilityLabel={`Options for ${placeTitle(place)}`}
    >
      <MaterialCommunityIcons name="dots-vertical" size={mS(22)} color={palette.body} />
    </TouchableOpacity>
  );

  const heading = (text: string, detail?: string) => (
    <View style={styles.section}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.sectionTitle, { color: palette.heading }]}>
        {text}
      </Text>
      {detail && (
        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
          {detail}
        </Text>
      )}
    </View>
  );

  const card = { backgroundColor: palette.surface, borderColor: palette.line };
  const red = isDark ? '#F87171' : '#DC2626';

  const actions = options && [
    { label: 'Book a driver to here', icon: 'steering', color: palette.link, onPress: () => book(options) },
    {
      label: 'Rename',
      icon: 'pencil-outline',
      color: palette.link,
      onPress: () => setEdit({ place: options, replacing: options }),
    },
    {
      label: 'Change address',
      icon: 'map-marker-outline',
      color: palette.link,
      onPress: () => setEdit({ title: placeTitle(options), replacing: options }),
    },
    { label: 'Remove', icon: 'trash-can-outline', color: red, onPress: () => remove(options) },
  ];

  if (edit) {
    return (
      <>
        {focused && <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />}
        <PlaceEditor
          edit={edit}
          places={places}
          recents={unsaved}
          saving={saving}
          onSave={(place, title, replacing) => store(withPlace(places, place, title, replacing), 'Place saved')}
          onClose={() => setEdit(null)}
        />
      </>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      {focused && <StatusBar barStyle="light-content" />}
      <View style={{ paddingTop: insets.top, backgroundColor: isDark ? '#071C48' : '#0050D0' }}>
        <View style={[styles.fit, styles.header]}>
          <TouchableOpacity
            style={styles.back}
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <MaterialCommunityIcons name="arrow-left" size={mS(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={styles.title}>
            Saved places
          </Text>
          {saving && <ActivityIndicator color="#FFFFFF" />}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        bounces={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
      >
        <PlacesMap home={!!home} work={!!work} others={others.length > 0} />
        <View style={[styles.fit, styles.content]}>
          <View style={[styles.list, styles.main, card]}>
            {[
              { title: 'Home', place: home },
              { title: 'Work', place: work },
            ].map(({ title, place }, index) => (
              <View key={title} style={[styles.row, index > 0 && styles.above, { borderColor: palette.line }]}>
                <TouchableOpacity
                  style={[styles.rowMain, styles.mainRow]}
                  onPress={() => (place ? book(place) : add({ title }))}
                  disabled={saving}
                  activeOpacity={0.6}
                  accessibilityRole="button"
                  accessibilityLabel={place ? `${placeTitle(place)}, ${place.address}` : `Add ${title.toLowerCase()} address`}
                  accessibilityHint={place ? 'Books a driver to here' : undefined}
                >
                  <PlaceIcon title={title} />
                  <View style={styles.flex}>
                    <Text
                      maxFontSizeMultiplier={FONT_CAP}
                      numberOfLines={1}
                      style={[styles.mainTitle, { color: palette.heading }]}
                    >
                      {place ? placeTitle(place) : title}
                    </Text>
                    <Text
                      maxFontSizeMultiplier={FONT_CAP}
                      numberOfLines={place ? 2 : 1}
                      style={[styles.detail, { color: palette.body }]}
                    >
                      {place ? place.address : `Add your ${title.toLowerCase()} address`}
                    </Text>
                  </View>
                  {!place && (
                    <View style={[styles.addChip, { backgroundColor: palette.tint }]}>
                      <MaterialCommunityIcons name="plus" size={mS(16)} color={palette.link} />
                      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.saveText, { color: palette.link }]}>
                        Add
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
                {place && menuButton(place)}
              </View>
            ))}
          </View>

          {others.length > 0 && (
            <>
              {heading('Other places', `${places.length} of ${PLACE_LIMIT} saved`)}
              <View style={[styles.list, card]}>
                {others.map((place, index) => (
                  <View key={place.id} style={[styles.row, index > 0 && styles.above, { borderColor: palette.line }]}>
                    <TouchableOpacity
                      style={styles.rowMain}
                      onPress={() => book(place)}
                      activeOpacity={0.6}
                      accessibilityRole="button"
                      accessibilityHint="Books a driver to here"
                    >
                      <PlaceIcon title={placeTitle(place)} />
                      <View style={styles.flex}>
                        <Text
                          maxFontSizeMultiplier={FONT_CAP}
                          numberOfLines={1}
                          style={[styles.rowTitle, { color: palette.heading }]}
                        >
                          {placeTitle(place)}
                        </Text>
                        <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.detail, { color: palette.body }]}>
                          {place.address}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    {menuButton(place)}
                  </View>
                ))}
              </View>
            </>
          )}

          {!full && (
            <>
              {heading(others.length > 0 ? 'Add more' : 'Add other places')}
              <View style={styles.tiles}>
                {[...tiles, null].map(title => (
                  <TouchableOpacity
                    key={title ?? 'other'}
                    style={[styles.tile, card, !title && [styles.dashed, { borderColor: palette.fieldBorder }]]}
                    onPress={() => add(title ? { title } : {})}
                    disabled={saving}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={title ? `Add ${title}` : 'Add another place'}
                  >
                    {title ? (
                      <PlaceIcon title={title} />
                    ) : (
                      <View style={[styles.icon, { backgroundColor: palette.tint }]}>
                        <MaterialCommunityIcons name="plus" size={mS(24)} color={palette.link} />
                      </View>
                    )}
                    <Text
                      maxFontSizeMultiplier={FONT_CAP}
                      numberOfLines={1}
                      style={[styles.tileText, { color: title ? palette.heading : palette.link }]}
                    >
                      {title ?? 'Other'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {unsaved.length > 0 && (
            <>
              {heading('Recent places')}
              <View style={[styles.list, card]}>
                {unsaved.map((item, index) => (
                  <View key={item.id} style={[styles.row, index > 0 && styles.above, { borderColor: palette.line }]}>
                    <TouchableOpacity
                      style={styles.rowMain}
                      onPress={() => book(item)}
                      activeOpacity={0.6}
                      accessibilityRole="button"
                      accessibilityHint="Books a driver to here"
                    >
                      <View style={[styles.icon, { backgroundColor: palette.background }]}>
                        <MaterialCommunityIcons name="history" size={mS(21)} color={palette.body} />
                      </View>
                      <View style={styles.flex}>
                        <Text
                          maxFontSizeMultiplier={FONT_CAP}
                          numberOfLines={1}
                          style={[styles.rowTitle, { color: palette.heading }]}
                        >
                          {placeTitle(item)}
                        </Text>
                        <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.detail, { color: palette.body }]}>
                          {item.address}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.save}
                      onPress={() => add({ place: item })}
                      disabled={saving}
                      accessibilityRole="button"
                      accessibilityLabel={`Save ${placeTitle(item)}`}
                    >
                      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.saveText, { color: palette.link }]}>
                        Save
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </>
          )}
          <View style={[styles.tip, { backgroundColor: palette.tint }]}>
            <MaterialCommunityIcons name="lightning-bolt" size={mS(22)} color={isDark ? '#FBBF24' : '#B45309'} />
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.tipText, { color: palette.heading }]}>
              Tap a saved place to book a driver there. You’ll find your first three on Home too.
            </Text>
          </View>
        </View>
      </ScrollView>

      {options && actions && (
        <Sheet title={placeTitle(options)} onClose={() => setOptions(null)}>
          <Text
            maxFontSizeMultiplier={FONT_CAP}
            numberOfLines={2}
            style={[styles.detail, styles.sheetAddress, { color: palette.body }]}
          >
            {options.address}
          </Text>
          {actions.map(({ label, icon, color, onPress }) => (
            <TouchableOpacity
              key={label}
              style={styles.action}
              onPress={() => {
                setOptions(null);
                onPress();
              }}
              activeOpacity={0.6}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name={icon} size={mS(22)} color={color} />
              <Text
                maxFontSizeMultiplier={FONT_CAP}
                style={[styles.actionText, { color: color === red ? red : palette.heading }]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </Sheet>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  fit: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: GUTTER },
  back: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, color: '#FFFFFF', fontSize: mS(22), lineHeight: mS(29), fontWeight: '800', letterSpacing: -0.5 },
  content: { paddingHorizontal: GUTTER },
  // Sits over the foot of the map.
  main: {
    marginTop: -48,
    elevation: 4,
    shadowColor: '#0B1F44',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  mainRow: { minHeight: 74, paddingVertical: 10 },
  mainTitle: { fontSize: mS(16), lineHeight: mS(22), fontWeight: '700' },
  addChip: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: 17,
  },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    flexBasis: '30%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 6,
    paddingTop: 16,
    paddingBottom: 12,
    borderWidth: 1,
    borderRadius: 20,
  },
  dashed: { borderStyle: 'dashed' },
  tileText: { fontSize: mS(14), lineHeight: mS(19), fontWeight: '600' },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 24, padding: 14, borderRadius: 18 },
  tipText: { flex: 1, fontSize: mS(13), lineHeight: mS(19) },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  menu: { width: 48, height: 48, marginRight: -12, alignItems: 'center', justifyContent: 'center' },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 10 },
  sectionTitle: { fontSize: mS(17), lineHeight: mS(23), fontWeight: '700', letterSpacing: -0.2 },
  detail: { fontSize: mS(13), lineHeight: mS(18) },
  list: { borderWidth: 1, borderRadius: 20 },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 14 },
  above: { borderTopWidth: 1 },
  rowMain: { flex: 1, minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14 },
  rowTitle: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '600' },
  save: { minWidth: 56, minHeight: 48, marginRight: -8, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontSize: mS(14), fontWeight: '700' },
  sheetAddress: { marginTop: -6, marginBottom: 8 },
  action: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 14 },
  actionText: { fontSize: mS(16), fontWeight: '600' },
});

export default Favourites;
