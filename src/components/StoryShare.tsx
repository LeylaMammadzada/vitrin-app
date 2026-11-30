import { useRef, useState } from 'react';
import { safeImageUrl } from '@/utils/imageUrl';
import { Image, Modal, Pressable, Share, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { Camera, Link2, X } from 'lucide-react-native';
import { formatPrice, type Product } from '@/data/mock';
import { t } from '@/i18n';
import { listingShareUrl } from '@/services/share';
import { track } from '@/services/analytics';
import { colors, radius } from '@/theme';
import { Wordmark } from './Brand';
import { Button } from './Button';
import { Text } from './Text';

/**
 * Elanı Instagram Story-də paylaşmaq (pulsuz yol, Meta icazəsi tələb etmir):
 *  1) brendli 9:16 story şəkli yaradılır (ekrandakı kartın şəkli),
 *  2) link buferə kopyalanır (Story-də "Link" stikerinə yapışdırmaq üçün),
 *  3) sistem paylaşma pəncərəsi açılır → Instagram › Story.
 */
export function StoryShare({ product, visible, onClose }: { product: Product; visible: boolean; onClose: () => void }) {
  const card = useRef<View | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const link = listingShareUrl(product.id);

  async function shareStory() {
    setBusy(true); setNote(null);
    try {
      await Clipboard.setStringAsync(link);
      const uri = await captureRef(card as never, { format: 'png', quality: 1, width: 1080, height: 1920 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: t('Instagram Story-də paylaş'), UTI: 'public.png' });
      } else {
        await Share.share({ message: `${product.title} · ${link}`, url: uri });
      }
      track('share_story', { listing: product.id });
      setNote(t('Link kopyalandı. Story-də “Link” stikerinə yapışdırın.'));
    } catch {
      setNote(t('Paylaşmaq alınmadı. Yenidən cəhd edin.'));
    } finally {
      setBusy(false);
    }
  }

  async function shareLink() {
    await Clipboard.setStringAsync(link);
    Share.share({ message: `${product.title} · ${formatPrice(product.price)}\n${link}` }).catch(() => undefined);
    track('share_link', { listing: product.id });
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.head}>
            <Text variant="title">Paylaş</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel={t('Bağla')}><X size={22} color={colors.text.primary} /></Pressable>
          </View>

          {/* Story kartı (9:16) — şəkli çəkilən hissə */}
          <View ref={card as never} collapsable={false} style={styles.story}>
            {product.photoUrls?.[0] ? <Image source={{ uri: safeImageUrl(product.photoUrls[0]) }} style={styles.storyImg} resizeMode="cover" /> : <View style={[styles.storyImg, { backgroundColor: product.tint[0] }]} />}
            <View style={styles.storyShade} />
            <View style={styles.storyTop}><Wordmark tone="ivory" height={30} /></View>
            <View style={styles.storyBottom}>
              <Text raw variant="eyebrow" color={colors.brand.foil[0]}>{product.isShop ? t('Yeni') : t('Pre-loved')}</Text>
              <Text raw variant="editorial" color={colors.brand.ivory} numberOfLines={2}>{product.title}</Text>
              <View style={styles.pricePill}><Text raw variant="price" color={colors.brand.ink}>{formatPrice(product.price)}</Text></View>
              <Text variant="micro" color="rgba(247,243,236,0.8)">Pul qorunur · Vitrin</Text>
            </View>
          </View>

          {note ? <Text variant="caption" color={colors.text.secondary} align="center">{note}</Text> : null}
          <Button label={t('Instagram Story-də paylaş')} onPress={shareStory} loading={busy} testID="share-story"
            icon={<Camera size={18} color={colors.text.inverse} strokeWidth={2} />} />
          <Button label={t('Linki paylaş')} variant="secondary" onPress={shareLink} testID="share-link"
            icon={<Link2 size={18} color={colors.text.primary} strokeWidth={2} />} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(18,17,21,0.55)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.bg.canvas, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: 20, paddingBottom: 32, gap: 12 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  story: { alignSelf: 'center', width: 216, height: 384, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.brand.ink },
  storyImg: { ...StyleSheet.absoluteFill },
  storyShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(18,17,21,0.28)' },
  storyTop: { position: 'absolute', top: 18, left: 0, right: 0, alignItems: 'center' },
  storyBottom: { position: 'absolute', left: 16, right: 16, bottom: 18, gap: 6 },
  pricePill: { alignSelf: 'flex-start', backgroundColor: colors.brand.ivory, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
});
