import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';
import LinearGradient from 'react-native-linear-gradient';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';
import { mS } from '../../../lib/responsive';
import {
  ActivityScreen_Nav,
  BillingReportsScreen_Nav,
  FavouritelocationScreens_Nav,
  HelpScreen_Nav,
  LocationSearch_Nav,
  OffersScreen_Nav,
  ProfilescreenComponents_Nav,
  ProfileUpdateScreen_Nav,
  RatingScreen_Nav,
  RideDetails_Nav,
  ReferAndEarnScreen_Nav,
  SafetyScreen_Nav,
  SettingsScreen_Nav,
  PenaltiesScreen_Nav,
} from '../../../Navigations/navigations';
import { RootState } from '../../../redux/store';
import { getLoggedUser } from '../../../service/validation';
import { BRAND, FONT_CAP } from '../../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';
import { tripTime } from '../ActivityScreen/TripCard';
import { useTripPage } from '../ActivityScreen/TripList';
import { GiftArt } from '../ServiceScreen/ServiceArt';
import { CoverSheet, PhotoSheet, PhotoViewer, SavingOverlay } from './ProfileSheets';
import { useProfilePhoto } from './useProfilePhoto';

const COVER_KEY = 'profileBg';
const STATS_OVERLAP = 40;

interface Row {
  title: string;
  detail: string;
  icon: string;
  color: string;
  darkColor: string;
  onPress: () => void;
}

const Menu: React.FC<{ title: string; rows: Row[] }> = ({ title, rows }) => {
  const { isDark, palette } = useHomePalette();
  return (
    <>
      <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.section, { color: palette.heading }]}>
        {title}
      </Text>
      <View style={[styles.menu, { backgroundColor: palette.surface, borderColor: palette.line }]}>
        {rows.map((row, index) => {
          const color = isDark ? row.darkColor : row.color;
          return (
            <TouchableOpacity key={row.title} style={styles.row} onPress={row.onPress} activeOpacity={0.6} accessibilityRole="button">
              <View style={[styles.rowIcon, { backgroundColor: color + (isDark ? '33' : '1A') }]}>
                <MaterialCommunityIcons name={row.icon} size={mS(20)} color={color} />
              </View>
              <View style={[styles.rowBody, index > 0 && [styles.divided, { borderColor: palette.line }]]}>
                <View style={styles.rowText}>
                  <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.rowTitle, { color: palette.heading }]}>
                    {row.title}
                  </Text>
                  <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.rowDetail, { color: palette.body }]}>
                    {row.detail}
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={palette.placeholder} />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );
};

const ProfileScreen: React.FC<ScreenProps> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { isDark, palette } = useHomePalette();
  const user = useSelector((state: RootState) => state.userSlice.user);
  const { page, trips, total } = useTripPage('completed');
  const photo = useProfilePhoto();

  const [fresh, setFresh] = useState<{ rating?: unknown; created_at?: string } | null>(null);
  const [cover, setCover] = useState<string | null>(null);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<'photo' | 'cover' | 'viewer' | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(COVER_KEY)
      // Older versions saved a plain colour for "no picture".
      .then(saved => setCover(saved?.startsWith('http') ? saved : null))
      .catch(() => {});
    getLoggedUser()
      .then(result => setFresh(result?.data ?? null))
      .catch(() => {});
  }, []);

  const changeCover = (url: string | null) => {
    setCover(url);
    (url ? AsyncStorage.setItem(COVER_KEY, url) : AsyncStorage.removeItem(COVER_KEY)).catch(() => {});
  };

  const openPage = (screen: string) => navigation.navigate(ProfilescreenComponents_Nav, { screen });
  const editProfile = () => openPage(ProfileUpdateScreen_Nav);

  const name = (user?.full_name || '').trim();
  const showPhoto = !!photo.uri && photo.uri !== failedUri;
  const rating = Number(fresh?.rating ?? user?.rating) || 0;
  const joined = new Date(fresh?.created_at ?? user?.created_at ?? NaN);
  const hasJoined = !Number.isNaN(joined.getTime());

  const lastTrip = trips?.length ? trips.reduce((a, b) => ((tripTime(b) ?? 0) > (tripTime(a) ?? 0) ? b : a)) : null;
  const lastTime = lastTrip && tripTime(lastTrip);
  const lastDay = lastTime ? new Date(lastTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : null;
  const lastPlace = (lastTrip?.drop_address || lastTrip?.pickup_address || '').split(',')[0].trim();
  /** The line under the numbers: their last trip, or a way to book the first one. */
  const next = lastTrip
    ? {
        icon: 'history',
        title: lastPlace ? `Last trip: ${lastPlace}` : 'Your last trip',
        detail: lastDay ?? 'See the details',
        onPress: () => navigation.navigate(RideDetails_Nav, { rideData: lastTrip }),
      }
    : page.currentData && total === 0
    ? {
        icon: 'car-key',
        title: 'Book your first driver',
        detail: 'Your car, our driver',
        onPress: () => navigation.navigate(LocationSearch_Nav, { screenName: 'OneWay' }),
      }
    : null;

  const stats = [
    {
      label: rating > 0 ? 'Your rating' : 'No rating yet',
      value: rating > 0 ? rating.toFixed(1) : 'New',
      icon: 'star',
      color: isDark ? '#FBBF24' : '#D97706',
      onPress: () => openPage(RatingScreen_Nav),
    },
    {
      label: total === 1 ? 'Trip done' : 'Trips done',
      value: page.currentData ? String(total) : '—',
      icon: 'steering',
      color: palette.link,
      onPress: () => openPage(ActivityScreen_Nav),
    },
    {
      label: 'Joined',
      value: hasJoined ? joined.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : '—',
      icon: 'calendar-check-outline',
      color: isDark ? '#34D399' : '#059669',
    },
  ];

  const account: Row[] = [
    {
      title: 'Bills and reports',
      detail: 'Daily and monthly spending',
      icon: 'file-chart-outline',
      color: '#2563EB',
      darkColor: '#60A5FA',
      onPress: () => openPage(BillingReportsScreen_Nav),
    },
    {
      title: 'Fees and refunds',
      detail: 'Cancellation fees and money back',
      icon: 'cash-refund',
      color: '#059669',
      darkColor: '#34D399',
      onPress: () => navigation.navigate(PenaltiesScreen_Nav),
    },
    {
      title: 'Saved places',
      detail: 'Home, work and favourites',
      icon: 'map-marker-star-outline',
      color: '#E11D48',
      darkColor: '#FB7185',
      onPress: () => navigation.navigate(FavouritelocationScreens_Nav),
    },
    {
      title: 'Offers',
      detail: 'Coupons and discounts',
      icon: 'ticket-percent-outline',
      color: '#C2570C',
      darkColor: '#FB923C',
      onPress: () => navigation.navigate(OffersScreen_Nav),
    },
  ];

  const support: Row[] = [
    {
      title: 'Safety',
      detail: 'Emergency contacts and safety tools',
      icon: 'shield-check-outline',
      color: '#059669',
      darkColor: '#34D399',
      onPress: () => navigation.navigate(SafetyScreen_Nav),
    },
    {
      title: 'Help and support',
      detail: 'Common questions and contact',
      icon: 'headphones',
      color: '#0E7490',
      darkColor: '#22D3EE',
      onPress: () => openPage(HelpScreen_Nav),
    },
    {
      title: 'Settings',
      detail: 'Theme, notifications and log out',
      icon: 'cog-outline',
      color: '#7C3AED',
      darkColor: '#A78BFA',
      onPress: () => openPage(SettingsScreen_Nav),
    },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      {focused && <StatusBar barStyle="light-content" />}
      <ScrollView
        showsVerticalScrollIndicator={false}
        bounces={false}
        contentContainerStyle={styles.content}
        scrollEventThrottle={16}
        onScroll={event => setScrolled(event.nativeEvent.contentOffset.y > 4)}
      >
        <LinearGradient
          colors={isDark ? ['#071C48', '#0B3180'] : ['#0050D0', '#1F78FF']}
          style={[styles.hero, { paddingTop: insets.top }]}
        >
          {cover && (
            <>
              <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} />
              {/* Keeps white text readable on any picture. */}
              <View style={[StyleSheet.absoluteFill, styles.shade]} />
            </>
          )}
          <View style={styles.fit}>
            <View style={styles.header}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={styles.title}>
                Profile
              </Text>
              <TouchableOpacity
                style={styles.coverButton}
                onPress={() => setOpen('cover')}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Change background"
              >
                <View style={styles.glass}>
                  <MaterialCommunityIcons name="palette-outline" size={mS(20)} color="#FFFFFF" />
                </View>
              </TouchableOpacity>
            </View>

            <View style={styles.person}>
              <View>
                <TouchableOpacity
                  style={styles.ring}
                  onPress={() => setOpen(showPhoto ? 'viewer' : 'photo')}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={showPhoto ? 'View your photo' : 'Add a photo'}
                >
                  <View style={styles.avatar}>
                    {showPhoto ? (
                      <Image source={{ uri: photo.uri }} style={styles.photo} onError={() => setFailedUri(photo.uri!)} />
                    ) : name ? (
                      <Text allowFontScaling={false} style={styles.initial}>
                        {name[0].toUpperCase()}
                      </Text>
                    ) : (
                      <MaterialCommunityIcons name="account" size={42} color={BRAND} />
                    )}
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.camera}
                  onPress={() => setOpen('photo')}
                  hitSlop={10}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Change photo"
                >
                  <MaterialCommunityIcons name="camera" size={16} color="#0F172A" />
                </TouchableOpacity>
              </View>
              <View style={styles.names}>
                <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={2} style={styles.name}>
                  {name || 'Add your name'}
                </Text>
                {!!user?.phone_number && (
                  <Text maxFontSizeMultiplier={FONT_CAP} style={styles.phone}>
                    {user.phone_number}
                  </Text>
                )}
                <TouchableOpacity style={styles.edit} onPress={editProfile} hitSlop={6} activeOpacity={0.7} accessibilityRole="button">
                  <MaterialCommunityIcons name="pencil" size={mS(15)} color="#FFFFFF" />
                  <Text maxFontSizeMultiplier={FONT_CAP} style={styles.editText}>
                    Edit profile
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </LinearGradient>

        <View style={[styles.fit, styles.body]}>
          <View style={[styles.stats, { backgroundColor: palette.surface, borderColor: isDark ? palette.line : palette.surface }]}>
            <View style={styles.statRow}>
              {stats.map((stat, index) => (
                <React.Fragment key={stat.icon}>
                  {index > 0 && <View style={[styles.statLine, { backgroundColor: palette.line }]} />}
                  <TouchableOpacity
                    style={styles.stat}
                    onPress={stat.onPress}
                    disabled={!stat.onPress}
                    activeOpacity={0.6}
                    accessibilityRole={stat.onPress ? 'button' : 'text'}
                    accessibilityLabel={`${stat.label}: ${stat.value}`}
                  >
                    <View style={[styles.statIcon, { backgroundColor: stat.color + (isDark ? '33' : '1A') }]}>
                      <MaterialCommunityIcons name={stat.icon} size={mS(18)} color={stat.color} />
                    </View>
                    <Text
                      maxFontSizeMultiplier={1.1}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={[styles.statValue, { color: palette.heading }]}
                    >
                      {stat.value}
                    </Text>
                    <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={[styles.statLabel, { color: palette.body }]}>
                      {stat.label}
                    </Text>
                  </TouchableOpacity>
                </React.Fragment>
              ))}
            </View>
            {next && (
              <TouchableOpacity
                style={[styles.next, { borderColor: palette.line }]}
                onPress={next.onPress}
                activeOpacity={0.6}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name={next.icon} size={mS(20)} color={palette.link} />
                <View style={styles.rowText}>
                  <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.nextTitle, { color: palette.heading }]}>
                    {next.title}
                  </Text>
                  <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.rowDetail, { color: palette.body }]}>
                    {next.detail}
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={palette.link} />
              </TouchableOpacity>
            )}
          </View>

          {!!user && !user.email && (
            <TouchableOpacity
              style={[styles.nudge, { backgroundColor: palette.tint }]}
              onPress={editProfile}
              activeOpacity={0.75}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="email-plus-outline" size={mS(24)} color={palette.link} />
              <View style={styles.rowText}>
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.rowTitle, { color: palette.heading }]}>
                  Add your email
                </Text>
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.rowDetail, { color: palette.body }]}>
                  So we can send your trip receipts
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={palette.link} />
            </TouchableOpacity>
          )}

          <Menu title="Your account" rows={account} />

          {/* Same amounts as the Refer & Earn page. */}
          <TouchableOpacity
            style={[styles.refer, isDark ? styles.referDark : styles.referLight]}
            onPress={() => openPage(ReferAndEarnScreen_Nav)}
            activeOpacity={0.75}
            accessibilityRole="button"
          >
            <View style={styles.rowText}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.referTitle, { color: palette.heading }]}>
                Refer a friend, earn ₹100
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.rowDetail, { color: palette.body }]}>
                They get ₹50 off their first ride
              </Text>
            </View>
            <GiftArt size={56} />
          </TouchableOpacity>

          <Menu title="Help and settings" rows={support} />

          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.version, { color: palette.placeholder }]}>
            T2Drive {DeviceInfo.getVersion()}
          </Text>
        </View>
      </ScrollView>
      {/* Keeps the clock and battery readable over whatever scrolls beneath them. */}
      {scrolled && <View style={[styles.statusBar, { height: insets.top, backgroundColor: isDark ? '#071C48' : '#0050D0' }]} />}

      {open === 'photo' && (
        <PhotoSheet
          hasPhoto={!!photo.uri}
          onClose={() => setOpen(null)}
          onTake={photo.take}
          onChoose={photo.choose}
          onRemove={photo.remove}
        />
      )}
      {open === 'cover' && <CoverSheet selected={cover} onClose={() => setOpen(null)} onSelect={changeCover} />}
      {open === 'viewer' && photo.uri && (
        <PhotoViewer uri={photo.uri} onClose={() => setOpen(null)} onEdit={() => setOpen('photo')} />
      )}
      {photo.saving && <SavingOverlay />}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  statusBar: { position: 'absolute', left: 0, right: 0, top: 0 },
  // The Book Ride button stands above the tab bar.
  content: { paddingBottom: 44 },
  fit: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  hero: {
    paddingBottom: STATS_OVERLAP + 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  shade: { backgroundColor: 'rgba(2,8,19,0.5)' },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: GUTTER },
  title: { color: '#FFFFFF', fontSize: mS(24), lineHeight: mS(31), fontWeight: '800', letterSpacing: -0.6 },
  coverButton: { width: 48, height: 48, marginRight: -4, alignItems: 'center', justifyContent: 'center' },
  glass: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  person: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 8, paddingHorizontal: GUTTER },
  ring: { padding: 4, borderRadius: 48, borderWidth: 2, borderColor: 'rgba(255,255,255,0.55)' },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  photo: { width: 84, height: 84 },
  initial: { color: BRAND, fontSize: 38, fontWeight: '800' },
  camera: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#FFC93C',
  },
  names: { flex: 1, alignItems: 'flex-start' },
  name: { color: '#FFFFFF', fontSize: mS(21), lineHeight: mS(27), fontWeight: '800', letterSpacing: -0.4 },
  phone: { marginTop: 1, color: '#FFFFFF', fontSize: mS(14), lineHeight: mS(20) },
  edit: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  editText: { color: '#FFFFFF', fontSize: mS(13), lineHeight: mS(18), fontWeight: '700' },
  body: { marginTop: -STATS_OVERLAP, paddingHorizontal: GUTTER },
  stats: {
    borderRadius: 20,
    borderWidth: 1,
    elevation: 5,
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  statRow: { flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 6, paddingTop: 14, paddingBottom: 12 },
  statIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  statValue: { fontSize: mS(17), lineHeight: mS(23), fontWeight: '800', letterSpacing: -0.3 },
  statLabel: { fontSize: mS(12), lineHeight: mS(17) },
  statLine: { width: 1, height: 48 },
  next: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 14, paddingVertical: 9, borderTopWidth: 1 },
  nextTitle: { fontSize: mS(14), lineHeight: mS(19), fontWeight: '700' },
  nudge: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 18 },
  section: { marginTop: 20, marginBottom: 8, fontSize: mS(17), lineHeight: mS(23), fontWeight: '700', letterSpacing: -0.2 },
  menu: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14 },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, minHeight: 60, flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingRight: 10 },
  divided: { borderTopWidth: 1 },
  rowText: { flex: 1 },
  rowTitle: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '600' },
  rowDetail: { fontSize: mS(13), lineHeight: mS(18) },
  refer: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, paddingLeft: 16, paddingRight: 12, borderRadius: 20, borderWidth: 1 },
  referLight: { backgroundColor: '#FFF6DC', borderColor: '#F7E2A6' },
  referDark: { backgroundColor: '#2A2110', borderColor: '#5C4718' },
  referTitle: { fontSize: mS(16), lineHeight: mS(22), fontWeight: '700' },
  version: { marginTop: 18, textAlign: 'center', fontSize: mS(12), lineHeight: mS(17) },
});

export default ProfileScreen;
