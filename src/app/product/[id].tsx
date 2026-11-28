import { useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Camera, Check, MessageCircle, Share2 } from 'lucide-react-native';
import { Badge, Button, IconButton, NavBar, ProductImage, Screen, SellerRow, Text } from '@/components';
import { findSeller, formatPrice, imeiReport, installment, products } from '@/data/mock';
import { colors, radius, screenPadding, shadow } from '@/theme';

/** 13 · Məhsul detalı (texnika) və 14 · Məhsul detalı (geyim) */
export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const p = products.find((x) => x.id === id);

  if (!p) {
    return (
      <Screen header={<NavBar />}>
        <Text variant="h20" style={{ marginTop: 24 }}>Elan tapılmadı</Text>
        <Text variant="body" color={colors.text.secondary}>Elan silinib və ya satılıb.</Text>
      </Screen>
    );
  }

  const photos = p.photos ?? 3;
  const galleryW = Math.min(width, 480) - screenPadding * 2;
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => setPage(Math.round(e.nativeEvent.contentOffset.x / galleryW));
  const seller = findSeller(p.seller);

  return (
    <Screen
      header={<NavBar right={<IconButton label="Paylaş"><Share2 size={18} color={colors.text.primary} strokeWidth={1.8} /></IconButton>} />}
      footer={
        <View style={styles.actions}>
          <IconButton label="Satıcıya yaz" onPress={() => router.push({ pathname: '/chat/[id]', params: { id: 'c1' } })}><MessageCircle size={22} color={colors.text.primary} strokeWidth={1.8} /></IconButton>
          <View style={{ flex: 1 }}>
            <Button label="Al · pul qorunur" variant="emerald" testID="buy"
              onPress={() => router.push({ pathname: '/checkout/[id]', params: { id: p.id } })} />
          </View>
        </View>
      }
    >
      {/* Qalereya */}
      <View>
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onScroll} onScroll={onScroll} scrollEventThrottle={32}
          style={{ width: galleryW, borderRadius: radius.lg }}>
          {Array.from({ length: photos }, (_, i) => (
            <ProductImage key={i} tint={i % 2 ? [p.tint[1], p.tint[0]] : p.tint} iconSize={40} style={{ width: galleryW, aspectRatio: 4 / 5, borderRadius: 0 }} />
          ))}
        </ScrollView>
        <View style={styles.stdPhoto}><Camera size={12} color={colors.text.primary} strokeWidth={2} /><Text variant="micro">Standart foto</Text></View>
        <View style={styles.dots}>
          {Array.from({ length: photos }, (_, i) => <View key={i} style={[styles.dot, i === page && styles.dotOn]} />)}
        </View>
      </View>

      <View style={styles.badges}>
        {p.imeiChecked ? <Badge kind="imei" /> : null}
        <Badge kind="escrow" />
        {seller?.blogger ? <Badge kind="blogger" /> : null}
      </View>

      <Text variant="h20" style={{ marginTop: 12 }}>{p.title}</Text>
      <View style={styles.priceRow}>
        <Text variant="h24">{formatPrice(p.price)}</Text>
        {p.kind === 'tech' ? (
          <Text variant="captionMedium" color={colors.brand.emerald}>taksitlə {installment(p.price)} ₼/ay · 12 ay</Text>
        ) : p.retailPrice ? (
          <Text variant="caption" color={colors.text.tertiary} style={{ textDecorationLine: 'line-through' }}>mağazada {formatPrice(p.retailPrice)}</Text>
        ) : null}
      </View>

      {p.kind === 'tech' && p.imeiChecked ? (
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text variant="title">IMEI yoxlama hesabatı</Text>
            <Text variant="caption" color={colors.text.secondary}>{imeiReport.date}</Text>
          </View>
          {imeiReport.checks.map((c) => (
            <View key={c} style={styles.check}>
              <View style={styles.checkIcon}><Check size={12} color={colors.text.inverse} strokeWidth={3} /></View>
              <Text variant="body">{c}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {p.kind === 'clothing' ? (
        <View style={styles.attrs}>
          {[
            ['Ölçü', p.size], ['Vəziyyət', p.condition], ['Material', p.material], ['Geyinilib', p.wornTimes ? `${p.wornTimes} dəfə` : undefined],
          ].filter(([, v]) => v).map(([k, v]) => (
            <View key={k} style={styles.attr}>
              <Text variant="caption" color={colors.text.secondary}>{k}</Text>
              <Text variant="bodyMedium">{v}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {p.kind === 'clothing' && seller?.blogger ? (
        <View style={styles.bloggerNote}>
          <Text variant="caption" color={colors.brand.gold}>Blogger: boy 168 sm, adətən M geyinir</Text>
        </View>
      ) : null}

      {p.description ? (
        <View style={{ marginTop: 20, gap: 6 }}>
          <Text variant="title">Təsvir</Text>
          <Text variant="body" color={colors.text.secondary}>{p.description}</Text>
        </View>
      ) : null}

      <View style={{ marginTop: 20, marginBottom: 12 }}><SellerRow handle={p.seller} /></View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stdPhoto: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  dots: { position: 'absolute', bottom: 12, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.6)' },
  dotOn: { backgroundColor: colors.text.inverse, width: 18 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 4, flexWrap: 'wrap' },
  card: { marginTop: 20, padding: 16, borderRadius: radius.lg, backgroundColor: colors.bg.surface, gap: 12, ...shadow.card },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  check: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkIcon: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.status.success, alignItems: 'center', justifyContent: 'center' },
  attrs: { marginTop: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  attr: { width: '48.5%', padding: 12, borderRadius: radius.md, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default, gap: 2 },
  bloggerNote: { marginTop: 10, padding: 12, borderRadius: radius.md, backgroundColor: colors.brand.goldSoft },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
