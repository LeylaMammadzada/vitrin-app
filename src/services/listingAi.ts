/**
 * AI ilə elan doldurma (client tərəfi).
 *
 * Axın: app → Supabase Edge Function `listing-ai` → (Photoroom: fon + işıq) → (Claude: şəkildən məlumat).
 * API açarları (ANTHROPIC_API_KEY, PHOTOROOM_API_KEY) YALNIZ serverdə saxlanılır, app-da yoxdur.
 *
 * Backend hələ qoşulmayıbsa (EXPO_PUBLIC_SUPABASE_URL yoxdur, istifadəçi tokeni yoxdur,
 * və ya funksiya "not_configured" qaytarır) avtomatik mock nəticəyə keçir, axın dayanmır.
 *
 * Cavab forması server ilə eynidir: supabase/functions/_shared/listing.ts
 */
import type { StdPhoto } from './photos';

export type ListingKind = 'tech' | 'clothing' | 'other';
export const CONDITIONS = ['Yeni', 'Əla', 'Çox yaxşı', 'Yaxşı'] as const;
export type Condition = (typeof CONDITIONS)[number];

export type AiListing = {
  kind: ListingKind;
  title: string;
  /** "Telefonlar › Apple" formatında */
  category: string;
  brand: string;
  model: string;
  color: string;
  /** Geyim ölçüsü (M, 38…) və ya yaddaş (256 GB); bilinmirsə boş */
  sizeOrSpec: string;
  condition: Condition;
  description: string;
  priceMin: number;
  priceMax: number;
  priceSuggested: number;
  /** 0–1: AI nə qədər əmindir */
  confidence: number;
  /** Satıcıya xəbərdarlıqlar: "Etiket görünmür", "Şəkil bulanıqdır"… */
  warnings: string[];
};

export type AnalyzeResult = {
  listing: AiListing;
  /** Fonu təmizlənmiş şəkillər (Photoroom qoşulubsa), əks halda boş */
  processed: StdPhoto[];
  source: 'claude' | 'mock';
  background: 'photoroom' | 'none';
};

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Daxil olmuş istifadəçinin JWT tokeni. Supabase auth (PR #1) birləşəndən sonra
 * services/supabase.ts-də bir sətirlə qoşulur:
 *   setAccessTokenProvider(async () => (await supabase.auth.getSession()).data.session?.access_token ?? null)
 */
let getAccessToken: () => Promise<string | null> = async () => null;
export function setAccessTokenProvider(fn: () => Promise<string | null>) {
  getAccessToken = fn;
}

export const isListingAiConfigured = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export async function analyzeListing(photos: StdPhoto[], kindHint?: ListingKind): Promise<AnalyzeResult> {
  const token = isListingAiConfigured() ? await getAccessToken() : null;
  const withData = photos.filter((p) => p.base64);
  if (!token || withData.length === 0) return mockAnalyze(kindHint);

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/listing-ai`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY!,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        kindHint: kindHint ?? null,
        photos: withData.map((p) => ({ base64: p.base64, mediaType: 'image/jpeg' })),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      // not_configured: serverdə açar hələ yoxdur → mock. Digər xətalar da axını dayandırmır.
      console.warn('listing-ai', res.status, json?.error);
      return mockAnalyze(kindHint);
    }
    return {
      listing: json.listing as AiListing,
      processed: (json.photos ?? []).map((p: { base64: string }) => ({
        uri: `data:image/jpeg;base64,${p.base64}`,
        width: 1080,
        height: 1350,
        base64: p.base64,
      })),
      source: json.source?.ai === 'claude' ? 'claude' : 'mock',
      background: json.source?.background === 'photoroom' ? 'photoroom' : 'none',
    };
  } catch (e) {
    console.warn('listing-ai network', e);
    return mockAnalyze(kindHint);
  }
}

/** Backend yoxdursa: əvvəlki demo nəticələri */
const MOCKS: Record<ListingKind, AiListing> = {
  tech: {
    kind: 'tech', title: 'iPhone 15 Pro, 256 GB, Natural Titanium', category: 'Telefonlar › Apple',
    brand: 'Apple', model: 'iPhone 15 Pro', color: 'Natural Titanium', sizeOrSpec: '256 GB', condition: 'Əla',
    description: 'Az istifadə olunub, cızıq yoxdur. Qutu, kabel və çek var. Batareya 91%.',
    priceMin: 1750, priceMax: 1950, priceSuggested: 1850, confidence: 0.9, warnings: [],
  },
  clothing: {
    kind: 'clothing', title: 'Kətan pencək, bej, M', category: 'Qadın › Pencəklər',
    brand: '', model: '', color: 'Bej', sizeOrSpec: 'M', condition: 'Əla',
    description: 'Yay üçün yüngül kətan pencək. İki dəfə geyinilib.',
    priceMin: 80, priceMax: 120, priceSuggested: 95, confidence: 0.8, warnings: ['Etiket şəkli yoxdur: marka təsdiqlənmədi'],
  },
  other: {
    kind: 'other', title: 'Keramika vaza, əl işi', category: 'Ev › Dekor',
    brand: '', model: '', color: 'Ağ', sizeOrSpec: '', condition: 'Çox yaxşı',
    description: 'Əl işi, şirli keramika. Hündürlüyü 24 sm.',
    priceMin: 45, priceMax: 75, priceSuggested: 60, confidence: 0.7, warnings: [],
  },
};

export async function mockAnalyze(kindHint?: ListingKind): Promise<AnalyzeResult> {
  await new Promise((r) => setTimeout(r, 1800));
  return { listing: MOCKS[kindHint ?? 'clothing'], processed: [], source: 'mock', background: 'none' };
}
