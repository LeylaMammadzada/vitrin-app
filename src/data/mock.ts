/**
 * Mock data + UI tipləri. Ekranlar datanı birbaşa buradan yox, services/ qatından alır
 * (services/listings.ts və s.): Supabase qoşulubsa real baza, yoxsa bu mock.
 */

export type SectionSlug = 'second-hand' | 'mall' | 'handmade' | 'bloggers';

export type Product = {
  id: string;
  title: string;
  price: number;
  seller: string;
  sellerVerified: boolean;
  section: SectionSlug;
  category: string;
  tint: [string, string];
  isNew?: boolean;
  imeiChecked?: boolean;
  /** Detal səhifəsi üçün əlavə sahələr */
  kind?: 'tech' | 'clothing' | 'other';
  description?: string;
  condition?: string;
  size?: string;
  material?: string;
  wornTimes?: number;
  retailPrice?: number;
  photos?: number;
  district?: string;
  /** Real rejim: Storage-dakı şəkillərin public URL-ləri (yoxdursa tint yer tutucusu) */
  photoUrls?: string[];
  sellerId?: string;
  sellerName?: string;
  sellerAvatar?: string;
  isBlogger?: boolean;
  status?: 'draft' | 'active' | 'reserved' | 'sold' | 'archived';
  brand?: string;
  color?: string;
  createdAt?: string;
  views?: number;
  /** Telefon: batareya sağlamlığı, % */
  batteryHealth?: number;
  /** Instagram-dan idxal olunubsa */
  importSource?: 'instagram';
  isShop?: boolean;
  /** Mağaza məhsulu: ölçü/rəng variantları və stok */
  variants?: { size?: string; color?: string; stock: number }[];
  stock?: number;
  isStocked?: boolean;
};

export type Seller = {
  id?: string;
  handle: string;
  name: string;
  verified: boolean;
  blogger?: boolean;
  instagram?: string;
  followers?: string;
  bio?: string;
  sales: number;
  rating: number;
  replyTime: string;
  district: string;
  tint: [string, string];
  reviewCount?: number;
  followerCount?: number;
  avatarUrl?: string;
  isShop?: boolean;
  bannerUrl?: string;
  shopCategories?: string[];
};

export type Blogger = { id: string; handle: string; name?: string; followers: string; tint: [string, string]; avatarUrl?: string };

export const sections: { slug: SectionSlug; title: string; subtitle: string; bg: string; icon: 'tag' | 'store' | 'hand' | 'star' }[] = [
  { slug: 'second-hand', title: '2-ci əl', subtitle: 'Yoxlanılmış ikinci əl', bg: '#E6EEEA', icon: 'tag' },
  { slug: 'mall', title: 'Mağazalar', subtitle: 'Yerli butiklər · yeni', bg: '#F3EBDD', icon: 'store' },
  { slug: 'handmade', title: 'Handmade', subtitle: 'Bakı ustalarından', bg: '#F2E7E3', icon: 'hand' },
  { slug: 'bloggers', title: 'Bloggerlər', subtitle: 'Blogger qarderobları', bg: '#ECE8E1', icon: 'star' },
];

export const categories = ['Hamısı', 'Qadın', 'Kişi', 'Uşaq', 'Ev', 'Texnika'] as const;

export const T = {
  sand: ['#E9D3B5', '#F3ECE3'] as [string, string],
  sage: ['#B9D3C4', '#EEF2EE'] as [string, string],
  rose: ['#E8C3C6', '#F6EDEC'] as [string, string],
  sky: ['#B7C3DD', '#EEEFF3'] as [string, string],
  stone: ['#D6CFC6', '#F2EFEA'] as [string, string],
};

export const bloggers: Blogger[] = [
  { id: 'b1', handle: 'aysel.style', followers: '48K', tint: T.sand },
  { id: 'b2', handle: 'nigar.wear', followers: '32K', tint: T.sage },
  { id: 'b3', handle: 'leman.closet', followers: '27K', tint: T.rose },
  { id: 'b4', handle: 'farid.tech', followers: '61K', tint: T.sky },
  { id: 'b5', handle: 'sona.vintage', followers: '19K', tint: T.stone },
];

export const products: Product[] = [
  { id: 'p1', title: 'iPhone 15 Pro, 256 GB, Natural Titanium', price: 1850, seller: 'farid.tech', sellerVerified: true, section: 'second-hand', category: 'Texnika', tint: T.sky, imeiChecked: true, kind: 'tech', condition: 'Əla', photos: 5, district: 'Nərimanov', description: 'Az istifadə olunub, cızıq yoxdur. Qutu, kabel və çek var. Batareya 91%.' },
  { id: 'p2', title: 'Kətan pencək, bej, M', price: 95, seller: 'aysel.style', sellerVerified: true, section: 'bloggers', category: 'Qadın', tint: T.sand, kind: 'clothing', size: 'M', condition: 'Əla', material: 'Kətan', wornTimes: 2, retailPrice: 230, photos: 4, district: 'Yasamal', description: 'Yay üçün yüngül pencək. İki dəfə geyinilib, kimyəvi təmizləmədən keçib.' },
  { id: 'p3', title: 'Massimo Dutti köynək', price: 45, seller: 'nigar.wear', sellerVerified: true, section: 'bloggers', category: 'Qadın', tint: T.sage, kind: 'clothing', size: 'S', condition: 'Çox yaxşı', material: 'Pambıq', wornTimes: 4, retailPrice: 90 },
  { id: 'p4', title: 'Samsung Galaxy S24', price: 1290, seller: 'Kamran M.', sellerVerified: true, section: 'second-hand', category: 'Texnika', tint: T.stone, imeiChecked: true, kind: 'tech', condition: 'Yaxşı', district: 'Xətai' },
  { id: 'p5', title: 'Əl işi keramika vaza', price: 60, seller: 'Gil Studio', sellerVerified: true, section: 'handmade', category: 'Ev', tint: T.rose },
  { id: 'p6', title: 'Mango ipək don', price: 89, seller: 'leman.closet', sellerVerified: true, section: 'bloggers', category: 'Qadın', tint: T.rose, kind: 'clothing', size: 'S', condition: 'Əla', material: 'İpək', wornTimes: 1, retailPrice: 210 },
  { id: 'p7', title: 'AirPods Pro 2', price: 320, seller: 'Rəsmi mağaza', sellerVerified: true, section: 'mall', category: 'Texnika', tint: T.sky, isNew: true },
  { id: 'p8', title: 'Kətan yataq dəsti', price: 140, seller: 'Ev Mall', sellerVerified: true, section: 'mall', category: 'Ev', tint: T.sand, isNew: true },
  { id: 'p9', title: 'Toxunma uşaq kardiqanı', price: 35, seller: 'Nənə əli', sellerVerified: false, section: 'handmade', category: 'Uşaq', tint: T.sage },
  { id: 'p10', title: 'Levi’s 501 cins, 32', price: 55, seller: 'Orxan Ə.', sellerVerified: true, section: 'second-hand', category: 'Kişi', tint: T.stone, kind: 'clothing', size: '32', condition: 'Yaxşı', material: 'Cins' },
];

export const sellers: Seller[] = [
  { handle: 'aysel.style', name: 'Aysel Məmmədova', verified: true, blogger: true, instagram: '@aysel.style', followers: '128K', bio: 'Qarderobumdan seçilmiş, az geyinilmiş parçalar. Hər məhsulu özüm yoxlayıram.', sales: 342, rating: 4.9, replyTime: '~1 saat', district: 'Yasamal', tint: T.sand },
  { handle: 'nigar.wear', name: 'Nigar Həsənova', verified: true, blogger: true, instagram: '@nigar.wear', followers: '32K', bio: 'Minimalist qarderob, klassik parçalar.', sales: 118, rating: 4.8, replyTime: '~2 saat', district: 'Səbail', tint: T.sage },
  { handle: 'leman.closet', name: 'Ləman Quliyeva', verified: true, blogger: true, instagram: '@leman.closet', followers: '27K', bio: 'Axşam geyimləri və aksesuarlar.', sales: 64, rating: 4.9, replyTime: '~3 saat', district: 'Nəsimi', tint: T.rose },
  { handle: 'farid.tech', name: 'Fərid Əliyev', verified: true, blogger: true, instagram: '@farid.tech', followers: '61K', bio: 'Test etdiyim texnikanı satıram. Hər cihaz IMEI yoxlamasından keçir.', sales: 57, rating: 4.8, replyTime: '~30 dəq', district: 'Nərimanov', tint: T.sky },
  { handle: 'sona.vintage', name: 'Sona Rəhimova', verified: true, blogger: true, instagram: '@sona.vintage', followers: '19K', bio: 'Vintaj tapıntılar.', sales: 41, rating: 4.7, replyTime: '~4 saat', district: 'Xətai', tint: T.stone },
];

export const findSeller = (handle: string) => sellers.find((x) => x.handle === handle);

/** Sınaq IMEI hesabatı */
export const imeiReport = {
  date: '28.11.2026',
  checks: ['Oğurluq bazası təmiz', 'iCloud bloku yoxdur', 'Batareya 91%', 'Orijinal hissələr'],
};

/** Taksit: faizsiz, 12 ay (bank tərəfdaşı seçiləndən sonra dəqiqləşəcək) */
export const installment = (price: number, months = 12) => Math.ceil(price / months);

export const DELIVERY_FEE = 7;

/** Platforma komissiyası, % (satıcıdan tutulur, alıcı əlavə ödəmir). Real dəyər: app_config.commission_pct */
export const COMMISSION_PCT = 5;
/** Komissiya məbləği (qəpiyə yuvarlaq) */
export const commissionOf = (price: number, pct = COMMISSION_PCT) => Math.round(price * pct) / 100;
/** Satıcıya çatacaq məbləğ = qiymət − komissiya */
export const sellerNet = (price: number, pct = COMMISSION_PCT) => Math.max(0, Math.round((price - commissionOf(price, pct)) * 100) / 100);

/** 1850 → "1 850 ₼", 47.5 → "47,50 ₼" (qəpik yalnız varsa) */
export const formatPrice = (azn: number) => {
  const cents = Math.round(azn * 100);
  const int = Math.trunc(Math.abs(cents) / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const frac = Math.abs(cents) % 100;
  return `${cents < 0 ? '−' : ''}${int}${frac ? `,${String(frac).padStart(2, '0')}` : ''} ₼`;
};
