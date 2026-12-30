import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS, SCREEN_HEIGHT } from '../../lib/responsive';
import { formatMinutes } from '../../utils/booking';
import { fareRange } from '../../utils/tripFare';
import { FONT_CAP, PrimaryButton } from '../Auth/AuthUI';
import { formatRupees, useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';
import { Sheet } from '../NavBarMenu/ProfileScreen/ProfileSheets';
import { COMPARISON_ROWS, DRIVER_CATEGORIES_METADATA, DriverCategoryKey } from './driverCategories';
import type { FareOption } from './DriverSelectionPage';

const CANCELLING = [
  'Free before a driver accepts.',
  'A fee may apply once a driver is assigned and on the way, for their time and fuel.',
  'Free if the driver is much later than the time shown.',
  'Cancelling often can limit your account for a while.',
];

const Point: React.FC<{ icon: string; color: string; children: string }> = ({ icon, color, children }) => {
  const { palette } = useHomePalette();
  return (
    <View style={styles.point}>
      <MaterialCommunityIcons name={icon} size={mS(20)} color={color} />
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.pointText, { color: palette.heading }]}>
        {children}
      </Text>
    </View>
  );
};

const Heading: React.FC<{ children: string }> = ({ children }) => {
  const { palette } = useHomePalette();
  return (
    <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.heading, { color: palette.heading }]}>
      {children}
    </Text>
  );
};

interface FareSheetProps {
  option: FareOption;
  tip: number;
  discount: number;
  total: number;
  /** The total if every hour booked is used. */
  fullTotal?: number;
  rideType?: string;
  packageHours?: number;
  onClose: () => void;
}

/** What the fare is made of, how it can change, and what cancelling costs. */
export const FareSheet: React.FC<FareSheetProps> = ({ option, tip, discount, total, fullTotal, rideType, packageHours, onClose }) => {
  const { isDark, palette } = useHomePalette();
  const { timeBased } = option;
  const rows: [string, number][] = timeBased
    ? [
        [`Driving, about ${formatMinutes(timeBased.minutes)}`, timeBased.ride],
        ...(timeBased.pickup > 0 ? [['Driver pickup', timeBased.pickup] as [string, number]] : []),
        ...(timeBased.taxes.length
          ? timeBased.taxes.map(tax => [tax.name.includes('%') ? tax.name : `${tax.name} (${tax.percent}%)`, tax.amount] as [string, number])
          : [['Taxes', timeBased.tax] as [string, number]]),
      ]
    : [
        ['Fare', option.Price],
        ['Driver allowance', option.allowance],
      ];
  if (tip) rows.push(['Tip', tip]);
  if (discount) rows.push(['Coupon', -discount]);
  const green = isDark ? '#34D399' : '#047857';

  return (
    <Sheet title="How your fare works" onClose={onClose}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
          {rows.map(([label, amount]) => (
            <View key={label} style={styles.row}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.rowLabel, { color: palette.body }]}>
                {label}
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.rowAmount, { color: amount < 0 ? green : palette.heading }]}>
                {amount < 0 ? `−${formatRupees(-amount)}` : formatRupees(amount)}
              </Text>
            </View>
          ))}
          <View style={[styles.row, styles.total, { borderColor: palette.line }]}>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.rowLabel, styles.bold, { color: palette.heading }]}>
              Estimated fare
            </Text>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.totalAmount, { color: palette.heading }]}>
              {fareRange(total, fullTotal)}
            </Text>
          </View>
        </View>

        <Heading>What can change it</Heading>
        {timeBased ? (
          <>
            <Point icon="clock-outline" color={palette.link}>{`You pay ${formatRupees(timeBased.perHour)} an hour plus taxes, by the minute, for the real ride time. Waiting counts too.`}</Point>
            {fullTotal !== undefined && (
              <Point icon="calculator-variant-outline" color={palette.link}>
                {`The lower price is for driving only. The higher price is if you use all ${formatMinutes((packageHours || 0) * 60)} you booked. Going past that costs more.`}
              </Point>
            )}
            {!timeBased.pickup && (
              <Point icon="map-marker-account-outline" color={palette.link}>
                A charge for the driver’s trip to you is added once a driver is found. It depends on how far away they are.
              </Point>
            )}
            {timeBased.dayHalt > 0 && (
              <Point icon="weather-night" color={palette.link}>
                {`Each day halt is ${formatRupees(timeBased.dayHalt)}. The ride timer pauses during a halt.`}
              </Point>
            )}
          </>
        ) : (
          <>
            {!!packageHours && (
              <Point icon="clock-outline" color={palette.link}>
                {`Going past ${packageHours} hours costs ₹60 for each extra hour.`}
              </Point>
            )}
            <Point icon="calculator-variant-outline" color={palette.link}>
              The final fare follows the real time used and the driver’s return distance.
            </Point>
            <Point icon="steering" color={palette.link}>
              The driver allowance covers the driver’s own travel back.
            </Point>
          </>
        )}
        {rideType === 'OUTSTATION_ROUND_TRIP' && (
          <Point icon="silverware-fork-knife" color={palette.link}>
            On trips of more than a day, please give the driver food and a place to stay.
          </Point>
        )}

        <Heading>If you cancel</Heading>
        {CANCELLING.map((text, index) => (
          <Point key={text} icon={index % 2 ? 'alert-circle-outline' : 'check-circle-outline'} color={index % 2 ? palette.warning : green}>
            {text}
          </Point>
        ))}
      </ScrollView>
      <PrimaryButton title="Got it" onPress={onClose} />
    </Sheet>
  );
};

interface CompareSheetProps {
  shown: DriverCategoryKey;
  onShow: (key: DriverCategoryKey) => void;
  /** The fare for the kind being shown, if this trip has one. */
  option?: FareOption;
  onChoose: (option: FareOption) => void;
  onClose: () => void;
}

export const CompareSheet: React.FC<CompareSheetProps> = ({ shown, onShow, option, onChoose, onClose }) => {
  const { isDark, palette } = useHomePalette();
  const kind = DRIVER_CATEGORIES_METADATA[shown];
  const green = isDark ? '#34D399' : '#047857';
  return (
    <Sheet title="Compare drivers" onClose={onClose}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {Object.values(DRIVER_CATEGORIES_METADATA).map(item => {
          const selected = item.key === shown;
          return (
            <TouchableOpacity
              key={item.key}
              style={[
                styles.tab,
                { backgroundColor: palette.surface, borderColor: palette.line },
                selected && { backgroundColor: item.badgeTextColor, borderColor: item.badgeTextColor },
              ]}
              onPress={() => onShow(item.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
            >
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.tabText, { color: palette.heading }, selected && styles.white]}>
                {item.displayName}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.about, { color: palette.body }]}>
          {kind.shortDescription}
        </Text>
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
          {COMPARISON_ROWS.map(({ feature, icon, ...values }) => (
            <View key={feature} style={styles.fact}>
              <MaterialCommunityIcons name={icon} size={mS(20)} color={palette.link} />
              <View style={styles.flex}>
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.factLabel, { color: palette.body }]}>
                  {feature}
                </Text>
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.factValue, { color: palette.heading }]}>
                  {values[shown]}
                </Text>
              </View>
            </View>
          ))}
        </View>
        <Heading>What you get</Heading>
        {kind.benefits.map(text => (
          <Point key={text} icon="check-circle-outline" color={green}>
            {text}
          </Point>
        ))}
        <Heading>Who can drive</Heading>
        {kind.eligibility.map(text => (
          <Point key={text} icon="shield-check-outline" color={palette.link}>
            {text}
          </Point>
        ))}
      </ScrollView>
      <PrimaryButton
        title={option ? `Choose ${kind.displayName}` : 'Not available for this trip'}
        onPress={() => option && onChoose(option)}
        disabled={!option}
      />
    </Sheet>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  white: { color: '#FFFFFF' },
  bold: { fontWeight: '700' },
  scroll: { flexGrow: 0, maxHeight: SCREEN_HEIGHT * 0.6, marginBottom: 14 },
  card: { paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderRadius: 20 },
  row: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowLabel: { flex: 1, fontSize: mS(14), lineHeight: mS(20) },
  rowAmount: { fontSize: mS(14), lineHeight: mS(20), fontWeight: '600' },
  total: { minHeight: 50, marginTop: 4, borderTopWidth: 1 },
  totalAmount: { fontSize: mS(20), lineHeight: mS(26), fontWeight: '800' },
  heading: { marginTop: 18, marginBottom: 6, fontSize: mS(16), lineHeight: mS(22), fontWeight: '700' },
  point: { flexDirection: 'row', gap: 10, paddingVertical: 6 },
  pointText: { flex: 1, fontSize: mS(14), lineHeight: mS(20) },
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 16 },
  tabText: { fontSize: mS(14), lineHeight: mS(19), fontWeight: '700' },
  about: { marginBottom: 12, fontSize: mS(14), lineHeight: mS(20) },
  fact: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 },
  factLabel: { fontSize: mS(12), lineHeight: mS(16) },
  factValue: { fontSize: mS(14), lineHeight: mS(19), fontWeight: '600' },
});
