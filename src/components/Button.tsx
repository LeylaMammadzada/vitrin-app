import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { colors, controlHeight, radius } from '@/theme';
import { Text } from './Text';

type Variant = 'primary' | 'emerald' | 'secondary' | 'ghost';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  testID?: string;
};

const palette: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.brand.ink, fg: colors.text.inverse },
  emerald: { bg: colors.brand.emerald, fg: colors.text.inverse },
  secondary: { bg: colors.bg.surface, fg: colors.text.primary, border: colors.border.strong },
  ghost: { bg: 'transparent', fg: colors.text.primary },
};

export function Button({ label, onPress, variant = 'primary', disabled, loading, icon, testID }: Props) {
  const p = palette[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: p.bg, borderColor: p.border ?? 'transparent', borderWidth: p.border ? 1 : 0 },
        inactive && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text variant="title" color={p.fg} style={styles.label}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { height: controlHeight, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontSize: 16 },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.85 },
});
