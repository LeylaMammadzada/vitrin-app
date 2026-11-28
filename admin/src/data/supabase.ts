/**
 * Admin panelin Supabase müştərisi. Mobil app ilə EYNİ baza.
 *
 * Açarlar: admin/.env.development (npm run dev) — URL + publishable (anon) açar, ictimaidir.
 * `npm run build:demo` (mode=demo) bu faylı oxumur → panel mock rejimdə qalır.
 * service_role açarı HEÇ VAXT bura qoyulmur: admin hüquqları admin_users cədvəli + 2FA (aal2) ilə yoxlanılır.
 */
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const LIVE = Boolean(url && key) && import.meta.env.MODE !== 'demo';
export const supabase: SupabaseClient | null = LIVE ? createClient(url!, key!) : null;

export function sb() {
  if (!supabase) throw new Error('Supabase qoşulmayıb');
  return supabase;
}

const ERR: Record<string, string> = {
  'not authorized': 'İcazə yoxdur (2FA ilə yenidən daxil olun)',
  'admin only': 'Bu əməliyyat yalnız admin roluna icazəlidir',
  'reason required': 'Səbəb mütləqdir',
  'note required': 'Qərarın izahı mütləqdir',
  'already reviewed': 'Müraciət artıq baxılıb',
  'already resolved': 'Mübahisə artıq bağlanıb',
  use_psp_function: 'Ödəniş bank rejimindədir: qərar bank inteqrasiyası ilə verilir',
};

export async function rpc(fn: string, args: Record<string, unknown>) {
  const { error } = await sb().rpc(fn, args);
  if (error) {
    const k = Object.keys(ERR).find((x) => error.message.includes(x));
    throw new Error(k ? ERR[k] : error.message);
  }
}
