import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AtSign, BadgeCheck, BarChart3, FileText, Heart, LayoutGrid, Package, Settings, ShieldCheck } from 'lucide-react-native';
import { Avatar, Badge, ListRow, Screen, Text } from '@/components';
import { colors, radius } from '@/theme';

/** 28 · Profil (mock: blogger satıcı profili) */
export default function Profile() {
  const ic = (I: typeof Heart) => <I size={18} color={colors.text.primary} strokeWidth={1.8} />;
  return (
    <Screen edges={['top']}>
      <View style={styles.head}>
        <Avatar name="Aysel" size={72} gold />
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="h20">Aysel Məmmədova</Text>
          <Text variant="caption" color={colors.text.secondary}>@aysel.style · 2024-dən</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}><Badge kind="verified" /><Badge kind="blogger" /></View>
        </View>
      </View>

      <View style={styles.balance}>
        <View style={styles.balanceTop}>
          <View>
            <Text variant="caption" color="rgba(255,255,255,0.7)">Balans</Text>
            <Text variant="display" color={colors.text.inverse}>1 240 ₼</Text>
          </View>
          <Pressable style={styles.payout}><Text variant="captionMedium" color={colors.brand.ink}>Karta köçür</Text></Pressable>
        </View>
        <View style={styles.split}>
          <View style={{ flex: 1 }}>
            <Text variant="caption" color="rgba(255,255,255,0.7)">Qorunur</Text>
            <Text variant="title" color={colors.text.inverse}>380 ₼</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="caption" color="rgba(255,255,255,0.7)">Çıxarıla bilər</Text>
            <Text variant="title" color={colors.text.inverse}>860 ₼</Text>
          </View>
        </View>
      </View>

      <View style={styles.list}>
        <ListRow icon={ic(BarChart3)} title="Satıcı paneli" subtitle="Baxışlar, satışlar, gözləyən sifarişlər" onPress={() => router.push('/seller')} testID="open-seller" />
        <ListRow icon={ic(LayoutGrid)} title="Elanlarım" subtitle="12 aktiv · 3 qaralama" />
        <ListRow icon={ic(Package)} title="Sifarişlərim" subtitle="1 yolda" onPress={() => router.push({ pathname: '/order/[id]', params: { id: 'p1' } })} />
        <ListRow icon={ic(Heart)} title="Seçilmişlər" subtitle="24 məhsul" last />
      </View>

      <View style={[styles.list, { marginBottom: 24 }]}>
        <ListRow icon={<BadgeCheck size={18} color={colors.brand.emerald} strokeWidth={1.8} />} title="Doğrulama" subtitle="Təsdiqlənmiş · SİMA" />
        <ListRow icon={ic(AtSign)} title="Instagram" subtitle="@aysel.style qoşulub" />
        <ListRow icon={ic(Settings)} title="Ayarlar" last />
      </View>

      <View style={[styles.list, { marginTop: 0, marginBottom: 24 }]}>
        <ListRow icon={ic(ShieldCheck)} title="Məxfilik siyasəti" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })} testID="open-privacy" />
        <ListRow icon={ic(FileText)} title="İstifadə şərtləri" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })} testID="open-terms" last />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 16 },
  balance: { marginTop: 20, padding: 18, borderRadius: radius.lg, backgroundColor: colors.brand.ink, gap: 16 },
  balanceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  payout: { backgroundColor: colors.text.inverse, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  split: { flexDirection: 'row', paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.14)' },
  list: { marginTop: 16, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default, overflow: 'hidden' },
});
