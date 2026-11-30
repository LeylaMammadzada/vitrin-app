import { Image, StyleSheet, View } from 'react-native';
import { safeImageUrl } from '@/utils/imageUrl';
import { colors } from '@/theme';
import { FoilRing } from './FoilRing';
import { Text } from './Text';

/** Avatar: şəkil varsa şəkil, yoxdursa inisial. `gold` = blogger üçün qızılı folqa halqası. */
export function Avatar({ name, size = 44, gold, tint, uri }: { name: string; size?: number; gold?: boolean; tint?: string; uri?: string | null }) {
  const face = (s: number) => (
    <View style={[styles.base, { width: s, height: s, borderRadius: s / 2, backgroundColor: tint ?? colors.brand.goldSoft }]}>
      {uri ? <Image source={{ uri: safeImageUrl(uri) }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : (
        <Text raw variant={s > 56 ? 'h24' : 'title'} color={colors.brand.goldDeep}>{name.replace('@', '').trim()[0]?.toUpperCase()}</Text>
      )}
    </View>
  );
  if (!gold) return face(size);
  return <FoilRing size={size} stroke={size > 60 ? 3 : 2} gap={size > 60 ? 3 : 2}>{face(size - 2 * (size > 60 ? 6 : 4))}</FoilRing>;
}

const styles = StyleSheet.create({ base: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' } });
