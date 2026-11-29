import { StyleSheet, View } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { NavBar, Screen, Text } from '@/components';
import { isLegalDocId, legalDocs } from '@/legal/content';
import { colors, radius } from '@/theme';

/** Məxfilik siyasəti / İstifadə şərtləri (mətn: src/legal/content.ts) */
export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  if (!isLegalDocId(doc)) return <Redirect href="/" />;
  const d = legalDocs[doc];

  return (
    <Screen header={<NavBar title={d.title} />}>
      <Text variant="h24" style={{ marginTop: 8 }} accessibilityRole="header">{d.title}</Text>
      <Text variant="caption" color={colors.text.tertiary} style={{ marginTop: 4 }} testID="legal-version">
        Versiya {d.version} · Yenilənib: {d.updatedAt}
      </Text>
      <Text variant="body" color={colors.text.secondary} style={{ marginTop: 16 }}>{d.intro}</Text>

      {d.sections.map((s) => (
        <View key={s.heading} style={styles.section}>
          <Text variant="title" accessibilityRole="header">{s.heading}</Text>
          {s.body.map((p, i) => (
            <View key={i} style={s.body.length > 1 ? styles.bulletRow : undefined}>
              {s.body.length > 1 ? <View style={styles.dot} /> : null}
              <Text variant="body" color={colors.text.secondary} style={{ flex: 1 }}>{p}</Text>
            </View>
          ))}
        </View>
      ))}
      <View style={{ height: 32 }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 24, gap: 8 },
  bulletRow: { flexDirection: 'row', gap: 10 },
  dot: { width: 5, height: 5, borderRadius: radius.full, backgroundColor: colors.brand.emerald, marginTop: 9 },
});
