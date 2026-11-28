import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AtSign, ChevronLeft, Star } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Badge, Button, IconButton, LoadState, ProductGrid, ProductImage, Screen, Text } from '@/components';
import { useAsync } from '@/hooks/useAsync';
import { LIVE } from '@/services/db';
import { fetchSellerListings, getSeller } from '@/services/listings';
import { colors, radius, screenPadding } from '@/theme';

type Tab = 'wardrobe' | 'sold' | 'reviews';

const reviews = [
  { who: 'Günel', text: 'Pencək şəkildəki kimidir, çatdırılma sürətli oldu.', stars: 5 },
  { who: 'Səbinə', text: 'Ölçü məsləhəti çox kömək etdi. Təşəkkürlər!', stars: 5 },
  { who: 'Nərmin', text: 'Hər şey qaydasındadır.', stars: 4 },
];

/** 11 · Blogger mağazası */
export default function StoreScreen() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const sq = useAsync(() => getSeller(handle), [handle]);
  const s = sq.data;
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('wardrobe');
  const [following, setFollowing] = useState(false);
  const sellerKey = LIVE ? s?.id : s?.handle;
  const lq = useAsync(async () => (sellerKey ? fetchSellerListings(sellerKey) : []), [sellerKey]);
  const soldQ = useAsync(async () => (sellerKey && tab === 'sold' ? fetchSellerListings(sellerKey, { sold: true }) : []), [sellerKey, tab]);
  const list = lq.data ?? [];

  if (sq.loading || sq.error) return <Screen><LoadState loading={sq.loading} error={sq.error} onRetry={sq.reload} /></Screen>;
  if (!s) return <Screen><Text style={{ marginTop: 40 }}>Mağaza tapılmadı</Text></Screen>;

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: 'wardrobe', label: 'Qarderob', count: list.length },
    { id: 'sold', label: 'Satılıb', count: s.sales },
    { id: 'reviews', label: 'Rəylər', count: LIVE ? 0 : Math.round(s.sales * 0.86) },
  ];

  return (
    <Screen edges={['bottom']} padded={false}>
      <View>
        <ProductImage tint={s.tint} uri={list[0]?.photoUrls?.[0]} iconSize={0} style={styles.cover} />
        <View style={[styles.back, { top: insets.top + 8 }]}>
          <IconButton label="Geri" onPress={() => router.back()}><ChevronLeft size={22} color={colors.text.primary} strokeWidth={1.8} /></IconButton>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.avatarWrap}><Avatar name={s.name} size={88} gold tint={s.tint[1]} /></View>
        <Text variant="h24" style={{ marginTop: 10 }}>{s.name}</Text>
        <View style={styles.badges}><Badge kind="verified" />{s.blogger ? <Badge kind="blogger" /> : null}</View>
        <View style={styles.ig}>
          <AtSign size={14} color={colors.text.secondary} strokeWidth={1.8} />
          <Text variant="caption" color={colors.text.secondary}>{s.instagram ?? '—'}{s.followers ? ` · ${s.followers} izləyici` : ''}</Text>
        </View>
        {s.bio ? <Text variant="body" color={colors.text.secondary} style={{ marginTop: 10 }}>{s.bio}</Text> : null}

        <View style={styles.stats}>
          {[
            [String(s.sales), 'satış'],
            [s.rating ? `${s.rating} ★` : '—', 'reytinq'],
            [s.replyTime, 'cavab'],
          ].map(([v, l], i) => (
            <View key={l} style={[styles.stat, i > 0 && styles.statBorder]}>
              <Text variant="title">{v}</Text>
              <Text variant="caption" color={colors.text.secondary}>{l}</Text>
            </View>
          ))}
        </View>

        <View style={styles.cta}>
          <View style={{ flex: 1 }}><Button label={following ? 'İzlənilir' : 'İzlə'} variant={following ? 'secondary' : 'primary'} onPress={() => setFollowing((f) => !f)} testID="follow" /></View>
          <View style={{ flex: 1 }}><Button label="Mesaj yaz" variant="secondary" disabled={!list.length}
            onPress={() => list[0] && router.push({ pathname: '/product/[id]', params: { id: list[0].id } })} /></View>
        </View>

        <View style={styles.tabs}>
          {tabs.map((t) => (
            <Pressable key={t.id} onPress={() => setTab(t.id)} style={[styles.tab, tab === t.id && styles.tabOn]} testID={`tab-${t.id}`}>
              <Text variant="bodyMedium" color={tab === t.id ? colors.text.primary : colors.text.tertiary}>{t.label}</Text>
              <Text variant="caption" color={colors.text.tertiary}>{t.count}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ marginTop: 16, marginBottom: 24 }}>
          {tab === 'wardrobe' ? (list.length ? <ProductGrid products={list} /> : <LoadState loading={lq.loading} error={lq.error} empty emptyTitle="Aktiv elan yoxdur" />) : null}
          {tab === 'sold' ? (soldQ.data?.length ? <ProductGrid products={soldQ.data} /> : <LoadState loading={soldQ.loading} empty emptyTitle="Satılmış məhsullar burada görünəcək" />) : null}
          {tab === 'reviews' && LIVE ? <LoadState empty emptyTitle="Hələ rəy yoxdur" emptyText="Rəylər sifariş tamamlanandan sonra yazılır." /> : null}
          {tab === 'reviews' && !LIVE ? (
            <View style={{ gap: 12 }}>
              {reviews.map((r) => (
                <View key={r.who} style={styles.review}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text variant="bodyMedium">{r.who}</Text>
                    <View style={{ flexDirection: 'row', gap: 2 }}>
                      {Array.from({ length: r.stars }, (_, i) => <Star key={i} size={14} color={colors.brand.gold} fill={colors.brand.gold} />)}
                    </View>
                  </View>
                  <Text variant="body" color={colors.text.secondary}>{r.text}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cover: { height: 180, borderRadius: 0 },
  back: { position: 'absolute', left: screenPadding - 4 },
  body: { paddingHorizontal: screenPadding },
  avatarWrap: { marginTop: -44, alignSelf: 'flex-start', borderRadius: 999, borderWidth: 4, borderColor: colors.bg.canvas },
  badges: { flexDirection: 'row', gap: 6, marginTop: 8 },
  ig: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  stats: { flexDirection: 'row', marginTop: 18, paddingVertical: 14, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statBorder: { borderLeftWidth: 1, borderLeftColor: colors.border.default },
  cta: { flexDirection: 'row', gap: 10, marginTop: 16 },
  tabs: { flexDirection: 'row', marginTop: 24, borderBottomWidth: 1, borderBottomColor: colors.border.default },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, flexDirection: 'row', justifyContent: 'center', gap: 6, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
  tabOn: { borderBottomColor: colors.brand.ink },
  review: { padding: 14, borderRadius: radius.md, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default, gap: 6 },
});
