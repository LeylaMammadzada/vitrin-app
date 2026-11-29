/**
 * Edge Function: courier — Bakı daxili kuryer (FR-5.1, US-11).
 *
 *   book      satıcı  { orderId, pickupAddress } → kuryer sifarişi yaradılır, sifariş "Göndərildi" olur
 *   status    tərəf   { orderId } → kuryerin son statusu (provayderdən yenilənir)
 *   webhook   provayder (header x-courier-secret) { ref, status } → "Çatdırıldı" və s.
 *   simulate  yalnız courier_mode = 'mock': { orderId } → "Çatdırıldı" (test üçün)
 *
 * Rejim app_config.courier_mode: 'mock' (default) | 'yango'.
 * Secrets (yango): YANGO_TOKEN, YANGO_API_BASE (default https://b2b.taxi.yandex.net), COURIER_WEBHOOK_SECRET.
 * Yango Delivery adapteri sənədlərə görə yazılıb, real hesabla hələ yoxlanmayıb — müqavilədən sonra sandbox-da test edin.
 * Deploy: supabase functions deploy courier --no-verify-jwt
 */
import { adminClient, cors, env, json, requireUser, safeEqual } from '../_shared/http.ts';
import { escrowTransition } from '../_shared/payments/db.ts';

const admin = adminClient();
const fail = (error: string, status = 400) => json({ ok: false, error }, status);

type Order = {
  id: string; number: string; buyer_id: string; seller_id: string; status: string; delivery: string; address: string | null;
  listing_id: string; courier_provider: string | null; courier_ref: string | null; courier_status: string | null;
};
type Booking = { provider: string; ref: string; status: string; trackingUrl: string | null; eta: string | null };

async function config(key: string) {
  const { data } = await admin.from('app_config').select('value').eq('key', key).maybeSingle();
  return (data?.value as string | undefined) ?? null;
}

async function phoneOf(userId: string): Promise<string> {
  const { data } = await admin.auth.admin.getUserById(userId);
  const p = data.user?.phone ?? '';
  return p ? (p.startsWith('+') ? p : `+${p}`) : '';
}

// ---------- Provayderlər ----------
async function bookMock(o: Order): Promise<Booking> {
  return { provider: 'mock', ref: `MOCK-${o.number}`, status: 'accepted', trackingUrl: null, eta: new Date(Date.now() + 3 * 3600e3).toISOString() };
}

async function bookYango(o: Order, pickupAddress: string, title: string): Promise<Booking> {
  const base = env('YANGO_API_BASE') || 'https://b2b.taxi.yandex.net';
  const headers = { Authorization: `Bearer ${env('YANGO_TOKEN')}`, 'Content-Type': 'application/json', 'Accept-Language': 'en' };
  const [sellerPhone, buyerPhone] = await Promise.all([phoneOf(o.seller_id), phoneOf(o.buyer_id)]);
  const body = {
    items: [{ title, quantity: 1, pickup_point: 1, droppof_point: 2, cost_value: '0', cost_currency: 'AZN', size: { length: 0.4, width: 0.3, height: 0.2 }, weight: 1 }],
    route_points: [
      { point_id: 1, visit_order: 1, type: 'source', address: { fullname: pickupAddress }, contact: { name: 'Vitrin satıcı', phone: sellerPhone } },
      { point_id: 2, visit_order: 2, type: 'destination', address: { fullname: o.address ?? '' }, contact: { name: 'Vitrin alıcı', phone: buyerPhone },
        external_order_id: o.number },
    ],
    comment: `Vitrin ${o.number}`,
  };
  const r = await fetch(`${base}/b2b/cargo/integration/v2/claims/create?request_id=${o.id}`, { method: 'POST', headers, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.id) throw new Error(`yango_${r.status}_${j.code ?? ''}`);
  // Qiymət təsdiqi (claim "ready_for_approval" olanda). Yango bəzən bir neçə saniyə qiymət hesablayır.
  for (let i = 0; i < 5; i++) {
    const a = await fetch(`${base}/b2b/cargo/integration/v2/claims/accept?claim_id=${j.id}`, { method: 'POST', headers, body: JSON.stringify({ version: j.version ?? 1 }) });
    if (a.ok) break;
    await new Promise((res) => setTimeout(res, 1500));
  }
  return { provider: 'yango', ref: j.id, status: j.status ?? 'new', trackingUrl: null, eta: null };
}

const YANGO_DELIVERED = new Set(['delivered', 'delivered_finish', 'returning', 'return_arrived']);
function mapStatus(s: string): 'delivered' | 'failed' | null {
  if (YANGO_DELIVERED.has(s) && !s.startsWith('return')) return 'delivered';
  if (['failed', 'cancelled', 'cancelled_by_taxi', 'returned_finish'].includes(s)) return 'failed';
  return null;
}

async function applyStatus(o: Order, status: string) {
  await admin.from('orders').update({ courier_status: status }).eq('id', o.id);
  const m = mapStatus(status);
  if (m === 'delivered' && o.status === 'shipped') await escrowTransition(admin, o.id, 'delivered', 'provider', `kuryer: ${status}`);
  if (m === 'failed') {
    await admin.from('notifications').insert([o.buyer_id, o.seller_id].map((u) => ({
      user_id: u, type: 'order', title: `Kuryer problemi · ${o.number}`, body: 'Çatdırılma alınmadı. Dəstək sizinlə əlaqə saxlayacaq.',
      data: { url: `/order/${o.id}`, orderId: o.id },
    })));
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail('method_not_allowed', 405);
  let body: { action?: string; orderId?: string; pickupAddress?: string; ref?: string; status?: string; claim_id?: string };
  try { body = await req.json(); } catch { return fail('bad_json'); }

  if (body.action === 'webhook' || req.headers.get('x-courier-secret')) {
    const secret = env('COURIER_WEBHOOK_SECRET');
    if (!secret || !safeEqual(req.headers.get('x-courier-secret') ?? '', secret)) return fail('forbidden', 403);
    const ref = String(body.ref ?? body.claim_id ?? '');
    const { data: o } = await admin.from('orders').select('*').eq('courier_ref', ref).maybeSingle();
    if (!o) return fail('order_not_found', 404);
    await applyStatus(o as Order, String(body.status ?? ''));
    return json({ ok: true });
  }

  const user = await requireUser(req);
  if (!user) return fail('unauthorized', 401);
  const { data: row } = await admin.from('orders').select('*').eq('id', String(body.orderId ?? '')).maybeSingle();
  const o = row as Order | null;
  if (!o || ![o.buyer_id, o.seller_id].includes(user.id)) return fail('order_not_found', 404);
  const mode = (await config('courier_mode')) ?? 'mock';

  switch (body.action) {
    case 'book': {
      if (user.id !== o.seller_id) return fail('forbidden', 403);
      if (o.delivery !== 'courier' || o.status !== 'paid_escrow') return fail('bad_state');
      if (o.courier_ref) return json({ ok: true, ref: o.courier_ref, status: o.courier_status });
      const pickup = String(body.pickupAddress ?? '').trim();
      if (pickup.length < 5) return fail('pickup_required');
      const { data: l } = await admin.from('listings').select('title').eq('id', o.listing_id).maybeSingle();
      let b: Booking;
      try {
        b = mode === 'yango' && env('YANGO_TOKEN') ? await bookYango(o, pickup, l?.title ?? 'Vitrin sifarişi') : await bookMock(o);
      } catch (e) {
        return fail((e as Error).message, 502);
      }
      await admin.from('orders').update({
        courier_provider: b.provider, courier_ref: b.ref, courier_status: b.status, courier_tracking_url: b.trackingUrl, courier_eta: b.eta,
      }).eq('id', o.id);
      await escrowTransition(admin, o.id, 'shipped', 'seller', `kuryer ${b.provider} ${b.ref}`);
      return json({ ok: true, ref: b.ref, status: b.status, trackingUrl: b.trackingUrl, eta: b.eta });
    }

    case 'status': {
      if (o.courier_provider === 'yango' && o.courier_ref && env('YANGO_TOKEN')) {
        const base = env('YANGO_API_BASE') || 'https://b2b.taxi.yandex.net';
        const r = await fetch(`${base}/b2b/cargo/integration/v2/claims/info?claim_id=${o.courier_ref}`, {
          method: 'POST', headers: { Authorization: `Bearer ${env('YANGO_TOKEN')}`, 'Accept-Language': 'en' },
        });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.status && j.status !== o.courier_status) await applyStatus(o, j.status);
        return json({ ok: true, status: j.status ?? o.courier_status });
      }
      return json({ ok: true, status: o.courier_status });
    }

    case 'simulate': {
      if (mode !== 'mock') return fail('forbidden', 403);
      if (o.status !== 'shipped') return fail('bad_state');
      await applyStatus(o, 'delivered');
      return json({ ok: true, status: 'delivered' });
    }

    default:
      return fail('unknown_action');
  }
});
