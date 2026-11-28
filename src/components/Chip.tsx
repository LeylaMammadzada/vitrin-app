import { Pressable, StyleSheet } from 'react-native';
import { colors, radius } from '@/theme';
import { Text } from './Text';

type Props = { label: string; selected?: boolean; onPress?: () => void };

export function Chip({ label, selected, onPress }: Props) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!selected }} onPress={onPress}
      style={[styles.chip, selected ? styles.selected : styles.idle]}>
      <Text variant="captionMedium" color={selected ? colors.text.inverse : colors.text.primary}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { height: 36, paddingHorizontal: 16, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  idle: { backgroundColor: colors.bg.surface, borderColor: colors.border.default },
  selected: { backgroundColor: colors.brand.ink, borderColor: colors.brand.ink },
});
