import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CreditCard, Handshake, ShieldCheck, Truck, WalletCards } from 'lucide-react-native';
import { Button, NavBar, ProductImage, RadioCard, Screen, Text } from '@/components';
import { DELIVERY_FEE, formatPrice, installment, products } from '@/data/mock';
import { colors, radius } from '@/theme';

type Delivery = 'courier' | 'meetup';
type Pay = 'card' | 'installment';

/** 22 · Checkout */
export default function Checkout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = products.find((x) => x.id === id) ?? products[0];
  const [delivery, setDelivery] = useState<Delivery>('courier');
  const [pay, setPay] = useState<Pay>('card');
  const [loading, setLoading] = useState(false);
  const fee = delivery === 'courier' ? DELIVERY_FEE : 0;
  const total = p.price + fee;

  async function submit() {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1200)); // bank / PSP simulyasiyası
    setLoading(false);
    router.replace({ pathname: '/order/success', params: { id: p.id, total: String(total) } });
  }

  return (
    <Screen header={<NavBar title="Sifariş" />}
      footer={
        <View style={{ gap: 10 }}>
          <View style={styles.totalRow}>
            <Text variant="body" color={colors.text.secondary}>Cəmi</Text>
            <Text variant="h20">{formatPrice(total)}</Text>
          </View>
          <Button label={`Ödə · ${formatPrice(total)}`} variant="emerald" onPress={submit} loading={loading} testID="pay"
            icon={<ShieldCheck size={18} color={colors.text.inverse} strokeWidth={2} />} />
        </View>
      }>
      <View style={styles.item}>
        <ProductImage tint={p.tint} iconSize={16} style={styles.thumb} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="bodyMedium" numberOfLines={2}>{p.title}</Text>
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
        <Text variant="caption" color={colors.text.secondary} style={{ marginTop: 8 }}>Ünvan: Nizami küç. 45, mənzil 12</Text>
      ) : null}

      <Text variant="title" style={styles.h}>Ödəniş</Text>
      <View style={{ gap: 10 }}>
        <RadioCard title="Bank kartı" subtitle="•••• 4821" selected={pay === 'card'} onPress={() => setPay('card')}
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
