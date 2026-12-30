import React, { useState } from 'react';
import { Alert, ScrollView, SectionList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';
import { mS } from '../../../../../lib/responsive';
import { BookedTripScreen_Nav, HelpContactScreen_Nav, OffersScreen_Nav, PreferencesScreen_Nav } from '../../../../../Navigations/navigations';
import { NotificationType } from '../../../../../notifications/notificationTypes';
import { clearAll, markAllAsRead, markAsRead, Notification, removeNotification } from '../../../../../redux/notificationSlice';
import { RootState } from '../../../../../redux/store';
import { dayName, kindOf } from '../../../../../utils/notificationKinds';
import { BRAND, FONT_CAP } from '../../../../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../../../../HomeScreen/HomeScreenComponents/HomeUI';
import { Icon, Page } from './SettingsUI';

const FILTERS = ['All', 'Trips', 'Offers', 'Account'] as const;

const timeOf = (time: number) => new Date(time).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

/** The page a message is about, if there is one. */
const pageFor = ({ type, data }: Notification): [string, object?] | null => {
  const trip = data?.tripId || data?.trip_id;
  const { group } = kindOf(type);
  if (group === 'Offers' || data?.coupon_code || data?.promo_code) return [OffersScreen_Nav];
  if (type === NotificationType.SUPPORT_TICKET_UPDATE) return [HelpContactScreen_Nav];
  return trip ? [BookedTripScreen_Nav, { trip_id: trip }] : null;
};

const EmptyArt = () => {
  const { isDark, palette } = useHomePalette();
  return (
    <Svg width={170} height={140} viewBox="0 0 170 140">
      <Circle cx={85} cy={72} r={62} fill={palette.tint} />
      <Path d="M49 96 H121 Q109 85 109 64 Q109 38 85 38 Q61 38 61 64 Q61 85 49 96 Z" fill={isDark ? '#3B82F6' : BRAND} />
      <Path d="M85 38 V30" stroke={isDark ? '#3B82F6' : BRAND} strokeWidth={8} strokeLinecap="round" />
      <Path d="M74 103 Q85 116 96 103" stroke="#FFC93C" strokeWidth={8} strokeLinecap="round" fill="none" />
      <Circle cx={116} cy={48} r={17} fill="#047857" />
      <Path d="M108 48 L114 54 L124 43" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Circle cx={25} cy={36} r={5} fill="#FF8FB1" />
      <Circle cx={150} cy={92} r={6} fill="#5EEAD4" />
    </Svg>
  );
};

const NotificationScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const dispatch = useDispatch();
  const { isDark, palette } = useHomePalette();
  const notifications = useSelector((state: RootState) => state.notifications.notifications);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');

  const unread = notifications.filter(item => !item.read).length;
  const shown = notifications.filter(item => filter === 'All' || kindOf(item.type).group === filter);
  const sections = shown.reduce<{ title: string; data: Notification[] }[]>((days, item) => {
    const title = dayName(item.time);
    const day = days.find(section => section.title === title);
    if (day) day.data.push(item);
    else days.push({ title, data: [item] });
    return days;
  }, []);

  const open = (item: Notification) => {
    dispatch(markAsRead(item.id));
    const page = pageFor(item);
    if (page) navigation.navigate(...page);
  };

  const askToClear = () =>
    Alert.alert('Clear all notifications?', 'You can’t get them back.', [
      { text: 'Keep them', style: 'cancel' },
      { text: 'Clear all', style: 'destructive', onPress: () => dispatch(clearAll()) },
    ]);

  const renderItem = ({ item }: { item: Notification }) => {
    const { icon, color, darkColor } = kindOf(item.type);
    return (
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: item.read ? palette.line : palette.link }]}>
        <TouchableOpacity
          style={styles.cardBody}
          onPress={() => open(item)}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`${item.read ? '' : 'New. '}${item.title}. ${item.message}. ${timeOf(item.time)}`}
        >
          <Icon name={icon} color={color} darkColor={darkColor} />
          <View style={styles.flex}>
            <View style={styles.titleRow}>
              {!item.read && <View style={[styles.dot, { backgroundColor: palette.link }]} />}
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: palette.heading }]}>
                {item.title}
              </Text>
            </View>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.message, { color: palette.body }]}>
              {item.message}
            </Text>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.time, { color: palette.body }]}>
              {timeOf(item.time)}
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.remove}
          onPress={() => dispatch(removeNotification(item.id))}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${item.title}`}
        >
          <MaterialCommunityIcons name="close" size={mS(18)} color={palette.body} />
        </TouchableOpacity>
      </View>
    );
  };

  const filters = notifications.length > 0 && (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
      {FILTERS.map(name => {
        const selected = name === filter;
        return (
          <TouchableOpacity
            key={name}
            style={[styles.filter, selected && styles.filterOn]}
            onPress={() => setFilter(name)}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
          >
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.filterText, selected && styles.filterTextOn]}>
              {name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );

  const clear = notifications.length > 0 && (
    <TouchableOpacity style={styles.clear} onPress={askToClear} accessibilityRole="button" accessibilityLabel="Clear all notifications">
      <MaterialCommunityIcons name="trash-can-outline" size={mS(22)} color="#FFFFFF" />
    </TouchableOpacity>
  );

  return (
    <Page title="Notifications" fixed action={clear} under={filters}>
      <SectionList
        style={styles.flex}
        sections={sections}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        renderItem={renderItem}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
        ListHeaderComponent={
          unread > 0 ? (
            <View style={[styles.unread, { backgroundColor: palette.tint }]}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.unreadText, { color: palette.heading }]}>
                {unread} new
              </Text>
              <TouchableOpacity style={styles.markRead} onPress={() => dispatch(markAllAsRead())} accessibilityRole="button">
                <MaterialCommunityIcons name="check-all" size={mS(18)} color={palette.link} />
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.markReadText, { color: palette.link }]}>
                  Mark all as read
                </Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.day, { color: palette.heading }]}>
            {section.title}
          </Text>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <EmptyArt />
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.emptyTitle, { color: palette.heading }]}>
              {notifications.length ? `Nothing in ${filter}` : 'You’re all caught up'}
            </Text>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.emptyText, { color: palette.body }]}>
              Trip updates, offers and account messages will show here.
            </Text>
            {!notifications.length && (
              <TouchableOpacity
                style={[styles.choose, { backgroundColor: isDark ? palette.surface : palette.tint }]}
                onPress={() => navigation.navigate(PreferencesScreen_Nav)}
                activeOpacity={0.7}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="tune-variant" size={mS(18)} color={palette.link} />
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.markReadText, { color: palette.link }]}>
                  Choose what you get
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
    </Page>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  clear: { width: 48, height: 48, marginRight: -12, alignItems: 'center', justifyContent: 'center' },
  filters: { gap: 8, paddingHorizontal: GUTTER, paddingTop: 2, paddingBottom: 14 },
  filter: { minHeight: 48, minWidth: 64, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.16)' },
  filterOn: { backgroundColor: '#FFFFFF' },
  filterText: { color: '#FFFFFF', fontSize: mS(14), fontWeight: '700' },
  filterTextOn: { color: '#0050D0' },
  list: { flexGrow: 1, width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: GUTTER },
  unread: { minHeight: 52, marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 16, borderRadius: 18 },
  unreadText: { fontSize: mS(15), fontWeight: '700' },
  markRead: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16 },
  markReadText: { fontSize: mS(14), fontWeight: '700' },
  day: { marginTop: 18, marginBottom: 10, fontSize: mS(17), lineHeight: mS(23), fontWeight: '700', letterSpacing: -0.2 },
  card: { marginBottom: 10, flexDirection: 'row', borderWidth: 1, borderRadius: 20 },
  cardBody: { flex: 1, flexDirection: 'row', gap: 12, paddingLeft: 14, paddingVertical: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  title: { flex: 1, fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  message: { marginTop: 1, fontSize: mS(14), lineHeight: mS(20) },
  time: { marginTop: 4, fontSize: mS(12), lineHeight: mS(16) },
  remove: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, minHeight: 380, alignItems: 'center', justifyContent: 'center', paddingBottom: 40 },
  emptyTitle: { marginTop: 14, fontSize: mS(20), lineHeight: mS(27), fontWeight: '800', letterSpacing: -0.4 },
  emptyText: { maxWidth: 280, marginTop: 4, textAlign: 'center', fontSize: mS(15), lineHeight: mS(22) },
  choose: { minHeight: 48, marginTop: 18, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, borderRadius: 24 },
});

export default NotificationScreen;
