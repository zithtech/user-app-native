import React from 'react';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { VehicleType } from '../../../enums/trip.enum';

interface Shape {
  body: string;
  windows: string;
  /** Door edges. */
  doors: string;
  handles: [number, number][];
  wheels: [number, number];
  /** Left edge of the tail light and of the headlight, and how high they sit. */
  lights: [number, number, number];
  rails?: string;
}

const SEDAN: Shape = {
  body: 'M5 36C4 30 5 26 10 25L27 22.5C35 15 42 11 52 11H64C73 11 79 15 87 22.5C99 23.5 110 26 114 30C116 33 116 36 115 39C115 40.5 114 41 112 41H9C6.5 41 5.3 39 5 36Z',
  windows: 'M34 22.5C39 17.5 45 14.5 52 14.5H57V22.5ZM60.5 14.5H64C70.5 14.5 75.5 17.5 81 22.5H60.5Z',
  doors: 'M58.7 24V38M81 24C82 29 81 33 79 37',
  handles: [[49, 27], [71, 27]],
  wheels: [28, 92],
  lights: [5.5, 106, 28],
};

const SHAPES: Partial<Record<VehicleType, Shape>> = {
  [VehicleType.SEDAN]: SEDAN,
  [VehicleType.HATCHBACK]: {
    body: 'M12 36C11 28 13 22 18 17C22 12.5 27 11 34 11H58C67 11 73 15 81 22.5C94 24 104 26 108 30C110 33 110 36 109 39C109 40.5 108 41 106 41H16C13 41 12.3 39 12 36Z',
    windows: 'M21 22.5C23 17 27 14.5 34 14.5H46V22.5ZM49.5 14.5H58C64.5 14.5 69.5 17.5 75 22.5H49.5Z',
    doors: 'M47.7 24V38M75 24C76 29 75 33 73 37',
    handles: [[38, 27], [62, 27]],
    wheels: [32, 88],
    lights: [13, 100, 28],
  },
  [VehicleType.SUV]: {
    body: 'M8 36V18C8 10 11 7 18 7H62C70 7 75 10 82 19C95 20 107 22 111 27C113 30 113 35 112 39C112 40.5 111 41 109 41H12C9 41 8 39.5 8 36Z',
    windows: 'M12.5 19V16C12.5 12 14 10.5 18 10.5H29V19ZM32.5 10.5H49V19H32.5ZM52.5 10.5H62C67.5 10.5 71.5 13 76 19H52.5Z',
    doors: 'M30.7 21V29M50.7 21V38M76 21C77 27 76 32 75 37',
    handles: [[41, 24], [65, 24]],
    wheels: [29, 92],
    lights: [8.5, 103, 26],
    rails: 'M20 4.4H60M24 4.4V7M56 4.4V7',
  },
  [VehicleType.MUV]: {
    body: 'M6 36V17C6 10 9 7 16 7H60C72 7 80 11 90 21C101 22.5 110 25 113 29C115 32 114 36 114 39C114 40.5 113 41 111 41H10C7 41 6 39.5 6 36Z',
    windows: 'M10.5 20V16C10.5 12 12 10.5 16 10.5H28V20ZM31.5 10.5H49V20H31.5ZM52.5 10.5H60C69 10.5 75.5 13.5 83 20H52.5Z',
    doors: 'M29.7 22V29M50.7 22V38M83 22C84 28 82 33 79 37',
    handles: [[41, 25], [69, 25]],
    wheels: [27, 94],
    lights: [6.5, 105, 27.5],
  },
  [VehicleType.LUXURY]: {
    body: 'M3 36C2 31 4 27.5 9 26.5L28 23C38 16 46 13 56 13H64C73 13 80 16.5 88 23C101 24 113 26.5 117 31C119 34 118.5 37 118 39C118 40.5 117 41 115 41H7C4.5 41 3.3 39 3 36Z',
    windows: 'M35 23C42 18.5 48 16 56 16H60V23ZM63 16H64C71 16 76 18.5 82 23H63Z',
    doors: 'M61.5 24.5V38M82 24.5C83 29 82 33 80 37',
    handles: [[51, 27.5], [73, 27.5]],
    wheels: [27, 95],
    lights: [4, 109, 29.5],
  },
};

/** A small drawing of a kind of car, seen from the side. */
export const CarShape: React.FC<{ type: VehicleType; width: number }> = ({ type, width }) => {
  const { body, windows, doors, handles, wheels, lights, rails } = SHAPES[type] || SEDAN;
  const [tail, head, lightY] = lights;
  return (
    <Svg width={width} height={(width * 50) / 120} viewBox="0 0 120 50">
      <Defs>
        <LinearGradient id="paint" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#5BA2FF" />
          <Stop offset="0.55" stopColor="#1F78FF" />
          <Stop offset="1" stopColor="#0A4FC4" />
        </LinearGradient>
        <LinearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F1F8FF" />
          <Stop offset="1" stopColor="#A9CBF2" />
        </LinearGradient>
      </Defs>
      <Ellipse cx={60} cy={46.4} rx={52} ry={2.4} fill="#0F172A" opacity={0.16} />
      {rails && <Path d={rails} stroke="#64748B" strokeWidth={1.6} strokeLinecap="round" fill="none" />}
      <Path d={body} fill="url(#paint)" />
      <Path d={windows} fill="url(#glass)" />
      <Path d={doors} stroke="#083B94" strokeOpacity={0.45} strokeWidth={0.9} fill="none" />
      {handles.map(([x, y]) => (
        <Rect key={x} x={x} y={y} width={5.5} height={1.5} rx={0.75} fill="#DCEBFF" />
      ))}
      <Rect x={tail} y={lightY} width={4} height={4.4} rx={1.6} fill="#EF4444" />
      <Rect x={head} y={lightY} width={5.6} height={3.4} rx={1.7} fill="#FFE9A8" />
      {wheels.map(x => (
        <React.Fragment key={x}>
          <Circle cx={x} cy={38.4} r={9} fill="#1E293B" />
          <Circle cx={x} cy={38.4} r={5.4} fill="#E2E8F0" />
          <Path
            d={`M${x} 33.6V43.2M${x - 4.6} 36.9L${x + 4.6} 39.9M${x - 4.6} 39.9L${x + 4.6} 36.9`}
            stroke="#94A3B8"
            strokeWidth={1.1}
          />
          <Circle cx={x} cy={38.4} r={1.5} fill="#475569" />
        </React.Fragment>
      ))}
    </Svg>
  );
};
