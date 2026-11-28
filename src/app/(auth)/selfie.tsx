import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ScanFace } from 'lucide-react-native';
import { Button, CheckList, NavBar, Screen, Stepper, Text } from '@/components';
import { useSession } from '@/store/session';
import { submitKyc } from '@/services/profile';
import { CameraHandle, CameraSurface } from '@/components/CameraSurface';
import { kycCaptures, kycFlow } from '@/services/kyc';
import { colors } from '@/theme';

/**
 * 06 · Selfie (expo-camera, ön kamera).
 * Bu ekran yalnız KYC provayderi (Didit) qoşulmayanda görünür. Backend varsa müraciət admin
 * növbəsinə düşür (/kyc-pending), yoxdursa (demo) dərhal təsdiqlənir.
 */
export default function SelfieScreen() {
  const { setKycStatus } = useSession();
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const cam = useRef<CameraHandle>(null);

  async function capture() {
    setLoading(true);
    kycCaptures.set('selfie', (await cam.current?.capture()) ?? null);
    await new Promise((r) => setTimeout(r, 1200));
    kycCaptures.clear(); // şəxsi şəkilləri yaddaşda saxlamırıq
    if (kycFlow.target === 'remote') { setLoading(false); setKycStatus('pending'); router.replace('/kyc-pending'); return; }
    // kyc-start funksiyası deploy olunmayıbsa: müraciəti birbaşa bazaya yaz (admin paneldə təsdiqlənir).
    // Backend yoxdursa (demo) submitKyc dərhal 'verified' qaytarır.
    try {
      const s = await submitKyc('id-selfie');
      setKycStatus(s);
      router.replace(s === 'pending' ? '/kyc-pending' : '/verified');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Göndərilmədi, yenidən cəhd edin');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen dark header={<NavBar title="Selfie" dark />} footer={<Button label="Selfie çək" variant="secondary" onPress={capture} loading={loading} testID="selfie-capture" />}>
      <View style={{ marginTop: 8 }}><Stepper total={3} current={3} dark /></View>
      {err ? <Text variant="caption" color={colors.status.danger} style={{ marginTop: 10 }}>{err}</Text> : null}
      <Text variant="caption" color="rgba(255,255,255,0.6)" style={{ marginTop: 10 }}>Addım 3/3</Text>
      <Text variant="h24" color={colors.text.inverse} style={{ marginTop: 6 }}>Üzünüzü ovala yerləşdirin</Text>

      <View style={styles.ovalWrap}>
        <CameraSurface ref={cam} facing="front" style={styles.cam}>
          <View style={styles.oval} pointerEvents="none"><ScanFace size={64} color="rgba(255,255,255,0.25)" strokeWidth={1.3} /></View>
        </CameraSurface>
      </View>

      <CheckList color={colors.text.inverse} textColor="rgba(255,255,255,0.8)"
        items={['Yaxşı işıqlı yerdə olun', 'Eynək və papağı çıxarın', 'Telefonu göz səviyyəsində tutun']} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  ovalWrap: { alignItems: 'center', marginVertical: 28 },
  cam: { width: 240, height: 310, borderRadius: 155 },
  oval: { width: 220, height: 290, borderRadius: 145, borderWidth: 3, borderColor: colors.text.inverse, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
});
