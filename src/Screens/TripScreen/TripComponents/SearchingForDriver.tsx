import { clock, fareRange } from '../../../utils/tripFare';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
    View,
    StyleSheet,
    Animated,
    Easing,
    TouchableOpacity,
    Dimensions,
    Platform,
    ToastAndroid,
    Alert,
    FlatList,
    Image,
    Modal,
    TextInput,
    ActivityIndicator,
    KeyboardAvoidingView
} from 'react-native';
import { Text } from "../../../Components";
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

// Services
import { useFindNearbyDriversMutation, useUpdateTripMutation } from '../../../service/userApi';
import { useCancelTripMutation } from '../../../service/tripApi';

// Socket & Types
import { useSocket } from '../../../Socket/SocketContext';
import { SOCKET_EVENTS } from '../../../Socket/socket.events';
import { TripStatus, CancelBy, CancelReason } from '../../../enums/trip.enum';

// Utils
import { hS, vS, mS } from '../../../lib/responsive';
import colors from '../../../constant/colors';
import { useAppTheme } from '../../../hooks/useAppTheme';

const { width } = Dimensions.get('window');

// ==================== SEARCH STAGES ====================

const SEARCH_SECONDS = 300;
/** How long the rider has to answer the no-driver popup before the request is cancelled. */
const POPUP_SECONDS = 300;
const STAGE_SECONDS = 60;
/** The search widens by one step every minute. */
const STAGE_KM = [1, 3, 5, 7, 10];

const RADAR_SIZE = mS(176);
const ringSize = (stage: number) => mS(56 + (stage - 1) * 30);

// A 70° wedge that fades out behind its leading edge; rotating it gives the radar sweep.
const SWEEP_PATH = (() => {
    const r = RADAR_SIZE / 2;
    const a = (70 * Math.PI) / 180;
    return `M${r},${r} L${r - r * Math.sin(a)},${r - r * Math.cos(a)} A${r},${r} 0 0 1 ${r},0 Z`;
})();

// ==================== TYPES ====================

export interface Driver {
    id: string;
    first_name: string;
    last_name: string;
    full_name: string;
    current_lat: number;
    current_lng: number;
    distance_meters: number;
    rating: number;
    phone_number?: string;
    driverProfilePic?: string;
}

interface SearchDriverProps {
    tripData?: any;
    navigation?: any;
    route?: any;
}

// ==================== MAIN COMPONENT ====================

const SearchingDriver: React.FC<SearchDriverProps> = ({
    tripData: propTripData,
    navigation,
    route,
}) => {
    const { colors: appColors, isDark } = useAppTheme();
    const rawTripData = propTripData || route?.params;
    const tripData = Array.isArray(rawTripData) ? rawTripData[0] : rawTripData;
    const { socket, isConnected, onTripAccepted } = useSocket();
    const [findNearbyDrivers] = useFindNearbyDriversMutation();
    const [cancelTrip] = useCancelTripMutation();
    const [updateTrip] = useUpdateTripMutation();

    // ==================== STATE ====================
    const [drivers, setDrivers] = useState<Driver[]>([]);

    // Timeout feature states
    const [searchTimer, setSearchTimer] = useState(300); // 5 minutes search timer (5 stages * 1 min)
    const [popupTimer, setPopupTimer] = useState(POPUP_SECONDS); // 5 minutes auto-cancel timer
    const [isPopupVisible, setIsPopupVisible] = useState(false);
    const [selectedTip, setSelectedTip] = useState<number>(0);
    const [customTip, setCustomTip] = useState<string | null>(null); // null until the rider picks "Other"
    const [isCancelling, setIsCancelling] = useState(false);

    // Prevent navigation while cancelling
    useEffect(() => {
        if (!navigation) return;
        const unsubscribe = navigation.addListener('beforeRemove', (e: any) => {
            if (!isCancelling) {
                return;
            }
            e.preventDefault();
        });
        return unsubscribe;
    }, [navigation, isCancelling]);

    // ✅ Reset local state when trip_id changes
    useEffect(() => {
        if (tripData?.trip_id) {
            setDrivers([]);
        }
    }, [tripData?.trip_id]);

    // ==================== TIMERS ====================
    useEffect(() => {
        let interval: ReturnType<typeof setInterval>;
        if (!isPopupVisible && searchTimer > 0) {
            interval = setInterval(() => {
                setSearchTimer((prev) => {
                    if (prev <= 1) {
                        setIsPopupVisible(true);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        } else if (isPopupVisible && popupTimer > 0) {
            interval = setInterval(() => {
                setPopupTimer((prev) => {
                    if (prev <= 1) {
                        handleCancelBooking();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [searchTimer, popupTimer, isPopupVisible]);

    const handleCancelBooking = async () => {
        setIsPopupVisible(false);
        setIsCancelling(true);
        try {
            await cancelTrip({
                trip_id: tripData?.trip_id,
                trip_status: TripStatus.CANCELLED,
                cancel_by: CancelBy.USER,
                cancel_reason: CancelReason.WAIT_TIME_TOO_LONG,
                notes: 'Auto-cancelled or manually cancelled due to no driver found',
            }).unwrap();
            if (Platform.OS === 'android') {
                ToastAndroid.show('Booking Cancelled Successfully', ToastAndroid.SHORT);
            }
        } catch (error) {
            console.error('Failed to cancel trip:', error);
        } finally {
            setIsCancelling(false);
        }
    };

    const tipAmount = customTip !== null ? parseInt(customTip, 10) || 0 : selectedTip;

    const handleBookAgain = async () => {
        setIsPopupVisible(false);
        setSearchTimer(300);
        setPopupTimer(POPUP_SECONDS);

        try {
            const currentAllowance = Number(tripData?.driver_allowance) || 0;
            const currentTotalFare = Number(tripData?.total_fare) || 0;

            const newAllowance = currentAllowance + tipAmount;
            const newTotalFare = currentTotalFare + tipAmount;

            let updatedTripData = { ...tripData };

            if (tipAmount > 0) {
                await updateTrip({
                    trip_id: tripData?.trip_id,
                    driver_allowance: newAllowance,
                    total_fare: newTotalFare
                }).unwrap();
                updatedTripData = { ...updatedTripData, driver_allowance: newAllowance, total_fare: newTotalFare };
                // The tip is on the trip now; clear it so another retry does not add it again
                setSelectedTip(0);
                setCustomTip(null);
            }
            // Grab the first element if it's an array
            const tripObj = Array.isArray(updatedTripData) ? updatedTripData[0] : updatedTripData;

            const payload = {
                lat: Number(tripObj.pickup_lat),
                lng: Number(tripObj.pickup_lng),
                newTrip: tripObj,
                radius: getStageAndRadius(300).radius,
            };


            // const payload = {
            //     lat: Number(updatedTripData.pickup_lat),
            //     lng: Number(updatedTripData.pickup_lng),
            //     newTrip: updatedTripData,
            //     radius: getStageAndRadius(300).radius,
            // };
            console.log(payload, "Search payload")

            try {
                await findNearbyDrivers(payload).unwrap();
            } catch (searchError: any) {
                const errMsg = searchError?.data?.message || searchError?.message || "";
                if (errMsg.includes("No drivers found")) {
                    console.log("No drivers found immediately; background stage search will continue.");
                } else {
                    throw searchError;
                }
            }

            if (Platform.OS === 'android' && tipAmount > 0) {
                ToastAndroid.show(`Search restarted with ₹${newAllowance} allowance`, ToastAndroid.SHORT);
            }
        } catch (error) {
            console.error('Failed to restart search:', error);
            Alert.alert('Error', 'Failed to restart search. Please try again.');
        }
    };

    const getStageAndRadius = (timer: number) => {
        if (timer > 240) return { stage: 1, radius: 1000 };
        if (timer > 180) return { stage: 2, radius: 3000 };
        if (timer > 120) return { stage: 3, radius: 5000 };
        if (timer > 60) return { stage: 4, radius: 7000 };
        return { stage: 5, radius: 10000 };
    };

    const currentStageInfo = getStageAndRadius(searchTimer);
    const [lastSearchedStage, setLastSearchedStage] = useState(0);

    const pulseAnim = useRef(new Animated.Value(0)).current;
    const sweepAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const animation = Animated.parallel([
            Animated.loop(
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 2400,
                    easing: Easing.out(Easing.ease),
                    useNativeDriver: true,
                })
            ),
            Animated.loop(
                Animated.timing(sweepAnim, {
                    toValue: 1,
                    duration: 3200,
                    easing: Easing.linear,
                    useNativeDriver: true,
                })
            ),
        ]);
        animation.start();
        return () => animation.stop();
    }, [pulseAnim, sweepAnim]);

    const activeScale = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] });
    const activeOpacity = pulseAnim.interpolate({ inputRange: [0, 0.8, 1], outputRange: [0.35, 0.05, 0] });
    const sweepRotation = sweepAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

    // ==================== FETCH NEARBY DRIVERS ====================
    useEffect(() => {
        if (!tripData?.pickup_lat || !tripData?.pickup_lng) {
            return;
        }

        const fetchDriversForStage = async () => {
            try {
                const payload = {
                    lat: Number(tripData.pickup_lat),
                    lng: Number(tripData.pickup_lng),
                    newTrip: tripData,
                    radius: currentStageInfo.radius,
                };

                const response = await findNearbyDrivers(payload).unwrap();

                if (response.success && response.data?.drivers) {
                    setDrivers(response.data.drivers || []);
                }
            } catch (error) {
                // If no drivers found in this radius, we just wait for the next stage
                // console.log(`No drivers found in stage ${currentStageInfo.stage}`);
            }
        };

        // Only fetch if we haven't searched this stage yet
        if (currentStageInfo.stage !== lastSearchedStage) {
            setLastSearchedStage(currentStageInfo.stage);
            fetchDriversForStage();
        }
    }, [tripData?.pickup_lat, tripData?.pickup_lng, tripData?.driver_allowance, tripData?.total_fare, currentStageInfo.stage, lastSearchedStage]);

    // Reset lastSearchedStage when searchTimer resets
    useEffect(() => {
        if (searchTimer === 300) {
            setLastSearchedStage(0);
        }
    }, [searchTimer]);

    // ==================== SUB-COMPONENTS ====================

    const elapsed = SEARCH_SECONDS - searchTimer;
    const radiusKm = STAGE_KM[currentStageInfo.stage - 1];
    const trackColor = isDark ? 'rgba(255, 255, 255, 0.12)' : '#E2E8F0';
    const tint = isDark ? 'rgba(96, 165, 250, 0.14)' : 'rgba(24, 91, 229, 0.07)';

    /**
     * Title, what is happening right now, and how long it has been
     */
    const renderSearchingHeader = () => (
        <View style={styles.header}>
            <View style={styles.headerText}>
                <Text style={[styles.title, { color: appColors.text }]}>Finding your Captain</Text>
                <Text style={[styles.subtitle, { color: appColors.lightTextColor }]}>
                    {drivers.length > 0
                        ? `${drivers.length} ${drivers.length === 1 ? 'captain' : 'captains'} nearby, waiting for a reply`
                        : `Searching within ${radiusKm} km of your pickup`}
                </Text>
            </View>
            <View style={[styles.timerChip, { backgroundColor: tint }]} accessibilityLabel={`Searching for ${clock(elapsed)}`}>
                <MaterialCommunityIcons name="clock-outline" size={mS(14)} color={appColors.primary} />
                <Text style={[styles.timerChipText, { color: appColors.primary }]}>{clock(elapsed)}</Text>
            </View>
        </View>
    );

    /**
     * Radar: the tinted area is the distance being searched now
     */
    const renderRadar = () => {
        const activeSize = ringSize(currentStageInfo.stage);
        const circle = (size: number) => ({ width: size, height: size, borderRadius: size / 2 });
        return (
            <View style={styles.radar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                {STAGE_KM.map((km, i) => (
                    <View key={km} style={[styles.ring, circle(ringSize(i + 1)), { borderColor: trackColor }]} />
                ))}
                <View style={[styles.ring, circle(activeSize), { borderColor: appColors.primary, borderWidth: 1.5, backgroundColor: tint }]} />
                <Animated.View
                    style={[
                        styles.layer,
                        circle(activeSize),
                        { backgroundColor: appColors.primary, opacity: activeOpacity, transform: [{ scale: activeScale }] },
                    ]}
                />
                <Animated.View style={[styles.layer, circle(RADAR_SIZE), { transform: [{ rotate: sweepRotation }] }]}>
                    <Svg width={RADAR_SIZE} height={RADAR_SIZE}>
                        <Defs>
                            <LinearGradient id="sweep" x1="0" y1="0.6" x2="1" y2="0">
                                <Stop offset="0" stopColor={appColors.primary} stopOpacity={0} />
                                <Stop offset="1" stopColor={appColors.primary} stopOpacity={0.3} />
                            </LinearGradient>
                        </Defs>
                        <Path d={SWEEP_PATH} fill="url(#sweep)" />
                    </Svg>
                </Animated.View>
                <View style={[styles.centerPoint, { backgroundColor: appColors.primary, borderColor: appColors.card }]}>
                    <MaterialCommunityIcons name="map-marker" size={mS(20)} color={isDark ? appColors.card : '#FFFFFF'} />
                </View>
            </View>
        );
    };

    /**
     * One bar per search distance; the current bar fills up over its minute
     */
    const renderProgress = () => (
        <View style={styles.progressRow}>
            {STAGE_KM.map((km, i) => {
                const filled = Math.min(1, Math.max(0, (elapsed - i * STAGE_SECONDS) / STAGE_SECONDS));
                const isActive = i + 1 === currentStageInfo.stage;
                return (
                    <View key={km} style={styles.progressStep}>
                        <View style={[styles.progressTrack, { backgroundColor: trackColor }]}>
                            <View
                                style={[
                                    styles.progressFill,
                                    { backgroundColor: appColors.primary, width: `${(isActive ? Math.max(filled, 0.08) : filled) * 100}%` },
                                ]}
                            />
                        </View>
                        <Text
                            style={[
                                styles.progressLabel,
                                { color: isActive ? appColors.primary : appColors.lightTextColor, fontWeight: isActive ? '700' : '500' },
                            ]}
                        >
                            {km} km
                        </Text>
                    </View>
                );
            })}
        </View>
    );

    /**
     * Pickup, drop and fare, so the rider can check what was booked
     */
    const renderTripCard = () => {
        const fare = Number(tripData?.total_fare);
        const stops = [
            { label: 'Pickup', address: tripData?.pickup_address, color: '#22C55E' },
            { label: 'Drop', address: tripData?.drop_address, color: '#EF4444' },
        ].filter((stop) => !!stop.address);
        if (!stops.length && !(fare > 0)) return null;

        return (
            <View style={[styles.tripCard, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : appColors.background, borderColor: trackColor }]}>
                {stops.map((stop, i) => (
                    <View key={stop.label} style={[styles.stopRow, i > 0 && styles.stopRowNext]}>
                        <View style={[styles.stopDot, { borderColor: stop.color }]} />
                        <Text
                            numberOfLines={1}
                            accessibilityLabel={`${stop.label}: ${stop.address}`}
                            style={[styles.stopText, { color: appColors.text }]}
                        >
                            {stop.address}
                        </Text>
                    </View>
                ))}
                {fare > 0 && (
                    <View style={[styles.fareRow, stops.length > 0 && { borderTopWidth: 1, borderTopColor: trackColor, marginTop: vS(12), paddingTop: vS(12) }]}>
                        <View style={styles.headerText}>
                            <Text style={[styles.fareLabel, { color: appColors.text }]}>Estimated fare</Text>
                            <Text style={[styles.fareNote, { color: appColors.lightTextColor }]}>
                                Final price depends on the real ride time
                            </Text>
                        </View>
                        <Text style={[styles.fareAmount, { color: appColors.text }]}>{fareRange(fare)}</Text>
                    </View>
                )}
            </View>
        );
    };

    /**
     * Nearby drivers list (optional UI)
     */
    const renderNearbyDriversList = () => (
        <View style={[styles.listSection, { borderTopColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#F5F5F5' }]}>
            <Text style={[styles.listTitle, { color: appColors.text }]}>Available Drivers</Text>
            <FlatList
                scrollEnabled={false}
                data={drivers}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <View style={[styles.driverCard, { backgroundColor: appColors.background, borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#F3F4F6' }]}>
                        <View>
                            <Text style={[styles.driverCardName, { color: appColors.text }]}>
                                {item.full_name}
                            </Text>
                            <Text style={[styles.driverCardDetails, { color: appColors.secondaryText }]}>
                                ⭐ {item.rating} • {item.distance_meters}m
                                away
                            </Text>
                        </View>
                        <Text style={styles.carEmoji}>🚗</Text>
                    </View>
                )}
            />
        </View>
    );

    const renderTimeoutPopup = () => {
        const fare = Number(tripData?.total_fare);
        const isUrgent = popupTimer <= 60;
        const timerColor = isUrgent ? (isDark ? '#FCA5A5' : '#DC2626') : appColors.lightTextColor;
        const chipColors = (isSelected: boolean) => ({
            borderColor: isSelected ? appColors.primary : trackColor,
            backgroundColor: isSelected ? tint : 'transparent',
        });

        return (
            <Modal
                visible={isPopupVisible}
                transparent
                animationType="fade"
                statusBarTranslucent
                navigationBarTranslucent
                onRequestClose={() => { }}
            >
                <KeyboardAvoidingView behavior="padding" style={styles.popupOverlay}>
                    <View style={[styles.popupSheet, { backgroundColor: appColors.card }]}>
                        <View style={styles.popupHeader}>
                            <View style={[styles.popupIcon, { backgroundColor: tint }]}>
                                <MaterialCommunityIcons name="account-search-outline" size={mS(26)} color={appColors.primary} />
                            </View>
                            <View style={styles.headerText}>
                                <Text style={[styles.title, { color: appColors.text }]}>No Captain found yet</Text>
                                <Text style={[styles.subtitle, { color: appColors.lightTextColor }]}>
                                    Search again, or add a tip to attract more captains.
                                </Text>
                            </View>
                        </View>

                        {/* Time left before the request is cancelled */}
                        <View style={[styles.progressTrack, { backgroundColor: trackColor }]}>
                            <View
                                style={[
                                    styles.progressFill,
                                    { width: `${(popupTimer / POPUP_SECONDS) * 100}%`, backgroundColor: isUrgent ? '#EF4444' : appColors.primary },
                                ]}
                            />
                        </View>
                        <Text style={[styles.popupTimerText, { color: timerColor }]}>
                            Request cancels automatically in {clock(popupTimer)}
                        </Text>

                        {/* Tip */}
                        <Text style={[styles.tipsTitle, { color: appColors.text }]}>
                            Add a tip <Text style={[styles.tipsOptional, { color: appColors.lightTextColor }]}>(optional)</Text>
                        </Text>
                        <View style={styles.tipsContainer}>
                            {[10, 20, 50].map((tip) => {
                                const isSelected = customTip === null && selectedTip === tip;
                                return (
                                    <TouchableOpacity
                                        key={tip}
                                        accessibilityRole="button"
                                        accessibilityState={{ selected: isSelected }}
                                        style={[styles.tipButton, chipColors(isSelected)]}
                                        onPress={() => { setSelectedTip(isSelected ? 0 : tip); setCustomTip(null); }}
                                    >
                                        <Text style={[styles.tipButtonText, { color: isSelected ? appColors.primary : appColors.text }]}>₹{tip}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                            <TouchableOpacity
                                accessibilityRole="button"
                                accessibilityState={{ selected: customTip !== null }}
                                style={[styles.tipButton, chipColors(customTip !== null)]}
                                onPress={() => { setCustomTip(customTip === null ? '' : null); setSelectedTip(0); }}
                            >
                                <Text style={[styles.tipButtonText, { color: customTip !== null ? appColors.primary : appColors.text }]}>Other</Text>
                            </TouchableOpacity>
                        </View>

                        {customTip !== null && (
                            <View style={[styles.inputWrapper, { borderColor: appColors.primary }]}>
                                <Text style={[styles.currencyPrefix, { color: appColors.text }]}>₹</Text>
                                <TextInput
                                    autoFocus
                                    style={[styles.customTipInput, { color: appColors.text }]}
                                    placeholder="Enter tip amount"
                                    placeholderTextColor={appColors.lightTextColor}
                                    keyboardType="number-pad"
                                    maxLength={5}
                                    value={customTip}
                                    onChangeText={(text) => setCustomTip(text.replace(/[^0-9]/g, ''))}
                                />
                            </View>
                        )}

                        {fare > 0 && (
                            <View style={[styles.popupFareRow, { borderTopColor: trackColor }]}>
                                <Text style={[styles.fareLabel, { color: appColors.text }]}>
                                    {tipAmount > 0 ? 'Estimated fare with tip' : 'Estimated fare'}
                                </Text>
                                <Text style={[styles.fareAmount, { color: appColors.text }]}>{fareRange(fare + tipAmount)}</Text>
                            </View>
                        )}

                        <TouchableOpacity
                            accessibilityRole="button"
                            style={[styles.popupPrimary, { backgroundColor: appColors.primary }]}
                            disabled={isCancelling}
                            onPress={handleBookAgain}
                        >
                            <Text style={[styles.popupPrimaryText, { color: isDark ? appColors.card : '#FFFFFF' }]}>
                                {tipAmount > 0 ? `Add ₹${tipAmount.toLocaleString('en-IN')} & search again` : 'Search again'}
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            accessibilityRole="button"
                            style={styles.popupSecondary}
                            disabled={isCancelling}
                            onPress={handleCancelBooking}
                        >
                            <Text style={[styles.popupSecondaryText, { color: isDark ? '#FCA5A5' : '#DC2626' }]}>Cancel Request</Text>
                        </TouchableOpacity>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        );
    };

    // ==================== RENDER ====================

    return (
        <View style={styles.container}>
            {renderSearchingHeader()}
            {renderRadar()}
            {renderProgress()}
            {renderTripCard()}
            {renderTimeoutPopup()}

            {/* CANCELLING LOADER */}
            <Modal transparent visible={isCancelling} animationType="fade">
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
                    <View style={{ backgroundColor: appColors.card, padding: hS(24), borderRadius: mS(16), alignItems: 'center' }}>
                        <ActivityIndicator size="large" color={appColors.primary} />
                        <Text style={{ marginTop: vS(12), color: appColors.text, fontWeight: '600' }}>Cancelling Trip...</Text>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

// ==================== STYLES ====================

const styles = StyleSheet.create({
    container: {
        width: '100%',
    },

    // Header
    header: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: hS(12),
    },
    headerText: {
        flex: 1,
    },
    title: {
        fontSize: mS(20),
        fontWeight: '700',
    },
    subtitle: {
        fontSize: mS(14),
        marginTop: vS(2),
    },
    timerChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: hS(4),
        paddingHorizontal: hS(10),
        paddingVertical: vS(6),
        borderRadius: mS(20),
    },
    timerChipText: {
        fontSize: mS(13),
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },

    // Radar
    radar: {
        width: RADAR_SIZE,
        height: RADAR_SIZE,
        alignSelf: 'center',
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: vS(16),
    },
    layer: {
        position: 'absolute',
    },
    ring: {
        position: 'absolute',
        borderWidth: 1,
    },
    centerPoint: {
        width: mS(38),
        height: mS(38),
        borderRadius: mS(19),
        borderWidth: 3,
        justifyContent: 'center',
        alignItems: 'center',
    },

    // Progress
    progressRow: {
        flexDirection: 'row',
        gap: hS(6),
    },
    progressStep: {
        flex: 1,
        alignItems: 'center',
    },
    progressTrack: {
        width: '100%',
        height: vS(4),
        borderRadius: mS(2),
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: mS(2),
    },
    progressLabel: {
        fontSize: mS(11),
        marginTop: vS(5),
    },

    // Trip card
    tripCard: {
        borderWidth: 1,
        borderRadius: mS(16),
        padding: mS(14),
        marginTop: vS(16),
    },
    stopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: hS(10),
    },
    stopRowNext: {
        marginTop: vS(10),
    },
    stopDot: {
        width: mS(10),
        height: mS(10),
        borderRadius: mS(5),
        borderWidth: 3,
    },
    stopText: {
        flex: 1,
        fontSize: mS(14),
        fontWeight: '500',
    },
    fareRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: hS(12),
    },
    fareLabel: {
        fontSize: mS(14),
        fontWeight: '600',
    },
    fareNote: {
        fontSize: mS(12),
        marginTop: vS(1),
    },
    fareAmount: {
        fontSize: mS(20),
        fontWeight: '700',
    },

    // Driver Assigned Content
    content: {
        width: '100%',
        gap: vS(15),
    },
    arrivalBadge: {
        backgroundColor: '#FEF3C7',
        padding: mS(8),
        borderRadius: mS(10),
        alignItems: 'center',
        marginBottom: vS(12),
    },
    arrivalBadgeText: {
        color: '#92400E',
        fontSize: mS(11),
        fontWeight: '800',
    },

    driverProfileCard: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        backgroundColor: '#F9FAFB',
        padding: mS(10),
        borderRadius: mS(20),
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    avatar: {
        width: mS(50),
        height: mS(50),
        borderRadius: mS(27),
        backgroundColor: '#E5E7EB',
    },
    driverInfo: {
        flex: 1,
        marginLeft: hS(10),
    },
    driverName: {
        fontSize: mS(16),
        fontWeight: 'bold',
        color: '#111827',
    },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: vS(2),
    },
    ratingText: {
        color: '#4B5563',
        fontSize: mS(13),
        marginLeft: hS(4),
    },

    actionGroup: {
        flexDirection: 'row',
        gap: hS(10),
        marginVertical: vS(10),
    },
    actionBtn: {
        height: mS(45),
        borderRadius: mS(12),
        backgroundColor: '#FFF',
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        elevation: 2,
        gap: hS(8),
    },
    actionBtnText: {
        fontSize: mS(14),
        fontWeight: '600',
        color: '#111827',
    },

    startBtn: {
        width: '100%',
        height: vS(50),
        borderRadius: mS(12),
        backgroundColor: '#32a852',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: vS(10),
    },
    startBtnText: {
        color: '#FFF',
        fontSize: mS(16),
        fontWeight: 'bold',
    },

    // Drivers List
    listSection: {
        width: '100%',
        marginTop: vS(20),
    },
    listTitle: {
        fontSize: mS(16),
        fontWeight: 'bold',
        marginBottom: vS(10),
        color: '#111827',
    },
    driverCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: mS(15),
        marginBottom: vS(10),
        backgroundColor: '#f9f9f9',
        borderRadius: mS(10),
        alignItems: 'center',
    },
    driverCardName: {
        fontSize: mS(16),
        fontWeight: '600',
        color: '#111827',
    },
    driverCardDetails: {
        color: '#666',
        marginTop: vS(4),
        fontSize: mS(13),
    },
    carEmoji: {
        fontSize: mS(24),
    },

    // No-driver popup
    popupOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        justifyContent: 'flex-end',
    },
    popupSheet: {
        borderTopLeftRadius: mS(28),
        borderTopRightRadius: mS(28),
        paddingHorizontal: hS(20),
        paddingTop: vS(24),
        // Runs past the screen edge so no gap shows between the sheet and the keyboard
        paddingBottom: vS(32) + 60,
        marginBottom: -60,
    },
    popupHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: hS(14),
        marginBottom: vS(20),
    },
    popupIcon: {
        width: mS(52),
        height: mS(52),
        borderRadius: mS(26),
        justifyContent: 'center',
        alignItems: 'center',
    },
    popupTimerText: {
        fontSize: mS(12),
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
        marginTop: vS(8),
    },
    tipsTitle: {
        fontSize: mS(15),
        fontWeight: '700',
        marginTop: vS(22),
        marginBottom: vS(10),
    },
    tipsOptional: {
        fontSize: mS(13),
        fontWeight: '400',
    },
    tipsContainer: {
        flexDirection: 'row',
        gap: hS(8),
    },
    tipButton: {
        flex: 1,
        height: vS(46),
        borderWidth: 1.5,
        borderRadius: mS(12),
        alignItems: 'center',
        justifyContent: 'center',
    },
    tipButtonText: {
        fontSize: mS(15),
        fontWeight: '600',
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderRadius: mS(12),
        paddingHorizontal: hS(14),
        marginTop: vS(10),
    },
    currencyPrefix: {
        fontSize: mS(16),
        fontWeight: '700',
        marginRight: hS(4),
    },
    customTipInput: {
        flex: 1,
        paddingVertical: vS(11),
        fontSize: mS(16),
    },
    popupFareRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        marginTop: vS(18),
        paddingTop: vS(14),
    },
    popupPrimary: {
        height: vS(52),
        borderRadius: mS(14),
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: vS(16),
    },
    popupPrimaryText: {
        fontSize: mS(16),
        fontWeight: '700',
    },
    popupSecondary: {
        height: vS(48),
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: vS(4),
    },
    popupSecondaryText: {
        fontSize: mS(15),
        fontWeight: '600',
    },
});

export default SearchingDriver;