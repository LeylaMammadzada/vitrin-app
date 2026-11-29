/**
 * Data rejimi: real Supabase bazası və ya mock.
 *
 *  - .env-də Supabase açarları varsa → REAL (elanlar, sifarişlər, çat bazadan gəlir)
 *  - açar yoxdursa və ya EXPO_PUBLIC_DATA_MODE=mock → MOCK (web demo, offline test)
 *
 * Ekranlar Supabase-i birbaşa çağırmır, yalnız services/*.ts funksiyalarını.
 */
import { supabase } from './supabase';

export const LIVE = Boolean(supabase) && process.env.EXPO_PUBLIC_DATA_MODE !== 'mock';

export function db() {
  if (!supabase) throw new Error('Supabase qoşulmayıb');
  return supabase;
}

export async function currentUserId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export async function requireUserId(): Promise<string> {
  const id = await currentUserId();
  if (!id) throw new Error('Daxil olun');
  return id;
}

/** Bazadakı xəta kodlarını istifadəçi dilinə çevirir (RPC `raise exception '<kod>'`) */
const MESSAGES: Record<string, string> = {
  not_authenticated: 'Daxil olun',
  blocked: 'Hesabınız bloklanıb. Dəstəklə əlaqə saxlayın.',
  listing_unavailable: 'Elan artıq satışda deyil',
  own_listing: 'Öz elanınızı ala bilməzsiniz',
  address_required: 'Çatdırılma ünvanını yazın',
  bad_state: 'Bu addım artıq mümkün deyil. Səhifəni yeniləyin.',
  payments_not_mock: 'Ödəniş bank vasitəsilə aparılır',
  imei_required: 'Telefon elanı üçün IMEI mütləqdir',
  bad_evidence_path: 'Şəkil yüklənmədi, yenidən cəhd edin',
  'row-level security': 'İcazə yoxdur. Satmaq üçün şəxsiyyətiniz təsdiqlənməlidir.',
  duplicate: 'Bu artıq göndərilib',
  out_of_stock: 'Bu ölçü/rəng stokda qalmayıb',
  variant_required: 'Ölçü və rəng seçin',
  shop_name_required: 'Mağazanın adını yazın',
  'permission denied': 'Bu əməliyyata icazəniz yoxdur.',
};

export function friendly(e: unknown): Error {
  const msg = (e as { message?: string })?.message ?? String(e);
  const code = (e as { code?: string })?.code;
  if (code === '23505') return new Error(MESSAGES.duplicate);
  const key = Object.keys(MESSAGES).find((k) => msg.includes(k));
  return new Error(key ? MESSAGES[key] : msg);
}

/** `const { data, error } = await q` → data və ya istifadəçi dilində xəta */
export async function must<T>(q: PromiseLike<{ data: T | null; error: unknown }>): Promise<T> {
  const { data, error } = await q;
  if (error) throw friendly(error);
  return data as T;
}

/** Sabit tint: elan/profil id-sindən rəng seçir (şəkil yüklənənə qədər yer tutucusu) */
const TINTS: [string, string][] = [
  ['#E9D3B5', '#F3ECE3'], ['#B9D3C4', '#EEF2EE'], ['#E8C3C6', '#F6EDEC'], ['#B7C3DD', '#EEEFF3'], ['#D6CFC6', '#F2EFEA'],
];
export function tintFor(id: string): [string, string] {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return TINTS[Math.abs(h) % TINTS.length];
}

/** "14:32" / "Dünən" / "25 Noy" */
const MONTHS = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'İyn', 'İyl', 'Avq', 'Sen', 'Okt', 'Noy', 'Dek'];
export function shortTime(iso?: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (d.toDateString() === now.toDateString()) return hm;
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return 'Dünən';
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
export function dateTime(iso?: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** base64 → bayt massivi (Storage-a yükləmək üçün; RN-də Blob etibarsızdır) */
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function base64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const n = (B64.indexOf(clean[i]) << 18) | (B64.indexOf(clean[i + 1]) << 12)
      | ((B64.indexOf(clean[i + 2]) & 63) << 6) | (B64.indexOf(clean[i + 3]) & 63);
    out[o++] = (n >> 16) & 255;
    if (clean[i + 2] !== undefined && o < out.length) out[o++] = (n >> 8) & 255;
    if (clean[i + 3] !== undefined && o < out.length) out[o++] = n & 255;
  }
  return out.slice(0, o);
}
