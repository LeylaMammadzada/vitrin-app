/**
 * Admin əməliyyatları. Bütün ekranlar YALNIZ bu faylı çağırır.
 * Hazırda mock (yaddaşda) işləyir. Supabase qoşulanda hər funksiyanın içi
 * `supabase.rpc('admin_…')` çağırışı ilə əvəz olunur — imzalar dəyişmir.
 * Pul əməliyyatları (escrow burax / geri qaytar) heç vaxt birbaşa cədvələ yazılmır:
 * real rejimdə bank/PSP API-sini çağıran Edge Function üzərindən gedir.
 */
import { useSyncExternalStore } from 'react';
import * as seed from './mock';
import type {
  AdminUser, AuditEntry, Category, Dispute, ImeiCheck, KycSubmission, Listing, Order, Profile, Report,
} from './types';

interface DB {
  profiles: Profile[];
  kyc: KycSubmission[];
  listings: Listing[];
  orders: Order[];
  disputes: Dispute[];
  imei: ImeiCheck[];
  reports: Report[];
  categories: Category[];
  audit: AuditEntry[];
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

let db: DB = {
  profiles: clone(seed.profiles),
  kyc: clone(seed.kycSubmissions),
  listings: clone(seed.listings),
  orders: clone(seed.orders),
  disputes: clone(seed.disputes),
  imei: clone(seed.imeiChecks),
  reports: clone(seed.reports),
  categories: clone(seed.categories),
  audit: clone(seed.audit),
};

const listeners = new Set<() => void>();
function commit(next: Partial<DB>) {
  db = { ...db, ...next };
  listeners.forEach((l) => l());
}
export function useDB(): DB {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => db,
  );
}

// ---------- Sessiya ----------
let current: AdminUser | null = null;
export function setSession(u: AdminUser | null) { current = u; }
function actor(): AdminUser {
  if (!current) throw new Error('Sessiya yoxdur');
  return current;
}
function requireRole(role: 'admin') {
  if (actor().role !== role) throw new Error('Bu əməliyyat yalnız admin roluna icazəlidir');
}

const nowIso = () => new Date().toISOString();
const delay = () => new Promise((r) => setTimeout(r, 150));

function log(action: string, target: string, note?: string) {
  const a = actor();
  const entry: AuditEntry = {
    id: 'a' + Math.random().toString(36).slice(2, 8), admin_id: a.id, admin_name: a.full_name,
    action, target, note, at: nowIso(),
  };
  commit({ audit: [entry, ...db.audit] });
}

const handle = (userId: string) => '@' + (db.profiles.find((p) => p.id === userId)?.handle ?? userId);
const patch = <T extends { id: string }>(rows: T[], id: string, p: Partial<T>) =>
  rows.map((r) => (r.id === id ? { ...r, ...p } : r));

// ---------- KYC ----------
export async function reviewKyc(id: string, decision: 'verified' | 'rejected', reason?: string) {
  await delay();
  const sub = db.kyc.find((k) => k.id === id);
  if (!sub || sub.status !== 'pending') throw new Error('Müraciət artıq baxılıb');
  if (decision === 'rejected' && !reason?.trim()) throw new Error('Rədd səbəbi mütləqdir');
  const reviewed_at = nowIso();
  // Bazadakı on_kyc_reviewed trigger-i profili yeniləyir; mock-da əl ilə edirik
  commit({
    kyc: patch(db.kyc, id, { status: decision, reject_reason: reason, reviewed_at, reviewed_by: actor().full_name }),
    profiles: db.profiles.map((p) => p.id === sub.user_id
      ? { ...p, kyc_status: decision, verified_at: decision === 'verified' ? reviewed_at : undefined, is_seller: decision === 'verified' || p.is_seller }
      : p),
  });
  log(decision === 'verified' ? 'KYC təsdiqləndi' : 'KYC rədd edildi', handle(sub.user_id), reason);
}

// ---------- Elanlar ----------
export async function moderateListing(id: string, decision: 'approved' | 'removed', reason?: string) {
  await delay();
  if (decision === 'removed' && !reason) throw new Error('Silinmə səbəbi seçin');
  const l = db.listings.find((x) => x.id === id)!;
  commit({
    listings: patch(db.listings, id, {
      moderation: decision, removal_reason: reason,
      status: decision === 'removed' ? 'archived' : l.status,
    }),
  });
  log(decision === 'approved' ? 'Elan təsdiqləndi' : 'Elan silindi', l.title, reason);
}

// ---------- İstifadəçilər ----------
export async function setBlocked(userId: string, blocked: boolean, reason?: string) {
  await delay();
  if (blocked && !reason?.trim()) throw new Error('Blok səbəbi mütləqdir');
  commit({
    profiles: patch(db.profiles, userId, blocked ? { blocked_at: nowIso(), block_reason: reason } : { blocked_at: undefined, block_reason: undefined }),
    // Bloklanan satıcının aktiv elanları gizlənir
    listings: blocked ? db.listings.map((l) => (l.seller_id === userId && l.status === 'active' ? { ...l, status: 'archived' } : l)) : db.listings,
  });
  log(blocked ? 'İstifadəçi bloklandı' : 'Blok götürüldü', handle(userId), reason);
}

export async function setVerifiedBadge(userId: string, verified: boolean) {
  await delay();
  requireRole('admin');
  commit({ profiles: patch(db.profiles, userId, { kyc_status: verified ? 'verified' : 'none', verified_at: verified ? nowIso() : undefined }) });
  log(verified ? 'Təsdiq nişanı verildi (əl ilə)' : 'Təsdiq nişanı götürüldü', handle(userId));
}

export async function setBlogger(userId: string, blogger: boolean) {
  await delay();
  commit({ profiles: patch(db.profiles, userId, { is_blogger: blogger }) });
  log(blogger ? 'Blogger statusu verildi' : 'Blogger statusu götürüldü', handle(userId));
}

// ---------- Escrow mübahisələri ----------
export async function resolveDispute(id: string, outcome: 'released' | 'refunded', note: string) {
  await delay();
  requireRole('admin');
  if (!note.trim()) throw new Error('Qərarın izahı mütləqdir');
  const d = db.disputes.find((x) => x.id === id)!;
  if (d.status !== 'open') throw new Error('Mübahisə artıq bağlanıb');
  commit({
    disputes: patch(db.disputes, id, { status: outcome, resolution_note: note, resolved_at: nowIso() }),
    orders: patch(db.orders, d.order_id, { status: outcome === 'released' ? 'completed' : 'refunded', updated_at: nowIso() }),
  });
  log(outcome === 'released' ? 'Escrow: pul satıcıya buraxıldı' : 'Escrow: pul alıcıya qaytarıldı', d.order_id, note);
}

// ---------- IMEI ----------
export async function decideImei(id: string, decision: 'confirmed' | 'overridden') {
  await delay();
  const c = db.imei.find((x) => x.id === id)!;
  commit({ imei: patch(db.imei, id, { admin_decision: decision }) });
  log(decision === 'confirmed' ? 'IMEI nəticəsi təsdiqləndi' : 'IMEI nəticəsi ləğv edildi (əl ilə yoxlanıb)', c.imei);
  if (decision === 'confirmed' && c.result !== 'clean') {
    await moderateListing(c.listing_id, 'removed', 'IMEI yoxlaması: ' + c.result);
  }
}

// ---------- Şikayətlər ----------
export async function resolveReport(id: string, status: 'actioned' | 'dismissed') {
  await delay();
  commit({ reports: patch(db.reports, id, { status, resolved_at: nowIso() }) });
  const r = db.reports.find((x) => x.id === id)!;
  log(status === 'actioned' ? 'Şikayət üzrə tədbir görüldü' : 'Şikayət rədd edildi', `${r.target_type}:${r.target_id}`, r.reason);
}

// ---------- Kateqoriyalar ----------
export async function upsertCategory(c: Omit<Category, 'listing_count' | 'sort'> & { sort?: number }) {
  await delay();
  requireRole('admin');
  const exists = db.categories.some((x) => x.id === c.id);
  const siblings = db.categories.filter((x) => x.parent_id === c.parent_id);
  commit({
    categories: exists
      ? patch(db.categories, c.id, c)
      : [...db.categories, { ...c, sort: siblings.length + 1, listing_count: 0 }],
  });
  log(exists ? 'Kateqoriya dəyişdirildi' : 'Kateqoriya əlavə edildi', c.name);
}

export async function toggleCategory(id: string) {
  await delay();
  requireRole('admin');
  const c = db.categories.find((x) => x.id === id)!;
  commit({ categories: patch(db.categories, id, { active: !c.active }) });
  log(c.active ? 'Kateqoriya söndürüldü' : 'Kateqoriya aktiv edildi', c.name);
}

export { seed };
