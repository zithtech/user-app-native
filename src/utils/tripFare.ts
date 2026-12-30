/**
 * Time-based ride pricing — display helpers only.
 * Every amount is calculated by the backend; the app never runs its own fare formula.
 */

export interface TripFareView {
    pricing_model: 'time_based' | 'legacy';
    trip_id: string;
    status: string;
    pricing_version?: number;
    is_final?: boolean;
    server_time?: string;
    rates?: {
        hourly_rate_paise: number;
        per_minute_rate_paise: number;
        pickup_rate_paise_per_min: number;
        day_halt_enabled: boolean;
        day_halt_amount_paise: number;
    };
    estimate?: {
        original_total_paise: number | null;
        current_total_paise: number | null;
        revision: number | null;
        estimated_ride_seconds: number | null;
        estimated_pickup_seconds: number | null;
        pickup_allowance_locked: boolean;
        note: string | null;
    };
    timers?: {
        pickup_started_at: string | null;
        arrived_at: string | null;
        ride_started_at: string | null;
        ride_ended_at: string | null;
        active_ride_seconds: number;
        waiting_seconds: number | null;
        actual_pickup_seconds: number | null;
        timer_running: boolean;
    };
    day_halts?: {
        active: { id: string; started_at: string; fixed_amount_paise: number } | null;
        count: number;
        list: { id: string; started_at: string; resumed_at: string | null; duration_seconds: number; fixed_amount_paise: number; charged: boolean }[];
    };
    fare?: {
        pickup_fare_paise: number;
        ride_fare_paise: number;
        day_halt_fare_paise: number;
        tax_paise: number;
        total_fare_paise: number;
        discount_paise: number;
        tip_paise: number;
        payable_paise: number;
    };
    total_fare?: number;
}

/** Socket events the backend sends to the trip room after saving a pricing change. */
export const FARE_EVENTS = ['RIDE_FARE_UPDATED', 'DAY_HALT_STARTED', 'DAY_HALT_RESUMED', 'RIDE_FARE_FINALIZED'] as const;

export const isTimeBasedTrip = (trip: any) => trip?.pricing_model === 'time_based';

export const paise = (p: number | null | undefined) =>
    `₹${((p ?? 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** 5025 → "1:23:45", 300 → "05:00" */
export const clock = (totalSeconds: number) => {
    const s = Math.max(0, Math.floor(totalSeconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    const mm = String(m).padStart(2, '0');
    const ss = String(sec).padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

/** 5400 → "1 h 30 min", 125 → "2 min 5 s" */
export const duration = (totalSeconds: number | null | undefined) => {
    const s = Math.max(0, Math.floor(totalSeconds ?? 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h > 0) return `${h} h ${m} min`;
    if (m > 0) return `${m} min${s % 60 ? ` ${s % 60} s` : ''}`;
    return `${s % 60} s`;
};

export const ESTIMATE_NOTE =
    'Estimated fare is calculated based on the expected journey duration and driver pickup time. The final amount will be calculated based on actual travel time and any applicable day-halt charges.';

export interface FareLine {
    label: string;
    paise: number;
}

/**
 * Fare lines for a time-based trip straight from the trip row (history, invoices, details).
 * Uses the locked final fare when the ride is finished, otherwise the latest estimate.
 * Returns null for legacy trips so callers keep their old breakdown.
 */
export const timeBasedFareLines = (trip: any): { lines: FareLine[]; totalPaise: number; isFinal: boolean } | null => {
    if (!isTimeBasedTrip(trip)) return null;
    const n = (v: any) => Number(v ?? 0) || 0;
    const isFinal = trip.final_total_fare_paise != null;
    const haltCount = n(trip.day_halt_count);
    const discount = Math.round(n(trip.discount) * 100);
    const tip = Math.round(n(trip.driver_allowance) * 100);
    const pickup = n(isFinal ? trip.final_pickup_fare_paise : trip.estimated_pickup_fare_paise);
    const ride = n(isFinal ? trip.final_ride_fare_paise : trip.estimated_ride_fare_paise);
    const halts = n(isFinal ? trip.final_day_halt_fare_paise : trip.total_day_halt_paise);
    const tax = n(isFinal ? trip.final_tax_paise : trip.estimated_tax_paise);
    const seconds = isFinal ? n(trip.actual_ride_seconds) : n(trip.estimated_ride_seconds);
    const lines: FareLine[] = [
        { label: 'Driver pickup allowance', paise: pickup },
        { label: `Ride time (${isFinal ? '' : '~'}${duration(seconds)})`, paise: ride },
    ];
    if (haltCount > 0 || halts > 0) lines.push({ label: `Day halt × ${haltCount}`, paise: halts });
    if (tax > 0) lines.push({ label: 'Taxes', paise: tax });
    if (discount > 0) lines.push({ label: 'Discount', paise: -discount });
    if (tip > 0) lines.push({ label: 'Tip', paise: tip });
    const totalPaise = Math.round(n(trip.total_fare) * 100) || pickup + ride + halts + tax - discount + tip;
    return { lines, totalPaise, isFinal };
};

/** "₹12.50" or "− ₹12.50" for negative lines (discounts). */
export const signedPaise = (p: number) => (p < 0 ? `− ${paise(-p)}` : paise(p));

const wholeRupees = (amount: number) => `₹${Math.round(amount).toLocaleString('en-IN')}`;

/** "₹113 – ₹820" when the fare depends on how long the driver stays, otherwise one amount. */
export const fareRange = (low: number, high?: number) =>
    high !== undefined && Math.round(high) > Math.round(low)
        ? `${wholeRupees(low)} – ${wholeRupees(high)}`
        : `₹${low.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/** The price can still change until the ride has ended. */
export const isFareEstimate = (trip: any) =>
    trip?.final_total_fare_paise == null && !['COMPLETED', 'CANCELLED', 'MID_CANCELLED'].includes(trip?.trip_status);
