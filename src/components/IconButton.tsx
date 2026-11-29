import { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors, minTouch, shadow } from '@/theme';

type Props = { children: ReactNode; onPress?: () => void; label: string; testID?: string };

export function IconButton({ children, onPress, label, testID }: Props) {
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={({ pressed }) => [styles.btn, pressed && { opacity: 0.7 }]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: minTouch, height: minTouch, borderRadius: minTouch / 2, backgroundColor: colors.bg.surface, alignItems: 'center', justifyContent: 'center', ...shadow.card },
});
