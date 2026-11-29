import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CreditCard, Handshake, ShieldCheck, Truck, WalletCards } from 'lucide-react-native';
import { Button, Field, LoadState, NavBar, ProductImage, RadioCard, Screen, Text } from '@/components';
import { DELIVERY_FEE, formatPrice, installment } from '@/data/mock';
import { useAsync } from '@/hooks/useAsync';
import { getListing } from '@/services/listings';
import { createOrder, payOrder } from '@/services/orders';
import { colors, radius } from '@/theme';
import { t } from '@/i18n';

type Delivery = 'courier' | 'meetup';
type Pay = 'card' | 'installment';

/** 22 · Checkout */
export default function Checkout() {
  const { id, size, color } = useLocalSearchParams<{ id: string; size?: string; color?: string }>();
  const variant = size || color ? { size: size || undefined, color: color || undefined } : undefined;
  const q = useAsync(() => getListing(id), [id]);
  const [delivery, setDelivery] = useState<Delivery>('courier');
  const [pay, setPay] = useState<Pay>('card');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const p = q.data;
  if (!p) return <Screen header={<NavBar title="Sifariş" />}><LoadState loading={q.loading} error={q.error} empty={!q.loading} emptyTitle="Elan tapılmadı" onRetry={q.reload} /></Screen>;

  const fee = delivery === 'courier' ? DELIVERY_FEE : 0;
  const total = p.price + fee;
  const needsAddress = delivery === 'courier' && address.trim().length < 5;

  async function submit() {
    setLoading(true); setErr(null);
    try {
      // 1) sifariş yaranır, elan rezerv olunur (qiymət serverdə elandan götürülür)
      const order = await createOrder(p!.id, delivery, pay, delivery === 'courier' ? address.trim() : undefined, variant);
      // 2) MOCK ödəniş: bank partnyoru seçiləndən sonra burada PSP checkout açılacaq
      const paid = await payOrder(order.id);
      router.replace({ pathname: '/order/success', params: { id: paid.id, total: String(paid.total) } });
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Ödəniş alınmadı');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen header={<NavBar title="Sifariş" />}
      footer={
        <View style={{ gap: 10 }}>
          <View style={styles.totalRow}>
            <Text variant="body" color={colors.text.secondary}>Cəmi</Text>
            <Text variant="h20">{formatPrice(total)}</Text>
          </View>
          {err ? <Text variant="caption" color={colors.status.danger} testID="pay-error">{err}</Text> : null}
          <Button label={`Ödə · ${formatPrice(total)}`} variant="emerald" onPress={submit} loading={loading} disabled={needsAddress} testID="pay"
            icon={<ShieldCheck size={18} color={colors.text.inverse} strokeWidth={2} />} />
        </View>
      }>
      <View style={styles.item}>
        <ProductImage tint={p.tint} uri={p.photoUrls?.[0]} iconSize={16} style={styles.thumb} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text raw variant="bodyMedium" numberOfLines={2}>{p.title}</Text>
          {variant ? <Text raw variant="caption" color={colors.text.secondary}>{[variant.size, variant.color].filter(Boolean).join(' · ')}</Text> : null}
          <Text variant="title">{formatPrice(p.price)}</Text>
        </View>
      </View>

      <Text variant="title" style={styles.h}>Çatdırılma</Text>
      <View style={{ gap: 10 }}>
        <RadioCard title="Bakı kuryeri" subtitle="Sabah, 12:00–16:00" right={formatPrice(DELIVERY_FEE)} selected={delivery === 'courier'} onPress={() => setDelivery('courier')}
          icon={<Truck size={20} color={colors.text.primary} strokeWidth={1.8} />} testID="delivery-courier" />
        <RadioCard title="Satıcı ilə görüş" subtitle="Ödəniş yenə qorunur" right="Pulsuz" selected={delivery === 'meetup'} onPress={() => setDelivery('meetup')}
          icon={<Handshake size={20} color={colors.text.primary} strokeWidth={1.8} />} testID="delivery-meetup" />
      </View>
      {delivery === 'courier' ? (
        <View style={{ marginTop: 10 }}>
          <Field label="Çatdırılma ünvanı (Bakı)" value={address} onChangeText={setAddress} placeholder={t('Nizami küç. 45, mənzil 12')} testID="address" />
        </View>
      ) : null}

      <Text variant="title" style={styles.h}>Ödəniş</Text>
      <View style={{ gap: 10 }}>
        <RadioCard title="Bank kartı" subtitle="Sınaq ödənişi · bank seçilməyib" selected={pay === 'card'} onPress={() => setPay('card')}
          icon={<CreditCard size={20} color={colors.text.primary} strokeWidth={1.8} />} />
        <RadioCard title="Taksit" subtitle="Bank kartı ilə, faizsiz" right={`${installment(p.price)} ₼/ay`} selected={pay === 'installment'} onPress={() => setPay('installment')}
          icon={<WalletCards size={20} color={colors.text.primary} strokeWidth={1.8} />} testID="pay-installment" />
      </View>

      <View style={styles.escrow}>
        <ShieldCheck size={22} color={colors.brand.emerald} strokeWidth={1.8} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyMedium" color={colors.brand.emerald}>Pul qorunur</Text>
          <Text variant="caption" color={colors.text.secondary}>
            Ödəniş bankda saxlanılır və yalnız siz məhsulu qəbul edəndən sonra satıcıya keçir.
          </Text>
        </View>
      </View>

      <View style={styles.summary}>
        <Row k="Məhsul" v={formatPrice(p.price)} />
        <Row k="Çatdırılma" v={fee ? formatPrice(fee) : 'Pulsuz'} />
        <Row k="Xidmət haqqı" v="qərar gözlənilir" muted />
      </View>
    </Screen>
  );
}

function Row({ k, v, muted }: { k: string; v: string; muted?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text variant="body" color={colors.text.secondary}>{k}</Text>
      <Text variant="body" color={muted ? colors.text.tertiary : colors.text.primary}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 12, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  thumb: { width: 56, aspectRatio: 4 / 5, borderRadius: radius.sm },
  h: { marginTop: 24, marginBottom: 10 },
  escrow: { flexDirection: 'row', gap: 12, marginTop: 20, padding: 14, borderRadius: radius.lg, backgroundColor: colors.brand.emeraldSoft },
  summary: { marginTop: 20, marginBottom: 8, gap: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
