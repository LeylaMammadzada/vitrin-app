import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { NavBar, ProductImage, Screen, Text } from '@/components';
import { colors, radius } from '@/theme';

/** 17 · AI işləyir (simulyasiya: real AI backend-də olacaq) */
export default function Processing() {
  const { kind = 'tech' } = useLocalSearchParams<{ kind?: string }>();
  const steps = [
    'Fon təmizləndi',
    'Şəkillər 4:5 formatına salındı',
    `Məhsul tanınır: ${kind === 'tech' ? 'iPhone 15 Pro' : kind === 'clothing' ? 'Kətan pencək' : 'Məhsul'}`,
    'Təsvir və qiymət təklifi',
  ];
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setProgress((p) => Math.min(100, p + 4)), 90);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (progress >= 100) {
      const t = setTimeout(() => router.replace({ pathname: '/sell/review', params: { kind } }), 400);
      return () => clearTimeout(t);
    }
  }, [progress, kind]);

  const doneCount = Math.floor(progress / 25);

  return (
    <Screen header={<NavBar title="AI elanı hazırlayır" />}>
      <View style={styles.compare}>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={[styles.before]}>
            <View style={styles.clutter1} /><View style={styles.clutter2} />
            <ProductImage tint={['#B7C3DD', '#D9D3C8']} iconSize={28} style={styles.item} />
          </View>
          <Text variant="caption" color={colors.text.secondary} align="center">Əvvəl</Text>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={styles.after}>
            <ProductImage tint={['#B7C3DD', '#F2EFEA']} iconSize={28} style={styles.item} />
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
            <View key={s} style={styles.step}>
              <View style={[styles.stepDot, done && styles.stepDone, active && styles.stepActive]}>
                {done ? <Check size={12} color={colors.text.inverse} strokeWidth={3} /> : null}
              </View>
              <Text variant="body" color={done || active ? colors.text.primary : colors.text.tertiary}>{s}</Text>
            </View>
          );
        })}
      </View>
      <Text variant="caption" color={colors.text.tertiary} style={{ marginTop: 20 }}>Adətən 10 saniyədən az çəkir</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  compare: { flexDirection: 'row', gap: 12, marginTop: 8 },
  before: { aspectRatio: 4 / 5, borderRadius: radius.lg, backgroundColor: '#8E8478', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  after: { aspectRatio: 4 / 5, borderRadius: radius.lg, backgroundColor: colors.bg.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border.default },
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
