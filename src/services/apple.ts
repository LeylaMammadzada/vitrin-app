/**
 * "Apple ilə daxil ol" — yalnız iOS. App Store qaydası 4.8: Google ilə giriş olan app-da
 * Apple ilə giriş də olmalıdır.
 *
 * Axın: expo-apple-authentication → Apple identityToken → supabase.auth.signInWithIdToken({ provider: 'apple' }).
 * Supabase → Authentication → Providers → Apple: Enable, "Client IDs" sahəsinə bundle id (az.vitrin.app).
 * Native axında Apple secret key lazım deyil.
 */
import { Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { MOCK_MODE } from './auth';
import { supabase } from './supabase';

export type AppleResult =
  | { ok: true; userId: string }
  | { ok: false; error: 'cancelled' | 'not_enabled' | 'unavailable' | 'network' };

/** Apple ilə girişi göstərməyə dəyərmi (iOS 13+ cihaz) */
export async function isAppleSignInAvailable() {
  if (Platform.OS !== 'ios') return false;
  try {
    return await AppleAuthentication.isAvailableAsync();
  } catch {
    return false;
  }
}

export async function signInWithApple(): Promise<AppleResult> {
  if (Platform.OS !== 'ios') return { ok: false, error: 'unavailable' };
  if (MOCK_MODE || !supabase) {
    await new Promise((r) => setTimeout(r, 600));
    return { ok: true, userId: 'mock-user-1' };
  }
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });
    if (!credential.identityToken) return { ok: false, error: 'network' };

    const { data, error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: credential.identityToken });
    if (error || !data.session) {
      return { ok: false, error: error && /provider is not enabled|unsupported provider/i.test(error.message) ? 'not_enabled' : 'network' };
    }

    // Apple adı yalnız ilk girişdə verir: profil üçün saxlayırıq
    const name = credential.fullName ? AppleAuthentication.formatFullName(credential.fullName) : '';
    if (name) await supabase.auth.updateUser({ data: { full_name: name } });

    return { ok: true, userId: data.session.user.id };
  } catch (e) {
    const code = (e as { code?: string })?.code;
    if (code === 'ERR_REQUEST_CANCELED') return { ok: false, error: 'cancelled' };
    return { ok: false, error: 'network' };
  }
}
