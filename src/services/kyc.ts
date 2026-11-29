/**
 * Satıcı KYC (şəxsiyyət yoxlaması). Alıcıdan KYC tələb olunmur.
 *
 * Real axın (Didit açarları serverdə varsa): app → Edge Function `kyc-start` → Didit hosted səhifəsi
 * (vəsiqə + canlılıq + üz uyğunluğu, brauzerdə) → webhook `kyc-webhook` → kyc_submissions / profiles
 * → push bildiriş. Vəsiqə şəkilləri bizim serverə gəlmir.
 *
 * Açar yoxdursa (mock): app-ın öz kamera ekranları göstərilir, şəkillər yalnız yaddaşda qalır,
 * müraciət admin paneldə əl ilə təsdiq növbəsinə düşür.
 */
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import type { CapturedPhoto } from '@/components/CameraSurface';
import { supabase } from './supabase';
import { callFunction } from './functions';
import { track } from './analytics';

export type KycShot = 'idFront' | 'idBack' | 'selfie';
const shots: Partial<Record<KycShot, CapturedPhoto>> = {};

export const kycCaptures = {
  set(kind: KycShot, p: CapturedPhoto | null) {
    if (p) shots[kind] = p;
  },
  get: (kind: KycShot) => shots[kind],
  clear() {
    (Object.keys(shots) as KycShot[]).forEach((k) => delete shots[k]);
  },
};

// ---------- Yoxlama axını (backend) ----------

export type KycFlowMethod = 'id-selfie' | 'sima';

/** Kamera/SİMA ekranları bitəndə hara getsin: 'remote' → /kyc-pending (admin növbəsi), 'local' → demo təsdiq */
export const kycFlow = { target: 'local' as 'remote' | 'local' };
export type KycState = { status: 'none' | 'pending' | 'verified' | 'rejected'; reason?: string | null; providerStatus?: string | null };

/**
 * Yoxlamanı başladır (Edge Function `kyc-start`).
 *   'didit'  → Didit səhifəsi brauzerdə açılıb bağlandı; nəticəni /kyc-pending gözləyir
 *   'camera' → provayder açarı yoxdur (mock): app-ın öz kamera ekranları göstərilir, müraciət admin növbəsindədir
 *   'local'  → backend yoxdur (demo): hər şey yerli simulyasiya
 *   'verified' → artıq təsdiqlənib
 */
export async function startKyc(method: KycFlowMethod): Promise<{ next: 'didit' | 'camera' | 'local' | 'verified' } | { error: string }> {
  kycFlow.target = 'local';
  track('kyc_started', { method });
  if (!supabase) return { next: 'local' };
  const r = await callFunction<{ mode?: 'didit' | 'mock'; url?: string; status?: string }>('kyc-start', { method });
  if (!r.ok) return r.notDeployed ? { next: 'local' } : { error: r.error };
  if (r.data.status === 'verified') return { next: 'verified' };
  kycFlow.target = 'remote';
  if (r.data.mode === 'didit' && r.data.url) {
    await WebBrowser.openAuthSessionAsync(r.data.url, Linking.createURL('/kyc-pending'));
    return { next: 'didit' };
  }
  return { next: 'camera' };
}

/** Profil + son müraciətdən cari KYC vəziyyəti */
export async function fetchKycState(): Promise<KycState | null> {
  if (!supabase) return null;
  const { data: s } = await supabase.auth.getSession();
  const uid = s.session?.user.id;
  if (!uid) return null;
  const [{ data: p }, { data: sub }] = await Promise.all([
    supabase.from('profiles').select('kyc_status').eq('id', uid).single(),
    supabase.from('kyc_submissions').select('status, reject_reason, provider_status')
      .eq('user_id', uid).order('submitted_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (!p) return null;
  return { status: p.kyc_status, reason: sub?.status === 'rejected' ? sub.reject_reason : null, providerStatus: sub?.provider_status ?? null };
}
