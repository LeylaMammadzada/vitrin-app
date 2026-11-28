import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Info } from 'lucide-react-native';
import { colors, radius } from '@/theme';
import { Text } from './Text';

export function InfoBox({ children, icon }: { children: string; icon?: ReactNode }) {
  return (
    <View style={styles.box}>
      {icon ?? <Info size={18} color={colors.text.secondary} strokeWidth={1.8} />}
      <Text variant="caption" color={colors.text.secondary} style={{ flex: 1 }}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: colors.bg.muted, borderRadius: radius.md, padding: 14 },
});
