import { StyleSheet, View } from 'react-native';
import { colors, radius } from '@/theme';

/** Addım göstəricisi: KYC və AI elan axını üçün xətlər */
export function Stepper({ total, current, dark }: { total: number; current: number; dark?: boolean }) {
  return (
    <View style={styles.row} accessibilityLabel={`Addım ${current}/${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.seg, { backgroundColor: i < current ? (dark ? colors.text.inverse : colors.brand.ink) : dark ? 'rgba(255,255,255,0.25)' : colors.border.default }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  seg: { flex: 1, height: 4, borderRadius: radius.full },
});
