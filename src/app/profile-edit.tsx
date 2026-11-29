import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button, Field, NavBar, Screen, Text } from '@/components';
import { updateMyProfile } from '@/services/profile';
import { useSession } from '@/store/session';
import { colors } from '@/theme';
import { t } from '@/i18n';

/** Profil: ad, istifadəçi adı (@handle), rayon, bio, Instagram */
export default function ProfileEdit() {
  const { profile, refreshProfile } = useSession();
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [handle, setHandle] = useState(profile?.handle ?? '');
  const [district, setDistrict] = useState(profile?.district ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [instagram, setInstagram] = useState(profile?.instagram ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const handleOk = !handle || /^[a-z0-9_.]{3,30}$/.test(handle.toLowerCase().replace(/^@/, ''));

  async function save() {
    setBusy(true); setErr(null);
    try {
      await updateMyProfile({ fullName, handle, district, bio, instagram });
      await refreshProfile();
      router.back();
    } catch (e) {
      const m = e instanceof Error ? e.message : '';
      setErr(m.includes('duplicate') || m.includes('artıq') ? 'Bu istifadəçi adı artıq tutulub' : m || 'Yadda saxlanmadı');
    } finally { setBusy(false); }
  }

  return (
    <Screen header={<NavBar title="Profil" />}
      footer={<>
        {err ? <Text variant="caption" color={colors.status.danger}>{err}</Text> : null}
        <Button label="Yadda saxla" onPress={save} loading={busy} disabled={!handleOk} testID="profile-save" />
      </>}>
      <View style={{ gap: 16, marginTop: 8, paddingBottom: 12 }}>
        <Field label="Ad, soyad" value={fullName} onChangeText={setFullName} testID="profile-name" />
        <Field label="İstifadəçi adı" value={handle} onChangeText={(t) => setHandle(t.replace(/\s/g, '').toLowerCase())} placeholder={t('aysel.style')}
          hint="3–30 simvol: hərf, rəqəm, nöqtə, _" error={handleOk ? undefined : 'Yalnız latın hərfləri, rəqəm, nöqtə və _'} />
        <Field label="Rayon" value={district} onChangeText={setDistrict} placeholder={t('Yasamal')} />
        <Field label="Haqqında" value={bio} onChangeText={setBio} multiline />
        <Field label="Instagram" value={instagram} onChangeText={setInstagram} placeholder={t('@aysel.style')} />
      </View>
    </Screen>
  );
}
