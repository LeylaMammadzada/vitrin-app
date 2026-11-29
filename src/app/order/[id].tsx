import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { goHome } from '@/navigation';
import { router, useLocalSearchParams } from 'expo-router';
import { ShieldAlert, ShieldCheck, Truck } from 'lucide-react-native';
import { Button, InfoBox, LoadState, NavBar, ProductImage, Screen, Text, Timeline, TimelineStep } from '@/components';
import { formatPrice } from '@/data/mock';
import { useAsync, useReloadOnFocus } from '@/hooks/useAsync';
import { dateTime } from '@/services/db';
import { cancelOrder, confirmOrder, getOrder, markShipped, Order, STATUS_LABEL } from '@/services/orders';
import { colors, radius } from '@/theme';

const ORDER = ['paid_escrow', 'shipped', 'delivered', 'completed'] as const;

function steps(o: Order): TimelineStep[] {
  const idx = ORDER.indexOf(o.status as (typeof ORDER)[number]);
  const st = (i: number): TimelineStep['state'] => (idx > i || o.status === 'completed' ? 'done' : idx === i ? 'current' : 'todo');
  const buyer = o.role === 'buyer';
  return [
    { title: 'Ödənildi · pul qorunur', meta: dateTime(o.paidAt) || 'Ödəniş gözlənilir', state: o.paidAt ? 'done' : 'current' },
    { title: o.delivery === 'courier' ? 'Satıcı göndərdi' : 'Görüş təyin olundu', meta: dateTime(o.shippedAt) || '24 saat ərzində', state: o.shippedAt ? 'done' : st(0) === 'done' ? 'current' : 'todo' },
    { title: buyer ? 'Qəbul edin' : 'Alıcı qəbul edir', meta: o.completedAt ? 'Qəbul edildi' : 'Məhsulu yoxlayıb təsdiqləyin', state: o.completedAt ? 'done' : o.shippedAt ? 'current' : 'todo' },
    { title: 'Pul satıcıya keçir', meta: o.completedAt ? dateTime(o.completedAt) : 'Qəbuldan dərhal sonra', state: o.completedAt ? 'done' : 'todo' },
  ];
}

/** 24 · Sifariş statusu (alıcı və satıcı üçün) */
export default function OrderStatus() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useAsync(() => getOrder(id), [id]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useReloadOnFocus(q.reload);
  const o = q.data;

  if (!o) return <Screen header={<NavBar title="Sifariş" />}><LoadState loading={q.loading} error={q.error} empty={!q.loading} emptyTitle="Sifariş tapılmadı" onRetry={q.reload} /></Screen>;

  async function act(fn: (id: string) => Promise<Order>) {
    setBusy(true); setErr(null);
    try { q.setData(await fn(o!.id)); } catch (e) { setErr(e instanceof Error ? e.message : 'Alınmadı'); } finally { setBusy(false); }
  }

  const buyer = o.role === 'buyer';
  const done = ['completed', 'refunded', 'cancelled'].includes(o.status);
  const canConfirm = buyer && ['shipped', 'delivered'].includes(o.status);
  const canDispute = buyer && ['paid_escrow', 'shipped', 'delivered'].includes(o.status);
  const canCancel = buyer && ['pending_payment', 'paid_escrow'].includes(o.status);
  const canShip = !buyer && o.status === 'paid_escrow';

  let footer;
  if (done) footer = <Button label="Vitrinə qayıt" variant="secondary" onPress={() => goHome()} />;
  else footer = (
    <>
      {err ? <Text variant="caption" color={colors.status.danger}>{err}</Text> : null}
      {canShip ? <Button label={o.delivery === 'courier' ? 'Göndərdim' : 'Təhvil verdim'} variant="emerald" loading={busy} onPress={() => act(markShipped)} testID="ship" /> : null}
      {canConfirm ? <Button label="Məhsulu qəbul edirəm" variant="emerald" loading={busy} onPress={() => act(confirmOrder)} testID="accept" /> : null}
      {canDispute ? <Button label="Problem var" variant="ghost" onPress={() => router.push({ pathname: '/order/dispute', params: { id: o.id } })} testID="problem" /> : null}
      {canCancel && !canConfirm ? <Button label="Sifarişi ləğv et" variant="ghost" loading={busy} onPress={() => act(cancelOrder)} testID="cancel" /> : null}
    </>
  );

  const banner = o.status === 'disputed'
    ? { bg: colors.status.warning, Icon: ShieldAlert, title: 'Mübahisə açılıb', text: 'Pul donduruldu. Komandamız 48 saat ərzində qərar verəcək.' }
    : o.status === 'completed'
      ? { bg: colors.brand.emerald, Icon: ShieldCheck, title: 'Sifariş tamamlandı', text: buyer ? 'Pul satıcıya köçürüldü. Rəy yazmağı unutmayın.' : 'Pul balansınıza köçürüldü.' }
      : o.status === 'refunded' || o.status === 'cancelled'
        ? { bg: colors.text.secondary, Icon: ShieldCheck, title: STATUS_LABEL[o.status], text: o.status === 'refunded' ? 'Pul alıcının kartına qaytarılır.' : 'Sifariş ləğv edildi.' }
        : o.status === 'shipped'
          ? { bg: colors.brand.ink, Icon: Truck, title: buyer ? 'Məhsul yoldadır' : 'Göndərildi', text: buyer ? 'Gələndə yoxlayıb “Qəbul edirəm” düyməsini basın.' : 'Alıcı qəbul edəndə pul sizə keçəcək.' }
          : { bg: colors.brand.ink, Icon: ShieldCheck, title: STATUS_LABEL[o.status], text: buyer ? 'Satıcı 24 saat ərzində göndərməlidir.' : 'Məhsulu 24 saat ərzində göndərin.' };

  return (
    <Screen header={<NavBar title={`Sifariş ${o.number}`} />} footer={footer}>
      <View style={styles.item}>
        <ProductImage tint={o.tint} uri={o.photoUrl} iconSize={16} style={styles.thumb} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="bodyMedium" numberOfLines={2}>{o.title}</Text>
          <Text variant="title">{formatPrice(o.total)}</Text>
          <Text variant="caption" color={colors.text.secondary}>{buyer ? 'Alırsınız' : 'Satırsınız'} · {o.delivery === 'courier' ? 'Kuryer' : 'Görüş'}</Text>
        </View>
      </View>

      <View style={[styles.banner, { backgroundColor: banner.bg }]} testID={`status-${o.status}`}>
        <View style={styles.bannerIcon}><banner.Icon size={22} color={colors.text.inverse} strokeWidth={1.8} /></View>
        <View style={{ flex: 1 }}>
          <Text variant="title" color={colors.text.inverse}>{banner.title}</Text>
          <Text variant="caption" color="rgba(255,255,255,0.85)">{banner.text}</Text>
        </View>
      </View>

      {!['refunded', 'cancelled'].includes(o.status) ? <View style={styles.card}><Timeline steps={steps(o)} /></View> : null}

      {!buyer ? (
        <View style={styles.card} testID="seller-payout">
          <View style={styles.row}><Text variant="body" color={colors.text.secondary}>Məhsulun qiyməti</Text><Text variant="body">{formatPrice(o.amount)}</Text></View>
          <View style={styles.row}><Text variant="body" color={colors.text.secondary}>Vitrin komissiyası</Text><Text variant="body">−{formatPrice(o.commission)}</Text></View>
          <View style={[styles.row, { marginTop: 4 }]}><Text variant="bodyMedium">Sizə çatacaq</Text><Text variant="title">{formatPrice(o.sellerPayout)}</Text></View>
        </View>
      ) : null}

      {o.address && !buyer ? <Text variant="caption" color={colors.text.secondary} style={{ marginTop: 12 }}>Ünvan: {o.address}</Text> : null}

      {canConfirm ? (
        <View style={{ marginTop: 16, marginBottom: 8 }}>
          <InfoBox>Qəbul etməsəniz, 24 saat sonra problem bildirmək imkanı bağlanır və pul avtomatik satıcıya keçir.</InfoBox>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 12, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  thumb: { width: 56, aspectRatio: 4 / 5, borderRadius: radius.sm },
  banner: { flexDirection: 'row', gap: 12, alignItems: 'center', marginTop: 16, padding: 16, borderRadius: radius.lg },
  bannerIcon: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  card: { marginTop: 16, padding: 18, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
});
