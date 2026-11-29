import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { colors, radius, type } from '@/theme';
import { t } from '@/i18n';
import { Field } from './Field';
import { Text } from './Text';

export type Variant = { size?: string; color?: string; stock: number };

const split = (s: string) => Array.from(new Set(s.split(/[,;/]+/).map((x) => x.trim()).filter(Boolean))).slice(0, 10);

/**
 * Mağaza məhsulu: ölçülər × rənglər və hər kombinasiya üçün stok.
 * Ölçü və ya rəng boş qalarsa, yalnız digəri üzrə variant yaranır; hər ikisi boşdursa — bir stok sayı.
 */
export function VariantEditor({ initialSizes = '', initialColors = '', onChange }: { initialSizes?: string; initialColors?: string; onChange: (v: Variant[], total: number) => void }) {
  const [sizes, setSizes] = useState(initialSizes);
  const [cols, setCols] = useState(initialColors);
  const [stock, setStock] = useState<Record<string, number>>({});
  const combos = useMemo(() => {
    const ss = split(sizes); const cs = split(cols);
    if (!ss.length && !cs.length) return [{ key: '·', size: undefined, color: undefined }];
    const out: { key: string; size?: string; color?: string }[] = [];
    for (const s of ss.length ? ss : [undefined]) for (const c of cs.length ? cs : [undefined]) out.push({ key: `${s ?? ''}|${c ?? ''}`, size: s, color: c });
    return out.slice(0, 60);
  }, [sizes, cols]);
  const get = (k: string) => stock[k] ?? 1;

  useEffect(() => {
    const single = combos.length === 1 && !combos[0].size && !combos[0].color;
    const v = single ? [] : combos.map((c) => ({ ...(c.size ? { size: c.size } : {}), ...(c.color ? { color: c.color } : {}), stock: get(c.key) }));
    onChange(v, combos.reduce((n, c) => n + get(c.key), 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [combos, stock]);

  const set = (k: string, n: number) => setStock((p) => ({ ...p, [k]: Math.max(0, Math.min(999, n)) }));

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><Field label="Ölçülər" value={sizes} onChangeText={setSizes} placeholder="S, M, L" testID="variant-sizes" /></View>
        <View style={{ flex: 1 }}><Field label="Rənglər" value={cols} onChangeText={setCols} placeholder={t('Qara, Bej')} testID="variant-colors" /></View>
      </View>
      <View style={styles.box}>
        {combos.map((c, i) => (
          <View key={c.key} style={[styles.row, i > 0 && styles.sep]}>
            <Text raw variant="bodyMedium" style={{ flex: 1 }} numberOfLines={1}>
              {[c.size, c.color].filter(Boolean).join(' · ') || t('Stok sayı')}
            </Text>
            <Pressable style={styles.btn} onPress={() => set(c.key, get(c.key) - 1)} accessibilityLabel={t('Azalt')}><Minus size={16} color={colors.text.primary} /></Pressable>
            <TextInput value={String(get(c.key))} onChangeText={(x) => set(c.key, Number(x.replace(/\D/g, '') || 0))} keyboardType="number-pad"
              style={[type.bodyMedium, styles.num]} testID={`stock-${i}`} />
            <Pressable style={styles.btn} onPress={() => set(c.key, get(c.key) + 1)} accessibilityLabel={t('Artır')}><Plus size={16} color={colors.text.primary} /></Pressable>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border.default, backgroundColor: colors.bg.surface },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8 },
  sep: { borderTopWidth: 1, borderTopColor: colors.border.default },
  btn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.border.strong, alignItems: 'center', justifyContent: 'center' },
  num: { width: 44, textAlign: 'center', color: colors.text.primary, paddingVertical: 4 },
});
