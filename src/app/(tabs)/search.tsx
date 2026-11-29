import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Clock, Search, SlidersHorizontal, X } from 'lucide-react-native';
import { Button, Chip, LoadState, ProductGrid, Screen, Text, Toggle } from '@/components';
import { useAsync } from '@/hooks/useAsync';
import { fetchFeed } from '@/services/listings';
import { colors, controlHeight, radius, type } from '@/theme';
import { t } from '@/i18n';

const recent = ['iphone 15', 'kətan pencək', 'airpods', 'don M'];
const conditions = ['Yeni', 'Əla', 'Çox yaxşı', 'Yaxşı'];
const storages = ['128 GB', '256 GB', '512 GB'];

/** 12 · Axtarış və filtr */
export default function SearchScreen() {
  const [q, setQ] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [conds, setConds] = useState<string[]>([]);
  const [storage, setStorage] = useState<string | null>(null);
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [imeiOnly, setImeiOnly] = useState(false);
  const [installmentOnly, setInstallmentOnly] = useState(false);

  // Yazarkən hər hərfdə sorğu getməsin: 300 ms gözləyirik
  const [term, setTerm] = useState('');
  useEffect(() => { const t = setTimeout(() => setTerm(q), 300); return () => clearTimeout(t); }, [q]);

  const search = useAsync(() => fetchFeed({
    q: term, minPrice: Number(min) || undefined, maxPrice: Number(max) || undefined, conditions: conds, storage,
    verifiedOnly, imeiOnly, installmentOnly,
  }), [term, min, max, conds, storage, verifiedOnly, imeiOnly, installmentOnly]);
  const results = search.data ?? [];

  const activeCount = [min, max].filter(Boolean).length + conds.length + (storage ? 1 : 0) + [verifiedOnly, imeiOnly, installmentOnly].filter(Boolean).length;
  const toggleCond = (c: string) => setConds((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]));
  const searching = q.length > 0 || activeCount > 1 || !verifiedOnly;

  return (
    <Screen edges={['top']}
      footer={showFilters ? <Button label={`${results.length} nəticəni göstər`} onPress={() => setShowFilters(false)} testID="apply-filters" /> : undefined}>
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <Search size={20} color={colors.text.secondary} strokeWidth={1.8} />
          <TextInput value={q} onChangeText={setQ} placeholder={t('Nə axtarırsınız?')} placeholderTextColor={colors.text.tertiary}
            style={[type.body, styles.input]} returnKeyType="search" testID="search-input" />
          {q ? <Pressable onPress={() => setQ('')} hitSlop={8} accessibilityLabel={t('Təmizlə')}><X size={18} color={colors.text.tertiary} /></Pressable> : null}
        </View>
        <Pressable onPress={() => setShowFilters((v) => !v)} style={[styles.filterBtn, showFilters && styles.filterOn]} accessibilityLabel={t('Filtr')} testID="toggle-filters">
          <SlidersHorizontal size={20} color={showFilters ? colors.text.inverse : colors.text.primary} strokeWidth={1.8} />
          {activeCount ? <View style={styles.count}><Text variant="micro" color={colors.text.inverse}>{activeCount}</Text></View> : null}
        </Pressable>
      </View>

      {showFilters ? (
        <View style={{ gap: 20, marginTop: 20, paddingBottom: 16 }}>
          <View style={{ gap: 8 }}>
            <Text variant="title">Qiymət, ₼</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput value={min} onChangeText={(t) => setMin(t.replace(/\D/g, ''))} placeholder={t('Min')} keyboardType="number-pad" placeholderTextColor={colors.text.tertiary} style={[type.body, styles.price]} />
              <TextInput value={max} onChangeText={(t) => setMax(t.replace(/\D/g, ''))} placeholder={t('Max')} keyboardType="number-pad" placeholderTextColor={colors.text.tertiary} style={[type.body, styles.price]} />
            </View>
          </View>
          <View style={{ gap: 8 }}>
            <Text variant="title">Vəziyyət</Text>
            <View style={styles.wrap}>{conditions.map((c) => <Chip key={c} label={c} selected={conds.includes(c)} onPress={() => toggleCond(c)} />)}</View>
          </View>
          <View style={{ gap: 8 }}>
            <Text variant="title">Yaddaş</Text>
            <View style={styles.wrap}>{storages.map((s) => <Chip key={s} label={s} selected={storage === s} onPress={() => setStorage(storage === s ? null : s)} />)}</View>
          </View>
          <View>
            <Text variant="title" style={{ marginBottom: 4 }}>Etibar</Text>
            <Toggle title="Yalnız təsdiqlənmiş satıcılar" subtitle="SİMA və ya vəsiqə ilə yoxlanılıb" value={verifiedOnly} onChange={setVerifiedOnly} />
            <Toggle title="Yalnız IMEI yoxlanılmış" subtitle="Oğurluq və blok yoxlaması keçib" value={imeiOnly} onChange={setImeiOnly} testID="imei-only" />
            <Toggle title="Taksitlə almaq mümkündür" subtitle="Bank kartı ilə 3–12 ay" value={installmentOnly} onChange={setInstallmentOnly} />
          </View>
        </View>
      ) : searching ? (
        <View style={{ marginTop: 20, paddingBottom: 24 }}>
          <Text variant="caption" color={colors.text.secondary} style={{ marginBottom: 12 }}>{search.loading ? 'Axtarılır…' : `${results.length} nəticə`}</Text>
          {search.error ? <LoadState error={search.error} onRetry={search.reload} /> : results.length ? <ProductGrid products={results} /> : search.loading ? null : (
            <View style={{ paddingVertical: 48, gap: 6 }}>
              <Text variant="title" align="center">Heç nə tapılmadı</Text>
              <Text variant="caption" color={colors.text.secondary} align="center">Sözü dəyişin və ya filtrləri azaldın.</Text>
            </View>
          )}
        </View>
      ) : (
        <View style={{ marginTop: 24, gap: 4 }}>
          <Text variant="title" style={{ marginBottom: 8 }}>Son axtarışlar</Text>
          {recent.map((r) => (
            <Pressable key={r} style={styles.recent} onPress={() => setQ(r)}>
              <Clock size={18} color={colors.text.tertiary} strokeWidth={1.8} />
              <Text variant="body">{r}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  search: { flex: 1, height: controlHeight, borderRadius: radius.control, borderWidth: 1, borderColor: colors.border.default, backgroundColor: colors.bg.surface, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 },
  input: { flex: 1, minWidth: 0, height: '100%', color: colors.text.primary },
  filterBtn: { width: controlHeight, height: controlHeight, borderRadius: radius.control, borderWidth: 1, borderColor: colors.border.default, backgroundColor: colors.bg.surface, alignItems: 'center', justifyContent: 'center' },
  filterOn: { backgroundColor: colors.brand.ink, borderColor: colors.brand.ink },
  count: { position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.brand.emerald, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  price: { flex: 1, minWidth: 0, height: controlHeight, borderRadius: radius.control, borderWidth: 1, borderColor: colors.border.default, backgroundColor: colors.bg.surface, paddingHorizontal: 16, color: colors.text.primary },
  recent: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
});
