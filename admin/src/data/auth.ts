/**
 * Admin girişi: 1) e-poçt + parol, 2) TOTP 2FA kodu (Google Authenticator), 3) rol yoxlaması.
 *
 * REAL rejim (admin/.env.development): supabase.auth.signInWithPassword → admin_users-də rol (my_admin_role)
 *   → MFA: TOTP faktoru yoxdursa ilk girişdə QR ilə qoşulur (enroll), sonra challengeAndVerify → sessiya aal2.
 *   Bazadakı bütün admin RLS/RPC-ləri aal2 tələb edir, yəni 2FA-sız token heç nə edə bilmir.
 * MOCK rejim (demo): DEMO_ADMINS.
 * Mobil tətbiq istifadəçiləri (SMS OTP) bu panelə daxil ola bilmir: admin_users-də sətirləri yoxdur.
 */
import { DEMO_ADMINS, DEMO_TOTP } from './mock';
import { LIVE, sb } from './supabase';
import type { AdminUser } from './types';

const MAX_ATTEMPTS = 5;
let failed = 0;

export type Enroll = { factorId: string; qr: string; secret: string };
export type Step1 = { ok: true; pending: AdminUser; enroll?: Enroll } | { ok: false; error: string };

let factorId: string | null = null;

export async function signInWithPassword(email: string, password: string): Promise<Step1> {
  if (failed >= MAX_ATTEMPTS) return { ok: false, error: 'Çox sayda uğursuz cəhd. 15 dəqiqə sonra yenidən yoxlayın.' };

  if (LIVE) {
    const { data, error } = await sb().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error || !data.user) { failed++; return { ok: false, error: `E-poçt və ya parol yanlışdır (${MAX_ATTEMPTS - failed} cəhd qalıb)` }; }
    const { data: roleRows } = await sb().rpc('my_admin_role');
    const row = (roleRows as { role: 'admin' | 'moderator'; full_name: string }[] | null)?.[0];
    if (!row) { await sb().auth.signOut(); return { ok: false, error: 'Bu hesabın admin panelə icazəsi yoxdur' }; }
    const user: AdminUser = { id: data.user.id, email: data.user.email ?? email, full_name: row.full_name || data.user.email || 'Admin', role: row.role, totp_enabled: true };

    const { data: f } = await sb().auth.mfa.listFactors();
    const totp = f?.totp?.find((x) => x.status === 'verified');
    if (totp) { factorId = totp.id; return { ok: true, pending: user }; }
    // İlk giriş: Authenticator tətbiqinə qoşmaq üçün QR
    const { data: en, error: enErr } = await sb().auth.mfa.enroll({ factorType: 'totp', friendlyName: `Vitrin admin ${Date.now()}` });
    if (enErr || !en) return { ok: false, error: '2FA qoşulmadı: ' + (enErr?.message ?? '') };
    factorId = en.id;
    return { ok: true, pending: { ...user, totp_enabled: false }, enroll: { factorId: en.id, qr: en.totp.qr_code, secret: en.totp.secret } };
  }

  await new Promise((r) => setTimeout(r, 300));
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
  if (LIVE) {
    if (!factorId) return false;
    const { error } = await sb().auth.mfa.challengeAndVerify({ factorId, code });
    if (error) { failed++; return false; }
    failed = 0;
    return true;
  }
  await new Promise((r) => setTimeout(r, 250));
  if (code === DEMO_TOTP) { failed = 0; return true; }
  failed++;
  return false;
}

export async function signOut() {
  if (LIVE) await sb().auth.signOut();
}
