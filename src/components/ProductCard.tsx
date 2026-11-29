import { Pressable, StyleSheet, View } from 'react-native';
import { BadgeCheck, Heart } from 'lucide-react-native';
import { colors, radius } from '@/theme';
import type { Product } from '@/data/mock';
import { formatPrice } from '@/data/mock';
import { toggleFavorite, useFavoriteIds } from '@/services/favorites';
import { Avatar } from './Avatar';
import { ProductImage } from './ProductImage';
import { Text } from './Text';
import { t } from '@/i18n';

export function ProductCard({ product, onPress }: { product: Product; onPress?: () => void }) {
  const liked = useFavoriteIds().has(product.id);
  const seller = product.sellerName ?? product.seller;
  return (
    <Pressable testID={`product-${product.id}`} style={styles.card} onPress={onPress} accessibilityRole="button" accessibilityLabel={product.title}>
      <View>
        <ProductImage tint={product.tint} uri={product.photoUrls?.[0]} style={styles.image} />
        <Pressable style={styles.heart} hitSlop={8} accessibilityLabel={t('Seçilmişlərə əlavə et')} onPress={() => { toggleFavorite(product.id).catch((e) => console.warn('favorite', e)); }}>
          <Heart size={17} strokeWidth={1.7} color={liked ? colors.status.danger : colors.text.primary} fill={liked ? colors.status.danger : 'transparent'} />
        </Pressable>
        {product.isShop ? (
          <View style={[styles.tag, styles.tagShop]}><Text variant="micro" color={colors.brand.ink}>Yeni</Text></View>
        ) : product.isNew ? (
          <View style={styles.tag}><Text variant="micro" color={colors.brand.ivory}>Etiketli</Text></View>
        ) : null}
      </View>
      <View style={styles.seller}>
        <Avatar name={seller} uri={product.sellerAvatar} size={18} />
        <Text raw variant="micro" color={colors.text.secondary} numberOfLines={1} style={{ flexShrink: 1 }}>{seller}</Text>
        {product.sellerVerified ? <BadgeCheck size={13} color={colors.brand.emerald} strokeWidth={2} /> : null}
      </View>
      <Text raw variant="caption" numberOfLines={1} style={{ marginTop: 3 }}>{product.title}</Text>
      <Text raw variant="title" style={{ marginTop: 1 }}>{formatPrice(product.price)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1 },
  image: { width: '100%', aspectRatio: 4 / 5, borderRadius: radius.lg },
  heart: { position: 'absolute', top: 10, right: 10, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(247,243,236,0.92)', alignItems: 'center', justifyContent: 'center' },
  tag: { position: 'absolute', left: 10, top: 10, backgroundColor: colors.brand.ink, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  tagShop: { backgroundColor: colors.brand.foil[0] },
  seller: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 9 },
});
