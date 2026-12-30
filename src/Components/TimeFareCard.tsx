import React from 'react';
import { View, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Text from './Text';
import { useAppTheme } from '../hooks/useAppTheme';
import { useTripFare } from '../hooks/useTripFare';
import { hS, vS, mS } from '../lib/responsive';
import { clock, duration, paise, ESTIMATE_NOTE } from '../utils/tripFare';

interface Props {
    tripData: any;
    /** Show the full breakdown (closure/completed screens) instead of the compact live card. */
    detailed?: boolean;
}

/**
 * Live fare for time-based trips. Renders nothing for legacy trips.
 * All amounts come from the backend (GET /trips/:id/fare); the timer only ticks locally between syncs.
 */
const TimeFareCard: React.FC<Props> = ({ tripData, detailed = false }) => {
    const { colors, isDark } = useAppTheme();
    const tripId = tripData?.trip_id;
    // Skip the call only when the trip is known to be legacy; socket payloads may lack pricing_model.
    const { view, isTimeBased, activeSeconds, haltSeconds } = useTripFare(tripId, tripData?.pricing_model !== 'legacy');

    if (!view || !isTimeBased) return null;

    const fare = view.fare;
    const halt = view.day_halts?.active;
    const isFinal = !!view.is_final;
    const ratePerHour = view.rates ? view.rates.hourly_rate_paise : 0;
    const surface = isDark ? colors.iconBox : colors.card;
    const border = isDark ? 'rgba(255,255,255,0.06)' : '#E5E7EB';


    return (
        <View style={[styles.card, { backgroundColor: surface, borderColor: border }]}>
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <MaterialCommunityIcons name={halt ? 'pause-circle' : 'timer-outline'} size={mS(18)} color={halt ? '#F59E0B' : colors.primary} />
                    <Text style={[styles.title, { color: colors.text }]}>
                        {isFinal ? 'Final fare' : halt ? 'Day halt in progress' : 'Ride time'}
                    </Text>
                </View>
                {!isFinal && (
                    <Text style={[styles.timer, { color: halt ? '#F59E0B' : colors.text }]}>
                        {halt ? clock(haltSeconds) : clock(activeSeconds)}
                    </Text>
                )}
            </View>

            {halt && (
                <Text style={[styles.hint, { color: colors.secondaryText }]}>
                    Ride timer paused at {clock(activeSeconds)}. Day halt charge: {paise(halt.fixed_amount_paise)}.
                </Text>
            )}

            <View style={styles.totalRow}>
                <Text style={[styles.totalLabel, { color: colors.secondaryText }]}>
                    {isFinal ? 'Amount payable' : 'Current fare'}
                </Text>
                <Text style={[styles.total, { color: colors.text }]}>
                    {paise(isFinal ? fare?.payable_paise : fare?.total_fare_paise)}
                </Text>
            </View>

            {(detailed || isFinal) && fare && (
                <View style={[styles.breakdown, { borderTopColor: border }]}>
                    <Row text={colors.text} muted={colors.secondaryText} label="Driver pickup allowance" value={paise(fare.pickup_fare_paise)} />
                    <Row text={colors.text} muted={colors.secondaryText} label={`Ride time (${duration(isFinal ? view.timers?.active_ride_seconds : activeSeconds)})`} value={paise(fare.ride_fare_paise)} />
                    {(view.day_halts?.count ?? 0) > 0 && (
                        <Row text={colors.text} muted={colors.secondaryText} label={`Day halt × ${view.day_halts?.count}`} value={paise(fare.day_halt_fare_paise)} />
                    )}
                    {fare.tax_paise > 0 && <Row text={colors.text} muted={colors.secondaryText} label="Taxes" value={paise(fare.tax_paise)} />}
                    {fare.discount_paise > 0 && <Row text={colors.text} muted={colors.secondaryText} label="Discount" value={`− ${paise(fare.discount_paise)}`} />}
                    {fare.tip_paise > 0 && <Row text={colors.text} muted={colors.secondaryText} label="Tip" value={paise(fare.tip_paise)} />}
                    <Row text={colors.text} muted={colors.secondaryText} label="Total" value={paise(fare.payable_paise)} bold />
                </View>
            )}

            {!isFinal && view.estimate?.original_total_paise != null && (
                <Text style={[styles.hint, { color: colors.secondaryText }]}>
                    Estimated: {paise(view.estimate.original_total_paise)} · {paise(ratePerHour)}/hr, charged by the minute
                </Text>
            )}
            {!isFinal && detailed && <Text style={[styles.note, { color: colors.secondaryText }]}>{ESTIMATE_NOTE}</Text>}
        </View>
    );
};

const Row = ({ label, value, bold, text, muted }: { label: string; value: string; bold?: boolean; text: string; muted: string }) => (
    <View style={styles.row}>
        <Text style={[styles.rowLabel, bold ? styles.bold : styles.regular, { color: bold ? text : muted }]}>{label}</Text>
        <Text style={[styles.rowValue, bold ? styles.bolder : styles.medium, { color: text }]}>{value}</Text>
    </View>
);

const styles = StyleSheet.create({
    card: { borderRadius: mS(14), borderWidth: 1, padding: mS(14), marginVertical: vS(8) },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: hS(6) },
    title: { fontSize: mS(14), fontWeight: '700' },
    timer: { fontSize: mS(18), fontWeight: '800', fontVariant: ['tabular-nums'] },
    totalRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: vS(10) },
    totalLabel: { fontSize: mS(12), fontWeight: '600' },
    total: { fontSize: mS(20), fontWeight: '800' },
    breakdown: { borderTopWidth: 1, marginTop: vS(10), paddingTop: vS(8), gap: vS(6) },
    row: { flexDirection: 'row', justifyContent: 'space-between' },
    rowLabel: { fontSize: mS(12), flexShrink: 1 },
    rowValue: { fontSize: mS(12) },
    regular: { fontWeight: '500' },
    medium: { fontWeight: '600' },
    bold: { fontWeight: '700' },
    bolder: { fontWeight: '800' },
    hint: { fontSize: mS(11), marginTop: vS(6) },
    note: { fontSize: mS(10), marginTop: vS(6), lineHeight: mS(14) },
});

export default React.memo(TimeFareCard);
