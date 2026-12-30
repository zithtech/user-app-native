import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import Config from 'react-native-config';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';
import CustomAlert from '../../Components/CustomAlert';
import { ALL_CARS, CarModel } from '../../constant/cars';
import {
  BookingType,
  FuelType,
  PaymentStatus,
  RideType,
  ServiceType,
  TransmissionType,
  TripStatus,
  VehicleType,
} from '../../enums/trip.enum';
import { useDirections } from '../../hooks/useDirections';
import { useLocation } from '../../hooks/useLocation';
import { mS } from '../../lib/responsive';
import { ContactScreen_Nav } from '../../Navigations/navigations';
import { RootState } from '../../redux/store';
import { loadRiders, saveRiders } from '../../service/utils/riders';
import { SavedLocation } from '../../service/utils/storage';
import { Trip } from '../../types/trip';
import {
  BookingStep,
  drivingMinutes,
  formatMinutes,
  hourChoices,
  hoursTooShort,
  isOutstation,
  joinDateTime,
  mustSchedule,
  nextStep,
} from '../../utils/booking';
import { hasPosition, placeTitle } from '../../utils/places';
import { firstName, mobileOf, Rider, withRider } from '../../utils/rider';
import { FONT_CAP, PrimaryButton } from '../Auth/AuthUI';
import { TRIP_LOOK, TripMode, useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';
import LocationSearchModal from '../MapTrackingScreen/LocationSearchModal';
import { Note, Page, Section, shared } from '../NavBarMenu/ProfileScreen/ProfileScreenComponents/SettingsComponents/SettingsUI';
import SelectionPage from '../SelectionScreen/SelectionPage';
import { HourTiles, MomentCard, Promises, RouteCard, Segments, Tile, TripScene } from './Components/BookingUI';
import SearchableCarPicker, { CarView } from './Components/SearchableCarPicker';
import RiderSheet from './Components/RiderSheet';
import WhenSheet from './Components/WhenSheet';

interface LocationInputProps extends ScreenProps {
  pickupLocation?: string;
  dropLocation?: string;
  sDate?: Date;
  sRide?: RideType;
  /** Set when the form is part of the page that edits a scheduled ride. */
  isadvancebooking?: boolean;
  onDataChange?: (data: Partial<Trip>) => void;
  sVehicleModel?: string;
  sTransmission?: TransmissionType;
}

const RIDE_OF: Record<TripMode, RideType> = {
  OneWay: RideType.ONE_WAY,
  RoundedTrip: RideType.ROUND_TRIP,
  Outstation: RideType.OUTSTATION_ONE_WAY,
  Schedule: RideType.SCHEDULED,
};

const modeOf = (ride: RideType): TripMode => {
  if (isOutstation(ride)) return 'Outstation';
  if (ride === RideType.ROUND_TRIP) return 'RoundedTrip';
  return ride === RideType.SCHEDULED ? 'Schedule' : 'OneWay';
};

/** What can be booked ahead. */
const SCHEDULE_KINDS = (['OneWay', 'RoundedTrip', 'Outstation'] as const).map(value => ({
  value,
  label: TRIP_LOOK[value].title,
  icon: TRIP_LOOK[value].icon,
}));

/** What the button asks for while something is missing. */
const STEP_LABEL: Record<BookingStep, string> = {
  pickup: 'Choose pickup',
  destination: 'Choose destination',
  hours: 'Choose how long',
  date: 'Pick date and time',
  time: 'Pick date and time',
  tooSoon: 'Change time',
  tooFar: 'Change date',
  car: 'Add your car',
};

const findCar = (name?: string): CarModel | null => {
  if (!name) return null;
  const [brand, ...model] = name.split(' ');
  return ALL_CARS.find(car => `${car.brand} ${car.model}` === name) || { brand, model: model.join(' '), type: VehicleType.SEDAN };
};

const LocationSearch: React.FC<LocationInputProps> = ({
  pickupLocation,
  dropLocation,
  sDate,
  sRide,
  navigation,
  isadvancebooking,
  onDataChange,
  sVehicleModel,
  sTransmission,
}) => {
  const route = useRoute<any>();
  const { screenName, selectedDropOff, dropoffLocation, rideType } = route.params || {};
  const { palette } = useHomePalette();
  const user = useSelector((state: RootState) => state.userSlice.user);
  const { getCurrentLocation, getAddressFromCoords, loading: locating } = useLocation();
  const { calculateRoute, loading: measuring } = useDirections(Config.GOOGLE_API_KEY ?? '');

  const wanted: RideType = rideType || sRide || RIDE_OF[screenName as TripMode] || RideType.ONE_WAY;
  /** The Schedule tab: any kind of trip, always with a date. */
  const [scheduling, setScheduling] = useState(!isadvancebooking && wanted === RideType.SCHEDULED);
  const [ride, setRide] = useState<RideType>(scheduling ? RideType.ONE_WAY : wanted);
  const [later, setLater] = useState(!!isadvancebooking || mustSchedule(wanted));
  const [date, setDate] = useState<Date | null>(sDate || null);
  const [time, setTime] = useState<Date | null>(sDate || null);
  const [choosingTime, setChoosingTime] = useState(false);

  const [pickup, setPickup] = useState(pickupLocation || '');
  const [destination, setDestination] = useState(dropLocation || selectedDropOff || '');
  const [searching, setSearching] = useState<'start' | 'destination' | null>(null);

  const [car, setCar] = useState<CarModel | null>(() => findCar(sVehicleModel));
  const [transmission, setTransmission] = useState<TransmissionType>(sTransmission || TransmissionType.MANUAL);
  const [fuelType, setFuelType] = useState<FuelType>(FuelType.PETROL);
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType>(car?.type || VehicleType.SEDAN);
  const [carView, setCarView] = useState<CarView>(null);

  const [rider, setRider] = useState<Rider | null>(null);
  const [riders, setRiders] = useState<Rider[]>([]);
  const [choosingRider, setChoosingRider] = useState(false);
  const [removing, setRemoving] = useState<Rider | null>(null);

  const [choosingDriver, setChoosingDriver] = useState(false);
  const [routeTry, setRouteTry] = useState(0);
  const [noRoad, setNoRoad] = useState(false);
  const scroll = useRef<ScrollView>(null);
  const hoursAt = useRef(0);
  const pickupRef = useRef(pickup);
  pickupRef.current = pickup;

  const [trip, setTrip] = useState<Partial<Trip>>(() => ({
    user_id: user?.id,
    ride_type: ride,
    service_type: ServiceType.DRIVER_ONLY,
    trip_status: TripStatus.REQUESTED,
    booking_type: later ? BookingType.SCHEDULED : BookingType.LIVE,
    is_for_self: true,
    original_scheduled_start_time: new Date(),
    scheduled_start_time: new Date(),
    payment_status: PaymentStatus.PENDING,
    pickup_address: pickup,
    pickup_lat: 0,
    pickup_lng: 0,
    drop_lat: dropoffLocation?.dropLat || dropoffLocation?.lat || 0,
    drop_lng: dropoffLocation?.dropLng || dropoffLocation?.lng || 0,
    drop_address: destination,
    distance_km: undefined,
    total_fare: 0,
    platform_fee: 1,
    vehicle_model: '',
    vehicle_type: undefined,
    transmission_type: TransmissionType.MANUAL,
  }));

  const update = (fields: Partial<Trip>) => {
    setTrip(prev => ({ ...prev, ...fields }));
    onDataChange?.(fields);
  };

  const mode = scheduling ? 'Schedule' : modeOf(ride);
  const needsDate = scheduling || mustSchedule(ride);
  const choices = hourChoices(ride);
  const step = nextStep({ ride, pickup, destination, packageHours: trip.package_hours, later, date, time, hasCar: !!car });
  const tooLongForOneWay = ride === RideType.ONE_WAY && (trip.trip_duration_minutes ?? 0) >= 240;
  const savedPlaces = ((user?.favourite_places || []) as SavedLocation[]).filter(hasPosition);

  const chooseRide = (next: RideType, ahead = scheduling) => {
    if (next === ride && ahead === scheduling) return;
    // Coming back from a trip that had to be scheduled, "now" is the default again until a date was picked.
    const nextLater = ahead || mustSchedule(next) || (later && (!needsDate || !!date));
    const keepHours = hourChoices(next).some(choice => choice.value === trip.package_hours);
    setScheduling(ahead);
    setRide(next);
    setLater(nextLater);
    update({
      ride_type: next,
      booking_type: nextLater ? BookingType.SCHEDULED : BookingType.LIVE,
      package_hours: keepHours ? trip.package_hours : undefined,
    });
  };

  const chooseMode = (next: TripMode) => {
    if (next === mode) return;
    // Scheduling keeps the kind of trip that was being planned.
    if (next === 'Schedule') chooseRide(ride, true);
    else chooseRide(modeOf(ride) === next ? ride : RIDE_OF[next], false);
  };

  const chooseLater = (next: boolean) => {
    setLater(next);
    update({ booking_type: next ? BookingType.SCHEDULED : BookingType.LIVE });
  };

  const setMoment = (moment: Date) => {
    setDate(moment);
    setTime(moment);
    setLater(true);
    setChoosingTime(false);
    update({ booking_type: BookingType.SCHEDULED, scheduled_start_time: moment });
  };

  const setPlace = (end: 'start' | 'destination', name: string, address: string, lat: number, lng: number) => {
    if (end === 'start') {
      setPickup(name);
      update({ pickup_address: address, pickup_lat: lat, pickup_lng: lng });
    } else {
      setDestination(name);
      update({ drop_address: address, drop_lat: lat, drop_lng: lng });
    }
  };

  const locate = async () => {
    const before = pickupRef.current;
    const { coords } = await getCurrentLocation();
    const address = await getAddressFromCoords(coords.latitude, coords.longitude);
    // Finding a location is slow; a pickup chosen meanwhile wins.
    if (pickupRef.current !== before) return;
    setPlace('start', 'Current Location', address?.formatted || 'Unknown Address', coords.latitude, coords.longitude);
  };

  const swap = () => {
    setPickup(destination);
    setDestination(pickup);
    update({
      pickup_address: trip.drop_address,
      pickup_lat: trip.drop_lat,
      pickup_lng: trip.drop_lng,
      drop_address: trip.pickup_address,
      drop_lat: trip.pickup_lat,
      drop_lng: trip.pickup_lng,
    });
  };

  const selectCar = (next: CarModel, gearbox: TransmissionType, fuel: FuelType, plate: string, type: VehicleType) => {
    setCar(next);
    setTransmission(gearbox);
    setFuelType(fuel);
    setVehicleNumber(plate);
    setVehicleType(type);
    update({
      vehicle_model: `${next.brand} ${next.model}`,
      vehicle_brand: next.brand,
      vehicle_name: next.model,
      vehicle_type: type,
      transmission_type: gearbox,
      fuel_type: fuel,
      vehicle_number: plate.trim() || undefined,
    });
  };

  const keepRiders = (next: Rider[]) => {
    setRiders(next);
    saveRiders(user?.id, next);
  };

  /** `null` books for the customer. */
  const bookFor = (next: Rider | null) => {
    setRider(next);
    setTrip(prev => ({
      ...prev,
      is_for_self: !next,
      passenger_details: next || { name: user?.full_name, phone: user?.phone_number },
    }));
  };

  const chooseRider = (picked: Rider | null) => {
    // Someone who picks their own number is travelling themselves.
    const next = picked && picked.phone !== mobileOf(user?.phone_number) ? picked : null;
    bookFor(next);
    if (next) keepRiders(withRider(riders, next));
    setChoosingRider(false);
  };

  const openContacts = () => {
    setChoosingRider(false);
    // The contact list closes itself once one is picked.
    navigation.navigate(ContactScreen_Nav, { onSelectContact: chooseRider });
  };

  const removeRider = () => {
    if (removing) {
      if (rider?.phone === removing.phone) bookFor(null);
      keepRiders(riders.filter(other => other.phone !== removing.phone));
    }
    setRemoving(null);
  };

  const goOn = () => {
    switch (step) {
      case 'pickup':
        return setSearching('start');
      case 'destination':
        return setSearching('destination');
      case 'hours':
        return scroll.current?.scrollTo({ y: Math.max(0, hoursAt.current - 12), animated: true });
      case 'date':
      case 'time':
      case 'tooSoon':
      case 'tooFar':
        return setChoosingTime(true);
      case 'car':
        return setCarView('list');
    }
    if (noRoad) {
      Alert.alert('No road between these places', `You can't drive from ${pickup} to ${destination}. Check both places and change one.`);
      return;
    }
    if (!trip.distance_km) {
      // The fare can't be worked out without the route.
      Alert.alert("Couldn't measure your route", 'Check your internet connection. We will try again now.');
      setRouteTry(count => count + 1);
      return;
    }
    const start = later && date && time ? joinDateTime(date, time) : new Date();
    setTrip(prev => ({ ...prev, original_scheduled_start_time: start, scheduled_start_time: start }));
    setChoosingDriver(true);
  };

  useEffect(() => {
    // A failure here just leaves "Choose pickup" on the page.
    if (!pickup) locate().catch(() => {});
    loadRiders(user?.id).then(setRiders);
    // Only when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { pickup_lat, pickup_lng, drop_lat, drop_lng } = trip;
  useEffect(() => {
    let current = true;
    setNoRoad(false);
    // Never price a new route with the old one's length.
    setTrip(prev => ({ ...prev, distance_km: undefined, trip_duration_minutes: undefined }));
    if (pickup_lat && pickup_lng && drop_lat && drop_lng) {
      calculateRoute({ lat: pickup_lat, lng: pickup_lng }, { lat: drop_lat, lng: drop_lng }).then(found => {
        if (!found || !current) return;
        if (found === 'noRoad') return setNoRoad(true);
        setTrip(prev => ({ ...prev, distance_km: found.distanceKm, trip_duration_minutes: found.durationMinutes }));
      });
    }
    return () => {
      current = false;
    };
  }, [pickup_lat, pickup_lng, drop_lat, drop_lng, calculateRoute, routeTry]);

  useFocusEffect(
    useCallback(() => {
      if (!choosingDriver) return;
      const listener = BackHandler.addEventListener('hardwareBackPress', () => {
        setChoosingDriver(false);
        return true;
      });
      return () => listener.remove();
    }, [choosingDriver]),
  );

  if (choosingDriver) {
    return (
      <Page
        fixed
        title="Confirm your trip"
        onBack={() => setChoosingDriver(false)}
        under={
          <TouchableOpacity
            style={styles.summary}
            onPress={() => setChoosingDriver(false)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`From ${pickup} to ${destination}. Edit trip`}
          >
            <MaterialCommunityIcons name="map-marker-path" size={mS(20)} color="#FFFFFF" />
            <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.summaryText}>
              {pickup}
            </Text>
            <MaterialCommunityIcons name="arrow-right" size={mS(18)} color="#DCE9FF" />
            <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.summaryText}>
              {destination}
            </Text>
            <MaterialCommunityIcons name="pencil-outline" size={mS(20)} color="#FFFFFF" />
          </TouchableOpacity>
        }
      >
        <SelectionPage TripPayload={trip} setTripPayload={setTrip} />
      </Page>
    );
  }

  const moment = date && time ? joinDateTime(date, time) : null;

  const form = (
    <View style={shared.content}>
      <View style={!isadvancebooking && shared.overlap}>
        <RouteCard
          pickup={pickup}
          pickupAddress={trip.pickup_address}
          destination={destination}
          destinationAddress={trip.drop_address}
          locating={locating}
          distanceKm={trip.distance_km}
          minutes={trip.trip_duration_minutes}
          measuring={measuring}
          onPickup={() => setSearching('start')}
          onDestination={() => setSearching('destination')}
          onLocate={() =>
            locate().catch(() => Alert.alert("Couldn't find you", 'Check that location is turned on, or choose your pickup from the list.'))
          }
          onSwap={swap}
        />
      </View>

      {noRoad && (
        <Note
          icon="map-marker-off-outline"
          tone="warning"
          text="There is no road between these places. Tap to change your pickup."
          onPress={() => setSearching('start')}
        />
      )}

      {rider && (
        <Note
          icon={pickup === 'Current Location' ? 'map-marker-question-outline' : 'account-heart-outline'}
          text={
            pickup === 'Current Location'
              ? `Pickup is where you are now. Tap if ${firstName(rider.name)} is somewhere else.`
              : `For ${rider.name}. You can send them the trip details once a driver accepts.`
          }
          onPress={pickup === 'Current Location' ? () => setSearching('start') : undefined}
        />
      )}

      {!isadvancebooking && tooLongForOneWay && (
        <Note
          icon="alert-outline"
          tone="warning"
          text="One way trips are for up to 4 hours. Tap to switch to Outstation."
          onPress={() => chooseRide(RideType.OUTSTATION_ONE_WAY)}
        />
      )}

      {!isadvancebooking && savedPlaces.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.places}
          contentContainerStyle={styles.placesContent}
        >
          {savedPlaces.map((place, index) => (
            <TouchableOpacity
              key={place.id || index}
              style={[styles.place, { backgroundColor: palette.surface, borderColor: palette.line }]}
              onPress={() => setPlace('destination', placeTitle(place), place.address, Number(place.lat), Number(place.lng))}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Go to ${placeTitle(place)}`}
            >
              <MaterialCommunityIcons name="heart" size={mS(16)} color="#E11D48" />
              <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.placeText, { color: palette.heading }]}>
                {placeTitle(place)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {scheduling && (
        <>
          <Section>What kind of trip?</Section>
          <Segments
            choices={SCHEDULE_KINDS}
            value={modeOf(ride) as (typeof SCHEDULE_KINDS)[number]['value']}
            onChange={next => modeOf(ride) !== next && chooseRide(RIDE_OF[next])}
          />
        </>
      )}

      {/* The edit page can't save the kind of trip or its length, so it doesn't offer them. */}
      {!isadvancebooking && isOutstation(ride) && (
        <>
          <Section>One way or return?</Section>
          <View style={styles.pair}>
            <Tile
              icon="arrow-right"
              title="One way"
              detail="Drop me there"
              color="#2563EB"
              darkColor="#60A5FA"
              selected={ride === RideType.OUTSTATION_ONE_WAY}
              onPress={() => chooseRide(RideType.OUTSTATION_ONE_WAY)}
            />
            <Tile
              icon="swap-horizontal"
              title="Return"
              detail="Bring me back"
              color="#059669"
              darkColor="#34D399"
              selected={ride === RideType.OUTSTATION_ROUND_TRIP}
              onPress={() => chooseRide(RideType.OUTSTATION_ROUND_TRIP)}
            />
          </View>
        </>
      )}

      {!isadvancebooking && choices.length > 0 && (
        <View
          onLayout={event => {
            hoursAt.current = event.nativeEvent.layout.y;
          }}
        >
          <Section>How long do you need the driver?</Section>
          <HourTiles choices={choices} value={trip.package_hours} onChange={value => update({ package_hours: value })} />
          {hoursTooShort(ride, trip.package_hours, trip.trip_duration_minutes) && (
            <Note
              icon="alert-outline"
              tone="warning"
              text={`This trip has about ${formatMinutes(drivingMinutes(ride, trip.trip_duration_minutes))} of driving. Pick more hours, or you will pay for the extra time.`}
            />
          )}
        </View>
      )}

      <Section>When?</Section>
      {!isadvancebooking && !needsDate && (
        <View style={styles.pair}>
          <Tile
            icon="flash"
            title="Now"
            detail="Next free driver"
            color="#C2570C"
            darkColor="#FB923C"
            selected={!later}
            onPress={() => chooseLater(false)}
          />
          <Tile
            icon="calendar-clock"
            title="Later"
            detail="Pick date and time"
            color="#7C3AED"
            darkColor="#A78BFA"
            selected={later}
            // With no time yet, closing the sheet leaves the trip as it was.
            onPress={() => (moment ? chooseLater(true) : setChoosingTime(true))}
          />
        </View>
      )}
      {later && (
        <View style={!isadvancebooking && !needsDate && styles.gap}>
          <MomentCard moment={moment} error={step === 'tooSoon' || step === 'tooFar'} onPress={() => setChoosingTime(true)} />
        </View>
      )}
      {(step === 'tooSoon' || step === 'tooFar') && (
        <Note
          icon="clock-alert-outline"
          tone="warning"
          text={step === 'tooSoon' ? 'Choose a time at least 30 minutes from now.' : 'Choose a date within the next 30 days.'}
        />
      )}

      <Section>Your car</Section>
      <SearchableCarPicker
        car={car}
        transmission={transmission}
        fuelType={fuelType}
        vehicleNumber={vehicleNumber}
        vehicleType={vehicleType}
        view={carView}
        onView={setCarView}
        onSelect={selectCar}
      />
      {!isadvancebooking && (
        <>
          <Section>With every booking</Section>
          <Promises />
        </>
      )}
    </View>
  );

  const popups = (
    <>
      <LocationSearchModal
        isOpen={searching !== null}
        onClose={() => setSearching(null)}
        onSelect={(name, address, lat, lng) => setPlace(searching || 'start', name, address, lat, lng)}
        type={searching || 'start'}
        rideType={ride}
        pickup={pickup}
        destination={destination}
        near={trip.pickup_lat && trip.pickup_lng ? { lat: trip.pickup_lat, lng: trip.pickup_lng } : undefined}
        onSwitch={() => setSearching(end => (end === 'start' ? 'destination' : 'start'))}
      />
      {choosingTime && <WhenSheet value={moment} onClose={() => setChoosingTime(false)} onChange={setMoment} />}
    </>
  );

  if (isadvancebooking) {
    return (
      <View style={styles.embedded}>
        {form}
        {popups}
      </View>
    );
  }

  return (
    <Page
      fixed
      title="Book a driver"
      action={
        <TouchableOpacity
          style={styles.passenger}
          onPress={() => setChoosingRider(true)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={`Trip for ${rider?.name || 'myself'}. Change`}
        >
          <MaterialCommunityIcons name={rider ? 'account-heart' : 'account'} size={mS(18)} color="#FFFFFF" />
          <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.passengerText}>
            {rider ? firstName(rider.name) : 'Myself'}
          </Text>
          <MaterialCommunityIcons name="chevron-down" size={mS(18)} color="#FFFFFF" />
        </TouchableOpacity>
      }
      footer={<PrimaryButton title={step ? STEP_LABEL[step] : 'Continue'} onPress={goOn} loading={!step && measuring} />}
    >
      <ScrollView
        ref={scroll}
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scroll}
      >
        <TripScene mode={mode} onChange={chooseMode} />
        {form}
      </ScrollView>
      {popups}
      {choosingRider && (
        <RiderSheet
          selected={rider}
          riders={riders}
          ownName={user?.full_name}
          onSelect={chooseRider}
          onRemove={setRemoving}
          onContacts={openContacts}
          onClose={() => setChoosingRider(false)}
        />
      )}
      <CustomAlert
        visible={!!removing}
        title="Remove this person?"
        message={`${removing?.name || 'This person'} will no longer be on your list.`}
        confirmText="Remove"
        type="danger"
        onConfirm={removeRider}
        onCancel={() => setRemoving(null)}
      />
    </Page>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  embedded: { paddingTop: 16, paddingBottom: 28 },
  scroll: { paddingBottom: 24 },
  passenger: {
    minHeight: 48,
    maxWidth: 150,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  passengerText: { flexShrink: 1, color: '#FFFFFF', fontSize: mS(14), lineHeight: mS(19), fontWeight: '700' },
  summary: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    minHeight: 48,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  summaryText: { flexShrink: 1, color: '#FFFFFF', fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  places: { marginTop: 10, marginHorizontal: -20, flexGrow: 0 },
  placesContent: { gap: 8, paddingHorizontal: 20 },
  place: { minHeight: 48, maxWidth: 200, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 14, borderWidth: 1, borderRadius: 24 },
  placeText: { flexShrink: 1, fontSize: mS(14), lineHeight: mS(19), fontWeight: '600' },
  pair: { flexDirection: 'row', gap: 10 },
  gap: { marginTop: 10 },
});

export default LocationSearch;
