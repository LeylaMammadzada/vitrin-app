import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { NavBar, ProductImage, Screen, Text } from '@/components';
import { analyzeListing } from '@/services/listingAi';
import { listingDraft, useListingDraft } from '@/store/listingDraft';
import { colors, radius } from '@/theme';

/**
 * 17 · AI işləyir.
 * Serverə bir sorğu gedir (fon + işıq + tanıma + təsvir). Cavab gələnə qədər
 * irəliləyiş 90%-ə qədər yavaş-yavaş artır, cavabla 100% olur.
 */
export default function Processing() {
  const draft = useListingDraft();
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setProgress((p) => (p < 90 ? p + 3 : p)), 120);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const { photos, kindHint } = listingDraft.get();
    analyzeListing(photos, kindHint).then((r) => {
      listingDraft.update({ ai: r.listing, processed: r.processed, source: r.source, background: r.background });
      setResult(r.listing.title);
      setProgress(100);
    });
  }, []);

  useEffect(() => {
    if (progress >= 100) {
      const t = setTimeout(() => router.replace('/sell/review'), 600);
      return () => clearTimeout(t);
    }
  }, [progress]);

  const steps = [
    'Şəkillər 4:5 formatına salındı',
    'Fon təmizlənir, işıq düzəldilir',
    result ? `Məhsul tanındı: ${result}` : 'Məhsul tanınır',
    'Təsvir və qiymət təklifi',
  ];
  const doneCount = progress >= 100 ? 4 : Math.min(3, 1 + Math.floor(progress / 35));
  const before = draft.photos[0];
  const after = draft.processed?.[0];

  return (
    <Screen header={<NavBar title="AI elanı hazırlayır" />}>
      <View style={styles.compare}>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={styles.before}>
            {before ? <Image source={{ uri: before.uri }} style={StyleSheet.absoluteFill} /> : (
              <>
                <View style={styles.clutter1} /><View style={styles.clutter2} />
                <ProductImage tint={['#B7C3DD', '#D9D3C8']} iconSize={28} style={styles.item} />
              </>
            )}
          </View>
          <Text variant="caption" color={colors.text.secondary} align="center">Əvvəl</Text>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={styles.after}>
            {after ? <Image source={{ uri: after.uri }} style={StyleSheet.absoluteFill} />
              : before && progress >= 100 ? <Image source={{ uri: before.uri }} style={StyleSheet.absoluteFill} />
              : <ProductImage tint={['#B7C3DD', '#F2EFEA']} iconSize={28} style={styles.item} />}
          </View>
          <Text variant="caption" color={colors.text.secondary} align="center">Sonra</Text>
        </View>
      </View>

      <View style={styles.progressHead}>
        <Text variant="title">AI elanı hazırlayır</Text>
        <Text variant="title" color={colors.brand.emerald} style={{ fontVariant: ['tabular-nums'] }}>{progress}%</Text>
      </View>
      <View style={styles.bar}><View style={[styles.fill, { width: `${progress}%` }]} /></View>

      <View style={{ gap: 12, marginTop: 20 }}>
        {steps.map((s, i) => {
          const done = i < doneCount;
          const active = i === doneCount;
          return (
            <View key={i} style={styles.step}>
              <View style={[styles.stepDot, done && styles.stepDone, active && styles.stepActive]}>
                {done ? <Check size={12} color={colors.text.inverse} strokeWidth={3} /> : null}
              </View>
              <Text variant="body" color={done || active ? colors.text.primary : colors.text.tertiary}>{s}</Text>
            </View>
          );
        })}
      </View>
      <Text variant="caption" color={colors.text.tertiary} style={{ marginTop: 20 }}>Adətən 10–20 saniyə çəkir</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  compare: { flexDirection: 'row', gap: 12, marginTop: 8 },
  before: { aspectRatio: 4 / 5, borderRadius: radius.lg, backgroundColor: '#8E8478', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  after: { aspectRatio: 4 / 5, borderRadius: radius.lg, backgroundColor: colors.bg.surface, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border.default },
  clutter1: { position: 'absolute', width: 90, height: 60, backgroundColor: '#6F675D', top: 10, left: -10, transform: [{ rotate: '12deg' }] },
  clutter2: { position: 'absolute', width: 70, height: 70, borderRadius: 35, backgroundColor: '#A39A8E', bottom: -10, right: -10 },
  item: { width: '62%', aspectRatio: 0.55, borderRadius: radius.md },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 28 },
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.border.default, marginTop: 10, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.brand.emerald },
  step: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.border.strong, alignItems: 'center', justifyContent: 'center' },
  stepDone: { backgroundColor: colors.brand.emerald, borderColor: colors.brand.emerald },
  stepActive: { borderColor: colors.brand.emerald },
});
