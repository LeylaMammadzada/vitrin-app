import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { colors, controlHeight, radius } from '@/theme';
import { Text } from './Text';

type Variant = 'primary' | 'emerald' | 'secondary' | 'ghost' | 'gold';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  testID?: string;
  size?: 'md' | 'sm';
};

const palette: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.brand.ink, fg: colors.text.inverse },
  emerald: { bg: colors.brand.ink, fg: colors.brand.foil[0], border: colors.brand.goldDeep },
  secondary: { bg: colors.bg.surface, fg: colors.text.primary, border: colors.border.strong },
  ghost: { bg: 'transparent', fg: colors.text.primary },
  gold: { bg: '#C9A169', fg: colors.brand.ink },
};

export function Button({ label, onPress, variant = 'primary', disabled, loading, icon, testID, size = 'md' }: Props) {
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
        size === 'sm' && styles.sm,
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
          <Text variant="title" color={p.fg} style={[styles.label, size === 'sm' && styles.labelSm]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { height: controlHeight, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontSize: 15, letterSpacing: 0.2 },
  sm: { height: 40, paddingHorizontal: 14 },
  labelSm: { fontSize: 13.5 },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.85 },
});
