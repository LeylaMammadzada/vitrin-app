/**
 * KYC şəkilləri (vəsiqə ön/arxa + selfie).
 *
 * Hazırda yalnız yaddaşda saxlanılır, heç yerə göndərilmir. Növbəti addım:
 * KYC provayderi (Didit / Shufti / Sumsub) — şəkillər birbaşa provayderin API-sinə
 * server (Edge Function) vasitəsilə gedir, canlılıq yoxlaması provayderdədir,
 * nəticə webhook ilə kyc_submissions cədvəlinə yazılır. Şəkillər app-da və bizim
 * bazada uzun müddət saxlanılmamalıdır (şəxsi məlumat).
 */
import type { CapturedPhoto } from '@/components/CameraSurface';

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
