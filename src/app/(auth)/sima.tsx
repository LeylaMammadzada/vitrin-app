import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Zap } from 'lucide-react-native';
import { Button, CheckList, InfoBox, NavBar, Screen, Text } from '@/components';
import { useSession } from '@/store/session';
import { submitKyc } from '@/services/profile';
import { kycFlow } from '@/services/kyc';
import { colors, radius } from '@/theme';

/**
 * SİMA ilə doğrulama (keçid ekranı).
 * Real inteqrasiya: SİMA tətbiqinə deep link → geri qayıdış (callback) → backend yoxlayır.
 * SİMA müqaviləsi olana qədər simulyasiyadır: backend varsa müraciət admin növbəsinə düşür.
 */
export default function SimaScreen() {
  const { setKycStatus } = useSession();
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function start() {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1200));
    if (kycFlow.target === 'remote') { setLoading(false); setKycStatus('pending'); router.replace('/kyc-pending'); return; }
    // kyc-start funksiyası deploy olunmayıbsa: müraciəti birbaşa bazaya yaz (admin paneldə təsdiqlənir).
    // Backend yoxdursa (demo) submitKyc dərhal 'verified' qaytarır.
    try {
      const s = await submitKyc('sima');
      setKycStatus(s);
      router.replace(s === 'pending' ? '/kyc-pending' : '/verified');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Göndərilmədi, yenidən cəhd edin');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen header={<NavBar title="SİMA ilə doğrulama" />} footer={<Button label="SİMA-nı aç" variant="emerald" onPress={start} loading={loading} testID="open-sima" />}>
      {err ? <Text variant="caption" color={colors.status.danger}>{err}</Text> : null}
      <View style={styles.icon}><Zap size={32} color={colors.brand.emerald} strokeWidth={1.8} /></View>
      <Text variant="h24" style={{ marginTop: 20 }}>SİMA tətbiqində təsdiqləyin</Text>
      <Text variant="body" color={colors.text.secondary} style={{ marginTop: 6 }}>
        SİMA açılacaq, siz Vitrin-ə adınızı və FİN kodunuzu paylaşmağa icazə verəcəksiniz.
      </Text>
      <View style={{ marginTop: 24 }}>
        <CheckList items={['Ad, soyad və FİN kod', 'Şəkil və sənəd göndərmək lazım deyil', 'Təxminən 30 saniyə']} />
      </View>
      <View style={{ marginTop: 24 }}>
        <InfoBox>Test rejimi: bu düymə SİMA cavabını simulyasiya edir.</InfoBox>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: { marginTop: 16, width: 64, height: 64, borderRadius: radius.lg, backgroundColor: colors.brand.emeraldSoft, alignItems: 'center', justifyContent: 'center' },
});
