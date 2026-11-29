import { StyleSheet, View } from 'react-native';
import { BadgeCheck, Recycle, ShieldCheck, Smartphone, Sparkles, Star, Store } from 'lucide-react-native';
import { colors, radius } from '@/theme';
import { Text } from './Text';

export type BadgeKind = 'verified' | 'imei' | 'escrow' | 'blogger' | 'new' | 'recommended' | 'shop' | 'preloved';

const config: Record<BadgeKind, { label: string; bg: string; fg: string; Icon?: typeof BadgeCheck }> = {
  verified: { label: 'Təsdiqlənmiş', bg: colors.brand.emeraldSoft, fg: colors.brand.emerald, Icon: BadgeCheck },
  imei: { label: 'IMEI yoxlanılıb', bg: colors.brand.emeraldSoft, fg: colors.brand.emerald, Icon: Smartphone },
  escrow: { label: 'Pul qorunur', bg: colors.brand.emeraldSoft, fg: colors.brand.emerald, Icon: ShieldCheck },
  blogger: { label: 'Blogger', bg: colors.brand.goldSoft, fg: colors.brand.goldDeep, Icon: Star },
  new: { label: 'Yeni', bg: colors.brand.ink, fg: colors.text.inverse, Icon: Sparkles },
  recommended: { label: 'Tövsiyə', bg: colors.brand.goldSoft, fg: colors.brand.goldDeep },
  shop: { label: 'Mağaza', bg: colors.brand.ink, fg: colors.brand.ivory, Icon: Store },
  preloved: { label: 'Pre-loved', bg: colors.bg.muted, fg: colors.text.secondary, Icon: Recycle },
};

export function Badge({ kind }: { kind: BadgeKind }) {
  const c = config[kind];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      {c.Icon ? <c.Icon size={12} color={c.fg} strokeWidth={2.2} /> : null}
      <Text variant="micro" color={c.fg}>{c.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.full },
});
