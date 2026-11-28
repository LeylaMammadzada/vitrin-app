import { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { colors } from '@/theme';
import { Text } from './Text';

type Props = { icon: ReactNode; title: string; subtitle?: string; right?: ReactNode; onPress?: () => void; last?: boolean; testID?: string };

export function ListRow({ icon, title, subtitle, right, onPress, last, testID }: Props) {
  return (
    <Pressable testID={testID} onPress={onPress} style={({ pressed }) => [styles.row, !last && styles.border, pressed && { opacity: 0.7 }]}>
      <View style={styles.icon}>{icon}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyMedium">{title}</Text>
        {subtitle ? <Text variant="caption" color={colors.text.secondary}>{subtitle}</Text> : null}
      </View>
      {right}
      <ChevronRight size={18} color={colors.text.tertiary} strokeWidth={1.8} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16 },
  border: { borderBottomWidth: 1, borderBottomColor: colors.border.default },
  icon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.bg.muted, alignItems: 'center', justifyContent: 'center' },
});
