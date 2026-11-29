import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { goHome } from '@/navigation';
import { router } from 'expo-router';
import { IdCard, Zap } from 'lucide-react-native';
import { Badge, Button, CheckList, NavBar, Screen, Text } from '@/components';
import { KycMethod, useSession } from '@/store/session';
import { startKyc } from '@/services/kyc';
import { colors, radius } from '@/theme';

const options: { id: KycMethod; title: string; text: string; Icon: typeof Zap; iconBg: string; recommended?: boolean }[] = [
  { id: 'sima', title: 'SİMA ilə', text: 'Bir toxunuşla, rəsmi rəqəmsal kimlik', Icon: Zap, iconBg: colors.brand.emeraldSoft, recommended: true },
  { id: 'id-selfie', title: 'Vəsiqə + selfie', text: 'Vəsiqənin hər iki üzü və üzünüzün şəkli', Icon: IdCard, iconBg: colors.bg.muted },
];

/** 04 · KYC seçimi */
export default function KycChoice() {
  const { kycMethod, setKycMethod, setKycStatus } = useSession();
  const selected = kycMethod ?? 'sima';
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function next() {
    setKycMethod(selected);
    setError(null);
    setLoading(true);
    const r = await startKyc(selected);
    setLoading(false);
    if ('error' in r) {
      setError(r.error === 'unauthorized' ? 'Əvvəlcə nömrənizlə daxil olun.' : 'Yoxlamanı başlatmaq alınmadı. Yenidən cəhd edin.');
      return;
    }
    if (r.next === 'verified') { setKycStatus('verified'); router.replace('/verified'); return; }
    if (r.next === 'didit') { setKycStatus('pending'); router.replace('/kyc-pending'); return; }
    // 'camera' (provayder açarı hələ yoxdur) və 'local' (demo): öz ekranlarımız
    router.push(selected === 'sima' ? '/sima' : '/kyc-id');
  }

  return (
    <Screen
      header={<NavBar title="Doğrulama" />}
      footer={
        <>
          <Text variant="caption" color={colors.text.tertiary} align="center">
            Məlumatlarınız şifrələnir və yalnız yoxlama üçün istifadə olunur.
          </Text>
          {error ? <Text variant="caption" color={colors.status.danger} align="center">{error}</Text> : null}
          <Button label="Davam et" onPress={next} loading={loading} testID="kyc-continue" />
          <Pressable onPress={() => goHome()} style={{ alignItems: 'center', paddingVertical: 4 }} hitSlop={8}>
            <Text variant="captionMedium" color={colors.text.secondary}>Sonra · əvvəlcə alış-veriş edim</Text>
          </Pressable>
        </>
      }
    >
      <Text variant="h24" style={{ marginTop: 8 }}>Satıcı kimi təsdiqlənin</Text>
      <Text variant="body" color={colors.text.secondary} style={{ marginTop: 6 }}>
        Alıcılar təsdiqlənmiş satıcılara daha çox güvənir. Cəmi 2 dəqiqə çəkir.
      </Text>

      <View style={{ gap: 12, marginTop: 20 }}>
        {options.map((o) => {
          const active = o.id === selected;
          return (
            <Pressable key={o.id} testID={`kyc-${o.id}`} accessibilityRole="radio" accessibilityState={{ checked: active }}
              onPress={() => setKycMethod(o.id)} style={[styles.card, active && styles.cardActive]}>
              <View style={[styles.icon, { backgroundColor: o.iconBg }]}>
                <o.Icon size={22} color={active ? colors.brand.emerald : colors.text.primary} strokeWidth={1.8} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text variant="title">{o.title}</Text>
                  {o.recommended ? <Badge kind="recommended" /> : null}
                </View>
                <Text variant="caption" color={colors.text.secondary}>{o.text}</Text>
              </View>
              <View style={[styles.radio, active && styles.radioActive]}>{active ? <View style={styles.dot} /> : null}</View>
            </Pressable>
          );
        })}
      </View>

      <View style={{ marginTop: 24 }}>
        <CheckList items={['“Təsdiqlənmiş” nişanı profilinizdə', '“Pul qorunur” ilə təhlükəsiz satış', 'Axtarışda önə çıxma']} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  cardActive: { borderColor: colors.brand.ink, borderWidth: 2 },
  icon: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.border.strong, alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: colors.brand.ink, borderWidth: 2 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand.ink },
});
