/**
 * AI elan cavabının forması. App tərəfində eyni tip: src/services/listingAi.ts (AiListing).
 * Birini dəyişəndə digərini də dəyişin.
 */
export const CONDITIONS = ['Yeni', 'Əla', 'Çox yaxşı', 'Yaxşı'] as const;

/** Claude structured outputs üçün JSON Schema (cavab bu sxemə tam uyğun gəlir) */
export const LISTING_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'kind', 'title', 'category', 'brand', 'model', 'color', 'sizeOrSpec', 'condition',
    'description', 'priceMin', 'priceMax', 'priceSuggested', 'confidence', 'warnings',
  ],
  properties: {
    kind: { type: 'string', enum: ['tech', 'clothing', 'other'] },
    title: { type: 'string', description: 'Qısa elan başlığı, 70 simvoldan az. Məs: "iPhone 15 Pro, 256 GB, Natural Titanium"' },
    category: { type: 'string', description: 'İki səviyyə, "›" ilə: "Telefonlar › Apple", "Qadın › Pencəklər", "Ev › Dekor"' },
    brand: { type: 'string', description: 'Marka; görünmürsə boş sətir' },
    model: { type: 'string', description: 'Model; bilinmirsə boş sətir' },
    color: { type: 'string', description: 'Rəng, Azərbaycan dilində' },
    sizeOrSpec: { type: 'string', description: 'Geyimdə ölçü (S, M, 38), texnikada yaddaş (256 GB); bilinmirsə boş' },
    condition: { type: 'string', enum: [...CONDITIONS] },
    description: { type: 'string', description: '2–4 cümlə, Azərbaycan dilində, yalnız şəkildə görünən faktlar' },
    priceMin: { type: 'integer', description: 'Bakı ikinci əl bazarında təxmini minimum, AZN' },
    priceMax: { type: 'integer', description: 'Təxmini maksimum, AZN' },
    priceSuggested: { type: 'integer', description: 'Tövsiyə olunan qiymət, AZN' },
    confidence: { type: 'number', description: '0 ilə 1 arası: tanımaya nə qədər əminsən' },
    warnings: {
      type: 'array',
      items: { type: 'string' },
      description: 'Satıcıya qısa xəbərdarlıqlar Azərbaycan dilində: bulanıq şəkil, etiket görünmür, saxta ola bilər və s.',
    },
  },
} as const;

export type ListingKind = 'tech' | 'clothing' | 'other';

/** AI cavabı (LISTING_SCHEMA) */
export type AiListingOut = {
  kind: ListingKind; title: string; category: string; brand: string; model: string; color: string; sizeOrSpec: string;
  condition: (typeof CONDITIONS)[number]; description: string; priceMin: number; priceMax: number; priceSuggested: number;
  confidence: number; warnings: string[];
};

const CONDITION_DB: Record<string, 'new' | 'like_new' | 'good' | 'fair'> = { 'Yeni': 'new', 'Əla': 'like_new', 'Çox yaxşı': 'good', 'Yaxşı': 'fair' };
const DEPARTMENTS = ['Qadın', 'Kişi', 'Uşaq', 'Ev', 'Texnika'];

/** Caption-da "120 azn", "120₼", "qiymət: 120" → 120 (yoxdursa null) */
export function priceFromCaption(caption: string): number | null {
  const m = caption.match(/(\d{1,5})\s*(?:azn|₼|manat|man\b)/i) ?? caption.match(/qiym[əe]t\w*\s*[:\-]?\s*(\d{1,5})/i);
  const n = m ? Number(m[1]) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * AI cavabı → listings sətri (qaralama). App-dakı splitCategory() ilə eyni qayda.
 * Qiymət: caption-dakı qiymət, yoxdursa AI tövsiyəsi. Qaralama satıcı qiyməti təsdiqləyənə qədər dərc olunmur.
 */
export function aiToListingRow(l: AiListingOut, caption = '') {
  const parts = l.category.split(/›|>|\//).map((s) => s.trim()).filter(Boolean);
  const top = DEPARTMENTS.find((d) => d.toLowerCase() === parts[0]?.toLowerCase());
  const department = l.kind === 'tech' ? 'Texnika' : top ?? (l.kind === 'other' ? 'Ev' : 'Qadın');
  const sub = l.kind === 'tech' ? (top === 'Texnika' ? parts[1] : parts[0]) : (top ? parts[1] : parts[0]);
  const phone = l.kind === 'tech' && /telefon|phone|iphone|galaxy/i.test(`${sub} ${l.title}`);
  return {
    title: l.title.slice(0, 120),
    description: l.description || null,
    category: l.kind,
    subcategory: phone ? 'Telefonlar' : sub ?? null,
    brand: l.brand || null,
    color: l.color || null,
    size: l.sizeOrSpec || null,
    condition: CONDITION_DB[l.condition] ?? 'good',
    price: priceFromCaption(caption) ?? Math.max(1, l.priceSuggested || 1),
    section: 'bloggers',
    department,
  };
}
