import React, { useState, useMemo, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    StatusBar,
    FlatList,
    TextInput,
    ActivityIndicator,
    Alert,
    Platform,
    Share,
    RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/store';
import { useAppTheme } from '../../hooks/useAppTheme';
import { hS, vS, mS } from '../../lib/responsive';
import colors from '../../constant/colors';
import DatePicker from '../../Components/DatePicker';
import {
    useGetBillingSummaryQuery,
    useGetTripQuery,
    useGetWalletTransactionsQuery,
} from '../../service/userApi';
import {
    downloadBillingReportPDF,
    shareBillingReportPDF,
    BillingReportPDFData,
} from '../../utils/pdfGenerator';
import { TransactionDetailsScreen_Nav, LocationSearch_Nav } from '../../Navigations/navigations';

type TabType = 'daily' | 'monthly' | 'transactions';
type StatusFilterType = 'ALL' | 'PAID' | 'PENDING' | 'FAILED' | 'REFUNDED';
type MethodFilterType = 'ALL' | 'WALLET' | 'ONLINE' | 'UPI' | 'CARD' | 'CASH';

export default function BillingReportsScreen() {
    const navigation = useNavigation<any>();
    const insets = useSafeAreaInsets();
    const { colors: appColors, isDark } = useAppTheme();
    const user = useSelector((state: RootState) => state.userSlice.user);
    const userId = user?.id || '';

    // Active tab
    const [activeTab, setActiveTab] = useState<TabType>('daily');

    // Dates state
    const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
    const [selectedDailyDate, setSelectedDailyDate] = useState<string>(todayStr);
    const [isDatePickerVisible, setIsDatePickerVisible] = useState(false);

    // Month state (YYYY-MM)
    const currentMonthStr = useMemo(() => new Date().toISOString().slice(0, 7), []);
    const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthStr);

    // Transaction tab filters
    const [txnSearchQuery, setTxnSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<StatusFilterType>('ALL');
    const [methodFilter, setMethodFilter] = useState<MethodFilterType>('ALL');

    // PDF generation state
    const [isExporting, setIsExporting] = useState(false);

    // ── Queries ──
    const {
        data: backendBillingData,
        isLoading: isBillingLoading,
        isFetching: isBillingFetching,
        refetch: refetchBilling,
    } = useGetBillingSummaryQuery(
        { userId, month: selectedMonth, date: activeTab === 'daily' ? selectedDailyDate : undefined },
        { skip: !userId }
    );

    // Fallback trip query
    const {
        data: tripsResponse,
        refetch: refetchTrips,
    } = useGetTripQuery({ id: userId, limit: 100 }, { skip: !userId });

    // Fallback wallet transactions query
    const {
        data: walletTxnResponse,
        refetch: refetchWalletTxns,
    } = useGetWalletTransactionsQuery({ userId, limit: 100 }, { skip: !userId });

    const handleRefresh = useCallback(() => {
        refetchBilling();
        refetchTrips();
        refetchWalletTxns();
    }, [refetchBilling, refetchTrips, refetchWalletTxns]);

    // ── Pre-generate Past 12 Months ──
    const monthOptions = useMemo(() => {
        const options: { key: string; label: string }[] = [];
        const date = new Date();
        for (let i = 0; i < 12; i++) {
            const y = date.getFullYear();
            const m = String(date.getMonth() + 1).padStart(2, '0');
            const key = `${y}-${m}`;
            const label = date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
            options.push({ key, label });
            date.setMonth(date.getMonth() - 1);
        }
        return options;
    }, []);

    // ── Pre-generate Quick Days (Today, Yesterday, 2 days ago, etc.) ──
    const quickDays = useMemo(() => {
        const days: { key: string; label: string }[] = [];
        for (let i = 0; i < 5; i++) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const key = d.toISOString().split('T')[0];
            let label = i === 0 ? 'Today' : i === 1 ? 'Yesterday' : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
            days.push({ key, label });
        }
        return days;
    }, []);

    // ── Client-side Fallback & Data Normalization ──
    const billingSummary = useMemo(() => {
        if (backendBillingData?.data) {
            return backendBillingData.data;
        }

        // Aggregate locally from tripsResponse
        const trips: any[] = tripsResponse?.data?.data || [];
        let totalCharges = 0;
        let totalPaid = 0;
        let totalPending = 0;
        let totalFailed = 0;
        let totalRefunded = 0;

        const dailyMap: Record<string, any> = {};
        const transactions: any[] = [];

        trips.forEach((t: any) => {
            const fare = Number(t.total_fare) || 0;
            const status = (t.payment_status || 'PENDING').toUpperCase();
            const dObj = new Date(t.created_at || t.scheduled_start_time || Date.now());
            const dStr = dObj.toISOString().split('T')[0];
            const timeStr = dObj.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

            totalCharges += fare;
            if (status === 'PAID') totalPaid += fare;
            else if (status === 'PENDING') totalPending += fare;
            else if (status === 'FAILED') totalFailed += fare;
            else if (status === 'REFUNDED') totalRefunded += fare;

            if (!dailyMap[dStr]) {
                dailyMap[dStr] = {
                    date: dStr,
                    formatted_date: dObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
                    total_trips: 0,
                    total_amount: 0,
                    paid_amount: 0,
                    pending_amount: 0,
                    failed_amount: 0,
                    refunded_amount: 0,
                    trips: [],
                };
            }

            dailyMap[dStr].total_trips += 1;
            dailyMap[dStr].total_amount += fare;
            if (status === 'PAID') dailyMap[dStr].paid_amount += fare;
            else if (status === 'PENDING') dailyMap[dStr].pending_amount += fare;
            else if (status === 'FAILED') dailyMap[dStr].failed_amount += fare;
            else if (status === 'REFUNDED') dailyMap[dStr].refunded_amount += fare;

            const item = {
                trip_id: t.trip_id,
                trip_code: t.trip_code || `TRP-${(t.trip_id || '').slice(0, 6).toUpperCase()}`,
                ride_type: t.ride_type || 'ONE_WAY',
                pickup_address: t.pickup_address,
                drop_address: t.drop_address,
                base_fare: Number(t.base_fare) || 0,
                platform_fee: Number(t.platform_fee) || 0,
                waiting_charges: Number(t.waiting_charges) || 0,
                driver_allowance: Number(t.driver_allowance) || 0,
                discount: Number(t.discount) || 0,
                total_fare: fare,
                paid_amount: status === 'PAID' ? fare : 0,
                payment_status: status,
                payment_method: t.payment_method || (t.booking_type === 'SCHEDULED' ? 'ONLINE' : 'WALLET'),
                transaction_id: t.payment_order_id || `TXN_${(t.trip_id || '').slice(0, 8).toUpperCase()}`,
                date: dStr,
                time: timeStr,
                created_at: t.created_at,
            };

            dailyMap[dStr].trips.push(item);

            transactions.push({
                transaction_id: item.transaction_id,
                booking_id: t.trip_id,
                trip_code: item.trip_code,
                date: dStr,
                time: timeStr,
                created_at: t.created_at,
                payment_method: item.payment_method,
                amount: fare,
                payment_status: status,
                ride_type: t.ride_type,
                pickup_address: t.pickup_address,
                drop_address: t.drop_address,
            });
        });

        const dailySummaries = Object.values(dailyMap).sort((a: any, b: any) => b.date.localeCompare(a.date));
        transactions.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

        return {
            month: selectedMonth,
            total_bookings: trips.length,
            total_charges: totalCharges,
            total_paid: totalPaid,
            total_pending: totalPending,
            total_failed: totalFailed,
            total_refunded: totalRefunded,
            daily_summaries: dailySummaries,
            transactions,
        };
    }, [backendBillingData, tripsResponse, selectedMonth]);

    // Current daily summary matching selectedDailyDate
    const currentDailySummary = useMemo(() => {
        const summaries: any[] = billingSummary?.daily_summaries || [];
        return summaries.find((s: any) => s.date === selectedDailyDate) || {
            date: selectedDailyDate,
            formatted_date: new Date(selectedDailyDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
            total_trips: 0,
            total_amount: 0,
            paid_amount: 0,
            pending_amount: 0,
            failed_amount: 0,
            refunded_amount: 0,
            trips: [],
        };
    }, [billingSummary, selectedDailyDate]);

    // Monthly summary filtered for selectedMonth
    const currentMonthDays = useMemo(() => {
        const summaries: any[] = billingSummary?.daily_summaries || [];
        return summaries.filter((s: any) => s.date.startsWith(selectedMonth));
    }, [billingSummary, selectedMonth]);

    const monthlyTotals = useMemo(() => {
        let totalTrips = 0;
        let totalCharges = 0;
        let totalPaid = 0;
        let totalPending = 0;

        currentMonthDays.forEach((day: any) => {
            totalTrips += day.total_trips;
            totalCharges += day.total_amount;
            totalPaid += day.paid_amount;
            totalPending += day.pending_amount;
        });

        return {
            totalTrips,
            totalCharges,
            totalPaid,
            totalPending,
        };
    }, [currentMonthDays]);

    // Filtered Transactions for Tab 3
    const filteredTransactions = useMemo(() => {
        const list: any[] = billingSummary?.transactions || [];

        return list.filter((txn: any) => {
            // Status filter
            if (statusFilter !== 'ALL' && txn.payment_status?.toUpperCase() !== statusFilter) {
                return false;
            }

            // Method filter
            if (methodFilter !== 'ALL') {
                const method = (txn.payment_method || '').toUpperCase();
                if (methodFilter === 'ONLINE' && !['ONLINE', 'CARD', 'NET_BANKING', 'UPI'].includes(method)) {
                    return false;
                }
                if (methodFilter !== 'ONLINE' && !method.includes(methodFilter)) {
                    return false;
                }
            }

            // Search query filter (matches Txn ID, Booking ID, or Location)
            if (txnSearchQuery.trim()) {
                const q = txnSearchQuery.toLowerCase().trim();
                const txnId = (txn.transaction_id || '').toLowerCase();
                const bookingId = (txn.booking_id || '').toLowerCase();
                const tripCode = (txn.trip_code || '').toLowerCase();
                const pickup = (txn.pickup_address || '').toLowerCase();
                const drop = (txn.drop_address || '').toLowerCase();

                if (!txnId.includes(q) && !bookingId.includes(q) && !tripCode.includes(q) && !pickup.includes(q) && !drop.includes(q)) {
                    return false;
                }
            }

            return true;
        });
    }, [billingSummary, statusFilter, methodFilter, txnSearchQuery]);

    // ── Export / Share PDF Handler ──
    const handleDownloadOrShare = async (isShare: boolean = false) => {
        if (isExporting) return;
        setIsExporting(true);

        try {
            let pdfData: BillingReportPDFData;

            if (activeTab === 'daily') {
                pdfData = {
                    reportType: 'DAILY',
                    periodLabel: currentDailySummary.formatted_date,
                    totalTrips: currentDailySummary.total_trips,
                    totalCharges: currentDailySummary.total_amount,
                    totalPaid: currentDailySummary.paid_amount,
                    totalPending: currentDailySummary.pending_amount,
                    items: currentDailySummary.trips.map((t: any) => ({
                        id: t.trip_id,
                        code: t.trip_code,
                        date: t.date,
                        time: t.time,
                        title: `${t.ride_type.replace('_', ' ')} • ${t.pickup_address?.slice(0, 25)}...`,
                        method: t.payment_method,
                        status: t.payment_status,
                        amount: t.total_fare,
                    })),
                };
            } else if (activeTab === 'monthly') {
                const monthName = monthOptions.find(m => m.key === selectedMonth)?.label || selectedMonth;
                pdfData = {
                    reportType: 'MONTHLY',
                    periodLabel: monthName,
                    totalTrips: monthlyTotals.totalTrips,
                    totalCharges: monthlyTotals.totalCharges,
                    totalPaid: monthlyTotals.totalPaid,
                    totalPending: monthlyTotals.totalPending,
                    items: currentMonthDays.flatMap((day: any) =>
                        day.trips.map((t: any) => ({
                            id: t.trip_id,
                            code: t.trip_code,
                            date: t.date,
                            time: t.time,
                            title: `${t.ride_type.replace('_', ' ')}: ${t.pickup_address?.slice(0, 20)}...`,
                            method: t.payment_method,
                            status: t.payment_status,
                            amount: t.total_fare,
                        }))
                    ),
                };
            } else {
                pdfData = {
                    reportType: 'TRANSACTIONS',
                    periodLabel: 'Complete Transaction History',
                    totalTrips: filteredTransactions.length,
                    totalCharges: filteredTransactions.reduce((acc: number, t: any) => acc + Number(t.amount || 0), 0),
                    totalPaid: filteredTransactions.filter((t: any) => t.payment_status === 'PAID').reduce((acc: number, t: any) => acc + Number(t.amount || 0), 0),
                    totalPending: filteredTransactions.filter((t: any) => t.payment_status === 'PENDING').reduce((acc: number, t: any) => acc + Number(t.amount || 0), 0),
                    items: filteredTransactions.map((t: any) => ({
                        id: t.transaction_id,
                        code: t.trip_code || t.booking_id,
                        date: t.date,
                        time: t.time,
                        title: `${t.ride_type || 'Trip'}: ${t.pickup_address?.slice(0, 20) || 'Ride Booking'}`,
                        method: t.payment_method,
                        status: t.payment_status,
                        amount: Number(t.amount || 0),
                    })),
                };
            }

            if (isShare) {
                await shareBillingReportPDF(user, pdfData);
            } else {
                const path = await downloadBillingReportPDF(user, pdfData);
                Alert.alert('Report Downloaded', `Saved to ${path}`);
            }
        } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to export billing report');
        } finally {
            setIsExporting(false);
        }
    };

    // ── Helper Badge Styling ──
    const getStatusStyle = (status: string) => {
        const s = (status || '').toUpperCase();
        if (s === 'PAID' || s === 'SUCCESS' || s === 'COMPLETED') {
            return { color: '#10B981', bg: isDark ? 'rgba(16,185,129,0.2)' : '#ECFDF5', label: 'PAID' };
        }
        if (s === 'PENDING') {
            return { color: '#F59E0B', bg: isDark ? 'rgba(245,158,11,0.2)' : '#FFFBEB', label: 'PENDING' };
        }
        if (s === 'REFUNDED') {
            return { color: '#8B5CF6', bg: isDark ? 'rgba(139,92,246,0.2)' : '#EDE9FE', label: 'REFUNDED' };
        }
        return { color: '#EF4444', bg: isDark ? 'rgba(239,68,68,0.2)' : '#FEF2F2', label: 'FAILED' };
    };

    const getPaymentIcon = (method: string) => {
        const m = (method || '').toUpperCase();
        if (m.includes('WALLET')) return 'wallet-outline';
        if (m.includes('UPI')) return 'qrcode-scan';
        if (m.includes('CARD')) return 'credit-card-outline';
        if (m.includes('CASH')) return 'cash-multiple';
        return 'bank-outline';
    };

    return (
        <View style={[styles.container, { backgroundColor: appColors.background, paddingTop: insets.top }]}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={appColors.background} />

            {/* ── HEADER ── */}
            <View style={[styles.header, { backgroundColor: appColors.card, borderBottomColor: appColors.border }]}>
                <TouchableOpacity
                    style={[styles.backButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9' }]}
                    onPress={() => navigation.goBack()}
                >
                    <MaterialCommunityIcons name="arrow-left" size={mS(22)} color={appColors.text} />
                </TouchableOpacity>

                <View style={{ flex: 1, marginLeft: hS(12) }}>
                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.headerTitle, { color: appColors.text }]}>
                        Bills & Reports
                    </Text>
                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.headerSubtitle, { color: appColors.secondaryText }]}>
                        Daily, Monthly & Transactions
                    </Text>
                </View>

                {/* PDF Export Actions */}
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <TouchableOpacity
                        onPress={() => handleDownloadOrShare(false)}
                        disabled={isExporting}
                        style={[styles.actionIconBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9', marginRight: hS(8) }]}
                    >
                        {isExporting ? (
                            <ActivityIndicator size="small" color={appColors.primary} />
                        ) : (
                            <MaterialCommunityIcons name="download-outline" size={mS(20)} color={appColors.primary} />
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => handleDownloadOrShare(true)}
                        disabled={isExporting}
                        style={[styles.actionIconBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9' }]}
                    >
                        <MaterialCommunityIcons name="share-variant-outline" size={mS(18)} color={appColors.primary} />
                    </TouchableOpacity>
                </View>
            </View>

            {/* ── SEGMENTED TAB SELECTOR ── */}
            <View style={[styles.tabSelectorContainer, { backgroundColor: isDark ? '#0A1931' : '#F1F5F9' }]}>
                <TouchableOpacity
                    style={[styles.tabButton, activeTab === 'daily' && { backgroundColor: appColors.primary }]}
                    onPress={() => setActiveTab('daily')}
                >
                    <MaterialCommunityIcons
                        name="calendar-today"
                        size={mS(16)}
                        color={activeTab === 'daily' ? '#FFFFFF' : appColors.secondaryText}
                        style={{ marginRight: hS(6) }}
                    />
                    <Text
                        allowFontScaling={true}
                        maxFontSizeMultiplier={1.2}
                        style={[styles.tabButtonText, { color: activeTab === 'daily' ? '#FFFFFF' : appColors.text }]}
                    >
                        Daily Bills
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.tabButton, activeTab === 'monthly' && { backgroundColor: appColors.primary }]}
                    onPress={() => setActiveTab('monthly')}
                >
                    <MaterialCommunityIcons
                        name="calendar-month"
                        size={mS(16)}
                        color={activeTab === 'monthly' ? '#FFFFFF' : appColors.secondaryText}
                        style={{ marginRight: hS(6) }}
                    />
                    <Text
                        allowFontScaling={true}
                        maxFontSizeMultiplier={1.2}
                        style={[styles.tabButtonText, { color: activeTab === 'monthly' ? '#FFFFFF' : appColors.text }]}
                    >
                        Monthly
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.tabButton, activeTab === 'transactions' && { backgroundColor: appColors.primary }]}
                    onPress={() => setActiveTab('transactions')}
                >
                    <MaterialCommunityIcons
                        name="receipt-text-outline"
                        size={mS(16)}
                        color={activeTab === 'transactions' ? '#FFFFFF' : appColors.secondaryText}
                        style={{ marginRight: hS(6) }}
                    />
                    <Text
                        allowFontScaling={true}
                        maxFontSizeMultiplier={1.2}
                        style={[styles.tabButtonText, { color: activeTab === 'transactions' ? '#FFFFFF' : appColors.text }]}
                    >
                        Transactions
                    </Text>
                </TouchableOpacity>
            </View>

            {/* ── MAIN SCROLLABLE CONTENT ── */}
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + vS(30) }]}
                refreshControl={<RefreshControl refreshing={isBillingFetching} onRefresh={handleRefresh} colors={[appColors.primary]} />}
            >
                {/* ══════════════════════════════════════════════════════ */}
                {/* TAB 1: DAILY BILLING DETAILS                           */}
                {/* ══════════════════════════════════════════════════════ */}
                {activeTab === 'daily' && (
                    <View>
                        {/* Quick Day Chips */}
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickChipsRow}>
                            {quickDays.map(day => {
                                const isSelected = selectedDailyDate === day.key;
                                return (
                                    <TouchableOpacity
                                        key={day.key}
                                        onPress={() => setSelectedDailyDate(day.key)}
                                        style={[
                                            styles.quickChip,
                                            {
                                                backgroundColor: isSelected ? appColors.primary : isDark ? '#0A1931' : '#FFFFFF',
                                                borderColor: isSelected ? appColors.primary : appColors.border,
                                            },
                                        ]}
                                    >
                                        <Text
                                            allowFontScaling={true}
                                            maxFontSizeMultiplier={1.2}
                                            style={[
                                                styles.quickChipText,
                                                { color: isSelected ? '#FFFFFF' : appColors.text, fontWeight: isSelected ? '700' : '500' },
                                            ]}
                                        >
                                            {day.label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                            <TouchableOpacity
                                onPress={() => setIsDatePickerVisible(true)}
                                style={[styles.quickChip, { backgroundColor: isDark ? '#0A1931' : '#FFFFFF', borderColor: appColors.border }]}
                            >
                                <MaterialCommunityIcons name="calendar-search" size={mS(15)} color={appColors.primary} />
                                <Text
                                    allowFontScaling={true}
                                    maxFontSizeMultiplier={1.2}
                                    style={[styles.quickChipText, { color: appColors.primary, marginLeft: hS(4), fontWeight: '600' }]}
                                >
                                    Pick Date
                                </Text>
                            </TouchableOpacity>
                        </ScrollView>

                        {/* Selected Date Header Banner */}
                        <View style={[styles.dateBanner, { backgroundColor: isDark ? '#0A1931' : '#EFF6FF', borderColor: isDark ? '#1E3A8A' : '#BFDBFE' }]}>
                            <MaterialCommunityIcons name="calendar-clock" size={mS(20)} color={appColors.primary} />
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.dateBannerText, { color: appColors.primary }]}>
                                {currentDailySummary.formatted_date}
                            </Text>
                        </View>

                        {/* Daily Spend KPI Cards */}
                        <View style={styles.kpiContainer}>
                            <View style={[styles.kpiCard, { backgroundColor: isDark ? '#0A1931' : '#FFFFFF', borderColor: appColors.border }]}>
                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.kpiLabel, { color: appColors.secondaryText }]}>
                                    Daily Spend
                                </Text>
                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.kpiValue, { color: appColors.primary }]}>
                                    ₹{currentDailySummary.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                </Text>
                            </View>

                            <View style={[styles.kpiCard, { backgroundColor: isDark ? '#0A1931' : '#FFFFFF', borderColor: appColors.border }]}>
                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.kpiLabel, { color: appColors.secondaryText }]}>
                                    Trips Completed
                                </Text>
                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.kpiValue, { color: appColors.text }]}>
                                    {currentDailySummary.total_trips}
                                </Text>
                            </View>

                            <View style={[styles.kpiCard, { backgroundColor: isDark ? '#0A1931' : '#FFFFFF', borderColor: appColors.border }]}>
                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.kpiLabel, { color: appColors.secondaryText }]}>
                                    Paid Status
                                </Text>
                                <Text
                                    allowFontScaling={true}
                                    maxFontSizeMultiplier={1.2}
                                    style={[
                                        styles.kpiValue,
                                        { color: currentDailySummary.pending_amount > 0 ? '#F59E0B' : '#10B981', fontSize: mS(16) },
                                    ]}
                                >
                                    ₹{currentDailySummary.paid_amount.toFixed(0)}
                                    {currentDailySummary.pending_amount > 0 && ` (${currentDailySummary.pending_amount.toFixed(0)} pend)`}
                                </Text>
                            </View>
                        </View>

                        {/* Daily Itemized Bookings List */}
                        <View style={styles.sectionHeaderRow}>
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.sectionTitle, { color: appColors.text }]}>
                                Daily Trip Charges ({currentDailySummary.trips.length})
                            </Text>
                        </View>

                        {currentDailySummary.trips.length === 0 ? (
                            <View style={[styles.emptyContainer, { backgroundColor: isDark ? '#0A1931' : '#F8FAFC', borderColor: appColors.border }]}>
                                <MaterialCommunityIcons name="car-off" size={mS(48)} color={appColors.secondaryText} />
                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.emptyTitle, { color: appColors.text }]}>
                                    No Bookings on this Day
                                </Text>
                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.emptySubtitle, { color: appColors.secondaryText }]}>
                                    No completed trips or charges recorded for {currentDailySummary.formatted_date}.
                                </Text>
                                <TouchableOpacity
                                    style={[styles.bookRideBtn, { backgroundColor: appColors.primary }]}
                                    onPress={() => navigation.navigate(LocationSearch_Nav)}
                                >
                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={styles.bookRideBtnText}>
                                        Book a Ride Now
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        ) : (
                            currentDailySummary.trips.map((item: any, idx: number) => {
                                const statusInfo = getStatusStyle(item.payment_status);
                                return (
                                    <View
                                        key={item.trip_id || idx}
                                        style={[
                                            styles.billCard,
                                            { backgroundColor: isDark ? '#0A1931' : '#FFFFFF', borderColor: appColors.border },
                                        ]}
                                    >
                                        {/* Card Top: Code, Time, Status */}
                                        <View style={styles.billCardTop}>
                                            <View>
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.billTripCode, { color: appColors.text }]}>
                                                    {item.trip_code}
                                                </Text>
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.billTimeText, { color: appColors.secondaryText }]}>
                                                    {item.time} • {item.ride_type?.replace(/_/g, ' ')}
                                                </Text>
                                            </View>
                                            <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
                                                <Text
                                                    allowFontScaling={true}
                                                    maxFontSizeMultiplier={1.2}
                                                    style={[styles.statusBadgeText, { color: statusInfo.color }]}
                                                >
                                                    {statusInfo.label}
                                                </Text>
                                            </View>
                                        </View>

                                        {/* Pickup to Drop preview */}
                                        <View style={styles.locationSnippet}>
                                            <View style={styles.snippetDotGreen} />
                                            <Text numberOfLines={1} allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.snippetText, { color: appColors.text }]}>
                                                {item.pickup_address || 'Pickup location'}
                                            </Text>
                                        </View>
                                        <View style={[styles.locationSnippet, { marginTop: vS(4) }]}>
                                            <View style={styles.snippetDotRed} />
                                            <Text numberOfLines={1} allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.snippetText, { color: appColors.text }]}>
                                                {item.drop_address || 'Drop location'}
                                            </Text>
                                        </View>

                                        {/* Fare Breakdown Chips */}
                                        <View style={[styles.fareBreakdownRow, { borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9' }]}>
                                            <View style={styles.fareBreakdownItem}>
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.breakdownLabel, { color: appColors.secondaryText }]}>Base Fare</Text>
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.breakdownValue, { color: appColors.text }]}>₹{item.base_fare}</Text>
                                            </View>
                                            <View style={styles.fareBreakdownItem}>
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.breakdownLabel, { color: appColors.secondaryText }]}>Platform Fee</Text>
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.breakdownValue, { color: appColors.text }]}>₹{item.platform_fee}</Text>
                                            </View>
                                            {item.discount > 0 && (
                                                <View style={styles.fareBreakdownItem}>
                                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.breakdownLabel, { color: '#10B981' }]}>Discount</Text>
                                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.breakdownValue, { color: '#10B981' }]}>-₹{item.discount}</Text>
                                                </View>
                                            )}
                                            <View style={[styles.fareBreakdownItem, { alignItems: 'flex-end' }]}>
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.breakdownLabel, { color: appColors.primary, fontWeight: '700' }]}>Total Charge</Text>
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.breakdownTotalValue, { color: appColors.primary }]}>₹{item.total_fare}</Text>
                                            </View>
                                        </View>

                                        {/* Footer info: Payment Method & Txn ID */}
                                        <View style={[styles.cardFooter, { borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : '#F8FAFC' }]}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <MaterialCommunityIcons name={getPaymentIcon(item.payment_method)} size={mS(15)} color={appColors.secondaryText} />
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.footerMethodText, { color: appColors.secondaryText }]}>
                                                    {item.payment_method} • {item.transaction_id}
                                                </Text>
                                            </View>
                                        </View>
                                    </View>
                                );
                            })
                        )}
                    </View>
                )}

                {/* ══════════════════════════════════════════════════════ */}
                {/* TAB 2: MONTHLY BILLING SUMMARIES                       */}
                {/* ══════════════════════════════════════════════════════ */}
                {activeTab === 'monthly' && (
                    <View>
                        {/* Month Selector Carousel */}
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickChipsRow}>
                            {monthOptions.map(m => {
                                const isSelected = selectedMonth === m.key;
                                return (
                                    <TouchableOpacity
                                        key={m.key}
                                        onPress={() => setSelectedMonth(m.key)}
                                        style={[
                                            styles.quickChip,
                                            {
                                                backgroundColor: isSelected ? appColors.primary : isDark ? '#0A1931' : '#FFFFFF',
                                                borderColor: isSelected ? appColors.primary : appColors.border,
                                            },
                                        ]}
                                    >
                                        <Text
                                            allowFontScaling={true}
                                            maxFontSizeMultiplier={1.2}
                                            style={[
                                                styles.quickChipText,
                                                { color: isSelected ? '#FFFFFF' : appColors.text, fontWeight: isSelected ? '700' : '500' },
                                            ]}
                                        >
                                            {m.label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>

                        {/* Monthly Overview Card */}
                        <View style={[styles.monthlySummaryHero, { backgroundColor: isDark ? '#0A1931' : '#FFFFFF', borderColor: appColors.border }]}>
                            <View style={styles.monthlyHeroTop}>
                                <View>
                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.monthlyHeroLabel, { color: appColors.secondaryText }]}>
                                        Total Monthly Spend
                                    </Text>
                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.monthlyHeroAmount, { color: appColors.primary }]}>
                                        ₹{monthlyTotals.totalCharges.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                    </Text>
                                </View>
                                <View style={[styles.bookingsCountBadge, { backgroundColor: isDark ? 'rgba(59,130,246,0.15)' : '#EFF6FF' }]}>
                                    <MaterialCommunityIcons name="car-multiple" size={mS(18)} color={appColors.primary} />
                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.bookingsCountText, { color: appColors.primary }]}>
                                        {monthlyTotals.totalTrips} Rides
                                    </Text>
                                </View>
                            </View>

                            <View style={[styles.monthlyHeroDivider, { backgroundColor: appColors.border }]} />

                            <View style={styles.monthlyHeroBreakdown}>
                                <View style={styles.monthlyHeroBreakdownItem}>
                                    <View style={styles.colorDotPaid} />
                                    <View>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.heroSubLabel, { color: appColors.secondaryText }]}>Total Paid</Text>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.heroSubValue, { color: '#10B981' }]}>
                                            ₹{monthlyTotals.totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                        </Text>
                                    </View>
                                </View>

                                <View style={styles.monthlyHeroBreakdownItem}>
                                    <View style={styles.colorDotPending} />
                                    <View>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.heroSubLabel, { color: appColors.secondaryText }]}>Pending Amount</Text>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.heroSubValue, { color: '#F59E0B' }]}>
                                            ₹{monthlyTotals.totalPending.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        </View>

                        {/* Day by Day Log */}
                        <View style={styles.sectionHeaderRow}>
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.sectionTitle, { color: appColors.text }]}>
                                Daily Breakdown
                            </Text>
                        </View>

                        {currentMonthDays.length === 0 ? (
                            <View style={[styles.emptyContainer, { backgroundColor: isDark ? '#0A1931' : '#F8FAFC', borderColor: appColors.border }]}>
                                <MaterialCommunityIcons name="calendar-blank" size={mS(44)} color={appColors.secondaryText} />
                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.emptyTitle, { color: appColors.text }]}>
                                    No Billing Data for this Month
                                </Text>
                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.emptySubtitle, { color: appColors.secondaryText }]}>
                                    You have no completed rides or bills recorded in this billing cycle.
                                </Text>
                            </View>
                        ) : (
                            currentMonthDays.map((day: any) => (
                                <TouchableOpacity
                                    key={day.date}
                                    activeOpacity={0.7}
                                    onPress={() => {
                                        setSelectedDailyDate(day.date);
                                        setActiveTab('daily');
                                    }}
                                    style={[styles.monthlyDayRow, { backgroundColor: isDark ? '#0A1931' : '#FFFFFF', borderColor: appColors.border }]}
                                >
                                    <View style={{ flex: 1 }}>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.dayRowDate, { color: appColors.text }]}>
                                            {day.formatted_date}
                                        </Text>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.dayRowSub, { color: appColors.secondaryText }]}>
                                            {day.total_trips} {day.total_trips === 1 ? 'Trip' : 'Trips'} completed
                                        </Text>
                                    </View>

                                    <View style={{ alignItems: 'flex-end', marginRight: hS(8) }}>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.dayRowAmount, { color: appColors.text }]}>
                                            ₹{day.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                        </Text>
                                        <Text
                                            allowFontScaling={true}
                                            maxFontSizeMultiplier={1.2}
                                            style={[styles.dayRowStatus, { color: day.pending_amount > 0 ? '#F59E0B' : '#10B981' }]}
                                        >
                                            {day.pending_amount > 0 ? 'Pending Payment' : 'Paid in Full'}
                                        </Text>
                                    </View>

                                    <MaterialCommunityIcons name="chevron-right" size={mS(20)} color={appColors.border} />
                                </TouchableOpacity>
                            ))
                        )}
                    </View>
                )}

                {/* ══════════════════════════════════════════════════════ */}
                {/* TAB 3: COMPLETE TRANSACTION REPORTS                    */}
                {/* ══════════════════════════════════════════════════════ */}
                {activeTab === 'transactions' && (
                    <View>
                        {/* Search Bar */}
                        <View style={[styles.searchBox, { backgroundColor: isDark ? '#0A1931' : '#FFFFFF', borderColor: appColors.border }]}>
                            <MaterialCommunityIcons name="magnify" size={mS(20)} color={appColors.secondaryText} style={{ marginRight: hS(8) }} />
                            <TextInput
                                value={txnSearchQuery}
                                onChangeText={setTxnSearchQuery}
                                placeholder="Search by Txn ID, Booking ID, or place..."
                                placeholderTextColor={appColors.secondaryText}
                                allowFontScaling={true}
                                maxFontSizeMultiplier={1.2}
                                style={[styles.searchInput, { color: appColors.text }]}
                            />
                            {txnSearchQuery.length > 0 && (
                                <TouchableOpacity onPress={() => setTxnSearchQuery('')}>
                                    <MaterialCommunityIcons name="close-circle" size={mS(18)} color={appColors.secondaryText} />
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Status Filter Chips */}
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
                            {(['ALL', 'PAID', 'PENDING', 'FAILED', 'REFUNDED'] as StatusFilterType[]).map(st => {
                                const isSelected = statusFilter === st;
                                return (
                                    <TouchableOpacity
                                        key={st}
                                        onPress={() => setStatusFilter(st)}
                                        style={[
                                            styles.filterChip,
                                            {
                                                backgroundColor: isSelected ? appColors.primary : isDark ? '#0A1931' : '#FFFFFF',
                                                borderColor: isSelected ? appColors.primary : appColors.border,
                                            },
                                        ]}
                                    >
                                        <Text
                                            allowFontScaling={true}
                                            maxFontSizeMultiplier={1.2}
                                            style={[styles.filterChipText, { color: isSelected ? '#FFFFFF' : appColors.text, fontWeight: isSelected ? '700' : '500' }]}
                                        >
                                            {st}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>

                        {/* Payment Method Filter Chips */}
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.filterRow, { marginTop: vS(6) }]}>
                            {(['ALL', 'WALLET', 'ONLINE', 'UPI', 'CARD', 'CASH'] as MethodFilterType[]).map(m => {
                                const isSelected = methodFilter === m;
                                return (
                                    <TouchableOpacity
                                        key={m}
                                        onPress={() => setMethodFilter(m)}
                                        style={[
                                            styles.filterChip,
                                            {
                                                backgroundColor: isSelected ? (isDark ? '#1E3A8A' : '#EFF6FF') : isDark ? '#0A1931' : '#FFFFFF',
                                                borderColor: isSelected ? appColors.primary : appColors.border,
                                            },
                                        ]}
                                    >
                                        <Text
                                            allowFontScaling={true}
                                            maxFontSizeMultiplier={1.2}
                                            style={[
                                                styles.filterChipText,
                                                { color: isSelected ? appColors.primary : appColors.secondaryText, fontWeight: isSelected ? '700' : '500' },
                                            ]}
                                        >
                                            {m}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>

                        {/* Transactions List */}
                        <View style={styles.sectionHeaderRow}>
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.sectionTitle, { color: appColors.text }]}>
                                Transaction History ({filteredTransactions.length})
                            </Text>
                        </View>

                        {filteredTransactions.length === 0 ? (
                            <View style={[styles.emptyContainer, { backgroundColor: isDark ? '#0A1931' : '#F8FAFC', borderColor: appColors.border }]}>
                                <MaterialCommunityIcons name="text-box-search-outline" size={mS(44)} color={appColors.secondaryText} />
                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.emptyTitle, { color: appColors.text }]}>
                                    No Transactions Found
                                </Text>
                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.emptySubtitle, { color: appColors.secondaryText }]}>
                                    No transactions match the selected filters or search keyword.
                                </Text>
                            </View>
                        ) : (
                            filteredTransactions.map((txn: any, index: number) => {
                                const statusInfo = getStatusStyle(txn.payment_status);
                                return (
                                    <TouchableOpacity
                                        key={txn.transaction_id || index}
                                        activeOpacity={0.8}
                                        onPress={() => {
                                            navigation.navigate(TransactionDetailsScreen_Nav, {
                                                transaction: {
                                                    id: txn.transaction_id,
                                                    title: `${txn.ride_type || 'Ride'} Payment`,
                                                    amount: txn.amount,
                                                    type: 'TRIP_PAYMENT',
                                                    status: txn.payment_status,
                                                    date: txn.date,
                                                    time: txn.time,
                                                    rideId: txn.booking_id,
                                                    description: `${txn.pickup_address} to ${txn.drop_address}`,
                                                },
                                            });
                                        }}
                                        style={[styles.txnCard, { backgroundColor: isDark ? '#0A1931' : '#FFFFFF', borderColor: appColors.border }]}
                                    >
                                        <View style={styles.txnCardHeader}>
                                            <View style={{ flex: 1 }}>
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.txnIdText, { color: appColors.text }]}>
                                                    {txn.transaction_id}
                                                </Text>
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.txnBookingText, { color: appColors.secondaryText }]}>
                                                    Booking ID: {txn.trip_code || txn.booking_id}
                                                </Text>
                                            </View>
                                            <View style={{ alignItems: 'flex-end' }}>
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.txnAmountText, { color: appColors.text }]}>
                                                    ₹{Number(txn.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                                </Text>
                                                <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg, marginTop: vS(3) }]}>
                                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.statusBadgeText, { color: statusInfo.color }]}>
                                                        {statusInfo.label}
                                                    </Text>
                                                </View>
                                            </View>
                                        </View>

                                        <View style={[styles.txnCardFooter, { borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9' }]}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <MaterialCommunityIcons name={getPaymentIcon(txn.payment_method)} size={mS(15)} color={appColors.secondaryText} />
                                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.txnMethodText, { color: appColors.secondaryText }]}>
                                                    {txn.payment_method}
                                                </Text>
                                            </View>
                                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.txnDateText, { color: appColors.secondaryText }]}>
                                                {txn.date} • {txn.time}
                                            </Text>
                                        </View>
                                    </TouchableOpacity>
                                );
                            })
                        )}
                    </View>
                )}
            </ScrollView>

            {/* ── CUSTOM DATE PICKER MODAL ── */}
            {isDatePickerVisible && (
                <DatePicker
                    mode="single"
                    visible={isDatePickerVisible}
                    onClose={() => setIsDatePickerVisible(false)}
                    maxDate={todayStr}
                    onSelect={(d: string) => {
                        setSelectedDailyDate(d);
                        setIsDatePickerVisible(false);
                    }}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: hS(16),
        paddingVertical: vS(12),
        borderBottomWidth: 1,
    },
    backButton: {
        width: mS(36),
        height: mS(36),
        borderRadius: mS(18),
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: mS(18),
        fontWeight: '800',
    },
    headerSubtitle: {
        fontSize: mS(12),
        marginTop: vS(1),
    },
    actionIconBtn: {
        width: mS(36),
        height: mS(36),
        borderRadius: mS(18),
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabSelectorContainer: {
        flexDirection: 'row',
        marginHorizontal: hS(16),
        marginTop: vS(12),
        marginBottom: vS(8),
        borderRadius: mS(12),
        padding: mS(4),
    },
    tabButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: vS(8),
        borderRadius: mS(10),
    },
    tabButtonText: {
        fontSize: mS(12),
        fontWeight: '700',
    },
    scrollContent: {
        paddingHorizontal: hS(16),
        paddingTop: vS(8),
    },
    quickChipsRow: {
        gap: hS(8),
        paddingVertical: vS(8),
    },
    quickChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: hS(12),
        paddingVertical: vS(7),
        borderRadius: mS(20),
        borderWidth: 1,
    },
    quickChipText: {
        fontSize: mS(12),
    },
    dateBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: hS(14),
        paddingVertical: vS(10),
        borderRadius: mS(12),
        borderWidth: 1,
        marginBottom: vS(12),
    },
    dateBannerText: {
        fontSize: mS(14),
        fontWeight: '700',
        marginLeft: hS(8),
    },
    kpiContainer: {
        flexDirection: 'row',
        gap: hS(8),
        marginBottom: vS(14),
    },
    kpiCard: {
        flex: 1,
        padding: mS(12),
        borderRadius: mS(12),
        borderWidth: 1,
    },
    kpiLabel: {
        fontSize: mS(11),
        fontWeight: '600',
    },
    kpiValue: {
        fontSize: mS(18),
        fontWeight: '800',
        marginTop: vS(4),
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: vS(8),
        marginBottom: vS(10),
    },
    sectionTitle: {
        fontSize: mS(14),
        fontWeight: '800',
        letterSpacing: 0.3,
    },
    billCard: {
        borderRadius: mS(14),
        borderWidth: 1,
        padding: mS(14),
        marginBottom: vS(12),
    },
    billCardTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: vS(10),
    },
    billTripCode: {
        fontSize: mS(15),
        fontWeight: '800',
    },
    billTimeText: {
        fontSize: mS(12),
        marginTop: vS(2),
    },
    statusBadge: {
        paddingHorizontal: hS(8),
        paddingVertical: vS(3),
        borderRadius: mS(8),
    },
    statusBadgeText: {
        fontSize: mS(10),
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    locationSnippet: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    snippetDotGreen: {
        width: mS(6),
        height: mS(6),
        borderRadius: mS(3),
        backgroundColor: '#10B981',
        marginRight: hS(8),
    },
    snippetDotRed: {
        width: mS(6),
        height: mS(6),
        borderRadius: mS(3),
        backgroundColor: '#EF4444',
        marginRight: hS(8),
    },
    snippetText: {
        fontSize: mS(12),
        flex: 1,
    },
    fareBreakdownRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderTopWidth: 1,
        marginTop: vS(10),
        paddingTop: vS(10),
    },
    fareBreakdownItem: {
        flex: 1,
    },
    breakdownLabel: {
        fontSize: mS(10),
        fontWeight: '500',
    },
    breakdownValue: {
        fontSize: mS(12),
        fontWeight: '700',
        marginTop: vS(2),
    },
    breakdownTotalValue: {
        fontSize: mS(14),
        fontWeight: '800',
        marginTop: vS(2),
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        marginTop: vS(8),
        paddingTop: vS(8),
    },
    footerMethodText: {
        fontSize: mS(11),
        marginLeft: hS(4),
        fontWeight: '500',
    },
    monthlySummaryHero: {
        borderRadius: mS(16),
        borderWidth: 1,
        padding: mS(16),
        marginBottom: vS(14),
    },
    monthlyHeroTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    monthlyHeroLabel: {
        fontSize: mS(12),
        fontWeight: '600',
    },
    monthlyHeroAmount: {
        fontSize: mS(24),
        fontWeight: '900',
        marginTop: vS(4),
    },
    bookingsCountBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: hS(12),
        paddingVertical: vS(6),
        borderRadius: mS(14),
    },
    bookingsCountText: {
        fontSize: mS(13),
        fontWeight: '700',
        marginLeft: hS(6),
    },
    monthlyHeroDivider: {
        height: 1,
        marginVertical: vS(12),
    },
    monthlyHeroBreakdown: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    monthlyHeroBreakdownItem: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    colorDotPaid: {
        width: mS(8),
        height: mS(8),
        borderRadius: mS(4),
        backgroundColor: '#10B981',
        marginRight: hS(8),
    },
    colorDotPending: {
        width: mS(8),
        height: mS(8),
        borderRadius: mS(4),
        backgroundColor: '#F59E0B',
        marginRight: hS(8),
    },
    heroSubLabel: {
        fontSize: mS(10),
        fontWeight: '600',
    },
    heroSubValue: {
        fontSize: mS(14),
        fontWeight: '800',
        marginTop: vS(1),
    },
    monthlyDayRow: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: mS(12),
        borderWidth: 1,
        padding: mS(14),
        marginBottom: vS(8),
    },
    dayRowDate: {
        fontSize: mS(14),
        fontWeight: '700',
    },
    dayRowSub: {
        fontSize: mS(11),
        marginTop: vS(2),
    },
    dayRowAmount: {
        fontSize: mS(14),
        fontWeight: '800',
    },
    dayRowStatus: {
        fontSize: mS(10),
        fontWeight: '600',
        marginTop: vS(1),
    },
    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: hS(12),
        height: vS(44),
        borderRadius: mS(12),
        borderWidth: 1,
        marginBottom: vS(8),
    },
    searchInput: {
        flex: 1,
        fontSize: mS(13),
        paddingVertical: 0,
    },
    filterRow: {
        gap: hS(6),
        paddingVertical: vS(2),
    },
    filterChip: {
        paddingHorizontal: hS(10),
        paddingVertical: vS(5),
        borderRadius: mS(16),
        borderWidth: 1,
    },
    filterChipText: {
        fontSize: mS(11),
    },
    txnCard: {
        borderRadius: mS(14),
        borderWidth: 1,
        padding: mS(14),
        marginBottom: vS(8),
    },
    txnCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    txnIdText: {
        fontSize: mS(13),
        fontWeight: '700',
    },
    txnBookingText: {
        fontSize: mS(11),
        marginTop: vS(2),
    },
    txnAmountText: {
        fontSize: mS(15),
        fontWeight: '800',
    },
    txnCardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        marginTop: vS(10),
        paddingTop: vS(8),
    },
    txnMethodText: {
        fontSize: mS(11),
        marginLeft: hS(4),
        fontWeight: '600',
    },
    txnDateText: {
        fontSize: mS(11),
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: mS(16),
        borderWidth: 1,
        padding: mS(30),
        marginTop: vS(10),
    },
    emptyTitle: {
        fontSize: mS(16),
        fontWeight: '800',
        marginTop: vS(12),
    },
    emptySubtitle: {
        fontSize: mS(12),
        textAlign: 'center',
        marginTop: vS(4),
        lineHeight: 18,
    },
    bookRideBtn: {
        marginTop: vS(16),
        paddingHorizontal: hS(20),
        paddingVertical: vS(10),
        borderRadius: mS(10),
    },
    bookRideBtnText: {
        color: '#FFFFFF',
        fontSize: mS(13),
        fontWeight: '700',
    },
});
