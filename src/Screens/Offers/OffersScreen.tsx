import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import messaging from '@react-native-firebase/messaging';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';
import { mS } from '../../lib/responsive';
import { LocationSearch_Nav, ProfilescreenComponents_Nav, ReferAndEarnScreen_Nav } from '../../Navigations/navigations';
import { RootState } from '../../redux/store';
import { useGetAvailableCouponsQuery, useSubscribeToCouponTopicMutation } from '../../service/couponApi';
import { Offer, offersFrom, OfferState } from '../../utils/offers';
import { BRAND, FONT_CAP } from '../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';
import { HowToUse, OfferSheet } from './OfferSheet';
import { OfferTicket } from './OfferTicket';
import { TopOffer } from './TopOffer';

const SCENE = 196;

const GROUPS: { state: OfferState; title: string }[] = [
  { state: 'ready', title: 'More offers' },
  { state: 'soon', title: 'Starting soon' },
  { state: 'used', title: 'Already used' },
];

const Scene: React.FC<{ title: string; text: string }> = ({ title, text }) => {
  const { isDark } = useHomePalette();
  return (
    <LinearGradient colors={isDark ? ['#071C48', '#0B3180'] : ['#0050D0', '#1F78FF']} style={styles.scene}>
      <Svg width="100%" height={SCENE} viewBox={`0 0 400 ${SCENE}`} preserveAspectRatio="xMaxYMid slice" style={StyleSheet.absoluteFill}>
        <G fill="#FFFFFF" opacity={isDark ? 0.05 : 0.09}>
          <Circle cx={312} cy={102} r={94} />
          <Circle cx={312} cy={102} r={66} />
        </G>
        <G opacity={0.9}>
          <Rect x={196} y={14} width={9} height={9} rx={2} fill="#FFC93C" transform="rotate(24 200 18)" />
          <Rect x={30} y={134} width={8} height={8} rx={2} fill="#5EEAD4" transform="rotate(38 34 138)" />
          <Circle cx={150} cy={136} r={4} fill="#FFC93C" />
          <Path d="M96 10 q6 -7 12 0 t12 0" stroke="#FF8FB1" strokeWidth={3} strokeLinecap="round" fill="none" />
        </G>
      </Svg>
      <View style={styles.sceneRow}>
        <View style={styles.sceneText}>
          <Text maxFontSizeMultiplier={FONT_CAP} style={styles.sceneTitle}>
            {title}
          </Text>
          <Text maxFontSizeMultiplier={FONT_CAP} style={styles.sceneDetail}>
            {text}
          </Text>
        </View>
        <Image source={require('../../assets/png/10_gift_box.png')} style={styles.gift} resizeMode="contain" accessible={false} />
      </View>
    </LinearGradient>
  );
};

export default function OffersScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const focused = useIsFocused();
  const { isDark, palette } = useHomePalette();
  const userId = useSelector((state: RootState) => state.userSlice.user)?.id;
  const { data, isError, refetch } = useGetAvailableCouponsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [subscribe] = useSubscribeToCouponTopicMutation();
  const [refreshing, setRefreshing] = useState(false);
  const [open, setOpen] = useState<Offer | null>(null);
  const [copied, setCopied] = useState('');
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(''), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  const offers = useMemo(() => offersFrom(data), [data]);
  const ready = offers.filter(offer => offer.state === 'ready').length;
  const top = offers.find(offer => offer.state === 'ready');
  const card = { backgroundColor: palette.surface, borderColor: palette.line };

  const refresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const copy = async (offer: Offer) => {
    Clipboard.setString(offer.code);
    setCopied(offer.id);
    // Lets the server remind them before this code ends. Copying has worked either way.
    try {
      const fcmToken = await messaging().getToken();
      if (userId && fcmToken) await subscribe({ userId, couponCode: offer.code, fcmToken }).unwrap();
    } catch {}
  };

  const copyAction = (offer: Offer) => {
    const done = copied === offer.id;
    return {
      label: done ? 'Copied' : 'Copy',
      icon: done ? 'check' : 'content-copy',
      tone: done ? ('good' as const) : ('normal' as const),
      onPress: () => copy(offer),
      accessibilityLabel: done ? `Code ${offer.code} copied` : `Copy code ${offer.code}`,
    };
  };

  const book = () => {
    setOpen(null);
    navigation.navigate(LocationSearch_Nav, { screenName: 'OneWay' });
  };
  const refer = () => navigation.navigate(ProfilescreenComponents_Nav, { screen: ReferAndEarnScreen_Nav });

  const heading = (title: string) => (
    <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.section, { color: palette.heading }]}>
      {title}
    </Text>
  );

  const message = (title: string, text: string, action: string, icon: string, onPress: () => void) => (
    <View style={[styles.main, card]}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: palette.heading }]}>
        {title}
      </Text>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.text, { color: palette.body }]}>
        {text}
      </Text>
      <TouchableOpacity style={styles.button} onPress={onPress} activeOpacity={0.85} accessibilityRole="button">
        <MaterialCommunityIcons name={icon} size={mS(20)} color="#FFFFFF" />
        <Text maxFontSizeMultiplier={FONT_CAP} style={styles.buttonText}>
          {action}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const body = () => {
    if (!data && isError) {
      return message('Offers not loaded', 'Check your internet connection and try again.', 'Try again', 'refresh', refetch);
    }
    if (!data) return <ActivityIndicator size="large" color={palette.link} style={styles.loading} />;
    return (
      <>
        {top && <TopOffer offer={top} copied={copied === top.id} onCopy={() => copy(top)} onOpen={() => setOpen(top)} />}
        {offers.length === 0
          ? message('No offers right now', 'New codes will show up here. You can still earn by inviting a friend.', 'Refer a friend, earn ₹100', 'account-plus', refer)
          : GROUPS.map(({ state, title }) => {
              const group = offers.filter(offer => offer.state === state && offer !== top);
              if (group.length === 0) return null;
              return (
                <View key={state}>
                  {heading(title)}
                  {group.map((offer, index) => (
                    <OfferTicket
                      key={offer.id}
                      offer={offer}
                      index={index}
                      background={palette.background}
                      action={state === 'ready' ? copyAction(offer) : undefined}
                      onOpen={() => setOpen(offer)}
                    />
                  ))}
                </View>
              );
            })}

        {heading('How to use a code')}
        <HowToUse />

        {offers.length > 0 && (
          <TouchableOpacity
            style={[styles.refer, isDark ? styles.referDark : styles.referLight]}
            onPress={refer}
            activeOpacity={0.75}
            accessibilityRole="button"
          >
            <View style={styles.referIcon}>
              <MaterialCommunityIcons name="account-plus" size={mS(22)} color="#4A2F00" />
            </View>
            <View style={styles.flex}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.referTitle, { color: palette.heading }]}>
                Refer a friend, earn ₹100
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.referText, { color: palette.body }]}>
                They get ₹50 off their first ride
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={palette.heading} />
          </TouchableOpacity>
        )}
      </>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      {focused && <StatusBar barStyle="light-content" />}
      <View style={[isDark ? styles.topDark : styles.topLight, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back">
            <MaterialCommunityIcons name="arrow-left" size={mS(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.headerTitle}>
            Offers
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[BRAND]} tintColor={palette.link} />}
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
      >
        <Scene
          title={ready > 0 ? `${ready} ${ready === 1 ? 'offer' : 'offers'} ready` : 'Save on your next driver'}
          text={ready > 0 ? 'Copy a code and use it when you book' : 'Your discount codes live here'}
        />
        <View style={styles.content}>{body()}</View>
      </ScrollView>

      {open && (
        <OfferSheet offer={open} copied={copied === open.id} onCopy={() => copy(open)} onBook={book} onClose={() => setOpen(null)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1 },
  topLight: { backgroundColor: '#0050D0' },
  topDark: { backgroundColor: '#071C48' },
  header: { width: '100%', maxWidth: 720, alignSelf: 'center', minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: GUTTER },
  back: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, color: '#FFFFFF', fontSize: mS(22), lineHeight: mS(29), fontWeight: '800', letterSpacing: -0.5 },
  scene: { height: SCENE, overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  sceneRow: { width: '100%', maxWidth: 720, height: SCENE - 48, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', paddingLeft: GUTTER },
  sceneText: { flex: 1 },
  sceneTitle: { color: '#FFFFFF', fontSize: mS(23), lineHeight: mS(29), fontWeight: '800', letterSpacing: -0.5 },
  sceneDetail: { marginTop: 4, color: '#DCE9FF', fontSize: mS(14), lineHeight: mS(20) },
  gift: { width: 196, height: 146, marginRight: -4 },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: GUTTER },
  loading: { marginTop: 60 },
  // Sits over the foot of the scene.
  main: {
    marginTop: -36,
    padding: 18,
    borderWidth: 1,
    borderRadius: 22,
    elevation: 4,
    shadowColor: '#0B1F44',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  title: { textAlign: 'center', fontSize: mS(21), lineHeight: mS(28), fontWeight: '800', letterSpacing: -0.4 },
  text: { marginTop: 2, textAlign: 'center', fontSize: mS(14), lineHeight: mS(20) },
  button: {
    minHeight: 52,
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 26,
    backgroundColor: BRAND,
  },
  buttonText: { color: '#FFFFFF', fontSize: mS(16), fontWeight: '700' },
  section: { marginTop: 22, marginBottom: 12, fontSize: mS(17), lineHeight: mS(23), fontWeight: '700', letterSpacing: -0.2 },
  refer: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, padding: 14, borderWidth: 1, borderRadius: 20 },
  referLight: { backgroundColor: '#FFF6DC', borderColor: '#F6DF9C' },
  referDark: { backgroundColor: '#2A2110', borderColor: '#5B4615' },
  referIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFC93C' },
  referTitle: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  referText: { fontSize: mS(13), lineHeight: mS(18) },
});
