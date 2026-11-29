/**
 * "Google ilə davam et" — Supabase Auth Google provayderi (OAuth + PKCE).
 *
 * Axın (iOS / Android):
 *   1. supabase.auth.signInWithOAuth({ provider: 'google', skipBrowserRedirect: true }) → Google giriş URL-i
 *   2. expo-web-browser təhlükəsiz brauzer pəncərəsi açır (ASWebAuthenticationSession / Custom Tabs)
 *   3. Google → Supabase → app-a qayıdış: vitrin://auth/callback?code=...
 *   4. exchangeCodeForSession(code) → Supabase sessiyası (AsyncStorage-da saxlanır)
 *
 * Web-də səhifə Google-a yönləndirilir və geri qayıdanda ?code=... `completeGoogleRedirect()` ilə tamamlanır.
 *
 * Bu üsulla app-a yalnız Supabase lazımdır: Google Client ID / Secret Supabase panelində saxlanır,
 * app-ın kodunda heç bir gizli açar yoxdur. Alıcıya KYC lazım deyil; satıcı KYC-si "Sat" bölməsindədir.
 */
import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { MOCK_MODE } from './auth';
import { supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

export type GoogleResult =
  | { ok: true; userId: string }
  | { ok: false; error: 'cancelled' | 'not_enabled' | 'network' };

/** Google-dan sonra qayıdılacaq ünvan. Supabase → Authentication → URL Configuration → Redirect URLs-ə əlavə edilməlidir. */
export function googleRedirectUrl() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return window.location.origin;
  // Hazır build-də: vitrin://auth/callback; Expo Go-da: exp://<ip>:8081/--/auth/callback
  return Linking.createURL('auth/callback');
}

function codeFrom(url: string): { code?: string; error?: string } {
  const q = url.split('#')[0].split('?')[1] ?? '';
  const params = new URLSearchParams(q);
  return { code: params.get('code') ?? undefined, error: params.get('error_description') ?? params.get('error') ?? undefined };
}

function mapError(message?: string): 'not_enabled' | 'network' {
  return message && /provider is not enabled|unsupported provider/i.test(message) ? 'not_enabled' : 'network';
}

export async function signInWithGoogle(): Promise<GoogleResult> {
  if (MOCK_MODE || !supabase) {
    await new Promise((r) => setTimeout(r, 800));
    return { ok: true, userId: 'mock-user-1' };
  }
  const redirectTo = googleRedirectUrl();
  try {
    if (Platform.OS === 'web') {
      // Səhifə Google-a keçir; qayıdanda completeGoogleRedirect() sessiyanı tamamlayır
      const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
      return error ? { ok: false, error: mapError(error.message) } : { ok: false, error: 'cancelled' };
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
    });
    if (error || !data?.url) return { ok: false, error: mapError(error?.message) };

    const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (res.type !== 'success') return { ok: false, error: 'cancelled' };

    const { code, error: cbError } = codeFrom(res.url);
    if (!code) return { ok: false, error: cbError ? mapError(cbError) : 'cancelled' };

    const { data: s, error: exErr } = await supabase.auth.exchangeCodeForSession(code);
    if (exErr || !s.session) return { ok: false, error: 'network' };
    return { ok: true, userId: s.session.user.id };
  } catch {
    return { ok: false, error: 'network' };
  }
}

/** Web: Google-dan qayıdan səhifədə ?code=... varsa sessiyanı tamamlayır. Mobil-də heç nə etmir. */
export async function completeGoogleRedirect(): Promise<string | null> {
  if (Platform.OS !== 'web' || !supabase || typeof window === 'undefined') return null;
  const { code } = codeFrom(window.location.href);
  if (!code) return null;
  window.history.replaceState(null, '', window.location.pathname);
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  return error ? null : data.session?.user.id ?? null;
}
