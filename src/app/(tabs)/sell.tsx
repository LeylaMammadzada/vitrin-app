import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AtSign, Camera, ChevronRight, Images, Sparkles } from 'lucide-react-native';
import { InfoBox, Screen, Text } from '@/components';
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

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  primary: { backgroundColor: colors.brand.ink, borderColor: colors.brand.ink, ...shadow.float },
  icon: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.bg.muted, alignItems: 'center', justifyContent: 'center' },
  iconPrimary: { backgroundColor: colors.text.inverse },
});
