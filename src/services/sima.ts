/**
 * "SİMA ilə daxil ol" — auth abstraksiyası.
 *
 * SİMA İmza (Rəqəmsal İnkişaf və Nəqliyyat Nazirliyi / İDDA) tərəfdaş proqramı ilə işləyir:
 * şirkət (VÖEN) tərəfdaş müqaviləsi bağlayır, test/prod açarları alır. Partnyorluq olmadan
 * real inteqrasiya mümkün deyil, ona görə hələlik:
 *   - MOCK rejim (backend yoxdur): dərhal sınaq istifadəçisi ilə daxil olur
 *   - REAL rejim: EXPO_PUBLIC_SIMA_LOGIN=on olmayınca "tezliklə" qaytarır
 *
 * Gələcək axın (tərəfdaşlıqdan sonra):
 *   1. app → Edge Function `sima-auth/start` → SİMA sorğusu (QR / deep link `sima://...`)
 *   2. istifadəçi SİMA tətbiqində təsdiqləyir → SİMA callback → `sima-auth/callback`
 *   3. funksiya imzanı yoxlayır, FİN-in hash-i ilə auth istifadəçisini tapır/yaradır,
 *      Supabase sessiyası qaytarır və profili kyc_status='verified', kyc_method='sima' edir
 *      (yəni SİMA ilə girən satıcıya ayrıca KYC lazım deyil).
 */
import { MOCK_MODE } from './auth';

export const SIMA_LOGIN_ENABLED = MOCK_MODE || process.env.EXPO_PUBLIC_SIMA_LOGIN === 'on';

export type SimaResult = { ok: true; userId: string; verified: boolean } | { ok: false; error: 'not_available' | 'cancelled' | 'network' };

export async function signInWithSima(): Promise<SimaResult> {
  if (MOCK_MODE) {
    await new Promise((r) => setTimeout(r, 1000));
    return { ok: true, userId: 'mock-user-1', verified: true };
  }
  if (!SIMA_LOGIN_ENABLED) return { ok: false, error: 'not_available' };
  // Tərəfdaşlıqdan sonra: Edge Function `sima-auth` (yuxarıdakı axın)
  return { ok: false, error: 'not_available' };
}
