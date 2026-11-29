/**
 * Admin əməliyyatları. Bütün ekranlar YALNIZ bu faylı çağırır.
 * REAL rejim (admin/.env.development): data mobil app ilə eyni Supabase bazasından yüklənir (loadAll),
 * hər əməliyyat `admin_…` RPC-si ilə gedir (rol + 2FA + audit bazada yoxlanılır), sonra data yenidən yüklənir.
 * MOCK rejim (demo build): yaddaşda işləyir. İmzalar hər iki rejimdə eynidir.
 * Pul əməliyyatları (escrow burax / geri qaytar) heç vaxt birbaşa cədvələ yazılmır:
 * real rejimdə bank/PSP API-sini çağıran Edge Function üzərindən gedir.
 */
import { useSyncExternalStore } from 'react';
import * as seed from './mock';
import { LIVE, rpc, sb } from './supabase';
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
  dailyStats: { date: string; orders: number; gmv: number }[];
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
  dailyStats: clone(seed.dailyStats),
};
if (LIVE) db = { profiles: [], kyc: [], listings: [], orders: [], disputes: [], imei: [], reports: [], categories: [], audit: [], dailyStats: [] };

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

// ---------- Real baza: hamısını yüklə ----------
const hue = (id: string) => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 360; };
const maskPhone = (p?: string | null) => {
  if (!p) return '—';
  const d = p.replace(/\D/g, '').replace(/^994/, '');
  return `+994 ${d.slice(0, 2)} *** ${d.slice(5, 7)} ${d.slice(7, 9)}`;
};
const AUDIT_LABEL: Record<string, string> = {
  kyc_verified: 'KYC təsdiqləndi', kyc_rejected: 'KYC rədd edildi', listing_approved: 'Elan təsdiqləndi', listing_removed: 'Elan silindi',
  user_blocked: 'İstifadəçi bloklandı', user_unblocked: 'Blok götürüldü', blogger_on: 'Blogger statusu verildi', blogger_off: 'Blogger statusu götürüldü',
  verified_manual: 'Təsdiq nişanı verildi (əl ilə)', verified_removed: 'Təsdiq nişanı götürüldü', imei_confirmed: 'IMEI nəticəsi təsdiqləndi',
  imei_overridden: 'IMEI nəticəsi ləğv edildi (əl ilə yoxlanıb)', report_actioned: 'Şikayət üzrə tədbir görüldü', report_dismissed: 'Şikayət rədd edildi',
  category_upsert: 'Kateqoriya dəyişdirildi', dispute_released: 'Escrow: pul satıcıya buraxıldı', dispute_refunded: 'Escrow: pul alıcıya qaytarıldı',
};

/* eslint-disable @typescript-eslint/no-explicit-any */
async function q<T = any>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return (data ?? []) as T;
}

export async function loadAll() {
  if (!LIVE) return;
  const c = sb();
  const [profiles, kyc, listings, orders, disputes, imei, reports, categories, audit, admins] = await Promise.all([
    q<any[]>(c.rpc('admin_list_profiles')),
    q<any[]>(c.from('kyc_submissions').select('*').order('submitted_at', { ascending: false })),
    q<any[]>(c.from('listings').select('*').order('created_at', { ascending: false }).limit(1000)),
    q<any[]>(c.from('orders').select('*').order('created_at', { ascending: false }).limit(1000)),
    q<any[]>(c.from('disputes').select('*').order('opened_at', { ascending: false })),
    q<any[]>(c.from('imei_checks').select('*').order('checked_at', { ascending: false })),
    q<any[]>(c.from('reports').select('*').order('created_at', { ascending: false })),
    q<any[]>(c.from('categories').select('*').order('sort')),
    q<any[]>(c.from('admin_audit_log').select('*').order('at', { ascending: false }).limit(300)),
    q<any[]>(c.from('admin_users').select('user_id, full_name')),
  ]);
  const adminName = new Map(admins.map((a) => [a.user_id, a.full_name || 'Admin']));
  const orderNo = new Map(orders.map((o) => [o.id, o.number]));

  const days = Array.from({ length: 14 }, (_, i) => new Date(Date.now() - (13 - i) * 86400_000).toISOString().slice(0, 10));
  const paid = orders.filter((o) => o.paid_at);

  commit({
    profiles: profiles.map((p) => ({
      id: p.id, full_name: p.full_name ?? '—', handle: p.handle ?? p.id.slice(0, 8), phone: maskPhone(p.phone), city: p.city,
      is_seller: p.is_seller, is_blogger: p.is_blogger, instagram: p.instagram ?? undefined, followers: p.followers ?? undefined,
      kyc_status: p.kyc_status, kyc_method: p.kyc_method ?? undefined, verified_at: p.verified_at ?? undefined,
      blocked_at: p.blocked_at ?? undefined, block_reason: p.block_reason ?? undefined, created_at: p.created_at,
      rating: p.rating ? Number(p.rating) : undefined, sales_count: p.sales_count,
    })),
    kyc: kyc.map((k) => ({
      id: k.id, user_id: k.user_id, method: k.method, status: k.status, document_paths: k.document_paths ?? [],
      reject_reason: k.reject_reason ?? undefined, submitted_at: k.submitted_at, reviewed_at: k.reviewed_at ?? undefined,
    })),
    listings: listings.map((l) => ({
      id: l.id, seller_id: l.seller_id, title: l.title, category: l.category, subcategory: l.subcategory ?? l.department,
      brand: l.brand ?? undefined, condition: l.condition, imei: l.imei ?? undefined, price: Number(l.price), photo_hue: hue(l.id),
      status: l.status, moderation: l.moderation, flags: l.flags ?? [], removal_reason: l.removal_reason ?? undefined, created_at: l.created_at,
    })),
    orders: orders.map((o) => ({
      id: o.number, listing_id: o.listing_id, buyer_id: o.buyer_id, seller_id: o.seller_id,
      amount: Number(o.amount) + Number(o.delivery_fee), commission: Number(o.commission),
      seller_payout: Math.max(0, Math.round((Number(o.amount) - Number(o.commission)) * 100) / 100),
      courier: o.delivery === 'courier' ? 'Vitrin kuryer' : 'Özü götürür', status: o.status, created_at: o.created_at, updated_at: o.updated_at,
    })),
    disputes: disputes.map((d) => ({
      id: d.id, order_id: orderNo.get(d.order_id) ?? d.order_id, opened_by: d.opened_by, reason: d.reason, message: d.message,
      seller_reply: d.seller_reply ?? undefined, evidence_count: (d.evidence_paths ?? []).length, status: d.status,
      resolution_note: d.resolution_note ?? undefined, opened_at: d.opened_at, resolved_at: d.resolved_at ?? undefined,
    })),
    imei: imei.map((i) => ({
      id: i.id, listing_id: i.listing_id, imei: i.imei, model_claimed: i.model_claimed ?? '', model_found: i.model_found ?? undefined,
      result: i.result, source: i.source, checked_at: i.checked_at, admin_decision: i.admin_decision ?? undefined,
    })),
    reports: reports.map((r) => ({
      id: r.id, target_type: r.target_type, target_id: r.target_id, reporter_id: r.reporter_id, reason: r.reason,
      details: r.details ?? '', status: r.status, created_at: r.created_at, resolved_at: r.resolved_at ?? undefined,
    })),
    categories: categories.map((c) => ({
      id: c.id, parent_id: c.parent_id, name: c.name, slug: c.slug, active: c.active, requires_imei: c.requires_imei, sort: c.sort,
      listing_count: listings.filter((l) => l.department === c.name || l.subcategory === c.name).length,
    })),
    audit: audit.map((a) => ({
      id: String(a.id), admin_id: a.admin_id, admin_name: adminName.get(a.admin_id) ?? 'Admin',
      action: AUDIT_LABEL[a.action] ?? a.action, target: a.target, note: a.note ?? undefined, at: a.at,
    })),
    dailyStats: days.map((d) => {
      const day = paid.filter((o) => String(o.paid_at).slice(0, 10) === d);
      return { date: d, orders: day.length, gmv: day.reduce((s, o) => s + Number(o.amount), 0) };
    }),
  });
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Real rejimdə: RPC → yenidən yüklə. Mock rejimdə false qaytarır və yerli məntiq işləyir. */
async function live(fn: string, args: Record<string, unknown>): Promise<boolean> {
  if (!LIVE) return false;
  await rpc(fn, args);
  await loadAll();
  return true;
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
  if (await live('admin_review_kyc', { p_id: id, p_decision: decision, p_reason: reason ?? null })) return;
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
  if (await live('admin_moderate_listing', { p_id: id, p_decision: decision, p_reason: reason ?? null })) return;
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
  if (await live('admin_set_blocked', { p_user: userId, p_blocked: blocked, p_reason: reason ?? null })) return;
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
  if (await live('admin_set_verified', { p_user: userId, p_verified: verified })) return;
  await delay();
  requireRole('admin');
  commit({ profiles: patch(db.profiles, userId, { kyc_status: verified ? 'verified' : 'none', verified_at: verified ? nowIso() : undefined }) });
  log(verified ? 'Təsdiq nişanı verildi (əl ilə)' : 'Təsdiq nişanı götürüldü', handle(userId));
}

export async function setBlogger(userId: string, blogger: boolean) {
  if (await live('admin_set_blogger', { p_user: userId, p_blogger: blogger })) return;
  await delay();
  commit({ profiles: patch(db.profiles, userId, { is_blogger: blogger }) });
  log(blogger ? 'Blogger statusu verildi' : 'Blogger statusu götürüldü', handle(userId));
}

// ---------- Escrow mübahisələri ----------
export async function resolveDispute(id: string, outcome: 'released' | 'refunded', note: string) {
  if (await live('admin_resolve_dispute', { p_id: id, p_outcome: outcome, p_note: note })) return;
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
  if (await live('admin_decide_imei', { p_id: id, p_decision: decision })) return;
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
  if (await live('admin_resolve_report', { p_id: id, p_status: status })) return;
  await delay();
  commit({ reports: patch(db.reports, id, { status, resolved_at: nowIso() }) });
  const r = db.reports.find((x) => x.id === id)!;
  log(status === 'actioned' ? 'Şikayət üzrə tədbir görüldü' : 'Şikayət rədd edildi', `${r.target_type}:${r.target_id}`, r.reason);
}

// ---------- Kateqoriyalar ----------
export async function upsertCategory(c: Omit<Category, 'listing_count' | 'sort'> & { sort?: number }) {
  const isUuid = /^[0-9a-f-]{36}$/i.test(c.id);
  if (await live('admin_upsert_category', { p_id: isUuid ? c.id : null, p_parent: c.parent_id, p_name: c.name, p_slug: c.slug, p_active: c.active, p_requires_imei: c.requires_imei })) return;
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
  const cur = db.categories.find((x) => x.id === id);
  if (cur && await live('admin_upsert_category', { p_id: id, p_parent: cur.parent_id, p_name: cur.name, p_slug: cur.slug, p_active: !cur.active, p_requires_imei: cur.requires_imei })) return;
  await delay();
  requireRole('admin');
  const c = db.categories.find((x) => x.id === id)!;
  commit({ categories: patch(db.categories, id, { active: !c.active }) });
  log(c.active ? 'Kateqoriya söndürüldü' : 'Kateqoriya aktiv edildi', c.name);
}

export { seed };
