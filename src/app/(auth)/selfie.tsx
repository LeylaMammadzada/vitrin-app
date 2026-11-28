import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ScanFace } from 'lucide-react-native';
import { Button, CheckList, NavBar, Screen, Stepper, Text } from '@/components';
import { useSession } from '@/store/session';
import { colors } from '@/theme';

/** 06 · Selfie (UI; kamera + canlılıq yoxlaması KYC provayderinin SDK-sı ilə) */
export default function SelfieScreen() {
  const { setKycStatus } = useSession();
  const [loading, setLoading] = useState(false);

  async function capture() {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1200));
    setLoading(false);
    setKycStatus('verified');
    router.replace('/verified');
  }

  return (
    <Screen dark header={<NavBar title="Selfie" dark />} footer={<Button label="Selfie çək" variant="secondary" onPress={capture} loading={loading} testID="selfie-capture" />}>
      <View style={{ marginTop: 8 }}><Stepper total={3} current={3} dark /></View>
      <Text variant="caption" color="rgba(255,255,255,0.6)" style={{ marginTop: 10 }}>Addım 3/3</Text>
      <Text variant="h24" color={colors.text.inverse} style={{ marginTop: 6 }}>Üzünüzü ovala yerləşdirin</Text>

      <View style={styles.ovalWrap}>
        <View style={styles.oval}><ScanFace size={64} color="rgba(255,255,255,0.35)" strokeWidth={1.3} /></View>
      </View>

      <CheckList color={colors.text.inverse} textColor="rgba(255,255,255,0.8)"
        items={['Yaxşı işıqlı yerdə olun', 'Eynək və papağı çıxarın', 'Telefonu göz səviyyəsində tutun']} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  ovalWrap: { alignItems: 'center', marginVertical: 28 },
  oval: { width: 220, height: 290, borderRadius: 145, borderWidth: 3, borderColor: colors.text.inverse, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
});
