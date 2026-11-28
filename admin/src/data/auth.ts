/**
 * Admin girişi: 1) e-poçt + parol, 2) TOTP 2FA kodu (Google Authenticator), 3) rol yoxlaması.
 * Real rejimdə: supabase.auth.signInWithPassword → supabase.auth.mfa.challengeAndVerify →
 * `admin_users` cədvəlində rol var mı (RLS siyasətləri də is_admin() ilə qorunur).
 * Mobil tətbiq istifadəçiləri (SMS OTP) bu panelə heç vaxt daxil ola bilmir.
 */
import { DEMO_ADMINS, DEMO_TOTP } from './mock';
import type { AdminUser } from './types';

const MAX_ATTEMPTS = 5;
let failed = 0;

export type Step1 = { ok: true; pending: AdminUser } | { ok: false; error: string };

export async function signInWithPassword(email: string, password: string): Promise<Step1> {
  await new Promise((r) => setTimeout(r, 300));
  if (failed >= MAX_ATTEMPTS) return { ok: false, error: 'Çox sayda uğursuz cəhd. 15 dəqiqə sonra yenidən yoxlayın.' };
  const u = DEMO_ADMINS.find((a) => a.email === email.trim().toLowerCase());
  if (!u || u.password !== password) {
    failed++;
    return { ok: false, error: `E-poçt və ya parol yanlışdır (${MAX_ATTEMPTS - failed} cəhd qalıb)` };
  }
  if (!u.role) return { ok: false, error: 'Bu hesabın admin panelə icazəsi yoxdur' };
  const { password: _pw, ...user } = u;
  void _pw;
  return { ok: true, pending: user };
}

export async function verifyTotp(code: string): Promise<boolean> {
  await new Promise((r) => setTimeout(r, 250));
  if (code === DEMO_TOTP) { failed = 0; return true; }
  failed++;
  return false;
}
