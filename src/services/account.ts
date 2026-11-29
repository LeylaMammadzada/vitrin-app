/**
 * Hesabı silmə (App Store qaydası 5.1.1(v): tətbiq daxilində silmək mümkün olmalıdır).
 *
 * REAL rejim: supabase.rpc('delete_my_account')
 *   'deleted'    -> hesab tam silindi (sifariş tarixçəsi yox idi)
 *   'anonymized' -> şəxsi məlumat silindi, tamamlanmış sifarişlər mühasibat üçün anonim qaldı
 * Aktiv sifariş (ödənilib, yolda, mübahisə) varsa 'active_orders' xətası qaytarılır.
 * MOCK rejim: həmişə uğurlu.
 */
import { MOCK_MODE } from './auth';
import { supabase } from './supabase';

export type DeleteAccountResult =
  | { ok: true; mode: 'deleted' | 'anonymized' }
  | { ok: false; error: 'active_orders' | 'not_authenticated' | 'network' };

export async function deleteMyAccount(): Promise<DeleteAccountResult> {
  if (MOCK_MODE || !supabase) {
    await new Promise((r) => setTimeout(r, 500));
    return { ok: true, mode: 'deleted' };
  }
  try {
    const { data, error } = await supabase.rpc('delete_my_account');
    if (error) {
      if (error.message.includes('active_orders')) return { ok: false, error: 'active_orders' };
      if (error.message.includes('not_authenticated')) return { ok: false, error: 'not_authenticated' };
      return { ok: false, error: 'network' };
    }
    await supabase.auth.signOut().catch(() => undefined);
    return { ok: true, mode: data === 'anonymized' ? 'anonymized' : 'deleted' };
  } catch {
    return { ok: false, error: 'network' };
  }
}
