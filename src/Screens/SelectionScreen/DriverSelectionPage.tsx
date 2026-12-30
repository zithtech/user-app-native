import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, ScrollView, StyleSheet, Text, ToastAndroid, TouchableOpacity, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch } from 'react-redux';
import CouponModal from '../../Components/CouponModal';
import CouponSuccessModal from '../../Components/CouponSuccessModal';
import { useLocation } from '../../hooks/useLocation';
import { mS } from '../../lib/responsive';
import { BookedTripScreen_Nav } from '../../Navigations/navigations';
import { addTripToArray, setActiveTrip } from '../../redux/tripSlice';
import { useCreateTripMutation, useGetPricingMutation, useUpdateTripMutation } from '../../service/userApi';
import { useSocket } from '../../Socket/SocketContext';
import { Trip } from '../../types/trip';
import { RideType } from '../../enums/trip.enum';
import { drivingMinutes, formatMinutes } from '../../utils/booking';
import { fareRange } from '../../utils/tripFare';
import { FONT_CAP, PrimaryButton } from '../Auth/AuthUI';
import { formatRupees, useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';
import { Section, shared } from '../NavBarMenu/ProfileScreen/ProfileScreenComponents/SettingsComponents/SettingsUI';
import { DriverCategoryKey, getCategoryDetails } from './driverCategories';
import { CompareSheet, FareSheet } from './FareSheets';

const TIPS = [20, 30, 40];

/** Nothing is paid while booking: the checkout after the trip offers all of these. */
const PAYMENTS = [
  { icon: 'cellphone-check', title: 'Online', detail: 'Google Pay, PhonePe or any UPI app' },
  { icon: 'cash', title: 'Cash', detail: 'Straight to your driver' },
];
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export interface FareOption {
  id: string;
  name: string;
  categoryKey: DriverCategoryKey;
  Description: string;
  Price: number;
  allowance: number;
  /** Present when the backend priced this quote with the time-based model (amounts in rupees). */
  timeBased?: { pickup: number; ride: number; tax: number; perHour: number; dayHalt: number; minutes: number; taxes: TaxPart[] };
  /** False when no driver of this kind is close enough to come now. */
  nearby?: boolean;
  /** Price if the driver stays for all the hours booked, when that is more than the drive itself. */
  fullPrice?: number;
}

export interface TaxPart {
  name: string;
  percent: number;
  amount: number;
}

interface SelectionPageProps {
  TripPayload: Partial<Trip>;
  setTripPayload: React.Dispatch<React.SetStateAction<Partial<Trip>>>;
  /** Shown above the fare. */
  children?: React.ReactNode;
}

const toOption = (item: any, index: number): FareOption => {
  const fare = item.fare_details;
  const kind = getCategoryDetails(item.ride_type || ['basic', 'elite'][index] || 'premium');
  return {
    id: String(index),
    name: kind.displayName,
    categoryKey: kind.key,
    Description: item.vehicle_type_description || kind.shortDescription,
    ...(typeof item.driver_nearby === 'boolean' && { nearby: item.driver_nearby }),
    Price: fare?.total_fare || item.total_fare || 0,
    allowance: fare?.time_charge || item.allowance || 0,
    ...(fare?.pricing_model === 'time_based' && {
      timeBased: {
        pickup: Number(fare.pickup_allowance || 0),
        ride: Number(fare.ride_fare || 0),
        tax: Number(fare.total_taxes || 0),
        perHour: Number(fare.per_hour || 0),
        dayHalt: Number(fare.day_halt_amount || 0),
        minutes: Number(fare.duration_min || 0),
        taxes: (fare.taxes || []).map((tax: any) => ({ name: tax.tax_name, percent: Number(tax.percentage || 0), amount: Number(tax.amount || 0) })),
      },
    }),
  };
};

/** Basic can always be booked: the search keeps going until a driver is found or the time runs out. */
const isAway = (item: FareOption) => item.categoryKey !== 'basic' && item.nearby === false;

export default function DriverSelectionPage({ TripPayload, setTripPayload, children }: SelectionPageProps) {
  const insets = useSafeAreaInsets();
  const { isDark, palette } = useHomePalette();
  const navigation = useNavigation<NavigationProp<any>>();
  const dispatch = useDispatch();
  const { joinTripRoom } = useSocket();
  const { getAddressFromCoords } = useLocation();
  const [createTrip, { isLoading: booking }] = useCreateTripMutation();
  const [updateTrip, { isLoading: addingTip }] = useUpdateTripMutation();
  const [getPricing] = useGetPricingMutation();

  const [options, setOptions] = useState<FareOption[]>([]);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(true);
  // Shown instead of made-up prices when the backend can't price the trip.
  const [problem, setProblem] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [tip, setTip] = useState(0);
  const [coupon, setCoupon] = useState<{ id: string; code: string; discount: number } | null>(null);
  const [couponsOpen, setCouponsOpen] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [fareOpen, setFareOpen] = useState(false);
  const [comparing, setComparing] = useState<DriverCategoryKey | null>(null);

  const option = options.find(item => item.id === selected);
  // Present with time-based pricing, which offers a choice only when each kind of driver has its own hourly rate.
  const timeBased = option?.timeBased;
  const hasChoice = options.length > 1;
  const discount = coupon?.discount || 0;
  const totalOf = (item: FareOption) => Math.max(0, item.Price + item.allowance + tip - discount);
  const fullTotal = option?.fullPrice ? Math.max(0, option.fullPrice + tip - discount) : undefined;
  const fareText = (item: FareOption) => fareRange(totalOf(item), item.id === selected ? fullTotal : undefined);

  const {
    distance_km,
    trip_duration_minutes,
    pickup_lat,
    pickup_lng,
    drop_lat,
    drop_lng,
    booking_type,
    scheduled_start_time,
    ride_type,
    package_hours,
  } = TripPayload;

  useEffect(() => {
    if (!distance_km || !trip_duration_minutes) return;
    let current = true;
    const load = async () => {
      setLoading(true);
      setProblem(null);
      try {
        const [from, to] = await Promise.all([
          getAddressFromCoords(Number(pickup_lat), Number(pickup_lng)),
          getAddressFromCoords(Number(drop_lat), Number(drop_lng)),
        ]);
        const start = booking_type === 'LIVE' ? new Date() : new Date(scheduled_start_time || new Date());
        const trip = {
          with_categories: true,
          distance_km,
          // The server takes this as the driving for the whole trip. The booking itself keeps the one-way time,
          // because the driver app doubles it for round trips.
          duration_min: drivingMinutes(ride_type as RideType, trip_duration_minutes),
          ride_type,
          ...(ride_type?.includes('OUTSTATION') && { days: package_hours ? Math.ceil(package_hours / 24) : 1 }),
          scheduled_at: start.toISOString(),
          day: DAYS[start.getDay()],
          time: `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`,
          from_area: from?.area,
          from_district: from?.district,
          to_area: to?.area,
          to_district: to?.district,
        };
        // Without coordinates the server prices the time we send, so this is the cost of every hour booked.
        const fullTime = package_hours
          ? getPricing({ ...trip, duration_min: package_hours * 60 })
              .unwrap()
              .catch(() => null)
          : null;
        const result = await getPricing({
          ...trip,
          // Coordinates let the backend price the pickup and route with live traffic (time-based pricing).
          pickup_lat: Number(pickup_lat) || undefined,
          pickup_lng: Number(pickup_lng) || undefined,
          drop_lat: Number(drop_lat) || undefined,
          drop_lng: Number(drop_lng) || undefined,
        }).unwrap();
        if (!current) return;
        const fullOptions: any[] = (await fullTime)?.data?.ride_options || [];
        if (!current) return;
        const found: FareOption[] = (result?.data?.ride_options || []).map((raw: any, index: number) => {
          const item = toOption(raw, index);
          const full = fullOptions.find(other => other.ride_type === raw.ride_type)?.fare_details;
          return item.timeBased && full?.pricing_model === 'time_based' && full.total_fare > item.Price + 1
            ? { ...item, fullPrice: Number(full.total_fare) }
            : item;
        });
        setOptions(found);
        setSelected(prev => (found.some(item => item.id === prev && !isAway(item)) ? prev : found[0]?.id ?? ''));
        // Never show made-up prices: fares come only from the live pricing system.
        if (found.length === 0) setProblem('Fares are not available for this trip right now.');
      } catch {
        if (!current) return;
        setOptions([]);
        setSelected('');
        setProblem('We could not get the fare for this trip. Check your connection and try again.');
      } finally {
        if (current) setLoading(false);
      }
    };
    load();
    return () => {
      current = false;
    };
    // `getAddressFromCoords` is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [distance_km, trip_duration_minutes, pickup_lat, pickup_lng, drop_lat, drop_lng, booking_type, scheduled_start_time, ride_type, package_hours, attempt]);

  // Keeps the booking in step with what is on the page.
  useEffect(() => {
    if (!option) return;
    setTripPayload(prev => ({
      ...prev,
      driver_category: option.categoryKey,
      base_fare: option.Price,
      driver_allowance: option.allowance + tip,
      discount,
      total_fare: Math.max(0, option.Price + option.allowance + tip - discount),
      applied_coupon_id: coupon?.id,
    }));
  }, [option, tip, discount, coupon?.id, setTripPayload]);

  const select = (next: FareOption) => {
    if (coupon && option && next.Price !== option.Price) {
      // The discount was worked out for the other price.
      setCoupon(null);
      Alert.alert('Add your coupon again', 'The price changed, so your coupon was taken off.');
    }
    setSelected(next.id);
  };

  const applyCoupon = (chosen: any, amount: number) => {
    setCoupon({ id: chosen.id, code: chosen.code, discount: amount });
    setCouponsOpen(false);
    // iOS can't open one window while another is closing.
    setTimeout(() => setCelebrating(true), 500);
  };

  const book = async () => {
    if (booking || addingTip || !option) return;
    try {
      const result = await createTrip({
        ...TripPayload,
        driver_category: option.categoryKey,
        coupon_code: coupon?.code,
        discount,
        applied_coupon_id: coupon?.id,
      }).unwrap();
      if (!result.success) throw { data: result };
      let trip = result.data;
      // Time-based trips are priced by the server, which leaves the tip out. It takes one until a driver accepts.
      if (tip > 0 && trip?.pricing_model === 'time_based' && Number(trip.driver_allowance || 0) < tip) {
        try {
          await updateTrip({ trip_id: trip.trip_id, driver_allowance: tip }).unwrap();
          trip = { ...trip, driver_allowance: tip, total_fare: Number(trip.total_fare || 0) + tip };
        } catch {
          Alert.alert('Tip not added', 'Your driver is booked, but we couldn’t add the tip. You can give it to the driver in cash.');
        }
      }
      if (Platform.OS === 'android') ToastAndroid.show(result.message, ToastAndroid.SHORT);
      // Shows the trip at once, without waiting for the server's update.
      dispatch(addTripToArray(trip));
      dispatch(setActiveTrip(trip));
      joinTripRoom(trip.trip_id, trip.user_id || 'USER', 'USER');
      navigation.navigate(BookedTripScreen_Nav, trip);
    } catch (error: any) {
      const message = error?.data?.message;
      Alert.alert(
        'Not booked',
        message && message !== 'Validation error' ? message : 'We couldn’t book this trip. Check the trip details and try again.',
      );
    }
  };

  const card = { backgroundColor: palette.surface, borderColor: palette.line };
  const green = isDark ? '#34D399' : '#047857';
  const amber = isDark ? '#FB923C' : '#C2570C';

  const amountRow = (label: string, amount: number, color = palette.heading) => (
    <View key={label} style={styles.amountRow}>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.amountLabel, { color: palette.body }]}>
        {label}
      </Text>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.amount, { color }]}>
        {amount < 0 ? `−${formatRupees(-amount)}` : formatRupees(amount)}
      </Text>
    </View>
  );

  const textRow = (label: string, text: string) => (
    <View key={label} style={styles.amountRow}>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.amountLabel, { color: palette.body }]}>
        {label}
      </Text>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.small, { color: palette.body }]}>
        {text}
      </Text>
    </View>
  );

  const choices = () => (
    <>
      {options.map(item => {
        const kind = getCategoryDetails(item.categoryKey);
        const chosen = item.id === selected;
        const away = isAway(item);
        return (
          <TouchableOpacity
            key={item.id}
            style={[styles.driver, item.timeBased && styles.driverCompact, card, away && styles.away, chosen && { borderColor: palette.link, backgroundColor: palette.tint }]}
            onPress={() => select(item)}
            disabled={away}
            activeOpacity={0.8}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen, disabled: away }}
          >
            <View style={[styles.driverIcon, { backgroundColor: kind.accentColor }]}>
              <MaterialCommunityIcons name={kind.iconName} size={mS(26)} color="#FFFFFF" />
            </View>
            <View style={styles.flex}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.driverName, { color: palette.heading }]}>
                {kind.displayName}
                {kind.isRecommended && <Text style={[styles.small, { color: green }]}>{'  Recommended'}</Text>}
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.small, { color: palette.body }]}>
                {kind.rating}  ·  {kind.experience}
              </Text>
              {away ? (
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.small, { color: amber }]}>
                  None near you right now
                </Text>
              ) : (
                <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={2} style={[styles.small, { color: palette.body }]}>
                  {item.timeBased ? `${formatRupees(item.timeBased.perHour)} an hour` : item.Description}
                </Text>
              )}
            </View>
            <View style={styles.price}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.driverName, { color: palette.heading }]}>
                {item.timeBased ? `${item.fullPrice ? 'From ' : ''}${formatRupees(item.Price)}` : formatRupees(chosen ? totalOf(item) : item.Price + item.allowance)}
              </Text>
              <MaterialCommunityIcons
                name={chosen ? 'check-circle' : 'circle-outline'}
                size={mS(22)}
                color={chosen ? palette.link : palette.fieldBorder}
              />
            </View>
          </TouchableOpacity>
        );
      })}
    </>
  );

  const fare = () => {
    if (loading) {
      return (
        <View style={[styles.state, card]} accessibilityLiveRegion="polite">
          <ActivityIndicator size="large" color={palette.link} />
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.stateText, { color: palette.body }]}>
            Working out your fare…
          </Text>
        </View>
      );
    }
    if (!option) {
      return (
        <View style={[styles.state, card]}>
          <MaterialCommunityIcons name="cloud-alert" size={mS(38)} color={palette.link} />
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.stateText, { color: palette.heading }]}>
            {problem}
          </Text>
          <TouchableOpacity
            style={[styles.retry, { backgroundColor: palette.tint }]}
            onPress={() => setAttempt(count => count + 1)}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="refresh" size={mS(20)} color={palette.link} />
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.link, { color: palette.link }]}>
              Try again
            </Text>
          </TouchableOpacity>
        </View>
      );
    }
    if (timeBased) {
      return (
        <>
        {hasChoice && (
          <>
            {choices()}
            <TouchableOpacity style={[styles.linkButton, styles.compare, card]} onPress={() => setComparing(option.categoryKey)} accessibilityRole="button">
              <MaterialCommunityIcons name="compare-horizontal" size={mS(20)} color={palette.link} />
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.link, { color: palette.link }]}>
                Compare drivers
              </Text>
            </TouchableOpacity>
          </>
        )}
        <View style={[styles.fare, card]}>
          <View style={[styles.hero, { backgroundColor: palette.tint }]}>
            <View style={styles.heroIcon}>
              <MaterialCommunityIcons name="steering" size={mS(26)} color="#FFFFFF" />
            </View>
            <View style={styles.flex}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.heroTitle, { color: palette.heading }]}>
                {hasChoice ? `${option.name} driver` : 'Verified T2Drive driver'}
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.small, { color: palette.body }]}>
                {formatRupees(timeBased.perHour)} an hour, charged by the minute
              </Text>
            </View>
          </View>
          <View style={styles.amounts}>
            {amountRow(`Driving, about ${formatMinutes(timeBased.minutes)}`, timeBased.ride)}
            {timeBased.pickup > 0 ? amountRow('Driver pickup', timeBased.pickup) : textRow('Driver pickup', 'Added with your driver')}
            {timeBased.tax > 0 && amountRow('Taxes', timeBased.tax)}
            {tip > 0 && amountRow('Tip', tip)}
            {discount > 0 && amountRow(`Coupon ${coupon?.code}`, -discount, green)}
            {fullTotal !== undefined && (
              <View style={[styles.split, { borderColor: palette.line }]}>
                {amountRow('Driving time only', totalOf(option))}
                {amountRow(`All ${formatMinutes((package_hours || 0) * 60)} you booked`, fullTotal)}
              </View>
            )}
            <View style={[styles.total, { borderColor: palette.line }]}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.totalLabel, { color: palette.heading }]}>
                Estimated fare
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.totalAmount, { color: palette.heading }]}>
                {fareText(option)}
              </Text>
            </View>
            <View style={[styles.notice, { backgroundColor: amber + (isDark ? '26' : '17') }]}>
              <MaterialCommunityIcons name="alert-circle-outline" size={mS(20)} color={amber} />
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.noticeText, { color: palette.heading }]}>
                <Text style={styles.bold}>This is not the final price. </Text>
                {fullTotal !== undefined
                  ? 'You pay for the real time the driver is with you, including waiting.'
                  : 'You pay for the real ride time, so traffic or waiting can raise it.'}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.how, { borderColor: palette.line }]}
            onPress={() => setFareOpen(true)}
            activeOpacity={0.6}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="information-outline" size={mS(20)} color={palette.link} />
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.link, styles.flex, { color: palette.link }]}>
              How your fare works
            </Text>
            <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={palette.link} />
          </TouchableOpacity>
        </View>
        </>
      );
    }
    return (
      <>
        {choices()}
        <View style={styles.links}>
          {[
            { label: 'Compare drivers', icon: 'compare-horizontal', onPress: () => setComparing(option.categoryKey) },
            { label: 'Fare details', icon: 'information-outline', onPress: () => setFareOpen(true) },
          ].map(({ label, icon, onPress }) => (
            <TouchableOpacity key={label} style={[styles.linkButton, card]} onPress={onPress} accessibilityRole="button">
              <MaterialCommunityIcons name={icon} size={mS(20)} color={palette.link} />
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.link, { color: palette.link }]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </>
    );
  };


  return (
    <View style={styles.flex}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[shared.content, styles.content]}>
        {children}
        <Section>{!hasChoice || loading || !option ? 'Your fare' : 'Choose your driver'}</Section>
        {fare()}

        {option && !loading && (
          <>
            <View style={[styles.tipCard, card]}>
              <View style={styles.tipTop}>
                <MaterialCommunityIcons name="hand-heart-outline" size={mS(24)} color={palette.link} />
                <View style={styles.flex}>
                  <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.payTitle, { color: palette.heading }]}>
                    Tip your driver
                  </Text>
                  <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.small, { color: palette.body }]}>
                    {tip ? `₹${tip} added to your fare` : 'Optional, added to your fare'}
                  </Text>
                </View>
                {tip > 0 && (
                  <TouchableOpacity style={styles.tipClear} onPress={() => setTip(0)} accessibilityRole="button" accessibilityLabel="Remove tip">
                    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.link, { color: palette.link }]}>
                      Remove
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
              <View style={styles.tips}>
                {TIPS.map(amount => {
                  const chosen = amount === tip;
                  return (
                    <TouchableOpacity
                      key={amount}
                      style={[
                        styles.tip,
                        { borderColor: chosen ? palette.link : palette.line, backgroundColor: chosen ? palette.tint : palette.surface },
                      ]}
                      // Tapping the chosen tip again takes it off.
                      onPress={() => setTip(chosen ? 0 : amount)}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessibilityState={{ selected: chosen }}
                      accessibilityLabel={`Tip ₹${amount}`}
                    >
                      {chosen && <MaterialCommunityIcons name="check" size={mS(17)} color={palette.link} />}
                      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.tipText, { color: chosen ? palette.link : palette.heading }]}>
                        {`₹${amount}`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <Section>Payment</Section>
            <View style={[styles.payment, card]}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.small, styles.payHint, { color: palette.body }]}>
                Pay after the trip, whichever way you like.
              </Text>
              {PAYMENTS.map(({ icon, title, detail }) => (
                <View key={title} style={styles.payWay} accessible>
                  <MaterialCommunityIcons name={icon} size={mS(23)} color={palette.link} />
                  <View style={styles.flex}>
                    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.payTitle, { color: palette.heading }]}>
                      {title}
                    </Text>
                    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.small, { color: palette.body }]}>
                      {detail}
                    </Text>
                  </View>
                </View>
              ))}
              <View style={[styles.payRow, styles.divided, { borderColor: palette.line }]}>
                <TouchableOpacity
                  style={styles.payMain}
                  onPress={() => setCouponsOpen(true)}
                  activeOpacity={0.6}
                  accessibilityRole="button"
                >
                  <MaterialCommunityIcons name="ticket-percent-outline" size={mS(23)} color={palette.link} />
                  <View style={styles.flex}>
                    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.payTitle, { color: palette.heading }]}>
                      {coupon ? coupon.code : 'Add a coupon'}
                    </Text>
                    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.small, { color: coupon ? green : palette.body }]}>
                      {coupon ? `You save ${formatRupees(discount)}` : 'See offers you can use'}
                    </Text>
                  </View>
                  {!coupon && <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={palette.link} />}
                </TouchableOpacity>
                {coupon && (
                  <TouchableOpacity
                    style={styles.removeCoupon}
                    onPress={() => setCoupon(null)}
                    accessibilityRole="button"
                    accessibilityLabel="Remove coupon"
                  >
                    <MaterialCommunityIcons name="close" size={mS(20)} color={palette.body} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      <View style={[styles.footer, card, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.footerFit}>
          {option && !loading && (
            <View>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.small, { color: palette.body }]}>
                Estimated fare
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.footerAmount, { color: palette.heading }]}>
                {fareText(option)}
              </Text>
            </View>
          )}
          <View style={styles.flex}>
            <PrimaryButton title="Book driver" onPress={book} loading={booking || addingTip} disabled={!option || loading} />
          </View>
        </View>
      </View>

      {fareOpen && option && (
        <FareSheet
          option={option}
          tip={tip}
          discount={discount}
          total={totalOf(option)}
          fullTotal={fullTotal}
          rideType={ride_type}
          packageHours={package_hours}
          onClose={() => setFareOpen(false)}
        />
      )}
      {comparing && (
        <CompareSheet
          shown={comparing}
          onShow={setComparing}
          option={options.find(item => item.categoryKey === comparing && !isAway(item))}
          onChoose={item => {
            select(item);
            setComparing(null);
          }}
          onClose={() => setComparing(null)}
        />
      )}
      <CouponModal
        visible={couponsOpen}
        onClose={() => setCouponsOpen(false)}
        onApply={applyCoupon}
        onRemove={() => setCoupon(null)}
        // The server checks and works out the discount on the base fare.
        rideAmount={option?.Price ?? 0}
        currentCouponId={coupon?.id}
      />
      <CouponSuccessModal
        visible={celebrating}
        onClose={() => setCelebrating(false)}
        couponCode={coupon?.code || ''}
        discountAmount={discount}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bold: { fontWeight: '700' },
  split: { marginTop: 6, paddingTop: 6, borderTopWidth: 1 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 6, marginBottom: 12, padding: 12, borderRadius: 14 },
  noticeText: { flex: 1, fontSize: mS(13), lineHeight: mS(19) },
  flex: { flex: 1 },
  content: { paddingTop: 16, paddingBottom: 24 },
  small: { fontSize: mS(13), lineHeight: mS(18), fontWeight: '400' },
  link: { fontSize: mS(14), lineHeight: mS(19), fontWeight: '700' },

  state: { minHeight: 190, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, borderWidth: 1, borderRadius: 22 },
  stateText: { fontSize: mS(15), lineHeight: mS(21), textAlign: 'center' },
  retry: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, borderRadius: 24 },

  fare: { borderWidth: 1, borderRadius: 22, padding: 8 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16 },
  heroIcon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0066FF' },
  heroTitle: { fontSize: mS(16), lineHeight: mS(22), fontWeight: '800' },
  amounts: { paddingHorizontal: 8, paddingTop: 10 },
  amountRow: { minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 12 },
  amountLabel: { flex: 1, fontSize: mS(14), lineHeight: mS(20) },
  amount: { fontSize: mS(14), lineHeight: mS(20), fontWeight: '600' },
  total: { marginTop: 8, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1 },
  totalLabel: { flex: 1, fontSize: mS(15), lineHeight: mS(21), fontWeight: '700' },
  totalAmount: { fontSize: mS(22), lineHeight: mS(28), fontWeight: '800', letterSpacing: -0.4 },
  how: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, borderTopWidth: 1 },

  driver: { minHeight: 92, marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: 1.5, borderRadius: 20 },
  driverCompact: { minHeight: 76 },
  away: { opacity: 0.6 },
  compare: { flex: 0, marginBottom: 14 },
  driverIcon: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  driverName: { fontSize: mS(16), lineHeight: mS(22), fontWeight: '800' },
  price: { alignItems: 'flex-end', gap: 6 },
  links: { flexDirection: 'row', gap: 10 },
  linkButton: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderRadius: 16 },

  tipCard: { marginTop: 16, padding: 14, borderWidth: 1, borderRadius: 20 },
  tipTop: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 },
  tipClear: { minHeight: 48, justifyContent: 'center', paddingLeft: 12 },
  tips: { marginTop: 12, flexDirection: 'row', gap: 8 },
  tip: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderWidth: 1, borderRadius: 24 },
  tipText: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },

  payment: { borderWidth: 1, borderRadius: 20 },
  payRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14 },
  payHint: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 4 },
  payWay: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14 },
  payMain: { flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 14 },
  payTitle: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  divided: { borderTopWidth: 1 },
  removeCoupon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },

  footer: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1 },
  footerFit: { width: '100%', maxWidth: 720, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 18 },
  footerAmount: { fontSize: mS(21), lineHeight: mS(27), fontWeight: '800', letterSpacing: -0.4 },
});
