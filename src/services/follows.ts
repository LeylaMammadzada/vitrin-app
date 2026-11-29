/** Satıcını izləmək (FR-3.3): yeni elan qoyanda izləyicilərə bildiriş gedir (bazada trigger). */
import { currentUserId, db, LIVE, must } from './db';

const mockFollows = new Set<string>();

export async function isFollowing(sellerId: string): Promise<boolean> {
  if (!LIVE) return mockFollows.has(sellerId);
  const uid = await currentUserId();
  if (!uid) return false;
  const { data } = await db().from('follows').select('seller_id').eq('follower_id', uid).eq('seller_id', sellerId).maybeSingle();
  return !!data;
}

/** İzləyir/izləməni dayandırır. Yeni vəziyyəti qaytarır. */
export async function toggleFollow(sellerId: string, follow: boolean): Promise<boolean> {
  if (!LIVE) {
    if (follow) mockFollows.add(sellerId); else mockFollows.delete(sellerId);
    return follow;
  }
  const uid = await currentUserId();
  if (!uid) throw new Error('İzləmək üçün daxil olun');
  if (uid === sellerId) throw new Error('Özünüzü izləyə bilməzsiniz');
  if (follow) {
    const { error } = await db().from('follows').insert({ follower_id: uid, seller_id: sellerId });
    if (error && error.code !== '23505') throw new Error(error.message);
  } else {
    await must(db().from('follows').delete().eq('follower_id', uid).eq('seller_id', sellerId));
  }
  return follow;
}
