import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Chip, LoadState, NavBar, ProductGrid, Screen, Text } from '@/components';
import { categories, sections, SectionSlug } from '@/data/mock';
import { useAsync } from '@/hooks/useAsync';
import { fetchFeed } from '@/services/listings';
import { colors, screenPadding } from '@/theme';

/** 09/10 · Bölmə səhifəsi (2-ci əl, Yeni · Mall, Handmade, Bloggerlər) çip filtri ilə */
export default function SectionScreen() {
  const { slug } = useLocalSearchParams<{ slug: SectionSlug }>();
  const section = sections.find((s) => s.slug === slug) ?? sections[0];
  const [cat, setCat] = useState<string>('Hamısı');

  const q = useAsync(() => fetchFeed({ section: section.slug, department: cat }), [section.slug, cat]);
  const list = q.data ?? [];

  return (
    <Screen header={<NavBar title={section.title} />}>
      <Text variant="body" color={colors.text.secondary} style={{ marginTop: 4 }}>{section.subtitle}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips} contentContainerStyle={styles.chipRow}>
        {categories.map((c) => <Chip key={c} label={c} selected={c === cat} onPress={() => setCat(c)} />)}
      </ScrollView>
      {q.loading || q.error ? <LoadState loading={q.loading} error={q.error} onRetry={q.reload} /> : list.length ? (
        <ProductGrid products={list} />
      ) : (
        <View style={styles.empty}>
          <Text variant="title" align="center">Hələ elan yoxdur</Text>
          <Text variant="caption" color={colors.text.secondary} align="center">Başqa kateqoriya seçin.</Text>
        </View>
      )}
      <View style={{ height: 24 }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { marginHorizontal: -screenPadding, marginVertical: 16, flexGrow: 0 },
  chipRow: { paddingHorizontal: screenPadding, gap: 8 },
  empty: { paddingVertical: 60, gap: 6 },
});
