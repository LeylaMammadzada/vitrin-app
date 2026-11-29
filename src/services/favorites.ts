/** Seçilmişlər (ürək). Giriş etməyibsə yalnız yaddaşda saxlanılır. */
import { useSyncExternalStore } from 'react';
import * as mock from '@/data/mock';
import type { Product } from '@/data/mock';
import { currentUserId, db, LIVE, must } from './db';
import { ListingRow, toProduct } from './listings';

let ids = new Set<string>();
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => { ids = new Set(ids); listeners.forEach((l) => l()); };

export function useFavoriteIds() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => ids, () => ids);
}

/** Giriş edəndə bir dəfə çağırılır */
export async function loadFavorites(force = false) {
  if (!LIVE || (loaded && !force)) return;
  const uid = await currentUserId();
  if (!uid) return;
  const rows = await must(db().from('favorites').select('listing_id'));
  ids = new Set((rows as { listing_id: string }[]).map((r) => r.listing_id));
  loaded = true;
  emit();
}

export function clearFavorites() { ids = new Set(); loaded = false; emit(); }

export async function toggleFavorite(listingId: string): Promise<boolean> {
  const on = !ids.has(listingId);
  // Optimistik: dərhal göstər, xəta olsa geri qaytar
  if (on) ids.add(listingId); else ids.delete(listingId);
  emit();
  if (!LIVE) return on;
  const uid = await currentUserId();
  if (!uid) return on; // giriş yoxdursa yalnız lokal
  try {
    if (on) await must(db().from('favorites').insert({ user_id: uid, listing_id: listingId }));
    else await must(db().from('favorites').delete().eq('user_id', uid).eq('listing_id', listingId));
  } catch (e) {
    if (on) ids.delete(listingId); else ids.add(listingId);
    emit();
    throw e;
  }
  return on;
}

export async function fetchFavorites(): Promise<Product[]> {
  if (!LIVE) return mock.products.filter((p) => ids.has(p.id));
  const rows = await must(db().from('favorites')
    .select('created_at, listing:listings(*, seller:profiles!listings_seller_id_fkey(id, full_name, handle, kyc_status, is_blogger, district, avatar_url, is_shop, shop_name))')
    .order('created_at', { ascending: false }));
  return (rows as unknown as { listing: ListingRow | null }[]).filter((r) => r.listing).map((r) => toProduct(r.listing!));
}
