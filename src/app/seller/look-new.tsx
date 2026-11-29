import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { Button, Field, LoadState, NavBar, ProductImage, Screen, Text } from '@/components';
import { formatPrice } from '@/data/mock';
import { useAsync } from '@/hooks/useAsync';
import { fetchMyListings } from '@/services/listings';
import { createLook } from '@/services/looks';
import { colors, radius } from '@/theme';
import { t } from '@/i18n';

/** Blogger: look yaratmaq — 2–6 aktiv elan bir obrazda (FR-3.4) */
export default function NewLook() {
  const q = useAsync(() => fetchMyListings(), []);
  const list = (q.data ?? []).filter((p) => p.status === 'active');
  const [title, setTitle] = useState('');
  const [sel, setSel] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 6 ? s : [...s, id]));

  async function save() {
    setBusy(true); setErr(null);
    try { const id = await createLook(title, sel); router.replace({ pathname: '/look/[id]', params: { id } }); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Alınmadı'); } finally { setBusy(false); }
  }

  return (
    <Screen header={<NavBar title="Yeni look" />}
      footer={<>
        {err ? <Text variant="caption" color={colors.status.danger}>{err}</Text> : null}
        <Button label={`Look-u paylaş (${sel.length} məhsul)`} onPress={save} loading={busy} disabled={sel.length < 2 || title.trim().length < 2} testID="look-save" />
      </>}>
      <Field label="Look-un adı" value={title} onChangeText={setTitle} placeholder={t('Məs: Yay ofis obrazı')} testID="look-title" />
      <Text variant="title" style={{ marginTop: 20, marginBottom: 10 }}>Məhsullar (2–6)</Text>
      <LoadState loading={q.loading && !q.data} error={q.error} empty={!q.loading && list.length < 2} emptyTitle="Ən az 2 aktiv elan lazımdır" />
      <View style={{ gap: 8, marginBottom: 24 }}>
        {list.map((p) => {
          const on = sel.includes(p.id);
          return (
            <Pressable key={p.id} onPress={() => toggle(p.id)} style={[styles.row, on && styles.rowOn]} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
              <ProductImage tint={p.tint} uri={p.photoUrls?.[0]} iconSize={0} style={styles.thumb} />
              <View style={{ flex: 1 }}><Text variant="bodyMedium" numberOfLines={1}>{p.title}</Text><Text variant="caption" color={colors.text.secondary}>{formatPrice(p.price)}</Text></View>
              <View style={[styles.check, on && styles.checkOn]}>{on ? <Check size={12} color={colors.text.inverse} strokeWidth={3} /> : null}</View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border.default, backgroundColor: colors.bg.surface },
  rowOn: { borderColor: colors.brand.emerald },
  thumb: { width: 44, aspectRatio: 4 / 5, borderRadius: radius.sm },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border.strong, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.brand.emerald, borderColor: colors.brand.emerald },
});
