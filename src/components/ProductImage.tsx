import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Image as ImageIcon } from 'lucide-react-native';
import { radius } from '@/theme';

/**
 * Mock şəkil yer tutucusu (Figma-dakı kimi yumşaq qradiyent əvəzinə iki tonlu fon).
 * Backend qoşulanda expo-image ilə real şəkil gələcək.
 */
export function ProductImage({ tint, style, iconSize = 28 }: { tint: [string, string]; style?: StyleProp<ViewStyle>; iconSize?: number }) {
  return (
    <View style={[styles.wrap, { backgroundColor: tint[1] }, style]}>
      <View style={[styles.glow, { backgroundColor: tint[0] }]} />
      <ImageIcon size={iconSize} color="rgba(255,255,255,0.85)" strokeWidth={1.6} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', top: -40, left: -40, width: '90%', aspectRatio: 1, borderRadius: 999, opacity: 0.7 },
});
