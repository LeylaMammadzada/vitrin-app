import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Bell, Camera, Hand, MapPin, Search, Star, Store, Tag } from 'lucide-react-native';
import { EscrowBanner, IconButton, LoadState, ProductGrid, ProductImage, Screen, SectionHeader, Text } from '@/components';
import { sections } from '@/data/mock';
import { useAsync, useReloadOnFocus } from '@/hooks/useAsync';
import { fetchBloggers, fetchFeed } from '@/services/listings';
import { colors, controlHeight, radius, screenPadding, shadow, type } from '@/theme';
import { t } from '@/i18n';

const sectionIcons = { tag: Tag, store: Store, hand: Hand, star: Star };

/** 08 · Əsas səhifə */
export default function Home() {
  const feed = useAsync(() => fetchFeed({ limit: 40 }), []);
  const bloggersQ = useAsync(() => fetchBloggers(), []);
  useReloadOnFocus(feed.reload);
  const products = feed.data ?? [];
  const bloggers = bloggersQ.data ?? [];
  return (
    <Screen edges={['top']}>
      <View style={styles.top}>
        <View>
          <View style={styles.city}>
            <MapPin size={14} color={colors.text.secondary} strokeWidth={1.8} />
            <Text variant="caption" color={colors.text.secondary}>Bakı</Text>
          </View>
          <Text style={[type.logo, { color: colors.text.primary }]}>Vitrin</Text>
        </View>
        <IconButton label="Bildirişlər"><Bell size={20} color={colors.text.primary} strokeWidth={1.8} /></IconButton>
      </View>

      <Pressable style={styles.search} onPress={() => router.push('/(tabs)/search')}>
        <Search size={20} color={colors.text.secondary} strokeWidth={1.8} />
        <TextInput editable={false} pointerEvents="none" placeholder={t('Nə axtarırsınız?')} placeholderTextColor={colors.text.tertiary} style={[type.body, { flex: 1 }]} />
        <View style={styles.camera}><Camera size={18} color={colors.text.primary} strokeWidth={1.8} /></View>
      </Pressable>

      <View style={styles.sections}>
        {sections.map((s) => {
          const Icon = sectionIcons[s.icon];
          return (
            <Pressable key={s.slug} testID={`section-${s.slug}`} style={[styles.sectionTile, { backgroundColor: s.bg }]}
              onPress={() => router.push({ pathname: '/section/[slug]', params: { slug: s.slug } })}>
              <Icon size={22} color={colors.text.primary} strokeWidth={1.8} />
              <Text variant="captionMedium" align="center" numberOfLines={1}>{s.title}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ marginTop: 16 }}><EscrowBanner /></View>

      {bloggers.length ? <View style={{ marginTop: 28 }}>
        <SectionHeader title="Blogger qarderobları" action="Hamısı" onAction={() => router.push({ pathname: '/section/[slug]', params: { slug: 'bloggers' } })} />
      </View> : null}
      {bloggers.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bloggerScroll} contentContainerStyle={styles.bloggerRow}>
        {bloggers.map((b) => (
          <Pressable key={b.id} style={styles.blogger} testID={`blogger-${b.handle}`}
            onPress={() => router.push({ pathname: '/store/[handle]', params: { handle: b.handle } })}>
            <View style={styles.ring}><ProductImage tint={b.tint} uri={b.avatarUrl} iconSize={0} style={styles.avatar} /></View>
            <Text variant="caption" numberOfLines={1}>{b.handle}</Text>
          </Pressable>
        ))}
      </ScrollView> : null}

      <View style={{ marginTop: 24, marginBottom: 16 }}><SectionHeader title="Sizin üçün" /></View>
      <LoadState loading={feed.loading && !feed.data} error={feed.error} onRetry={feed.reload}
        empty={!products.length} emptyTitle="Hələ elan yoxdur" emptyText="İlk elanı siz yerləşdirin: “Sat” bölməsinə keçin." />
      {products.length ? <ProductGrid products={products} /> : null}
      <View style={{ height: 24 }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  city: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  search: { marginTop: 16, height: controlHeight + 4, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 16, paddingRight: 8, ...shadow.card },
  camera: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.bg.muted, alignItems: 'center', justifyContent: 'center' },
  sections: { flexDirection: 'row', gap: 8, marginTop: 16 },
  sectionTile: { flex: 1, height: 76, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 4 },
  bloggerScroll: { marginHorizontal: -screenPadding, marginTop: 14 },
  bloggerRow: { paddingHorizontal: screenPadding, gap: 14 },
  blogger: { width: 76, alignItems: 'center', gap: 6 },
  ring: { width: 72, height: 72, borderRadius: 36, borderWidth: 2, borderColor: colors.brand.gold, padding: 3 },
  avatar: { flex: 1, borderRadius: 999 },
});
