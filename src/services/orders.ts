/**
 * Sifarişlər + escrow statusları.
 *
 * Status axını (bazada public.order_status):
 *   pending_payment → paid_escrow (pul bankda qorunur) → shipped → delivered → completed (pul satıcıya)
 *   mübahisə: disputed → completed | refunded;  ləğv: cancelled / refunded
 *
 * Pul addımları (ödə, göndər, qəbul, ləğv, mübahisə) services/payments.ts → Edge Function `payments` ilə gedir;
 * funksiya deploy olunmayıbsa mock RPC-lərə düşür. Ödəniş hələ MOCK-dur (app_config.payments_mode='mock').
 * Status keçidləri yalnız RPC-lərlə (SECURITY DEFINER) — app birbaşa cədvələ yaza bilmir.
 */
import * as mock from '@/data/mock';
import { base64ToBytes, db, friendly, LIVE, must, requireUserId, tintFor } from './db';
import { photoUrl } from './listings';
import * as pay from './payments';

/** Pul əməliyyatları payments.ts ilə gedir (PSP rejiminə keçid avtomatik); xəta → istifadəçi mətni */
async function money(r: Promise<pay.PayResult>) {
  const res = await r;
  if (!res.ok) throw new Error(pay.paymentErrorText(res.error));
}

export type OrderStatus = 'pending_payment' | 'paid_escrow' | 'shipped' | 'delivered' | 'completed' | 'disputed' | 'refunded' | 'cancelled';

export type Order = {
  id: string;
  number: string;
  listingId: string;
  title: string;
  photoUrl?: string;
  tint: [string, string];
  buyerId: string;
  sellerId: string;
  role: 'buyer' | 'seller';
  amount: number;
  deliveryFee: number;
  total: number;
  /** Platforma komissiyası (satıcıdan tutulur) */
  commission: number;
  /** Satıcıya çatacaq: amount − commission */
  sellerPayout: number;
  delivery: 'courier' | 'meetup';
  address?: string;
  payMethod: 'card' | 'installment';
  status: OrderStatus;
  paidAt?: string;
  shippedAt?: string;
  deliveredAt?: string;
  completedAt?: string;
  createdAt: string;
  courierStatus?: string;
  courierRef?: string;
  variant?: { size?: string; color?: string };
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: 'Ödəniş gözlənilir',
  paid_escrow: 'Ödənildi · pul qorunur',
  shipped: 'Yoldadır',
  delivered: 'Çatdırıldı',
  completed: 'Tamamlandı',
  disputed: 'Mübahisə · pul donub',
  refunded: 'Pul qaytarıldı',
  cancelled: 'Ləğv edildi',
};

type Row = {
  id: string; number: string; listing_id: string; buyer_id: string; seller_id: string; amount: number; delivery_fee: number; commission: number | null;
  delivery: 'courier' | 'meetup'; address: string | null; pay_method: 'card' | 'installment'; status: OrderStatus;
  paid_at: string | null; shipped_at: string | null; delivered_at: string | null; completed_at: string | null; created_at: string;
  courier_status?: string | null; courier_ref?: string | null; variant?: { size?: string; color?: string } | null;
  listing?: { title: string; photos: string[] } | null;
};

const SELECT = '*, listing:listings(title, photos)';

function toOrder(r: Row, uid: string): Order {
  return {
    id: r.id, number: r.number, listingId: r.listing_id, title: r.listing?.title ?? 'Elan',
    photoUrl: r.listing?.photos?.[0] ? photoUrl(r.listing.photos[0]) : undefined, tint: tintFor(r.listing_id),
    buyerId: r.buyer_id, sellerId: r.seller_id, role: r.buyer_id === uid ? 'buyer' : 'seller',
    amount: Number(r.amount), deliveryFee: Number(r.delivery_fee), total: Number(r.amount) + Number(r.delivery_fee),
    commission: Number(r.commission ?? 0), sellerPayout: Math.max(0, Math.round((Number(r.amount) - Number(r.commission ?? 0)) * 100) / 100),
    delivery: r.delivery, address: r.address ?? undefined, payMethod: r.pay_method, status: r.status,
    paidAt: r.paid_at ?? undefined, shippedAt: r.shipped_at ?? undefined, deliveredAt: r.delivered_at ?? undefined,
    completedAt: r.completed_at ?? undefined, createdAt: r.created_at,
    courierStatus: r.courier_status ?? undefined, courierRef: r.courier_ref ?? undefined, variant: r.variant ?? undefined,
  };
}

// ---------- Mock (backend yoxdur) ----------
const mockOrders = new Map<string, Order>();
function mockSet(id: string, patch: Partial<Order>) {
  const o = mockOrders.get(id);
  if (!o) throw new Error('Sifariş tapılmadı');
  const next = { ...o, ...patch };
  mockOrders.set(id, next);
  return next;
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const nowIso = () => new Date().toISOString();

// ---------- API ----------
export async function createOrder(listingId: string, delivery: Order['delivery'], payMethod: Order['payMethod'], address?: string, variant?: { size?: string; color?: string }): Promise<Order> {
  if (!LIVE) {
    await wait(400);
    const p = mock.products.find((x) => x.id === listingId) ?? mock.products[0];
    const fee = delivery === 'courier' ? mock.DELIVERY_FEE : 0;
    const o: Order = {
      id: `o${mockOrders.size + 1}`, number: `VT-${10001 + mockOrders.size}`, listingId: p.id, title: p.title, tint: p.tint,
      buyerId: 'mock-user-1', sellerId: p.seller, role: 'buyer', amount: p.price, deliveryFee: fee, total: p.price + fee,
      commission: mock.commissionOf(p.price), sellerPayout: mock.sellerNet(p.price),
      delivery, address, payMethod, status: 'pending_payment', createdAt: nowIso(),
    };
    mockOrders.set(o.id, o);
    return o;
  }
  const uid = await requireUserId();
  const row = await must(variant
    ? db().rpc('create_order_v2', { p_listing: listingId, p_delivery: delivery, p_pay_method: payMethod, p_address: address ?? null, p_variant: variant })
    : db().rpc('create_order', { p_listing: listingId, p_delivery: delivery, p_pay_method: payMethod, p_address: address ?? null }));
  return getOrder((row as Row).id).then((o) => o ?? toOrder(row as Row, uid));
}

/** MOCK ödəniş (bank partnyoru seçilməyib). Pul "bankda qorunur" statusuna keçir. */
export async function payOrder(orderId: string): Promise<Order> {
  await wait(900); // bank/PSP simulyasiyası
  if (!LIVE) return mockSet(orderId, { status: 'paid_escrow', paidAt: nowIso() });
  await money(pay.payOrder(orderId));
  return (await getOrder(orderId))!;
}

export async function getOrder(id: string): Promise<Order | null> {
  if (!LIVE) return mockOrders.get(id) ?? null;
  const uid = await requireUserId();
  const row = await must(db().from('orders').select(SELECT).eq('id', id).maybeSingle());
  return row ? toOrder(row as unknown as Row, uid) : null;
}

export async function fetchMyOrders(role?: 'buyer' | 'seller'): Promise<Order[]> {
  if (!LIVE) return [...mockOrders.values()].filter((o) => !role || o.role === role).reverse();
  const uid = await requireUserId();
  let q = db().from('orders').select(SELECT).order('created_at', { ascending: false });
  if (role === 'buyer') q = q.eq('buyer_id', uid);
  if (role === 'seller') q = q.eq('seller_id', uid);
  const rows = await must(q);
  return (rows as unknown as Row[]).map((r) => toOrder(r, uid));
}

export async function markShipped(id: string) {
  if (!LIVE) return mockSet(id, { status: 'shipped', shippedAt: nowIso() });
  await money(pay.shipOrder(id));
  return (await getOrder(id))!;
}

/** Alıcı qəbul etdi → escrow satıcıya buraxılır */
/** Yalnız mock rejim: görüşdə QR təsdiqi → "Çatdırıldı" (real rejimdə confirm_handover RPC edir) */
export function mockMarkDelivered(id: string) {
  if (mockOrders.has(id)) mockSet(id, { status: 'delivered', shippedAt: nowIso(), deliveredAt: nowIso() });
}

export async function confirmOrder(id: string) {
  if (!LIVE) return mockSet(id, { status: 'completed', completedAt: nowIso(), deliveredAt: nowIso() });
  await money(pay.confirmOrder(id));
  return (await getOrder(id))!;
}

export async function cancelOrder(id: string) {
  if (!LIVE) {
    const o = mockOrders.get(id);
    return mockSet(id, { status: o?.status === 'paid_escrow' ? 'refunded' : 'cancelled' });
  }
  await money(pay.cancelOrder(id));
  return (await getOrder(id))!;
}

// ---------- Mübahisə ----------
export const DISPUTE_REASONS = [
  { id: 'not_as_described', label: 'Təsvirə uyğun deyil' },
  { id: 'damaged', label: 'Zədəli gəldi' },
  { id: 'not_received', label: 'Məhsul gəlmədi' },
  { id: 'fake', label: 'Orijinal deyil' },
] as const;
export type DisputeReason = (typeof DISPUTE_REASONS)[number]['id'];

export async function openDispute(orderId: string, reason: DisputeReason, message: string, evidence: { base64?: string }[]) {
  if (!LIVE) {
    await wait(500);
    if (mockOrders.has(orderId)) mockSet(orderId, { status: 'disputed' });
    return;
  }
  const uid = await requireUserId();
  const paths: string[] = [];
  for (let i = 0; i < evidence.length; i++) {
    const b = evidence[i].base64;
    if (!b) continue;
    const path = `${uid}/${orderId}/${Date.now()}-${i + 1}.jpg`;
    const { error } = await db().storage.from('dispute-evidence').upload(path, base64ToBytes(b), { contentType: 'image/jpeg' });
    if (error) throw friendly(error);
    paths.push(path);
  }
  await money(pay.openDispute(orderId, reason, message, paths));
}
