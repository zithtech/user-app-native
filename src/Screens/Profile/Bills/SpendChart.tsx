import React, { useState } from 'react';
import { GestureResponderEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { mS } from '../../../lib/responsive';
import { Bar } from '../../../utils/bills';
import { FONT_CAP } from '../../Auth/AuthUI';
import { formatRupees, useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';

const HEIGHT = 96;

interface SpendChartProps {
  bars: Bar[];
  /** The bar being looked at; the others step back. */
  selected?: number;
  /** Lets empty bars be chosen too. */
  pickEmpty?: boolean;
  onPick: (date: Date) => void;
}

/**
 * Bars can be thinner than a fingertip, so the whole chart takes the touch and picks the nearest.
 * The list under it says the same for screen readers.
 */
export const SpendChart: React.FC<SpendChartProps> = ({ bars, selected, pickEmpty, onPick }) => {
  const { isDark, palette } = useHomePalette();
  const [width, setWidth] = useState(0);
  const top = Math.max(...bars.map(bar => bar.amount));
  const highest = bars.findIndex(bar => bar.amount === top);
  const quiet = isDark ? '#294A80' : '#BFD6FF';

  const pick = (event: GestureResponderEvent) => {
    const touched = (event.nativeEvent.locationX / width) * bars.length - 0.5;
    const nearest = bars
      .map((bar, index) => ({ bar, away: Math.abs(index - touched) }))
      .filter(({ bar }) => (pickEmpty ? bar.date.getTime() <= Date.now() : bar.amount > 0))
      .sort((a, b) => a.away - b.away)[0];
    if (nearest) onPick(nearest.bar.date);
  };

  return (
    <Pressable
      onPress={pick}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      accessibilityLabel={
        top > 0 ? `Spending chart. Highest is ${formatRupees(top)}` : 'Spending chart. Nothing spent'
      }
    >
      <View pointerEvents="none">
        {/* Only the highest bar carries its amount; tapping a bar opens the rest. */}
        <View style={styles.topRow}>
          {top > 0 && width > 0 && (
            <Text
              maxFontSizeMultiplier={FONT_CAP}
              style={[
                styles.topText,
                { color: palette.heading, left: Math.min(Math.max(((highest + 0.5) / bars.length) * width - 45, 0), width - 90) },
                highest === 0 && styles.left,
                highest === bars.length - 1 && styles.right,
              ]}
            >
              {formatRupees(top)}
            </Text>
          )}
        </View>
        <View style={[styles.plot, { borderColor: palette.line }]}>
          {bars.map((bar, index) => (
            <View key={bar.date.getTime()} style={styles.slot}>
              {bar.amount > 0 && (
                <View
                  style={[
                    styles.bar,
                    {
                      height: Math.max((bar.amount / top) * HEIGHT, 4),
                      backgroundColor: selected === undefined || selected === index ? palette.link : quiet,
                    },
                  ]}
                />
              )}
            </View>
          ))}
        </View>
        <View style={styles.labels}>
          {bars.map((bar, index) => (
            <View key={bar.date.getTime()} style={styles.slot}>
              {!!bar.label && (
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.label,
                    { color: palette.body },
                    selected === index && [styles.labelSelected, { color: palette.link }],
                  ]}
                >
                  {bar.label}
                </Text>
              )}
            </View>
          ))}
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  topRow: { height: mS(20) },
  topText: { position: 'absolute', width: 90, textAlign: 'center', fontSize: mS(12), lineHeight: mS(17), fontWeight: '700' },
  left: { textAlign: 'left' },
  right: { textAlign: 'right' },
  plot: { height: HEIGHT, flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1 },
  slot: { flex: 1, alignItems: 'center' },
  bar: { width: '72%', maxWidth: 24, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  labels: { height: 24, flexDirection: 'row', alignItems: 'flex-end' },
  label: { width: 32, textAlign: 'center', fontSize: 12, lineHeight: 16 },
  labelSelected: { fontWeight: '800' },
});
