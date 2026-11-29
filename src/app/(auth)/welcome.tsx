import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useEffect, useState } from 'react';
import * as AppleAuthentication from 'expo-apple-authentication';
import { router } from 'expo-router';
import { Zap } from 'lucide-react-native';
import { signInWithSima } from '@/services/sima';
import { signInWithGoogle } from '@/services/google';
import { isAppleSignInAvailable, signInWithApple } from '@/services/apple';
import { GoogleIcon } from '@/components/GoogleIcon';
import { useSession } from '@/store/session';
import { Badge, Button, ProductImage, Screen, Text } from '@/components';
import { colors, radius, type } from '@/theme';

/** 01 · Xoş gəldiniz */
export default function Welcome() {
  const { signIn, setKycMethod, setKycStatus, refreshProfile } = useSession();
  const [sima, setSima] = useState<'idle' | 'busy' | 'soon'>('idle');
  const [google, setGoogle] = useState<'idle' | 'busy'>('idle');
  const [googleErr, setGoogleErr] = useState<string | null>(null);
  const [appleAvailable, setAppleAvailable] = useState(false);

  useEffect(() => {
    let alive = true;
    isAppleSignInAvailable().then((v) => { if (alive) setAppleAvailable(v); });
    return () => { alive = false; };
  }, []);

  async function appleLogin() {
    setGoogleErr(null);
    const r = await signInWithApple();
    if (!r.ok) {
      if (r.error === 'not_enabled') setGoogleErr('Apple ilə giriş hələ aktiv edilməyib. Telefon nömrəsi ilə davam edin.');
      else if (r.error === 'network') setGoogleErr('Apple ilə daxil olmaq alınmadı. Yenidən cəhd edin.');
      return;
    }
    signIn(r.userId);
    await refreshProfile();
    router.replace('/(tabs)');
  }

  async function googleLogin() {
    setGoogle('busy');
    setGoogleErr(null);
    const r = await signInWithGoogle();
    setGoogle('idle');
    if (!r.ok) {
      if (r.error === 'not_enabled') setGoogleErr('Google ilə giriş hələ aktiv edilməyib. Telefon nömrəsi ilə davam edin.');
      else if (r.error === 'network') setGoogleErr('Google ilə daxil olmaq alınmadı. Yenidən cəhd edin.');
      return;
    }
    signIn(r.userId);
    await refreshProfile();
    // Alıcıdan KYC tələb olunmur: birbaşa vitrinə. Satıcı KYC-si "Sat" bölməsində soruşulur.
    router.replace('/(tabs)');
  }

  async function simaLogin() {
    setSima('busy');
    const r = await signInWithSima();
    if (!r.ok) { setSima(r.error === 'not_available' ? 'soon' : 'idle'); return; }
    signIn(r.userId);
    if (r.verified) { setKycMethod('sima'); setKycStatus('verified'); }
    router.replace('/(tabs)');
  }

  return (
    <Screen
      scroll={false}
      footer={
        <>
          <Button label="Telefon nömrəsi ilə başla" onPress={() => router.push('/phone')} testID="start-phone" />
          {Platform.OS === 'ios' && appleAvailable ? (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
              cornerRadius={radius.control}
              style={styles.apple}
              onPress={appleLogin}
              testID="start-apple"
            />
          ) : null}
          <Button label="Google ilə davam et" variant="secondary" onPress={googleLogin} loading={google === 'busy'} testID="start-google"
            icon={<GoogleIcon size={18} />} />
          {googleErr ? (
            <Text variant="caption" color={colors.status.danger} align="center" testID="google-error">{googleErr}</Text>
          ) : null}
          <Button label="SİMA ilə daxil ol" variant="secondary" onPress={simaLogin} loading={sima === 'busy'} testID="start-sima"
            icon={<Zap size={18} color={colors.brand.emerald} strokeWidth={2} />} />
          {sima === 'soon' ? (
            <Text variant="caption" color={colors.text.secondary} align="center" testID="sima-soon">
              SİMA ilə giriş tezliklə. Hələlik telefon nömrəsi ilə daxil olun.
            </Text>
          ) : null}
          <Pressable onPress={() => router.push({ pathname: '/phone', params: { mode: 'login' } })} style={styles.login} hitSlop={8}>
            <Text variant="bodyMedium">Hesabım var · Daxil ol</Text>
          </Pressable>
          <Text variant="caption" color={colors.text.tertiary} align="center">
            Davam etməklə{' '}
            <Text variant="caption" color={colors.text.secondary} style={styles.link} accessibilityRole="link" testID="open-terms"
              onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })}>İstifadə şərtləri</Text>
            {' '}və{' '}
            <Text variant="caption" color={colors.text.secondary} style={styles.link} accessibilityRole="link" testID="open-privacy"
              onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })}>Məxfilik siyasətini</Text>
            {' '}qəbul edirsiniz.
          </Text>
        </>
      }
    >
      <View style={styles.hero}>
        <View style={styles.col}>
          <ProductImage tint={['#E3C9A6', '#F3ECE3']} style={{ flex: 1.1 }} />
          <View style={{ flex: 1 }}>
            <ProductImage tint={['#E5D3C1', '#F4EEE8']} style={{ flex: 1 }} />
            <View style={styles.badge}><Badge kind="verified" /></View>
          </View>
        </View>
        <View style={styles.col}>
          <ProductImage tint={['#BFD7C9', '#F1EEE9']} style={{ flex: 0.75 }} />
          <ProductImage tint={['#B9C3DA', '#F1EEEC']} style={{ flex: 1.25 }} />
        </View>
      </View>

      <Text style={[type.logo, styles.logo]}>Vitrin</Text>
      <Text variant="body" color={colors.text.secondary} style={{ marginTop: 8 }}>
        Bakının ən səliqəli vitrini. Təsdiqlənmiş satıcılar, yoxlanılmış texnika və qorunan ödəniş.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flex: 1, maxHeight: 420, marginTop: 12, backgroundColor: colors.brand.emerald, borderRadius: radius.xl, padding: 14, flexDirection: 'row', gap: 10 },
  col: { flex: 1, gap: 10 },
  badge: { position: 'absolute', left: 10, bottom: 10 },
  logo: { fontSize: 44, lineHeight: 52, marginTop: 28, color: colors.text.primary },
  apple: { width: '100%', height: 52 },
  login: { alignItems: 'center', paddingVertical: 6 },
  link: { textDecorationLine: 'underline' },
});
