import { Modal, View, FlatList, TouchableOpacity, Platform, ToastAndroid, StyleSheet, Alert, ActivityIndicator, ScrollView } from "react-native";
import React, { useEffect, useState } from "react";
import { Text } from "../../Components";
import { Styles } from "../../lib/styles";
import { DriverIcon, ProDriverIcon } from '../../assets/svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Button from "../../Components/Button";
import colors from "../../constant/colors";
import fonts from "../../constant/fonts";
import { Trip } from "../../types/trip";
import { useCreateTripMutation, useGetPricingMutation } from "../../service/userApi";
import { useDispatch, useSelector } from "react-redux";
import { useNavigation, NavigationProp } from "@react-navigation/native";
import { BookedTripScreen_Nav, SearchDriverScreen_Nav, userMapTest_nav } from "../../Navigations/navigations";
import { hS, mS, vS } from "../../lib/responsive";
import CouponModal from "../../Components/CouponModal";
import CouponSuccessModal from '../../Components/CouponSuccessModal';
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSocket } from "../../Socket/SocketContext";
import { useLocation } from "../../hooks/useLocation";
import { addTripToArray, setActiveTrip } from "../../redux/tripSlice";
import { RootState } from "../../redux/store";
import { useAppTheme } from "../../hooks/useAppTheme";

export type DriverCategoryKey = 'normal' | 'elite' | 'premium';

export interface DriverCategoryMeta {
    key: DriverCategoryKey;
    displayName: string;
    tagline: string;
    badgeText: string;
    isRecommended?: boolean;
    rating: string;
    experience: string;
    vehicleCapability: string;
    shortDescription: string;
    fullDescription: string;
    features: string[];
    benefits: string[];
    eligibility: string[];
    accentColor: string;
    badgeBg: string;
    badgeTextColor: string;
    iconName: string;
}

export const DRIVER_CATEGORIES_METADATA: Record<DriverCategoryKey, DriverCategoryMeta> = {
    normal: {
        key: 'normal',
        displayName: 'Normal',
        tagline: 'Standard Verified City Driver',
        badgeText: 'STANDARD',
        rating: '4.0+ ★',
        experience: '2+ Yrs Exp',
        vehicleCapability: 'Hatchbacks & Sedans (MT / AT)',
        shortDescription: 'Verified drivers for everyday city commuting, local errands, and budget-friendly travel.',
        fullDescription: 'T2Drive Normal drivers are fully verified, police-cleared professionals suited for daily office commutes, local errands, and economical point-to-point travel with manual and automatic vehicles.',
        features: [
            'Police background check & document verified',
            'Valid commercial/private driving license',
            'Proficient in standard manual & automatic cars',
            'GPS navigation & real-time trip tracking'
        ],
        benefits: [
            'Most affordable and cost-effective fares',
            'Quick local pickup for everyday travel needs',
            'Safety assured: In-app SOS and live tracking',
            'Clear upfront fare with transparent allowance'
        ],
        eligibility: [
            'Minimum 2+ years of verified driving experience',
            'Clean driving license with zero active suspensions',
            'Consistent rating of 4.0 or above on the platform',
            'Cleared city route navigation and road safety test'
        ],
        accentColor: '#2563EB',
        badgeBg: '#EFF6FF',
        badgeTextColor: '#1D4ED8',
        iconName: 'steering'
    },
    elite: {
        key: 'elite',
        displayName: 'Elite',
        tagline: 'Top-Rated Highway & City Expert',
        badgeText: 'RECOMMENDED',
        isRecommended: true,
        rating: '4.7+ ★',
        experience: '5+ Yrs Exp',
        vehicleCapability: 'Sedans, SUVs, MPVs & Crossovers',
        shortDescription: 'Top-rated expert drivers specialized for long highway trips, outstation, night drives, and SUVs.',
        fullDescription: 'T2Drive Elite represents our top-rated 20% driver network with 5+ years of driving expertise. Highly skilled in long-distance highway cruising, peak-traffic navigation, night travel, and handling sedans, SUVs, and MPVs.',
        features: [
            'Top 20% highest rated driver network on T2Drive',
            'Certified for highway, ghat road & night driving',
            'Expertise across Sedans, Compact/Full SUVs & MPVs',
            'Priority driver allocation for faster dispatch'
        ],
        benefits: [
            'Smooth highway cruising & relaxed, fatigue-free travel',
            'High customer satisfaction score (98%+ rating)',
            'Punctual arrival with prioritized dispatch',
            'Complimentary route planning and toll optimization'
        ],
        eligibility: [
            'Minimum 5+ years of professional driving experience',
            'Consistent customer rating of 4.7★ or above',
            'Flawless driving record with zero at-fault incidents',
            'Certified in defensive driving & highway safety protocols'
        ],
        accentColor: '#D97706',
        badgeBg: '#FEF3C7',
        badgeTextColor: '#B45309',
        iconName: 'star-circle'
    },
    premium: {
        key: 'premium',
        displayName: 'Premium',
        tagline: 'VIP Chauffeur & Luxury Experience',
        badgeText: 'VIP EXECUTIVE',
        rating: '4.9+ ★',
        experience: '10+ Yrs Exp',
        vehicleCapability: 'Luxury Marques (BMW, Audi, Merc) & Automatics',
        shortDescription: 'Uniform-groomed executive chauffeurs with mastery over luxury marques and VIP client service.',
        fullDescription: 'T2Drive Premium is our flagship chauffeur service. Impeccably groomed executive chauffeurs trained in corporate etiquette, discreet client hospitality, and specialized handling of luxury European brands, premium dual-clutch automatics, and VIP delegations.',
        features: [
            'Executive uniform-groomed chauffeur service',
            'Mastery of luxury marques (BMW, Audi, Mercedes, Volvo)',
            'Strict privacy, non-disclosure & VIP confidentiality',
            'White-glove luggage assistance & door etiquette'
        ],
        benefits: [
            'Unmatched riding comfort with ultra-smooth braking',
            'Perfect for weddings, corporate executives & luxury vehicles',
            'Dedicated 24/7 priority concierge support',
            'Guaranteed highest-tier chauffeur dispatch'
        ],
        eligibility: [
            'Minimum 10+ years of professional driving experience',
            'Stellar rating of 4.9★ or above across 500+ completed rides',
            'Corporate hospitality and chauffeur grooming certification',
            'Verified proficiency across high-end luxury vehicle platforms'
        ],
        accentColor: '#7C3AED',
        badgeBg: '#F3E8FF',
        badgeTextColor: '#6D28D9',
        iconName: 'crown'
    }
};

export const normalizeCategoryKey = (rawName?: string): DriverCategoryKey => {
    if (!rawName) return 'normal';
    const lower = rawName.toLowerCase();
    if (lower.includes('premium')) return 'premium';
    if (lower.includes('elite') || lower.includes('pro')) return 'elite';
    return 'normal';
};

export const getCategoryDetails = (rawName?: string): DriverCategoryMeta => {
    const key = normalizeCategoryKey(rawName);
    return DRIVER_CATEGORIES_METADATA[key];
};

interface ComparisonRow {
    feature: string;
    icon: string;
    normal: string;
    elite: string;
    premium: string;
}

const COMPARISON_ROWS: ComparisonRow[] = [
    {
        feature: 'Target Trip Type',
        icon: 'map-marker-path',
        normal: 'Daily city commutes & errands',
        elite: 'Highway, outstation & family trips',
        premium: 'VIP travel, business & luxury events'
    },
    {
        feature: 'Driver Rating',
        icon: 'star',
        normal: '4.0+ ★ Rating',
        elite: '4.7+ ★ Top-Rated',
        premium: '4.9+ ★ Master Chauffeur'
    },
    {
        feature: 'Driving Experience',
        icon: 'clock-time-four-outline',
        normal: '2+ Years Exp',
        elite: '5+ Years Exp',
        premium: '10+ Years Exp'
    },
    {
        feature: 'Vehicle Handling',
        icon: 'car-side',
        normal: 'Hatchbacks & Sedans (MT/AT)',
        elite: 'Sedans, SUVs, MPVs & Crossovers',
        premium: 'Luxury Marques & Premium Automatics'
    },
    {
        feature: 'Grooming & Attire',
        icon: 'account-tie',
        normal: 'Clean Semi-Formal',
        elite: 'Professional Attire',
        premium: 'Executive Uniformed Chauffeur'
    },
    {
        feature: 'Dispatch Priority',
        icon: 'flash-outline',
        normal: 'Standard Queue',
        elite: 'Priority Match',
        premium: 'Instant VIP Dedicated Dispatch'
    },
    {
        feature: 'Route & Navigation',
        icon: 'compass-outline',
        normal: 'Standard GPS Navigation',
        elite: 'Toll & Traffic Route Optimization',
        premium: 'White-Glove Route Coordination'
    }
];

interface SelectionPageProps {
    screenName: string;
    service: string;
    TripPayload: Partial<Trip>;
    setTripPayload: React.Dispatch<React.SetStateAction<Partial<Trip>>>;
}

interface OptionModal {
    id: string;
    name: string;
    categoryKey?: DriverCategoryKey;
    Description: string;
    Price: number;
    allowance: number;
    rawType?: string;
}

export default function DriverSelectionPage({ screenName, service, TripPayload, setTripPayload }: SelectionPageProps) {
    const { colors: appColors, isDark } = useAppTheme();
    const navigation = useNavigation<NavigationProp<any>>();
    const dispatch = useDispatch();
    const insets = useSafeAreaInsets();
    const { socket, joinTripRoom } = useSocket();
    const { getAddressFromCoords } = useLocation();
    const [createTrip] = useCreateTripMutation();
    const [getPricing] = useGetPricingMutation();
    const [visible, setVisible] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isFetchingDrivers, setIsFetchingDrivers] = useState(true);
    const [selectedDriver, setSelectedDriver] = useState<string>("");
    const localuser = useSelector((state: RootState) => state.userSlice.user);

    // Coupon State
    const [isCouponModalVisible, setIsCouponModalVisible] = useState(false);
    const [isSuccessModalVisible, setIsSuccessModalVisible] = useState(false);
    const [isInfoModalVisible, setIsInfoModalVisible] = useState(false);
    const [selectedInfoTab, setSelectedInfoTab] = useState<'categories' | 'comparison' | 'fare'>('categories');
    const [selectedInfoCategory, setSelectedInfoCategory] = useState<DriverCategoryKey>('elite');
    const [showPolicyModal, setShowPolicyModal] = useState(false);
    const [appliedCoupon, setAppliedCoupon] = useState<{ id: string, code: string, discount: number } | null>(null);
    const [options, setOptions] = useState<OptionModal[]>([]);

    const [modalData, setModalData] = useState<OptionModal>();
    const selectedOptionData = options.find(option => option.id === selectedDriver);
    const baseFare = selectedOptionData ? selectedOptionData.Price : (options[0]?.Price ?? 0);
    const [updatedTip, setUpdatedTip] = useState<number>(0);

    const tips = ['+20', '+30', '+40'];
    const CashOffer = [
        { name: 'Cash', iconName: 'currency-inr' },
        { name: 'Offers', iconName: 'brightness-percent' },
    ];

    const handleAddTip = (tipStr: string) => {
        if (!selectedDriver) {
            Alert.alert('Selection Required', 'Please select a driver category before adding a tip.');
            return;
        }

        const tipValue = parseFloat(tipStr.replace('+', ''));
        const newTipValue = updatedTip === tipValue ? 0 : tipValue;
        setUpdatedTip(newTipValue);

        const currentOption = options.find(o => o.id === selectedDriver);

        if (currentOption) {
            const discount = appliedCoupon?.discount || 0;
            const allowance = currentOption.allowance + newTipValue;
            const totalFare = currentOption.Price + allowance - discount;

            setTripPayload((prev: any) => ({
                ...prev,
                driver_allowance: allowance,
                total_fare: Math.max(0, totalFare)
            }));
        }
    };

    const handleBookRide = async () => {
        if (isLoading) return;
        setIsLoading(true);
        try {
            const finalPayload = {
                ...TripPayload,
                coupon_code: appliedCoupon?.code,
                discount: appliedCoupon?.discount || 0,
                applied_coupon_id: appliedCoupon?.id
            };
            console.log(finalPayload, "finalPayload");
            const result = await createTrip(finalPayload).unwrap();
            console.log(result, "result");
            if (result.success) {
                if (Platform.OS === 'android') {
                    ToastAndroid.show(result.message, ToastAndroid.SHORT);
                }

                // Optimistic Redux update for immediate UI response
                dispatch(addTripToArray(result.data));
                dispatch(setActiveTrip(result.data));

                joinTripRoom(result.data.trip_id, result.data.user_id || 'USER', 'USER');
                navigation.navigate(BookedTripScreen_Nav, result.data);
            }
        } catch (error: any) {
            if (error?.data?.message) {
                console.log(error.data, "error");
                Alert.alert('Booking Failed', error.data.message);
            } else {
                Alert.alert('Booking Failed', 'Unable to create booking at the moment. Please try again.');
            }
            console.log(error, "error");
        } finally {
            setIsLoading(false);
        }
    };

    const handleApplyCoupon = (coupon: any, discountAmount: number) => {
        setAppliedCoupon({
            id: coupon.id,
            code: coupon.code,
            discount: discountAmount
        });

        if (selectedDriver) {
            const currentOption = options.find(o => o.id === selectedDriver);
            if (currentOption) {
                const totalFare = currentOption.Price + currentOption.allowance + (updatedTip || 0) - discountAmount;
                setTripPayload((prev: any) => ({
                    ...prev,
                    discount: discountAmount,
                    total_fare: Math.max(0, totalFare),
                    applied_coupon_id: coupon.id
                }));
            }
        }

        setIsCouponModalVisible(false);
        setTimeout(() => {
            setIsSuccessModalVisible(true);
        }, 500);
    };

    const handleRemoveCoupon = () => {
        setAppliedCoupon(null);
        if (selectedDriver) {
            const currentOption = options.find(o => o.id === selectedDriver);
            if (currentOption) {
                const totalFare = currentOption.Price + currentOption.allowance + (updatedTip || 0);
                setTripPayload((prev: any) => ({
                    ...prev,
                    discount: 0,
                    total_fare: totalFare,
                    applied_coupon_id: undefined,
                    coupon_code: undefined
                }));
            }
        }
    };

    const parseScheduledDate = (dateString: any) => {
        if (!dateString) return { day: null, time: null };

        const date = new Date(dateString);

        if (isNaN(date.getTime())) {
            Alert.alert('Invalid Date', 'Please try again later.');
            return { day: null, time: null };
        }

        const days = [
            "sunday",
            "monday",
            "tuesday",
            "wednesday",
            "thursday",
            "friday",
            "saturday"
        ];

        const day = days[date.getDay()];

        const hours = date.getHours().toString().padStart(2, "0");
        const minutes = date.getMinutes().toString().padStart(2, "0");
        const time = `${hours}:${minutes}`;

        return { day, time };
    };

    const selectCategoryOption = (option: OptionModal) => {
        setSelectedDriver(option.id);
        const discount = appliedCoupon?.discount || 0;
        const totalFare = option.Price + option.allowance + (updatedTip || 0) - discount;
        setTripPayload((prev) => ({
            ...prev,
            driver_allowance: option.allowance,
            base_fare: option.Price,
            discount: discount,
            total_fare: Math.max(0, totalFare),
            applied_coupon_id: appliedCoupon?.id
        }));
    };

    useEffect(() => {
        const loadData = async () => {
            if (!TripPayload.distance_km || !TripPayload.trip_duration_minutes) return;
            setIsFetchingDrivers(true);
            try {
                const fromAddress = await getAddressFromCoords(
                    Number(TripPayload.pickup_lat),
                    Number(TripPayload.pickup_lng)
                );

                const toAddress = await getAddressFromCoords(
                    Number(TripPayload.drop_lat),
                    Number(TripPayload.drop_lng)
                );
                const actualStartDate = TripPayload?.booking_type === "LIVE" ? new Date() : new Date(TripPayload.scheduled_start_time || new Date());
                const { day, time } = parseScheduledDate(actualStartDate);

                const payload = {
                    distance_km: TripPayload.distance_km,
                    duration_min: TripPayload.trip_duration_minutes,
                    ride_type: TripPayload.ride_type,
                    ...(TripPayload.ride_type?.includes('OUTSTATION') && { days: TripPayload.package_hours ? Math.ceil(TripPayload.package_hours / 24) : 1 }),
                    scheduled_at: actualStartDate.toISOString(),
                    day,
                    time,
                    from_area: fromAddress?.area,
                    from_district: fromAddress?.district,
                    to_area: toAddress?.area,
                    to_district: toAddress?.district,
                };

                const result = await getPricing(payload).unwrap();
                console.log(result, TripPayload, "result", payload);

                let mappedOptions: OptionModal[] = [];
                const rideOptions = result?.data?.ride_options || [];

                if (rideOptions.length > 0) {
                    mappedOptions = rideOptions.map((item: any, index: number) => {
                        const cat = getCategoryDetails(item.ride_type || (index === 0 ? 'normal' : index === 1 ? 'elite' : 'premium'));
                        return {
                            id: index.toString(),
                            name: cat.displayName,
                            categoryKey: cat.key,
                            Description: item.vehicle_type_description || cat.shortDescription,
                            Price: item.fare_details?.total_fare || item.total_fare || 0,
                            allowance: item.fare_details?.time_charge || item.allowance || 0,
                            rawType: item.ride_type
                        };
                    });
                } else {
                    // Fallback to standard 3 tiers if empty
                    mappedOptions = [
                        { id: '0', name: 'Normal', categoryKey: 'normal', Description: DRIVER_CATEGORIES_METADATA.normal.shortDescription, Price: 300, allowance: 50, rawType: 'normal' },
                        { id: '1', name: 'Elite', categoryKey: 'elite', Description: DRIVER_CATEGORIES_METADATA.elite.shortDescription, Price: 420, allowance: 60, rawType: 'elite' },
                        { id: '2', name: 'Premium', categoryKey: 'premium', Description: DRIVER_CATEGORIES_METADATA.premium.shortDescription, Price: 550, allowance: 80, rawType: 'premium' }
                    ];
                }

                setOptions(mappedOptions);

                // Auto-select recommended (Elite if available, or first option)
                if (mappedOptions.length > 0) {
                    const eliteOption = mappedOptions.find(o => o.categoryKey === 'elite') || mappedOptions[0];
                    setSelectedDriver((prev) => {
                        const stillValid = mappedOptions.some(o => o.id === prev);
                        if (stillValid) return prev;

                        const discount = appliedCoupon?.discount || 0;
                        const totalFare = eliteOption.Price + eliteOption.allowance - discount;
                        setTripPayload((p) => ({
                            ...p,
                            driver_allowance: eliteOption.allowance,
                            base_fare: eliteOption.Price,
                            discount: discount,
                            total_fare: Math.max(0, totalFare),
                            applied_coupon_id: appliedCoupon?.id
                        }));
                        return eliteOption.id;
                    });
                }
            } catch (error) {
                console.error("Error fetching pricing:", error);
                // Safe fallback options so users can still preview and choose
                const fallbackOptions: OptionModal[] = [
                    { id: '0', name: 'Normal', categoryKey: 'normal', Description: DRIVER_CATEGORIES_METADATA.normal.shortDescription, Price: 300, allowance: 50, rawType: 'normal' },
                    { id: '1', name: 'Elite', categoryKey: 'elite', Description: DRIVER_CATEGORIES_METADATA.elite.shortDescription, Price: 420, allowance: 60, rawType: 'elite' },
                    { id: '2', name: 'Premium', categoryKey: 'premium', Description: DRIVER_CATEGORIES_METADATA.premium.shortDescription, Price: 550, allowance: 80, rawType: 'premium' }
                ];
                setOptions(fallbackOptions);
                setSelectedDriver('1');
            } finally {
                setIsFetchingDrivers(false);
            }
        };

        loadData();
    }, [
        TripPayload.distance_km,
        TripPayload.trip_duration_minutes,
        TripPayload.pickup_lat,
        TripPayload.pickup_lng,
        TripPayload.drop_lat,
        TripPayload.drop_lng,
        TripPayload.booking_type,
        TripPayload.scheduled_start_time,
        TripPayload.ride_type
    ]);

    const activeInfoCatMeta = DRIVER_CATEGORIES_METADATA[selectedInfoCategory];

    return (
        <View style={[styles.mainContainer, {
            paddingBottom: insets.bottom,
            backgroundColor: appColors.background
        }]}>
            {/* --- LIST SECTION --- */}
            <View style={styles.listSection}>
                {/* Header with Title and Compare Button */}
                <View style={[styles.headerContainer, { borderBottomColor: appColors.border }]}>
                    <View style={{ flex: 1 }}>
                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.headerTitle, { color: appColors.text }]}>
                            Choose Driver Category
                        </Text>
                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.headerSubtitle, { color: appColors.secondaryText }]}>
                            Select based on driver rating, expertise & vehicle comfort
                        </Text>
                    </View>
                    <TouchableOpacity
                        style={[styles.comparePillBtn, {
                            backgroundColor: isDark ? 'rgba(59, 130, 246, 0.15)' : '#EFF6FF',
                            borderColor: isDark ? 'rgba(59, 130, 246, 0.4)' : '#BFDBFE'
                        }]}
                        onPress={() => {
                            if (options.length > 0) {
                                setModalData(selectedOptionData || options[0]);
                            }
                            setSelectedInfoTab('comparison');
                            setIsInfoModalVisible(true);
                        }}
                    >
                        <MaterialCommunityIcons name="compare-horizontal" size={mS(16)} color={appColors.primary} />
                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.comparePillText, { color: appColors.primary }]}>
                            Compare All
                        </Text>
                    </TouchableOpacity>
                </View>

                {isFetchingDrivers ? (
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                        <ActivityIndicator size="large" color={appColors.primary} />
                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ marginTop: vS(12), color: appColors.secondaryText, fontSize: mS(14) }}>
                            Finding the best driver categories for you...
                        </Text>
                    </View>
                ) : (
                    <FlatList
                        data={options}
                        keyExtractor={(item) => item.id}
                        showsVerticalScrollIndicator={false}
                        style={styles.flatListStyle}
                        contentContainerStyle={styles.flatListContent}
                        renderItem={({ item }) => {
                            const isSelected = selectedDriver === item.id;
                            const cat = getCategoryDetails(item.rawType || item.name);
                            const itemPrice = (
                                item.Price +
                                item.allowance +
                                (isSelected ? (updatedTip || 0) : 0) -
                                (isSelected ? (appliedCoupon?.discount || 0) : 0)
                            );

                            return (
                                <TouchableOpacity
                                    style={[
                                        styles.driverCard,
                                        { backgroundColor: appColors.card, borderColor: appColors.border },
                                        isSelected && {
                                            backgroundColor: isDark ? 'rgba(59, 130, 246, 0.12)' : '#F0F7FF',
                                            borderColor: appColors.primary,
                                            borderWidth: 2
                                        }
                                    ]}
                                    onPress={() => selectCategoryOption(item)}
                                >
                                    {/* Top Row: Category Badge + Allowance Pill */}
                                    <View style={styles.cardTopRow}>
                                        <View style={[styles.categoryBadge, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : cat.badgeBg }]}>
                                            <MaterialCommunityIcons
                                                name={cat.key === 'elite' ? 'star' : cat.key === 'premium' ? 'crown' : 'shield-check'}
                                                size={mS(12)}
                                                color={cat.badgeTextColor}
                                                style={{ marginRight: hS(4) }}
                                            />
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.categoryBadgeText, { color: cat.badgeTextColor }]}>
                                                {cat.badgeText}
                                            </Text>
                                        </View>

                                        <TouchableOpacity
                                            style={[styles.allowanceBadge, { backgroundColor: isDark ? 'rgba(22, 163, 74, 0.12)' : '#F0FDF4' }]}
                                            onPress={() => {
                                                setModalData(item);
                                                setVisible(true);
                                            }}
                                        >
                                            <MaterialCommunityIcons name="check-circle" color={'#16A34A'} size={mS(13)} />
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={styles.allowanceText}>Allowance</Text>
                                            <MaterialCommunityIcons name="information-outline" color={'#16A34A'} size={mS(13)} />
                                        </TouchableOpacity>
                                    </View>

                                    {/* Middle Row: Icon + Details + Price & Radio */}
                                    <View style={styles.cardMainRow}>
                                        {/* Icon Container */}
                                        <View style={[styles.driverIconContainer, {
                                            backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : (cat.key === 'elite' ? '#FFFBEB' : cat.key === 'premium' ? '#F5F3FF' : '#F8FAFC'),
                                            borderColor: cat.accentColor + '40',
                                            borderWidth: 1
                                        }]}>
                                            <MaterialCommunityIcons
                                                name={cat.iconName}
                                                size={mS(28)}
                                                color={cat.accentColor}
                                            />
                                        </View>

                                        {/* Info Column */}
                                        <View style={styles.driverInfoContainer}>
                                            <View style={styles.rowBetween}>
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.driverLabel, { color: appColors.text }]}>
                                                    T2Drive <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ color: cat.accentColor, fontWeight: '800' }}>{cat.displayName}</Text>
                                                </Text>

                                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.priceLabel, { color: appColors.text }]}>
                                                        ₹{itemPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </Text>
                                                    <View style={[styles.selectionRadio, {
                                                        borderColor: isSelected ? appColors.primary : appColors.border,
                                                        backgroundColor: isSelected ? appColors.primary : 'transparent'
                                                    }]}>
                                                        {isSelected && <MaterialCommunityIcons name="check" size={mS(13)} color="#FFFFFF" />}
                                                    </View>
                                                </View>
                                            </View>

                                            {/* Micro-specs: Rating, Experience, Vehicle */}
                                            <View style={styles.microSpecsRow}>
                                                <View style={[styles.microSpecPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9' }]}>
                                                    <MaterialCommunityIcons name="star" size={mS(11)} color="#D97706" />
                                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.microSpecText, { color: appColors.text }]}>
                                                        {cat.rating}
                                                    </Text>
                                                </View>
                                                <View style={[styles.microSpecPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9' }]}>
                                                    <MaterialCommunityIcons name="clock-time-four-outline" size={mS(11)} color={appColors.secondaryText} />
                                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.microSpecText, { color: appColors.text }]}>
                                                        {cat.experience}
                                                    </Text>
                                                </View>
                                            </View>

                                            {/* Short Description */}
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.descText, { color: appColors.secondaryText }]} numberOfLines={2}>
                                                {item.Description || cat.shortDescription}
                                            </Text>
                                        </View>
                                    </View>

                                    {/* Bottom Row: View Benefits & Eligibility Link */}
                                    <View style={[styles.cardFooterRow, { borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9' }]}>
                                        <TouchableOpacity
                                            style={styles.benefitsLinkBtn}
                                            onPress={() => {
                                                setModalData(item);
                                                setSelectedInfoCategory(cat.key);
                                                setSelectedInfoTab('categories');
                                                setIsInfoModalVisible(true);
                                            }}
                                        >
                                            <MaterialCommunityIcons name="shield-check-outline" size={mS(14)} color={appColors.primary} />
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.benefitsLinkText, { color: appColors.primary }]}>
                                                Benefits & Eligibility Criteria
                                            </Text>
                                            <MaterialCommunityIcons name="chevron-right" size={mS(16)} color={appColors.primary} />
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={styles.fareInfoIconBtn}
                                            onPress={() => {
                                                setModalData(item);
                                                setSelectedInfoTab('fare');
                                                setIsInfoModalVisible(true);
                                            }}
                                        >
                                            <MaterialCommunityIcons name="receipt-outline" size={mS(14)} color={appColors.secondaryText} />
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.fareInfoIconText, { color: appColors.secondaryText }]}>
                                                Fare Breakdown
                                            </Text>
                                        </TouchableOpacity>
                                    </View>
                                </TouchableOpacity>
                            );
                        }}
                    />
                )}
            </View>

            {/* --- FOOTER SECTION (STAYS AT BOTTOM) --- */}
            <View style={[styles.footerContainer, { backgroundColor: appColors.card, borderColor: appColors.border, borderTopWidth: isDark ? 1 : 0 }]}>
                {/* Tip Section */}
                <View style={styles.footerRow}>
                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.footerLabel, { color: appColors.text }]}>Add a Tip</Text>
                    <View style={styles.chipGroup}>
                        {tips.map((tip, index) => {
                            const tipValue = parseFloat(tip.replace('+', ''));
                            const isTipSelected = updatedTip === tipValue;
                            return (
                                <TouchableOpacity
                                    key={index}
                                    style={[
                                        styles.tipChip,
                                        {
                                            backgroundColor: isTipSelected
                                                ? (isDark ? 'rgba(59, 130, 246, 0.15)' : '#EFF6FF')
                                                : (isDark ? appColors.background : '#F8FAFC'),
                                            borderColor: isTipSelected ? appColors.primary : appColors.border,
                                            borderWidth: isTipSelected ? 1.5 : 1
                                        }
                                    ]}
                                    onPress={() => handleAddTip(tip)}
                                >
                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.tipText, { color: isTipSelected ? appColors.primary : appColors.secondaryText }]}>{tip}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>

                {/* Payment Methods */}
                <View style={styles.footerRow}>
                    {CashOffer.map((item, index) => (
                        <TouchableOpacity
                            key={index}
                            style={[
                                styles.paymentMethod,
                                {
                                    backgroundColor: isDark ? appColors.background : '#F8FAFC',
                                    borderColor: item.name === 'Offers' && appliedCoupon ? colors.primary : 'transparent',
                                    borderWidth: item.name === 'Offers' && appliedCoupon ? 1 : 0
                                }
                            ]}
                            onPress={() => {
                                if (item.name === 'Offers') {
                                    setIsCouponModalVisible(true);
                                }
                            }}
                        >
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[
                                styles.methodLabel,
                                { color: item.name === 'Offers' && appliedCoupon ? colors.primary : appColors.text }
                            ]}>
                                {item.name === 'Offers' && appliedCoupon ? appliedCoupon.code : item.name}
                            </Text>
                            <MaterialCommunityIcons
                                name={item.name === 'Offers' && appliedCoupon ? "tag-text" : item.iconName}
                                size={mS(18)}
                                color={item.name === 'Offers' && appliedCoupon ? colors.primary : appColors.secondaryText}
                            />
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Action Button */}
                <Button
                    disabled={!selectedDriver || isLoading}
                    loading={isLoading}
                    onPress={handleBookRide}
                    style={[styles.bookBtn, { opacity: (!selectedDriver || isLoading) ? 0.6 : 1 }]}
                >
                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={styles.bookBtnText}>
                        {selectedOptionData ? `Book ${selectedOptionData.name} Driver` : 'Book a Ride'}
                    </Text>
                </Button>
            </View>

            {/* --- ALLOWANCE MODAL --- */}
            <Modal statusBarTranslucent navigationBarTranslucent transparent animationType="fade" visible={visible} onRequestClose={() => setVisible(false)}>
                <View style={[styles.modalOverlay, { backgroundColor: "rgba(0,0,0,0.6)" }]}>
                    <View style={[styles.modalContent, { backgroundColor: appColors.card, borderColor: appColors.border, borderWidth: isDark ? 1 : 0 }]}>
                        <View style={styles.rowBetween}>
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.modalTitle, { color: appColors.text }]}>
                                Allowance Detail ₹{((modalData?.allowance || 0) + (selectedDriver === modalData?.id ? (updatedTip || 0) : 0)).toFixed(2)}
                            </Text>
                            <TouchableOpacity onPress={() => setVisible(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <MaterialCommunityIcons name="close" size={mS(22)} color={appColors.text} />
                            </TouchableOpacity>
                        </View>
                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.modalBody, { color: appColors.secondaryText }]}>
                            Cab Ride cost (₹{(modalData?.Price || 0).toFixed(2)}) + Allowance (₹{((modalData?.allowance || 0) + (selectedDriver === modalData?.id ? (updatedTip || 0) : 0)).toFixed(2)})
                            {"\n"}(driver’s return travel to ensure fair pricing).
                        </Text>
                    </View>
                </View>
            </Modal>

            {/* --- COMPREHENSIVE CATEGORY & FARE GUIDE MODAL --- */}
            <Modal
                statusBarTranslucent={false}
                visible={isInfoModalVisible}
                animationType="slide"
                onRequestClose={() => setIsInfoModalVisible(false)}
            >
                <View style={{ flex: 1, backgroundColor: appColors.background, paddingTop: insets.top }}>
                    {/* Modal Top Bar */}
                    <View style={[styles.modalHeaderBar, { borderBottomColor: appColors.border }]}>
                        <TouchableOpacity
                            onPress={() => setIsInfoModalVisible(false)}
                            style={{ padding: mS(6), marginLeft: -mS(6) }}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            <MaterialCommunityIcons name="close" size={mS(24)} color={appColors.text} />
                        </TouchableOpacity>
                        <View style={{ marginLeft: hS(10), flex: 1 }}>
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.modalHeaderTitle, { color: appColors.text }]}>
                                Driver Categories & Fare Guide
                            </Text>
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.modalHeaderSubtitle, { color: appColors.secondaryText }]}>
                                Features, benefits, eligibility & comparison
                            </Text>
                        </View>
                    </View>

                    {/* Segmented Top Tabs */}
                    <View style={[styles.tabSegmentContainer, { backgroundColor: isDark ? appColors.card : '#F1F5F9' }]}>
                        <TouchableOpacity
                            style={[
                                styles.tabSegmentBtn,
                                selectedInfoTab === 'categories' && [styles.tabSegmentBtnActive, { backgroundColor: appColors.background }]
                            ]}
                            onPress={() => setSelectedInfoTab('categories')}
                        >
                            <MaterialCommunityIcons
                                name="card-account-details-outline"
                                size={mS(16)}
                                color={selectedInfoTab === 'categories' ? appColors.primary : appColors.secondaryText}
                            />
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[
                                styles.tabSegmentText,
                                { color: selectedInfoTab === 'categories' ? appColors.primary : appColors.secondaryText },
                                selectedInfoTab === 'categories' && { fontWeight: '700' }
                            ]}>
                                Features & Benefits
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.tabSegmentBtn,
                                selectedInfoTab === 'comparison' && [styles.tabSegmentBtnActive, { backgroundColor: appColors.background }]
                            ]}
                            onPress={() => setSelectedInfoTab('comparison')}
                        >
                            <MaterialCommunityIcons
                                name="compare-horizontal"
                                size={mS(16)}
                                color={selectedInfoTab === 'comparison' ? appColors.primary : appColors.secondaryText}
                            />
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[
                                styles.tabSegmentText,
                                { color: selectedInfoTab === 'comparison' ? appColors.primary : appColors.secondaryText },
                                selectedInfoTab === 'comparison' && { fontWeight: '700' }
                            ]}>
                                Compare All
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.tabSegmentBtn,
                                selectedInfoTab === 'fare' && [styles.tabSegmentBtnActive, { backgroundColor: appColors.background }]
                            ]}
                            onPress={() => setSelectedInfoTab('fare')}
                        >
                            <MaterialCommunityIcons
                                name="receipt-outline"
                                size={mS(16)}
                                color={selectedInfoTab === 'fare' ? appColors.primary : appColors.secondaryText}
                            />
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[
                                styles.tabSegmentText,
                                { color: selectedInfoTab === 'fare' ? appColors.primary : appColors.secondaryText },
                                selectedInfoTab === 'fare' && { fontWeight: '700' }
                            ]}>
                                Fare Breakdown
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* Scrollable Content Based on Tab */}
                    <ScrollView
                        style={{ flex: 1 }}
                        contentContainerStyle={styles.modalScrollContent}
                        showsVerticalScrollIndicator={false}
                    >
                        {/* TAB 1: FEATURES, BENEFITS & ELIGIBILITY */}
                        {selectedInfoTab === 'categories' && (
                            <View>
                                {/* Category Selection Pills */}
                                <View style={styles.categoryPillsContainer}>
                                    {(['normal', 'elite', 'premium'] as DriverCategoryKey[]).map((catKey) => {
                                        const c = DRIVER_CATEGORIES_METADATA[catKey];
                                        const isTabActive = selectedInfoCategory === catKey;
                                        return (
                                            <TouchableOpacity
                                                key={catKey}
                                                style={[
                                                    styles.categoryFilterPill,
                                                    {
                                                        backgroundColor: isTabActive
                                                            ? (isDark ? 'rgba(59, 130, 246, 0.2)' : c.badgeBg)
                                                            : (isDark ? appColors.card : '#F8FAFC'),
                                                        borderColor: isTabActive ? c.accentColor : appColors.border,
                                                        borderWidth: isTabActive ? 2 : 1
                                                    }
                                                ]}
                                                onPress={() => setSelectedInfoCategory(catKey)}
                                            >
                                                <MaterialCommunityIcons
                                                    name={catKey === 'elite' ? 'star' : catKey === 'premium' ? 'crown' : 'shield-check'}
                                                    size={mS(14)}
                                                    color={isTabActive ? c.accentColor : appColors.secondaryText}
                                                />
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[
                                                    styles.categoryFilterText,
                                                    { color: isTabActive ? c.badgeTextColor : appColors.secondaryText },
                                                    isTabActive && { fontWeight: '800' }
                                                ]}>
                                                    {c.displayName}
                                                    {c.isRecommended ? ' ⭐' : ''}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>

                                {/* Active Category Banner */}
                                <View style={[styles.categoryBannerCard, {
                                    backgroundColor: appColors.card,
                                    borderColor: activeInfoCatMeta.accentColor + '60',
                                    borderWidth: 1.5
                                }]}>
                                    <View style={styles.bannerHeaderRow}>
                                        <View style={[styles.bannerIconBox, { backgroundColor: activeInfoCatMeta.accentColor + '15' }]}>
                                            <MaterialCommunityIcons
                                                name={activeInfoCatMeta.iconName}
                                                size={mS(26)}
                                                color={activeInfoCatMeta.accentColor}
                                            />
                                        </View>
                                        <View style={{ flex: 1, marginLeft: hS(12) }}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.bannerTitle, { color: appColors.text }]}>
                                                    T2Drive {activeInfoCatMeta.displayName}
                                                </Text>
                                                <View style={[styles.categoryBadge, { backgroundColor: activeInfoCatMeta.badgeBg }]}>
                                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.categoryBadgeText, { color: activeInfoCatMeta.badgeTextColor }]}>
                                                        {activeInfoCatMeta.badgeText}
                                                    </Text>
                                                </View>
                                            </View>
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.bannerTagline, { color: activeInfoCatMeta.accentColor }]}>
                                                {activeInfoCatMeta.tagline}
                                            </Text>
                                        </View>
                                    </View>

                                    {/* Description */}
                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.bannerDescription, { color: appColors.secondaryText }]}>
                                        {activeInfoCatMeta.fullDescription}
                                    </Text>

                                    {/* 3 Key Spec Badges */}
                                    <View style={styles.specsGrid}>
                                        <View style={[styles.specGridItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC' }]}>
                                            <MaterialCommunityIcons name="star-circle" size={mS(18)} color="#D97706" />
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.specGridValue, { color: appColors.text }]}>
                                                {activeInfoCatMeta.rating}
                                            </Text>
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.specGridLabel, { color: appColors.secondaryText }]}>
                                                Driver Rating
                                            </Text>
                                        </View>

                                        <View style={[styles.specGridItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC' }]}>
                                            <MaterialCommunityIcons name="history" size={mS(18)} color={appColors.primary} />
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.specGridValue, { color: appColors.text }]}>
                                                {activeInfoCatMeta.experience}
                                            </Text>
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.specGridLabel, { color: appColors.secondaryText }]}>
                                                Experience
                                            </Text>
                                        </View>

                                        <View style={[styles.specGridItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC' }]}>
                                            <MaterialCommunityIcons name="car-settings" size={mS(18)} color="#16A34A" />
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.specGridValue, { color: appColors.text }]} numberOfLines={1}>
                                                {activeInfoCatMeta.key === 'normal' ? 'Hatch/Sedan' : activeInfoCatMeta.key === 'elite' ? 'Sedan & SUV' : 'Luxury Marque'}
                                            </Text>
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.specGridLabel, { color: appColors.secondaryText }]}>
                                                Vehicle Types
                                            </Text>
                                        </View>
                                    </View>
                                </View>

                                {/* Features & Benefits Section */}
                                <View style={[styles.sectionCard, { backgroundColor: appColors.card, borderColor: appColors.border }]}>
                                    <View style={styles.sectionHeaderRow}>
                                        <MaterialCommunityIcons name="sparkles" size={mS(20)} color="#D97706" />
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.sectionCardTitle, { color: appColors.text }]}>
                                            Features & Benefits
                                        </Text>
                                    </View>
                                    <View style={{ gap: vS(10), marginTop: vS(10) }}>
                                        {activeInfoCatMeta.benefits.map((benefit, idx) => (
                                            <View key={idx} style={styles.bulletItemRow}>
                                                <MaterialCommunityIcons name="check-circle" size={mS(18)} color="#16A34A" style={{ marginTop: vS(2) }} />
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.bulletItemText, { color: appColors.text }]}>
                                                    {benefit}
                                                </Text>
                                            </View>
                                        ))}
                                    </View>
                                </View>

                                {/* Driver Eligibility & Verification Section */}
                                <View style={[styles.sectionCard, { backgroundColor: appColors.card, borderColor: appColors.border }]}>
                                    <View style={styles.sectionHeaderRow}>
                                        <MaterialCommunityIcons name="shield-check" size={mS(20)} color={appColors.primary} />
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.sectionCardTitle, { color: appColors.text }]}>
                                            Driver Eligibility & Verification
                                        </Text>
                                    </View>
                                    <View style={{ gap: vS(10), marginTop: vS(10) }}>
                                        {activeInfoCatMeta.eligibility.map((crit, idx) => (
                                            <View key={idx} style={styles.bulletItemRow}>
                                                <MaterialCommunityIcons name="check-decagram" size={mS(18)} color={activeInfoCatMeta.accentColor} style={{ marginTop: vS(2) }} />
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.bulletItemText, { color: appColors.text }]}>
                                                    {crit}
                                                </Text>
                                            </View>
                                        ))}
                                    </View>
                                </View>

                                {/* Selection CTA inside Modal */}
                                {(() => {
                                    const matchingOption = options.find(o => (o.categoryKey || normalizeCategoryKey(o.rawType || o.name)) === activeInfoCatMeta.key);
                                    const isCurrentSelected = matchingOption && selectedDriver === matchingOption.id;

                                    return (
                                        <TouchableOpacity
                                            style={[
                                                styles.modalSelectBtn,
                                                {
                                                    backgroundColor: isCurrentSelected ? '#16A34A' : activeInfoCatMeta.accentColor,
                                                    opacity: matchingOption ? 1 : 0.6
                                                }
                                            ]}
                                            disabled={!matchingOption}
                                            onPress={() => {
                                                if (matchingOption) {
                                                    selectCategoryOption(matchingOption);
                                                    setIsInfoModalVisible(false);
                                                }
                                            }}
                                        >
                                            <MaterialCommunityIcons
                                                name={isCurrentSelected ? "check-circle" : "check"}
                                                size={mS(20)}
                                                color="#FFFFFF"
                                                style={{ marginRight: hS(6) }}
                                            />
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={styles.modalSelectBtnText}>
                                                {isCurrentSelected
                                                    ? `Currently Selected (${activeInfoCatMeta.displayName})`
                                                    : `Select T2Drive ${activeInfoCatMeta.displayName}`}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })()}
                            </View>
                        )}

                        {/* TAB 2: COMPARISON MATRIX */}
                        {selectedInfoTab === 'comparison' && (
                            <View>
                                {/* Recommendation Banner */}
                                <View style={[styles.recommendationBanner, {
                                    backgroundColor: isDark ? 'rgba(217, 119, 6, 0.15)' : '#FEF3C7',
                                    borderColor: isDark ? 'rgba(217, 119, 6, 0.4)' : '#FDE68A'
                                }]}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: vS(4) }}>
                                        <MaterialCommunityIcons name="lightbulb-on" size={mS(18)} color="#D97706" style={{ marginRight: hS(6) }} />
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.recommendationTitle, { color: '#B45309' }]}>
                                            Which category should you choose?
                                        </Text>
                                    </View>
                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.recommendationBody, { color: isDark ? '#FDE68A' : '#78350F' }]}>
                                        • <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ fontWeight: '700' }}>Normal:</Text> Best for budget-conscious everyday city travel & short commutes.{"\n"}
                                        • <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ fontWeight: '700' }}>Elite (Recommended):</Text> Best for highway drives, outstation trips, SUVs, and peak traffic.{"\n"}
                                        • <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ fontWeight: '700' }}>Premium:</Text> Best for luxury European marques, VIP guests, weddings & corporate events.
                                    </Text>
                                </View>

                                {/* Comparison Rows */}
                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.comparisonSectionHeader, { color: appColors.text }]}>
                                    Side-by-Side Category Matrix
                                </Text>

                                <View style={{ gap: vS(12) }}>
                                    {COMPARISON_ROWS.map((row, idx) => (
                                        <View
                                            key={idx}
                                            style={[
                                                styles.comparisonCard,
                                                { backgroundColor: appColors.card, borderColor: appColors.border }
                                            ]}
                                        >
                                            <View style={styles.comparisonCardHeader}>
                                                <MaterialCommunityIcons name={row.icon} size={mS(16)} color={appColors.primary} style={{ marginRight: hS(6) }} />
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.comparisonCardTitle, { color: appColors.text }]}>
                                                    {row.feature}
                                                </Text>
                                            </View>

                                            <View style={styles.comparisonGrid}>
                                                {/* Normal Column */}
                                                <View style={[styles.comparisonTierCol, { backgroundColor: isDark ? 'rgba(37, 99, 235, 0.08)' : '#EFF6FF' }]}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: vS(3) }}>
                                                        <View style={[styles.colorDot, { backgroundColor: '#2563EB' }]} />
                                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.tierColTitle, { color: '#1D4ED8' }]}>Normal</Text>
                                                    </View>
                                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.tierColValue, { color: appColors.text }]}>
                                                        {row.normal}
                                                    </Text>
                                                </View>

                                                {/* Elite Column */}
                                                <View style={[styles.comparisonTierCol, {
                                                    backgroundColor: isDark ? 'rgba(217, 119, 6, 0.12)' : '#FEF3C7',
                                                    borderColor: '#D97706',
                                                    borderWidth: 1
                                                }]}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: vS(3) }}>
                                                        <View style={[styles.colorDot, { backgroundColor: '#D97706' }]} />
                                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.tierColTitle, { color: '#B45309' }]}>Elite ⭐</Text>
                                                    </View>
                                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.tierColValue, { color: appColors.text }]}>
                                                        {row.elite}
                                                    </Text>
                                                </View>

                                                {/* Premium Column */}
                                                <View style={[styles.comparisonTierCol, { backgroundColor: isDark ? 'rgba(124, 58, 237, 0.08)' : '#F3E8FF' }]}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: vS(3) }}>
                                                        <View style={[styles.colorDot, { backgroundColor: '#7C3AED' }]} />
                                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.tierColTitle, { color: '#6D28D9' }]}>Premium 👑</Text>
                                                    </View>
                                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.tierColValue, { color: appColors.text }]}>
                                                        {row.premium}
                                                    </Text>
                                                </View>
                                            </View>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        )}

                        {/* TAB 3: FARE BREAKDOWN */}
                        {selectedInfoTab === 'fare' && (
                            <View>
                                <View style={{
                                    backgroundColor: appColors.card,
                                    padding: mS(16),
                                    borderRadius: mS(14),
                                    borderWidth: isDark ? 1 : 0,
                                    borderColor: appColors.border,
                                    marginBottom: vS(18)
                                }}>
                                    <View style={[styles.rowBetween, { marginBottom: vS(10) }]}>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ color: appColors.text, fontSize: mS(14) }}>Base Fare</Text>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ color: appColors.text, fontSize: mS(14), fontWeight: '600' }}>
                                            ₹{(modalData?.Price || baseFare).toFixed(2)}
                                        </Text>
                                    </View>
                                    <View style={[styles.rowBetween, { marginBottom: vS(10) }]}>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ color: appColors.text, fontSize: mS(14) }}>Allowance</Text>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ color: appColors.text, fontSize: mS(14), fontWeight: '600' }}>
                                            ₹{((modalData?.allowance || selectedOptionData?.allowance || 0) + (selectedDriver === (modalData?.id || selectedOptionData?.id) ? (updatedTip || 0) : 0)).toFixed(2)}
                                        </Text>
                                    </View>
                                    {appliedCoupon && (
                                        <View style={[styles.rowBetween, { marginBottom: vS(10) }]}>
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ color: colors.primary, fontSize: mS(14) }}>Coupon Discount</Text>
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ color: colors.primary, fontSize: mS(14), fontWeight: '600' }}>
                                                -₹{appliedCoupon.discount.toFixed(2)}
                                            </Text>
                                        </View>
                                    )}
                                    <View style={[styles.rowBetween, { paddingTop: vS(12), borderTopWidth: 1, borderTopColor: appColors.border }]}>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ color: appColors.text, fontSize: mS(16), fontWeight: '800' }}>Total Fare</Text>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ color: appColors.text, fontSize: mS(16), fontWeight: '800' }}>
                                            ₹{(
                                                (modalData?.Price || baseFare) +
                                                (modalData?.allowance || selectedOptionData?.allowance || 0) +
                                                (selectedDriver === (modalData?.id || selectedOptionData?.id) ? (updatedTip || 0) : 0) -
                                                (appliedCoupon?.discount || 0)
                                            ).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </Text>
                                    </View>
                                </View>

                                <View style={{ gap: vS(12) }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: isDark ? 'rgba(59, 130, 246, 0.1)' : '#EFF6FF', padding: mS(12), borderRadius: mS(10) }}>
                                        <MaterialCommunityIcons name="information" size={mS(20)} color={colors.primary} style={{ marginRight: hS(10) }} />
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ flex: 1, color: appColors.text, fontSize: mS(13) }}>
                                            If the trip extends beyond {TripPayload.package_hours || 0} Hrs/day, extra charges as ₹60 per extra hour applicable.
                                        </Text>
                                    </View>

                                    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: isDark ? 'rgba(59, 130, 246, 0.1)' : '#EFF6FF', padding: mS(12), borderRadius: mS(10) }}>
                                        <MaterialCommunityIcons name="clock-outline" size={mS(20)} color={colors.primary} style={{ marginRight: hS(10) }} />
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ flex: 1, color: appColors.text, fontSize: mS(13) }}>
                                            Fares will be adjusted based on actual time usage and return travel distance.
                                        </Text>
                                    </View>

                                    {(TripPayload.ride_type === 'ROUND_TRIP' || TripPayload.ride_type === 'OUTSTATION_ROUND_TRIP') && (
                                        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: isDark ? 'rgba(59, 130, 246, 0.1)' : '#EFF6FF', padding: mS(12), borderRadius: mS(10) }}>
                                            <MaterialCommunityIcons name="food" size={mS(20)} color={colors.primary} style={{ marginRight: hS(10) }} />
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ flex: 1, color: appColors.text, fontSize: mS(13) }}>
                                                Please provide food & accommodation for the driver for multi-day outstation trips.
                                            </Text>
                                        </View>
                                    )}
                                </View>

                                <TouchableOpacity
                                    style={{
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        paddingVertical: vS(18),
                                        marginTop: vS(20),
                                        borderTopWidth: 1,
                                        borderTopColor: appColors.border,
                                        gap: hS(8)
                                    }}
                                    onPress={() => setShowPolicyModal(true)}
                                >
                                    <MaterialCommunityIcons name="file-document-outline" size={mS(20)} color={colors.primary} />
                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ color: colors.primary, fontSize: mS(14), fontWeight: '700' }}>
                                        View Cancellation Policy
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </ScrollView>
                </View>
            </Modal>

            {/* --- POLICY MODAL --- */}
            <Modal statusBarTranslucent={false} visible={showPolicyModal} animationType="slide" onRequestClose={() => setShowPolicyModal(false)}>
                <View style={{ flex: 1, backgroundColor: appColors.background, paddingTop: insets.top }}>
                    <View style={{ flex: 1, padding: hS(20) }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: vS(20), paddingTop: vS(10) }}>
                            <TouchableOpacity onPress={() => setShowPolicyModal(false)} style={{ padding: mS(5), marginLeft: -mS(5) }}>
                                <MaterialCommunityIcons name="arrow-left" size={mS(28)} color={appColors.text} />
                            </TouchableOpacity>
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.modalTitle, { color: appColors.text, marginBottom: 0, marginLeft: hS(10) }]}>
                                Cancellation Policy
                            </Text>
                        </View>
                        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ color: appColors.secondaryText, fontSize: mS(15), lineHeight: vS(24) }}>
                                • You can cancel your request free of charge before a driver accepts.{"\n\n"}
                                • If you cancel after a driver is assigned and has started moving towards you, a cancellation fee may apply to compensate the driver for their time and fuel.{"\n\n"}
                                • Cancellations due to driver delays (exceeding the estimated time of arrival significantly) will not incur any fees.{"\n\n"}
                                • Habitual cancellations may result in temporary account restrictions.{"\n\n"}
                                Please be considerate of our drivers' time.
                            </Text>
                        </ScrollView>
                        <TouchableOpacity
                            style={[styles.bookBtn, { marginTop: vS(10) }]}
                            onPress={() => setShowPolicyModal(false)}
                        >
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={styles.bookBtnText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            <CouponModal
                visible={isCouponModalVisible}
                onClose={() => setIsCouponModalVisible(false)}
                onApply={handleApplyCoupon}
                onRemove={handleRemoveCoupon}
                rideAmount={TripPayload.total_fare || 0}
                currentCouponId={appliedCoupon?.id}
                userId={TripPayload.user_id || localuser?.id}
            />

            <CouponSuccessModal
                visible={isSuccessModalVisible}
                onClose={() => setIsSuccessModalVisible(false)}
                couponCode={appliedCoupon?.code || ""}
                discountAmount={appliedCoupon?.discount || 0}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    mainContainer: {
        flex: 1,
        backgroundColor: "#FFFFFF",
    },
    listSection: {
        flex: 1,
        paddingHorizontal: hS(16),
    },
    headerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: vS(10),
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
        marginBottom: vS(4)
    },
    headerTitle: {
        fontSize: mS(17),
        fontWeight: "800",
        color: '#1E293B'
    },
    headerSubtitle: {
        fontSize: mS(11),
        marginTop: vS(2),
        color: '#64748B'
    },
    comparePillBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: hS(10),
        paddingVertical: vS(6),
        borderRadius: mS(20),
        borderWidth: 1,
        gap: hS(4)
    },
    comparePillText: {
        fontSize: mS(12),
        fontWeight: '700'
    },
    flatListStyle: {
        flex: 1,
        paddingVertical: vS(4),
    },
    flatListContent: {
        paddingBottom: vS(20),
    },
    driverCard: {
        borderRadius: mS(16),
        borderWidth: 1,
        borderColor: "#F1F5F9",
        marginBottom: vS(12),
        backgroundColor: '#FFFFFF',
        paddingHorizontal: hS(12),
        paddingTop: vS(10),
        paddingBottom: vS(8),
        ...Platform.select({
            ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 },
            android: { elevation: 2 }
        })
    },
    cardTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: vS(8)
    },
    categoryBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: hS(8),
        paddingVertical: vS(3),
        borderRadius: mS(6),
    },
    categoryBadgeText: {
        fontSize: mS(10),
        fontWeight: '800',
        letterSpacing: 0.4
    },
    allowanceBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0FDF4',
        paddingHorizontal: hS(7),
        paddingVertical: vS(3),
        borderRadius: mS(6),
        gap: hS(3)
    },
    allowanceText: {
        fontSize: mS(10),
        color: '#16A34A',
        fontWeight: '700'
    },
    cardMainRow: {
        flexDirection: 'row',
        alignItems: 'flex-start'
    },
    driverIconContainer: {
        borderRadius: mS(14),
        width: hS(52),
        height: hS(52),
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: vS(2)
    },
    driverInfoContainer: {
        flex: 1,
        marginLeft: hS(12),
        gap: vS(2)
    },
    rowBetween: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    driverLabel: {
        fontSize: mS(15),
        fontWeight: '700',
        color: '#334155'
    },
    priceLabel: {
        fontSize: mS(16),
        fontWeight: '800',
        color: '#1E293B',
        marginRight: hS(8)
    },
    selectionRadio: {
        width: mS(18),
        height: mS(18),
        borderRadius: mS(9),
        borderWidth: 1.5,
        justifyContent: 'center',
        alignItems: 'center'
    },
    microSpecsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: hS(6),
        marginTop: vS(2),
        marginBottom: vS(2)
    },
    microSpecPill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: hS(6),
        paddingVertical: vS(2),
        borderRadius: mS(4),
        gap: hS(3)
    },
    microSpecText: {
        fontSize: mS(10),
        fontWeight: '700'
    },
    descText: {
        fontSize: mS(11),
        lineHeight: mS(15),
        marginTop: vS(2)
    },
    cardFooterRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: vS(8),
        paddingTop: vS(6),
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9'
    },
    benefitsLinkBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: hS(3)
    },
    benefitsLinkText: {
        fontSize: mS(11),
        fontWeight: '700'
    },
    fareInfoIconBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: hS(3)
    },
    fareInfoIconText: {
        fontSize: mS(11),
        fontWeight: '600'
    },

    footerContainer: {
        backgroundColor: '#FFFFFF',
        paddingHorizontal: hS(20),
        paddingTop: vS(12),
        paddingBottom: Platform.OS === 'ios' ? vS(24) : vS(14),
        borderTopWidth: 1,
        borderColor: '#F1F5F9',
        ...Platform.select({
            ios: { shadowColor: '#000', shadowOffset: { width: 0, height: -10 }, shadowOpacity: 0.03, shadowRadius: 10 },
            android: { elevation: 10 }
        })
    },
    footerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: vS(12),
        gap: hS(12)
    },
    footerLabel: {
        fontSize: mS(14),
        fontWeight: '700',
        color: '#475569'
    },
    chipGroup: {
        flexDirection: 'row',
        gap: hS(10)
    },
    tipChip: {
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: mS(20),
        paddingHorizontal: hS(14),
        paddingVertical: vS(6)
    },
    tipText: {
        fontSize: mS(13),
        fontWeight: '700',
        color: '#2563EB'
    },
    paymentMethod: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderRadius: mS(12),
        paddingHorizontal: hS(12),
        paddingVertical: vS(8),
        marginRight: hS(10),
        gap: hS(8)
    },
    methodLabel: {
        fontSize: mS(13),
        color: '#1E293B',
        fontWeight: '700'
    },
    bookBtn: {
        height: vS(50),
        borderRadius: mS(14),
        backgroundColor: colors.button,
        marginTop: vS(5),
        justifyContent: 'center',
        alignItems: 'center',
    },
    bookBtnText: {
        color: '#FFFFFF',
        fontSize: mS(16),
        fontWeight: '800'
    },

    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.4)",
        justifyContent: "center",
        alignItems: "center"
    },
    modalContent: {
        width: "85%",
        backgroundColor: "white",
        padding: hS(24),
        borderRadius: mS(20),
        gap: vS(12)
    },
    modalTitle: {
        fontSize: mS(18),
        fontWeight: "800",
        color: '#1E293B'
    },
    modalBody: {
        fontSize: mS(14),
        lineHeight: mS(22),
        color: '#475569'
    },

    // Guide Modal Styles
    modalHeaderBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: hS(20),
        paddingVertical: vS(12),
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9'
    },
    modalHeaderTitle: {
        fontSize: mS(16),
        fontWeight: '800'
    },
    modalHeaderSubtitle: {
        fontSize: mS(11),
        marginTop: vS(1)
    },
    tabSegmentContainer: {
        flexDirection: 'row',
        marginHorizontal: hS(16),
        marginTop: vS(10),
        marginBottom: vS(6),
        borderRadius: mS(12),
        padding: mS(4)
    },
    tabSegmentBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: vS(8),
        borderRadius: mS(8),
        gap: hS(4)
    },
    tabSegmentBtnActive: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 2,
        elevation: 2
    },
    tabSegmentText: {
        fontSize: mS(12),
        fontWeight: '600'
    },
    modalScrollContent: {
        paddingHorizontal: hS(16),
        paddingVertical: vS(12),
        paddingBottom: vS(30)
    },
    categoryPillsContainer: {
        flexDirection: 'row',
        gap: hS(8),
        marginBottom: vS(14)
    },
    categoryFilterPill: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: vS(8),
        borderRadius: mS(20),
        gap: hS(4)
    },
    categoryFilterText: {
        fontSize: mS(12),
        fontWeight: '700'
    },
    categoryBannerCard: {
        borderRadius: mS(16),
        padding: mS(16),
        marginBottom: vS(14)
    },
    bannerHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center'
    },
    bannerIconBox: {
        width: mS(44),
        height: mS(44),
        borderRadius: mS(12),
        justifyContent: 'center',
        alignItems: 'center'
    },
    bannerTitle: {
        fontSize: mS(16),
        fontWeight: '800'
    },
    bannerTagline: {
        fontSize: mS(12),
        fontWeight: '700',
        marginTop: vS(2)
    },
    bannerDescription: {
        fontSize: mS(13),
        lineHeight: mS(19),
        marginTop: vS(12)
    },
    specsGrid: {
        flexDirection: 'row',
        gap: hS(8),
        marginTop: vS(14)
    },
    specGridItem: {
        flex: 1,
        paddingVertical: vS(10),
        paddingHorizontal: hS(8),
        borderRadius: mS(10),
        alignItems: 'center',
        gap: vS(2)
    },
    specGridValue: {
        fontSize: mS(12),
        fontWeight: '800',
        marginTop: vS(2)
    },
    specGridLabel: {
        fontSize: mS(10),
        fontWeight: '600'
    },
    sectionCard: {
        borderRadius: mS(14),
        borderWidth: 1,
        padding: mS(14),
        marginBottom: vS(14)
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: hS(6)
    },
    sectionCardTitle: {
        fontSize: mS(14),
        fontWeight: '800'
    },
    bulletItemRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: hS(8)
    },
    bulletItemText: {
        flex: 1,
        fontSize: mS(13),
        lineHeight: mS(18)
    },
    modalSelectBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: vS(48),
        borderRadius: mS(12),
        marginTop: vS(4),
        marginBottom: vS(10)
    },
    modalSelectBtnText: {
        color: '#FFFFFF',
        fontSize: mS(15),
        fontWeight: '800'
    },
    recommendationBanner: {
        borderRadius: mS(12),
        borderWidth: 1,
        padding: mS(14),
        marginBottom: vS(16)
    },
    recommendationTitle: {
        fontSize: mS(13),
        fontWeight: '800'
    },
    recommendationBody: {
        fontSize: mS(12),
        lineHeight: mS(18)
    },
    comparisonSectionHeader: {
        fontSize: mS(15),
        fontWeight: '800',
        marginBottom: vS(10)
    },
    comparisonCard: {
        borderRadius: mS(14),
        borderWidth: 1,
        padding: mS(12)
    },
    comparisonCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: vS(8)
    },
    comparisonCardTitle: {
        fontSize: mS(13),
        fontWeight: '700'
    },
    comparisonGrid: {
        flexDirection: 'row',
        gap: hS(6)
    },
    comparisonTierCol: {
        flex: 1,
        borderRadius: mS(8),
        padding: mS(8)
    },
    colorDot: {
        width: mS(6),
        height: mS(6),
        borderRadius: mS(3),
        marginRight: hS(4)
    },
    tierColTitle: {
        fontSize: mS(11),
        fontWeight: '800'
    },
    tierColValue: {
        fontSize: mS(11),
        lineHeight: mS(15),
        fontWeight: '500'
    }
});