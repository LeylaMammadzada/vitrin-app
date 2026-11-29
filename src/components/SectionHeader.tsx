import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '@/theme';
import { Text } from './Text';

/** Bölmə başlığı: istəyə görə kiçik "eyebrow" + serif başlıq + sağda keçid */
export function SectionHeader({ title, eyebrow, action, onAction }: { title: string; eyebrow?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.row}>
      <View style={{ flexShrink: 1, gap: 2 }}>
        {eyebrow ? <Text variant="eyebrow" color={colors.brand.goldDeep}>{eyebrow}</Text> : null}
        <Text variant="h24">{title}</Text>
      </View>
      {action ? (
        <Pressable onPress={onAction} hitSlop={10}>
          <Text variant="captionMedium" color={colors.text.secondary} style={styles.action}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  action: { textDecorationLine: 'underline' },
});
