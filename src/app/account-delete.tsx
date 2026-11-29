import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button, CheckList, NavBar, Screen, Text } from '@/components';
import { deleteMyAccount } from '@/services/account';
import { useSession } from '@/store/session';
import { colors } from '@/theme';

const ERRORS = {
  active_orders: 'Aktiv sifarişiniz var (ödənilib, yolda və ya mübahisədə). Sifariş bağlandıqdan sonra hesabı silə bilərsiniz.',
  not_authenticated: 'Sessiya bitib. Yenidən daxil olun və təkrar cəhd edin.',
  network: 'Bağlantı xətası. Bir az sonra yenidən cəhd edin.',
} as const;

/** Hesabı sil: təsdiq ekranı */
export default function AccountDelete() {
  const { signOut } = useSession();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function run() {
    setBusy(true); setErr(null);
    const r = await deleteMyAccount();
    setBusy(false);
    if (!r.ok) { setErr(ERRORS[r.error]); return; }
    signOut();
    router.replace('/welcome');
  }

  return (
    <Screen header={<NavBar title="Hesabı sil" />}
      footer={<>
        {err ? <Text variant="caption" color={colors.status.danger} testID="delete-error">{err}</Text> : null}
        {confirm
          ? <Button label="Bəli, hesabımı sil" onPress={run} loading={busy} testID="delete-confirm" />
          : <Button label="Davam et" variant="secondary" onPress={() => setConfirm(true)} testID="delete-continue" />}
        <Button label="İmtina" variant="ghost" onPress={() => router.back()} />
      </>}>
      <View style={{ gap: 16, marginTop: 8 }}>
        <Text variant="h24">Hesabınızı silmək istəyirsiniz?</Text>
        <Text variant="body" color={colors.text.secondary}>Bu addım geri qaytarılmır. Silindikdən sonra eyni nömrə ilə yenidən qeydiyyatdan keçə bilərsiniz, amma köhnə məlumatlar bərpa olunmur.</Text>
        <CheckList items={[
          'Profil, ad, istifadəçi adı və şəkil silinir',
          'Elanlarınız, seçilmişlər, mesajlar və bildirişlər silinir',
          'Doğrulama (KYC) məlumatlarınız silinir',
          'Tamamlanmış sifarişlər qanuni uçot üçün adsız saxlanılır',
        ]} />
        {confirm ? <Text variant="bodyMedium" color={colors.status.danger}>Son təsdiq: hesabı silmək üçün aşağıdakı düyməyə basın.</Text> : null}
      </View>
    </Screen>
  );
}
