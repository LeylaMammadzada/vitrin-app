import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AtSign, Check } from 'lucide-react-native';
import { Button, InfoBox, LoadState, NavBar, ProductImage, Screen, Text } from '@/components';
import { useAsync } from '@/hooks/useAsync';
import { track } from '@/services/analytics';
import { connectInstagram, fetchInstagramPosts, importInstagramPosts, instagramStatus, type IgPost } from '@/services/instagram';
import { colors, radius } from '@/theme';

const MAX = 10;
const tints: [string, string][] = [['#E9D3B5', '#F3ECE3'], ['#B9D3C4', '#EEF2EE'], ['#E8C3C6', '#F6EDEC'], ['#B7C3DD', '#EEEFF3'], ['#D6CFC6', '#F2EFEA']];
const demoPosts: IgPost[] = Array.from({ length: 12 }, (_, i) => ({ id: `ig${i}`, caption: '', photos: 1, imported: false }));

/**
 * 20 · Instagram idxalı (FR-2.8, US-07).
 * Real rejim: Business/Creator hesabı qoşulur, son 50 post görünür, seçilənlərdən AI qaralama yaradır.
 * Açarlar serverdə yoxdursa demo rejim (nümunə postlar + mock AI).
 */
export default function InstagramImport() {
  const st = useAsync(() => instagramStatus(), []);
  const live = st.data?.mode === 'live';
  const connected = !!st.data?.connected;
  const posts = useAsync(async () => (live && connected ? fetchInstagramPosts() : demoPosts), [live, connected]);
  const [picked, setSelected] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const selected = picked ?? (live ? [] : ['ig0', 'ig2', 'ig5', 'ig7']);

  const toggle = (id: string) => setSelected((cur) => { const s = cur ?? selected; return (s.includes(id) ? s.filter((x) => x !== id) : s.length >= MAX ? s : [...s, id]); });

  async function connect() {
    setBusy(true); setErr(null);
    try { await connectInstagram(); track('instagram_connected'); await st.reload(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Qoşulmadı'); } finally { setBusy(false); }
  }

  async function runImport() {
    if (!live) { router.replace({ pathname: '/sell/processing', params: { kind: 'clothing' } }); return; }
    setBusy(true); setErr(null);
    try {
      const res = await importInstagramPosts(selected);
      const ok = res.filter((r) => r.listingId).length;
      track('instagram_imported', { selected: selected.length, ok });
      if (!ok) { setErr('Heç bir qaralama yaranmadı. Postlarda məhsul şəkli olduğundan əmin olun.'); return; }
      router.replace('/sell/drafts');
    } catch (e) { setErr(e instanceof Error ? e.message : 'İdxal alınmadı'); } finally { setBusy(false); }
  }

  if (st.loading) return <Screen header={<NavBar title="Instagram idxalı" />}><LoadState loading /></Screen>;

  if (live && !connected) {
    return (
      <Screen header={<NavBar title="Instagram idxalı" />}
        footer={<>
          {err ? <Text variant="caption" color={colors.status.danger}>{err}</Text> : null}
          <Button label="Instagram-ı qoş" onPress={connect} loading={busy} testID="ig-connect" />
        </>}>
        <View style={[styles.account, { marginTop: 8 }]}>
          <View style={styles.igIcon}><AtSign size={20} color={colors.text.inverse} strokeWidth={2} /></View>
          <Text variant="bodyMedium" style={{ flex: 1 }}>Postlarınızı bir kliklə elana çevirin</Text>
        </View>
        <View style={{ marginTop: 16, gap: 12 }}>
          <InfoBox>Hesab Instagram Business və ya Creator olmalıdır (Ayarlar › Hesab növü). Biz yalnız postlarınızı oxuyuruq, heç nə paylaşmırıq.</InfoBox>
        </View>
      </Screen>
    );
  }

  const list = posts.data ?? [];
  return (
    <Screen header={<NavBar title="Instagram idxalı" />}
      footer={<>
        {err ? <Text variant="caption" color={colors.status.danger}>{err}</Text> : null}
        <Button label={busy ? 'AI qaralamalar hazırlayır…' : `${selected.length} elan qaralaması yarat`} disabled={!selected.length} loading={busy}
          testID="ig-import" onPress={runImport} />
      </>}>
      <View style={styles.account}>
        <View style={styles.igIcon}><AtSign size={20} color={colors.text.inverse} strokeWidth={2} /></View>
        <View style={{ flex: 1 }}>
          <Text variant="bodyMedium">@{st.data?.username ?? 'aysel.style'} qoşulub</Text>
          <Text variant="caption" color={colors.text.secondary}>{live ? `${list.length} şəkilli post` : 'Demo: nümunə postlar'}</Text>
        </View>
      </View>

      <View style={styles.head}>
        <Text variant="title">Satmaq istədiyiniz postlar</Text>
        <Text variant="captionMedium" color={colors.brand.emerald}>{selected.length}/{MAX} seçilib</Text>
      </View>

      <LoadState loading={posts.loading && !posts.data} error={posts.error} onRetry={posts.reload} empty={!posts.loading && !list.length} emptyTitle="Şəkilli post tapılmadı" />
      <View style={styles.grid}>
        {list.map((p, i) => {
          const on = selected.includes(p.id);
          return (
            <Pressable key={p.id} onPress={() => !p.imported && toggle(p.id)} style={styles.cell} accessibilityRole="checkbox"
              accessibilityState={{ checked: on, disabled: p.imported }} testID={`ig-post-${i}`}>
              <ProductImage tint={tints[i % tints.length]} uri={p.thumb} iconSize={18} style={[styles.img, (on || p.imported) && styles.imgOn]} />
              {p.imported ? <View style={styles.done}><Text variant="micro" color={colors.text.inverse}>idxal olunub</Text></View>
                : <View style={[styles.check, on && styles.checkOn]}>{on ? <Check size={12} color={colors.text.inverse} strokeWidth={3} /> : null}</View>}
            </Pressable>
          );
        })}
      </View>
      <Text variant="caption" color={colors.text.secondary} style={{ marginTop: 12, marginBottom: 12 }}>
        AI hər postdan ayrıca elan qaralaması düzəldəcək (fon təmizlənir, mətndən ölçü və qiymət götürülür). Qiyməti təsdiqləmədən heç nə dərc olunmur.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  account: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  igIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#C13584', alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  cell: { width: '32%', aspectRatio: 1 },
  img: { width: '100%', height: '100%', borderRadius: 4 },
  imgOn: { opacity: 0.75 },
  check: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.text.inverse, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.brand.emerald, borderColor: colors.brand.emerald },
  done: { position: 'absolute', left: 4, bottom: 4, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.55)' },
});
