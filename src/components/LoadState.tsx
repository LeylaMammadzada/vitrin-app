import { ActivityIndicator, View } from 'react-native';
import { colors } from '@/theme';
import { Button } from './Button';
import { Text } from './Text';

/** Yüklənir / xəta / boş vəziyyətləri üçün ortaq blok */
export function LoadState({ loading, error, empty, emptyTitle = 'Hələ heç nə yoxdur', emptyText, onRetry }: {
  loading?: boolean; error?: string | null; empty?: boolean; emptyTitle?: string; emptyText?: string; onRetry?: () => void;
}) {
  if (loading) return <View style={{ paddingVertical: 48 }}><ActivityIndicator color={colors.text.tertiary} /></View>;
  if (error) {
    return (
      <View style={{ paddingVertical: 40, gap: 10 }} testID="load-error">
        <Text variant="title" align="center">Yüklənmədi</Text>
        <Text variant="caption" color={colors.text.secondary} align="center">{error}</Text>
        {onRetry ? <Button label="Yenidən cəhd et" variant="secondary" onPress={onRetry} /> : null}
      </View>
    );
  }
  if (empty) {
    return (
      <View style={{ paddingVertical: 48, gap: 6 }}>
        <Text variant="title" align="center">{emptyTitle}</Text>
        {emptyText ? <Text variant="caption" color={colors.text.secondary} align="center">{emptyText}</Text> : null}
      </View>
    );
  }
  return null;
}
