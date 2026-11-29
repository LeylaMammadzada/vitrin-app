/**
 * Admin panelin data modeli.
 * profiles / kyc_submissions / listings sahələri supabase/migrations/…_initial_schema.sql ilə eynidir.
 * Qalan cədvəllər (orders, disputes, imei_checks, reports, categories, admin_audit_log)
 * hələ sxemdə yoxdur — təklif supabase/admin_schema_proposal.sql faylındadır.
 */

export type AdminRole = 'admin' | 'moderator';

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  totp_enabled: boolean;
}

export type KycStatus = 'none' | 'pending' | 'verified' | 'rejected';
export type KycMethod = 'sima' | 'id-selfie';

export interface Profile {
  id: string;
  full_name: string;
  handle: string;
  phone: string; // admin görünüşündə auth.users-dən gəlir
  city: string;
  is_seller: boolean;
  is_blogger: boolean;
  instagram?: string;
  followers?: number;
  kyc_status: KycStatus;
  kyc_method?: KycMethod;
  verified_at?: string;
  blocked_at?: string;
  block_reason?: string;
  created_at: string;
  rating?: number;
  sales_count: number;
}

export interface KycSubmission {
  id: string;
  user_id: string;
  method: KycMethod;
  status: 'pending' | 'verified' | 'rejected';
  document_paths: string[];
  /** AI/ OCR ön yoxlaması: selfie ilə vəsiqə şəkli uyğunluğu, 0–100 */
  face_match?: number;
  id_number_masked?: string;
  reject_reason?: string;
  submitted_at: string;
  reviewed_at?: string;
  reviewed_by?: string;
}

export type ListingStatus = 'draft' | 'active' | 'reserved' | 'sold' | 'archived';
export type ModerationStatus = 'pending' | 'approved' | 'removed';

export interface Listing {
  id: string;
  seller_id: string;
  title: string;
  category: 'clothing' | 'tech' | 'other';
  subcategory: string;
  brand?: string;
  condition: 'new' | 'like_new' | 'good' | 'fair';
  imei?: string;
  price: number;
  photo_hue: number; // demo üçün şəkil yerinə rəng
  status: ListingStatus;
  moderation: ModerationStatus;
  /** Avtomatik siqnallar: qiymət çox aşağı, brend saxta ola bilər, qadağan söz və s. */
  flags: string[];
  removal_reason?: string;
  created_at: string;
}

export type OrderStatus =
  | 'pending_payment'
  | 'paid_escrow' // pul bankda saxlanılır
  | 'shipped'
  | 'delivered'
  | 'completed' // pul satıcıya buraxılıb
  | 'disputed'
  | 'refunded'
  | 'cancelled';

export interface Order {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  /** Alıcının ödədiyi cəmi (qiymət + çatdırılma) */
  amount: number;
  /** Platforma komissiyası (qiymətin 5%-i, satıcıdan tutulur) */
  commission: number;
  /** Satıcıya köçəcək: qiymət − komissiya (çatdırılma platformada qalır) */
  seller_payout: number;
  courier: 'Vitrin kuryer' | 'Özü götürür';
  status: OrderStatus;
  created_at: string;
  updated_at: string;
}

export type DisputeReason = 'not_as_described' | 'not_received' | 'fake' | 'damaged' | 'other';

export interface Dispute {
  id: string;
  order_id: string;
  opened_by: string;
  reason: DisputeReason;
  message: string;
  seller_reply?: string;
  evidence_count: number;
  status: 'open' | 'released' | 'refunded' | 'partial';
  resolution_note?: string;
  opened_at: string;
  resolved_at?: string;
}

export type ImeiResult = 'clean' | 'blacklisted' | 'mismatch' | 'icloud_locked' | 'error';

export interface ImeiCheck {
  id: string;
  listing_id: string;
  imei: string;
  model_claimed: string;
  model_found?: string;
  result: ImeiResult;
  source: string;
  checked_at: string;
  admin_decision?: 'confirmed' | 'overridden';
}

export type ReportTarget = 'listing' | 'user' | 'message';

export interface Report {
  id: string;
  target_type: ReportTarget;
  target_id: string;
  reporter_id: string;
  reason: string;
  details: string;
  status: 'open' | 'actioned' | 'dismissed';
  created_at: string;
  resolved_at?: string;
}

export interface Category {
  id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  active: boolean;
  requires_imei: boolean;
  sort: number;
  listing_count: number;
}

export interface AuditEntry {
  id: string;
  admin_id: string;
  admin_name: string;
  action: string;
  target: string;
  note?: string;
  at: string;
}
