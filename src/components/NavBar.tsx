import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { colors, screenPadding } from '@/theme';
import { IconButton } from './IconButton';
import { Text } from './Text';

type Props = { title?: string; right?: ReactNode; onBack?: () => void; dark?: boolean };

export function NavBar({ title, right, onBack, dark }: Props) {
  return (
    <View style={styles.bar}>
      <IconButton label="Geri" onPress={onBack ?? (() => router.back())}>
        <ChevronLeft size={22} color={colors.text.primary} strokeWidth={1.8} />
      </IconButton>
      <Text variant="title" color={dark ? colors.text.inverse : colors.text.primary} style={styles.title} numberOfLines={1}>
        {title ?? ''}
      </Text>
      <View style={styles.side}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: screenPadding - 4 },
  title: { flex: 1, textAlign: 'center' },
  side: { width: 44, alignItems: 'flex-end' },
});
