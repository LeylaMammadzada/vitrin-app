import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AlertTriangle, Sparkles } from 'lucide-react-native';
import { Button, Chip, Field, NavBar, ProductImage, Screen, Text, VariantEditor, type Variant } from '@/components';
import { t } from '@/i18n';
import { CONDITIONS, Condition, mockAnalyze } from '@/services/listingAi';
import { listingDraft, publishDraft, useListingDraft } from '@/store/listingDraft';
import { COMMISSION_PCT, formatPrice, sellerNet, type SectionSlug } from '@/data/mock';
import { useAsync } from '@/hooks/useAsync';
import { fetchCommissionPct } from '@/services/payments';
import { useSession } from '@/store/session';
import { colors, radius } from '@/theme';

const fmt = (n: number) => n.toLocaleString('ru-RU').replace(/,/g, ' ');

/** 18 · AI doldurdu, yoxlayın */
export default function Review() {
  const draft = useListingDraft();
  const ai = draft.ai;
  const [title, setTitle] = useState(ai?.title ?? '');
  const [category, setCategory] = useState(ai?.category ?? '');
  const [brandModel, setBrandModel] = useState([ai?.brand, ai?.model].filter(Boolean).join(' '));
  const [color, setColor] = useState(ai?.color ?? '');
  const [spec, setSpec] = useState(ai?.sizeOrSpec ?? '');
  const [price, setPrice] = useState(ai ? String(ai.priceSuggested) : '');
  const [description, setDescription] = useState(ai?.description ?? '');
  const { profile } = useSession();
  const isShop = !!profile?.isShop;
  const [condition, setCondition] = useState<Condition>(isShop ? 'Yeni' : ai?.condition ?? 'Əla');
  const [section, setSection] = useState<SectionSlug>(isShop ? 'mall' : profile?.isBlogger ? 'bloggers' : 'second-hand');
  const [variants, setVariants] = useState<Variant[]>([]);
  const [stockTotal, setStockTotal] = useState(1);
  const [publishing, setPublishing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const sections: { id: SectionSlug; label: string }[] = [
    ...(isShop ? [{ id: 'mall' as SectionSlug, label: 'Mağaza · Yeni' }] : []),
    { id: 'second-hand', label: '2-ci əl' },
    { id: 'handmade', label: 'Handmade' },
    ...(profile?.isBlogger ? [{ id: 'bloggers' as SectionSlug, label: 'Blogger qarderobu' }] : []),
  ];

  // Birbaşa bu ekrana gəlinibsə (deep link / demo) mock ilə doldur
  useEffect(() => {
    if (ai) return;
    let alive = true;
    mockAnalyze(draft.kindHint).then(({ listing: l }) => {
      if (!alive) return;
      setTitle(l.title); setCategory(l.category); setPrice(String(l.priceSuggested)); setDescription(l.description);
      setColor(l.color); setSpec(l.sizeOrSpec); setBrandModel([l.brand, l.model].filter(Boolean).join(' '));
    });
    return () => { alive = false; };
  }, [ai, draft.kindHint]);

  const kind = ai?.kind ?? draft.kindHint ?? 'clothing';
  const photos = (draft.processed?.length ? draft.processed : draft.photos).slice(0, 8);
  const priceNum = Number(price.replace(/\D/g, ''));
  const pct = useAsync(fetchCommissionPct, []).data ?? COMMISSION_PCT;
  const stocked = section === 'mall';
  const valid = title.trim().length >= 3 && priceNum > 0 && (!stocked || stockTotal > 0);

  async function next() {
    const [brand, ...model] = brandModel.trim().split(/\s+/);
    listingDraft.update({
      form: {
        kind, title, categoryPath: category, section, brand: [brand, ...model].filter(Boolean).join(' ') || undefined,
        color, sizeOrSpec: spec, condition, price: priceNum, description,
        ...(section === 'mall' ? (variants.length ? { variants } : { stock: stockTotal }) : {}),
      },
    });
    if (kind === 'tech') { router.push('/sell/imei'); return; }
    setPublishing(true); setErr(null);
    try {
      const { id } = await publishDraft();
      router.replace({ pathname: '/sell/published', params: { id, title, price: String(priceNum), photo: photos[0]?.uri ?? '' } });
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Dərc olunmadı');
    } finally {
      setPublishing(false);
    }
  }

  return (
    <Screen header={<NavBar title="Elanı yoxlayın" />}
      footer={<>
        {err ? <Text variant="caption" color={colors.status.danger} testID="publish-error">{err}</Text> : null}
        <Button label={kind === 'tech' ? t('Davam et · IMEI') : t('Dərc et')} onPress={next} disabled={!valid} loading={publishing} testID="review-continue" />
      </>}>
      <View style={styles.banner}>
        <Sparkles size={18} color={colors.brand.gold} strokeWidth={1.8} />
        <Text variant="captionMedium" style={{ flex: 1 }}>
          {draft.source === 'claude' ? 'AI şəkillərdən doldurdu. Yoxlayın, lazım olsa düzəldin.' : 'Demo: AI nümunə ilə doldurdu. Yoxlayın, lazım olsa düzəldin.'}
        </Text>
      </View>

      {ai?.warnings?.length ? (
        <View style={styles.warn}>
          <AlertTriangle size={16} color={colors.text.secondary} strokeWidth={1.8} />
          <Text variant="caption" color={colors.text.secondary} style={{ flex: 1 }}>{ai.warnings.join(' · ')}</Text>
        </View>
      ) : null}

      <View style={styles.photos}>
        {photos.length
          ? photos.slice(0, 4).map((p, i) => <Image key={i} source={{ uri: p.uri }} style={styles.photo} />)
          : [0, 1, 2, 3].map((i) => (
            <ProductImage key={i} tint={i % 2 ? ['#F2EFEA', '#B7C3DD'] : ['#B7C3DD', '#F2EFEA']} iconSize={16} style={styles.photo} />
          ))}
      </View>
      {photos.length > 4 ? <Text variant="caption" color={colors.text.tertiary} style={{ marginTop: 6 }}>+{photos.length - 4} şəkil</Text> : null}

      <View style={{ gap: 16, marginTop: 20, paddingBottom: 12 }}>
        <Field label="Başlıq" ai value={title} onChangeText={setTitle} testID="field-title" />
        <Field label="Kateqoriya" ai value={category} onChangeText={setCategory} />
        {kind !== 'other' ? <Field label="Marka, model" ai value={brandModel} onChangeText={setBrandModel} /> : null}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}><Field label="Rəng" ai value={color} onChangeText={setColor} /></View>
          <View style={{ flex: 1 }}><Field label={kind === 'tech' ? 'Yaddaş' : 'Ölçü'} ai value={spec} onChangeText={setSpec} /></View>
        </View>
        {stocked && kind !== 'tech' ? (
          <View style={{ gap: 8 }}>
            <Text variant="eyebrow" color={colors.brand.goldDeep}>Variantlar və stok</Text>
            <VariantEditor initialSizes={spec} initialColors={color} onChange={(v, n) => { setVariants(v); setStockTotal(n); }} />
          </View>
        ) : stocked ? (
          <Field label="Stok sayı" value={String(stockTotal)} onChangeText={(x) => setStockTotal(Number(x.replace(/\D/g, '') || 0))} keyboardType="number-pad" />
        ) : null}
        <View style={{ gap: 8 }}>
          <Text variant="captionMedium" color={colors.text.secondary}>Vəziyyət</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CONDITIONS.map((c) => <Chip key={c} label={c} selected={c === condition} onPress={() => setCondition(c)} />)}
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <Text variant="captionMedium" color={colors.text.secondary}>Bölmə</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {sections.map((s) => <Chip key={s.id} label={s.label} selected={s.id === section} onPress={() => setSection(s.id)} />)}
          </View>
        </View>
        <Field label="Qiymət, ₼" ai value={price} onChangeText={(t) => setPrice(t.replace(/\D/g, ''))} keyboardType="number-pad"
          hint={ai ? `Təxmini bazar: ${fmt(ai.priceMin)} – ${fmt(ai.priceMax)} ₼` : undefined}
          error={price && priceNum === 0 ? 'Qiymət 0 ola bilməz' : undefined} testID="field-price" />
        {priceNum > 0 ? (
          <Text variant="caption" color={colors.text.secondary} style={{ marginTop: -8 }} testID="seller-net">
            Vitrin komissiyası {pct}% · sizə çatacaq {formatPrice(sellerNet(priceNum, pct))}
          </Text>
        ) : null}
        <Field label="Təsvir" ai value={description} onChangeText={setDescription} multiline />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: radius.md, backgroundColor: colors.brand.goldSoft },
  warn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, padding: 10, borderRadius: radius.md, backgroundColor: colors.bg.muted },
  photos: { flexDirection: 'row', gap: 8, marginTop: 16 },
  photo: { width: '23%', flexGrow: 0, aspectRatio: 4 / 5, borderRadius: radius.sm, backgroundColor: colors.bg.muted },
});
