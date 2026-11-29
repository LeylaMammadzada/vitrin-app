import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AtSign, BadgeCheck, BarChart3, Bell, FileText, Heart, LayoutGrid, LogOut, Package, Settings, ShieldCheck, Trash2, UserPen } from 'lucide-react-native';
import { Avatar, Badge, ListRow, Screen, Text } from '@/components';
import { colors, radius } from '@/theme';
import { formatPrice } from '@/data/mock';
import { useAsync, useReloadOnFocus } from '@/hooks/useAsync';
import { formatAzPhone } from '@/services/auth';
import { LIVE } from '@/services/db';
import { useFavoriteIds } from '@/services/favorites';
import { fetchMyListings } from '@/services/listings';
import { fetchMyOrders } from '@/services/orders';
import { useSession } from '@/store/session';

const KYC_TEXT = { none: 'Təsdiqlənməyib · satmaq üçün lazımdır', pending: 'Yoxlanılır', verified: 'Təsdiqlənmiş', rejected: 'Rədd edildi · yenidən göndərin' } as const;

/** 28 · Profil (real data) */
export default function Profile() {
  if (!LIVE) return <MockProfile />;
  return <LiveProfile />;
}

function LiveProfile() {
  const { profile, phone, kycStatus, kycMethod, userId, signOut } = useSession();
  const favs = useFavoriteIds();
  const orders = useAsync(async () => (userId ? fetchMyOrders() : []), [userId]);
  const listings = useAsync(async () => (userId && kycStatus === 'verified' ? fetchMyListings() : []), [userId, kycStatus]);
  useReloadOnFocus(orders.reload);
  const ic = (I: typeof Heart) => <I size={18} color={colors.text.primary} strokeWidth={1.8} />;

  if (!userId) {
    return (
      <Screen edges={['top']}>
        <Text variant="h24" style={{ marginTop: 16 }}>Profil</Text>
        <Text variant="body" color={colors.text.secondary} style={{ marginTop: 6 }}>Sifarişlər, seçilmişlər və mesajlar üçün daxil olun.</Text>
        <Pressable style={[styles.payout, { alignSelf: 'flex-start', marginTop: 16, backgroundColor: colors.brand.ink }]} onPress={() => router.push('/welcome')}>
          <Text variant="captionMedium" color={colors.text.inverse}>Daxil ol</Text>
        </Pressable>
      </Screen>
    );
  }

  const name = profile?.fullName || (profile?.handle ? `@${profile.handle}` : phone ? `+994 ${formatAzPhone(phone)}` : 'Profil');
  const mine = orders.data ?? [];
  const sell = mine.filter((o) => o.role === 'seller');
  const held = sell.filter((o) => ['paid_escrow', 'shipped', 'delivered', 'disputed'].includes(o.status)).reduce((s, o) => s + o.amount, 0);
  const earned = sell.filter((o) => o.status === 'completed').reduce((s, o) => s + o.amount, 0);
  const active = (listings.data ?? []).filter((l) => l.status === 'active').length;
  const inTransit = mine.filter((o) => o.role === 'buyer' && ['paid_escrow', 'shipped'].includes(o.status)).length;
  const isSeller = kycStatus === 'verified';

  return (
    <Screen edges={['top']}>
      <View style={styles.head}>
        <Avatar name={name} size={72} gold={profile?.isBlogger} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="h20">{name}</Text>
          <Text variant="caption" color={colors.text.secondary}>
            {[profile?.handle ? `@${profile.handle}` : null, profile?.createdAt ? `${new Date(profile.createdAt).getFullYear()}-dən` : null].filter(Boolean).join(' · ')}
          </Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>{isSeller ? <Badge kind="verified" /> : null}{profile?.isBlogger ? <Badge kind="blogger" /> : null}</View>
        </View>
      </View>

      {isSeller ? (
        <View style={styles.balance}>
          <View style={styles.balanceTop}>
            <View>
              <Text variant="caption" color="rgba(255,255,255,0.7)">Satışlardan</Text>
              <Text variant="display" color={colors.text.inverse}>{formatPrice(earned)}</Text>
            </View>
            <Pressable style={styles.payout} onPress={() => router.push('/payout')} testID="payout"><Text variant="captionMedium" color={colors.brand.ink}>Hesabım</Text></Pressable>
          </View>
          <View style={styles.split}>
            <View style={{ flex: 1 }}>
              <Text variant="caption" color="rgba(255,255,255,0.7)">Qorunur (escrow)</Text>
              <Text variant="title" color={colors.text.inverse}>{formatPrice(held)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="caption" color="rgba(255,255,255,0.7)">Satış sayı</Text>
              <Text variant="title" color={colors.text.inverse}>{profile?.salesCount ?? 0}</Text>
            </View>
          </View>
        </View>
      ) : null}

      <View style={styles.list}>
        {isSeller ? <ListRow icon={ic(BarChart3)} title="Satıcı paneli" subtitle="Gözləyən sifarişlər, baxışlar" onPress={() => router.push('/seller')} testID="open-seller" /> : null}
        {isSeller ? <ListRow icon={ic(LayoutGrid)} title="Elanlarım" subtitle={`${active} aktiv`} onPress={() => router.push('/seller')} /> : null}
        <ListRow icon={ic(Package)} title="Sifarişlərim" subtitle={inTransit ? `${inTransit} yolda` : 'Aldıqlarım və satdıqlarım'} onPress={() => router.push('/orders')} testID="open-orders" />
        <ListRow icon={ic(Heart)} title="Seçilmişlər" subtitle={`${favs.size} məhsul`} onPress={() => router.push('/favorites')} last testID="open-favorites" />
      </View>

      <View style={styles.list}>
        <ListRow icon={<BadgeCheck size={18} color={isSeller ? colors.brand.emerald : colors.text.tertiary} strokeWidth={1.8} />} title="Satıcı doğrulaması"
          subtitle={`${KYC_TEXT[kycStatus]}${isSeller && kycMethod ? ` · ${kycMethod === 'sima' ? 'SİMA' : 'Vəsiqə'}` : ''}`}
          onPress={isSeller || kycStatus === 'pending' ? undefined : () => router.push('/kyc')} />
        <ListRow icon={ic(Bell)} title="Bildirişlər" subtitle="Mesajlar, sifarişlər, doğrulama" onPress={() => router.push('/notifications')} testID="open-notifications" />
        <ListRow icon={ic(UserPen)} title="Profili düzəlt" subtitle="Ad, istifadəçi adı, rayon" onPress={() => router.push('/profile-edit')} testID="edit-profile" />
        {profile?.instagram ? <ListRow icon={ic(AtSign)} title="Instagram" subtitle={`@${profile.instagram}`} /> : null}
        <ListRow icon={ic(ShieldCheck)} title="Məxfilik siyasəti" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })} />
        <ListRow icon={ic(FileText)} title="İstifadə şərtləri" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })} />
        <ListRow icon={ic(LogOut)} title="Çıxış" onPress={() => { signOut(); router.replace('/welcome'); }} last testID="sign-out" />
      </View>
      <View style={[styles.list, { marginBottom: 24 }]}>
        <ListRow icon={ic(ShieldCheck)} title="Məxfilik siyasəti" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })} testID="open-privacy" />
        <ListRow icon={ic(FileText)} title="İstifadə şərtləri" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })} testID="open-terms" />
        <ListRow icon={<Trash2 size={18} color={colors.status.danger} strokeWidth={1.8} />} title="Hesabı sil" onPress={() => router.push('/account-delete')} testID="open-delete-account" last />
      </View>
    </Screen>
  );
}

/** 28 · Profil — mock (demo) versiyası */
function MockProfile() {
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
          <Pressable style={styles.payout} onPress={() => router.push('/payout')}><Text variant="captionMedium" color={colors.brand.ink}>Hesabım</Text></Pressable>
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
        <ListRow icon={ic(Package)} title="Sifarişlərim" subtitle="Aldıqlarım və satdıqlarım" onPress={() => router.push('/orders')} testID="open-orders" />
        <ListRow icon={ic(Heart)} title="Seçilmişlər" subtitle="24 məhsul" last />
      </View>

      <View style={[styles.list, { marginBottom: 24 }]}>
        <ListRow icon={<BadgeCheck size={18} color={colors.brand.emerald} strokeWidth={1.8} />} title="Doğrulama" subtitle="Təsdiqlənmiş · SİMA" />
        <ListRow icon={ic(Bell)} title="Bildirişlər" subtitle="Mesajlar, sifarişlər, doğrulama" onPress={() => router.push('/notifications')} testID="open-notifications" />
        <ListRow icon={ic(AtSign)} title="Instagram" subtitle="@aysel.style qoşulub" />
        <ListRow icon={ic(Settings)} title="Ayarlar" last />
      </View>

      <View style={[styles.list, { marginTop: 0, marginBottom: 24 }]}>
        <ListRow icon={ic(ShieldCheck)} title="Məxfilik siyasəti" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })} testID="open-privacy" />
        <ListRow icon={ic(FileText)} title="İstifadə şərtləri" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })} testID="open-terms" />
        <ListRow icon={<Trash2 size={18} color={colors.status.danger} strokeWidth={1.8} />} title="Hesabı sil" onPress={() => router.push('/account-delete')} testID="open-delete-account" last />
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
