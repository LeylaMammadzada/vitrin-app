import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button, Field, InfoBox, NavBar, Screen, Text } from '@/components';
import { formatIban, getPayoutAccount, isValidAzIban, normalizeIban, savePayoutAccount } from '@/services/payout';
import { useSession } from '@/store/session';
import { colors } from '@/theme';
import { t } from '@/i18n';

/** Satıcının pul alacağı hesab (FR-4.4) */
export default function PayoutScreen() {
  const { profile } = useSession();
  const [holder, setHolder] = useState(profile?.fullName ?? '');
  const [iban, setIban] = useState('');
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getPayoutAccount().then((a) => {
      if (!a) return;
      setHolder(a.holderName); setIban(a.iban ? formatIban(a.iban) : ''); setVerified(a.verified);
    }, () => undefined);
  }, []);

  const raw = normalizeIban(iban);
  const ibanErr = raw.length >= 28 && !isValidAzIban(raw) ? 'IBAN səhvdir — rəqəmləri yoxlayın' : undefined;

  async function save() {
    setBusy(true); setErr(null);
    try { await savePayoutAccount({ holderName: holder, iban: raw }); router.back(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Yadda saxlanmadı'); } finally { setBusy(false); }
  }

  return (
    <Screen header={<NavBar title="Pul alacağım hesab" />}
      footer={<>
        {err ? <Text variant="caption" color={colors.status.danger}>{err}</Text> : null}
        <Button label="Yadda saxla" onPress={save} loading={busy} disabled={!isValidAzIban(raw) || holder.trim().length < 3} testID="payout-save" />
      </>}>
      <View style={{ gap: 16, marginTop: 8 }}>
        <InfoBox>Alıcı məhsulu qəbul edəndə pul (5% komissiya çıxılmaqla) 1 iş günü ərzində bu hesaba köçürülür. Hesab sizin adınıza olmalıdır.</InfoBox>
        <Field label="Hesab sahibi" value={holder} onChangeText={setHolder} placeholder={t('Ad Soyad (vəsiqədəki kimi)')} testID="payout-holder" />
        <Field label="IBAN" value={iban} onChangeText={(t) => setIban(formatIban(t).slice(0, 34))} autoCapitalize="characters"
          placeholder={t('AZ00 XXXX 0000 0000 0000 0000 0000')} error={ibanErr} hint="Bank tətbiqində kartın “Rekvizitlər” bölməsində" testID="payout-iban" />
        {verified ? <Text variant="caption" color={colors.brand.emerald}>Bank tərəfindən təsdiqlənib</Text>
          : iban ? <Text variant="caption" color={colors.text.secondary}>İlk köçürmədə bank hesabı təsdiqləyəcək</Text> : null}
      </View>
    </Screen>
  );
}
