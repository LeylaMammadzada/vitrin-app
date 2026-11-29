import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Clock, XCircle } from 'lucide-react-native';
import { Button, CheckList, InfoBox, NavBar, Screen, Text } from '@/components';
import { goHome } from '@/navigation';
import { fetchKycState, KycState } from '@/services/kyc';
import { useSession } from '@/store/session';
import { colors, radius } from '@/theme';

const POLL_MS = 5000;

/**
 * KYC nəticəsi gözlənilir (Didit webhook-u və ya admin təsdiqi).
 * Ekran açıq qaldıqca hər 5 saniyədə yoxlayır; bağlansa nəticə push bildirişlə gəlir.
 */
export default function KycPending() {
  const { setKycStatus } = useSession();
  const [state, setState] = useState<KycState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const again = useRef<() => void>(() => {});

  const check = useCallback(async () => {
    const s = await fetchKycState();
    if (s) setState(s);
    if (s?.status === 'verified') { setKycStatus('verified'); router.replace('/verified'); return; }
    if (s?.status === 'rejected') { setKycStatus('rejected'); return; }
    timer.current = setTimeout(() => again.current(), POLL_MS);
  }, [setKycStatus]);

  useEffect(() => {
    again.current = check;
    // Starts polling an external service; setState happens after the await.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    check();
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [check]);

  if (state?.status === 'rejected') {
    return (
      <Screen header={<NavBar title="Doğrulama" />}
        footer={
          <>
            <Button label="Yenidən cəhd et" onPress={() => router.replace('/kyc')} testID="kyc-retry" />
            <Button label="Sonra" variant="ghost" onPress={() => goHome()} />
          </>
        }>
        <View style={[styles.icon, { backgroundColor: '#FBE9EA' }]}><XCircle size={32} color={colors.status.danger} strokeWidth={1.8} /></View>
        <Text variant="h24" style={{ marginTop: 20 }}>Doğrulama alınmadı</Text>
        <Text variant="body" color={colors.text.secondary} style={{ marginTop: 6 }}>
          {state.reason ?? 'Sənəd və ya selfie yoxlamadan keçmədi.'}
        </Text>
        <View style={{ marginTop: 24 }}>
          <CheckList items={['Vəsiqənin hər iki üzü aydın görünsün', 'Parıltı və kölgə olmasın', 'Selfie-ni yaxşı işıqda çəkin']} />
        </View>
      </Screen>
    );
  }

  const inReview = state?.providerStatus === 'In Review';
  return (
    <Screen header={<NavBar title="Doğrulama" />}
      footer={<Button label="Vitrinə bax" variant="secondary" onPress={() => goHome()} testID="kyc-pending-home" />}>
      <View style={styles.icon}><Clock size={32} color={colors.brand.emerald} strokeWidth={1.8} /></View>
      <Text variant="h24" style={{ marginTop: 20 }}>Məlumatlarınız yoxlanılır</Text>
      <Text variant="body" color={colors.text.secondary} style={{ marginTop: 6 }}>
        {inReview
          ? 'Komandamız müraciətinizə əl ilə baxır. Adətən bir neçə saat çəkir.'
          : 'Adətən bir neçə dəqiqə çəkir. Bu vaxt alış-veriş edə bilərsiniz.'}
      </Text>
      <View style={styles.row}>
        <ActivityIndicator color={colors.brand.emerald} />
        <Text variant="caption" color={colors.text.secondary}>Nəticə gələn kimi bildiriş göndərəcəyik</Text>
      </View>
      <View style={{ marginTop: 24 }}>
        <InfoBox>Alıcı kimi alış-veriş üçün doğrulama lazım deyil. Bu, yalnız satış üçündür.</InfoBox>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: { marginTop: 16, width: 64, height: 64, borderRadius: radius.lg, backgroundColor: colors.brand.emeraldSoft, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20 },
});
