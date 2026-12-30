import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { mS } from '../../../lib/responsive';
import { BRAND, FONT_CAP } from '../../Auth/AuthUI';
import { useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';

/** A torn-off bill with a rupee coin. */
const BillArt = () => {
  const { isDark } = useHomePalette();
  const [glow, paper, ink] = isDark ? ['#0C2147', '#1D3C70', '#3B5C94'] : ['#E3EDFD', '#FFFFFF', '#CFE0FB'];
  return (
    <Svg width={200} height={132} viewBox="0 0 200 132">
      <Ellipse cx={100} cy={68} rx={92} ry={60} fill={glow} />
      <Path d="M64 24 Q64 14 74 14 H126 Q136 14 136 24 V114 L127 107 L118 114 L109 107 L100 114 L91 107 L82 114 L73 107 L64 114 Z" fill={paper} />
      <Rect x={76} y={28} width={30} height={7} rx={3.5} fill={BRAND} />
      <Rect x={76} y={46} width={48} height={5} rx={2.5} fill={ink} />
      <Rect x={76} y={58} width={48} height={5} rx={2.5} fill={ink} />
      <Rect x={76} y={70} width={32} height={5} rx={2.5} fill={ink} />
      <Circle cx={138} cy={86} r={23} fill={glow} />
      <Circle cx={138} cy={86} r={19} fill="#FFC93C" />
      <Path d="M131 78 H145 M131 84 H145 M131 78 Q142 78 142 84 Q142 90 131 90 L140 97" stroke="#7A4B00" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
};

interface NoBillsProps {
  title: string;
  text: string;
  action?: string;
  onAction?: () => void;
}

export const NoBills: React.FC<NoBillsProps> = ({ title, text, action, onAction }) => {
  const { palette } = useHomePalette();
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
      <BillArt />
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: palette.heading }]}>
        {title}
      </Text>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.text, { color: palette.body }]}>
        {text}
      </Text>
      {action && (
        <TouchableOpacity style={styles.button} onPress={onAction} activeOpacity={0.85} accessibilityRole="button">
          <Text maxFontSizeMultiplier={FONT_CAP} style={styles.buttonText}>
            {action}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { alignItems: 'center', marginTop: 16, paddingHorizontal: 24, paddingVertical: 22, borderWidth: 1, borderRadius: 22 },
  title: { marginTop: 14, textAlign: 'center', fontSize: mS(18), lineHeight: mS(24), fontWeight: '800', letterSpacing: -0.2 },
  text: { marginTop: 4, textAlign: 'center', fontSize: mS(14), lineHeight: mS(20) },
  button: { minHeight: 48, marginTop: 16, justifyContent: 'center', paddingHorizontal: 28, borderRadius: 24, backgroundColor: BRAND },
  buttonText: { color: '#FFFFFF', fontSize: mS(15), fontWeight: '700' },
});
