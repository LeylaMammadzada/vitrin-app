/** Öz profilim + satıcı KYC müraciəti. */
import { currentUserId, db, LIVE, must, requireUserId } from './db';

export type KycStatus = 'none' | 'pending' | 'verified' | 'rejected';
export type MyProfile = {
  id: string;
  fullName: string | null;
  handle: string | null;
  bio: string | null;
  district: string | null;
  instagram: string | null;
  isBlogger: boolean;
  isSeller: boolean;
  kycStatus: KycStatus;
  kycMethod: 'sima' | 'id-selfie' | null;
  blocked: boolean;
  salesCount: number;
  rating: number | null;
  createdAt: string;
  avatarUrl: string | null;
  isShop: boolean;
  shopName: string | null;
  bannerUrl: string | null;
  followerCount: number;
  reviewCount: number;
};

type Row = {
  id: string; full_name: string | null; handle: string | null; bio: string | null; district: string | null; instagram: string | null;
  is_blogger: boolean; is_seller: boolean; kyc_status: KycStatus; kyc_method: MyProfile['kycMethod']; blocked_at: string | null;
  sales_count: number; rating: number | null; created_at: string;
  avatar_url: string | null; is_shop?: boolean; shop_name?: string | null; banner_url?: string | null; follower_count?: number; review_count?: number;
};

export async function getMyProfile(): Promise<MyProfile | null> {
  if (!LIVE) return null;
  const uid = await currentUserId();
  if (!uid) return null;
  const r = (await must(db().from('profiles').select('*').eq('id', uid).maybeSingle())) as Row | null;
  if (!r) return null;
  return {
    id: r.id, fullName: r.full_name, handle: r.handle, bio: r.bio, district: r.district, instagram: r.instagram,
    isBlogger: r.is_blogger, isSeller: r.is_seller, kycStatus: r.kyc_status, kycMethod: r.kyc_method,
    blocked: !!r.blocked_at, salesCount: r.sales_count, rating: r.rating, createdAt: r.created_at,
    avatarUrl: r.avatar_url, isShop: !!r.is_shop, shopName: r.shop_name ?? null, bannerUrl: r.banner_url ?? null,
    followerCount: r.follower_count ?? 0, reviewCount: r.review_count ?? 0,
  };
}

export async function updateMyProfile(p: { fullName?: string; handle?: string; bio?: string; district?: string; instagram?: string }) {
  if (!LIVE) return;
  const uid = await requireUserId();
  const patch: Record<string, string | null> = {};
  if (p.fullName !== undefined) patch.full_name = p.fullName.trim() || null;
  if (p.handle !== undefined) patch.handle = p.handle.trim().toLowerCase().replace(/^@/, '') || null;
  if (p.bio !== undefined) patch.bio = p.bio.trim() || null;
  if (p.district !== undefined) patch.district = p.district.trim() || null;
  if (p.instagram !== undefined) patch.instagram = p.instagram.trim().replace(/^@/, '') || null;
  await must(db().from('profiles').update(patch).eq('id', uid));
}

/**
 * Satıcı KYC müraciəti. KYC provayderi (Didit/Shufti/Sumsub) seçilənə qədər şəkillər göndərilmir:
 * müraciət "gözləmədə" yaranır, admin paneldə təsdiqlənir (admin_review_kyc).
 * Alıcıdan KYC tələb olunmur — yalnız satmaq istəyəndə.
 */
export async function submitKyc(method: 'sima' | 'id-selfie'): Promise<KycStatus> {
  if (!LIVE) return 'verified';
  const uid = await requireUserId();
  const { error } = await db().from('kyc_submissions').insert({ user_id: uid, method });
  if (error) throw error;
  return 'pending';
}

/** Mağaza hesabı aç: ad + istəyə görə VÖEN (10 rəqəm). Satmaq üçün KYC ayrıca lazımdır. */
export async function becomeShop(name: string, voen?: string) {
  if (!LIVE) return;
  await must(db().rpc('become_shop', { p_name: name.trim(), p_voen: voen?.replace(/\D/g, '') || null }));
}
