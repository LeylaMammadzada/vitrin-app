import { Pressable, Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { AtSign, BadgeCheck, BarChart3, Bell, FileText, Heart, Languages, LayoutGrid, LogOut, Package, Settings, Share2, ShieldCheck, Store, Trash2 } from 'lucide-react-native';
import { Avatar, Badge, Button, ListRow, Screen, Text } from '@/components';
import { LOCALES, t, useLocale } from '@/i18n';
import { storeShareUrl } from '@/services/share';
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
  const locale = useLocale();
  const favs = useFavoriteIds();
  const orders = useAsync(async () => (userId ? fetchMyOrders() : []), [userId]);
  const listings = useAsync(async () => (userId && kycStatus === 'verified' ? fetchMyListings() : []), [userId, kycStatus]);
  useReloadOnFocus(orders.reload);
  const ic = (I: typeof Heart) => <I size={18} color={colors.text.primary} strokeWidth={1.6} />;

  if (!userId) {
    return (
      <Screen edges={['top']}>
        <Text variant="display" style={{ marginTop: 16 }}>Profil</Text>
        <Text variant="body" color={colors.text.secondary} style={{ marginTop: 6 }}>Sifarişlər, seçilmişlər və mesajlar üçün daxil olun.</Text>
        <View style={{ marginTop: 16, alignSelf: 'flex-start' }}><Button label={t('Daxil ol')} onPress={() => router.push('/welcome')} /></View>
        <View style={styles.list}>
          <ListRow icon={ic(Languages)} title="Dil" subtitle={LOCALES.find((l) => l.code === locale)?.native} onPress={() => router.push('/language')} last testID="open-language" />
        </View>
      </Screen>
    );
  }

  const name = profile?.shopName || profile?.fullName || (profile?.handle ? `@${profile.handle}` : phone ? `+994 ${formatAzPhone(phone)}` : t('Profil'));
  const mine = orders.data ?? [];
  const sell = mine.filter((o) => o.role === 'seller');
  const held = sell.filter((o) => ['paid_escrow', 'shipped', 'delivered', 'disputed'].includes(o.status)).reduce((s, o) => s + o.amount, 0);
  const earned = sell.filter((o) => o.status === 'completed').reduce((s, o) => s + o.amount, 0);
  const active = (listings.data ?? []).filter((l) => l.status === 'active').length;
  const inTransit = mine.filter((o) => o.role === 'buyer' && ['paid_escrow', 'shipped'].includes(o.status)).length;
  const isSeller = kycStatus === 'verified';
  const storeHandle = profile?.handle ?? userId;
  const shareStore = () => Share.share({ message: t('{0} Vitrin-də: {1}', name, storeShareUrl(storeHandle)) }).catch(() => undefined);

  return (
    <Screen edges={['top']}>
      <View style={styles.topBar}>
        <Text raw variant="title">{profile?.handle ? `@${profile.handle}` : name}</Text>
        <Pressable onPress={() => router.push('/language')} hitSlop={8} style={styles.langPill} testID="lang-pill">
          <Languages size={15} color={colors.text.primary} strokeWidth={1.6} />
          <Text raw variant="micro">{locale.toUpperCase()}</Text>
        </Pressable>
      </View>

      <View style={styles.head}>
        <Avatar name={name} uri={profile?.avatarUrl} size={86} gold={profile?.isBlogger || profile?.isShop} />
        <View style={styles.stats}>
          {[
            [String(isSeller ? active : 0), t('elan')],
            [String(profile?.followerCount ?? 0), t('izləyici')],
            [String(profile?.salesCount ?? 0), t('satış')],
          ].map(([v, l]) => (
            <View key={l} style={styles.stat}>
              <Text raw variant="h20">{v}</Text>
              <Text raw variant="micro" color={colors.text.secondary}>{l}</Text>
            </View>
          ))}
        </View>
      </View>
      <Text raw variant="editorial" style={{ marginTop: 12 }}>{name}</Text>
      {profile?.bio ? <Text raw variant="caption" color={colors.text.secondary} style={{ marginTop: 2 }}>{profile.bio}</Text> : null}
      <View style={styles.badges}>
        {isSeller ? <Badge kind="verified" /> : null}
        {profile?.isShop ? <Badge kind="shop" /> : null}
        {profile?.isBlogger ? <Badge kind="blogger" /> : null}
      </View>
      <View style={styles.actions}>
        <View style={{ flex: 1 }}><Button label={t('Profili düzəlt')} variant="secondary" size="sm" onPress={() => router.push('/profile-edit')} testID="edit-profile" /></View>
        {isSeller ? <View style={{ flex: 1 }}><Button label={t('Vitrinim')} variant="secondary" size="sm" onPress={() => router.push({ pathname: '/store/[handle]', params: { handle: storeHandle } })} testID="open-my-store" /></View> : null}
        <Pressable style={styles.shareBtn} onPress={shareStore} accessibilityLabel={t('Vitrini paylaş')}><Share2 size={18} color={colors.text.primary} strokeWidth={1.6} /></Pressable>
      </View>

      {isSeller ? (
        <View style={styles.balance}>
          <View style={styles.balanceTop}>
            <View>
              <Text variant="eyebrow" color={colors.brand.foil[0]}>Satışlardan</Text>
              <Text raw variant="display" color={colors.brand.ivory}>{formatPrice(earned)}</Text>
            </View>
            <Pressable style={styles.payout} onPress={() => router.push('/payout')} testID="payout"><Text variant="captionMedium" color={colors.brand.ink}>Hesabım</Text></Pressable>
          </View>
          <View style={styles.split}>
            <View style={{ flex: 1 }}>
              <Text variant="caption" color="rgba(247,243,236,0.65)">Qorunur (escrow)</Text>
              <Text raw variant="title" color={colors.brand.ivory}>{formatPrice(held)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="caption" color="rgba(247,243,236,0.65)">Satış sayı</Text>
              <Text raw variant="title" color={colors.brand.ivory}>{profile?.salesCount ?? 0}</Text>
            </View>
          </View>
        </View>
      ) : null}

      <View style={styles.list}>
        {isSeller ? <ListRow icon={ic(BarChart3)} title="Satıcı paneli" subtitle="Gözləyən sifarişlər, baxışlar" onPress={() => router.push('/seller')} testID="open-seller" /> : null}
        {isSeller ? <ListRow icon={ic(LayoutGrid)} title="Elanlarım" subtitle={t('{0} aktiv', active)} onPress={() => router.push('/seller')} /> : null}
        <ListRow icon={ic(Package)} title="Sifarişlərim" subtitle={inTransit ? t('{0} yolda', inTransit) : t('Aldıqlarım və satdıqlarım')} onPress={() => router.push('/orders')} testID="open-orders" />
        <ListRow icon={ic(Heart)} title="Seçilmişlər" subtitle={t('{0} məhsul', favs.size)} onPress={() => router.push('/favorites')} last testID="open-favorites" />
      </View>

      <View style={styles.list}>
        {!profile?.isShop ? <ListRow icon={ic(Store)} title="Mağaza ol" subtitle="Yerli butik: yeni məhsullar, ölçü və stok" onPress={() => router.push('/become-shop')} testID="open-become-shop" /> : null}
        <ListRow icon={<BadgeCheck size={18} color={isSeller ? colors.brand.emerald : colors.text.tertiary} strokeWidth={1.6} />} title="Satıcı doğrulaması"
          subtitle={`${t(KYC_TEXT[kycStatus])}${isSeller && kycMethod ? ` · ${kycMethod === 'sima' ? 'SİMA' : t('Vəsiqə')}` : ''}`}
          onPress={isSeller || kycStatus === 'pending' ? undefined : () => router.push('/kyc')} />
        <ListRow icon={ic(Bell)} title="Bildirişlər" subtitle="Mesajlar, sifarişlər, doğrulama" onPress={() => router.push('/notifications')} testID="open-notifications" />
        <ListRow icon={ic(Languages)} title="Dil" subtitle={LOCALES.find((l) => l.code === locale)?.native} onPress={() => router.push('/language')} testID="open-language" />
        {profile?.instagram ? <ListRow icon={ic(AtSign)} title="Instagram" subtitle={`@${profile.instagram}`} /> : null}
        <ListRow icon={ic(LogOut)} title="Çıxış" onPress={() => { signOut(); router.replace('/welcome'); }} last testID="sign-out" />
      </View>
      <View style={[styles.list, { marginBottom: 24 }]}>
        <ListRow icon={ic(ShieldCheck)} title="Məxfilik siyasəti" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })} testID="open-privacy" />
        <ListRow icon={ic(FileText)} title="İstifadə şərtləri" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })} testID="open-terms" />
        <ListRow icon={<Trash2 size={18} color={colors.status.danger} strokeWidth={1.6} />} title="Hesabı sil" onPress={() => router.push('/account-delete')} testID="open-delete-account" last />
      </View>
      <AppVersion />
    </Screen>
  );
}

/** Versiya: hansı APK-nın quraşdırıldığını yoxlamaq üçün */
function AppVersion() {
  const extra = (Constants.expoConfig?.extra ?? {}) as { build?: string; commit?: string };
  const v = [Constants.expoConfig?.version, extra.build ? `#${extra.build}` : null, extra.commit].filter(Boolean).join(' · ');
  return <Text raw variant="micro" color={colors.text.tertiary} align="center" style={{ marginBottom: 24 }} testID="app-version">Vitrin {v}</Text>;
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
        <ListRow icon={ic(Languages)} title="Dil" onPress={() => router.push('/language')} />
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
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  langPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 30, borderRadius: 15, borderWidth: 1, borderColor: colors.border.default },
  head: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 16 },
  stats: { flex: 1, flexDirection: 'row', justifyContent: 'space-around' },
  stat: { alignItems: 'center', gap: 1 },
  badges: { flexDirection: 'row', gap: 6, marginTop: 8 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14 },
  shareBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.border.strong, alignItems: 'center', justifyContent: 'center' },
  balance: { marginTop: 20, padding: 18, borderRadius: radius.lg, backgroundColor: colors.brand.ink, gap: 16 },
  balanceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  payout: { backgroundColor: colors.brand.foil[0], borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  split: { flexDirection: 'row', paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.14)' },
  list: { marginTop: 16, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default, overflow: 'hidden' },
});
