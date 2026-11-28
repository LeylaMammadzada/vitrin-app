import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Badge, Button, NavBar, ProductImage, Screen, Text } from '@/components';
import { formatPrice, products } from '@/data/mock';
import { colors } from '@/theme';

/** 13/14 · Məhsul detalı (Sprint 1: sadə önizləmə; tam versiya Sprint 2) */
export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = products.find((x) => x.id === id);
  if (!p) return <Screen header={<NavBar />}><Text>Elan tapılmadı</Text></Screen>;

  return (
    <Screen header={<NavBar />} footer={<Button label="Al · pul qorunur" variant="emerald" onPress={() => {}} />}>
      <ProductImage tint={p.tint} style={styles.image} iconSize={40} />
      <View style={styles.badges}>
        {p.imeiChecked ? <Badge kind="imei" /> : null}
        <Badge kind="escrow" />
        {p.sellerVerified ? <Badge kind="verified" /> : null}
      </View>
      <Text variant="h20" style={{ marginTop: 12 }}>{p.title}</Text>
      <Text variant="h24" style={{ marginTop: 4 }}>{formatPrice(p.price)}</Text>
      <Text variant="caption" color={colors.text.secondary} style={{ marginTop: 8 }}>Satıcı: {p.seller}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', aspectRatio: 4 / 5, marginTop: 4 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 },
});
