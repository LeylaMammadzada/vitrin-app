import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Field, LoadState, NavBar, ProductImage, Screen, Text } from '@/components';
import { useAsync } from '@/hooks/useAsync';
import type { Product } from '@/data/mock';
import { getListing, publishDraftListing } from '@/services/listings';
import { track } from '@/services/analytics';
import { isValidImei } from '@/services/imei';
import { colors, radius } from '@/theme';
import { t } from '@/i18n';

const isPhone = (title: string, kind?: string) => kind === 'tech' && /telefon|phone|iphone|galaxy|redmi|pixel/i.test(title);

/** Qaralamanı təsdiqləmək: qiymət məcburi, telefonda IMEI + batareya */
export default function DraftEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useAsync(() => getListing(id), [id]);
  const p = q.data;
  if (!p) return <Screen header={<NavBar title="Qaralama" />}><LoadState loading={q.loading} error={q.error} empty={!q.loading} emptyTitle="Tapılmadı" /></Screen>;
  return <DraftForm key={p.id} p={p} />;
}

function DraftForm({ p }: { p: Product }) {
  const id = p.id;
  const [title, setTitle] = useState(p.title);
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState(p.description ?? '');
  const [imei, setImei] = useState('');
  const [battery, setBattery] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const phone = isPhone(`${p.title} ${p.category}`, p.kind);
  const priceN = Number(price.replace(',', '.'));
  const ok = title.trim().length >= 3 && priceN > 0 && (!phone || isValidImei(imei));

  async function publish() {
    setBusy(true); setErr(null);
    try {
      const r = await publishDraftListing(id, {
        title, price: priceN, description, imei: phone ? imei : undefined, batteryHealth: battery ? Number(battery) : undefined,
      });
      track('listing_published', { source: 'instagram', kind: p.kind ?? 'other' });
      if (r.imeiResult && r.imeiResult !== 'clean') setErr('IMEI yoxlamadan keçmədi. Elan admin yoxlamasına göndərildi.');
      else router.replace({ pathname: '/sell/published', params: { id, title, price: String(priceN), photo: p.photoUrls?.[0] ?? '' } });
    } catch (e) { setErr(e instanceof Error ? e.message : 'Dərc olunmadı'); } finally { setBusy(false); }
  }

  return (
    <Screen header={<NavBar title="Qaralamanı təsdiqlə" />}
      footer={<>
        {err ? <Text variant="caption" color={colors.status.danger}>{err}</Text> : null}
        <Button label="Dərc et" variant="emerald" onPress={publish} loading={busy} disabled={!ok} testID="draft-publish" />
      </>}>
      <ProductImage tint={p.tint} uri={p.photoUrls?.[0]} iconSize={24} style={{ width: '50%', aspectRatio: 4 / 5, borderRadius: radius.lg, alignSelf: 'center' }} />
      <View style={{ gap: 16, marginTop: 16, paddingBottom: 12 }}>
        <Field label="Başlıq" ai value={title} onChangeText={setTitle} />
        <Field label="Qiymət, ₼" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder={`AI təklifi: ${p.price}`}
          hint="Qiyməti özünüz yazmadan elan dərc olunmur" testID="draft-price" />
        <Field label="Təsvir" ai value={description} onChangeText={setDescription} multiline />
        {phone ? <>
          <Field label="IMEI (*#06#)" value={imei} onChangeText={(t) => setImei(t.replace(/\D/g, '').slice(0, 15))} keyboardType="number-pad"
            error={imei.length === 15 && !isValidImei(imei) ? 'IMEI səhvdir' : undefined} hint="IMEI alıcıya göstərilmir" />
          <Field label="Batareya sağlamlığı, %" value={battery} onChangeText={(t) => setBattery(t.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad"
            placeholder={t('Məs: 89')} hint="Parametrlər → Batareya" />
        </> : null}
      </View>
    </Screen>
  );
}
