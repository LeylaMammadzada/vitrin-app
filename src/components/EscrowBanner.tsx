import { StyleSheet, View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { colors, radius } from '@/theme';
import { Text } from './Text';

export function EscrowBanner() {
  return (
    <View style={styles.card}>
      <View style={styles.icon}>
        <ShieldCheck size={22} color={colors.text.inverse} strokeWidth={1.8} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="title" color={colors.text.inverse}>Pul qorunur</Text>
        <Text variant="caption" color="rgba(255,255,255,0.82)">
          Ödənişiniz məhsulu qəbul edənə qədər bankda saxlanılır.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: colors.brand.emerald, borderRadius: radius.lg, padding: 16 },
  icon: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
});
