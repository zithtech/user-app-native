import React, { useEffect, useMemo, useState } from 'react';
import { Keyboard, Platform, ScrollView, SectionList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { CarModel, INDIAN_CAR_DATABASE } from '../../../constant/cars';
import { FuelType, TransmissionType, VehicleType } from '../../../enums/trip.enum';
import { mS, SCREEN_HEIGHT } from '../../../lib/responsive';
import { formatPlate } from '../../../utils/booking';
import { FONT_CAP, PrimaryButton } from '../../Auth/AuthUI';
import { useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';
import { Sheet } from '../../NavBarMenu/ProfileScreen/ProfileSheets';
import { Choice, Segments } from './BookingUI';
import { CarShape } from './CarShape';

const SAVED_VEHICLE_STORAGE_KEY = '@t2drive_user_vehicle';
const CUSTOM_BRAND = 'Custom Entry';

export type CarView = 'list' | 'details' | null;

const BODY_TYPES: Choice<VehicleType>[] = [
  { label: 'Hatchback', value: VehicleType.HATCHBACK, icon: 'car-hatchback' },
  { label: 'Sedan', value: VehicleType.SEDAN, icon: 'car-side' },
  { label: 'SUV', value: VehicleType.SUV, icon: 'car-estate' },
  { label: 'MUV', value: VehicleType.MUV, icon: 'van-passenger' },
  { label: 'Luxury', value: VehicleType.LUXURY, icon: 'diamond-stone' },
];

const GEARBOXES: Choice<TransmissionType>[] = [
  { label: 'Manual', value: TransmissionType.MANUAL, icon: 'car-shift-pattern' },
  { label: 'Automatic', value: TransmissionType.AUTOMATIC, icon: 'alpha-a-circle-outline' },
  { label: 'Semi-auto', value: TransmissionType.SEMI_AUTOMATIC, icon: 'car-cog' },
];

const FUELS: Choice<FuelType>[] = [
  { label: 'Petrol', value: FuelType.PETROL, icon: 'gas-station' },
  { label: 'Diesel', value: FuelType.DIESEL, icon: 'fuel' },
  { label: 'CNG', value: FuelType.CNG, icon: 'gas-cylinder' },
  { label: 'EV', value: FuelType.ELECTRIC, icon: 'lightning-bolt' },
  { label: 'Hybrid', value: FuelType.HYBRID, icon: 'leaf' },
];

const labelOf = <T,>(choices: Choice<T>[], value: T) =>
  choices.find(choice => String(choice.value).toLowerCase() === String(value).toLowerCase())?.label;

const carName = (car: CarModel) => (car.brand === CUSTOM_BRAND ? car.model : `${car.brand} ${car.model}`);

interface CarPickerProps {
  car: CarModel | null;
  transmission: TransmissionType;
  fuelType: FuelType;
  vehicleNumber: string;
  vehicleType: VehicleType;
  /** Which sheet is open. */
  view: CarView;
  onView: (view: CarView) => void;
  onSelect: (car: CarModel, transmission: TransmissionType, fuelType: FuelType, vehicleNumber: string, vehicleType: VehicleType) => void;
}

const SearchableCarPicker: React.FC<CarPickerProps> = ({
  car,
  transmission,
  fuelType,
  vehicleNumber,
  vehicleType,
  view,
  onView,
  onSelect,
}) => {
  const { palette } = useHomePalette();
  const [search, setSearch] = useState('');
  const [keyboard, setKeyboard] = useState(0);

  // The car booked with last time.
  useEffect(() => {
    if (car) return;
    AsyncStorage.getItem(SAVED_VEHICLE_STORAGE_KEY)
      .then(raw => {
        const saved = raw && JSON.parse(raw);
        if (!saved?.brand || !saved?.model) return;
        const type = saved.type || VehicleType.SEDAN;
        onSelect(
          { brand: saved.brand, model: saved.model, type },
          saved.transmission || TransmissionType.MANUAL,
          saved.fuelType || FuelType.PETROL,
          saved.vehicleNumber || '',
          type,
        );
      })
      .catch(() => {});
    // Only when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const shown = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', event => setKeyboard(event.endCoordinates.height));
    const hidden = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboard(0));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  const sections = useMemo(() => {
    const words = search.trim().toLowerCase().split(/\s+/);
    const found = Object.entries(INDIAN_CAR_DATABASE)
      .map(([brand, models]) => ({
        title: brand,
        data: models
          .filter(({ model }) => words.every(word => `${brand} ${model}`.toLowerCase().includes(word)))
          .map(({ model, type }): CarModel => ({ brand, model, type })),
      }))
      .filter(section => section.data.length > 0);
    if (search.trim()) {
      found.push({ title: 'Not in the list?', data: [{ brand: CUSTOM_BRAND, model: search.trim(), type: VehicleType.CAR }] });
    }
    return found;
  }, [search]);

  const change = (
    next: Partial<{ car: CarModel; transmission: TransmissionType; fuelType: FuelType; vehicleNumber: string; vehicleType: VehicleType }>,
  ) => {
    const now = { car, transmission, fuelType, vehicleNumber, vehicleType, ...next };
    if (!now.car) return;
    const chosen = { ...now.car, type: now.vehicleType };
    onSelect(chosen, now.transmission, now.fuelType, now.vehicleNumber, now.vehicleType);
    AsyncStorage.setItem(
      SAVED_VEHICLE_STORAGE_KEY,
      JSON.stringify({ ...chosen, transmission: now.transmission, fuelType: now.fuelType, vehicleNumber: now.vehicleNumber }),
    ).catch(() => {});
  };

  const choose = (next: CarModel) => {
    // A number plate belongs to one car.
    const sameCar = car?.brand === next.brand && car?.model === next.model;
    change({ car: next, vehicleType: next.type, vehicleNumber: sameCar ? vehicleNumber : '' });
    setSearch('');
    Keyboard.dismiss();
    onView('details');
  };

  const close = () => {
    const plate = formatPlate(vehicleNumber);
    if (plate !== vehicleNumber) change({ vehicleNumber: plate });
    setSearch('');
    onView(null);
  };

  const heading = (text: string, extra?: string) => (
    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.label, { color: palette.heading }]}>
      {text}
      {extra && <Text style={[styles.optional, { color: palette.body }]}>{`  ${extra}`}</Text>}
    </Text>
  );

  const iconOf = <T,>(choices: Choice<T>[], value: T) =>
    choices.find(choice => String(choice.value).toLowerCase() === String(value).toLowerCase())?.icon;
  // The drawing already shows the body type.
  const traits = [
    { label: labelOf(GEARBOXES, transmission), icon: iconOf(GEARBOXES, transmission) },
    { label: labelOf(FUELS, fuelType), icon: iconOf(FUELS, fuelType) },
  ].filter(trait => trait.label);
  const spoken = car && [carName(car), labelOf(BODY_TYPES, vehicleType), ...traits.map(trait => trait.label), vehicleNumber].filter(Boolean).join(', ');
  const sheetHeight = SCREEN_HEIGHT * 0.74 - keyboard;

  return (
    <>
      <TouchableOpacity
        style={[styles.card, { backgroundColor: palette.surface, borderColor: car ? palette.line : palette.link }, !car && styles.cardEmpty]}
        onPress={() => onView(car ? 'details' : 'list')}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={car ? `Your car: ${spoken}. Change` : 'Add your car'}
      >
        <CarShape type={vehicleType} width={88} />
        <View style={styles.words}>
          <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.name, { color: car ? palette.heading : palette.link }]}>
            {car ? carName(car) : 'Add your car'}
          </Text>
          {car ? (
            <View style={styles.traits}>
              {traits.map(({ label, icon }) => (
                <View key={label} style={styles.trait}>
                  <MaterialCommunityIcons name={icon || 'car-side'} size={mS(16)} color={palette.body} />
                  <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={[styles.detail, { color: palette.body }]}>
                    {label}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.detail, { color: palette.body }]}>
              We match a driver to your car
            </Text>
          )}
          {!!car && !!vehicleNumber && (
            <View style={[styles.plateSmall, styles.left]}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={styles.plateSmallText}>
                {vehicleNumber}
              </Text>
            </View>
          )}
        </View>
        <MaterialCommunityIcons name={car ? 'pencil-outline' : 'plus-circle'} size={mS(car ? 22 : 28)} color={palette.link} />
      </TouchableOpacity>

      {view === 'list' && (
        <Sheet title="Choose your car" onClose={close}>
          <View style={[styles.search, { backgroundColor: palette.surface, borderColor: palette.fieldBorder }]}>
            <MaterialCommunityIcons name="magnify" size={mS(22)} color={palette.link} />
            <TextInput
              style={[styles.searchInput, { color: palette.heading }]}
              placeholder="Search, like Creta or Swift"
              placeholderTextColor={palette.placeholder}
              maxFontSizeMultiplier={FONT_CAP}
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
              accessibilityLabel="Search for your car"
            />
            {!!search && (
              <TouchableOpacity style={styles.clear} onPress={() => setSearch('')} accessibilityRole="button" accessibilityLabel="Clear search">
                <MaterialCommunityIcons name="close-circle" size={mS(20)} color={palette.body} />
              </TouchableOpacity>
            )}
          </View>
          <SectionList
            style={{ height: Math.max(180, sheetHeight - 70), marginBottom: keyboard }}
            sections={sections}
            keyExtractor={item => item.brand + item.model}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            stickySectionHeadersEnabled={false}
            initialNumToRender={14}
            renderSectionHeader={({ section }) => (
              <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.brand, { color: palette.body }]}>
                {section.title}
              </Text>
            )}
            renderItem={({ item, index, section }) => {
              const custom = item.brand === CUSTOM_BRAND;
              const body = BODY_TYPES.find(type => type.value === item.type);
              const selected = car?.brand === item.brand && car?.model === item.model;
              return (
                <TouchableOpacity
                  style={[
                    styles.item,
                    { backgroundColor: selected ? palette.tint : palette.surface, borderColor: palette.line },
                    index === 0 && styles.first,
                    index === section.data.length - 1 && styles.last,
                  ]}
                  onPress={() => choose(item)}
                  activeOpacity={0.6}
                  accessibilityRole="button"
                >
                  <MaterialCommunityIcons name={custom ? 'plus-circle-outline' : body?.icon || 'car-side'} size={mS(22)} color={palette.link} />
                  <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.itemName, { color: palette.heading }]}>
                    {custom ? `Use “${item.model}”` : item.model}
                  </Text>
                  {!custom && (
                    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
                      {body?.label}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            }}
          />
        </Sheet>
      )}

      {view === 'details' && car && (
        <Sheet title="Your car" onClose={close}>
          <ScrollView
            style={[styles.details, { maxHeight: Math.max(200, sheetHeight - 60) }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.chosen}>
              <CarShape type={vehicleType} width={86} />
              <View style={styles.words}>
                <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={2} style={[styles.chosenName, { color: palette.heading }]}>
                  {carName(car)}
                </Text>
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
                  {labelOf(BODY_TYPES, vehicleType) || 'Car'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.change}
                onPress={() => onView('list')}
                activeOpacity={0.6}
                accessibilityRole="button"
                accessibilityLabel={`${carName(car)}. Choose another car`}
              >
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.changeText, { color: palette.link }]}>
                  Change
                </Text>
              </TouchableOpacity>
            </View>
            {heading('Gearbox')}
            <Segments choices={GEARBOXES} value={transmission} onChange={value => change({ transmission: value })} />
            {heading('Fuel')}
            <Segments choices={FUELS} value={fuelType} onChange={value => change({ fuelType: value })} />
            {/* Known for every car on the list. */}
            {car.brand === CUSTOM_BRAND && (
              <>
                {heading('Body type')}
                <Segments choices={BODY_TYPES} value={vehicleType} onChange={value => change({ vehicleType: value })} />
              </>
            )}
            {heading('Number plate', 'Optional')}
            <View style={[styles.plate, { backgroundColor: palette.surface, borderColor: palette.fieldBorder }]}>
              <MaterialCommunityIcons name="card-text-outline" size={mS(20)} color={palette.body} />
              <TextInput
                style={[styles.plateInput, { color: palette.heading }]}
                placeholder="TN 01 AB 1234"
                placeholderTextColor={palette.placeholder}
                maxFontSizeMultiplier={FONT_CAP}
                value={vehicleNumber}
                onChangeText={text => change({ vehicleNumber: text.toUpperCase() })}
                onBlur={() => change({ vehicleNumber: formatPlate(vehicleNumber) })}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={16}
                accessibilityLabel="Number plate, optional"
              />
            </View>
          </ScrollView>
          <View style={{ paddingBottom: keyboard }}>
            <PrimaryButton title="Done" onPress={close} />
          </View>
        </Sheet>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  card: { minHeight: 80, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderStyle: 'solid', borderRadius: 20 },
  cardEmpty: { borderWidth: 1.5, borderStyle: 'dashed' },
  words: { flex: 1 },
  name: { fontSize: mS(16), lineHeight: mS(22), fontWeight: '700' },
  detail: { fontSize: mS(13), lineHeight: mS(18) },
  plateSmall: { marginTop: 4, paddingHorizontal: 8, paddingVertical: 1, borderRadius: 6, borderWidth: 1, borderColor: '#94A3B8', backgroundColor: '#FFFFFF' },
  left: { alignSelf: 'flex-start' },
  plateSmallText: { color: '#0F172A', fontSize: mS(12), lineHeight: mS(17), fontWeight: '800', letterSpacing: 0.8 },
  traits: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 3 },
  trait: { flexDirection: 'row', alignItems: 'center', gap: 5 },

  search: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 14, borderWidth: 1, borderRadius: 18 },
  searchInput: { flex: 1, minHeight: 50, paddingVertical: 0, fontSize: mS(16) },
  clear: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  brand: { marginTop: 14, marginBottom: 6, marginLeft: 4, fontSize: mS(13), lineHeight: mS(18), fontWeight: '600' },
  item: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, borderWidth: 1, borderTopWidth: 0 },
  itemName: { flex: 1, fontSize: mS(15), lineHeight: mS(20), fontWeight: '600' },
  first: { borderTopWidth: 1, borderTopLeftRadius: 18, borderTopRightRadius: 18 },
  last: { borderBottomLeftRadius: 18, borderBottomRightRadius: 18 },

  details: { flexGrow: 0, marginBottom: 20 },
  label: { marginTop: 20, marginBottom: 8, fontSize: mS(14), lineHeight: mS(19), fontWeight: '600' },
  chosen: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  chosenName: { fontSize: mS(17), lineHeight: mS(23), fontWeight: '700' },
  change: { minHeight: 48, justifyContent: 'center', paddingLeft: 12 },
  changeText: { fontSize: mS(14), lineHeight: mS(19), fontWeight: '700' },
  plate: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, borderWidth: 1, borderRadius: 16 },
  plateInput: { flex: 1, minHeight: 52, paddingVertical: 0, paddingRight: 14, fontSize: mS(16), fontWeight: '600', letterSpacing: 1 },
  optional: { fontSize: mS(13), fontWeight: '400' },
});

export default SearchableCarPicker;
