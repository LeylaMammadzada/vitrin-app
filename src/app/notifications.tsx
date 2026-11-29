import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { BadgeCheck, Bell, MessageCircle, Package } from 'lucide-react-native';
import { NavBar, Screen, Text } from '@/components';
import { AppNotification, useNotifications } from '@/services/notifications';
import { colors, radius } from '@/theme';

const MONTHS = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'İyn', 'İyl', 'Avq', 'Sen', 'Okt', 'Noy', 'Dek'];
const icons = { message: MessageCircle, order: Package, kyc: BadgeCheck } as const;

function when(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'indicə';
  if (m < 60) return `${m} dəq`;
  if (m < 24 * 60) return `${Math.round(m / 60)} saat`;
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** Bildirişlər: mesaj, sifariş statusu, KYC nəticəsi */
export default function Notifications() {
  const { items, loading, unread, markRead, markAllRead } = useNotifications();

  function open(n: AppNotification) {
    markRead(n.id);
    if (n.data?.url?.startsWith('/')) router.push(n.data.url as never);
  }

  return (
    <Screen header={<NavBar title="Bildirişlər" right={unread ? (
      <Pressable onPress={markAllRead} hitSlop={8} testID="notif-read-all">
        <Text variant="captionMedium" color={colors.brand.emerald}>Oxundu</Text>
      </Pressable>
    ) : undefined} />}>
      {loading ? <ActivityIndicator style={{ marginTop: 40 }} color={colors.brand.emerald} /> : null}
      {!loading && items.length === 0 ? (
        <View style={styles.empty}>
          <Bell size={36} color={colors.text.tertiary} strokeWidth={1.5} />
          <Text variant="body" color={colors.text.secondary} align="center">Hələ bildiriş yoxdur. Mesaj və sifariş yenilikləri burada görünəcək.</Text>
        </View>
      ) : null}
      <View style={{ gap: 8, marginTop: 8, marginBottom: 24 }}>
        {items.map((n) => {
          const Icon = icons[n.type as keyof typeof icons] ?? Bell;
          return (
            <Pressable key={n.id} onPress={() => open(n)} testID={`notif-${n.id}`}
              style={({ pressed }) => [styles.item, !n.read_at && styles.unread, pressed && { opacity: 0.7 }]}>
              <View style={styles.icon}><Icon size={18} color={colors.text.primary} strokeWidth={1.8} /></View>
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <Text variant="bodyMedium" numberOfLines={1} style={{ flex: 1 }}>{n.title}</Text>
                  <Text variant="caption" color={colors.text.tertiary}>{when(n.created_at)}</Text>
                </View>
                <Text variant="caption" color={colors.text.secondary} numberOfLines={2}>{n.body}</Text>
              </View>
              {!n.read_at ? <View style={styles.dot} /> : null}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: 12, marginTop: 60, paddingHorizontal: 24 },
  item: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 14, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  unread: { borderColor: colors.brand.emerald },
  icon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.bg.muted, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand.emerald },
});
