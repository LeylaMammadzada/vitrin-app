import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { LoadState, NavBar, ProductImage, Screen, Text } from '@/components';
import { formatPrice } from '@/data/mock';
import { useAsync, useReloadOnFocus } from '@/hooks/useAsync';
import { shortTime } from '@/services/db';
import { fetchMyOrders, STATUS_LABEL } from '@/services/orders';
import { colors, radius } from '@/theme';

type Role = 'buyer' | 'seller';

/** Sifarişlərim: aldıqlarım və satdıqlarım */
export default function Orders() {
  const [role, setRole] = useState<Role>('buyer');
  const q = useAsync(() => fetchMyOrders(role), [role]);
  useReloadOnFocus(q.reload);
  const list = q.data ?? [];

  return (
    <Screen header={<NavBar title="Sifarişlərim" />}>
      <View style={styles.seg}>
        {(['buyer', 'seller'] as Role[]).map((r) => (
          <Pressable key={r} onPress={() => setRole(r)} style={[styles.segItem, role === r && styles.segOn]} testID={`orders-${r}`}>
            <Text variant="captionMedium" color={role === r ? colors.text.primary : colors.text.secondary}>{r === 'buyer' ? 'Aldıqlarım' : 'Satdıqlarım'}</Text>
          </Pressable>
        ))}
      </View>
      <LoadState loading={q.loading && !q.data} error={q.error} onRetry={q.reload} empty={!q.loading && !list.length}
        emptyTitle="Sifariş yoxdur" emptyText={role === 'buyer' ? 'Aldığınız məhsullar burada görünəcək.' : 'Satdığınız məhsullar burada görünəcək.'} />
      <View style={{ marginTop: 8, marginBottom: 24 }}>
        {list.map((o) => (
          <Pressable key={o.id} style={styles.row} onPress={() => router.push({ pathname: '/order/[id]', params: { id: o.id } })} testID={`order-${o.number}`}>
            <ProductImage tint={o.tint} uri={o.photoUrl} iconSize={0} style={styles.thumb} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodyMedium" numberOfLines={1}>{o.title}</Text>
              <Text variant="caption" color={colors.text.secondary}>{o.number} · {shortTime(o.createdAt)}</Text>
              <Text variant="captionMedium" color={o.status === 'disputed' ? colors.status.warning : o.status === 'completed' ? colors.brand.emerald : colors.text.primary}>{STATUS_LABEL[o.status]}</Text>
            </View>
            <Text variant="title">{formatPrice(o.total)}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: 'row', backgroundColor: colors.bg.muted, borderRadius: radius.md, padding: 4 },
  segItem: { flex: 1, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.bg.surface },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border.default },
  thumb: { width: 52, aspectRatio: 4 / 5, borderRadius: radius.sm },
});
