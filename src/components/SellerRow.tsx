import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { BadgeCheck, ChevronRight } from 'lucide-react-native';
import { useAsync } from '@/hooks/useAsync';
import { getSeller } from '@/services/listings';
import { colors, radius } from '@/theme';
import { Avatar } from './Avatar';
import { Text } from './Text';

/** Satıcı sətri: `handle` = profil handle-ı və ya id-si */
export function SellerRow({ handle, fallbackName }: { handle: string; fallbackName?: string }) {
  const { data: s } = useAsync(() => getSeller(handle), [handle]);
  const name = s?.name ?? fallbackName ?? handle;
  const stats = s ? [s.rating ? `★ ${s.rating}` : null, `${s.sales} satış`, s.district].filter(Boolean).join(' · ') : 'Təsdiqlənmiş satıcı';
  return (
    <Pressable style={styles.row} disabled={!s} testID="seller-row"
      onPress={() => s && router.push({ pathname: '/store/[handle]', params: { handle: s.handle } })}>
      <Avatar name={name} gold={s?.blogger || s?.isShop} tint={s?.tint[1]} uri={s?.avatarUrl} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text raw variant="bodyMedium">{name}</Text>
          {s?.verified !== false ? <BadgeCheck size={16} color={colors.brand.emerald} strokeWidth={2} /> : null}
        </View>
        <Text variant="caption" color={colors.text.secondary}>{stats}</Text>
      </View>
      {s ? <ChevronRight size={20} color={colors.text.tertiary} strokeWidth={1.8} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
});
