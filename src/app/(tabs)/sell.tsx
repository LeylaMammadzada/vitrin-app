import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AtSign, Camera, ChevronRight, Images, Sparkles } from 'lucide-react-native';
import { Button, InfoBox, Screen, Text } from '@/components';
import { LIVE } from '@/services/db';
import { useSession } from '@/store/session';
import { ShieldCheck } from 'lucide-react-native';
import { colors, radius, shadow } from '@/theme';
import { MAX_PHOTOS, pickFromGallery } from '@/services/photos';
import { listingDraft } from '@/store/listingDraft';

/** Qalereya: şəkilləri seç → 4:5 standart → AI (növü AI özü təyin edir) */
async function fromGallery(setBusy: (b: boolean) => void) {
  setBusy(true);
  try {
    const photos = await pickFromGallery(MAX_PHOTOS);
    if (!photos.length) return;
    listingDraft.reset();
    photos.forEach(listingDraft.addPhoto);
    router.push('/sell/processing');
  } catch (e) {
    console.warn('gallery', e);
  } finally {
    setBusy(false);
  }
}

/** 15 · Elan yarat: necə satmaq istəyirsiniz? */
export default function SellStart() {
  const [busy, setBusy] = useState(false);
  const { userId, kycStatus, profile, refreshProfile } = useSession();
  // Anti-fraud: yalnız şəxsiyyəti təsdiqlənmiş satıcı elan yerləşdirir (bazada RLS də yoxlayır)
  if (LIVE && (!userId || kycStatus !== 'verified' || profile?.blocked)) {
    return <SellerGate signedIn={!!userId} status={kycStatus} blocked={!!profile?.blocked} onRefresh={refreshProfile} />;
  }
  const options = [
    { id: 'camera', title: 'Şəkil çək', text: 'Ən yaxşı nəticə: AI çərçivəsi ilə', Icon: Camera, primary: true, go: () => router.push('/sell/camera') },
    { id: 'gallery', title: 'Qalereyadan seç', text: `${MAX_PHOTOS} şəklə qədər`, Icon: Images, go: () => fromGallery(setBusy) },
    { id: 'instagram', title: 'Instagram-dan idxal et', text: 'Postlarınızı bir anda elana çevirin', Icon: AtSign, go: () => router.push('/sell/instagram') },
  ];
  return (
    <Screen edges={['top']}>
      <Text variant="h24" style={{ marginTop: 16 }}>Nə satırsınız?</Text>
      <Text variant="body" color={colors.text.secondary} style={{ marginTop: 6 }}>
        Şəkil çəkin, qalanını AI doldurur: ad, kateqoriya, təsvir və qiymət təklifi.
      </Text>

      <View style={{ gap: 12, marginTop: 24 }}>
        {options.map((o) => (
          <Pressable key={o.id} testID={`sell-${o.id}`} onPress={o.go} disabled={busy} style={[styles.card, o.primary && styles.primary]}>
            <View style={[styles.icon, o.primary && styles.iconPrimary]}>
              <o.Icon size={24} color={o.primary ? colors.brand.ink : colors.text.primary} strokeWidth={1.8} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="title" color={o.primary ? colors.text.inverse : colors.text.primary}>{o.title}</Text>
              <Text variant="caption" color={o.primary ? 'rgba(255,255,255,0.7)' : colors.text.secondary}>{o.text}</Text>
            </View>
            {o.id === 'gallery' && busy ? <ActivityIndicator color={colors.text.tertiary} /> : <ChevronRight size={20} color={o.primary ? colors.text.inverse : colors.text.tertiary} strokeWidth={1.8} />}
          </Pressable>
        ))}
      </View>

      <View style={{ marginTop: 20 }}>
        <InfoBox icon={<Sparkles size={18} color={colors.brand.gold} strokeWidth={1.8} />}>
          AI fonu təmizləyir və bütün şəkilləri eyni 4:5 formatına salır.
        </InfoBox>
      </View>
    </Screen>
  );
}

function SellerGate({ signedIn, status, blocked, onRefresh }: { signedIn: boolean; status: string; blocked: boolean; onRefresh: () => Promise<void> }) {
  const [checking, setChecking] = useState(false);
  const pending = status === 'pending';
  const title = blocked ? 'Hesabınız bloklanıb'
    : !signedIn ? 'Satmaq üçün daxil olun'
    : pending ? 'Şəxsiyyətiniz yoxlanılır'
    : 'Satmaq üçün şəxsiyyətinizi təsdiqləyin';
  const text = blocked ? 'Ətraflı məlumat üçün dəstək xidmətinə yazın.'
    : !signedIn ? 'Telefon nömrəsi ilə 1 dəqiqədə.'
    : pending ? 'Təsdiqlənən kimi elan yerləşdirə biləcəksiniz. Adətən bir neçə saat çəkir.'
    : status === 'rejected' ? 'Əvvəlki müraciət rədd edildi. Yenidən göndərin.'
    : 'Vitrində yalnız təsdiqlənmiş satıcılar satır. Alıcılar üçün təsdiq lazım deyil. SİMA ilə və ya vəsiqə + selfie ilə, 2 dəqiqə.';
  return (
    <Screen edges={['top']}
      footer={blocked ? undefined : !signedIn
        ? <Button label="Daxil ol" onPress={() => router.push('/welcome')} />
        : pending
          ? <Button label="Statusu yenilə" variant="secondary" loading={checking} onPress={async () => { setChecking(true); await onRefresh(); setChecking(false); }} testID="kyc-refresh" />
          : <Button label="Təsdiqlə" onPress={() => router.push('/kyc')} testID="sell-kyc" />}>
      <View style={{ marginTop: 40, alignItems: 'center', gap: 10 }} testID="seller-gate">
        <View style={styles.gateIcon}><ShieldCheck size={36} color={colors.brand.emerald} strokeWidth={1.8} /></View>
        <Text variant="h24" align="center">{title}</Text>
        <Text variant="body" color={colors.text.secondary} align="center">{text}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gateIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.brand.emeraldSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  primary: { backgroundColor: colors.brand.ink, borderColor: colors.brand.ink, ...shadow.float },
  icon: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.bg.muted, alignItems: 'center', justifyContent: 'center' },
  iconPrimary: { backgroundColor: colors.text.inverse },
});
