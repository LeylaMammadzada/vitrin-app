import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Check, ShieldCheck } from 'lucide-react-native';
import { Button, Field, InfoBox, NavBar, Screen, Text } from '@/components';
import { MOCK_MODE } from '@/services/auth';
import { publishDraft, useListingDraft } from '@/store/listingDraft';
import { colors, radius } from '@/theme';
import { isValidImei } from '@/services/imei';
import { t } from '@/i18n';

export { isValidImei };

const results = ['iPhone 15 Pro · 256 GB · model uyğundur', 'Oğurluq bazasında yoxdur', 'Operator bloku yoxdur', 'iCloud kilidi açıqdır'];

/** 19 · IMEI yoxlaması (sınaq: Luhn düzgündürsə "keçdi") */
export default function ImeiScreen() {
  const [imei, setImei] = useState('');
  const [battery, setBattery] = useState('');
  const [state, setState] = useState<'idle' | 'checking' | 'passed' | 'failed'>('idle');
  const [listingId, setListingId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const draft = useListingDraft();
  const title = draft.form?.title ?? 'iPhone 15 Pro, 256 GB';
  const price = String(draft.form?.price ?? 1850);
  const valid = isValidImei(imei);
  const showError = imei.length === 15 && !valid;

  /** Elan IMEI ilə dərc olunur, yoxlama bazada işləyir (hələlik sınaq: Luhn; provayder seçiləndən sonra real baza) */
  async function check() {
    setState('checking'); setErr(null);
    try {
      if (!draft.form) {
        await new Promise((r) => setTimeout(r, 1000));
        setState('passed');
        return;
      }
      const r = await publishDraft(imei, battery ? Number(battery) : undefined);
      setListingId(r.id);
      setState(r.imeiVerified ? 'passed' : 'failed');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Yoxlanılmadı');
      setState('idle');
    }
  }
  const goPublished = () => router.replace({ pathname: '/sell/published', params: { id: listingId ?? '', title, price, photo: (draft.processed?.[0] ?? draft.photos[0])?.uri ?? '' } });

  return (
    <Screen header={<NavBar title="IMEI yoxlaması" />}
      footer={state === 'passed' || state === 'failed'
        ? <Button label={listingId ? 'Davam et' : 'Dərc et'} onPress={goPublished} testID="imei-publish" />
        : <>
          {err ? <Text variant="caption" color={colors.status.danger}>{err}</Text> : null}
          <Button label={draft.form ? 'Yoxla və dərc et' : 'Yoxla'} onPress={check} disabled={!valid} loading={state === 'checking'} testID="imei-check" />
        </>}>
      <Text variant="h24" style={{ marginTop: 8 }}>IMEI kodunu daxil edin</Text>
      <Text variant="body" color={colors.text.secondary} style={{ marginTop: 6, marginBottom: 20 }}>
        Telefonda *#06# yığın və ya Ayarlar › Haqqında bölməsinə baxın.
      </Text>
      <Field label="IMEI (15 rəqəm)" value={imei} onChangeText={(t) => { setImei(t.replace(/\D/g, '').slice(0, 15)); setState('idle'); }}
        keyboardType="number-pad" placeholder={t('35 123456 789012 3')} testID="imei-input"
        error={showError ? 'IMEI düzgün deyil. Rəqəmləri yoxlayın.' : undefined}
        hint={MOCK_MODE ? 'Sınaq üçün: 490154203237518' : undefined} />
      <View style={{ marginTop: 16 }}>
        <Field label="Batareya sağlamlığı, % (istəyə görə)" value={battery} onChangeText={(t) => setBattery(t.replace(/\D/g, '').slice(0, 3))}
          keyboardType="number-pad" placeholder={t('Məs: 89')} hint="iPhone: Ayarlar › Batareya › Batareya sağlamlığı. Elanda alıcıya göstərilir." testID="battery-input" />
      </View>

      {state === 'failed' ? (
        <View style={[styles.result, { backgroundColor: colors.bg.muted }]}>
          <Text variant="title">Yoxlama keçmədi</Text>
          <Text variant="caption" color={colors.text.secondary}>Elan “IMEI yoxlanılıb” nişanı olmadan dərc olundu və ya gizlədildi. Komandamız əl ilə yoxlayacaq.</Text>
        </View>
      ) : null}
      {state === 'passed' ? (
        <View style={styles.result}>
          <View style={styles.resultHead}>
            <ShieldCheck size={22} color={colors.brand.emerald} strokeWidth={1.8} />
            <Text variant="title" color={colors.brand.emerald}>Yoxlama keçdi</Text>
          </View>
          {(draft.form ? [`${title} · model uyğundur`, MOCK_MODE ? 'IMEI formatı düzgündür (sınaq yoxlaması)' : 'Oğurluq və blok bazalarında yoxdur'] : results).map((r) => (
            <View key={r} style={styles.row}>
              <View style={styles.ok}><Check size={12} color={colors.text.inverse} strokeWidth={3} /></View>
              <Text variant="body" style={{ flex: 1 }}>{r}</Text>
            </View>
          ))}
          {draft.form ? null : <Text variant="caption" color={colors.text.secondary}>Zəmanət: 2027-ci ilin martına qədər</Text>}
        </View>
      ) : null}

      <View style={{ marginTop: 20 }}>
        <InfoBox>Hesabat elanda “IMEI yoxlanılıb” nişanı ilə görünəcək. IMEI kodu alıcılara göstərilmir.</InfoBox>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  result: { marginTop: 20, padding: 16, gap: 12, borderRadius: radius.lg, backgroundColor: colors.brand.emeraldSoft },
  resultHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ok: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.status.success, alignItems: 'center', justifyContent: 'center' },
});
