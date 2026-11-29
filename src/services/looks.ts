/** Blogger "look" dəstləri (FR-3.4, US-14): bir obrazda 2–6 məhsul, alıcı hamısına bir yerdə baxıb alır. */
import { db, LIVE, must, tintFor } from './db';
import { photoUrl, toProduct, type ListingRow } from './listings';
import * as mock from '@/data/mock';
import type { Product } from '@/data/mock';

export type Look = { id: string; title: string; sellerId: string; cover?: string; tint: [string, string]; items: Product[] };

const SELECT = 'id, title, seller_id, cover, items:look_items(sort, listing:listings(*, seller:profiles!listings_seller_id_fkey(id, full_name, handle, kyc_status, is_blogger, district, avatar_url, is_shop, shop_name)))';

type Row = { id: string; title: string; seller_id: string; cover: string | null; items: { sort: number; listing: ListingRow | null }[] };

const toLook = (r: Row): Look => {
  const items = [...r.items].sort((a, b) => a.sort - b.sort).map((i) => i.listing).filter((l): l is ListingRow => !!l).map(toProduct);
  return { id: r.id, title: r.title, sellerId: r.seller_id, cover: r.cover ? photoUrl(r.cover) : items[0]?.photoUrls?.[0], tint: tintFor(r.id), items };
};

const mockLooks = (sellerId: string): Look[] => {
  const items = mock.products.filter((p) => p.section === 'bloggers').slice(0, 3);
  return items.length >= 2 ? [{ id: 'look1', title: 'Yay ofis obrazı', sellerId, tint: mock.T.sand, items }] : [];
};

export async function fetchSellerLooks(sellerId: string): Promise<Look[]> {
  if (!LIVE) return mockLooks(sellerId);
  try {
    const rows = await must(db().from('looks').select(SELECT).eq('seller_id', sellerId).order('created_at', { ascending: false }).limit(10));
    return (rows as unknown as Row[]).map(toLook);
  } catch {
    return []; // miqrasiya hələ işlədilməyibsə vitrin yenə açılsın
  }
}

export async function getLook(id: string): Promise<Look | null> {
  if (!LIVE) return mockLooks('aysel.style').find((l) => l.id === id) ?? null;
  const row = await must(db().from('looks').select(SELECT).eq('id', id).maybeSingle());
  return row ? toLook(row as unknown as Row) : null;
}

export async function createLook(title: string, listingIds: string[]): Promise<string> {
  if (listingIds.length < 2 || listingIds.length > 6) throw new Error('Look 2–6 məhsuldan ibarət olmalıdır');
  if (title.trim().length < 2) throw new Error('Look-a ad verin');
  if (!LIVE) return 'look1';
  const { data, error } = await db().rpc('create_look', { p_title: title.trim(), p_listings: listingIds });
  if (error) throw new Error(error.message.includes('not_blogger') ? 'Look yalnız blogger hesabları üçündür' : error.message);
  return (data as { id: string }).id;
}
