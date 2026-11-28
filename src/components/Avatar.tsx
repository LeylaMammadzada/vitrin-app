import { StyleSheet, View } from 'react-native';
import { colors } from '@/theme';
import { Text } from './Text';

/** İnisial avatarı; blogger üçün qızılı halqa */
export function Avatar({ name, size = 44, gold, tint }: { name: string; size?: number; gold?: boolean; tint?: string }) {
  return (
    <View style={[styles.base, { width: size, height: size, borderRadius: size / 2, backgroundColor: tint ?? colors.brand.goldSoft }, gold && styles.gold]}>
      <Text variant={size > 56 ? 'h24' : 'title'} color={colors.brand.gold}>{name.trim()[0]?.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  gold: { borderWidth: 2, borderColor: colors.brand.gold },
});
