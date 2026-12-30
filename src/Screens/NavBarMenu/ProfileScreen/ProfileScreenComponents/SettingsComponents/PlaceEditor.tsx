import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useLocation } from '../../../../../hooks/useLocation';
import { mS } from '../../../../../lib/responsive';
import { locatePlace, newSearchSession, PlaceResult, searchPlaces } from '../../../../../service/placeSearch';
import { SavedLocation } from '../../../../../service/utils/storage';
import { COMMON_NAMES, placeProblem, placeTitle } from '../../../../../utils/places';
import { AuthField, FONT_CAP, PrimaryButton } from '../../../../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../../../../HomeScreen/HomeScreenComponents/HomeUI';

const NAMES = ['Home', 'Work', ...COMMON_NAMES];

export interface PlaceEdit {
  /** Skips the search: the customer is only naming this place. */
  place?: SavedLocation;
  /** Skips the naming: the customer is only choosing where this is. */
  title?: string;
  /** The saved entry this takes the place of. */
  replacing?: SavedLocation;
}

interface PlaceEditorProps {
  edit: PlaceEdit;
  places: SavedLocation[];
  recents: SavedLocation[];
  saving: boolean;
  onSave: (place: SavedLocation, title: string, replacing?: SavedLocation) => void;
  onClose: () => void;
}

const Row: React.FC<{ icon: string; title: string; detail?: string; busy?: boolean; disabled?: boolean; onPress: () => void }> = ({
  icon,
  title,
  detail,
  busy,
  disabled,
  onPress,
}) => {
  const { palette } = useHomePalette();
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} disabled={disabled} activeOpacity={0.6} accessibilityRole="button">
      <View style={[styles.rowIcon, { backgroundColor: palette.tint }]}>
        {busy ? (
          <ActivityIndicator size="small" color={palette.link} />
        ) : (
          <MaterialCommunityIcons name={icon} size={mS(20)} color={palette.link} />
        )}
      </View>
      <View style={styles.flex}>
        <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.rowTitle, { color: palette.heading }]}>
          {title}
        </Text>
        {!!detail && (
          <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.detail, { color: palette.body }]}>
            {detail}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

/** Find a place, then name it. Fills the page rather than a sheet so the keyboard never covers it. */
export const PlaceEditor: React.FC<PlaceEditorProps> = ({ edit, places, recents, saving, onSave, onClose }) => {
  const insets = useSafeAreaInsets();
  const { palette } = useHomePalette();
  const { getCurrentLocation, getAddressFromCoords } = useLocation();

  const [place, setPlace] = useState(edit.place ?? null);
  const [title, setTitle] = useState(edit.title ?? (edit.replacing ? placeTitle(edit.replacing) : ''));
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [locating, setLocating] = useState<string | null>(null);
  const session = useRef(newSearchSession());
  const text = query.trim();

  const back = () => {
    if (saving) return;
    if (place && !edit.place) {
      setPlace(null);
      setProblem(null);
    } else {
      onClose();
    }
  };

  const backRef = useRef(back);
  backRef.current = back;
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      backRef.current();
      return true;
    });
    return () => listener.remove();
  }, []);

  useEffect(() => {
    setProblem(null);
    if (text.length < 3) {
      setResults(null);
      return;
    }
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const found = await searchPlaces(text, session.current);
        if (current) setResults(found);
      } catch {
        if (current) setProblem('Search isn’t working right now. Check your internet connection.');
      }
    }, 350);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [text]);

  const save = (chosen: SavedLocation, name: string) => {
    const issue = placeProblem(places, chosen, name, edit.replacing);
    setProblem(issue);
    if (!issue) onSave(chosen, name, edit.replacing);
  };

  const choose = (chosen: SavedLocation) => {
    Keyboard.dismiss();
    if (edit.title) {
      save(chosen, edit.title);
      return;
    }
    setProblem(null);
    setPlace(chosen);
  };

  const chooseResult = async (result: PlaceResult) => {
    setLocating(result.id);
    try {
      const found = await locatePlace(result, session.current);
      session.current = newSearchSession();
      choose(found);
    } catch {
      setProblem('We couldn’t find that place on the map. Please try again.');
    } finally {
      setLocating(null);
    }
  };

  const chooseCurrent = async () => {
    setLocating('here');
    setProblem(null);
    try {
      const { coords } = await getCurrentLocation();
      const found = await getAddressFromCoords(coords.latitude, coords.longitude);
      if (!found) throw new Error('No address');
      choose({
        id: `${coords.latitude}-${coords.longitude}`,
        name: found.area || found.city || found.formatted,
        address: found.formatted,
        lat: coords.latitude,
        lng: coords.longitude,
      });
    } catch (error) {
      setProblem(
        error === 'Permission denied'
          ? 'Allow location for T2Drive in your phone’s settings, or search instead.'
          : 'We couldn’t find where you are. Search for the address instead.',
      );
    } finally {
      setLocating(null);
    }
  };

  let heading = 'Add a place';
  if (place) heading = edit.replacing ? 'Rename place' : 'Name this place';
  else if (edit.title) heading = `${edit.replacing ? 'Change' : 'Add'} ${edit.title}`;

  const names = NAMES.filter(name => !places.some(item => placeTitle(item).toLowerCase() === name.toLowerCase()));
  const busy = saving || !!locating;

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: palette.background, paddingTop: insets.top }]}>
      <View style={[styles.fit, styles.header]}>
        <TouchableOpacity style={styles.back} onPress={back} accessibilityRole="button" accessibilityLabel="Go back">
          <MaterialCommunityIcons name="arrow-left" size={mS(24)} color={palette.heading} />
        </TouchableOpacity>
        <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.heading, { color: palette.heading }]}>
          {heading}
        </Text>
        {saving && !place && <ActivityIndicator color={palette.link} />}
      </View>

      {place ? (
        <ScrollView keyboardShouldPersistTaps="handled" style={styles.fit} contentContainerStyle={styles.content}>
          <View style={[styles.chosen, { backgroundColor: palette.tint }]}>
            <MaterialCommunityIcons name="map-marker" size={mS(24)} color={palette.link} />
            <View style={styles.flex}>
              <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.rowTitle, { color: palette.heading }]}>
                {place.name}
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={2} style={[styles.detail, { color: palette.body }]}>
                {place.address}
              </Text>
            </View>
          </View>
          <AuthField
            label="Name"
            placeholder="Such as Gym or Grandma’s house"
            value={title}
            onChangeText={value => {
              setTitle(value);
              setProblem(null);
            }}
            maxLength={30}
            autoCapitalize="sentences"
            returnKeyType="done"
            error={problem}
          />
          <View style={styles.names}>
            {names.map(name => {
              const selected = title.trim().toLowerCase() === name.toLowerCase();
              return (
                <TouchableOpacity
                  key={name}
                  style={[
                    styles.name,
                    { backgroundColor: palette.surface, borderColor: palette.line },
                    selected && { backgroundColor: palette.tint, borderColor: palette.link },
                  ]}
                  onPress={() => {
                    setTitle(name);
                    setProblem(null);
                  }}
                  hitSlop={{ top: 4, bottom: 4 }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.nameText, { color: selected ? palette.link : palette.body }]}>
                    {name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <PrimaryButton title="Save place" onPress={() => save(place, title)} loading={saving} />
        </ScrollView>
      ) : (
        <>
          <View style={[styles.fit, styles.searchBox]}>
            <View style={[styles.search, { backgroundColor: palette.field, borderColor: palette.link }]}>
              <MaterialCommunityIcons name="magnify" size={mS(22)} color={palette.placeholder} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search for an address or place"
                placeholderTextColor={palette.placeholder}
                maxFontSizeMultiplier={FONT_CAP}
                accessibilityLabel="Search for an address or place"
                autoFocus
                autoCorrect={false}
                returnKeyType="search"
                style={[styles.input, { color: palette.heading }]}
              />
              {!!query && (
                <TouchableOpacity style={styles.clear} onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search">
                  <MaterialCommunityIcons name="close-circle" size={mS(18)} color={palette.placeholder} />
                </TouchableOpacity>
              )}
            </View>
            {!!problem && (
              <Text maxFontSizeMultiplier={FONT_CAP} accessibilityLiveRegion="polite" style={[styles.problem, { color: palette.error }]}>
                {problem}
              </Text>
            )}
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" style={styles.fit} contentContainerStyle={styles.content}>
            {results ? (
              <>
                {results.map(result => (
                  <Row
                    key={result.id}
                    icon="map-marker-outline"
                    title={result.name}
                    detail={result.area}
                    busy={locating === result.id}
                    disabled={busy}
                    onPress={() => chooseResult(result)}
                  />
                ))}
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.credit, { color: palette.body }]}>
                  {results.length ? 'Powered by Google' : `Nothing found for “${text}”. Try a nearby landmark.`}
                </Text>
              </>
            ) : (
              <>
                <Row
                  icon="crosshairs-gps"
                  title="Use my current location"
                  busy={locating === 'here'}
                  disabled={busy}
                  onPress={chooseCurrent}
                />
                {recents.length > 0 && (
                  <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.group, { color: palette.heading }]}>
                    Recent
                  </Text>
                )}
                {recents.map(item => (
                  <Row
                    key={item.id}
                    icon="history"
                    title={placeTitle(item)}
                    detail={item.address}
                    disabled={busy}
                    onPress={() => choose(item)}
                  />
                ))}
              </>
            )}
          </ScrollView>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  fit: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: GUTTER },
  back: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  heading: { flex: 1, fontSize: mS(20), lineHeight: mS(27), fontWeight: '800', letterSpacing: -0.4 },
  content: { paddingHorizontal: GUTTER, paddingBottom: 32 },
  searchBox: { paddingHorizontal: GUTTER, paddingTop: 4, paddingBottom: 10 },
  search: { minHeight: 54, flexDirection: 'row', alignItems: 'center', paddingLeft: 14, borderWidth: 1.5, borderRadius: 16 },
  input: { flex: 1, minHeight: 52, marginLeft: 8, paddingVertical: 0, fontSize: mS(16) },
  clear: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  problem: { marginTop: 8, fontSize: mS(13), lineHeight: mS(18) },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '600' },
  detail: { fontSize: mS(13), lineHeight: mS(18) },
  group: { marginTop: 14, marginBottom: 4, fontSize: mS(15), lineHeight: mS(21), fontWeight: '700' },
  credit: { marginTop: 12, textAlign: 'center', fontSize: mS(13), lineHeight: mS(18) },
  chosen: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4, marginBottom: 20, padding: 14, borderRadius: 18 },
  names: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: -6, marginBottom: 22 },
  name: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 16, borderWidth: 1, borderRadius: 20 },
  nameText: { fontSize: mS(14), fontWeight: '600' },
});
