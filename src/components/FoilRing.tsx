import { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { colors } from '@/theme';

/** Qızılı folqa halqası (blogger hekayələri, avatar). `muted` = baxılmış/adi (boz halqa). */
export function FoilRing({ size, stroke = 2.5, gap = 3, muted, children }: { size: number; stroke?: number; gap?: number; muted?: boolean; children: ReactNode }) {
  const r = (size - stroke) / 2;
  const inner = size - 2 * (stroke + gap);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="foil" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.brand.foil[0]} />
            <Stop offset="0.38" stopColor={colors.brand.foil[1]} />
            <Stop offset="0.68" stopColor={colors.brand.foil[2]} />
            <Stop offset="1" stopColor={colors.brand.foil[3]} />
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={muted ? colors.border.strong : 'url(#foil)'} strokeWidth={muted ? 1 : stroke} fill="none" />
      </Svg>
      <View style={{ width: inner, height: inner, borderRadius: inner / 2, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}
