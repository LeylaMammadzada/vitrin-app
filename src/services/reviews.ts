/**
 * Rəy və reytinq (FR-6.2, US-13): yalnız "Tamamlandı" statuslu sifarişdən sonra 14 gün ərzində, bir sifarişə bir rəy.
 * Reytinq bazada trigger ilə yenilənir (profiles.rating, review_count).
 */
import { db, friendly, LIVE, must, shortTime } from './db';

export type Review = { id: string; orderId: string; stars: number; body?: string; buyerName: string; when: string };

const mockReviews: Review[] = [
  { id: 'r1', orderId: 'o0', stars: 5, body: 'Məhsul təsvirdəki kimi idi, çox tez göndərdi.', buyerName: 'Aynur M.', when: '25 Noy' },
  { id: 'r2', orderId: 'o00', stars: 4, body: 'Hər şey qaydasındadır.', buyerName: 'Leyla Ə.', when: '19 Noy' },
];
const mockByOrder = new Map<string, Review>();

const shortName = (n?: string | null) => {
  if (!n) return 'Alıcı';
  const [a, b] = n.trim().split(/\s+/);
  return b ? `${a} ${b[0]}.` : a;
};

export async function fetchSellerReviews(sellerId: string, limit = 20): Promise<Review[]> {
  if (!LIVE) return mockReviews;
  const rows = await must(db().from('reviews')
    .select('id, order_id, stars, body, created_at, buyer:profiles!reviews_buyer_id_fkey(full_name)')
    .eq('seller_id', sellerId).eq('hidden', false).order('created_at', { ascending: false }).limit(limit));
  return (rows as unknown as { id: string; order_id: string; stars: number; body: string | null; created_at: string; buyer: { full_name: string | null } | null }[])
    .map((r) => ({ id: r.id, orderId: r.order_id, stars: r.stars, body: r.body ?? undefined, buyerName: shortName(r.buyer?.full_name), when: shortTime(r.created_at) }));
}

export async function reviewForOrder(orderId: string): Promise<Review | null> {
  if (!LIVE) return mockByOrder.get(orderId) ?? null;
  const { data } = await db().from('reviews').select('id, order_id, stars, body, created_at').eq('order_id', orderId).maybeSingle();
  if (!data) return null;
  return { id: data.id, orderId: data.order_id, stars: data.stars, body: data.body ?? undefined, buyerName: 'Siz', when: shortTime(data.created_at) };
}

const ERR: Record<string, string> = {
  order_not_completed: 'Rəy yalnız sifariş tamamlanandan sonra yazılır',
  review_window_closed: 'Rəy yazmaq müddəti (14 gün) bitib',
  already_reviewed: 'Bu sifarişə artıq rəy yazmısınız',
};

export async function submitReview(orderId: string, stars: number, body?: string): Promise<Review> {
  if (stars < 1 || stars > 5) throw new Error('Ulduz seçin');
  if (!LIVE) {
    const r = { id: `r${Date.now()}`, orderId, stars, body, buyerName: 'Siz', when: 'İndi' };
    mockByOrder.set(orderId, r);
    return r;
  }
  const { data, error } = await db().rpc('submit_review', { p_order: orderId, p_stars: stars, p_body: body ?? null });
  if (error) {
    const k = Object.keys(ERR).find((x) => error.message.includes(x));
    throw k ? new Error(ERR[k]) : friendly(error);
  }
  const r = data as { id: string; stars: number; body: string | null };
  return { id: r.id, orderId, stars: r.stars, body: r.body ?? undefined, buyerName: 'Siz', when: 'İndi' };
}

/** Sifariş rəy üçün açıqdır? (tamamlanıb və 14 gün keçməyib) */
export function canReview(o: { status: string; role: string; completedAt?: string }) {
  if (o.role !== 'buyer' || o.status !== 'completed') return false;
  if (!o.completedAt) return true;
  return Date.now() - Date.parse(o.completedAt) < 14 * 864e5;
}
