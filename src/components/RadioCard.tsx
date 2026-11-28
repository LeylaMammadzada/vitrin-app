import { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius } from '@/theme';
import { Text } from './Text';

type Props = { title: string; subtitle?: string; right?: string; icon?: ReactNode; selected: boolean; onPress: () => void; testID?: string };

export function RadioCard({ title, subtitle, right, icon, selected, onPress, testID }: Props) {
  return (
    <Pressable testID={testID} accessibilityRole="radio" accessibilityState={{ checked: selected }} onPress={onPress}
      style={[styles.card, selected && styles.active]}>
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyMedium">{title}</Text>
        {subtitle ? <Text variant="caption" color={colors.text.secondary}>{subtitle}</Text> : null}
      </View>
      {right ? <Text variant="bodyMedium">{right}</Text> : null}
      <View style={[styles.radio, selected && styles.radioOn]}>{selected ? <View style={styles.dot} /> : null}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.md, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  active: { borderColor: colors.brand.ink, borderWidth: 2, padding: 13 },
  icon: { width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colors.bg.muted, alignItems: 'center', justifyContent: 'center' },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border.strong, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.brand.ink, borderWidth: 2 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.brand.ink },
});
