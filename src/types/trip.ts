import {
    BookingType,
    CancelBy,
    CancelReason,
    ChangeBy,
    ChangeType,
    PaymentStatus,
    RideType,
    ServiceType,
    TripStatus,
    TransmissionType,
    VehicleType,
    FuelType,
} from '../enums/trip.enum';

export interface Trip {
    trip_id: string,
    user_id: string;
    driver_id?: string;
    vehicle_id?: string;
    ride_type: RideType;
    service_type: ServiceType;
    trip_status: TripStatus;
    /** The kind of driver booked. Missing on older trips, which are Basic. */
    driver_category?: 'basic' | 'elite' | 'premium' | null;
    booking_type: BookingType;
    is_for_self: boolean;
    passenger_details: {
        name: string;
        phone: string;
    } | null;
    original_scheduled_start_time: Date;
    scheduled_start_time?: Date;
    actual_pickup_time?: Date;
    actual_drop_time?: Date;
    pickup_lat: number;
    pickup_lng: number;
    pickup_address: string;
    drop_lat: number;
    drop_lng: number;
    drop_address: string;
    distance_km: number;
    // duration_km: number;
    trip_duration_minutes?: number;
    waiting_time_minutes?: number;
    base_fare: number;
    waiting_charges?: number;
    driver_allowance?: number;
    platform_fee: number;
    total_fare: number;
    paid_amount?: number;
    payment_status: PaymentStatus;
    cancel_reason?: CancelReason;
    cancel_by?: CancelBy;
    notes?: string;
    rating?: number;
    re_route_id?: string;
    feedback?: string;
    assigned_at?: Date;
    started_at?: Date;
    ended_at?: Date;
    created_at?: Date;
    updated_at?: Date;
    driver_details?: any;
    driver?: any;
    trip_code?: string;
    vehicle_model?: string;
    vehicle_brand?: string;
    vehicle_name?: string;
    vehicle_type?: VehicleType;
    transmission_type?: TransmissionType;
    fuel_type?: FuelType;
    vehicle_number?: string;
    vehicle_plate?: string;
    coupon_code?: string;
    applied_coupon_id?: string;
    discount?: number;
    otp?: string;
    package_hours?: number;
    outstation_trip_type?: string;
}

export interface TripChangesPayload {
    trip_id: string,
    change_type: ChangeType,
    old_value: Object,
    new_value: Object,
    changed_by: ChangeBy,
    notes: string
}
