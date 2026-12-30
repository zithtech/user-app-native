import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation } from '../../hooks/useLocation';
import { mS } from '../../lib/responsive';
import { RootState } from '../../redux/store';
import { updateUserStore } from '../../redux/userSlice';
import { findAddress, locatePlace, newSearchSession, PlaceResult, Point, searchPlaces } from '../../service/placeSearch';
import { useUpdateUserMutation } from '../../service/userApi';
import { SavedLocation, saveToRecents } from '../../service/utils/storage';
import { forServer, hasPosition, isSamePlace, PLACE_LIMIT, placeKind, placeTitle, restOfAddress, withPlace } from '../../utils/places';
import { saveProblem } from '../../utils/profileDetails';
import { FONT_CAP } from '../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';
import { PlaceEdit, PlaceEditor } from '../NavBarMenu/ProfileScreen/ProfileScreenComponents/SettingsComponents/PlaceEditor';
import OutstationMapModal, { DEFAULT_OUTSTATION_DESTINATIONS } from './OutstationMapModal';

const RECENT_LOCATIONS_KEY = '@recent_locations';

const KINDS = [
  { key: 'all', label: 'All', icon: 'star-four-points' },
  { key: 'hill-station', label: 'Hills', icon: 'image-filter-hdr' },
  { key: 'coastal', label: 'Beaches', icon: 'beach' },
  { key: 'heritage', label: 'Heritage', icon: 'castle' },
  { key: 'pilgrimage', label: 'Temples', icon: 'hands-pray' },
  { key: 'metro', label: 'Cities', icon: 'city' },
  { key: 'nature', label: 'Nature', icon: 'leaf' },
];

const PLACE_ICON = { home: 'home-outline', work: 'briefcase-outline', other: 'heart-outline' };

/** Searches people often make, ready to tap. */
const NEARBY = [
  { label: 'Airport', search: 'Airport', icon: 'airplane' },
  { label: 'Station', search: 'Railway station', icon: 'train' },
  { label: 'Bus stand', search: 'Bus stand', icon: 'bus' },
  { label: 'Mall', search: 'Shopping mall', icon: 'shopping-outline' },
  { label: 'Hospital', search: 'Hospital', icon: 'hospital-building' },
];

/** The best of every kind first, then the second best, so that no kind fills the top of the list. */
const MIXED_GETAWAYS = DEFAULT_OUTSTATION_DESTINATIONS.map((place, index, all) => ({
  place,
  rank: all.slice(0, index).filter(other => other.category === place.category).length,
}))
  .sort((a, b) => a.rank - b.rank)
  .map(({ place }) => place);
const GETAWAYS_SHOWN = 6;

interface LocationSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (location: string, address: string, lat: number, lng: number) => void;
  type: 'start' | 'destination';
  rideType?: string;
  /** The names chosen so far, shown as the route. */
  pickup?: string;
  destination?: string;
  /** Where the trip starts, so that nearby places are listed first. */
  near?: Point;
  /** Goes to the other end of the route. */
  onSwitch: () => void;
}

interface RowProps {
  icon: string;
  /** Stands out from the other rows. */
  strong?: boolean;
  title: string;
  detail?: string;
  busy?: boolean;
  disabled?: boolean;
  divided?: boolean;
  saved?: boolean;
  onPress: () => void;
  /** Leaves the heart out when missing. */
  onHeart?: () => void;
}

const Row: React.FC<RowProps> = ({ icon, strong, title, detail, busy, disabled, divided, saved, onPress, onHeart }) => {
  const { isDark, palette } = useHomePalette();
  return (
    <View style={styles.row}>
      {divided && <View style={[styles.divider, { backgroundColor: palette.line }]} />}
      <TouchableOpacity style={styles.rowMain} onPress={onPress} disabled={disabled} activeOpacity={0.6} accessibilityRole="button">
        <View style={[styles.circle, { backgroundColor: strong ? '#0066FF' : isDark ? '#FFFFFF14' : '#E8EDF4' }]}>
          {busy ? (
            <ActivityIndicator size="small" color={strong ? '#FFFFFF' : palette.link} />
          ) : (
            <MaterialCommunityIcons name={icon} size={mS(20)} color={strong ? '#FFFFFF' : palette.body} />
          )}
        </View>
        <View style={styles.flex}>
          <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.title, { color: palette.heading }]}>
            {title}
          </Text>
          {!!detail && (
            <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.detail, { color: palette.body }]}>
              {detail}
            </Text>
          )}
        </View>
      </TouchableOpacity>
      {onHeart && (
        <TouchableOpacity
          style={styles.heart}
          onPress={onHeart}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={saved ? `Remove ${title} from saved places` : `Save ${title}`}
        >
          <MaterialCommunityIcons name={saved ? 'heart' : 'heart-outline'} size={mS(20)} color={saved ? '#E11D48' : palette.placeholder} />
        </TouchableOpacity>
      )}
    </View>
  );
};

interface SearchProps extends Omit<LocationSearchModalProps, 'isOpen'> {
  /** What the phone's own Back button does. */
  backRef: React.RefObject<() => void>;
}

const Search: React.FC<SearchProps> = ({ onClose, onSelect, type, rideType, pickup: from, destination: to, near, onSwitch, backRef }) => {
  const insets = useSafeAreaInsets();
  const { isDark, palette } = useHomePalette();
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.userSlice.user);
  const [updateUser, { isLoading: saving }] = useUpdateUserMutation();
  const { getCurrentLocation, getAddressFromCoords } = useLocation();

  const pickup = type === 'start';
  const showGetaways = !pickup && !!rideType?.includes('OUTSTATION');

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [address, setAddress] = useState<SavedLocation | null>(null);
  const [searching, setSearching] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  /** The row that is being looked up. */
  const [busy, setBusy] = useState<string | null>(null);
  const [recents, setRecents] = useState<SavedLocation[]>([]);
  /** Saving a place: naming a found one, or finding Home or Work. */
  const [edit, setEdit] = useState<PlaceEdit | null>(null);
  const [kind, setKind] = useState('all');
  const [allShown, setAllShown] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const session = useRef(newSearchSession());
  const nearRef = useRef(near);
  nearRef.current = near;
  const text = query.trim();
  backRef.current = () => {
    if (!edit) onClose();
    else if (!saving) setEdit(null);
  };

  const places: SavedLocation[] = user?.favourite_places || [];
  const savedAs = (id: string, where: string) => places.find(place => isSamePlace(place, { id, address: where } as SavedLocation));

  useEffect(() => {
    AsyncStorage.getItem(RECENT_LOCATIONS_KEY)
      .then(data => data && setRecents(JSON.parse(data)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setProblem(null);
    setAddress(null);
    if (text.length < 2) {
      setResults(null);
      setSearching(false);
      return;
    }
    let current = true;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const found = await searchPlaces(text, session.current, nearRef.current);
        if (!current) return;
        setResults(found);
        if (found.length === 0 && text.length >= 5) {
          const exact = await findAddress(text);
          if (current) setAddress(exact);
        }
      } catch {
        if (current) setProblem('Search isn’t working right now. Check your internet connection.');
      } finally {
        if (current) setSearching(false);
      }
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [text]);

  const choose = (place: SavedLocation, remember = true) => {
    Keyboard.dismiss();
    if (remember) saveToRecents(place);
    onSelect(placeTitle(place), place.address, Number(place.lat), Number(place.lng));
    onClose();
  };

  /** Finds where a search result is, then hands it on. */
  const locate = async (result: PlaceResult, then: (place: SavedLocation) => void) => {
    setBusy(result.id);
    setProblem(null);
    try {
      const found = await locatePlace(result, session.current);
      session.current = newSearchSession();
      then(found);
    } catch {
      setProblem('We couldn’t find that place on the map. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const chooseSaved = (place: SavedLocation) => {
    if (hasPosition(place)) choose(place, false);
    else Alert.alert('Address needed', `Choose the address for ${placeTitle(place)} again in Saved places.`);
  };

  const chooseCurrent = async () => {
    setBusy('here');
    setProblem(null);
    try {
      const { coords } = await getCurrentLocation();
      const found = await getAddressFromCoords(coords.latitude, coords.longitude);
      if (!found) throw new Error('No address');
      onSelect('Current Location', found.formatted, coords.latitude, coords.longitude);
      onClose();
    } catch (error) {
      setProblem(
        error === 'Permission denied'
          ? 'Allow location for T2Drive in your phone’s settings, or search instead.'
          : 'We couldn’t find where you are. Search for the address instead.',
      );
    } finally {
      setBusy(null);
    }
  };

  const store = async (next: SavedLocation[]) => {
    try {
      const response = await updateUser({ id: user!.id, favourite_places: forServer(next) }).unwrap();
      if (!response?.success) throw response;
      dispatch(updateUserStore({ favourite_places: response.data.favourite_places }));
      setEdit(null);
    } catch (error) {
      Alert.alert('Not saved', saveProblem(error));
    }
  };

  const remove = (place: SavedLocation) =>
    Alert.alert('Remove place?', `${placeTitle(place)} will be removed from your saved places.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => store(places.filter(item => item.id !== place.id)) },
    ]);

  const startNaming = (place: SavedLocation) => {
    Keyboard.dismiss();
    setEdit({ place });
  };

  /** Runs `add` unless the place is already saved, in which case the heart removes it. */
  const heart = (saved: SavedLocation | undefined, add: () => void) => {
    if (saved) remove(saved);
    else if (places.length >= PLACE_LIMIT) {
      Alert.alert('Your list is full', `You can save up to ${PLACE_LIMIT} places. Remove one to add another.`);
    } else add();
  };

  const clearRecents = () => {
    setRecents([]);
    AsyncStorage.removeItem(RECENT_LOCATIONS_KEY).catch(() => {});
  };

  const heading = (title: string, action?: { label: string; icon?: string; onPress: () => void }) => (
    <View style={styles.heading}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.headingText, { color: palette.heading }]}>
        {title}
      </Text>
      {action && (
        <TouchableOpacity style={styles.action} onPress={action.onPress} accessibilityRole="button">
          {action.icon && <MaterialCommunityIcons name={action.icon} size={mS(18)} color={palette.link} />}
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.actionText, { color: palette.link }]}>
            {action.label}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const green = isDark ? '#34D399' : '#059669';
  const red = isDark ? '#F87171' : '#DC2626';
  // Home and Work come first, and can be added from here.
  const shortcuts = [
    ...(['home', 'work'] as const).map(key => ({ key, place: places.find(place => placeKind(place) === key) })),
    ...places.filter(place => placeKind(place) === 'other').map(place => ({ key: 'other' as const, place })),
  ];
  const getaways = MIXED_GETAWAYS.filter(place => kind === 'all' || place.category === kind);

  const field = (
    <View style={[styles.end, styles.search, { backgroundColor: palette.background, borderColor: palette.link }]}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={showGetaways ? 'Search for a city or address' : 'Search for a place or address'}
        placeholderTextColor={palette.placeholder}
        maxFontSizeMultiplier={FONT_CAP}
        accessibilityLabel={pickup ? 'Search for pickup' : 'Search for destination'}
        // The getaways below are worth seeing before the keyboard covers them.
        autoFocus={!showGetaways}
        autoCorrect={false}
        returnKeyType="search"
        style={[styles.input, { color: palette.heading }]}
      />
      {searching ? (
        <ActivityIndicator style={styles.clear} size="small" color={palette.link} />
      ) : (
        !!query && (
          <TouchableOpacity style={styles.clear} onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search">
            <MaterialCommunityIcons name="close-circle" size={mS(20)} color={palette.body} />
          </TouchableOpacity>
        )
      )}
    </View>
  );

  const otherEnd = (name: string | undefined, missing: string) => (
    <TouchableOpacity
      style={[styles.end, { backgroundColor: palette.background, borderColor: palette.background }]}
      onPress={onSwitch}
      disabled={!!busy}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`${pickup ? 'Destination' : 'Pickup'}: ${name || 'not chosen'}. Change`}
    >
      <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.endText, { color: name ? palette.heading : palette.placeholder }]}>
        {name || missing}
      </Text>
    </TouchableOpacity>
  );

  if (edit) {
    return (
      <PlaceEditor
        edit={edit}
        places={places}
        recents={edit.title ? recents.filter(hasPosition) : []}
        saving={saving}
        onSave={(place, title, replacing) => store(withPlace(places, place, title, replacing))}
        onClose={() => setEdit(null)}
      />
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      <View style={{ backgroundColor: palette.surface, paddingTop: insets.top }}>
        <View style={[styles.fit, styles.header]}>
          <TouchableOpacity style={styles.back} onPress={onClose} accessibilityRole="button" accessibilityLabel="Go back">
            <MaterialCommunityIcons name="arrow-left" size={mS(24)} color={palette.heading} />
          </TouchableOpacity>
          <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.headerTitle, { color: palette.heading }]}>
            {pickup ? 'Pickup from where?' : 'Where to?'}
          </Text>
        </View>
        <View style={[styles.fit, styles.routeFit]}>
          <View style={styles.rail}>
            <MaterialCommunityIcons name="circle-slice-8" size={mS(18)} color={green} />
            <View style={[styles.railLine, { backgroundColor: palette.fieldBorder }]} />
            <MaterialCommunityIcons name="map-marker" size={mS(20)} color={red} />
          </View>
          <View style={[styles.flex, styles.ends]}>
            {pickup ? field : otherEnd(from, 'Choose pickup')}
            {pickup ? otherEnd(to, 'Where to?') : field}
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.flex}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[styles.fit, styles.content, { paddingBottom: insets.bottom + 28 }]}
      >
        {!!problem && (
          <View style={[styles.problem, { backgroundColor: palette.error + (isDark ? '26' : '14') }]}>
            <MaterialCommunityIcons name="alert-circle-outline" size={mS(20)} color={palette.error} />
            <Text maxFontSizeMultiplier={FONT_CAP} accessibilityLiveRegion="polite" style={[styles.problemText, { color: palette.heading }]}>
              {problem}
            </Text>
          </View>
        )}

        {results ? (
          <>
            {results.length > 0 && (
              <View>
                {results.map((result, index) => {
                  const saved = savedAs(result.id, result.address);
                  return (
                    <Row
                      key={result.id}
                      icon="map-marker-outline"
                      title={result.name}
                      detail={restOfAddress(result.name, result.area)}
                      divided={index > 0}
                      busy={busy === result.id}
                      disabled={!!busy || saving}
                      saved={!!saved}
                      onPress={() => locate(result, choose)}
                      onHeart={() => heart(saved, () => locate(result, startNaming))}
                    />
                  );
                })}
              </View>
            )}
            {results.length === 0 && address && (
              <>
                {heading('Is this the address?')}
                <Row icon="map-marker-check-outline" title={address.name} detail={restOfAddress(address.name, address.address)} onPress={() => choose(address)} />
              </>
            )}
            {(results.length > 0 || (!searching && !address && !problem)) && (
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.credit, { color: palette.body }]}>
                {results.length ? 'Powered by Google' : `Nothing found for “${text}”. Try a nearby landmark.`}
              </Text>
            )}
          </>
        ) : (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.kinds}
              contentContainerStyle={styles.kindsContent}
              keyboardShouldPersistTaps="handled"
            >
              {shortcuts.map(({ key, place }) => {
                const title = place ? placeTitle(place) : key === 'home' ? 'Home' : 'Work';
                return (
                  <TouchableOpacity
                    key={place?.id || key}
                    style={[styles.kind, { backgroundColor: palette.surface, borderColor: palette.line }]}
                    onPress={() => (place ? chooseSaved(place) : heart(undefined, () => setEdit({ title })))}
                    disabled={!!busy || saving}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={place ? `Go to ${title}` : `Add ${title}`}
                  >
                    <MaterialCommunityIcons name={place ? PLACE_ICON[key] : 'plus'} size={mS(18)} color={palette.link} />
                    <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.kindText, { color: palette.heading }]}>
                      {place ? title : `Add ${title.toLowerCase()}`}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {pickup && (
              <Row
                icon="crosshairs-gps"
                strong
                title={busy === 'here' ? 'Finding you…' : 'Use my current location'}
                detail="The driver comes to where you are"
                busy={busy === 'here'}
                disabled={!!busy}
                onPress={chooseCurrent}
              />
            )}

            {recents.length > 0 && (
              <>
                {heading('Recent', { label: 'Clear', onPress: clearRecents })}
                {recents.map((place, index) => {
                  const saved = savedAs(place.id, place.address);
                  return (
                    <Row
                      key={place.id || index}
                      icon="clock-outline"
                      title={placeTitle(place)}
                      detail={restOfAddress(placeTitle(place), place.address)}
                      divided={index > 0}
                      disabled={saving}
                      saved={!!saved}
                      onPress={() => (hasPosition(place) ? choose(place) : setQuery(place.address))}
                      onHeart={hasPosition(place) || saved ? () => heart(saved, () => startNaming(place)) : undefined}
                    />
                  );
                })}
              </>
            )}

            {!showGetaways && (
              <>
                {heading('Quick search')}
                <View style={styles.nearby}>
                  {NEARBY.map(item => (
                    <TouchableOpacity
                      key={item.label}
                      style={styles.nearbyItem}
                      onPress={() => setQuery(item.search)}
                      activeOpacity={0.6}
                      accessibilityRole="button"
                      accessibilityLabel={`Search for ${item.search}`}
                    >
                      <View style={[styles.nearbyIcon, { backgroundColor: palette.surface, borderColor: palette.line }]}>
                        <MaterialCommunityIcons name={item.icon} size={mS(23)} color={palette.link} />
                      </View>
                      <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={[styles.nearbyText, { color: palette.heading }]}>
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {showGetaways && (
              <>
                {heading('Popular getaways', { label: 'See map', icon: 'map-search-outline', onPress: () => setMapOpen(true) })}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.filters}
                  contentContainerStyle={styles.kindsContent}
                  keyboardShouldPersistTaps="handled"
                >
                  {KINDS.map(item => {
                    const selected = item.key === kind;
                    return (
                      <TouchableOpacity
                        key={item.key}
                        style={[
                          styles.filter,
                          { backgroundColor: selected ? palette.tint : palette.surface, borderColor: selected ? palette.link : palette.line },
                        ]}
                        onPress={() => {
                          setKind(item.key);
                          setAllShown(false);
                        }}
                        activeOpacity={0.7}
                        accessibilityRole="tab"
                        accessibilityState={{ selected }}
                      >
                        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.kindText, { color: selected ? palette.link : palette.body }]}>
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
                {getaways.slice(0, allShown ? undefined : GETAWAYS_SHOWN).map((place, index) => {
                  const look = KINDS.find(item => item.key === place.category);
                  return (
                    <Row
                      key={place.id}
                      icon={look?.icon || 'map-marker-outline'}
                      title={place.name}
                      detail={place.state}
                      divided={index > 0}
                      disabled={!!busy || saving}
                      onPress={() =>
                        choose({
                          id: `outstation_${place.id}`,
                          name: place.name,
                          address: `${place.name}, ${place.state}, India`,
                          lat: place.lat,
                          lng: place.lng,
                        })
                      }
                    />
                  );
                })}
                {!allShown && getaways.length > GETAWAYS_SHOWN && (
                  <TouchableOpacity style={styles.more} onPress={() => setAllShown(true)} activeOpacity={0.6} accessibilityRole="button">
                    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.actionText, { color: palette.link }]}>
                      {`Show all ${getaways.length}`}
                    </Text>
                    <MaterialCommunityIcons name="chevron-down" size={mS(20)} color={palette.link} />
                  </TouchableOpacity>
                )}
              </>
            )}

          </>
        )}
      </ScrollView>

      {mapOpen && (
        <OutstationMapModal
          visible
          onClose={() => setMapOpen(false)}
          onSelectDestination={(name, where, lat, lng) => {
            setMapOpen(false);
            choose({ id: `outstation_${lat}_${lng}`, name, address: where, lat, lng });
          }}
        />
      )}
    </View>
  );
};

/** Choosing where a trip starts or ends. */
const LocationSearchModal: React.FC<LocationSearchModalProps> = ({ isOpen, ...props }) => {
  const { isDark } = useHomePalette();
  const backRef = useRef<() => void>(props.onClose);
  const [visible, setVisible] = useState(false);

  // On Android a modal copies the colour of the clock and battery as it opens, so it is set just before.
  useEffect(() => {
    if (!isOpen) return;
    const bar = StatusBar.pushStackEntry({ barStyle: isDark ? 'light-content' : 'dark-content', animated: false });
    const timer = setTimeout(() => setVisible(true), 50);
    return () => {
      clearTimeout(timer);
      setVisible(false);
      StatusBar.popStackEntry(bar);
    };
  }, [isOpen, isDark]);

  return (
    <Modal
      visible={isOpen && visible}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => backRef.current()}
    >
      {/* Each end of the route starts with a fresh search. */}
      {isOpen && <Search key={props.type} {...props} backRef={backRef} />}
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  fit: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: GUTTER },
  back: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: mS(22), lineHeight: mS(29), fontWeight: '800', letterSpacing: -0.5 },
  routeFit: { flexDirection: 'row', gap: 10, paddingHorizontal: GUTTER, paddingTop: 2, paddingBottom: 16 },
  rail: { width: 22, alignItems: 'center', paddingVertical: 15 },
  railLine: { flex: 1, width: 1.5, marginVertical: 4 },
  ends: { gap: 8 },
  end: { minHeight: 50, justifyContent: 'center', paddingLeft: 14, borderWidth: 1.5, borderRadius: 14 },
  endText: { paddingRight: 14, fontSize: mS(15), lineHeight: mS(21), fontWeight: '500' },
  search: { flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minHeight: 47, paddingVertical: 0, paddingHorizontal: 0, fontSize: mS(15), fontWeight: '500' },
  clear: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: GUTTER, paddingTop: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowMain: { flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingRight: 8, paddingVertical: 8 },
  circle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  divider: { position: 'absolute', top: 0, left: 52, right: 0, height: 1 },
  nearby: { flexDirection: 'row', justifyContent: 'space-between' },
  nearbyItem: { flex: 1, minHeight: 82, alignItems: 'center', gap: 6 },
  nearbyIcon: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  nearbyText: { fontSize: mS(12.5), lineHeight: mS(17), fontWeight: '500' },
  title: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  detail: { fontSize: mS(13), lineHeight: mS(18) },
  heart: { width: 48, height: 56, marginRight: -12, alignItems: 'center', justifyContent: 'center' },
  heading: { minHeight: 48, marginTop: 8, flexDirection: 'row', alignItems: 'center' },
  headingText: { flex: 1, fontSize: mS(16), lineHeight: mS(22), fontWeight: '700', letterSpacing: -0.2 },
  action: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 5, paddingLeft: 14 },
  actionText: { fontSize: mS(14), lineHeight: mS(19), fontWeight: '700' },
  problem: { minHeight: 48, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16 },
  problemText: { flex: 1, fontSize: mS(14), lineHeight: mS(20) },
  credit: { marginTop: 14, textAlign: 'center', fontSize: mS(13), lineHeight: mS(18) },
  kinds: { flexGrow: 0, marginHorizontal: -GUTTER, marginBottom: 12 },
  kindsContent: { gap: 8, paddingHorizontal: GUTTER },
  kind: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderWidth: 1, borderRadius: 24 },
  more: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  filters: { flexGrow: 0, marginHorizontal: -GUTTER, marginBottom: 4 },
  filter: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 18, borderWidth: 1, borderRadius: 24 },
  kindText: { fontSize: mS(14), lineHeight: mS(19), fontWeight: '600' },
});

export default LocationSearchModal;
