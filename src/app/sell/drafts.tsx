import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { LoadState, NavBar, ProductImage, Screen, Text } from '@/components';
import { formatPrice } from '@/data/mock';
import { useAsync, useReloadOnFocus } from '@/hooks/useAsync';
import { deleteDraft, fetchDrafts } from '@/services/listings';
import { colors, radius } from '@/theme';
import { t } from '@/i18n';

/** "Dərcə hazır": Instagram-dan idxal olunmuş qaralamalar (US-07) */
export default function DraftsScreen() {
  const q = useAsync(() => fetchDrafts(), []);
  useReloadOnFocus(q.reload);
  const [busy, setBusy] = useState<string | null>(null);
  const list = q.data ?? [];

  async function remove(id: string) {
    setBusy(id);
    try { await deleteDraft(id); await q.reload(); } finally { setBusy(null); }
  }

  return (
    <Screen header={<NavBar title="Dərcə hazır" />}>
      <Text variant="caption" color={colors.text.secondary} style={{ marginBottom: 12 }}>
        AI hər postdan qaralama hazırladı. Hər birini açın, qiyməti təsdiqləyin və dərc edin.
      </Text>
      <LoadState loading={q.loading && !q.data} error={q.error} onRetry={q.reload} empty={!q.loading && !list.length}
        emptyTitle="Qaralama yoxdur" emptyText="Instagram-dan post seçəndə burada görünəcək." />
      <View style={{ gap: 10, marginBottom: 24 }}>
        {list.map((p) => (
          <Pressable key={p.id} style={styles.row} onPress={() => router.push({ pathname: '/sell/draft', params: { id: p.id } })} testID={`draft-${p.id}`}>
            <ProductImage tint={p.tint} uri={p.photoUrls?.[0]} iconSize={0} style={styles.thumb} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodyMedium" numberOfLines={2}>{p.title}</Text>
              <Text variant="caption" color={colors.status.warning}>Təklif: {formatPrice(p.price)} · təsdiqlənməyib</Text>
            </View>
            <Pressable onPress={() => remove(p.id)} hitSlop={8} accessibilityLabel={t('Qaralamanı sil')} disabled={busy === p.id}>
              <Trash2 size={18} color={colors.text.tertiary} strokeWidth={1.8} />
            </Pressable>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 12, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  thumb: { width: 56, aspectRatio: 4 / 5, borderRadius: radius.sm },
});
