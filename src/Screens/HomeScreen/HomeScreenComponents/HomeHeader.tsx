import React, { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Config from 'react-native-config';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { RootState } from '../../../redux/store';
import { mS } from '../../../lib/responsive';
import { BRAND, FONT_CAP } from '../../Auth/AuthUI';
import { GUTTER } from './HomeUI';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return { text: 'Good morning', icon: 'weather-sunset-up' };
  if (hour >= 12 && hour < 17) return { text: 'Good afternoon', icon: 'white-balance-sunny' };
  return { text: 'Good evening', icon: 'moon-waning-crescent' };
};

export const HomeHeader: React.FC = () => {
  const navigation = useNavigation<any>();
  const user = useSelector((state: RootState) => state.userSlice.user) as any;
  const [photoFailed, setPhotoFailed] = useState(false);

  const typedName = (user?.full_name || user?.name || '').trim().split(/\s+/)[0];
  const firstName = typedName.charAt(0).toUpperCase() + typedName.slice(1);
  const { text, icon } = greeting();
  const photo: string | undefined = user?.profile_url;
  const photoUri = photo?.startsWith('http')
    ? `${Config.DEV_BACKEND_URL}/api/media/proxy?url=${encodeURIComponent(photo)}`
    : photo;

  return (
    <View style={styles.row}>
      <TouchableOpacity
        style={styles.person}
        onPress={() => navigation.navigate('Profile')}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`${text}${firstName ? `, ${firstName}` : ''}. Open profile`}
      >
        <View style={styles.ring}>
          <View style={styles.avatar}>
            {photoUri && !photoFailed ? (
              <Image source={{ uri: photoUri }} style={styles.photo} onError={() => setPhotoFailed(true)} />
            ) : firstName ? (
              <Text allowFontScaling={false} style={styles.initial}>
                {firstName[0]}
              </Text>
            ) : (
              <MaterialCommunityIcons name="account" size={26} color={BRAND} />
            )}
          </View>
        </View>
        <View style={styles.names}>
          <View style={styles.line}>
            <MaterialCommunityIcons name={icon} size={mS(14)} color="#FFD166" />
            <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.greeting}>
              {text}
            </Text>
          </View>
          <View style={styles.line}>
            <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.name}>
              {firstName || 'Your profile'}
            </Text>
            <MaterialCommunityIcons name="chevron-right" size={mS(20)} color="#FFFFFF" style={styles.chevron} />
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: GUTTER,
    paddingTop: 8,
  },
  person: { flexShrink: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 },
  ring: { padding: 3, borderRadius: 26, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)' },
  avatar: {
    width: 43,
    height: 43,
    borderRadius: 22,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  photo: { width: 43, height: 43 },
  initial: { color: BRAND, fontSize: 20, fontWeight: '800' },
  names: { flexShrink: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  // The icon has empty space around it; pull it closer to the name.
  chevron: { marginLeft: -6, marginTop: 2 },
  greeting: { flexShrink: 1, color: '#FFFFFF', fontSize: mS(13), lineHeight: mS(18) },
  name: { flexShrink: 1, color: '#FFFFFF', fontSize: mS(19), lineHeight: mS(25), fontWeight: '800', letterSpacing: -0.3 },
});
