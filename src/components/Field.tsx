import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { colors, controlHeight, radius, type } from '@/theme';
import { Text } from './Text';

type Props = TextInputProps & { label: string; ai?: boolean; hint?: string; error?: string };

/** Label + input. `ai` olduqda sahə AI tərəfindən doldurulub (18-ci ekran). */
export function Field({ label, ai, hint, error, multiline, style, ...rest }: Props) {
  return (
    <View style={{ gap: 6 }}>
      <View style={styles.labelRow}>
        <Text variant="captionMedium" color={colors.text.secondary}>{label}</Text>
        {ai ? (
          <View style={styles.ai}><Sparkles size={11} color={colors.brand.gold} strokeWidth={2.2} /><Text variant="micro" color={colors.brand.gold}>AI</Text></View>
        ) : null}
      </View>
      <TextInput
        {...rest}
        multiline={multiline}
        placeholderTextColor={colors.text.tertiary}
        style={[type.body, styles.input, multiline && styles.multi, ai && styles.aiInput, !!error && styles.err, style]}
      />
      {error ? <Text variant="caption" color={colors.status.danger}>{error}</Text> : hint ? <Text variant="caption" color={colors.text.secondary}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ai: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.brand.goldSoft, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 2 },
  input: { minHeight: controlHeight, borderRadius: radius.control, borderWidth: 1, borderColor: colors.border.default, backgroundColor: colors.bg.surface, paddingHorizontal: 16, color: colors.text.primary },
  multi: { minHeight: 96, paddingTop: 14, paddingBottom: 14, textAlignVertical: 'top' },
  aiInput: { borderColor: '#E6D6BC' },
  err: { borderColor: colors.status.danger },
});
