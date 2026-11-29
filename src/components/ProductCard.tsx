import { Pressable, StyleSheet, View } from 'react-native';
import { BadgeCheck, Heart } from 'lucide-react-native';
import { colors } from '@/theme';
import type { Product } from '@/data/mock';
import { formatPrice } from '@/data/mock';
import { toggleFavorite, useFavoriteIds } from '@/services/favorites';
import { ProductImage } from './ProductImage';
import { Text } from './Text';
import { t } from '@/i18n';

export function ProductCard({ product, onPress }: { product: Product; onPress?: () => void }) {
  const liked = useFavoriteIds().has(product.id);
  return (
    <Pressable style={styles.card} onPress={onPress} accessibilityRole="button" accessibilityLabel={product.title}>
      <View>
        <ProductImage tint={product.tint} uri={product.photoUrls?.[0]} style={styles.image} />
        <Pressable style={styles.heart} hitSlop={8} accessibilityLabel={t('Seçilmişlərə əlavə et')} onPress={() => { toggleFavorite(product.id).catch((e) => console.warn('favorite', e)); }}>
          <Heart size={18} strokeWidth={1.8} color={liked ? colors.status.danger : colors.text.primary} fill={liked ? colors.status.danger : 'transparent'} />
        </Pressable>
        {product.isNew ? (
          <View style={styles.newTag}><Text variant="micro" color={colors.text.inverse}>Yeni</Text></View>
        ) : null}
      </View>
      <Text variant="caption" color={colors.text.secondary} numberOfLines={1} style={{ marginTop: 8 }}>{product.title}</Text>
      <Text variant="title">{formatPrice(product.price)}</Text>
      <View style={styles.seller}>
        <Text variant="caption" color={colors.text.tertiary} numberOfLines={1} style={{ flexShrink: 1 }}>{product.sellerName ?? product.seller}</Text>
        {product.sellerVerified ? <BadgeCheck size={14} color={colors.brand.emerald} strokeWidth={2} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1 },
  image: { width: '100%', aspectRatio: 4 / 5 },
  heart: { position: 'absolute', top: 10, right: 10, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.bg.surface, alignItems: 'center', justifyContent: 'center' },
  newTag: { position: 'absolute', left: 10, top: 10, backgroundColor: colors.brand.ink, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  seller: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
});
