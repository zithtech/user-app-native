import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Config from 'react-native-config';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Coordinates, PickupStatus } from '../../../hooks/usePickupLocation';
import { hS, mS, SCREEN_HEIGHT } from '../../../lib/responsive';
import { FONT_CAP } from '../../Auth/AuthUI';
import { GUTTER, Section, useHomePalette } from './HomeUI';

interface Category {
  name: string;
  icon: string;
  color: string;
  types: string[];
  /** Best known first, for when the nearest one isn't what people mean. */
  popularFirst?: boolean;
}

const CATEGORIES: Category[] = [
  { name: 'Spiritual', icon: 'hands-pray', color: '#10B981', types: ['church', 'hindu_temple', 'mosque'] },
  { name: 'Airport', icon: 'airplane', color: '#3B82F6', types: ['airport'], popularFirst: true },
  { name: 'Beaches', icon: 'beach', color: '#F59E0B', types: ['beach'] },
  { name: 'Shopping', icon: 'shopping', color: '#EC4899', types: ['shopping_mall'] },
  { name: 'Tech parks', icon: 'office-building', color: '#6366F1', types: ['corporate_office'] },
  { name: 'Dining', icon: 'silverware-fork-knife', color: '#F43F5E', types: ['restaurant', 'cafe'] },
  { name: 'Parks', icon: 'pine-tree', color: '#65A30D', types: ['park'] },
  { name: 'Museums', icon: 'bank', color: '#8B5CF6', types: ['museum'] },
  { name: 'Heritage', icon: 'pillar', color: '#D97706', types: ['historical_landmark', 'monument'] },
];

const TILE = 52;
/** Leaves a sixth tile peeking in, so it's clear the row scrolls. */
const TILE_WIDTH = Math.max(hS(66), 68);

export interface Place {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  km: number;
}

const distanceKm = (from: Coordinates, lat: number, lng: number) => {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat - from.latitude) * rad) / 2) ** 2 +
    Math.cos(from.latitude * rad) *
      Math.cos(lat * rad) *
      Math.sin(((lng - from.longitude) * rad) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const findPlaces = async ({ types, popularFirst }: Category, from: Coordinates): Promise<Place[]> => {
  const response = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': Config.GOOGLE_API_KEY ?? '',
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location',
    },
    body: JSON.stringify({
      includedTypes: types,
      maxResultCount: 15,
      // Airports and beaches are rarely within 5 km.
      locationRestriction: { circle: { center: from, radius: 30000 } },
      rankPreference: popularFirst ? 'POPULARITY' : 'DISTANCE',
    }),
  });
  if (!response.ok) throw new Error(`Places search failed (${response.status})`);
  const { places = [] } = await response.json();
  // Google can list the same place twice.
  const unique = new Map(places.map((place: any) => [place.id, place]));
  return [...unique.values()]
    .filter((place: any) => place.location)
    .map((place: any) => ({
      id: place.id,
      name: place.displayName?.text || 'Unnamed place',
      address: place.formattedAddress || '',
      lat: place.location.latitude,
      lng: place.location.longitude,
      km: distanceKm(from, place.location.latitude, place.location.longitude),
    }));
};

interface NearbyPlacesProps {
  coords: Coordinates | null;
  status: PickupStatus;
  onLocate: () => void;
  onSelect: (place: Place) => void;
}

export const NearbyPlaces: React.FC<NearbyPlacesProps> = ({ coords, status, onLocate, onSelect }) => {
  const { isDark, palette } = useHomePalette();
  const insets = useSafeAreaInsets();
  const [category, setCategory] = useState<Category | null>(null);
  const [visible, setVisible] = useState(false);
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState('');

  const noLocation = !coords && status !== 'locating';
  const failed = loadFailed || noLocation;

  // Opened while still finding the location? This runs again once it arrives.
  useEffect(() => {
    if (!visible || !category || !coords) return;
    let current = true;
    setPlaces(null);
    setLoadFailed(false);
    findPlaces(category, coords).then(
      found => current && setPlaces(found),
      () => current && setLoadFailed(true),
    );
    return () => {
      current = false;
    };
  }, [visible, category, coords, attempt]);

  const open = (next: Category) => {
    if (noLocation) return onLocate();
    setPlaces(null);
    setFilter('');
    setCategory(next);
    setVisible(true);
  };

  const retry = () => (noLocation ? onLocate() : setAttempt(count => count + 1));
  const close = () => setVisible(false);

  const query = filter.trim().toLowerCase();
  const shown = places?.filter(place => `${place.name} ${place.address}`.toLowerCase().includes(query));
  const label = category?.name.toLowerCase();

  return (
    <Section title="Places near you">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {CATEGORIES.map(item => (
          <TouchableOpacity
            key={item.name}
            style={styles.category}
            onPress={() => open(item)}
            activeOpacity={0.7}
            accessibilityRole="button"
          >
            <View style={[styles.tile, { backgroundColor: item.color + (isDark ? '33' : '1F') }]}>
              <MaterialCommunityIcons name={item.icon} size={mS(24)} color={item.color} />
            </View>
            <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={[styles.name, { color: palette.heading }]}>
              {item.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Modal
        visible={visible}
        animationType="slide"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={close}
      >
        <View style={styles.backdrop}>
          <TouchableOpacity style={styles.dismiss} onPress={close} accessibilityLabel="Close" />
          <View style={[styles.sheet, { backgroundColor: isDark ? palette.surface : palette.background }]}>
            <View style={styles.sheetHeader}>
              <Text
                accessibilityRole="header"
                maxFontSizeMultiplier={FONT_CAP}
                style={[styles.sheetTitle, { color: palette.heading }]}
              >
                {category?.name} near you
              </Text>
              <TouchableOpacity style={styles.close} onPress={close} accessibilityRole="button" accessibilityLabel="Close">
                <MaterialCommunityIcons name="close" size={24} color={palette.body} />
              </TouchableOpacity>
            </View>

            {!!places?.length && (
              <View style={[styles.search, { backgroundColor: palette.field, borderColor: palette.fieldBorder }]}>
                <MaterialCommunityIcons name="magnify" size={22} color={palette.body} />
                <TextInput
                  style={[styles.input, { color: palette.heading }]}
                  maxFontSizeMultiplier={FONT_CAP}
                  placeholder={`Search ${label}`}
                  placeholderTextColor={palette.placeholder}
                  value={filter}
                  onChangeText={setFilter}
                />
              </View>
            )}

            {failed ? (
              <View style={styles.message}>
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.messageText, { color: palette.body }]}>
                  {noLocation
                    ? 'We need your location to find places near you.'
                    : "We couldn't load places. Check your connection and try again."}
                </Text>
                <TouchableOpacity style={styles.retry} onPress={retry} accessibilityRole="button">
                  <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.retryText, { color: palette.link }]}>
                    Try again
                  </Text>
                </TouchableOpacity>
              </View>
            ) : !shown ? (
              <ActivityIndicator size="large" color={palette.link} style={styles.message} />
            ) : (
              <FlatList
                data={shown}
                keyExtractor={place => place.id}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
                ListEmptyComponent={
                  <Text
                    maxFontSizeMultiplier={FONT_CAP}
                    style={[styles.message, styles.messageText, { color: palette.body }]}
                  >
                    {query ? `Nothing matches "${filter.trim()}".` : `No ${label} found within 30 km.`}
                  </Text>
                }
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.place, { borderBottomColor: palette.line }]}
                    onPress={() => {
                      close();
                      onSelect(item);
                    }}
                    accessibilityRole="button"
                  >
                    <View style={styles.placeText}>
                      <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.placeName, { color: palette.heading }]}>
                        {item.name}
                      </Text>
                      <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.placeAddress, { color: palette.body }]}>
                        {item.address}
                      </Text>
                    </View>
                    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.placeAddress, { color: palette.body }]}>
                      {item.km.toFixed(1)} km
                    </Text>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </Section>
  );
};

const styles = StyleSheet.create({
  // Tiles are centred in wider touch areas; pull the first one back to the margin.
  row: { paddingHorizontal: GUTTER - (TILE_WIDTH - TILE) / 2 },
  category: { width: TILE_WIDTH, alignItems: 'center', gap: 6 },
  tile: { width: TILE, height: TILE, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: mS(12), lineHeight: mS(16), fontWeight: '600', textAlign: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(2,8,19,0.55)', justifyContent: 'flex-end' },
  dismiss: { flex: 1 },
  sheet: { height: SCREEN_HEIGHT * 0.75, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 12 },
  sheetHeader: { minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingLeft: GUTTER, paddingRight: 8 },
  sheetTitle: { flex: 1, fontSize: mS(20), fontWeight: '700' },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  search: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: GUTTER,
    marginVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderRadius: 14,
  },
  input: { flex: 1, minHeight: 48, paddingVertical: 0, fontSize: mS(16) },
  message: { marginTop: 40, paddingHorizontal: 40, alignItems: 'center' },
  messageText: { fontSize: mS(15), lineHeight: mS(22), textAlign: 'center' },
  retry: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16 },
  retryText: { fontSize: mS(15), fontWeight: '700' },
  place: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: GUTTER,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  placeText: { flex: 1 },
  placeName: { fontSize: mS(15), lineHeight: mS(21), fontWeight: '600' },
  placeAddress: { fontSize: mS(13), lineHeight: mS(18) },
});
