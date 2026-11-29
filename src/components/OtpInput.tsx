import { ComponentRef, useRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { colors, radius } from '@/theme';
import { Text } from './Text';
import { t } from '@/i18n';

type Props = { value: string; onChange: (v: string) => void; length?: number; error?: boolean };

/**
 * 6 xanalı OTP. Görünən xanalar arxasında bir gizli TextInput var:
 * iOS "Mesajlardan kod" avtomatik doldurma (textContentType="oneTimeCode") belə işləyir.
 */
export function OtpInput({ value, onChange, length = 6, error }: Props) {
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <Pressable onPress={() => ref.current?.focus()} accessibilityLabel={t('SMS kod')}>
      <View style={styles.row}>
        {Array.from({ length }, (_, i) => {
          const active = i === value.length;
          return (
            <View key={i} style={[styles.cell, active && styles.active, error && styles.error]}>
              <Text variant="h24">{value[i] ?? ''}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={ref}
        testID="otp-input"
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, length))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        autoFocus
        maxLength={length}
        style={styles.hidden}
        caretHidden
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  cell: { flex: 1, aspectRatio: 0.85, maxHeight: 60, borderRadius: radius.md, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default, alignItems: 'center', justifyContent: 'center' },
  active: { borderColor: colors.brand.ink, borderWidth: 2 },
  error: { borderColor: colors.status.danger },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
});
