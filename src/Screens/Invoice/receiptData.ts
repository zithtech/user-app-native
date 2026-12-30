import formatDate from '../../Components/FormatDate';
import { duration, paise, signedPaise, timeBasedFareLines } from '../../utils/tripFare';

/**
 * What goes on a receipt. Everything comes from the trip itself:
 * a detail the trip doesn't have is left off, never filled in with a sample value.
 */
export interface ReceiptData {
    receiptId: string;
    date?: string;
    pickup?: string;
    drop?: string;
    distance?: string;
    time?: string;
    driver?: string;
    carNumber?: string;
    customer?: string;
    status: 'Completed' | 'Cancelled' | 'Not completed yet';
    paid: boolean;
    lines: { label: string; amount: string }[];
    totalLabel: string;
    total: string;
}

const text = (value: unknown) => String(value ?? '').trim() || undefined;

const toPaise = (value: unknown) =>
    Math.round((Number(String(value ?? '').replace(/[₹,\s]/g, '')) || 0) * 100);

const fareLines = (trip: any, totalPaise: number) => {
    const timeBased = timeBasedFareLines(trip);
    if (timeBased) return timeBased.lines;

    const parts = [
        { label: 'Base fare', paise: toPaise(trip.base_fare) },
        { label: 'Waiting charges', paise: toPaise(trip.waiting_charges) },
        { label: 'Driver allowance', paise: toPaise(trip.driver_allowance) },
        { label: 'Platform fee', paise: toPaise(trip.platform_fee) },
        { label: 'Discount', paise: -toPaise(trip.discount) },
    ].filter((line) => line.paise !== 0);

    // Only list the parts when they really add up to what the customer was charged.
    const sum = parts.reduce((total, line) => total + line.paise, 0);
    return parts.length > 0 && sum === totalPaise ? parts : [{ label: 'Trip fare', paise: totalPaise }];
};

export const buildReceipt = (trip: any, user?: any): ReceiptData => {
    const completed = trip.trip_status === 'COMPLETED';
    const cancelled = trip.trip_status === 'CANCELLED' || trip.trip_status === 'MID_CANCELLED';
    const paid = trip.payment_status === 'PAID';
    const totalPaise = timeBasedFareLines(trip)?.totalPaise ?? toPaise(trip.total_fare);
    const start = trip.scheduled_start_time || trip.started_at || trip.created_at;
    const km = Number(trip.distance_km) || 0;
    const seconds = Number(trip.actual_ride_seconds) || (Number(trip.trip_duration_minutes) || 0) * 60;

    let totalLabel = 'Estimated total';
    if (paid) totalLabel = 'Total paid';
    else if (completed || cancelled) totalLabel = 'Total fare';

    let status: ReceiptData['status'] = 'Not completed yet';
    if (completed) status = 'Completed';
    else if (cancelled) status = 'Cancelled';

    return {
        receiptId: text(trip.trip_code) ?? `TRP-${String(trip.trip_id ?? '').slice(0, 6).toUpperCase()}`,
        date: start ? formatDate(start) : undefined,
        pickup: text(trip.pickup_address),
        drop: text(trip.drop_address),
        distance: km > 0 ? `${Number(km.toFixed(1))} km` : undefined,
        time: seconds > 0 ? duration(seconds) : undefined,
        driver: text(trip.driver_details?.full_name),
        carNumber: text(trip.vehicle_number) ?? text(trip.vehicle_plate),
        customer: trip.is_for_self === false
            ? text(trip.passenger_details?.name) ?? text(user?.full_name)
            : text(user?.full_name),
        status,
        paid,
        lines: fareLines(trip, totalPaise).map((line) => ({ label: line.label, amount: signedPaise(line.paise) })),
        totalLabel,
        total: paise(totalPaise),
    };
};
