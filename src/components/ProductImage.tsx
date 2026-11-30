import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { safeImageUrl } from '@/utils/imageUrl';
import { Image as ImageIcon } from 'lucide-react-native';
import { radius } from '@/theme';

/**
 * Elan şəkli. `uri` varsa real şəkil (Supabase Storage), yoxdursa iki tonlu yer tutucusu.
 */
export function ProductImage({ tint, style, iconSize = 28, uri }: { tint: [string, string]; style?: StyleProp<ViewStyle>; iconSize?: number; uri?: string }) {
  return (
    <View style={[styles.wrap, { backgroundColor: tint[1] }, style]}>
      {uri ? (
        <Image source={{ uri: safeImageUrl(uri) }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <>
          <View style={[styles.glow, { backgroundColor: tint[0] }]} />
          {iconSize ? <ImageIcon size={iconSize} color="rgba(255,255,255,0.85)" strokeWidth={1.6} /> : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', top: -40, left: -40, width: '90%', aspectRatio: 1, borderRadius: 999, opacity: 0.7 },
});
