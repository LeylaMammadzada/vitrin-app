import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { safeImageUrl } from '@/utils/imageUrl';
import { router } from 'expo-router';
import { Bell, Camera, Hand, Search, Star, Store, Tag } from 'lucide-react-native';
import { Avatar, EscrowBanner, IconButton, LoadState, ProductCard, ProductGrid, Screen, SectionHeader, Text, Wordmark } from '@/components';
import { sections } from '@/data/mock';
import { useAsync, useReloadOnFocus } from '@/hooks/useAsync';
import { fetchBloggers, fetchFeed, fetchShops } from '@/services/listings';
import { colors, controlHeight, radius, screenPadding, type } from '@/theme';
import { t } from '@/i18n';

const sectionIcons = { tag: Tag, store: Store, hand: Hand, star: Star };
const openStore = (handle: string) => router.push({ pathname: '/store/[handle]', params: { handle } });

/** 08 · Əsas səhifə: story sırası (bloggerlər + mağazalar), Mağazalar · Yeni, Pre-loved */
export default function Home() {
  const feed = useAsync(() => fetchFeed({ limit: 40, kind: 'preloved' }), []);
  const newQ = useAsync(() => fetchFeed({ limit: 12, kind: 'shops' }), []);
  const bloggersQ = useAsync(() => fetchBloggers(), []);
  const shopsQ = useAsync(() => fetchShops(), []);
  useReloadOnFocus(feed.reload);
  const products = feed.data ?? [];
  const fresh = newQ.data ?? [];
  const shops = shopsQ.data ?? [];
  const stories = [
    ...shops.map((s) => ({ id: s.id, handle: s.handle, label: s.name, uri: s.avatarUrl, shop: true })),
    ...(bloggersQ.data ?? []).map((b) => ({ id: b.id, handle: b.handle, label: b.handle, uri: b.avatarUrl, shop: false })),
  ];
  return (
    <Screen edges={['top']}>
      <View style={styles.top}>
        <Wordmark height={26} />
        <IconButton label={t('Bildirişlər')} onPress={() => router.push('/notifications')}><Bell size={20} color={colors.text.primary} strokeWidth={1.6} /></IconButton>
      </View>

      {stories.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll} contentContainerStyle={styles.storyRow}>
          {stories.map((s) => (
            <Pressable key={s.id} style={styles.story} testID={`story-${s.handle}`} onPress={() => openStore(s.handle)}>
              <Avatar name={s.label} uri={s.uri} size={70} gold />
              <Text raw variant="micro" numberOfLines={1} align="center">{s.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <Pressable style={styles.search} onPress={() => router.push('/(tabs)/search')}>
        <Search size={19} color={colors.text.secondary} strokeWidth={1.6} />
        <TextInput editable={false} pointerEvents="none" placeholder={t('Nə axtarırsınız?')} placeholderTextColor={colors.text.tertiary} style={[type.body, { flex: 1 }]} />
        <View style={styles.camera}><Camera size={17} color={colors.text.primary} strokeWidth={1.6} /></View>
      </Pressable>

      <View style={styles.sections}>
        {sections.map((s) => {
          const Icon = sectionIcons[s.icon];
          return (
            <Pressable key={s.slug} testID={`section-${s.slug}`} style={[styles.sectionTile, { backgroundColor: s.bg }]}
              onPress={() => router.push({ pathname: '/section/[slug]', params: { slug: s.slug } })}>
              <Icon size={20} color={colors.brand.goldDeep} strokeWidth={1.6} />
              <Text variant="micro" align="center" numberOfLines={1}>{s.title}</Text>
            </Pressable>
          );
        })}
      </View>

      {shops.length ? <>
        <View style={{ marginTop: 30 }}>
          <SectionHeader eyebrow={t('Yerli butiklər')} title={t('Mağazalar')} action={t('Hamısı')}
            onAction={() => router.push({ pathname: '/section/[slug]', params: { slug: 'mall' } })} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll} contentContainerStyle={styles.shopRow}>
          {shops.map((s) => (
            <Pressable key={s.id} style={styles.shopCard} testID={`shop-${s.handle}`} onPress={() => openStore(s.handle)}>
              {s.bannerUrl ? <Image source={{ uri: safeImageUrl(s.bannerUrl) }} style={styles.shopBanner} /> : <View style={[styles.shopBanner, { backgroundColor: s.tint[0] }]} />}
              <View style={styles.shopShade} />
              <View style={styles.shopInfo}>
                <Avatar name={s.name} uri={s.avatarUrl} size={40} />
                <View style={{ flexShrink: 1 }}>
                  <Text raw variant="title" color={colors.brand.ivory} numberOfLines={1}>{s.name}</Text>
                  <Text raw variant="micro" color="rgba(247,243,236,0.85)" numberOfLines={1}>{s.categories.slice(0, 2).join(' · ') || `@${s.handle}`}</Text>
                </View>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      </> : null}

      {fresh.length ? <>
        <View style={{ marginTop: 30 }}>
          <SectionHeader eyebrow={t('Mağazalardan')} title={t('Yeni gələnlər')} action={t('Hamısı')}
            onAction={() => router.push({ pathname: '/section/[slug]', params: { slug: 'mall' } })} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll} contentContainerStyle={styles.freshRow}>
          {fresh.map((p) => (
            <View key={p.id} style={styles.freshItem}>
              <ProductCard product={p} onPress={() => router.push({ pathname: '/product/[id]', params: { id: p.id } })} />
            </View>
          ))}
        </ScrollView>
      </> : null}

      <View style={{ marginTop: 26 }}><EscrowBanner /></View>

      <View style={{ marginTop: 30, marginBottom: 16 }}><SectionHeader eyebrow={t('Bloggerlərdən')} title={t('Pre-loved')} /></View>
      <LoadState loading={feed.loading && !feed.data} error={feed.error} onRetry={feed.reload}
        empty={!products.length} emptyTitle="Hələ elan yoxdur" emptyText="İlk elanı siz yerləşdirin: “Sat” bölməsinə keçin." />
      {products.length ? <ProductGrid products={products} /> : null}
      <View style={{ height: 24 }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  hScroll: { marginHorizontal: -screenPadding, marginTop: 14 },
  storyRow: { paddingHorizontal: screenPadding, gap: 14 },
  story: { width: 74, alignItems: 'center', gap: 6 },
  search: { marginTop: 18, height: controlHeight, borderRadius: radius.full, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 18, paddingRight: 6 },
  camera: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.bg.muted, alignItems: 'center', justifyContent: 'center' },
  sections: { flexDirection: 'row', gap: 8, marginTop: 14 },
  sectionTile: { flex: 1, height: 72, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 4 },
  shopRow: { paddingHorizontal: screenPadding, gap: 12 },
  shopCard: { width: 260, height: 150, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.brand.ink },
  shopBanner: { ...StyleSheet.absoluteFill },
  shopShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(18,17,21,0.35)' },
  shopInfo: { position: 'absolute', left: 14, right: 14, bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  freshRow: { paddingHorizontal: screenPadding, gap: 12 },
  freshItem: { width: 158 },
});
