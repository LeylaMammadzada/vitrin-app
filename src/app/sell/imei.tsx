import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Check, ShieldCheck } from 'lucide-react-native';
import { Button, Field, InfoBox, NavBar, Screen, Text } from '@/components';
import { MOCK_MODE } from '@/services/auth';
import { colors, radius } from '@/theme';

/** Luhn yoxlaması: IMEI 15 rəqəmdir və son rəqəm nəzarət rəqəmidir */
export function isValidImei(imei: string) {
  if (!/^\d{15}$/.test(imei)) return false;
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let d = Number(imei[i]);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return sum % 10 === 0;
}

const results = ['iPhone 15 Pro · 256 GB · model uyğundur', 'Oğurluq bazasında yoxdur', 'Operator bloku yoxdur', 'iCloud kilidi açıqdır'];

/** 19 · IMEI yoxlaması (sınaq: Luhn düzgündürsə "keçdi") */
export default function ImeiScreen() {
  const [imei, setImei] = useState('');
  const [state, setState] = useState<'idle' | 'checking' | 'passed'>('idle');
  const valid = isValidImei(imei);
  const showError = imei.length === 15 && !valid;

  async function check() {
    setState('checking');
    await new Promise((r) => setTimeout(r, 1000));
    setState('passed');
  }

  return (
    <Screen header={<NavBar title="IMEI yoxlaması" />}
      footer={state === 'passed'
        ? <Button label="Dərc et" onPress={() => router.replace({ pathname: '/sell/published', params: { title: 'iPhone 15 Pro, 256 GB', price: '1850' } })} testID="imei-publish" />
        : <Button label="Yoxla" onPress={check} disabled={!valid} loading={state === 'checking'} testID="imei-check" />}>
      <Text variant="h24" style={{ marginTop: 8 }}>IMEI kodunu daxil edin</Text>
      <Text variant="body" color={colors.text.secondary} style={{ marginTop: 6, marginBottom: 20 }}>
        Telefonda *#06# yığın və ya Ayarlar › Haqqında bölməsinə baxın.
      </Text>
      <Field label="IMEI (15 rəqəm)" value={imei} onChangeText={(t) => { setImei(t.replace(/\D/g, '').slice(0, 15)); setState('idle'); }}
        keyboardType="number-pad" placeholder="35 123456 789012 3" testID="imei-input"
        error={showError ? 'IMEI düzgün deyil. Rəqəmləri yoxlayın.' : undefined}
        hint={MOCK_MODE ? 'Sınaq üçün: 490154203237518' : undefined} />

      {state === 'passed' ? (
        <View style={styles.result}>
          <View style={styles.resultHead}>
            <ShieldCheck size={22} color={colors.brand.emerald} strokeWidth={1.8} />
            <Text variant="title" color={colors.brand.emerald}>Yoxlama keçdi</Text>
          </View>
          {results.map((r) => (
            <View key={r} style={styles.row}>
              <View style={styles.ok}><Check size={12} color={colors.text.inverse} strokeWidth={3} /></View>
              <Text variant="body" style={{ flex: 1 }}>{r}</Text>
            </View>
          ))}
          <Text variant="caption" color={colors.text.secondary}>Zəmanət: 2027-ci ilin martına qədər</Text>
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
