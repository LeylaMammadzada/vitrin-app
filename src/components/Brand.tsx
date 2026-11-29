import { Image, ImageStyle, StyleProp } from 'react-native';

const WORDMARK = { ink: require('../../assets/brand/wordmark-ink.png'), ivory: require('../../assets/brand/wordmark-ivory.png') };
const SYMBOL = require('../../assets/brand/symbol.png');

/** VITRIN söz nişanı (brend faylı). ink = açıq fonda, ivory = tünd fonda (BAKU ilə). */
export function Wordmark({ height = 22, tone = 'ink', style }: { height?: number; tone?: 'ink' | 'ivory'; style?: StyleProp<ImageStyle> }) {
  const ratio = tone === 'ink' ? 917 / 240 : 917 / 318;
  return <Image source={WORDMARK[tone]} style={[{ height, width: height * ratio }, style]} resizeMode="contain" accessibilityLabel="Vitrin" />;
}

/** App simvolu: tağ + podium + V */
export function BrandSymbol({ size = 96, style }: { size?: number; style?: StyleProp<ImageStyle> }) {
  return <Image source={SYMBOL} style={[{ width: size, height: size * (740 / 720) }, style]} resizeMode="contain" />;
}
