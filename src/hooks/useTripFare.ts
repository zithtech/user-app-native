import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useGetTripFareQuery } from '../service/tripApi';
import { useSocket } from '../Socket/SocketContext';
import { FARE_EVENTS, type TripFareView } from '../utils/tripFare';

const RESYNC_MS = 60_000;

/**
 * Live fare for a time-based trip.
 * - Server is the source of truth: GET /trips/:id/fare, re-fetched on every pricing socket event,
 *   when the app returns to the foreground, and once a minute while the ride timer runs.
 * - Between syncs the ride timer ticks locally from the server's last value (display only).
 */
export function useTripFare(tripId: string | undefined, enabled = true) {
    const skip = !tripId || !enabled;
    const { data, refetch, isFetching, error } = useGetTripFareQuery(tripId ?? '', { skip, refetchOnMountOrArgChange: true });
    const view: TripFareView | undefined = data?.data;
    const { subscribe } = useSocket();

    // Refetch on pricing events for this trip
    useEffect(() => {
        if (skip || !subscribe) return;
        const onEvent = (payload: any) => {
            const id = payload?.tripId || payload?.trip?.trip_id;
            if (!id || String(id) === String(tripId)) refetch();
        };
        const offs = FARE_EVENTS.map((e) => subscribe(e, onEvent));
        return () => offs.forEach((off: any) => typeof off === 'function' && off());
    }, [skip, subscribe, tripId, refetch]);

    // Refetch when the app comes back (state may have changed while backgrounded)
    useEffect(() => {
        if (skip) return;
        const sub = AppState.addEventListener('change', (s) => s === 'active' && refetch());
        return () => sub.remove();
    }, [skip, refetch]);

    // Local tick between syncs
    const syncedAt = useRef(Date.now());
    const serverOffset = useRef(0); // device clock − server clock, measured when data arrives
    useEffect(() => {
        syncedAt.current = Date.now();
        if (view?.server_time) serverOffset.current = Date.now() - new Date(view.server_time).getTime();
    }, [view]);
    const [now, setNow] = useState(Date.now());
    const running = !!view?.timers?.timer_running;
    useEffect(() => {
        if (!running) return;
        const tick = setInterval(() => setNow(Date.now()), 1000);
        const resync = setInterval(() => refetch(), RESYNC_MS);
        return () => {
            clearInterval(tick);
            clearInterval(resync);
        };
    }, [running, refetch]);

    const activeSeconds = useMemo(() => {
        const base = view?.timers?.active_ride_seconds ?? 0;
        return running ? base + Math.max(0, Math.floor((now - syncedAt.current) / 1000)) : base;
    }, [view, running, now]);

    const haltSeconds = useMemo(() => {
        const started = view?.day_halts?.active?.started_at;
        if (!started) return 0;
        return Math.max(0, Math.floor((now - serverOffset.current - new Date(started).getTime()) / 1000));
    }, [view, now]);

    useEffect(() => {
        if (!view?.day_halts?.active) return;
        const tick = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(tick);
    }, [view?.day_halts?.active]);

    return {
        view,
        isTimeBased: view?.pricing_model === 'time_based',
        activeSeconds,
        haltSeconds,
        refetch,
        isFetching,
        error,
    };
}
