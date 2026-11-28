/**
 * Auth xidməti (Sprint 1: MOCK).
 *
 * Bu interfeys Supabase Auth (phone OTP) ilə eyni formadadır, ona görə
 * backend qoşulanda yalnız bu faylın içi dəyişəcək, ekranlar yox:
 *   sendOtp   -> supabase.auth.signInWithOtp({ phone })
 *   verifyOtp -> supabase.auth.verifyOtp({ phone, token, type: 'sms' })
 *
 * Test üçün: istənilən düzgün +994 nömrə, kod həmişə 123456.
 */

/** Backend qoşulana qədər true: sınaq kodları ekranda göstərilir */
export const MOCK_MODE = true;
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

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type AuthError = 'invalid_phone' | 'invalid_code' | 'network';

export async function sendOtp(localDigits: string): Promise<{ ok: true } | { ok: false; error: AuthError }> {
  await wait(600);
  if (!isValidAzPhone(localDigits)) return { ok: false, error: 'invalid_phone' };
  return { ok: true };
}

export async function verifyOtp(_localDigits: string, code: string): Promise<{ ok: true; userId: string } | { ok: false; error: AuthError }> {
  await wait(700);
  if (code !== MOCK_OTP) return { ok: false, error: 'invalid_code' };
  return { ok: true, userId: 'mock-user-1' };
}
