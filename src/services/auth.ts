/**
 * Auth xidməti — telefon + SMS kod (OTP).
 *
 * .env-də Supabase açarları varsa REAL rejim:
 *   sendOtp   -> supabase.auth.signInWithOtp({ phone })
 *   verifyOtp -> supabase.auth.verifyOtp({ phone, token, type: 'sms' })
 * Açarlar yoxdursa MOCK rejim: istənilən düzgün +994 nömrə, kod həmişə 123456.
 *
 * Ekranlar yalnız bu faylın funksiyalarını çağırır, Supabase-i birbaşa yox.
 */
import { isSupabaseConfigured, supabase } from './supabase';
import { track } from './analytics';

/** Backend qoşulmayıbsa true: sınaq kodları ekranda göstərilir */
export const MOCK_MODE = !isSupabaseConfigured;
export const MOCK_OTP = '123456';
export const OTP_RESEND_SECONDS = 60;

/** Azərbaycan mobil operator prefiksləri */
const AZ_PREFIXES = ['10', '50', '51', '55', '60', '70', '77', '99'];

/** "50 123 45 67" -> "501234567" */
export const digitsOnly = (s: string) => s.replace(/\D/g, '');

export function isValidAzPhone(localDigits: string) {
  return localDigits.length === 9 && AZ_PREFIXES.includes(localDigits.slice(0, 2));
}

/** "501234567" -> "50 123 45 67" (yazarkən formatlama) */
export function formatAzPhone(localDigits: string) {
  const d = localDigits.slice(0, 9);
  const parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean);
  return parts.join(' ');
}

/** "+994 50 123 •• 67" — OTP ekranında nömrəni qismən gizlədir */
export function maskAzPhone(localDigits: string) {
  const f = formatAzPhone(localDigits).split(' ');
  if (f.length < 4) return `+994 ${f.join(' ')}`;
  return `+994 ${f[0]} ${f[1]} •• ${f[3]}`;
}

/** "501234567" -> "+994501234567" (E.164, Supabase bu formatı gözləyir) */
export const toE164 = (localDigits: string) => `+994${localDigits}`;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type AuthError = 'invalid_phone' | 'invalid_code' | 'rate_limited' | 'sms_unavailable' | 'network';

type Fail = { ok: false; error: AuthError };

function mapError(e: { status?: number; code?: string; message?: string }, fallback: AuthError): AuthError {
  const code = e.code ?? '';
  if (e.status === 429 || code.includes('rate_limit')) return 'rate_limited';
  if (code === 'otp_expired' || code === 'invalid_credentials') return 'invalid_code';
  // Supabase-də Phone provider söndürülüb və ya SMS provayderi (Twilio) qurulmayıb: nömrə səhv deyil
  if (code === 'phone_provider_disabled' || code === 'sms_send_failed') return 'sms_unavailable';
  if (code === 'validation_failed' || code === 'invalid_phone' || code.includes('phone')) return 'invalid_phone';
  if (e.status === 0 || e.message?.toLowerCase().includes('network')) return 'network';
  return fallback;
}

export async function sendOtp(localDigits: string): Promise<{ ok: true } | Fail> {
  if (!isValidAzPhone(localDigits)) return { ok: false, error: 'invalid_phone' };
  if (!supabase) {
    await wait(600);
    return { ok: true };
  }
  try {
    const { error } = await supabase.auth.signInWithOtp({ phone: toE164(localDigits) });
    if (error) return { ok: false, error: mapError(error, 'network') };
    track('otp_sent');
    return { ok: true };
  } catch {
    return { ok: false, error: 'network' };
  }
}

export async function verifyOtp(localDigits: string, code: string): Promise<{ ok: true; userId: string } | Fail> {
  if (!supabase) {
    await wait(700);
    if (code !== MOCK_OTP) return { ok: false, error: 'invalid_code' };
    return { ok: true, userId: 'mock-user-1' };
  }
  try {
    const { data, error } = await supabase.auth.verifyOtp({ phone: toE164(localDigits), token: code, type: 'sms' });
    if (error || !data.user) return { ok: false, error: error ? mapError(error, 'invalid_code') : 'invalid_code' };
    track('signed_in', { method: 'phone' });
    return { ok: true, userId: data.user.id };
  } catch {
    return { ok: false, error: 'network' };
  }
}

/** Saxlanmış sessiya varsa istifadəçi id-si (app açılanda avtomatik giriş üçün) */
export async function getCurrentUserId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export async function signOut(): Promise<void> {
  if (supabase) await supabase.auth.signOut();
}
