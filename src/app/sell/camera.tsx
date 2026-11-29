import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Smartphone, Shirt, Package } from 'lucide-react-native';
import { NavBar, Screen, Text } from '@/components';
import { CameraHandle, CameraSurface } from '@/components/CameraSurface';
import { standardizePhoto } from '@/services/photos';
import type { ListingKind } from '@/services/listingAi';
import { listingDraft, useListingDraft } from '@/store/listingDraft';
import { colors, radius } from '@/theme';
import { t } from '@/i18n';

type Kind = ListingKind;
const kinds: { id: Kind; label: string }[] = [{ id: 'clothing', label: 'Geyim' }, { id: 'tech', label: 'Telefon' }, { id: 'other', label: 'Digər' }];
const shots: Record<Kind, string[]> = {
  tech: ['Ön', 'Arxa', 'Yanlar', 'Ekran'],
  clothing: ['Ön', 'Arxa', 'Etiket', 'Detal'],
  other: ['Ön', 'Arxa', 'Detal', 'Ölçü'],
};
const icons = { tech: Smartphone, clothing: Shirt, other: Package };

/**
 * 16 · Kamera + AI çərçivəsi (expo-camera).
 * Hər çəkilən şəkil dərhal 4:5 standartına salınır və qaralamaya yazılır.
 * Kamera əlçatan deyilsə (web demo, icazə yoxdur) çəkim simulyasiya olunur.
 */
export default function CameraScreen() {
  const [kind, setKind] = useState<Kind>('tech');
  const [taken, setTaken] = useState(0);
  const [busy, setBusy] = useState(false);
  const cam = useRef<CameraHandle>(null);
  const { photos } = useListingDraft();
  const list = shots[kind];
  const Icon = icons[kind];
  const done = taken >= list.length;

  useEffect(() => { listingDraft.reset(kind); }, [kind]);

  async function shoot() {
    if (done || busy) return;
    setBusy(true);
    try {
      const raw = await cam.current?.capture();
      if (raw) listingDraft.addPhoto(await standardizePhoto(raw));
    } catch (e) {
      console.warn('capture', e);
    } finally {
      setBusy(false);
    }
    const n = taken + 1;
    setTaken(n);
    if (n >= list.length) setTimeout(() => router.replace('/sell/processing'), 350);
  }

  return (
    <Screen dark scroll={false} header={<NavBar title={`${Math.min(taken + 1, list.length)} / ${list.length}`} dark />}>
      <View style={styles.kinds}>
        {kinds.map((k) => (
          <Pressable key={k.id} onPress={() => { setKind(k.id); setTaken(0); }} style={[styles.kind, k.id === kind && styles.kindOn]}>
            <Text variant="captionMedium" color={k.id === kind ? colors.brand.ink : 'rgba(255,255,255,0.7)'}>{k.label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.viewfinder}>
        <CameraSurface ref={cam} style={styles.camera}>
          <View style={styles.frame} pointerEvents="none">
            {photos.length === 0 && taken === 0 ? <Icon size={72} color="rgba(255,255,255,0.3)" strokeWidth={1.2} /> : null}
          </View>
        </CameraSurface>
        <View style={styles.hint}>
          <Text variant="captionMedium" color={colors.text.inverse}>{done ? 'Hazırdır' : `${list[taken]} tərəf · məhsulu çərçivəyə salın`}</Text>
        </View>
      </View>

      <View style={styles.thumbs}>
        {list.map((l, i) => (
          <View key={l} style={[styles.thumb, i < taken && styles.thumbDone, i === taken && styles.thumbNext]}>
            {photos[i] ? <Image source={{ uri: photos[i].uri }} style={StyleSheet.absoluteFill} /> : null}
            <Text variant="micro" color={i < taken ? colors.brand.ink : 'rgba(255,255,255,0.7)'}>{l}</Text>
          </View>
        ))}
      </View>

      <View style={styles.shutterRow}>
        <Pressable onPress={shoot} accessibilityLabel={t('Şəkil çək')} testID="shutter" style={({ pressed }) => [styles.shutter, pressed && { transform: [{ scale: 0.94 }] }]}>
          <View style={[styles.shutterInner, busy && { opacity: 0.6 }]} />
          {busy ? <ActivityIndicator color={colors.brand.ink} style={StyleSheet.absoluteFill} /> : null}
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  kinds: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginTop: 4 },
  kind: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.full, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  kindOn: { backgroundColor: colors.text.inverse, borderColor: colors.text.inverse },
  viewfinder: { flex: 1, marginTop: 16, alignItems: 'center', justifyContent: 'center' },
  camera: { width: '82%', aspectRatio: 4 / 5 },
  frame: { width: '90%', aspectRatio: 4 / 5, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.brand.gold, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  hint: { marginTop: 14, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.12)' },
  thumbs: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginTop: 12 },
  thumb: { width: 56, height: 56, borderRadius: radius.sm, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  thumbDone: { backgroundColor: colors.brand.emeraldSoft, borderColor: colors.brand.emeraldSoft },
  thumbNext: { borderColor: colors.text.inverse, borderWidth: 2 },
  shutterRow: { alignItems: 'center', paddingVertical: 20 },
  shutter: { width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: colors.text.inverse, alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.text.inverse },
});
