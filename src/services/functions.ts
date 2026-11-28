/**
 * Supabase Edge Function çağırışı (istifadəçinin tokeni avtomatik əlavə olunur).
 * Funksiya deploy edilməyibsə (404 / şəbəkə) `notDeployed: true` qaytarır ki,
 * çağıran tərəf RPC və ya mock-a keçə bilsin.
 */
import { supabase } from './supabase';

export type FnResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; notDeployed?: boolean };

export async function callFunction<T>(name: string, body: Record<string, unknown>): Promise<FnResult<T>> {
  if (!supabase) return { ok: false, error: 'no_backend', notDeployed: true };
  try {
    const { data, error } = await supabase.functions.invoke(name, { body });
    if (!error) return { ok: true, data: data as T };
    const res: Response | undefined = (error as { context?: Response }).context;
    if (res && typeof res.status === 'number') {
      if (res.status === 404) return { ok: false, error: 'not_deployed', notDeployed: true };
      const j = await res.json().catch(() => null);
      return { ok: false, error: j?.error ?? `http_${res.status}` };
    }
    return { ok: false, error: error.message ?? 'network', notDeployed: error.name === 'FunctionsFetchError' };
  } catch (e) {
    return { ok: false, error: (e as Error).message ?? 'network' };
  }
}
