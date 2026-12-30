import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type DriverLevel = 'Basic' | 'Elite' | 'Premium';

const UNIFORMS: Record<DriverLevel, { cap?: string; band: string; coat: string; tie?: string; suit?: boolean }> = {
  Basic: { band: '#FFFFFF', coat: '#3B82F6' },
  Elite: { cap: '#1E3A8A', band: '#FFC93C', coat: '#1E3A8A', tie: '#FFC93C' },
  Premium: { cap: '#111827', band: '#D4A72C', coat: '#111827', tie: '#7F1D1D', suit: true },
};

/** Head and shoulders, dressed for the level: shirt, uniform or chauffeur's suit. */
export const DriverPortrait: React.FC<{ level: DriverLevel; size: number }> = ({ level, size }) => {
  const { cap, band, coat, tie, suit } = UNIFORMS[level];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d="M10 100 Q12 76 36 71 L64 71 Q88 76 90 100 Z" fill={coat} />
      <Path d="M41 58 H59 V72 Q50 82 41 72 Z" fill="#A86F47" />
      {/* Collar and shirt front */}
      <Path d={suit ? 'M36 71 L50 100 L64 71 L57 68 L50 77 L43 68 Z' : 'M38 71 L50 84 L62 71 L57 67 L50 76 L43 67 Z'} fill="#FFFFFF" />
      {tie && <Path d="M46.5 77 H53.5 L52 82 L55 97 L50 100 L45 97 L48 82 Z" fill={tie} />}
      <Circle cx={31} cy={44} r={4.5} fill="#A86F47" />
      <Circle cx={69} cy={44} r={4.5} fill="#A86F47" />
      <Path d="M32 38 Q32 25 50 25 Q68 25 68 38 V46 Q68 65 50 65 Q32 65 32 46 Z" fill="#C68A5E" />
      {cap ? (
        <>
          <Path d="M31 40 V32 H69 V40 Q50 34 31 40 Z" fill="#20130C" />
          <Path d="M25 23 Q26 10 50 10 Q74 10 75 23 L69 29 H31 Z" fill={cap} />
          <Rect x={31} y={27} width={38} height={6} fill={band} />
          <Path d="M30 33 H70 Q68 40 50 39 Q32 40 30 33 Z" fill="#0B1220" />
          <Circle cx={50} cy={20} r={3.4} fill={band} />
        </>
      ) : (
        <Path d="M31 42 Q28 18 50 17 Q72 18 69 42 Q67 33 60 31 Q46 34 38 30 Q32 34 31 42 Z" fill="#20130C" />
      )}
      <Circle cx={43} cy={46} r={2} fill="#20130C" />
      <Circle cx={57} cy={46} r={2} fill="#20130C" />
      <Path d="M43 54 Q50 60 57 54" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" fill="none" />
    </Svg>
  );
};

/** A wrapped gift with a rupee coin. */
export const GiftArt: React.FC<{ size: number }> = ({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 64 64">
    <Path d="M31 20 C20 20 15 14 18 9 C22 4 30 10 31 20 Z" fill="none" stroke="#0050D0" strokeWidth={4} strokeLinejoin="round" />
    <Path d="M31 20 C42 20 47 14 44 9 C40 4 32 10 31 20 Z" fill="none" stroke="#0050D0" strokeWidth={4} strokeLinejoin="round" />
    <Rect x={11} y={29} width={40} height={28} rx={4} fill="#2F80FF" />
    <Rect x={7} y={20} width={48} height={11} rx={3} fill="#0066FF" />
    <Rect x={27} y={20} width={8} height={37} fill="#FFC93C" />
    <Circle cx={52} cy={48} r={10} fill="#F59E0B" />
    <Circle cx={52} cy={48} r={7} fill="#FFC93C" />
    <Path d="M49 45 H55 M49 48 H55 M50 45 Q55 46.5 50 48 L54 52" stroke="#92500A" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </Svg>
);
