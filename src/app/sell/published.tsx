import { StyleSheet, View } from 'react-native';
import { goHome } from '@/navigation';
import { useBackToHome } from '@/hooks/useHardwareBack';
import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { Badge, Button, ProductImage, Screen, Text } from '@/components';
import { formatPrice } from '@/data/mock';
import { colors, radius, shadow } from '@/theme';

/** 21 · Elan dərc olundu */
export default function Published() {
  useBackToHome();
  const { id, title = 'Elan', price = '0', photo } = useLocalSearchParams<{ id?: string; title?: string; price?: string; photo?: string }>();
  return (
    <Screen contentStyle={{ justifyContent: 'center' }}
      footer={
        <>
          <Button label="Elana bax" onPress={() => id && router.replace({ pathname: '/product/[id]', params: { id } })} disabled={!id} testID="view-listing" />
          <Button label="Vitrinə qayıt" variant="ghost" onPress={() => goHome()} testID="back-home" />
        </>
      }>
      <View style={{ alignItems: 'center' }}>
        <View style={styles.ring}><Check size={36} color={colors.text.inverse} strokeWidth={2.6} /></View>
        <Text variant="h24" align="center" style={{ marginTop: 20 }}>Elanınız dərc olundu!</Text>
        <Text variant="body" color={colors.text.secondary} align="center" style={{ marginTop: 6 }}>
          Elan artıq vitrindədir. Alıcı yazanda “Mesajlar”da görəcəksiniz.
        </Text>
      </View>
      <View style={styles.card}>
        <ProductImage tint={['#B7C3DD', '#F2EFEA']} uri={photo || undefined} iconSize={20} style={styles.img} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="bodyMedium" numberOfLines={2}>{title}</Text>
          <Text variant="title">{formatPrice(Number(price))}</Text>
          <Badge kind="escrow" />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  ring: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.brand.emerald, alignItems: 'center', justifyContent: 'center' },
  card: { marginTop: 28, flexDirection: 'row', gap: 14, padding: 12, borderRadius: radius.lg, backgroundColor: colors.bg.surface, alignItems: 'center', ...shadow.card },
  img: { width: 72, aspectRatio: 4 / 5, borderRadius: radius.sm },
});
