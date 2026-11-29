/**
 * Paylaşıla bilən vitrin linki (US-14): https://.../s/?h=<handle>
 * Səhifə (legal-site/s/index.html) tətbiq varsa vitrin://store/<handle> açır, yoxdursa vebdə vitrini göstərir.
 * Domen alınanda EXPO_PUBLIC_SHARE_BASE dəyişdirilir (məs. https://vitrinim.az).
 */
const BASE = (process.env.EXPO_PUBLIC_SHARE_BASE || 'https://leylamammadzada.github.io/vitrin-app').replace(/\/$/, '');

export const storeShareUrl = (handle: string) => `${BASE}/s/?h=${encodeURIComponent(handle.replace(/^@/, ''))}`;
export const listingShareUrl = (id: string) => `${BASE}/s/?p=${encodeURIComponent(id)}`;
