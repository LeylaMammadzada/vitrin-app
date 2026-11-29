import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar, LoadState, ProductImage, Screen, Text } from '@/components';
import { useAsync, useReloadOnFocus } from '@/hooks/useAsync';
import { fetchConversations, subscribeInbox } from '@/services/chat';
import { useSession } from '@/store/session';
import { colors, radius } from '@/theme';

type Role = 'buying' | 'selling';

/** 26 · Mesajlar */
export default function Messages() {
  const [role, setRole] = useState<Role>('buying');
  const { userId } = useSession();
  const q = useAsync(() => fetchConversations(), [userId]);
  useReloadOnFocus(q.reload);
  const { reload } = q;
  useEffect(() => subscribeInbox(() => reload()), [reload]);
  const chats = q.data ?? [];
  const list = chats.filter((c) => c.role === role);
  const count = (r: Role) => chats.filter((c) => c.role === r).length;

  return (
    <Screen edges={['top']}>
      <Text variant="display" style={{ marginTop: 16 }}>Mesajlar</Text>
      <View style={styles.seg}>
        {(['buying', 'selling'] as Role[]).map((r) => (
          <Pressable key={r} onPress={() => setRole(r)} style={[styles.segItem, role === r && styles.segOn]} testID={`seg-${r}`}>
            <Text variant="captionMedium" color={role === r ? colors.text.primary : colors.text.secondary}>
              {r === 'buying' ? 'Alıram' : 'Satıram'} · {count(r)}
            </Text>
          </Pressable>
        ))}
      </View>

      <LoadState loading={q.loading && !q.data} error={q.error} onRetry={q.reload} empty={!q.loading && !list.length}
        emptyTitle={userId || !q.data ? 'Mesaj yoxdur' : 'Daxil olun'} emptyText={role === 'buying' ? 'Elanda “Satıcıya yaz” düyməsinə toxunun.' : 'Alıcılar yazanda burada görünəcək.'} />
      <View style={{ marginTop: 8 }}>
        {list.map((c) => {
          return (
            <Pressable key={c.id} style={styles.row} testID={`chat-${c.id}`}
              onPress={() => router.push({ pathname: '/chat/[id]', params: { id: c.id } })}>
              <View>
                <Avatar name={c.name} uri={c.otherAvatar} size={48} />
                <ProductImage tint={c.tint} uri={c.listingPhoto} iconSize={0} style={styles.mini} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <View style={styles.top}>
                  <Text raw variant="bodyMedium" numberOfLines={1} style={{ flex: 1 }}>{c.name}</Text>
                  <Text variant="caption" color={c.unread ? colors.brand.emerald : colors.text.tertiary}>{c.time}</Text>
                </View>
                <View style={styles.top}>
                  <Text raw variant="caption" color={c.unread ? colors.text.primary : colors.text.secondary} numberOfLines={1} style={{ flex: 1 }}>{c.last}</Text>
                  {c.unread ? <View style={styles.badge}><Text variant="micro" color={colors.text.inverse}>{c.unread}</Text></View> : null}
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: 'row', marginTop: 16, backgroundColor: colors.bg.muted, borderRadius: radius.md, padding: 4 },
  segItem: { flex: 1, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.bg.surface },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border.default },
  mini: { position: 'absolute', right: -6, bottom: -6, width: 24, height: 28, borderRadius: 6, borderWidth: 2, borderColor: colors.bg.canvas },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.brand.emerald, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
});
