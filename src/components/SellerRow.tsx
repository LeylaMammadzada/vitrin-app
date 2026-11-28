import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { BadgeCheck, ChevronRight } from 'lucide-react-native';
import { findSeller } from '@/data/mock';
import { colors, radius } from '@/theme';
import { Avatar } from './Avatar';
import { Text } from './Text';

export function SellerRow({ handle }: { handle: string }) {
  const s = findSeller(handle);
  const name = s?.name ?? handle;
  return (
    <Pressable style={styles.row} disabled={!s} testID="seller-row"
      onPress={() => s && router.push({ pathname: '/store/[handle]', params: { handle: s.handle } })}>
      <Avatar name={name} gold={s?.blogger} tint={s?.tint[1]} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text variant="bodyMedium">{name}</Text>
          <BadgeCheck size={16} color={colors.brand.emerald} strokeWidth={2} />
        </View>
        <Text variant="caption" color={colors.text.secondary}>
          {s ? `★ ${s.rating} · ${s.sales} satış · ${s.district}` : 'Təsdiqlənmiş satıcı'}
        </Text>
      </View>
      {s ? <ChevronRight size={20} color={colors.text.tertiary} strokeWidth={1.8} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
});
