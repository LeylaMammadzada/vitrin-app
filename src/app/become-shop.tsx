import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Store } from 'lucide-react-native';
import { Button, CheckList, Field, NavBar, Screen, Text } from '@/components';
import { track } from '@/services/analytics';
import { becomeShop } from '@/services/profile';
import { useSession } from '@/store/session';
import { colors } from '@/theme';
import { t } from '@/i18n';

/** Mağaza ol: yerli butiklər üçün (yeni məhsul, ölçü/rəng variantları, stok, "Mağazalar" bölməsi) */
export default function BecomeShop() {
  const { profile, kycStatus, refreshProfile } = useSession();
  const [name, setName] = useState(profile?.shopName ?? profile?.fullName ?? '');
  const [voen, setVoen] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const digits = voen.replace(/\D/g, '');
  const voenOk = !digits || digits.length === 10;

  async function save() {
    setBusy(true); setErr(null);
    try {
      await becomeShop(name, digits || undefined);
      track('become_shop');
      await refreshProfile();
      router.replace(kycStatus === 'verified' ? '/(tabs)/sell' : '/kyc');
    } catch (e) {
      setErr(e instanceof Error ? e.message : t('Alınmadı'));
    } finally { setBusy(false); }
  }

  return (
    <Screen header={<NavBar title="Mağaza ol" />}
      footer={<>
        {err ? <Text variant="caption" color={colors.status.danger}>{err}</Text> : null}
        <Button label={kycStatus === 'verified' ? t('Mağazanı aç') : t('Davam et: satıcı doğrulaması')} onPress={save} loading={busy}
          disabled={!name.trim() || !voenOk} testID="become-shop-save" />
      </>}>
      <View style={{ gap: 18, marginTop: 8, paddingBottom: 12 }}>
        <View style={{ alignItems: 'center', gap: 10, marginTop: 8 }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.brand.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Store size={28} color={colors.brand.foil[0]} strokeWidth={1.6} />
          </View>
          <Text variant="editorial" align="center">Instagram butikiniz üçün yerli vitrin</Text>
          <Text variant="caption" color={colors.text.secondary} align="center">Yeni məhsullar “Mağazalar” bölməsində görünür. Pul alıcı təsdiqləyənə qədər qorunur.</Text>
        </View>
        <CheckList items={[t('Ölçü və rəng variantları, stok sayı'), t('Brendli vitrin səhifəsi və paylaşma linki'), t('Instagram Story-də bir toxunuşla paylaş')]} />
        <Field label="Mağaza adı" value={name} onChangeText={setName} placeholder={t('Məs: Nərgiz Butik')} testID="shop-name" />
        <Field label="VÖEN (istəyə görə)" value={voen} onChangeText={setVoen} keyboardType="number-pad" placeholder="1234567890"
          hint="Fərdi sahibkarsınızsa. Hamıya görünmür." error={voenOk ? undefined : t('VÖEN 10 rəqəmdən ibarətdir')} />
        {kycStatus !== 'verified' ? <Text variant="caption" color={colors.text.secondary}>Satmaq üçün şəxsiyyət doğrulaması (SİMA və ya vəsiqə) lazımdır, növbəti addımda edəcəksiniz.</Text> : null}
      </View>
    </Screen>
  );
}
