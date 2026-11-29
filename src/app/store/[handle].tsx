import { useEffect, useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AtSign, ChevronLeft, Share2 } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Badge, Button, IconButton, LoadState, ProductGrid, ProductImage, Screen, Stars, Text } from '@/components';
import { useAsync } from '@/hooks/useAsync';
import { LIVE } from '@/services/db';
import { fetchSellerListings, getSeller } from '@/services/listings';
import { fetchSellerReviews } from '@/services/reviews';
import { isFollowing, toggleFollow } from '@/services/follows';
import { fetchSellerLooks } from '@/services/looks';
import { track } from '@/services/analytics';
import { storeShareUrl } from '@/services/share';
import { colors, radius, screenPadding } from '@/theme';

type Tab = 'wardrobe' | 'sold' | 'reviews';

/** 11 · Blogger mağazası */
export default function StoreScreen() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const sq = useAsync(() => getSeller(handle), [handle]);
  const s = sq.data;
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('wardrobe');
  const [following, setFollowing] = useState(false);
  const [followErr, setFollowErr] = useState<string | null>(null);
  const sellerKey = LIVE ? s?.id : s?.handle;
  const lq = useAsync(async () => (sellerKey ? fetchSellerListings(sellerKey) : []), [sellerKey]);
  const soldQ = useAsync(async () => (sellerKey && tab === 'sold' ? fetchSellerListings(sellerKey, { sold: true }) : []), [sellerKey, tab]);
  const revQ = useAsync(async () => (sellerKey && tab === 'reviews' ? fetchSellerReviews(sellerKey) : []), [sellerKey, tab]);
  const looksQ = useAsync(async () => (sellerKey && s?.blogger ? fetchSellerLooks(sellerKey) : []), [sellerKey, s?.blogger]);
  const list = lq.data ?? [];
  useEffect(() => { if (sellerKey) isFollowing(sellerKey).then(setFollowing, () => undefined); }, [sellerKey]);

  async function onFollow() {
    if (!sellerKey) return;
    const next = !following;
    setFollowing(next); setFollowErr(null);
    try { await toggleFollow(sellerKey, next); if (next) track('follow'); } catch (e) { setFollowing(!next); setFollowErr(e instanceof Error ? e.message : 'Alınmadı'); }
  }
  const share = () => s && Share.share({ message: `${s.name} Vitrin-də: ${storeShareUrl(s.handle)}`, url: storeShareUrl(s.handle) }).catch(() => undefined);

  if (sq.loading || sq.error) return <Screen><LoadState loading={sq.loading} error={sq.error} onRetry={sq.reload} /></Screen>;
  if (!s) return <Screen><Text style={{ marginTop: 40 }}>Mağaza tapılmadı</Text></Screen>;

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: 'wardrobe', label: 'Qarderob', count: list.length },
    { id: 'sold', label: 'Satılıb', count: s.sales },
    { id: 'reviews', label: 'Rəylər', count: s.reviewCount ?? revQ.data?.length ?? 0 },
  ];

  return (
    <Screen edges={['bottom']} padded={false}>
      <View>
        <ProductImage tint={s.tint} uri={list[0]?.photoUrls?.[0]} iconSize={0} style={styles.cover} />
        <View style={[styles.back, { top: insets.top + 8 }]}>
          <IconButton label="Geri" onPress={() => router.back()}><ChevronLeft size={22} color={colors.text.primary} strokeWidth={1.8} /></IconButton>
        </View>
        <View style={[styles.shareBtn, { top: insets.top + 8 }]}>
          <IconButton label="Vitrini paylaş" onPress={share}><Share2 size={20} color={colors.text.primary} strokeWidth={1.8} /></IconButton>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.avatarWrap}><Avatar name={s.name} size={88} gold tint={s.tint[1]} /></View>
        <Text variant="h24" style={{ marginTop: 10 }}>{s.name}</Text>
        <View style={styles.badges}><Badge kind="verified" />{s.blogger ? <Badge kind="blogger" /> : null}</View>
        <View style={styles.ig}>
          <AtSign size={14} color={colors.text.secondary} strokeWidth={1.8} />
          <Text variant="caption" color={colors.text.secondary}>{s.instagram ?? '—'}{s.followers ? ` · ${s.followers} izləyici` : ''}{s.followerCount ? ` · Vitrin-də ${s.followerCount} izləyici` : ''}</Text>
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
          <View style={{ flex: 1 }}><Button label={following ? 'İzlənilir' : 'İzlə'} variant={following ? 'secondary' : 'primary'} onPress={onFollow} testID="follow" /></View>
          <View style={{ flex: 1 }}><Button label="Mesaj yaz" variant="secondary" disabled={!list.length}
            onPress={() => list[0] && router.push({ pathname: '/product/[id]', params: { id: list[0].id } })} /></View>
        </View>

        {followErr ? <Text variant="caption" color={colors.status.danger} style={{ marginTop: 6 }}>{followErr}</Text> : null}

        {looksQ.data?.length ? (
          <View style={{ marginTop: 20, gap: 10 }}>
            <Text variant="title">Look-lar</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {looksQ.data.slice(0, 3).map((l) => (
                <Pressable key={l.id} style={styles.look} onPress={() => router.push({ pathname: '/look/[id]', params: { id: l.id } })} testID={`look-${l.id}`}>
                  <ProductImage tint={l.tint} uri={l.cover} iconSize={18} style={styles.lookImg} />
                  <Text variant="captionMedium" numberOfLines={1}>{l.title}</Text>
                  <Text variant="micro" color={colors.text.secondary}>{l.items.length} məhsul</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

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
          {tab === 'reviews' ? (revQ.data?.length ? (
            <View style={{ gap: 12 }}>
              {revQ.data.map((r) => (
                <View key={r.id} style={styles.review}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text variant="bodyMedium">{r.buyerName}</Text>
                    <Stars value={r.stars} />
                  </View>
                  {r.body ? <Text variant="body" color={colors.text.secondary}>{r.body}</Text> : null}
                  <Text variant="micro" color={colors.text.tertiary}>{r.when}</Text>
                </View>
              ))}
            </View>
          ) : <LoadState loading={revQ.loading} error={revQ.error} empty emptyTitle="Hələ rəy yoxdur" emptyText="Rəylər sifariş tamamlanandan sonra yazılır." />) : null}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cover: { height: 180, borderRadius: 0 },
  back: { position: 'absolute', left: screenPadding - 4 },
  shareBtn: { position: 'absolute', right: screenPadding - 4 },
  look: { flex: 1, gap: 4, maxWidth: '33%' },
  lookImg: { width: '100%', aspectRatio: 4 / 5, borderRadius: radius.md },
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
