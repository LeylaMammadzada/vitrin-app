import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { colors } from '@/theme';
import { Text } from './Text';

type Props = { title: string; subtitle?: string; value: boolean; onChange: (v: boolean) => void; testID?: string };

export function Toggle({ title, subtitle, value, onChange, testID }: Props) {
  return (
    <Pressable style={styles.row} onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyMedium">{title}</Text>
        {subtitle ? <Text variant="caption" color={colors.text.secondary}>{subtitle}</Text> : null}
      </View>
      <Switch testID={testID} value={value} onValueChange={onChange}
        trackColor={{ false: colors.border.strong, true: colors.brand.emerald }} thumbColor={colors.bg.surface}
        // web: aktiv halda dəyirmi düymənin rəngi
        {...({ activeThumbColor: colors.bg.surface } as object)} />
    </Pressable>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 } });
