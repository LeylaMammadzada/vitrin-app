import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, LoadState, NavBar, ProductGrid, ProductImage, Screen, Text } from '@/components';
import { formatPrice } from '@/data/mock';
import { useAsync } from '@/hooks/useAsync';
import { getLook } from '@/services/looks';
import { colors, radius } from '@/theme';

/** Blogger "look"-u: obrazdakı bütün məhsullar bir yerdə (FR-3.4) */
export default function LookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useAsync(() => getLook(id), [id]);
  const l = q.data;
  if (!l) return <Screen header={<NavBar title="Look" />}><LoadState loading={q.loading} error={q.error} empty={!q.loading} emptyTitle="Look tapılmadı" onRetry={q.reload} /></Screen>;
  const available = l.items.filter((p) => !p.status || p.status === 'active');
  const total = available.reduce((a, p) => a + p.price, 0);
  const first = available[0];

  return (
    <Screen header={<NavBar title={l.title} />}
      footer={first ? <Button label={`Birinci məhsulu al · ${formatPrice(first.price)}`} variant="emerald" testID="look-buy"
        onPress={() => router.push({ pathname: '/checkout/[id]', params: { id: first.id } })} /> : undefined}>
      <ProductImage tint={l.tint} uri={l.cover} iconSize={28} style={styles.cover} />
      <View style={styles.sum}>
        <Text variant="title">{l.items.length} məhsul</Text>
        <Text variant="bodyMedium" color={colors.text.secondary}>Hamısı: {formatPrice(total)}</Text>
      </View>
      <Text variant="caption" color={colors.text.secondary} style={{ marginBottom: 12 }}>
        Hər məhsul ayrıca sifarişlə alınır, pul hər biri üçün ayrıca qorunur. Satılmış məhsullar siyahıda “Satılıb” görünür.
      </Text>
      <ProductGrid products={l.items} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  cover: { width: '100%', aspectRatio: 4 / 5, borderRadius: radius.lg },
  sum: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 6 },
});
