import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    ScrollView,
    StatusBar,
    Modal,
    TextInput,
    TouchableWithoutFeedback,
    Keyboard,
    ActivityIndicator,
    AppState,
    AppStateStatus,
    Linking,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Animated, { FadeInUp, FadeIn } from 'react-native-reanimated';
import { RideCompletedScreen_Nav, PaymentSuccessScreen_Nav } from '../../Navigations/navigations';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../../hooks/useAppTheme';

import colors from '../../constant/colors';
import { hS, mS, vS } from '../../lib/responsive';
import {
    useGetWalletBalanceQuery,
    usePayTripWithWalletMutation,
    useCreateUPIOrderMutation,
    useVerifyUPIOrderStatusMutation,
} from '../../service/userApi';
import { useSocket } from '../../Socket/SocketContext';
import { TripStatus } from '../../enums/trip.enum';
import { useApplyReferralDiscountMutation } from '../../service/referralApi';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveActiveTrip } from '../../service/utils/tripstorage';
import {
    UPI_APPS,
    UPIAppKey,
    checkUPIAppInstalled,
    launchUPIPayment,
} from '../../service/upiPaymentService';

type PaymentMethodType = UPIAppKey | 'CASH' | 'WALLET';

const CheckoutScreen = () => {
    const route = useRoute<any>();
    const navigation = useNavigation<any>();
    const trip = route?.params;
    const insets = useSafeAreaInsets();
    const { colors: appColors, isDark } = useAppTheme();

    const [createUPIOrder] = useCreateUPIOrderMutation();
    const [verifyUPIOrderStatus] = useVerifyUPIOrderStatusMutation();
    const [applyDiscount] = useApplyReferralDiscountMutation();
    const [payTripWithWallet] = usePayTripWithWalletMutation();

    const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('GPAY');
    const [isProcessing, setIsProcessing] = useState(false);
    const [discountData, setDiscountData] = useState<any>(null);

    // Wallet PIN state
    const [walletPinModalVisible, setWalletPinModalVisible] = useState(false);
    const [walletPin, setWalletPin] = useState('');

    // UPI verification modal & tracking
    const [verifyingModalVisible, setVerifyingModalVisible] = useState(false);
    const [verificationStep, setVerificationStep] = useState<'initiating' | 'verifying' | 'success' | 'failed' | 'pending'>('initiating');
    const [verificationMessage, setVerificationMessage] = useState('Connecting to payment application...');

    // App availability state
    const [appAvailability, setAppAvailability] = useState<Record<string, boolean>>({
        GPAY: true,
        PHONEPE: true,
        PAYTM: true,
        OTHER_UPI: true,
    });

    // Refs for return handling
    const awaitingReturnRef = useRef(false);
    const activeOrderIdRef = useRef<string | null>(null);
    const pollingTimerRef = useRef<any>(null);
    const pollAttemptsRef = useRef(0);
    const previousAppStateRef = useRef<AppStateStatus>(AppState.currentState);

    // Save active trip to storage so reopen / session manager knows this trip is active
    useEffect(() => {
        if (trip?.trip_id) {
            saveActiveTrip(trip.trip_id);
        }
    }, [trip?.trip_id]);

    const { onTripStatusChanged, joinTripRoom } = useSocket();
    const userId = useSelector((state: RootState) => state.userSlice.user?.id || '');
    const { data: walletData } = useGetWalletBalanceQuery(userId, { skip: !userId });
    const walletBalance = walletData?.data?.balance ?? 0;

    // Check installed UPI applications on mount
    useEffect(() => {
        let isMounted = true;
        const checkApps = async () => {
            const results: Record<string, boolean> = {};
            for (const app of UPI_APPS) {
                const installed = await checkUPIAppInstalled(app.key);
                results[app.key] = installed;
            }
            if (isMounted) {
                setAppAvailability((prev) => ({ ...prev, ...results }));
            }
        };
        checkApps();
        return () => {
            isMounted = false;
        };
    }, []);

    // Fetch referral discount on mount
    useEffect(() => {
        const fetchDiscount = async () => {
            try {
                const res = await applyDiscount({
                    minRideAmount: 0,
                    tripId: trip?.trip_id,
                }).unwrap();
                if (res.success && res.data?.applied) {
                    setDiscountData(res.data);
                }
            } catch (err) {
                // Ignore silent failure
            }
        };
        fetchDiscount();
    }, [trip?.trip_id]);

    // Socket sync: If driver marks trip as COMPLETED (e.g. manual cash pay) while on this screen
    useEffect(() => {
        if (!trip?.trip_id) return;

        joinTripRoom(trip.trip_id, trip.user_id || 'USER', 'USER');

        const unsub = onTripStatusChanged((data: any) => {
            const incomingTripId = data.trip_id || data.tripId || data.rideId;
            if (incomingTripId?.toString() !== trip.trip_id?.toString()) return;

            const newStatus = data.status || data.trip_status || data.trip?.trip_status;
            if (newStatus === TripStatus.COMPLETED) {
                Alert.alert(
                    'Ride Completed',
                    'The driver has marked this trip as completed. Proceeding to summary.',
                    [
                        {
                            text: 'OK',
                            onPress: () => {
                                navigation.navigate(PaymentSuccessScreen_Nav, {
                                    targetScreen: RideCompletedScreen_Nav,
                                    tripData: {
                                        ...trip,
                                        payment_status: 'PAID',
                                        isHandCash: true,
                                    },
                                });
                            },
                        },
                    ],
                    { cancelable: false }
                );
            }
        });

        return () => unsub();
    }, [trip?.trip_id]);

    // Cleanup polling timer on unmount
    useEffect(() => {
        return () => {
            if (pollingTimerRef.current) {
                clearTimeout(pollingTimerRef.current);
            }
        };
    }, []);

    const calculatedPayable = useMemo(() => {
        const total = trip?.total_fare || 0;
        if (!discountData) return total;

        const { discountType, discountValue } = discountData;
        if (discountType === 'PERCENTAGE') {
            const discountAmount = (total * discountValue) / 100;
            return Math.max(0, total - discountAmount);
        } else {
            return Math.max(0, total - (discountValue || 0));
        }
    }, [trip?.total_fare, discountData]);

    const discountAmount = useMemo(() => {
        if (trip?.discount > 0) return trip.discount;
        return (trip?.total_fare || 0) - calculatedPayable;
    }, [trip?.discount, trip?.total_fare, calculatedPayable]);

    const product = {
        name: 'T2Drive Premium',
        description: `${trip?.ride_type?.replace(/[-_]/g, ' ').toUpperCase() || 'RIDE'} Trip`,
        Bprice: trip?.base_fare || 0,
        allowances: trip?.driver_allowance || (trip?.total_fare || 0) - (trip?.base_fare || 0) + (trip?.discount || 0),
        Tprice: (Number(trip?.base_fare) || 0) + (Number(trip?.driver_allowance) || 0),
        payable: trip?.discount > 0 ? (trip?.total_fare || 0) : calculatedPayable,
        discount: discountAmount,
        pickupaddress: trip?.pickup_address,
        dropaddress: trip?.drop_address,
        currency: 'INR',
    };

    /**
     * Poll backend S2S verification endpoint to confirm payment with the acquiring bank.
     */
    const verifyPaymentWithBackend = useCallback(async (orderId: string, isManualCheck = false) => {
        try {
            setVerifyingModalVisible(true);
            setVerificationStep('verifying');
            setVerificationMessage('Verifying payment confirmation with your bank...');

            const res = await verifyUPIOrderStatus({
                order_id: orderId,
                trip_id: trip?.trip_id,
                amount: product.payable,
            }).unwrap();

            if (res.status === 'PAID' || res.success) {
                // Payment Verified Successfully!
                awaitingReturnRef.current = false;
                setVerificationStep('success');
                setVerificationMessage('Payment received and confirmed!');
                try {
                    await AsyncStorage.removeItem('pending_upi_payment');
                } catch (e) {}

                if (pollingTimerRef.current) clearTimeout(pollingTimerRef.current);

                setTimeout(() => {
                    setVerifyingModalVisible(false);
                    setIsProcessing(false);
                    navigation.navigate(PaymentSuccessScreen_Nav, {
                        targetScreen: RideCompletedScreen_Nav,
                        tripData: {
                            ...trip,
                            payment_status: 'PAID',
                            payment_method: 'UPI',
                            paid_amount: product.payable,
                        },
                    });
                }, 1200);
                return;
            }

            if (res.status === 'FAILED') {
                awaitingReturnRef.current = false;
                setVerificationStep('failed');
                setVerificationMessage(res.message || 'Payment was declined or cancelled.');
                setIsProcessing(false);
                return;
            }

            // Status is PENDING: poll up to 5 times (every 2.5 seconds)
            if (pollAttemptsRef.current < 5 && !isManualCheck) {
                pollAttemptsRef.current += 1;
                pollingTimerRef.current = setTimeout(() => {
                    verifyPaymentWithBackend(orderId, false);
                }, 2500);
            } else {
                setVerificationStep('pending');
                setVerificationMessage('Bank confirmation is still in progress. Please check again in a few moments.');
                setIsProcessing(false);
            }
        } catch (error: any) {
            if (pollAttemptsRef.current < 4 && !isManualCheck) {
                pollAttemptsRef.current += 1;
                pollingTimerRef.current = setTimeout(() => {
                    verifyPaymentWithBackend(orderId, false);
                }, 2500);
            } else {
                setVerificationStep('pending');
                setVerificationMessage(error?.data?.message || 'Verification timed out. You can tap "Check Again" below.');
                setIsProcessing(false);
            }
        }
    }, [trip, product.payable, navigation, verifyUPIOrderStatus]);

    /**
     * Dual-Trigger Return Handling:
     * 1. Deep link URL listener (t2driveapp://payment-callback)
     * 2. AppState active listener (when user switches back from UPI app)
     */
    useEffect(() => {
        // 1. Deep Link Handler
        const handleOpenUrl = (event: { url: string }) => {
            if (!event?.url) return;
            if (event.url.includes('payment-callback')) {
                const match = event.url.match(/order_id=([^&]+)/);
                const orderId = match ? match[1] : activeOrderIdRef.current;
                if (orderId) {
                    activeOrderIdRef.current = orderId;
                    verifyPaymentWithBackend(orderId, false);
                }
            }
        };

        const linkingSub = Linking.addEventListener('url', handleOpenUrl);

        // 2. AppState Handler (User returns to app from UPI app)
        const handleAppStateChange = (nextAppState: AppStateStatus) => {
            const isResuming = previousAppStateRef.current.match(/inactive|background/) && nextAppState === 'active';
            if (isResuming && awaitingReturnRef.current && activeOrderIdRef.current) {
                // Short delay to give gateway time to register the callback
                setTimeout(() => {
                    if (awaitingReturnRef.current && activeOrderIdRef.current) {
                        pollAttemptsRef.current = 0;
                        verifyPaymentWithBackend(activeOrderIdRef.current, false);
                    }
                }, 1000);
            }
            previousAppStateRef.current = nextAppState;
        };

        const appStateSub = AppState.addEventListener('change', handleAppStateChange);

        return () => {
            linkingSub.remove();
            appStateSub.remove();
        };
    }, [verifyPaymentWithBackend]);

    // Cold-start & Reopen Handler: Check if app was opened/reopened with callback URL or pending payment
    useEffect(() => {
        const checkInitialReturnOrPending = async () => {
            // A. Check if navigated directly via deep link with order_id in params
            if (route.params?.order_id) {
                activeOrderIdRef.current = route.params.order_id;
                awaitingReturnRef.current = true;
                verifyPaymentWithBackend(route.params.order_id, false);
                return;
            }

            // B. Check cold-start initial URL
            try {
                const initialUrl = await Linking.getInitialURL();
                if (initialUrl && initialUrl.includes('payment-callback')) {
                    const match = initialUrl.match(/order_id=([^&]+)/);
                    const orderId = match ? match[1] : null;
                    if (orderId) {
                        activeOrderIdRef.current = orderId;
                        awaitingReturnRef.current = true;
                        verifyPaymentWithBackend(orderId, false);
                        return;
                    }
                }
            } catch (e) {
                // ignore
            }

            // C. Check stored pending payment from AsyncStorage (if user closed and reopened app)
            try {
                const pendingRaw = await AsyncStorage.getItem('pending_upi_payment');
                if (pendingRaw) {
                    const pending = JSON.parse(pendingRaw);
                    if (pending?.order_id && (!pending.trip_id || pending.trip_id === trip?.trip_id)) {
                        activeOrderIdRef.current = pending.order_id;
                        awaitingReturnRef.current = true;
                        verifyPaymentWithBackend(pending.order_id, false);
                    }
                }
            } catch (e) {
                // ignore
            }
        };

        checkInitialReturnOrPending();
    }, [route.params?.order_id, trip?.trip_id, verifyPaymentWithBackend]);

    /**
     * Initiate UPI Payment Flow:
     * Creates order on backend, generates UPI intent URI, and launches selected app.
     */
    const handleUPIPayment = async (appKey: UPIAppKey) => {
        setIsProcessing(true);
        setVerifyingModalVisible(true);
        setVerificationStep('initiating');
        setVerificationMessage(`Opening ${getAppName(appKey)}...`);
        pollAttemptsRef.current = 0;

        try {
            const orderRes = await createUPIOrder({
                amount: product.payable,
                trip_id: trip?.trip_id,
                user_id: userId,
                app: appKey,
            }).unwrap();

            if (!orderRes.success || !orderRes.order_id) {
                throw new Error('Unable to create payment order.');
            }

            activeOrderIdRef.current = orderRes.order_id;
            awaitingReturnRef.current = true;

            try {
                await AsyncStorage.setItem(
                    'pending_upi_payment',
                    JSON.stringify({
                        order_id: orderRes.order_id,
                        trip_id: trip?.trip_id,
                        payable: product.payable,
                    })
                );
            } catch (e) {}

            const launchResult = await launchUPIPayment(
                appKey,
                orderRes.upi_intent_url,
                orderRes.app_urls
            );

            if (!launchResult.success) {
                awaitingReturnRef.current = false;
                setVerifyingModalVisible(false);
                setIsProcessing(false);
                Alert.alert(
                    'Could Not Open App',
                    launchResult.error || `Could not open ${getAppName(appKey)}. Please try "Other UPI Apps" or another payment method.`
                );
            } else {
                setVerificationStep('verifying');
                setVerificationMessage('Complete the payment in your UPI app. We will verify once you return.');
            }
        } catch (err: any) {
            awaitingReturnRef.current = false;
            setVerifyingModalVisible(false);
            setIsProcessing(false);
            Alert.alert('Payment Error', err?.data?.message || err?.message || 'Failed to initiate payment. Please try again.');
        }
    };

    /**
     * Handle Wallet Payment Flow
     */
    const handleWalletPayment = async () => {
        if (walletPin.length < 4) {
            Alert.alert('Enter PIN', 'Please enter your 4-digit wallet PIN');
            return;
        }
        setWalletPinModalVisible(false);
        setIsProcessing(true);
        setVerifyingModalVisible(true);
        setVerificationStep('verifying');
        setVerificationMessage('Processing payment from your T2Drive wallet...');

        try {
            const res = await payTripWithWallet({
                userId,
                amount: product.payable,
                pin: walletPin,
                trip_id: trip?.trip_id,
                description: `Trip payment - ${product.description}`,
            }).unwrap();

            if (res.success) {
                setVerificationStep('success');
                setVerificationMessage('Wallet payment successful!');
                setTimeout(() => {
                    setVerifyingModalVisible(false);
                    setIsProcessing(false);
                    navigation.navigate(PaymentSuccessScreen_Nav, {
                        targetScreen: RideCompletedScreen_Nav,
                        tripData: { ...trip, payment_status: 'PAID', payment_method: 'WALLET' },
                    });
                }, 1000);
            } else {
                setVerifyingModalVisible(false);
                setIsProcessing(false);
                Alert.alert('Payment Failed', res.message || 'Wallet payment could not be processed.');
            }
        } catch (err: any) {
            setVerifyingModalVisible(false);
            setIsProcessing(false);
            Alert.alert('Payment Failed', err?.data?.message || 'An error occurred during wallet payment.');
        }
    };

    /**
     * Main Confirm & Pay Button Action
     */
    const handleConfirmPayment = async () => {
        if (isProcessing) return;

        if (paymentMethod === 'CASH') {
            Alert.alert(
                'Cash Payment',
                'Please pay directly to the driver upon ride completion. Once the driver confirms the payment, your trip will be finalized.',
                [{ text: 'OK' }]
            );
            return;
        }

        if (paymentMethod === 'WALLET') {
            if (walletBalance < product.payable) {
                Alert.alert(
                    'Insufficient Wallet Balance',
                    `Your wallet balance (₹${walletBalance.toFixed(2)}) is less than the payable fare (₹${product.payable.toFixed(2)}). Please top up your wallet or choose a UPI app.`
                );
                return;
            }
            setWalletPin('');
            setWalletPinModalVisible(true);
            return;
        }

        // UPI Payment (GPAY, PHONEPE, PAYTM, OTHER_UPI)
        await handleUPIPayment(paymentMethod);
    };

    const getAppName = (key: PaymentMethodType) => {
        switch (key) {
            case 'GPAY':
                return 'Google Pay';
            case 'PHONEPE':
                return 'PhonePe';
            case 'PAYTM':
                return 'Paytm';
            case 'OTHER_UPI':
                return 'UPI App';
            case 'CASH':
                return 'Cash';
            case 'WALLET':
                return 'Wallet';
            default:
                return 'UPI';
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: appColors.background }]}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={appColors.background} />

            <ScrollView
                contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + vS(140) }]}
                showsVerticalScrollIndicator={false}
            >
                {/* TRIP SUMMARY CARD */}
                <Animated.View
                    entering={FadeInUp.delay(150).duration(500)}
                    style={[styles.tripCard, { backgroundColor: appColors.card, borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0' }]}
                >
                    <View style={[styles.tripCardHeader, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.15)' : '#F0F5FF' }]}>
                        <View style={[styles.carIconBox, { backgroundColor: isDark ? '#1E293B' : '#FFFFFF' }]}>
                            <MaterialCommunityIcons name="car" size={mS(24)} color={isDark ? '#60A5FA' : '#0F172A'} />
                        </View>
                        <View style={styles.tripCardHeaderTexts}>
                            <Text style={[styles.tripCardTitle, { color: appColors.text }]} numberOfLines={1}>
                                {product.description}
                            </Text>
                            <Text style={[styles.tripCardSubtitle, { color: appColors.secondaryText }]}>
                                T2Drive Verified Booking
                            </Text>
                        </View>
                        <View style={[styles.statusBadge, { backgroundColor: '#ECFDF5' }]}>
                            <Text style={styles.statusBadgeText}>Trip Completed</Text>
                        </View>
                    </View>

                    {/* ROUTE INFO */}
                    <View style={styles.routeSection}>
                        <View style={styles.routeIndicator}>
                            <View style={[styles.dot, { backgroundColor: '#10B981' }]} />
                            <View style={[styles.line, { backgroundColor: isDark ? '#374151' : '#E2E8F0' }]} />
                            <MaterialCommunityIcons name="map-marker" size={mS(18)} color="#EF4444" />
                        </View>
                        <View style={styles.routeDetails}>
                            <View style={styles.locationBox}>
                                <Text style={[styles.locationLabel, { color: '#64748B' }]}>PICKUP LOCATION</Text>
                                <Text style={[styles.locationText, { color: appColors.text }]}>
                                    {product.pickupaddress || 'Current Location'}
                                </Text>
                            </View>
                            <View style={[styles.locationBox, { marginTop: vS(16) }]}>
                                <Text style={[styles.locationLabel, { color: '#64748B' }]}>DROP-OFF LOCATION</Text>
                                <Text style={[styles.locationText, { color: appColors.text }]}>
                                    {product.dropaddress || 'Destination'}
                                </Text>
                            </View>
                        </View>
                    </View>
                </Animated.View>

                {/* PAYMENT METHOD SELECTION CARD */}
                <Animated.View
                    entering={FadeInUp.delay(250).duration(500)}
                    style={[styles.sectionCard, { backgroundColor: appColors.card, borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0' }]}
                >
                    <View style={styles.sectionHeaderRow}>
                        <MaterialCommunityIcons name="shield-check" size={mS(18)} color="#10B981" />
                        <Text style={[styles.sectionTitle, { color: appColors.text }]}>SELECT PAYMENT METHOD</Text>
                    </View>
                    <Text style={[styles.sectionSubtitle, { color: appColors.secondaryText }]}>
                        Direct UPI app-to-app payment with instant bank confirmation
                    </Text>

                    {/* POPULAR UPI APPS */}
                    <View style={styles.paymentList}>
                        {UPI_APPS.map((item) => {
                            const isSelected = paymentMethod === item.key;
                            return (
                                <TouchableOpacity
                                    key={item.key}
                                    activeOpacity={0.75}
                                    style={[
                                        styles.paymentOptionCard,
                                        {
                                            backgroundColor: isSelected
                                                ? (isDark ? 'rgba(16, 185, 129, 0.12)' : '#F0FDF4')
                                                : (isDark ? 'rgba(255, 255, 255, 0.03)' : '#FAFAFA'),
                                            borderColor: isSelected ? '#10B981' : (isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0'),
                                        },
                                    ]}
                                    onPress={() => setPaymentMethod(item.key)}
                                >
                                    <View
                                        style={[
                                            styles.appIconCircle,
                                            { backgroundColor: isDark ? item.darkBgColor : item.bgColor },
                                        ]}
                                    >
                                        <MaterialCommunityIcons
                                            name={item.iconName}
                                            size={mS(22)}
                                            color={item.brandColor}
                                        />
                                    </View>
                                    <View style={styles.optionDetails}>
                                        <View style={styles.optionTitleRow}>
                                            <Text style={[styles.optionTitle, { color: appColors.text }]}>
                                                {item.name}
                                            </Text>
                                            {item.badge && (
                                                <View style={[styles.popularBadge, { backgroundColor: item.brandColor }]}>
                                                    <Text style={styles.popularBadgeText}>{item.badge}</Text>
                                                </View>
                                            )}
                                        </View>
                                        <Text style={[styles.optionSubtitle, { color: appColors.secondaryText }]}>
                                            {item.subtitle}
                                        </Text>
                                    </View>

                                    {/* Radio Button */}
                                    <View
                                        style={[
                                            styles.radioOuter,
                                            { borderColor: isSelected ? '#10B981' : '#94A3B8' },
                                        ]}
                                    >
                                        {isSelected && <View style={[styles.radioInner, { backgroundColor: '#10B981' }]} />}
                                    </View>
                                </TouchableOpacity>
                            );
                        })}

                        {/* DIVIDER */}
                        <View style={[styles.methodDivider, { borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }]} />

                        {/* WALLET OPTION */}
                        <TouchableOpacity
                            activeOpacity={0.75}
                            style={[
                                styles.paymentOptionCard,
                                {
                                    backgroundColor: paymentMethod === 'WALLET'
                                        ? (isDark ? 'rgba(16, 185, 129, 0.12)' : '#F0FDF4')
                                        : (isDark ? 'rgba(255, 255, 255, 0.03)' : '#FAFAFA'),
                                    borderColor: paymentMethod === 'WALLET' ? '#10B981' : (isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0'),
                                },
                            ]}
                            onPress={() => setPaymentMethod('WALLET')}
                        >
                            <View style={[styles.appIconCircle, { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : '#EEF2FF' }]}>
                                <MaterialCommunityIcons name="wallet" size={mS(22)} color="#6366F1" />
                            </View>
                            <View style={styles.optionDetails}>
                                <View style={styles.optionTitleRow}>
                                    <Text style={[styles.optionTitle, { color: appColors.text }]}>T2Drive Wallet</Text>
                                    <View style={[styles.balancePill, { backgroundColor: walletBalance >= product.payable ? '#ECFDF5' : '#FEF2F2' }]}>
                                        <Text style={[styles.balancePillText, { color: walletBalance >= product.payable ? '#10B981' : '#EF4444' }]}>
                                            ₹{walletBalance.toFixed(2)}
                                        </Text>
                                    </View>
                                </View>
                                <Text style={[styles.optionSubtitle, { color: appColors.secondaryText }]}>
                                    Instant 1-tap deduction with PIN
                                </Text>
                            </View>
                            <View
                                style={[
                                    styles.radioOuter,
                                    { borderColor: paymentMethod === 'WALLET' ? '#10B981' : '#94A3B8' },
                                ]}
                            >
                                {paymentMethod === 'WALLET' && <View style={[styles.radioInner, { backgroundColor: '#10B981' }]} />}
                            </View>
                        </TouchableOpacity>

                        {/* CASH OPTION */}
                        <TouchableOpacity
                            activeOpacity={0.75}
                            style={[
                                styles.paymentOptionCard,
                                {
                                    backgroundColor: paymentMethod === 'CASH'
                                        ? (isDark ? 'rgba(16, 185, 129, 0.12)' : '#F0FDF4')
                                        : (isDark ? 'rgba(255, 255, 255, 0.03)' : '#FAFAFA'),
                                    borderColor: paymentMethod === 'CASH' ? '#10B981' : (isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0'),
                                },
                            ]}
                            onPress={() => setPaymentMethod('CASH')}
                        >
                            <View style={[styles.appIconCircle, { backgroundColor: isDark ? 'rgba(245, 158, 11, 0.15)' : '#FEF3C7' }]}>
                                <MaterialCommunityIcons name="cash" size={mS(22)} color="#F59E0B" />
                            </View>
                            <View style={styles.optionDetails}>
                                <Text style={[styles.optionTitle, { color: appColors.text }]}>Cash to Driver</Text>
                                <Text style={[styles.optionSubtitle, { color: appColors.secondaryText }]}>
                                    Pay physical cash directly to driver
                                </Text>
                            </View>
                            <View
                                style={[
                                    styles.radioOuter,
                                    { borderColor: paymentMethod === 'CASH' ? '#10B981' : '#94A3B8' },
                                ]}
                            >
                                {paymentMethod === 'CASH' && <View style={[styles.radioInner, { backgroundColor: '#10B981' }]} />}
                            </View>
                        </TouchableOpacity>
                    </View>
                </Animated.View>

                {/* FARE BREAKDOWN CARD */}
                <Animated.View
                    entering={FadeInUp.delay(350).duration(500)}
                    style={[styles.sectionCard, { backgroundColor: appColors.card, borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0' }]}
                >
                    <Text style={[styles.sectionTitle, { color: appColors.text, marginBottom: vS(16) }]}>
                        FARE SUMMARY
                    </Text>

                    <View style={styles.fareSection}>
                        <View style={styles.fareRow}>
                            <Text style={[styles.fareLabel, { color: '#64748B' }]}>Base Ride Fare</Text>
                            <Text style={[styles.fareValue, { color: appColors.text }]}>
                                ₹{Number(product.Bprice).toFixed(2)}
                            </Text>
                        </View>
                        <View style={styles.fareRow}>
                            <Text style={[styles.fareLabel, { color: '#64748B' }]}>Driver Allowance</Text>
                            <Text style={[styles.fareValue, { color: appColors.text }]}>
                                ₹{Number(product.allowances).toFixed(2)}
                            </Text>
                        </View>
                        {product.discount > 0 && (
                            <View style={styles.fareRow}>
                                <Text style={[styles.fareLabel, { color: '#10B981', fontWeight: '700' }]}>
                                    {trip?.coupon_code ? `Coupon (${trip.coupon_code})` : 'Referral / Promo Discount'}
                                </Text>
                                <Text style={[styles.fareValue, { color: '#10B981', fontWeight: '700' }]}>
                                    - ₹{Number(product.discount).toFixed(2)}
                                </Text>
                            </View>
                        )}
                        <View style={[styles.dottedDivider, { borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0' }]} />
                        <View style={[styles.fareRow, styles.totalRow]}>
                            <View>
                                <Text style={[styles.totalLabel, { color: appColors.text }]}>Total Payable</Text>
                                <Text style={[styles.taxInclusiveText, { color: appColors.secondaryText }]}>
                                    Inclusive of all applicable taxes
                                </Text>
                            </View>
                            <Text style={[styles.totalValue, { color: '#10B981' }]}>
                                ₹{Number(product.payable).toFixed(2)}
                            </Text>
                        </View>
                    </View>
                </Animated.View>
            </ScrollView>

            {/* STICKY FOOTER */}
            <View
                style={[
                    styles.footer,
                    {
                        paddingBottom: Math.max(insets.bottom, vS(16)),
                        backgroundColor: appColors.card,
                        borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
                    },
                ]}
            >
                <TouchableOpacity
                    onPress={handleConfirmPayment}
                    disabled={isProcessing}
                    activeOpacity={0.88}
                    style={[
                        styles.payButton,
                        { backgroundColor: colors.button },
                        isProcessing && { opacity: 0.7 },
                    ]}
                >
                    <View style={styles.btnContent}>
                        {isProcessing ? (
                            <ActivityIndicator size="small" color="#FFF" />
                        ) : (
                            <MaterialCommunityIcons name="lock-check" size={mS(20)} color="#FFF" />
                        )}
                        <Text style={styles.payButtonText}>
                            {isProcessing
                                ? 'Connecting to Payment...'
                                : paymentMethod === 'CASH'
                                ? `Confirm Cash Payment • ₹${Number(product.payable).toFixed(2)}`
                                : `Pay ₹${Number(product.payable).toFixed(2)} via ${getAppName(paymentMethod)}`}
                        </Text>
                        <MaterialCommunityIcons name="arrow-right" size={mS(18)} color="#FFF" />
                    </View>
                </TouchableOpacity>
            </View>

            {/* ─── UPI BANK VERIFICATION MODAL ─── */}
            <Modal
                visible={verifyingModalVisible}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => {
                    // Prevent accidental dismiss during verification
                    if (verificationStep !== 'verifying') {
                        setVerifyingModalVisible(false);
                    }
                }}
            >
                <View style={styles.modalOverlay}>
                    <Animated.View
                        entering={FadeIn.duration(300)}
                        style={[styles.verificationCard, { backgroundColor: appColors.card }]}
                    >
                        {verificationStep === 'success' ? (
                            <View style={[styles.statusIconCircle, { backgroundColor: '#ECFDF5' }]}>
                                <MaterialCommunityIcons name="check-circle" size={mS(48)} color="#10B981" />
                            </View>
                        ) : verificationStep === 'failed' ? (
                            <View style={[styles.statusIconCircle, { backgroundColor: '#FEF2F2' }]}>
                                <MaterialCommunityIcons name="close-circle" size={mS(48)} color="#EF4444" />
                            </View>
                        ) : verificationStep === 'pending' ? (
                            <View style={[styles.statusIconCircle, { backgroundColor: '#FFFBEB' }]}>
                                <MaterialCommunityIcons name="clock-alert-outline" size={mS(48)} color="#F59E0B" />
                            </View>
                        ) : (
                            <View style={[styles.statusIconCircle, { backgroundColor: '#F0F9FF' }]}>
                                <ActivityIndicator size="large" color="#0284C7" />
                            </View>
                        )}

                        <Text style={[styles.verifyTitle, { color: appColors.text }]}>
                            {verificationStep === 'success'
                                ? 'Payment Successful'
                                : verificationStep === 'failed'
                                ? 'Payment Failed'
                                : verificationStep === 'pending'
                                ? 'Confirmation Pending'
                                : 'Verifying with Bank'}
                        </Text>

                        <Text style={[styles.verifySub, { color: appColors.secondaryText }]}>
                            {verificationMessage}
                        </Text>

                        <View style={[styles.verifyAmountBadge, { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' }]}>
                            <Text style={[styles.verifyAmountLabel, { color: appColors.secondaryText }]}>
                                Total Fare Amount
                            </Text>
                            <Text style={[styles.verifyAmountValue, { color: appColors.text }]}>
                                ₹{Number(product.payable).toFixed(2)}
                            </Text>
                        </View>

                        {/* Action buttons if verification is pending or failed */}
                        {verificationStep === 'pending' && (
                            <View style={styles.verifyActionRow}>
                                <TouchableOpacity
                                    style={[styles.verifyRetryBtn, { backgroundColor: colors.button }]}
                                    onPress={() => {
                                        if (activeOrderIdRef.current) {
                                            verifyPaymentWithBackend(activeOrderIdRef.current, true);
                                        }
                                    }}
                                >
                                    <MaterialCommunityIcons name="refresh" size={mS(18)} color="#FFF" />
                                    <Text style={styles.verifyBtnText}>Check Status Again</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.verifyCancelBtn, { borderColor: isDark ? '#374151' : '#E2E8F0' }]}
                                    onPress={async () => {
                                        awaitingReturnRef.current = false;
                                        setVerifyingModalVisible(false);
                                        setIsProcessing(false);
                                        try {
                                            await AsyncStorage.removeItem('pending_upi_payment');
                                        } catch (e) {}
                                    }}
                                >
                                    <Text style={[styles.verifyCancelText, { color: appColors.text }]}>
                                        Select Other Option
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        {verificationStep === 'failed' && (
                            <TouchableOpacity
                                style={[styles.verifyRetryBtn, { backgroundColor: '#EF4444', width: '100%', marginTop: vS(16) }]}
                                onPress={async () => {
                                    awaitingReturnRef.current = false;
                                    setVerifyingModalVisible(false);
                                    setIsProcessing(false);
                                    try {
                                        await AsyncStorage.removeItem('pending_upi_payment');
                                    } catch (e) {}
                                }}
                            >
                                <Text style={styles.verifyBtnText}>Try Again</Text>
                            </TouchableOpacity>
                        )}

                        <View style={styles.secureFooterNote}>
                            <MaterialCommunityIcons name="shield-lock-outline" size={mS(14)} color="#10B981" />
                            <Text style={styles.secureFooterText}>
                                NPCI & RBI 256-Bit Encrypted Secure Transaction
                            </Text>
                        </View>
                    </Animated.View>
                </View>
            </Modal>

            {/* ─── WALLET PIN MODAL ─── */}
            <Modal
                visible={walletPinModalVisible}
                transparent
                animationType="slide"
                statusBarTranslucent
                onRequestClose={() => setWalletPinModalVisible(false)}
            >
                <TouchableWithoutFeedback
                    onPress={() => {
                        Keyboard.dismiss();
                        setWalletPinModalVisible(false);
                    }}
                >
                    <View style={styles.modalOverlay} />
                </TouchableWithoutFeedback>
                <View style={[styles.pinModalSheet, { backgroundColor: appColors.card }]}>
                    <View style={[styles.sheetHandle, { backgroundColor: isDark ? '#4B5563' : '#E2E8F0' }]} />
                    <View style={styles.pinSheetHeader}>
                        <MaterialCommunityIcons name="lock-outline" size={mS(28)} color={colors.button} />
                        <Text style={[styles.pinSheetTitle, { color: appColors.text }]}>Enter Wallet PIN</Text>
                        <Text style={[styles.pinSheetSub, { color: appColors.secondaryText }]}>
                            Authorise payment of ₹{Number(product.payable).toFixed(2)} from your wallet
                        </Text>
                    </View>
                    <View style={[styles.pinInputRow, { borderColor: isDark ? '#374151' : '#E2E8F0' }]}>
                        <TextInput
                            style={[styles.pinInput, { color: appColors.text }]}
                            placeholder="••••"
                            placeholderTextColor={appColors.secondaryText}
                            secureTextEntry
                            keyboardType="numeric"
                            maxLength={4}
                            value={walletPin}
                            onChangeText={setWalletPin}
                            autoFocus
                        />
                    </View>
                    <TouchableOpacity
                        style={[
                            styles.pinConfirmBtn,
                            { backgroundColor: colors.button, opacity: walletPin.length < 4 ? 0.5 : 1 },
                        ]}
                        onPress={handleWalletPayment}
                        disabled={walletPin.length < 4}
                        activeOpacity={0.85}
                    >
                        <Text style={styles.pinConfirmText}>Confirm Payment</Text>
                        <MaterialCommunityIcons name="check" size={mS(20)} color="#FFF" />
                    </TouchableOpacity>
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: hS(16),
        paddingTop: vS(16),
    },
    tripCard: {
        borderRadius: mS(16),
        borderWidth: 1,
        overflow: 'hidden',
        marginBottom: vS(16),
    },
    tripCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: mS(14),
    },
    carIconBox: {
        padding: mS(8),
        borderRadius: mS(10),
        marginRight: hS(12),
    },
    tripCardHeaderTexts: {
        flex: 1,
    },
    tripCardTitle: {
        fontSize: mS(15),
        fontWeight: '700',
    },
    tripCardSubtitle: {
        fontSize: mS(12),
        marginTop: vS(2),
    },
    statusBadge: {
        paddingHorizontal: hS(10),
        paddingVertical: vS(4),
        borderRadius: mS(20),
    },
    statusBadgeText: {
        color: '#10B981',
        fontSize: mS(11),
        fontWeight: '700',
    },
    routeSection: {
        flexDirection: 'row',
        padding: mS(14),
    },
    routeIndicator: {
        width: hS(24),
        alignItems: 'center',
        paddingVertical: vS(4),
    },
    dot: {
        width: mS(8),
        height: mS(8),
        borderRadius: mS(4),
    },
    line: {
        width: 1.5,
        flex: 1,
        marginVertical: vS(4),
    },
    routeDetails: {
        flex: 1,
        marginLeft: hS(10),
    },
    locationBox: {
        gap: vS(2),
    },
    locationLabel: {
        fontSize: mS(10),
        fontWeight: '800',
        letterSpacing: 0.8,
    },
    locationText: {
        fontSize: mS(13),
        fontWeight: '600',
        lineHeight: mS(18),
    },
    sectionCard: {
        borderRadius: mS(16),
        borderWidth: 1,
        padding: mS(16),
        marginBottom: vS(16),
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: hS(6),
        marginBottom: vS(4),
    },
    sectionTitle: {
        fontSize: mS(13),
        fontWeight: '800',
        letterSpacing: 0.8,
    },
    sectionSubtitle: {
        fontSize: mS(12),
        marginBottom: vS(16),
    },
    paymentList: {
        gap: vS(10),
    },
    paymentOptionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: mS(12),
        borderRadius: mS(12),
        borderWidth: 1.5,
    },
    appIconCircle: {
        width: mS(42),
        height: mS(42),
        borderRadius: mS(10),
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: hS(12),
    },
    optionDetails: {
        flex: 1,
    },
    optionTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: hS(8),
    },
    optionTitle: {
        fontSize: mS(14),
        fontWeight: '700',
    },
    optionSubtitle: {
        fontSize: mS(12),
        marginTop: vS(2),
    },
    popularBadge: {
        paddingHorizontal: hS(6),
        paddingVertical: vS(2),
        borderRadius: mS(6),
    },
    popularBadgeText: {
        color: '#FFF',
        fontSize: mS(10),
        fontWeight: '700',
    },
    balancePill: {
        paddingHorizontal: hS(8),
        paddingVertical: vS(2),
        borderRadius: mS(10),
    },
    balancePillText: {
        fontSize: mS(11),
        fontWeight: '700',
    },
    radioOuter: {
        width: mS(20),
        height: mS(20),
        borderRadius: mS(10),
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: hS(10),
    },
    radioInner: {
        width: mS(10),
        height: mS(10),
        borderRadius: mS(5),
    },
    methodDivider: {
        borderTopWidth: 1,
        marginVertical: vS(4),
    },
    fareSection: {
        gap: vS(12),
    },
    fareRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    fareLabel: {
        fontSize: mS(14),
    },
    fareValue: {
        fontSize: mS(14),
        fontWeight: '700',
    },
    dottedDivider: {
        borderTopWidth: 1.5,
        borderStyle: 'dashed',
        marginVertical: vS(4),
    },
    totalRow: {
        marginTop: vS(2),
    },
    totalLabel: {
        fontSize: mS(16),
        fontWeight: '800',
    },
    taxInclusiveText: {
        fontSize: mS(11),
        marginTop: vS(2),
    },
    totalValue: {
        fontSize: mS(22),
        fontWeight: '900',
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: hS(16),
        paddingTop: vS(12),
        borderTopWidth: 1,
    },
    payButton: {
        height: vS(54),
        borderRadius: mS(14),
        alignItems: 'center',
        justifyContent: 'center',
    },
    btnContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        paddingHorizontal: hS(16),
    },
    payButtonText: {
        color: '#FFF',
        fontSize: mS(15),
        fontWeight: '700',
        flex: 1,
        textAlign: 'center',
    },
    // Verification Modal
    modalOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.65)',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: hS(24),
    },
    verificationCard: {
        width: '100%',
        borderRadius: mS(24),
        padding: mS(24),
        alignItems: 'center',
    },
    statusIconCircle: {
        width: mS(80),
        height: mS(80),
        borderRadius: mS(40),
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: vS(16),
    },
    verifyTitle: {
        fontSize: mS(18),
        fontWeight: '800',
        textAlign: 'center',
        marginBottom: vS(8),
    },
    verifySub: {
        fontSize: mS(13),
        textAlign: 'center',
        lineHeight: mS(18),
        marginBottom: vS(16),
        paddingHorizontal: hS(8),
    },
    verifyAmountBadge: {
        width: '100%',
        borderRadius: mS(12),
        paddingVertical: vS(10),
        alignItems: 'center',
        marginBottom: vS(16),
    },
    verifyAmountLabel: {
        fontSize: mS(11),
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    verifyAmountValue: {
        fontSize: mS(20),
        fontWeight: '800',
        marginTop: vS(2),
    },
    verifyActionRow: {
        width: '100%',
        gap: vS(10),
    },
    verifyRetryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: vS(48),
        borderRadius: mS(12),
        gap: hS(8),
    },
    verifyBtnText: {
        color: '#FFF',
        fontSize: mS(14),
        fontWeight: '700',
    },
    verifyCancelBtn: {
        height: vS(46),
        borderRadius: mS(12),
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    verifyCancelText: {
        fontSize: mS(13),
        fontWeight: '600',
    },
    secureFooterNote: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: hS(6),
        marginTop: vS(16),
    },
    secureFooterText: {
        color: '#64748B',
        fontSize: mS(11),
        fontWeight: '500',
    },
    // Wallet PIN Modal
    pinModalSheet: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        borderTopLeftRadius: mS(28),
        borderTopRightRadius: mS(28),
        paddingHorizontal: hS(24),
        paddingTop: vS(12),
        paddingBottom: vS(40),
        elevation: 20,
    },
    sheetHandle: {
        width: hS(40),
        height: vS(4),
        borderRadius: vS(2),
        alignSelf: 'center',
        marginBottom: vS(20),
    },
    pinSheetHeader: {
        alignItems: 'center',
        marginBottom: vS(24),
        gap: vS(6),
    },
    pinSheetTitle: {
        fontSize: mS(20),
        fontWeight: '800',
    },
    pinSheetSub: {
        fontSize: mS(13),
        textAlign: 'center',
    },
    pinInputRow: {
        borderWidth: 1.5,
        borderRadius: mS(16),
        height: vS(60),
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: vS(20),
        paddingHorizontal: hS(16),
    },
    pinInput: {
        fontSize: mS(28),
        fontWeight: '800',
        textAlign: 'center',
        letterSpacing: 12,
        width: '100%',
    },
    pinConfirmBtn: {
        height: vS(54),
        borderRadius: mS(16),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: hS(10),
    },
    pinConfirmText: {
        color: '#FFF',
        fontSize: mS(16),
        fontWeight: '800',
    },
});

export default CheckoutScreen;
