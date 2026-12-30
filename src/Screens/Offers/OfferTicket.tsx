import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS } from '../../lib/responsive';
import { Offer } from '../../utils/offers';
import { FONT_CAP } from '../Auth/AuthUI';
import { formatRupees, useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';

const SIDE = 118;
const NOTCH = 18;

// Dark enough for small white text. Neighbouring tickets never share a colour.
const COLORS = [
  ['#1667E8', '#0043B0'],
  ['#04805D', '#065F46'],
  ['#C2470C', '#9A3412'],
  ['#C81E63', '#9D174D'],
];
const USED = ['#64748B', '#475569'];

interface CopyProps {
  code: string;
  copied: boolean;
  onPress: () => void;
}

export const CopyCode: React.FC<CopyProps> = ({ code, copied, onPress }) => {
  const { isDark, palette } = useHomePalette();
  const green = isDark ? '#34D399' : '#047857';
  const color = copied ? green : palette.link;
  return (
    <TouchableOpacity
      style={[styles.code, { borderColor: color, backgroundColor: copied ? green + '1A' : palette.tint }]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={copied ? `Code ${code} copied` : `Copy code ${code}`}
      accessibilityLiveRegion="polite"
    >
      <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} adjustsFontSizeToFit style={[styles.codeText, { color: palette.heading }]}>
        {code}
      </Text>
      <MaterialCommunityIcons name={copied ? 'check' : 'content-copy'} size={mS(16)} color={color} />
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.copy, { color }]}>
        {copied ? 'Copied' : 'Copy'}
      </Text>
    </TouchableOpacity>
  );
};

interface TicketProps {
  offer: Offer;
  index: number;
  /** The colour behind the ticket, which shows through its notches. */
  background: string;
  /** Opens the details. Without it the ticket only has its button. */
  onOpen?: () => void;
  action?: {
    label: string;
    icon: string;
    tone: 'normal' | 'good' | 'bad';
    onPress: () => void;
    disabled?: boolean;
    accessibilityLabel: string;
  };
  /** Whether it is on this booking. Only set while booking, where every offer shown already fits the fare. */
  applied?: boolean;
}

/** A coupon with one button, for the Offers page and for booking. */
export const OfferTicket: React.FC<TicketProps> = ({ offer, index, background, onOpen, action, applied }) => {
  const used = offer.state === 'used';
  const colors = used ? USED : COLORS[index % COLORS.length];
  const buttonColor = action?.tone === 'good' ? '#047857' : action?.tone === 'bad' ? '#C81E1E' : colors[1];
  const status = applied ? 'Applied' : used ? 'Already used' : offer.when;
  const badge = applied || offer.hurry;
  const statusColor = applied ? '#047857' : offer.hurry ? '#4A2F00' : '#FFFFFF';

  const fares = applied === undefined && offer.minimumFare ? `on fares of ${formatRupees(offer.minimumFare)}+` : '';
  const terms = offer.cap ? `Up to ${offer.cap} ${fares}`.trim() : fares ? `O${fares.slice(1)}` : offer.saving;

  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.ticket}>
      <MaterialCommunityIcons
        name={offer.kind === 'percent' ? 'percent' : 'currency-inr'}
        size={104}
        color="rgba(255,255,255,0.09)"
        style={styles.mark}
      />
      <TouchableOpacity
        style={styles.details}
        onPress={onOpen}
        disabled={!onOpen}
        activeOpacity={0.75}
        accessibilityRole={onOpen ? 'button' : 'text'}
        accessibilityLabel={[`${offer.value} off`, offer.saving, offer.minimum, status].filter(Boolean).join('. ')}
        accessibilityHint={onOpen ? 'Shows how to use this offer' : undefined}
      >
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={styles.value}>
          {offer.value} off
        </Text>
        <Text maxFontSizeMultiplier={FONT_CAP} style={styles.terms}>
          {terms}
        </Text>
        <View style={[styles.status, badge && styles.badge, badge && (applied ? styles.badgeApplied : styles.badgeHurry)]}>
          <MaterialCommunityIcons name={applied || used ? 'check-circle' : 'clock-outline'} size={mS(14)} color={statusColor} />
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.statusText, { color: statusColor }]}>
            {status}
          </Text>
        </View>
      </TouchableOpacity>

      <View style={styles.seam}>
        {Array.from({ length: 24 }, (_, dash) => (
          <View key={dash} style={styles.dash} />
        ))}
      </View>

      <View style={styles.side}>
        <Text maxFontSizeMultiplier={1.1} numberOfLines={2} style={[styles.name, offer.code.length > 10 && styles.nameLong]}>
          {offer.code}
        </Text>
        {action ? (
          <TouchableOpacity
            style={[styles.button, action.disabled && styles.buttonOff]}
            onPress={action.onPress}
            disabled={action.disabled}
            hitSlop={{ top: 5, bottom: 5, left: 8, right: 8 }}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={action.accessibilityLabel}
            accessibilityLiveRegion="polite"
          >
            <MaterialCommunityIcons name={action.icon} size={mS(15)} color={buttonColor} />
            <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={[styles.buttonText, { color: buttonColor }]}>
              {action.label}
            </Text>
          </TouchableOpacity>
        ) : (
          <MaterialCommunityIcons name={used ? 'check-decagram' : 'lock-clock'} size={mS(26)} color="rgba(255,255,255,0.85)" />
        )}
      </View>

      <View style={[styles.notch, styles.notchTop, { backgroundColor: background }]} />
      <View style={[styles.notch, styles.notchFoot, { backgroundColor: background }]} />
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  ticket: { minHeight: 92, flexDirection: 'row', alignItems: 'center', marginBottom: 10, borderRadius: 20, overflow: 'hidden' },
  mark: { position: 'absolute', right: SIDE - 6, top: -6, transform: [{ rotate: '-14deg' }] },
  details: { flex: 1, alignSelf: 'stretch', justifyContent: 'center', paddingLeft: 16, paddingRight: 8, paddingVertical: 10 },
  value: { color: '#FFFFFF', fontSize: mS(23), lineHeight: mS(28), fontWeight: '800', letterSpacing: -0.6 },
  terms: { color: '#FFFFFF', fontSize: mS(13), lineHeight: mS(18) },
  status: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  statusText: { fontSize: mS(12), lineHeight: mS(17), fontWeight: '700' },
  badge: { paddingLeft: 6, paddingRight: 9, paddingVertical: 1, borderRadius: 11 },
  badgeHurry: { backgroundColor: '#FFC93C' },
  badgeApplied: { backgroundColor: '#FFFFFF' },
  seam: { position: 'absolute', top: 13, bottom: 13, right: SIDE - 1, gap: 4, overflow: 'hidden' },
  dash: { width: 2, height: 5, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.5)' },
  side: { width: SIDE, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 11 },
  name: { textAlign: 'center', color: '#FFFFFF', fontSize: mS(14), lineHeight: mS(19), fontWeight: '800', letterSpacing: 0.6 },
  nameLong: { fontSize: mS(12), lineHeight: mS(15), letterSpacing: 0.2 },
  button: {
    alignSelf: 'stretch',
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
  },
  buttonOff: { opacity: 0.6 },
  buttonText: { fontSize: mS(14), fontWeight: '800' },
  // The bites that make it read as a ticket.
  notch: { position: 'absolute', right: SIDE - NOTCH / 2, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2 },
  notchTop: { top: -NOTCH / 2 },
  notchFoot: { bottom: -NOTCH / 2 },
  code: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 14,
  },
  codeText: { flex: 1, fontSize: mS(15), fontWeight: '800', letterSpacing: 0.8 },
  copy: { fontSize: mS(14), fontWeight: '700' },
});
