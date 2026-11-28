/** Sprint 1 üçün mock data. Backend (Supabase) qoşulanda services/ qatına köçəcək. */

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
};

export type Blogger = { id: string; handle: string; followers: string; tint: [string, string] };

export const sections: { slug: SectionSlug; title: string; subtitle: string; bg: string; icon: 'tag' | 'store' | 'hand' | 'star' }[] = [
  { slug: 'second-hand', title: '2-ci əl', subtitle: 'Yoxlanılmış ikinci əl', bg: '#E3F1EC', icon: 'tag' },
  { slug: 'mall', title: 'Yeni · Mall', subtitle: 'Rəsmi mağazalar', bg: '#F5EDE0', icon: 'store' },
  { slug: 'handmade', title: 'Handmade', subtitle: 'Bakı ustalarından', bg: '#F6E6E6', icon: 'hand' },
  { slug: 'bloggers', title: 'Bloggerlər', subtitle: 'Blogger qarderobları', bg: '#E8EAF5', icon: 'star' },
];

export const categories = ['Hamısı', 'Qadın', 'Kişi', 'Uşaq', 'Ev', 'Texnika'] as const;

const T = {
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
  { id: 'p1', title: 'iPhone 15 Pro, 256 GB', price: 1850, seller: 'farid.tech', sellerVerified: true, section: 'second-hand', category: 'Texnika', tint: T.sky, imeiChecked: true },
  { id: 'p2', title: 'Zara trençkot, M', price: 75, seller: 'aysel.style', sellerVerified: true, section: 'bloggers', category: 'Qadın', tint: T.sand },
  { id: 'p3', title: 'Massimo Dutti köynək', price: 45, seller: 'nigar.wear', sellerVerified: true, section: 'bloggers', category: 'Qadın', tint: T.sage },
  { id: 'p4', title: 'Samsung Galaxy S24', price: 1290, seller: 'Kamran M.', sellerVerified: true, section: 'second-hand', category: 'Texnika', tint: T.stone, imeiChecked: true },
  { id: 'p5', title: 'Əl işi keramika vaza', price: 60, seller: 'Gil Studio', sellerVerified: true, section: 'handmade', category: 'Ev', tint: T.rose },
  { id: 'p6', title: 'Mango ipək don', price: 89, seller: 'leman.closet', sellerVerified: true, section: 'bloggers', category: 'Qadın', tint: T.rose },
  { id: 'p7', title: 'AirPods Pro 2', price: 320, seller: 'Rəsmi mağaza', sellerVerified: true, section: 'mall', category: 'Texnika', tint: T.sky, isNew: true },
  { id: 'p8', title: 'Kətan yataq dəsti', price: 140, seller: 'Ev Mall', sellerVerified: true, section: 'mall', category: 'Ev', tint: T.sand, isNew: true },
  { id: 'p9', title: 'Toxunma uşaq kardiqanı', price: 35, seller: 'Nənə əli', sellerVerified: false, section: 'handmade', category: 'Uşaq', tint: T.sage },
  { id: 'p10', title: 'Levi’s 501 cins, 32', price: 55, seller: 'Orxan Ə.', sellerVerified: true, section: 'second-hand', category: 'Kişi', tint: T.stone },
];

export const formatPrice = (azn: number) => `${azn.toLocaleString('az-AZ').replace(/,/g, ' ')} ₼`;
