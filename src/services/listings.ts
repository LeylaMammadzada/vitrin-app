/**
 * Elanlar: lent, axtarış/filtr, detal, satıcı mağazası, yeni elan (şəkillər Supabase Storage-a).
 * LIVE=false olanda data/mock.ts istifadə olunur.
 */
import { safeImageUrl } from '@/utils/imageUrl';
import * as mock from '@/data/mock';
import type { Blogger, Product, SectionSlug, Seller } from '@/data/mock';
import type { StdPhoto } from './photos';
import { base64ToBytes, db, friendly, LIVE, must, requireUserId, tintFor } from './db';
import { callFunction } from './functions';
import { normalizeSearch, searchTokens } from './search';
import { track } from './analytics';

export const PHOTO_BUCKET = 'listing-photos';

// ---------- Vəziyyət: UI etiketi ↔ baza enum ----------
export const CONDITION_LABEL = { new: 'Yeni', like_new: 'Əla', good: 'Çox yaxşı', fair: 'Yaxşı' } as const;
export type DbCondition = keyof typeof CONDITION_LABEL;
export const conditionFromLabel = (label: string): DbCondition =>
  (Object.entries(CONDITION_LABEL).find(([, v]) => v === label)?.[0] as DbCondition) ?? 'good';

export const DEPARTMENTS = ['Qadın', 'Kişi', 'Uşaq', 'Ev', 'Texnika'] as const;
export type Department = (typeof DEPARTMENTS)[number];

type SellerJoin = { id: string; full_name: string | null; handle: string | null; kyc_status: string; is_blogger: boolean; district: string | null; avatar_url?: string | null; is_shop?: boolean; shop_name?: string | null } | null;
export type ListingRow = {
  id: string; seller_id: string; title: string; description: string | null; category: 'clothing' | 'tech' | 'other';
  subcategory: string | null; brand: string | null; condition: DbCondition; size: string | null; price: number;
  photos: string[]; status: Product['status']; section: SectionSlug; department: string; color: string | null;
  material: string | null; worn_times: number | null; retail_price: number | null; district: string | null;
  imei_verified: boolean; views: number; created_at: string; seller?: SellerJoin;
  battery_health?: number | null; import_source?: 'instagram' | null;
  variants?: { size?: string; color?: string; stock: number }[] | null; stock?: number | null; is_stocked?: boolean | null;
};

const SELECT = '*, seller:profiles!listings_seller_id_fkey(id, full_name, handle, kyc_status, is_blogger, district, avatar_url, is_shop, shop_name)';

export function photoUrl(path: string) {
  if (/^https?:|^data:/.test(path)) return safeImageUrl(path) ?? path;
  return db().storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}

export function toProduct(r: ListingRow): Product {
  const s = r.seller;
  return {
    id: r.id,
    title: r.title,
    price: Number(r.price),
    seller: s?.handle ?? r.seller_id,
    sellerName: s?.shop_name ?? s?.full_name ?? s?.handle ?? 'Satıcı',
    sellerId: r.seller_id,
    sellerVerified: s?.kyc_status === 'verified',
    isBlogger: !!s?.is_blogger,
    sellerAvatar: s?.avatar_url ?? undefined,
    isShop: !!s?.is_shop,
    variants: r.variants ?? undefined,
    stock: r.stock ?? undefined,
    isStocked: !!r.is_stocked,
    section: r.section,
    category: r.department,
    tint: tintFor(r.id),
    isNew: r.condition === 'new',
    imeiChecked: r.imei_verified,
    kind: r.category,
    description: r.description ?? undefined,
    condition: CONDITION_LABEL[r.condition],
    size: r.size ?? undefined,
    material: r.material ?? undefined,
    wornTimes: r.worn_times ?? undefined,
    retailPrice: r.retail_price ? Number(r.retail_price) : undefined,
    photos: r.photos.length || undefined,
    photoUrls: r.photos.map(photoUrl),
    district: r.district ?? s?.district ?? undefined,
    status: r.status,
    brand: r.brand ?? undefined,
    color: r.color ?? undefined,
    createdAt: r.created_at,
    views: r.views,
    batteryHealth: r.battery_health ?? undefined,
    importSource: r.import_source ?? undefined,
  };
}

// ---------- Lent və axtarış ----------
export type FeedQuery = {
  section?: SectionSlug;
  department?: string; // 'Hamısı' = filtr yoxdur
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  conditions?: string[]; // UI etiketləri
  storage?: string | null; // "256 GB"
  verifiedOnly?: boolean;
  imeiOnly?: boolean;
  installmentOnly?: boolean;
  limit?: number;
  /** shops = yalnız mağaza (yeni) məhsulları, preloved = ikinci əl / blogger */
  kind?: 'shops' | 'preloved';
};

const escapeLike = (s: string) => s.replace(/[%_\\,()]/g, (c) => `\\${c}`);

/** search_text sütunu (20261129110000 miqrasiyası) hələ yoxdursa köhnə axtarışa keçirik */
let normalizedSearch = true;

export async function fetchFeed(f: FeedQuery = {}): Promise<Product[]> {
  if (!LIVE) return mockFeed(f);
  try {
    return await queryFeed(f, normalizedSearch);
  } catch (e) {
    if (normalizedSearch && f.q?.trim() && /search_text/.test((e as Error).message)) {
      normalizedSearch = false;
      return queryFeed(f, false);
    }
    throw e;
  }
}

async function queryFeed(f: FeedQuery, normalized: boolean): Promise<Product[]> {
  let q = db().from('listings').select(SELECT).eq('status', 'active').order('created_at', { ascending: false }).limit(f.limit ?? 60);
  if (f.section) q = q.eq('section', f.section);
  if (f.kind === 'shops') q = q.eq('section', 'mall');
  if (f.kind === 'preloved') q = q.neq('section', 'mall');
  if (f.department && f.department !== 'Hamısı') q = q.eq('department', f.department);
  const term = f.q?.trim();
  if (term && normalized) {
    // "ayfon 13" → iphone AND 13 (translit, kiril, azərbaycan hərfləri eyni)
    for (const t of searchTokens(term)) q = q.ilike('search_text', `%${escapeLike(t)}%`);
  } else if (term) {
    const t = escapeLike(term);
    q = q.or(`title.ilike.%${t}%,brand.ilike.%${t}%,department.ilike.%${t}%`);
  }
  if (f.minPrice) q = q.gte('price', f.minPrice);
  if (f.maxPrice) q = q.lte('price', f.maxPrice);
  if (f.conditions?.length) q = q.in('condition', f.conditions.map(conditionFromLabel));
  if (f.storage) q = q.ilike('title', `%${escapeLike(f.storage.replace(' ', ''))}%`.replace('GB', '%GB'));
  if (f.imeiOnly) q = q.eq('imei_verified', true);
  if (f.installmentOnly) q = q.eq('category', 'tech');
  const rows = await must(q);
  let list = (rows as unknown as ListingRow[]).map(toProduct);
  if (f.verifiedOnly) list = list.filter((p) => p.sellerVerified);
  return list;
}

const enrich = (p: Product): Product => {
  const s = mock.findSeller(p.seller);
  return { ...p, isBlogger: !!s?.blogger, sellerName: p.seller };
};

function mockFeed(f: FeedQuery): Product[] {
  const tokens = f.q?.trim() ? searchTokens(f.q) : [];
  const matches = (p: Product) => {
    const hay = normalizeSearch(`${p.title} ${p.brand ?? ''} ${p.category}`);
    return tokens.every((t) => hay.includes(t));
  };
  const lo = f.minPrice || 0;
  const hi = f.maxPrice || Infinity;
  return mock.products.filter((p) =>
    (!f.section || p.section === f.section) &&
    (!f.department || f.department === 'Hamısı' || p.category === f.department) &&
    (!tokens.length || matches(p)) &&
    p.price >= lo && p.price <= hi &&
    (!f.conditions?.length || (p.condition && f.conditions.includes(p.condition))) &&
    (!f.storage || p.title.includes(f.storage)) &&
    (!f.verifiedOnly || p.sellerVerified) &&
    (!f.imeiOnly || p.imeiChecked) &&
    (!f.installmentOnly || p.kind === 'tech'),
  ).map(enrich);
}

export async function getListing(id: string): Promise<Product | null> {
  if (!LIVE) { const p = mock.products.find((x) => x.id === id); return p ? enrich(p) : null; }
  const row = await must(db().from('listings').select(SELECT).eq('id', id).maybeSingle());
  if (!row) return null;
  db().rpc('bump_listing_view', { p_id: id }).then(() => undefined, () => undefined);
  track('listing_viewed', { listing: id });
  return toProduct(row as unknown as ListingRow);
}

// ---------- Satıcılar ----------
const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);
const fmtFollowers = (n?: number | null) => (n ? (n >= 1000 ? `${Math.round(n / 100) / 10}K` : String(n)) : undefined);

type ProfileRow = {
  id: string; full_name: string | null; handle: string | null; bio: string | null; kyc_status: string; is_blogger: boolean;
  instagram: string | null; followers: number | null; district: string | null; rating: number | null; sales_count: number; avatar_url: string | null;
  review_count?: number; follower_count?: number;
  is_shop?: boolean; shop_name?: string | null; banner_url?: string | null; shop_categories?: string[] | null;
};

const toSeller = (p: ProfileRow): Seller => ({
  id: p.id,
  handle: p.handle ?? p.id,
  name: p.shop_name ?? p.full_name ?? (p.handle ? `@${p.handle}` : 'Satıcı'),
  verified: p.kyc_status === 'verified',
  blogger: p.is_blogger,
  instagram: p.instagram ? `@${p.instagram.replace(/^@/, '')}` : undefined,
  followers: fmtFollowers(p.followers),
  bio: p.bio ?? undefined,
  sales: p.sales_count,
  rating: p.rating ? Number(p.rating) : 0,
  replyTime: '—',
  district: p.district ?? 'Bakı',
  tint: tintFor(p.id),
  reviewCount: p.review_count ?? undefined,
  followerCount: p.follower_count ?? undefined,
  avatarUrl: p.avatar_url ?? undefined,
  isShop: !!p.is_shop,
  bannerUrl: p.banner_url ?? undefined,
  shopCategories: p.shop_categories ?? undefined,
});

export async function getSeller(handleOrId: string): Promise<Seller | null> {
  if (!LIVE) return mock.findSeller(handleOrId) ?? null;
  const q = db().from('profiles').select('*');
  const row = await must((isUuid(handleOrId) ? q.eq('id', handleOrId) : q.eq('handle', handleOrId)).maybeSingle());
  return row ? toSeller(row as ProfileRow) : null;
}

export async function fetchSellerListings(sellerId: string, opts: { sold?: boolean } = {}): Promise<Product[]> {
  if (!LIVE) return mock.products.filter((p) => p.seller === sellerId).map(enrich);
  const rows = await must(db().from('listings').select(SELECT).eq('seller_id', sellerId)
    .in('status', opts.sold ? ['sold'] : ['active', 'reserved']).order('created_at', { ascending: false }));
  return (rows as unknown as ListingRow[]).map(toProduct);
}

/** Satıcının öz elanları (qaralama və arxiv də daxil) */
export async function fetchMyListings(): Promise<Product[]> {
  if (!LIVE) return mock.products.slice(0, 3);
  const uid = await requireUserId();
  const rows = await must(db().from('listings').select(SELECT).eq('seller_id', uid).order('created_at', { ascending: false }));
  return (rows as unknown as ListingRow[]).map(toProduct);
}

export async function fetchBloggers(): Promise<Blogger[]> {
  if (!LIVE) return mock.bloggers;
  const rows = await must(db().from('profiles').select('id, handle, full_name, followers, avatar_url').eq('is_blogger', true)
    .is('blocked_at', null).order('followers', { ascending: false, nullsFirst: false }).limit(12));
  return (rows as { id: string; handle: string | null; full_name: string | null; followers: number | null; avatar_url: string | null }[]).map((b) => ({
    id: b.id, handle: b.handle ?? b.id, name: b.full_name ?? undefined, followers: fmtFollowers(b.followers) ?? '', tint: tintFor(b.id), avatarUrl: b.avatar_url ?? undefined,
  }));
}

export type Shop = { id: string; handle: string; name: string; avatarUrl?: string; bannerUrl?: string; followers?: string; rating: number; categories: string[]; tint: [string, string] };
/** Yerli mağazalar (is_shop) — əsas səhifədəki "Mağazalar" sırası */
export async function fetchShops(): Promise<Shop[]> {
  if (!LIVE) return [];
  const rows = await must(db().from('profiles').select('id, handle, full_name, shop_name, avatar_url, banner_url, followers, rating, shop_categories')
    .eq('is_shop', true).is('blocked_at', null).order('followers', { ascending: false, nullsFirst: false }).limit(12));
  return (rows as { id: string; handle: string | null; full_name: string | null; shop_name: string | null; avatar_url: string | null; banner_url: string | null; followers: number | null; rating: number | null; shop_categories: string[] | null }[])
    .map((r) => ({ id: r.id, handle: r.handle ?? r.id, name: r.shop_name ?? r.full_name ?? r.handle ?? 'Mağaza', avatarUrl: r.avatar_url ?? undefined,
      bannerUrl: r.banner_url ?? undefined, followers: fmtFollowers(r.followers), rating: Number(r.rating ?? 0), categories: r.shop_categories ?? [], tint: tintFor(r.id) }));
}

// ---------- Yeni elan ----------
export type NewListing = {
  kind: 'tech' | 'clothing' | 'other';
  title: string;
  /** AI-dan: "Qadın › Pencəklər" */
  categoryPath: string;
  section: SectionSlug;
  brand?: string;
  color?: string;
  sizeOrSpec?: string;
  condition: string; // UI etiketi
  price: number;
  description?: string;
  imei?: string;
  /** Telefon: batareya sağlamlığı (%) — ekran şəklindən satıcı yazır */
  batteryHealth?: number;
  /** Mağaza: ölçü/rəng variantları və stok (boşdursa tək məhsul) */
  variants?: { size?: string; color?: string; stock: number }[];
  /** Mağaza məhsulu (variantsız): stok sayı */
  stock?: number;
  photos: StdPhoto[];
};

/** "Qadın › Pencəklər" → department + subcategory */
export function splitCategory(kind: NewListing['kind'], path: string): { department: Department; subcategory: string | null } {
  const parts = path.split(/›|>|\//).map((s) => s.trim()).filter(Boolean);
  const top = DEPARTMENTS.find((d) => d.toLowerCase() === parts[0]?.toLowerCase());
  if (kind === 'tech') return { department: 'Texnika', subcategory: top === 'Texnika' ? parts[1] ?? null : parts[0] ?? null };
  return { department: top ?? (kind === 'other' ? 'Ev' : 'Qadın'), subcategory: (top ? parts[1] : parts[0]) ?? null };
}

const isPhone = (l: NewListing, sub: string | null) => l.kind === 'tech' && (/telefon|phone|iphone|galaxy/i.test(`${sub} ${l.title}`));

export async function uploadListingPhotos(photos: StdPhoto[]): Promise<string[]> {
  const uid = await requireUserId();
  const folder = `${uid}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const paths: string[] = [];
  for (let i = 0; i < photos.length; i++) {
    const p = photos[i];
    if (!p.base64) continue;
    const path = `${folder}/${i + 1}.jpg`;
    const { error } = await db().storage.from(PHOTO_BUCKET).upload(path, base64ToBytes(p.base64), { contentType: 'image/jpeg', upsert: false });
    if (error) throw friendly(error);
    paths.push(path);
  }
  return paths;
}

/** Elanı dərc edir. Yalnız KYC-təsdiqli satıcı (RLS). Telefon üçün IMEI yoxlaması da işə düşür. */
export async function createListing(l: NewListing): Promise<{ id: string; imeiVerified: boolean }> {
  if (!LIVE) {
    await new Promise((r) => setTimeout(r, 600));
    return { id: 'p1', imeiVerified: !!l.imei };
  }
  const uid = await requireUserId();
  const { department, subcategory } = splitCategory(l.kind, l.categoryPath);
  const photos = await uploadListingPhotos(l.photos.slice(0, 8));
  const phone = isPhone(l, subcategory);
  const row = await must(db().from('listings').insert({
    seller_id: uid,
    title: l.title.trim(),
    description: l.description?.trim() || null,
    category: l.kind,
    subcategory: phone ? 'Telefonlar' : subcategory,
    brand: l.brand?.trim() || null,
    color: l.color?.trim() || null,
    size: l.sizeOrSpec?.trim() || null,
    condition: conditionFromLabel(l.condition),
    price: l.price,
    imei: l.imei || null,
    ...(l.batteryHealth ? { battery_health: l.batteryHealth } : {}),
    photos,
    section: l.section,
    department,
    status: 'active',
    ...(l.variants?.length ? {
      variants: l.variants, is_stocked: true,
      stock: l.variants.reduce((n, v) => n + Math.max(0, v.stock), 0),
    } : l.stock != null ? { is_stocked: true, stock: Math.max(0, l.stock) } : {}),
  }).select('id').single());
  const id = (row as unknown as { id: string }).id;
  let imeiVerified = false;
  if (l.imei) imeiVerified = (await checkImei(id)) === 'clean';
  track('listing_published', { kind: l.kind, section: l.section, imei: imeiVerified });
  return { id, imeiVerified };
}

/**
 * IMEI yoxlaması: Edge Function `imei-check` (provayder rejimi), deploy olunmayıbsa bazadakı mock (Luhn).
 * Nəticə: clean | blacklisted | mismatch | icloud_locked | error
 */
export async function checkImei(listingId: string): Promise<string> {
  const r = await callFunction<{ ok: boolean; result: string }>('imei-check', { listingId });
  if (r.ok) return r.data.result;
  const { data } = await db().rpc('check_listing_imei', { p_listing: listingId });
  return (data as { result?: string } | null)?.result ?? 'error';
}

export async function setListingStatus(id: string, status: 'active' | 'archived') {
  if (!LIVE) return;
  await must(db().from('listings').update({ status }).eq('id', id));
}

// ---------- Qaralamalar (Instagram idxalı) ----------
/** Satıcının dərc olunmamış qaralamaları */
export async function fetchDrafts(): Promise<Product[]> {
  if (!LIVE) return [];
  const uid = await requireUserId();
  const rows = await must(db().from('listings').select(SELECT).eq('seller_id', uid).eq('status', 'draft')
    .order('created_at', { ascending: false }));
  return (rows as unknown as ListingRow[]).map(toProduct);
}

export type DraftEdit = { title: string; price: number; description?: string; imei?: string; batteryHealth?: number };

/** Qaralamanı satıcı təsdiqləyir (qiymət mütləq) → aktiv. Telefonsa IMEI yoxlanılır. */
export async function publishDraftListing(id: string, e: DraftEdit): Promise<{ imeiResult?: string }> {
  if (!LIVE) return {};
  if (!(e.price > 0)) throw new Error('Qiyməti yazın');
  await must(db().from('listings').update({
    title: e.title.trim(), price: e.price, description: e.description?.trim() || null,
    ...(e.imei ? { imei: e.imei } : {}), ...(e.batteryHealth ? { battery_health: e.batteryHealth } : {}),
    status: 'active',
  }).eq('id', id));
  return e.imei ? { imeiResult: await checkImei(id) } : {};
}

export async function deleteDraft(id: string) {
  if (!LIVE) return;
  await must(db().from('listings').delete().eq('id', id).eq('status', 'draft'));
}
