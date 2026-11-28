import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AtSign, Check } from 'lucide-react-native';
import { Button, NavBar, ProductImage, Screen, Text } from '@/components';
import { colors, radius } from '@/theme';

const tints: [string, string][] = [['#E9D3B5', '#F3ECE3'], ['#B9D3C4', '#EEF2EE'], ['#E8C3C6', '#F6EDEC'], ['#B7C3DD', '#EEEFF3'], ['#D6CFC6', '#F2EFEA']];
const posts = Array.from({ length: 12 }, (_, i) => ({ id: `ig${i}`, tint: tints[i % tints.length] }));

/** 20 · Instagram idxalı (sınaq: real qoşulma Meta API ilə Sprint 3-də) */
export default function InstagramImport() {
  const [selected, setSelected] = useState<string[]>(['ig0', 'ig2', 'ig5', 'ig7']);
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <Screen header={<NavBar title="Instagram idxalı" />}
      footer={<Button label={`${selected.length} elan qaralaması yarat`} disabled={!selected.length} testID="ig-import"
        onPress={() => router.replace({ pathname: '/sell/processing', params: { kind: 'clothing' } })} />}>
      <View style={styles.account}>
        <View style={styles.igIcon}><AtSign size={20} color={colors.text.inverse} strokeWidth={2} /></View>
        <View style={{ flex: 1 }}>
          <Text variant="bodyMedium">@aysel.style qoşulub</Text>
          <Text variant="caption" color={colors.text.secondary}>312 post · son yeniləmə indi</Text>
        </View>
      </View>

      <View style={styles.head}>
        <Text variant="title">Satmaq istədiyiniz postlar</Text>
        <Text variant="captionMedium" color={colors.brand.emerald}>{selected.length} seçilib</Text>
      </View>

      <View style={styles.grid}>
        {posts.map((p) => {
          const on = selected.includes(p.id);
          return (
            <Pressable key={p.id} onPress={() => toggle(p.id)} style={styles.cell} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
              <ProductImage tint={p.tint} iconSize={18} style={[styles.img, on && styles.imgOn]} />
              <View style={[styles.check, on && styles.checkOn]}>{on ? <Check size={12} color={colors.text.inverse} strokeWidth={3} /> : null}</View>
            </Pressable>
          );
        })}
      </View>
      <Text variant="caption" color={colors.text.secondary} style={{ marginTop: 12, marginBottom: 12 }}>
        AI hər postdan ayrıca elan qaralaması düzəldəcək. Dərc etməzdən əvvəl hamısını yoxlaya bilərsiniz.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  account: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  igIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#C13584', alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  cell: { width: '32%', aspectRatio: 1 },
  img: { width: '100%', height: '100%', borderRadius: 4 },
  imgOn: { opacity: 0.75 },
  check: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.text.inverse, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.brand.emerald, borderColor: colors.brand.emerald },
});
