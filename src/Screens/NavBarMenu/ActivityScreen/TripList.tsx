import React, { useCallback, useMemo, useRef, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';
import { BookingType, TripStatus } from '../../../enums/trip.enum';
import { mS } from '../../../lib/responsive';
import { BookedTripScreen_Nav, LocationSearch_Nav, RideDetails_Nav, RideDetailsEdit_Nav } from '../../../Navigations/navigations';
import { RootState } from '../../../redux/store';
import { useGetTripQuery } from '../../../service/userApi';
import { Trip } from '../../../types/trip';
import { BRAND, FONT_CAP } from '../../Auth/AuthUI';
import { formatRupees, GUTTER, TripMode, useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';
import { EmptyTrips, TripsMessage, TripTab } from './EmptyTrips';
import { TripCard, TripCardSkeleton, timeUntil, tripMode, tripTime } from './TripCard';
import { Filters, FilterSheet, NO_FILTERS, sortLabel, typeLabel } from './TripFilters';

const PAGE = 20;

/** The first trips of a tab and how many there are in all. Shared by the tab's list and its count. */
export const useTripPage = (tab: TripTab) => {
  const userId = useSelector((state: RootState) => (state.userSlice.user as any)?.id);
  const page = useGetTripQuery({ id: userId, limit: PAGE, tab }, { skip: !userId });
  return { userId, page, trips: page.currentData?.data?.data, total: page.currentData?.data?.total ?? 0 };
};

const monthOf = (time: number | null) =>
  time === null ? 'Other trips' : new Date(time).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

const matchesType = (trip: Trip, type: TripMode) =>
  tripMode(trip) === type || (type === 'Schedule' && trip.booking_type === BookingType.SCHEDULED);

const summarise = (tab: TripTab, trips: Trip[]) => {
  const count = `${trips.length} ${trips.length === 1 ? 'trip' : 'trips'}`;
  if (tab !== 'completed') return count;
  return `${count} · ${formatRupees(trips.reduce((sum, trip) => sum + (Number(trip.total_fare) || 0), 0))}`;
};

interface TripSection {
  title: string;
  note?: string | null;
  data: Trip[];
}

interface TripListProps {
  tab: TripTab;
}

export const TripList: React.FC<TripListProps> = ({ tab }) => {
  const navigation = useNavigation<any>();
  const { palette } = useHomePalette();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [choosing, setChoosing] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const { type, period, sort } = filters;
  const query = search.trim().toLowerCase();
  const narrowed = !!query || !!type || !!period;
  const reordered = sort !== 'date';

  // The rest are only fetched when asked for, or when they could change what a search or sort shows.
  const { userId, page, trips: firstTrips, total } = useTripPage(tab);
  const hasMore = total > (firstTrips?.length ?? 0);
  const all = useGetTripQuery({ id: userId, tab }, { skip: !userId || !hasMore || !(showAll || narrowed || reordered) });
  const allTrips = all.currentData?.data?.data;
  const trips = allTrips ?? firstTrips;
  const complete = !hasMore || !!allTrips;

  const latest = useRef({ page, all });
  latest.current = { page, all };
  const reload = useCallback(
    () =>
      Promise.all(
        Object.values(latest.current)
          .filter(result => !result.isUninitialized)
          .map(result => result.refetch()),
      ),
    [],
  );

  // A driver can accept, finish or cancel a trip while this page is in the background.
  const seen = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (seen.current) reload();
      seen.current = true;
    }, [reload]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  const shown = useMemo(() => {
    const list = (trips ?? []).filter(trip => {
      const time = tripTime(trip);
      return (
        (!query || `${trip.pickup_address ?? ''} ${trip.drop_address ?? ''}`.toLowerCase().includes(query)) &&
        (!type || matchesType(trip, type)) &&
        (!period || (time !== null && time >= period.from && time <= period.to))
      );
    });
    if (sort === 'fare') return list.sort((a, b) => Number(b.total_fare) - Number(a.total_fare));
    const direction = (tab === 'upcoming') === (sort === 'date') ? 1 : -1;
    return list.sort((a, b) => direction * ((tripTime(a) ?? 0) - (tripTime(b) ?? 0)));
  }, [trips, query, type, period, sort, tab]);

  const plain = !narrowed && !reordered;
  const nextTrip = tab === 'upcoming' && plain ? shown.find(trip => timeUntil(tripTime(trip))) : undefined;

  const sections = useMemo(() => {
    if (sort === 'fare') return shown.length ? [{ title: 'Highest fare first', note: summarise(tab, shown), data: shown }] : [];
    const groups: TripSection[] = [];
    shown.forEach(trip => {
      if (trip === nextTrip) return;
      const title = monthOf(tripTime(trip));
      const month = groups.find(group => group.title === title);
      if (month) month.data.push(trip);
      else groups.push({ title, data: [trip] });
    });
    // The last month may still be missing trips that haven't been loaded.
    groups.forEach((group, index) => {
      if (complete || index < groups.length - 1) group.note = summarise(tab, group.data);
    });
    return nextTrip ? [{ title: 'Next trip', note: timeUntil(tripTime(nextTrip)), data: [nextTrip] }, ...groups] : groups;
  }, [shown, sort, tab, complete, nextTrip]);

  const clear = () => {
    setSearch('');
    setFilters(NO_FILTERS);
  };

  const book = (mode: TripMode) => navigation.navigate(LocationSearch_Nav, { screenName: mode });

  const bookAgain = (trip: Trip) =>
    navigation.navigate(LocationSearch_Nav, {
      screenName: tripMode(trip),
      rideType: trip.ride_type,
      selectedDropOff: trip.drop_address,
      dropoffLocation: { dropLat: Number(trip.drop_lat), dropLng: Number(trip.drop_lng) },
    });

  const open = (trip: Trip) => {
    switch (trip.trip_status) {
      case TripStatus.COMPLETED:
      case TripStatus.CANCELLED:
      case TripStatus.MID_CANCELLED:
        return navigation.navigate(RideDetails_Nav, { rideData: trip });
      case TripStatus.REQUESTED:
      case TripStatus.ACCEPTED:
        return navigation.navigate(RideDetailsEdit_Nav, { rideData: trip });
      default:
        return navigation.navigate(BookedTripScreen_Nav, trip);
    }
  };

  const actionFor = (trip: Trip) => {
    if (tab !== 'upcoming') return trip.drop_address ? { action: 'Book again', onAction: () => bookAgain(trip) } : {};
    const editable = trip.trip_status === TripStatus.REQUESTED || trip.trip_status === TripStatus.ACCEPTED;
    return { action: editable ? 'Manage' : 'Track', onAction: () => open(trip) };
  };

  const renderEmpty = () => {
    if (!trips && page.isError) {
      return (
        <TripsMessage
          icon="wifi-off"
          title="Your trips didn't load"
          detail="Check your internet connection, then try again."
          action="Try again"
          onAction={reload}
        />
      );
    }
    if (!trips || (!complete && all.isFetching)) return [1, 2, 3].map(key => <TripCardSkeleton key={key} />);
    if (narrowed) {
      return (
        <TripsMessage
          icon="magnify"
          title="No trips found"
          detail="Try another place, trip type or date."
          action="Clear filters"
          onAction={clear}
        />
      );
    }
    return <EmptyTrips tab={tab} onBook={book} />;
  };

  const applied = [
    type && { label: typeLabel(type), remove: () => setFilters({ ...filters, type: null }) },
    period && { label: period.label, remove: () => setFilters({ ...filters, period: null }) },
    reordered && { label: sortLabel(sort, tab), remove: () => setFilters({ ...filters, sort: 'date' }) },
  ].filter(item => !!item);

  return (
    <>
      <SectionList<Trip, TripSection>
        sections={sections}
        keyExtractor={trip => String(trip.trip_id)}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            colors={[BRAND]}
            tintColor={palette.link}
            progressBackgroundColor={palette.surface}
          />
        }
        ListHeaderComponent={
          trips?.length ? (
            <View style={styles.tools}>
              <View style={[styles.search, { backgroundColor: palette.surface, borderColor: palette.line }]}>
                <MaterialCommunityIcons name="magnify" size={mS(21)} color={palette.placeholder} />
                <TextInput
                  style={[styles.searchInput, { color: palette.heading }]}
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search by place"
                  placeholderTextColor={palette.placeholder}
                  maxFontSizeMultiplier={FONT_CAP}
                  returnKeyType="search"
                  autoCorrect={false}
                  accessibilityLabel="Search your trips by place"
                />
                {!!search && (
                  <TouchableOpacity onPress={() => setSearch('')} hitSlop={14} accessibilityRole="button" accessibilityLabel="Clear search">
                    <MaterialCommunityIcons name="close-circle" size={mS(19)} color={palette.placeholder} />
                  </TouchableOpacity>
                )}
              </View>
              <TouchableOpacity
                style={[
                  styles.filter,
                  { backgroundColor: palette.surface, borderColor: palette.line },
                  applied.length > 0 && { backgroundColor: palette.tint, borderColor: palette.link },
                ]}
                onPress={() => setChoosing(true)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={applied.length ? `Filter and sort, ${applied.length} on` : 'Filter and sort'}
              >
                <MaterialCommunityIcons name="tune-variant" size={mS(22)} color={palette.link} />
              </TouchableOpacity>
              {applied.map(item => (
                <TouchableOpacity
                  key={item.label}
                  style={[styles.chip, { backgroundColor: palette.tint }]}
                  onPress={item.remove}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.label}`}
                >
                  <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.chipText, { color: palette.link }]}>
                    {item.label}
                  </Text>
                  <MaterialCommunityIcons name="close" size={mS(15)} color={palette.link} />
                </TouchableOpacity>
              ))}
            </View>
          ) : null
        }
        ListEmptyComponent={<>{renderEmpty()}</>}
        renderSectionHeader={({ section }) => (
          <View style={styles.section}>
            <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.sectionTitle, { color: palette.heading }]}>
              {section.title}
            </Text>
            {!!section.note && (
              <Text
                maxFontSizeMultiplier={FONT_CAP}
                style={[styles.sectionNote, section.data[0] === nextTrip ? [styles.soon, { color: palette.link }] : { color: palette.body }]}
              >
                {section.note}
              </Text>
            )}
          </View>
        )}
        renderItem={({ item }) => (
          <TripCard trip={item} highlight={item === nextTrip} onPress={() => open(item)} {...actionFor(item)} />
        )}
        ListFooterComponent={
          !complete && plain && shown.length ? (
            <TouchableOpacity
              style={styles.more}
              onPress={() => (all.isError ? all.refetch() : setShowAll(true))}
              disabled={all.isFetching}
              accessibilityRole="button"
            >
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.moreText, { color: palette.link }]}>
                {all.isFetching ? 'Loading…' : `Show all ${total} trips`}
              </Text>
            </TouchableOpacity>
          ) : null
        }
      />
      {choosing && (
        <FilterSheet
          tab={tab}
          filters={filters}
          onChange={setFilters}
          count={complete ? shown.length : null}
          onClose={() => setChoosing(false)}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  // Room for the raised button in the tab bar.
  list: { flexGrow: 1, paddingTop: 16, paddingBottom: 52 },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 4, paddingHorizontal: GUTTER },
  search: { flex: 1, minWidth: '60%', minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1 },
  searchInput: { flex: 1, minHeight: 46, paddingVertical: 0, fontSize: mS(15) },
  filter: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 1 },
  chip: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: 18 },
  chipText: { fontSize: mS(13), fontWeight: '600' },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginVertical: 10, marginHorizontal: GUTTER },
  sectionTitle: { flexShrink: 1, fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  sectionNote: { fontSize: mS(13), lineHeight: mS(18) },
  soon: { fontWeight: '700' },
  more: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontSize: mS(15), fontWeight: '700' },
});
