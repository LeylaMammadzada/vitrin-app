/**
 * Çatdırılma (FR-5.1–5.3, US-11):
 *   - Görüş: ödənişdən sonra satıcıya 6 rəqəmli kod/QR verilir; alıcı skan edir → "Çatdırıldı".
 *   - Kuryer: satıcı "Kuryer çağır" → Edge Function `courier` (mock və ya Yango) → "Yoldadır" → kuryer "Çatdırıldı".
 */
import { callFunction } from './functions';
import { db, friendly, LIVE } from './db';
import { mockMarkDelivered } from './orders';

const mockCodes = new Map<string, string>();

/** QR-ın içindəki mətn: vitrin://handover/<order>/<code> */
export const handoverPayload = (orderId: string, code: string) => `vitrin://handover/${orderId}/${code}`;
export function parseHandover(data: string): { orderId: string; code: string } | null {
  const m = data.match(/handover\/([0-9a-z-]+)\/(\d{6})/i);
  return m ? { orderId: m[1], code: m[2] } : null;
}

/** Satıcı üçün təhvil kodu (yalnız görüş + ödənilib) */
export async function getHandoverCode(orderId: string): Promise<string | null> {
  if (!LIVE) {
    if (!mockCodes.has(orderId)) mockCodes.set(orderId, String(Math.floor(100000 + Math.random() * 900000)));
    return mockCodes.get(orderId)!;
  }
  const { data } = await db().from('order_handover').select('code').eq('order_id', orderId).maybeSingle();
  return data?.code ?? null;
}

/** Alıcı satıcının kodunu təsdiqləyir. true = qəbul olundu, false = səhv kod */
export async function confirmHandover(orderId: string, code: string): Promise<boolean> {
  if (!LIVE) {
    const ok = mockCodes.get(orderId) === code || code === '123456';
    if (ok) mockMarkDelivered(orderId);
    return ok;
  }
  const { data, error } = await db().rpc('confirm_handover', { p_order: orderId, p_code: code });
  if (error) {
    if (error.message.includes('too_many_attempts')) throw new Error('Çox səhv cəhd. Dəstəklə əlaqə saxlayın.');
    throw friendly(error);
  }
  return !!data;
}

export type CourierInfo = { ref?: string; status?: string; trackingUrl?: string | null; eta?: string | null };

export const COURIER_STATUS: Record<string, string> = {
  accepted: 'Kuryer təyin olunur', new: 'Kuryer axtarılır', performer_found: 'Kuryer tapıldı',
  pickup_arrived: 'Kuryer satıcıdadır', pickuped: 'Kuryer yoldadır', delivery_arrived: 'Kuryer qapıdadır',
  delivered: 'Çatdırıldı', delivered_finish: 'Çatdırıldı', failed: 'Çatdırılma alınmadı', cancelled: 'Ləğv olundu',
};

/** Satıcı kuryer çağırır (sifariş "Yoldadır" olur). Funksiya deploy olunmayıbsa: köhnə "Göndərdim" axını. */
export async function bookCourier(orderId: string, pickupAddress: string): Promise<CourierInfo | { fallback: true }> {
  if (!LIVE) return { fallback: true }; // mock: sifariş sadəcə "Yoldadır" olur
  const r = await callFunction<{ ok: boolean; ref: string; status: string; trackingUrl: string | null; eta: string | null }>(
    'courier', { action: 'book', orderId, pickupAddress });
  if (r.ok) return { ref: r.data.ref, status: r.data.status, trackingUrl: r.data.trackingUrl, eta: r.data.eta };
  if (r.notDeployed) return { fallback: true };
  throw new Error(r.error === 'pickup_required' ? 'Götürmə ünvanını yazın' : 'Kuryer çağırmaq alınmadı. Bir az sonra yenidən cəhd edin.');
}

export async function courierStatus(orderId: string): Promise<string | null> {
  if (!LIVE) return null;
  const r = await callFunction<{ ok: boolean; status: string | null }>('courier', { action: 'status', orderId });
  return r.ok ? r.data.status : null;
}

/** Yalnız courier_mode = mock: test üçün "kuryer çatdırdı" */
export async function simulateCourierDelivered(orderId: string): Promise<boolean> {
  if (!LIVE) return true;
  const r = await callFunction<{ ok: boolean }>('courier', { action: 'simulate', orderId });
  return r.ok;
}
