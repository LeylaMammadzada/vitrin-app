import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { Button, InfoBox, NavBar, Screen, Text } from '@/components';
import { AuthError, digitsOnly, formatAzPhone, isValidAzPhone, sendOtp } from '@/services/auth';
import { useSession } from '@/store/session';
import { colors, controlHeight, radius, type } from '@/theme';
import { t } from '@/i18n';

const PHONE_ERRORS: Record<AuthError, string> = {
  invalid_phone: 'Nömrə düzgün deyil. Məsələn: 50 123 45 67',
  invalid_code: 'Kod yanlışdır.',
  rate_limited: 'Çox cəhd edildi. Bir neçə dəqiqə sonra yenidən yoxlayın.',
  sms_unavailable: 'SMS ilə giriş hazırda əlçatan deyil. Google ilə davam edin və ya bir az sonra yoxlayın.',
  network: 'Bağlantı xətası. Yenidən cəhd edin.',
};

/** 02 · Telefon nömrəsi */
export default function PhoneScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const { setPhone } = useSession();
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const valid = isValidAzPhone(digits);

  async function submit() {
    setLoading(true);
    setError(null);
    const res = await sendOtp(digits);
    setLoading(false);
    if (!res.ok) {
      setError(PHONE_ERRORS[res.error] ?? PHONE_ERRORS.network);
      return;
    }
    setPhone(digits);
    router.push('/otp');
  }

  return (
    <Screen header={<NavBar />} footer={<Button label="Kod göndər" onPress={submit} disabled={!valid} loading={loading} testID="send-code" />}>
      <Text variant="h24" style={{ marginTop: 8 }}>{mode === 'login' ? 'Xoş gördük' : 'Telefon nömrəniz'}</Text>
      <Text variant="body" color={colors.text.secondary} style={{ marginTop: 6 }}>
        Təsdiq kodunu SMS ilə göndərəcəyik.
      </Text>

      <Text variant="captionMedium" color={colors.text.secondary} style={{ marginTop: 28, marginBottom: 8 }}>Mobil nömrə</Text>
      <View style={[styles.field, error && styles.fieldError]}>
        <Text style={type.title}>+994</Text>
        <View style={styles.divider} />
        <TextInput
          testID="phone-input"
          value={formatAzPhone(digits)}
          onChangeText={(t) => { setDigits(digitsOnly(t).slice(0, 9)); setError(null); }}
          placeholder={t('50 123 45 67')}
          placeholderTextColor={colors.text.tertiary}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel"
          autoFocus
          maxLength={12}
          style={[type.title, styles.input]}
        />
      </View>
      {error ? <Text variant="caption" color={colors.status.danger} style={{ marginTop: 6 }}>{error}</Text> : null}

      <View style={{ marginTop: 20 }}>
        <InfoBox icon={<Lock size={18} color={colors.text.secondary} strokeWidth={1.8} />}>
          Nömrəniz alıcılara göstərilmir. Bütün yazışmalar tətbiqdaxili çatda olur.
        </InfoBox>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { height: controlHeight, borderRadius: radius.control, borderWidth: 1, borderColor: colors.border.default, backgroundColor: colors.bg.surface, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  fieldError: { borderColor: colors.status.danger },
  divider: { width: 1, height: 22, backgroundColor: colors.border.default, marginHorizontal: 12 },
  input: { flex: 1, height: '100%', color: colors.text.primary },
});
