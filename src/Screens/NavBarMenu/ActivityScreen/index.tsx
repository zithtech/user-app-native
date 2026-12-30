import React, { useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';
import { ResponsiveContainer } from '../../../Components/ResponsiveContainer';
import { mS } from '../../../lib/responsive';
import { ActivityScreen_Nav } from '../../../Navigations/navigations';
import { RootState } from '../../../redux/store';
import { BRAND, FONT_CAP } from '../../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';
import { TripNotices } from '../../HomeScreen/HomeScreenComponents/TripNotices';
import { TripTab } from './EmptyTrips';
import { TripList, useTripPage } from './TripList';

const TABS: { tab: TripTab; label: string; icon: string }[] = [
  { tab: 'upcoming', label: 'Upcoming', icon: 'calendar-clock' },
  { tab: 'completed', label: 'Completed', icon: 'check-circle-outline' },
  { tab: 'cancelled', label: 'Cancelled', icon: 'close-circle-outline' },
];

const TABS_PADDING = 6;
const TABS_OVERLAP = 36;

const TabButton: React.FC<{ item: (typeof TABS)[number]; selected: boolean; onPress: () => void }> = ({ item, selected, onPress }) => {
  const { isDark, palette } = useHomePalette();
  const { total } = useTripPage(item.tab);
  const color = !selected ? palette.body : isDark ? '#FFFFFF' : palette.link;
  return (
    <TouchableOpacity
      style={styles.tab}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={total ? `${item.label}, ${total}` : item.label}
    >
      <View>
        <MaterialCommunityIcons name={item.icon} size={mS(22)} color={color} />
        {total > 0 && (
          <View style={[styles.count, { backgroundColor: selected ? BRAND : palette.placeholder, borderColor: palette.surface }]}>
            <Text allowFontScaling={false} style={styles.countText}>
              {total > 99 ? '99+' : total}
            </Text>
          </View>
        )}
      </View>
      <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={[styles.tabText, { color }]}>
        {item.label}
      </Text>
    </TouchableOpacity>
  );
};

const Activity: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { isDark, palette } = useHomePalette();
  const hasScheduled = useSelector((state: RootState) => state.tripSlice.scheduledTrips.length > 0);

  const [index, setIndex] = useState(hasScheduled ? 0 : 1);
  const [width, setWidth] = useState(0);
  const [tabWidth, setTabWidth] = useState(0);
  const pager = useRef<ScrollView>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [start, setStart] = useState({ x: 0, y: 0 });

  const layOutPages = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.width;
    if (next === width) return;
    setWidth(next);
    setStart({ x: index * next, y: 0 });
    scrollX.setValue(index * next);
  };

  const goTo = (next: number) => {
    setIndex(next);
    pager.current?.scrollTo({ x: next * width, animated: true });
  };

  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width) setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      {focused && <StatusBar barStyle="light-content" />}
      <LinearGradient
        colors={isDark ? ['#071C48', '#0B3180'] : ['#0050D0', '#1F78FF']}
        style={[styles.hero, { paddingTop: insets.top }]}
      >
        <View style={styles.fit}>
          <View style={styles.header}>
            {/* Also opened from Profile, where there is no tab bar to leave by. */}
            {route.name === ActivityScreen_Nav && (
              <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back">
                <MaterialCommunityIcons name="arrow-left" size={mS(24)} color="#FFFFFF" />
              </TouchableOpacity>
            )}
            <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={styles.title}>
              Your trips
            </Text>
          </View>
          <TripNotices activeOnly />
        </View>
      </LinearGradient>

      <ResponsiveContainer>
        <View
          style={[styles.tabs, { backgroundColor: palette.surface, borderColor: isDark ? palette.line : palette.surface }]}
          onLayout={event => setTabWidth((event.nativeEvent.layout.width - 2 * (TABS_PADDING + 1)) / TABS.length)}
          accessibilityRole="tablist"
        >
          {width > 0 && tabWidth > 0 && (
            <Animated.View
              style={[
                styles.marker,
                {
                  width: tabWidth,
                  backgroundColor: palette.tint,
                  transform: [
                    {
                      translateX: scrollX.interpolate({
                        inputRange: [0, width * (TABS.length - 1)],
                        outputRange: [0, tabWidth * (TABS.length - 1)],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                },
              ]}
            />
          )}
          {TABS.map((item, position) => (
            <TabButton key={item.tab} item={item} selected={position === index} onPress={() => goTo(position)} />
          ))}
        </View>

        <View style={styles.screen} onLayout={layOutPages}>
          {width > 0 && (
            <Animated.ScrollView
              // Rebuilt when the width changes, because the starting page can only be set reliably as it is created.
              key={width}
              ref={pager}
              horizontal
              pagingEnabled
              bounces={false}
              contentOffset={start}
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              scrollEventThrottle={16}
              onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: true })}
              onMomentumScrollEnd={settle}
            >
              {TABS.map(({ tab }, position) => (
                <View
                  key={tab}
                  style={{ width }}
                  accessibilityElementsHidden={position !== index}
                  importantForAccessibility={position === index ? 'auto' : 'no-hide-descendants'}
                >
                  <TripList tab={tab} />
                </View>
              ))}
            </Animated.ScrollView>
          )}
        </View>
      </ResponsiveContainer>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  hero: { paddingBottom: TABS_OVERLAP + 6, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  fit: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: GUTTER },
  back: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#FFFFFF', fontSize: mS(24), lineHeight: mS(31), fontWeight: '800', letterSpacing: -0.6 },
  tabs: {
    flexDirection: 'row',
    marginTop: -TABS_OVERLAP,
    marginHorizontal: GUTTER,
    padding: TABS_PADDING,
    borderRadius: 20,
    borderWidth: 1,
    elevation: 5,
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  marker: { position: 'absolute', left: TABS_PADDING, top: TABS_PADDING, bottom: TABS_PADDING, borderRadius: 14 },
  tab: { flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabText: { fontSize: mS(13), lineHeight: mS(18), fontWeight: '700' },
  count: {
    position: 'absolute',
    left: 14,
    top: -7,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 2,
  },
  countText: { color: '#FFFFFF', fontSize: 10, lineHeight: 13, fontWeight: '800' },
});

export default Activity;
