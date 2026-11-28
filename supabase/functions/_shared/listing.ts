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
