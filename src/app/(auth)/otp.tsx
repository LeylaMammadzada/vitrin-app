import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Button, NavBar, OtpInput, Screen, Text } from '@/components';
import { MOCK_MODE, maskAzPhone, OTP_RESEND_SECONDS, sendOtp, verifyOtp } from '@/services/auth';
import { useSession } from '@/store/session';
import { colors } from '@/theme';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** 03 · SMS kod (OTP) */
export default function OtpScreen() {
  const { phone, signIn, refreshProfile } = useSession();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [left, setLeft] = useState(OTP_RESEND_SECONDS);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  async function submit(value = code) {
    if (!phone || value.length !== 6) return;
    setLoading(true);
    setError(null);
    const res = await verifyOtp(phone, value);
    setLoading(false);
    if (!res.ok) {
      setError('Kod yanlışdır. Yenidən yoxlayın.');
      setCode('');
      return;
    }
    signIn(res.userId);
    await refreshProfile();
    // Alıcıdan KYC tələb olunmur: birbaşa vitrinə. Satıcı KYC-si "Sat" bölməsində soruşulur.
    router.replace('/(tabs)');
  }

  async function resend() {
    if (!phone) return;
    await sendOtp(phone);
    setLeft(OTP_RESEND_SECONDS);
    setCode('');
    setError(null);
  }

  return (
    <Screen header={<NavBar />} footer={<Button label="Təsdiqlə" onPress={() => submit()} disabled={code.length !== 6} loading={loading} testID="verify-code" />}>
      <Text variant="h24" style={{ marginTop: 8 }}>SMS kodu daxil edin</Text>
      <Text variant="body" color={colors.text.secondary} style={{ marginTop: 6 }}>
        {phone ? `${maskAzPhone(phone)} nömrəsinə göndərdik` : 'Nömrənizə göndərdik'}
      </Text>

      <View style={{ marginTop: 28 }}>
        <OtpInput value={code} error={!!error} onChange={(v) => { setCode(v); setError(null); if (v.length === 6) submit(v); }} />
      </View>
      {error ? <Text variant="caption" color={colors.status.danger} style={{ marginTop: 10 }}>{error}</Text> : null}

      <View style={{ flexDirection: 'row', marginTop: 16, gap: 6 }}>
        {left > 0 ? (
          <>
            <Text variant="caption" color={colors.text.tertiary}>Kodu yenidən göndər</Text>
            <Text variant="captionMedium" color={colors.brand.emerald}>{mmss(left)}</Text>
          </>
        ) : (
          <Pressable onPress={resend} hitSlop={10} testID="resend-code">
            <Text variant="captionMedium" color={colors.brand.emerald}>Kodu yenidən göndər</Text>
          </Pressable>
        )}
      </View>

      {MOCK_MODE ? (
        <Text variant="caption" color={colors.text.tertiary} style={{ marginTop: 24 }}>Test rejimi: kod 123456</Text>
      ) : null}
    </Screen>
  );
}
