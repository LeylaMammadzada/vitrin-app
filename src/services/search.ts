/**
 * Axtarış normallaşdırması: "ayfon" = "iphone" = "айфон", "köynək" = "koynek".
 * Bazadakı public.search_normalize() (migrations/20261129110000_trust_growth.sql) ilə EYNİ qayda.
 * Birini dəyişsəniz, digərini də dəyişin (src/__tests__/search.test.ts hər ikisinin nümunələrini yoxlayır).
 */
const CYR_MULTI: [string, string][] = [
  ['щ', 'sh'], ['ш', 'sh'], ['ч', 'ch'], ['ж', 'zh'], ['ц', 'ts'], ['ю', 'yu'], ['я', 'ya'], ['ё', 'yo'], ['х', 'kh'],
];
const CYR_FROM = 'абвгдезийклмнопрстуфыэъь';
const CYR_TO = 'abvgdeziyklmnoprstufie';
const AZ_FROM = 'əıöüşçğ';
const AZ_TO = 'eiouscg';

const SYNONYMS: [RegExp, string][] = [
  [/\b(ayfon|aifon|ayfoun|ifon|iphon)\b/g, 'iphone'],
  [/\b(samsunq|samsunk|samsng)\b/g, 'samsung'],
  [/\b(ksiaomi|ksiomi|syaomi|siaomi|xiomi)\b/g, 'xiaomi'],
  [/\b(eyrpods|eirpods|airpod)\b/g, 'airpods'],
  [/\b(makbuk|macbuk|makbook)\b/g, 'macbook'],
  [/\b(ayped|aipad)\b/g, 'ipad'],
  [/\b(qalaksi|galaksi|galaxi)\b/g, 'galaxy'],
  [/\b(pleystesn|pleisteysn)\b/g, 'playstation'],
  [/\b(zaira)\b/g, 'zara'],
  [/\b(nayk|naik)\b/g, 'nike'],
  [/\b(adidaz)\b/g, 'adidas'],
];

/** translate(): SQL-dəki kimi — `to`-da qarşılığı olmayan hərf silinir */
function translate(s: string, from: string, to: string) {
  let out = '';
  for (const ch of s) {
    const i = from.indexOf(ch);
    out += i < 0 ? ch : (to[i] ?? '');
  }
  return out;
}

export function normalizeSearch(input: string): string {
  // SQL lower() 'İ'-ni 'i' edir; JS 'i̇' (nöqtəli) verir — əvvəlcə əvəz edirik
  let s = (input ?? '').replace(/İ/g, 'i').replace(/I/g, 'i').toLowerCase();
  for (const [a, b] of CYR_MULTI) s = s.split(a).join(b);
  s = translate(s, CYR_FROM, CYR_TO);
  s = translate(s, AZ_FROM, AZ_TO);
  s = s.split('sh').join('s').split('ch').join('c').split('zh').join('j').split('kh').join('x');
  s = s.replace(/[^a-z0-9]+/g, ' ');
  for (const [re, to] of SYNONYMS) s = s.replace(re, to);
  return s.replace(/\s+/g, ' ').trim();
}

/** Axtarış sözləri (hər biri ayrıca AND ilə) */
export const searchTokens = (q: string) => normalizeSearch(q).split(' ').filter(Boolean).slice(0, 6);
