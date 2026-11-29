import { StyleSheet, View } from 'react-native';
import { goHome } from '@/navigation';
import { useBackToHome } from '@/hooks/useHardwareBack';
import { router, useLocalSearchParams } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import { Button, Screen, Text, Timeline } from '@/components';
import { formatPrice } from '@/data/mock';
import { colors, radius } from '@/theme';

/** 23 · Ödəniş uğurlu */
export default function PaymentSuccess() {
  useBackToHome();
  const { id = 'o1', total = '0' } = useLocalSearchParams<{ id?: string; total?: string }>();
  return (
    <Screen footer={
      <>
        <Button label="Sifarişi izlə" onPress={() => router.replace({ pathname: '/order/[id]', params: { id } })} testID="track-order" />
        <Button label="Vitrinə qayıt" variant="ghost" onPress={() => goHome()} />
      </>
    }>
      <View style={{ alignItems: 'center', marginTop: 24 }}>
        <View style={styles.ring}><ShieldCheck size={40} color={colors.text.inverse} strokeWidth={1.8} /></View>
        <Text variant="h24" align="center" style={{ marginTop: 20 }}>Ödəniş qəbul olundu</Text>
        <Text variant="body" color={colors.text.secondary} align="center" style={{ marginTop: 6 }}>
          {formatPrice(Number(total))} qorunur (sınaq ödənişi, bank hələ qoşulmayıb). Məhsulu qəbul edənə qədər satıcıya keçmir.
        </Text>
      </View>
      <View style={styles.card}>
        <Timeline steps={[
          { title: 'Ödənildi', meta: 'İndi', state: 'done' },
          { title: 'Satıcı göndərir', meta: '24 saat ərzində', state: 'current' },
          { title: 'Siz qəbul edirsiniz', meta: 'Məhsulu yoxlayın', state: 'todo' },
          { title: 'Pul satıcıya keçir', state: 'todo' },
        ]} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  ring: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.brand.emerald, alignItems: 'center', justifyContent: 'center' },
  card: { marginTop: 28, padding: 18, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
});
