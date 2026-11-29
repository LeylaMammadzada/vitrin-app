import type {
  AdminUser, AuditEntry, Category, Dispute, ImeiCheck, KycSubmission, Listing, Order, Profile, Report,
} from './types';

/** Demo hesablar. Real rejimdə Supabase Auth + admin_users cədvəli istifadə olunur. */
/** Platforma komissiyası, % (Leyla 2026-11-29: 5%). Real dəyər bazada app_config.commission_pct */
export const COMMISSION_PCT = 5;

export const DEMO_ADMINS: (AdminUser & { password: string })[] = [
  { id: 'adm-1', email: 'admin@vitrin.az', password: 'vitrin2026', full_name: 'Leyla Məmmədzadə', role: 'admin', totp_enabled: true },
  { id: 'adm-2', email: 'moderator@vitrin.az', password: 'vitrin2026', full_name: 'Nigar Əliyeva', role: 'moderator', totp_enabled: true },
];
export const DEMO_TOTP = '123456';

const now = Date.now();
const ago = (h: number) => new Date(now - h * 3600_000).toISOString();

export const profiles: Profile[] = [
  { id: 'u1', full_name: 'Aysel Hüseynova', handle: 'aysel.style', phone: '+994 50 *** 12 44', city: 'Bakı', is_seller: true, is_blogger: true, instagram: '@aysel.style', followers: 84200, kyc_status: 'verified', kyc_method: 'sima', verified_at: ago(400), created_at: ago(900), rating: 4.9, sales_count: 37 },
  { id: 'u2', full_name: 'Rauf Quliyev', handle: 'rauf.tech', phone: '+994 55 *** 08 19', city: 'Bakı', is_seller: true, is_blogger: false, kyc_status: 'verified', kyc_method: 'id-selfie', verified_at: ago(300), created_at: ago(700), rating: 4.7, sales_count: 12 },
  { id: 'u3', full_name: 'Günay Məmmədova', handle: 'gunay.closet', phone: '+994 70 *** 51 02', city: 'Bakı', is_seller: false, is_blogger: true, instagram: '@gunay.closet', followers: 23100, kyc_status: 'pending', kyc_method: 'id-selfie', created_at: ago(30), sales_count: 0 },
  { id: 'u4', full_name: 'Elvin Kərimov', handle: 'elvin_k', phone: '+994 51 *** 77 31', city: 'Sumqayıt', is_seller: false, is_blogger: false, kyc_status: 'pending', kyc_method: 'sima', created_at: ago(8), sales_count: 0 },
  { id: 'u5', full_name: 'Nərmin Abbasova', handle: 'nermin.a', phone: '+994 50 *** 90 65', city: 'Bakı', is_seller: false, is_blogger: false, kyc_status: 'none', created_at: ago(120), sales_count: 0 },
  { id: 'u6', full_name: 'Tural Səfərov', handle: 'tural.phones', phone: '+994 77 *** 23 88', city: 'Bakı', is_seller: true, is_blogger: false, kyc_status: 'verified', kyc_method: 'id-selfie', verified_at: ago(200), created_at: ago(260), rating: 3.8, sales_count: 5 },
  { id: 'u7', full_name: 'Sevinc Rzayeva', handle: 'sevinc.vintage', phone: '+994 55 *** 46 70', city: 'Bakı', is_seller: false, is_blogger: false, kyc_status: 'pending', kyc_method: 'id-selfie', created_at: ago(3), sales_count: 0 },
  { id: 'u8', full_name: 'Orxan Babayev', handle: 'orxan.b', phone: '+994 50 *** 33 01', city: 'Bakı', is_seller: false, is_blogger: false, kyc_status: 'rejected', kyc_method: 'id-selfie', created_at: ago(500), sales_count: 0 },
  { id: 'u9', full_name: 'Lalə Nəsirova', handle: 'lale.n', phone: '+994 70 *** 11 59', city: 'Bakı', is_seller: false, is_blogger: false, kyc_status: 'none', created_at: ago(48), sales_count: 0 },
  { id: 'u10', full_name: 'Kamran İsmayılov', handle: 'kamran.deals', phone: '+994 51 *** 62 14', city: 'Bakı', is_seller: true, is_blogger: false, kyc_status: 'verified', kyc_method: 'sima', verified_at: ago(150), created_at: ago(180), rating: 2.9, sales_count: 3, blocked_at: ago(20), block_reason: 'Saxta iPhone satışı (2 təsdiqlənmiş şikayət)' },
];

export const kycSubmissions: KycSubmission[] = [
  { id: 'k1', user_id: 'u3', method: 'id-selfie', status: 'pending', document_paths: ['kyc/u3/id-front.jpg', 'kyc/u3/id-back.jpg', 'kyc/u3/selfie.jpg'], face_match: 94, id_number_masked: 'AZE *****381', submitted_at: ago(5) },
  { id: 'k2', user_id: 'u4', method: 'sima', status: 'pending', document_paths: ['kyc/u4/sima-response.json'], face_match: 99, id_number_masked: 'AA ****9921', submitted_at: ago(2) },
  { id: 'k3', user_id: 'u7', method: 'id-selfie', status: 'pending', document_paths: ['kyc/u7/id-front.jpg', 'kyc/u7/id-back.jpg', 'kyc/u7/selfie.jpg'], face_match: 61, id_number_masked: 'AZE *****047', submitted_at: ago(1) },
  { id: 'k4', user_id: 'u8', method: 'id-selfie', status: 'rejected', document_paths: ['kyc/u8/id-front.jpg', 'kyc/u8/selfie.jpg'], face_match: 38, reject_reason: 'Selfie vəsiqədəki şəxslə uyğun gəlmir', submitted_at: ago(480), reviewed_at: ago(470), reviewed_by: 'Nigar Əliyeva' },
];

export const listings: Listing[] = [
  { id: 'l1', seller_id: 'u6', title: 'iPhone 15 Pro 256GB, Natural Titanium', category: 'tech', subcategory: 'Telefonlar', brand: 'Apple', condition: 'like_new', imei: '356789104523871', price: 1290, photo_hue: 30, status: 'active', moderation: 'pending', flags: ['Qiymət bazardan 38% aşağıdır', 'IMEI: kilidli (iCloud)'], created_at: ago(4) },
  { id: 'l2', seller_id: 'u1', title: 'Zara oversize trençkot, M', category: 'clothing', subcategory: 'Üst geyim', brand: 'Zara', condition: 'like_new', price: 85, photo_hue: 40, status: 'active', moderation: 'approved', flags: [], created_at: ago(30) },
  { id: 'l3', seller_id: 'u10', title: 'Louis Vuitton Neverfull çanta — orijinal', category: 'clothing', subcategory: 'Çantalar', brand: 'Louis Vuitton', condition: 'good', price: 180, photo_hue: 25, status: 'active', moderation: 'pending', flags: ['Brend saxta ola bilər (qiymət 92% aşağı)', 'Satıcı bloklanıb'], created_at: ago(22) },
  { id: 'l4', seller_id: 'u2', title: 'MacBook Air M3 13", 16/512', category: 'tech', subcategory: 'Noutbuklar', brand: 'Apple', condition: 'like_new', price: 1850, photo_hue: 210, status: 'active', moderation: 'approved', flags: [], created_at: ago(50) },
  { id: 'l5', seller_id: 'u6', title: 'Samsung Galaxy S24 Ultra 512GB', category: 'tech', subcategory: 'Telefonlar', brand: 'Samsung', condition: 'good', imei: '490154203237518', price: 1450, photo_hue: 260, status: 'active', moderation: 'pending', flags: ['IMEI modeli uyğun gəlmir (S23 tapıldı)'], created_at: ago(6) },
  { id: 'l6', seller_id: 'u1', title: 'Massimo Dutti ipək köynək, S', category: 'clothing', subcategory: 'Köynəklər', brand: 'Massimo Dutti', condition: 'new', price: 60, photo_hue: 340, status: 'sold', moderation: 'approved', flags: [], created_at: ago(90) },
  { id: 'l7', seller_id: 'u2', title: 'AirPods Pro 2 (USB-C)', category: 'tech', subcategory: 'Aksesuarlar', brand: 'Apple', condition: 'new', price: 320, photo_hue: 190, status: 'active', moderation: 'pending', flags: ['Təsvirdə qadağan söz: "replika"'], created_at: ago(2) },
  { id: 'l8', seller_id: 'u1', title: 'Mango dəri gödəkçə, M', category: 'clothing', subcategory: 'Üst geyim', brand: 'Mango', condition: 'good', price: 110, photo_hue: 15, status: 'reserved', moderation: 'approved', flags: [], created_at: ago(70) },
];

export const orders: Order[] = [
  { id: 'VT-10482', listing_id: 'l6', buyer_id: 'u5', seller_id: 'u1', amount: 60, commission: 3, seller_payout: 57, courier: 'Vitrin kuryer', status: 'completed', created_at: ago(80), updated_at: ago(60) },
  { id: 'VT-10491', listing_id: 'l8', buyer_id: 'u9', seller_id: 'u1', amount: 110, commission: 5.5, seller_payout: 104.5, courier: 'Vitrin kuryer', status: 'shipped', created_at: ago(20), updated_at: ago(10) },
  { id: 'VT-10495', listing_id: 'l4', buyer_id: 'u5', seller_id: 'u2', amount: 1850, commission: 92.5, seller_payout: 1757.5, courier: 'Vitrin kuryer', status: 'disputed', created_at: ago(70), updated_at: ago(12) },
  { id: 'VT-10497', listing_id: 'l3', buyer_id: 'u9', seller_id: 'u10', amount: 180, commission: 9, seller_payout: 171, courier: 'Vitrin kuryer', status: 'disputed', created_at: ago(40), updated_at: ago(18) },
  { id: 'VT-10501', listing_id: 'l2', buyer_id: 'u3', seller_id: 'u1', amount: 85, commission: 4.25, seller_payout: 80.75, courier: 'Özü götürür', status: 'paid_escrow', created_at: ago(3), updated_at: ago(3) },
  { id: 'VT-10502', listing_id: 'l7', buyer_id: 'u4', seller_id: 'u2', amount: 320, commission: 16, seller_payout: 304, courier: 'Vitrin kuryer', status: 'delivered', created_at: ago(28), updated_at: ago(5) },
];

export const disputes: Dispute[] = [
  { id: 'd1', order_id: 'VT-10495', opened_by: 'u5', reason: 'not_as_described', message: 'Batareya sağlamlığı elanda 98% yazılıb, amma 84%-dir. Ekranın küncündə cızıq var.', seller_reply: 'Göndərməzdən əvvəl 98% idi, video çəkmişəm.', evidence_count: 4, status: 'open', opened_at: ago(12) },
  { id: 'd2', order_id: 'VT-10497', opened_by: 'u9', reason: 'fake', message: 'Çanta saxtadır, seriya kodu yoxdur, tikişlər əyridir.', evidence_count: 6, status: 'open', opened_at: ago(18) },
];

export const imeiChecks: ImeiCheck[] = [
  { id: 'i1', listing_id: 'l1', imei: '356789104523871', model_claimed: 'iPhone 15 Pro', model_found: 'iPhone 15 Pro', result: 'icloud_locked', source: 'IMEI.info API', checked_at: ago(4) },
  { id: 'i2', listing_id: 'l5', imei: '490154203237518', model_claimed: 'Galaxy S24 Ultra', model_found: 'Galaxy S23', result: 'mismatch', source: 'IMEI.info API', checked_at: ago(6) },
  { id: 'i3', listing_id: 'l4', imei: '353912110987654', model_claimed: 'MacBook Air M3', model_found: 'MacBook Air M3', result: 'clean', source: 'Apple GSX (seriya)', checked_at: ago(50) },
  { id: 'i4', listing_id: 'l7', imei: '351234567890123', model_claimed: 'AirPods Pro 2', model_found: 'AirPods Pro 2', result: 'clean', source: 'Apple GSX (seriya)', checked_at: ago(2) },
  { id: 'i5', listing_id: 'l1', imei: '352099001761481', model_claimed: 'iPhone 14', result: 'blacklisted', source: 'GSMA Device Check', checked_at: ago(160) },
];

export const reports: Report[] = [
  { id: 'r1', target_type: 'listing', target_id: 'l3', reporter_id: 'u5', reason: 'Saxta məhsul', details: 'Eyni şəkillər Trendyol-da replika kimi satılır.', status: 'open', created_at: ago(20) },
  { id: 'r2', target_type: 'user', target_id: 'u6', reporter_id: 'u9', reason: 'Platformadan kənar ödəniş istəyir', details: 'Çatda kartına birbaşa köçürmə istədi, escrow-dan imtina etdi.', status: 'open', created_at: ago(9) },
  { id: 'r3', target_type: 'message', target_id: 'msg-8812', reporter_id: 'u3', reason: 'Təhqir', details: 'Qiymət soruşduqdan sonra təhqiramiz mesaj yazdı.', status: 'open', created_at: ago(4) },
  { id: 'r4', target_type: 'listing', target_id: 'l7', reporter_id: 'u1', reason: 'Qadağan məhsul', details: 'Təsvirdə "replika" yazılıb.', status: 'open', created_at: ago(1) },
  { id: 'r5', target_type: 'user', target_id: 'u10', reporter_id: 'u2', reason: 'Saxtakarlıq', details: 'Saxta iPhone satıb.', status: 'actioned', created_at: ago(30), resolved_at: ago(20) },
];

export const categories: Category[] = [
  { id: 'c1', parent_id: null, name: 'Geyim', slug: 'clothing', active: true, requires_imei: false, sort: 1, listing_count: 412 },
  { id: 'c1a', parent_id: 'c1', name: 'Üst geyim', slug: 'outerwear', active: true, requires_imei: false, sort: 1, listing_count: 96 },
  { id: 'c1b', parent_id: 'c1', name: 'Köynəklər', slug: 'shirts', active: true, requires_imei: false, sort: 2, listing_count: 140 },
  { id: 'c1c', parent_id: 'c1', name: 'Çantalar', slug: 'bags', active: true, requires_imei: false, sort: 3, listing_count: 71 },
  { id: 'c1d', parent_id: 'c1', name: 'Ayaqqabı', slug: 'shoes', active: true, requires_imei: false, sort: 4, listing_count: 105 },
  { id: 'c2', parent_id: null, name: 'Texnika', slug: 'tech', active: true, requires_imei: false, sort: 2, listing_count: 238 },
  { id: 'c2a', parent_id: 'c2', name: 'Telefonlar', slug: 'phones', active: true, requires_imei: true, sort: 1, listing_count: 161 },
  { id: 'c2b', parent_id: 'c2', name: 'Noutbuklar', slug: 'laptops', active: true, requires_imei: false, sort: 2, listing_count: 39 },
  { id: 'c2c', parent_id: 'c2', name: 'Aksesuarlar', slug: 'accessories', active: true, requires_imei: false, sort: 3, listing_count: 38 },
  { id: 'c3', parent_id: null, name: 'Handmade', slug: 'handmade', active: false, requires_imei: false, sort: 3, listing_count: 0 },
];

export const audit: AuditEntry[] = [
  { id: 'a1', admin_id: 'adm-2', admin_name: 'Nigar Əliyeva', action: 'KYC rədd edildi', target: '@orxan.b', note: 'Selfie vəsiqədəki şəxslə uyğun gəlmir', at: ago(470) },
  { id: 'a2', admin_id: 'adm-1', admin_name: 'Leyla Məmmədzadə', action: 'İstifadəçi bloklandı', target: '@kamran.deals', note: 'Saxta iPhone satışı (2 təsdiqlənmiş şikayət)', at: ago(20) },
];

/** Son 14 günün sifariş sayı və dövriyyəsi (statistika qrafiki üçün) */
export const dailyStats = Array.from({ length: 14 }, (_, i) => {
  const d = new Date(now - (13 - i) * 86400_000);
  const orders = [6, 8, 7, 11, 9, 14, 12, 10, 15, 18, 16, 21, 19, 24][i];
  return { date: d.toISOString().slice(0, 10), orders, gmv: orders * [92, 110, 88, 130, 101, 140, 120][i % 7] };
});
