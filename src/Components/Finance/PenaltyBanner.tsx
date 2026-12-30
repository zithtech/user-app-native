import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/store';
import { useGetBookingEligibilityQuery, rupees } from '../../service/financeApi';
import { PenaltiesScreen_Nav } from '../../Navigations/navigations';
import { hS, vS, mS } from '../../lib/responsive';
import { useAppTheme } from '../../hooks/useAppTheme';

/**
 * Shown on Home when an unpaid cancellation penalty blocks new bookings.
 * Hidden when nothing is owed (or the check cannot be loaded).
 */
const PenaltyBanner = ({ style }: { style?: any }) => {
  const navigation = useNavigation<any>();
  const { isDark } = useAppTheme();
  const isFocused = useIsFocused();
  const userId = useSelector((state: RootState) => state.userSlice.user?.id);

  const { data } = useGetBookingEligibilityQuery(undefined, {
    skip: !userId || !isFocused,
    refetchOnMountOrArgChange: 30,
  });
  const e = data?.data;
  if (!userId || !e || e.eligible) return null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? 'rgba(245,158,11,0.12)' : '#FFFBEB',
          borderColor: isDark ? 'rgba(245,158,11,0.35)' : '#FDE68A',
        },
        style,
      ]}
    >
      <MaterialCommunityIcons
        name="calendar-remove-outline"
        size={mS(24)}
        color="#D97706"
        style={styles.icon}
      />
      <View style={styles.textContainer}>
        <Text style={[styles.title, { color: isDark ? '#FCD34D' : '#92400E' }]}>
          Cancellation fee due: {rupees(e.outstanding_penalty_paise)}
        </Text>
        <Text style={[styles.subtitle, { color: isDark ? '#FBBF24' : '#B45309' }]}>Pay it to book your next ride.</Text>
      </View>
      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate(PenaltiesScreen_Nav)}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>Pay now</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: hS(12),
    borderRadius: mS(12),
    borderWidth: 1,
    marginHorizontal: hS(16),
    marginTop: vS(8),
    marginBottom: vS(8),
  },
  icon: { marginRight: hS(12) },
  textContainer: { flex: 1 },
  title: { fontSize: mS(14), fontWeight: '700', marginBottom: vS(2) },
  subtitle: { fontSize: mS(12), lineHeight: vS(16) },
  button: {
    backgroundColor: '#D97706',
    paddingHorizontal: hS(12),
    paddingVertical: vS(8),
    borderRadius: mS(8),
    marginLeft: hS(12),
  },
  buttonText: { color: '#FFFFFF', fontSize: mS(12), fontWeight: '700' },
});

export default PenaltyBanner;
