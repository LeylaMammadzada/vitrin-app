import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { BrandSymbol, Button, NavBar, Screen, Text, Wordmark } from '@/components';
import { getLocale, Locale, LOCALES, setLocale, t } from '@/i18n';
import { useSession } from '@/store/session';
import { colors, radius } from '@/theme';

const HELLO: Record<Locale, string> = { az: 'Xoş gəlmisiniz', en: 'Welcome', ru: 'Добро пожаловать' };

/** Dil seçimi: ilk açılışda (telefonun dili seçili gəlir) və Profil › Dil */
export default function LanguageScreen() {
  const { first } = useLocalSearchParams<{ first?: string }>();
  const { userId } = useSession();
  const [sel, setSel] = useState<Locale>(getLocale());
  const isFirst = first === '1';

  async function done() {
    await setLocale(sel);
    if (isFirst) router.replace(userId ? '/(tabs)' : '/welcome');
    else router.back();
  }

  const options = (
    <View style={{ gap: 10 }}>
      {LOCALES.map((l) => {
        const on = l.code === sel;
        return (
          <Pressable key={l.code} testID={`lang-${l.code}`} onPress={() => { setSel(l.code); if (!isFirst) setLocale(l.code); }}
            style={[styles.opt, isFirst && styles.optDark, on && (isFirst ? styles.optOnDark : styles.optOn)]}>
            <View style={{ flex: 1 }}>
              <Text raw variant="title" color={isFirst ? colors.brand.ivory : colors.text.primary}>{l.native}</Text>
              <Text raw variant="caption" color={isFirst ? 'rgba(247,243,236,0.6)' : colors.text.secondary}>{HELLO[l.code]}</Text>
            </View>
            <View style={[styles.radio, on && styles.radioOn]}>{on ? <Check size={14} color={colors.brand.ink} strokeWidth={3} /> : null}</View>
          </Pressable>
        );
      })}
    </View>
  );

  if (!isFirst) {
    return (
      <Screen header={<NavBar title={t('Dil')} />}>
        <Text variant="body" color={colors.text.secondary} style={{ marginTop: 8, marginBottom: 16 }}>Tətbiqin dilini seçin.</Text>
        {options}
      </Screen>
    );
  }

  return (
    <Screen dark scroll={false} footer={<Button label={t('Davam et')} variant="gold" onPress={done} testID="lang-continue" />}>
      <View style={styles.hero}>
        <BrandSymbol size={120} />
        <Wordmark tone="ivory" height={58} style={{ marginTop: 18 }} />
      </View>
      <Text raw variant="eyebrow" color={colors.brand.gold} align="center" style={{ marginBottom: 14 }}>Dil · Language · Язык</Text>
      {options}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  opt: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  optOn: { borderColor: colors.brand.ink, borderWidth: 1.5 },
  optDark: { backgroundColor: 'rgba(247,243,236,0.06)', borderColor: 'rgba(247,243,236,0.14)' },
  optOnDark: { borderColor: colors.brand.gold, backgroundColor: 'rgba(168,135,90,0.14)' },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border.strong, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: colors.brand.gold, borderColor: colors.brand.gold },
});
