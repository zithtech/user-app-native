import React, { useRef, useState } from 'react';
import { Animated, StatusBar, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import PenaltyBanner from '../../Components/Finance/PenaltyBanner';
import { ResponsiveContainer } from '../../Components/ResponsiveContainer';
import { BookingType, RideType } from '../../enums/trip.enum';
import { usePickupLocation } from '../../hooks/usePickupLocation';
import { mS, SCREEN_WIDTH } from '../../lib/responsive';
import { LocationSearch_Nav } from '../../Navigations/navigations';
import { RootState } from '../../redux/store';
import { useGetTripQuery } from '../../service/userApi';
import { Trip } from '../../types/trip';
import { FONT_CAP } from '../Auth/AuthUI';
import { DriveScene } from './HomeScreenComponents/DriveScene';
import { Getaways } from './HomeScreenComponents/Getaways';
import { HomeHeader } from './HomeScreenComponents/HomeHeader';
import {
  Destination,
  HowItWorks,
  Offer,
  RecentTrips,
  SavedPlaces,
} from './HomeScreenComponents/HomeSections';
import { GUTTER, TripMode, useHomePalette } from './HomeScreenComponents/HomeUI';
import { NearbyPlaces } from './HomeScreenComponents/NearbyPlaces';
import { TripNotices } from './HomeScreenComponents/TripNotices';
import { TripPlanner } from './HomeScreenComponents/TripPlanner';

/** How far the trip planner sits over the bottom of the hero. */
const PLANNER_OVERLAP = 44;

const HERO = {
  light: { sky: ['#0050D0', '#0066FF', '#4C93FF'], road: '#0A3C9E' },
  dark: { sky: ['#071C48', '#0B3180', '#164CA8'], road: '#081A40' },
};

const RIDE_TYPES: Record<TripMode, RideType[]> = {
  OneWay: [RideType.ONE_WAY],
  RoundedTrip: [RideType.ROUND_TRIP],
  Outstation: [RideType.OUTSTATION_ONE_WAY, RideType.OUTSTATION_ROUND_TRIP],
  Schedule: [RideType.SCHEDULED],
};

const HomeScreen: React.FC<any> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { isDark, palette } = useHomePalette();
  const [mode, setMode] = useState<TripMode>('OneWay');
  const pickup = usePickupLocation();
  const focused = useIsFocused();
  const hero = isDark ? HERO.dark : HERO.light;
  const scrollY = useRef(new Animated.Value(0)).current;

  const user = useSelector((state: RootState) => state.userSlice.user) as any;
  const { data: tripsData, isSuccess: tripsLoaded } = useGetTripQuery(
    { id: user?.id, limit: 20, tab: 'completed' },
    { skip: !user?.id },
  );
  const completed: Trip[] = tripsData?.data?.data || [];
  const recent = completed.filter(
    trip => RIDE_TYPES[mode].includes(trip.ride_type) || (mode === 'Schedule' && trip.booking_type === BookingType.SCHEDULED),
  );
  const outstation = mode === 'Outstation';

  const search = (params: object = {}) => navigation.navigate(LocationSearch_Nav, { screenName: mode, ...params });

  const goTo = ({ name, address, lat, lng }: Destination) =>
    search({
      selectedDropOff: name && !address.startsWith(name) ? `${name}, ${address}` : address,
      dropoffLocation: { dropLat: lat, dropLng: lng },
    });

  const bookAgain = (trip: Trip) =>
    search({
      rideType: trip.ride_type,
      selectedDropOff: trip.drop_address,
      dropoffLocation: { dropLat: Number(trip.drop_lat), dropLng: Number(trip.drop_lng) },
    });

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      {focused && <StatusBar barStyle="light-content" />}
      <Animated.ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
      >
        <LinearGradient colors={hero.sky} style={{ paddingTop: insets.top }}>
          <ResponsiveContainer>
            <HomeHeader />
            <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={styles.headline}>
              Where are we driving you?
            </Text>
          </ResponsiveContainer>
          <DriveScene hills={outstation} active={focused} roadColor={hero.road} />
          <View style={[styles.ground, { backgroundColor: hero.road }]}>
            <ResponsiveContainer>
              <PenaltyBanner style={[styles.penalty, isDark && styles.penaltyDark]} />
              <TripNotices />
            </ResponsiveContainer>
          </View>
        </LinearGradient>

        <ResponsiveContainer style={styles.planner}>
          <TripPlanner
            mode={mode}
            onModeChange={setMode}
            pickupStatus={pickup.status}
            pickupAddress={pickup.address}
            onLocate={pickup.retry}
            onWhereTo={() => search()}
          />
          {outstation && <Getaways onSelect={goTo} />}
          {!outstation && <SavedPlaces places={user?.favourite_places || []} onSelect={goTo} />}
          <RecentTrips trips={recent} onSeeAll={() => navigation.navigate('Activity')} onBookAgain={bookAgain} />
          {!outstation && (
            <NearbyPlaces
              coords={pickup.coords}
              status={pickup.status}
              onLocate={pickup.retry}
              onSelect={goTo}
            />
          )}
          <Offer />
          {tripsLoaded && completed.length === 0 && <HowItWorks />}
        </ResponsiveContainer>
      </Animated.ScrollView>

      {/* Keeps the clock readable once the page scrolls under it. */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.statusBar,
          {
            height: insets.top,
            backgroundColor: hero.sky[0],
            opacity: scrollY.interpolate({ inputRange: [0, 60], outputRange: [0, 1], extrapolate: 'clamp' }),
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // Room for the raised button in the tab bar.
  content: { paddingBottom: 48 },
  headline: {
    marginTop: 14,
    marginHorizontal: GUTTER,
    color: '#FFFFFF',
    fontSize: SCREEN_WIDTH < 360 ? 22 : mS(26),
    lineHeight: mS(33),
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  ground: { paddingBottom: PLANNER_OVERLAP },
  planner: { marginTop: -PLANNER_OVERLAP },
  penalty: { marginHorizontal: GUTTER, marginTop: 0, marginBottom: 10 },
  // The banner's own dark colour is see-through, which is hard to read on the hero.
  penaltyDark: { backgroundColor: '#2A2110' },
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0 },
});

export default HomeScreen;
