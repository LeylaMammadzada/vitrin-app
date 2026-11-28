import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { goHome } from '@/navigation';
import { router, useLocalSearchParams } from 'expo-router';
import { Truck } from 'lucide-react-native';
import { Button, InfoBox, NavBar, ProductImage, Screen, Text, Timeline, TimelineStep } from '@/components';
import { formatPrice, products } from '@/data/mock';
import { colors, radius } from '@/theme';

/** 24 · Sifariş statusu */
export default function OrderStatus() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = products.find((x) => x.id === id) ?? products[0];
  const [accepted, setAccepted] = useState(false);

  const steps: TimelineStep[] = [
    { title: 'Ödənildi · pul qorunur', meta: '28 Noy, 14:05', state: 'done' },
    { title: 'Satıcı göndərdi', meta: '28 Noy, 17:30', state: 'done' },
    { title: 'Kuryerdə', meta: accepted ? 'Çatdırıldı' : 'Bu gün çatdırılacaq', state: 'done' },
    { title: 'Qəbul edin', meta: accepted ? 'Qəbul etdiniz' : 'Məhsulu yoxlayıb təsdiqləyin', state: accepted ? 'done' : 'current' },
    { title: 'Pul satıcıya keçir', meta: accepted ? 'Köçürüldü' : 'Qəbuldan dərhal sonra', state: accepted ? 'done' : 'todo' },
  ];

  return (
    <Screen header={<NavBar title="Sifariş" />}
      footer={accepted
        ? <Button label="Vitrinə qayıt" variant="secondary" onPress={() => goHome()} />
        : (
          <>
            <Button label="Məhsulu qəbul edirəm" variant="emerald" onPress={() => setAccepted(true)} testID="accept" />
            <Button label="Problem var" variant="ghost" onPress={() => router.push({ pathname: '/order/dispute', params: { id: p.id } })} testID="problem" />
          </>
        )}>
      <View style={styles.item}>
        <ProductImage tint={p.tint} iconSize={16} style={styles.thumb} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="bodyMedium" numberOfLines={2}>{p.title}</Text>
          <Text variant="title">{formatPrice(p.price)}</Text>
        </View>
      </View>

      {!accepted ? (
        <View style={styles.courier}>
          <View style={styles.courierIcon}><Truck size={22} color={colors.text.inverse} strokeWidth={1.8} /></View>
          <View style={{ flex: 1 }}>
            <Text variant="title" color={colors.text.inverse}>Kuryer yoldadır</Text>
            <Text variant="caption" color="rgba(255,255,255,0.8)">Bu gün 12:00–16:00 · Kuryer: Rəşad</Text>
          </View>
        </View>
      ) : (
        <View style={[styles.courier, { backgroundColor: colors.brand.emerald }]}>
          <View style={styles.courierIcon}><Truck size={22} color={colors.text.inverse} strokeWidth={1.8} /></View>
          <View style={{ flex: 1 }}>
            <Text variant="title" color={colors.text.inverse}>Sifariş tamamlandı</Text>
            <Text variant="caption" color="rgba(255,255,255,0.85)">Pul satıcıya köçürüldü. Rəy yazmağı unutmayın.</Text>
          </View>
        </View>
      )}

      <View style={styles.card}><Timeline steps={steps} /></View>

      {!accepted ? (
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
  courier: { flexDirection: 'row', gap: 12, alignItems: 'center', marginTop: 16, padding: 16, borderRadius: radius.lg, backgroundColor: colors.brand.ink },
  courierIcon: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  card: { marginTop: 16, padding: 18, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
});
