import { StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { colors } from '@/theme';
import { Text } from './Text';

export function CheckList({ items, color = colors.brand.emerald, textColor = colors.text.primary }: { items: string[]; color?: string; textColor?: string }) {
  return (
    <View style={{ gap: 12 }}>
      {items.map((t) => (
        <View key={t} style={styles.row}>
          <Check size={18} color={color} strokeWidth={2.2} />
          <Text variant="body" color={textColor} style={{ flex: 1 }}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: 10, alignItems: 'center' } });
