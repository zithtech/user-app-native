import React from 'react';
import { Alert, Image, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import DeviceInfo from 'react-native-device-info';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS } from '../../../../../lib/responsive';
import { DeleteAccountInfoScreen_Nav, HelpContactScreen_Nav } from '../../../../../Navigations/navigations';
import { FONT_CAP } from '../../../../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../../../../HomeScreen/HomeScreenComponents/HomeUI';
import { Icon, Page, Section, shared, Words } from './SettingsUI';

const EMAIL = 'support@t2drive.com';

const FEATURES = [
  { icon: 'account-check-outline', title: 'Verified drivers', detail: 'See their name, photo and rating', color: '#2563EB', darkColor: '#60A5FA' },
  { icon: 'cash-check', title: 'Fare before you book', detail: 'An estimate for every trip', color: '#047857', darkColor: '#34D399' },
  { icon: 'map-marker-path', title: 'Live trip map', detail: 'Follow your driver to your door', color: '#C2570C', darkColor: '#FB923C' },
  { icon: 'shield-check-outline', title: 'SOS on every trip', detail: 'Alert our safety team in a tap', color: '#DC2626', darkColor: '#F87171' },
];

const AboutVDrive = () => {
  const navigation = useNavigation<any>();
  const { isDark, palette } = useHomePalette();
  const card = { backgroundColor: palette.surface, borderColor: palette.line };

  const email = () =>
    Linking.openURL(`mailto:${EMAIL}`).catch(() => Alert.alert('No email app found', `Please write to us at ${EMAIL}`));

  const contacts = [
    { icon: 'headset', title: 'Help and support', detail: 'Answers and chat', color: '#7C3AED', darkColor: '#A78BFA', onPress: () => navigation.navigate(HelpContactScreen_Nav) },
    { icon: 'email-outline', title: 'Email us', detail: EMAIL, color: '#0E7490', darkColor: '#22D3EE', onPress: email },
  ];

  return (
    <Page title="About T2Drive">
      <LinearGradient colors={isDark ? ['#071C48', '#0B3180'] : ['#0050D0', '#1F78FF']} style={styles.scene}>
        <View style={styles.logoPlate}>
          <Image source={require('../../../../../assets/png/T2DriveDarkLogo.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="T2Drive" />
        </View>
        <Text maxFontSizeMultiplier={FONT_CAP} style={styles.tagline}>
          Your car. Our driver.
        </Text>
      </LinearGradient>

      <View style={shared.content}>
        <View style={[shared.card, shared.overlap, styles.story, card]}>
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.storyText, { color: palette.heading }]}>
            T2Drive finds you a driver for your own car. Book one for a short drop, a full day out or a trip to another city, then sit back.
          </Text>
        </View>

        <Section>What you get</Section>
        <View style={styles.grid}>
          {FEATURES.map(({ title, detail, ...icon }) => (
            <View key={title} style={[shared.card, styles.feature, card]}>
              <Icon name={icon.icon} color={icon.color} darkColor={icon.darkColor} />
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.featureTitle, { color: palette.heading }]}>
                {title}
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.featureText, { color: palette.body }]}>
                {detail}
              </Text>
            </View>
          ))}
        </View>

        <Section>Get in touch</Section>
        <View style={[shared.card, card]}>
          {contacts.map((contact, index) => (
            <TouchableOpacity
              key={contact.title}
              style={[shared.row, index > 0 && [shared.divided, { borderColor: palette.line }]]}
              onPress={contact.onPress}
              activeOpacity={0.7}
              accessibilityRole="button"
            >
              <Icon name={contact.icon} color={contact.color} darkColor={contact.darkColor} />
              <Words title={contact.title} detail={contact.detail} />
              <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={palette.link} />
            </TouchableOpacity>
          ))}
        </View>

        <Section>Your account</Section>
        <View style={[shared.card, card]}>
          <TouchableOpacity
            style={shared.row}
            onPress={() => navigation.navigate(DeleteAccountInfoScreen_Nav)}
            activeOpacity={0.7}
            accessibilityRole="button"
          >
            <Icon name="trash-can-outline" color="#DC2626" darkColor="#F87171" />
            <Words title="Delete account" detail="You get 30 days to change your mind" />
            <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={palette.link} />
          </TouchableOpacity>
        </View>

        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.version, { color: palette.body }]}>
          Version {DeviceInfo.getVersion()}
          {'\n'}Made in India
        </Text>
      </View>
    </Page>
  );
};

const styles = StyleSheet.create({
  scene: { alignItems: 'center', paddingTop: 10, paddingBottom: 50, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  logoPlate: { paddingHorizontal: 22, paddingVertical: 12, borderRadius: 22, backgroundColor: '#FFFFFF' },
  logo: { width: 150, height: 56 },
  tagline: { marginTop: 12, color: '#FFFFFF', fontSize: mS(20), lineHeight: mS(27), fontWeight: '800', letterSpacing: -0.4 },
  story: { padding: 16 },
  storyText: { textAlign: 'center', fontSize: mS(15), lineHeight: mS(22) },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  feature: { flexBasis: '45%', flexGrow: 1, padding: 14 },
  featureTitle: { marginTop: 10, fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  featureText: { fontSize: mS(13), lineHeight: mS(18) },
  version: { marginTop: GUTTER, textAlign: 'center', fontSize: mS(13), lineHeight: mS(20) },
});

export default AboutVDrive;
