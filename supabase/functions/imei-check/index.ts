/**
 * Edge Function: imei-check — telefon elanının IMEI yoxlaması (FR-2.7, US-05).
 *
 * { listingId } → elanın IMEI-si provayderdə yoxlanılır, nəticə imei_checks-ə yazılır,
 * listings.imei_verified yenilənir. Nəticə: clean | blacklisted | mismatch | icloud_locked | error.
 *
 * Rejim app_config.imei_mode:
 *   'mock'     → bazadakı check_listing_imei() (Luhn) — bu funksiya da eyni şeyi edir, PROD ÜÇÜN DEYİL
 *   'provider' → IMEI_PROVIDER secret-inə görə adapter
 *
 * Secrets:
 *   IMEI_PROVIDER    imeicheck (default) — https://imeicheck.net API v1
 *   IMEI_API_KEY     provayderin tokeni
 *   IMEI_SERVICE_ID  provayderdə "Blacklist + model + iCloud" xidmətinin id-si
 * Azərbaycan qeydiyyatı (imei.az / Rabitə Nazirliyi) üçün açıq API yoxdur — müqavilə ilə əlavə adapter yazılacaq.
 * Deploy: supabase functions deploy imei-check --no-verify-jwt
 */
import { adminClient, cors, env, json, requireUser } from '../_shared/http.ts';
import { classifyImei, isValidImei, type ImeiResult } from '../_shared/imei.ts';

const admin = adminClient();
const fail = (error: string, status = 400) => json({ ok: false, error }, status);

async function imeicheckNet(imei: string): Promise<{ result: ImeiResult; model: string | null; raw: unknown }> {
  const r = await fetch('https://api.imeicheck.net/v1/checks', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('IMEI_API_KEY')}`, 'Content-Type': 'application/json', 'Accept-Language': 'en' },
    body: JSON.stringify({ deviceId: imei, serviceId: Number(env('IMEI_SERVICE_ID') || '0') }),
  });
  const raw = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`provider_${r.status}`);
  const props = (raw as { properties?: Record<string, unknown> }).properties ?? {};
  return { ...classifyImei(props), raw };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail('method_not_allowed', 405);
  const user = await requireUser(req);
  if (!user) return fail('unauthorized', 401);
  let body: { listingId?: string };
  try { body = await req.json(); } catch { return fail('bad_json'); }

  const { data: l } = await admin.from('listings').select('id, seller_id, title, imei').eq('id', String(body.listingId ?? '')).maybeSingle();
  if (!l || l.seller_id !== user.id) return fail('not_found', 404);
  if (!l.imei || !isValidImei(l.imei)) return fail('bad_imei');

  const { data: mode } = await admin.from('app_config').select('value').eq('key', 'imei_mode').maybeSingle();
  if ((mode?.value ?? 'mock') === 'mock' || !env('IMEI_API_KEY')) {
    const { data, error } = await user.client.rpc('check_listing_imei', { p_listing: l.id });
    if (error) return fail(error.message);
    return json({ ok: true, result: data.result, source: 'mock-luhn' });
  }

  let out: Awaited<ReturnType<typeof imeicheckNet>>;
  try {
    out = await imeicheckNet(l.imei);
  } catch (e) {
    out = { result: 'error', model: null, raw: { error: (e as Error).message } };
  }
  // Model elandakı başlığa uyğun gəlmirsə (məs. "iPhone 15 Pro" yazılıb, IMEI iPhone 11-dir)
  let result = out.result;
  if (result === 'clean' && out.model) {
    const words = out.model.toLowerCase().split(/\s+/).filter((w) => w.length > 1 && !/^(apple|samsung|gb|\d+gb)$/.test(w));
    const title = l.title.toLowerCase();
    if (words.length && words.filter((w) => title.includes(w)).length / words.length < 0.5) result = 'mismatch';
  }
  const { data: check } = await admin.from('imei_checks').insert({
    listing_id: l.id, imei: l.imei, model_claimed: l.title, model_found: out.model, result,
    source: env('IMEI_PROVIDER') || 'imeicheck', raw: out.raw,
  }).select('id').single();
  await admin.from('listings').update({ imei_verified: result === 'clean' }).eq('id', l.id);
  // Oğurluq/blok → elan dərhal gizlədilir, admin növbəsinə düşür
  if (result === 'blacklisted' || result === 'icloud_locked') {
    await admin.from('listings').update({ status: 'archived', moderation: 'pending', flags: ['imei_' + result] }).eq('id', l.id);
  }
  return json({ ok: true, result, model: out.model, checkId: check?.id ?? null });
});
