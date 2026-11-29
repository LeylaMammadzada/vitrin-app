/**
 * Vitrin i18n: Azərbaycan (mənbə), English, Русский.
 *
 * Açar = Azərbaycan mətni. Ekranlarda mətn olduğu kimi yazılır; `<Text>` komponenti onu avtomatik tərcümə edir.
 * Prop-lar (placeholder, başlıq, Alert) üçün `t('…')` çağırın. Şablon: `t('{0} elan', n)`.
 * Kodda `${n} elan` kimi şablon sətirləri də işləyir: lüğətdəki "{0} elan" açarı ilə uyğunlaşdırılır.
 *
 * Dil: ilk açılışda telefonun dili (az/en/ru, başqa dil → az), seçim AsyncStorage-də saxlanılır.
 * Yeni mətn əlavə edəndə: node scripts/i18n-extract.mjs → scripts/i18n/translations.tsv-ə tərcümə → node scripts/i18n-build.mjs
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { en, ru } from './dict';

export type Locale = 'az' | 'en' | 'ru';
export const LOCALES: { code: Locale; label: string; native: string }[] = [
  { code: 'az', label: 'Azərbaycan', native: 'Azərbaycanca' },
  { code: 'en', label: 'English', native: 'English' },
  { code: 'ru', label: 'Русский', native: 'Русский' },
];
const STORAGE_KEY = 'vitrin.locale';
const DICTS: Record<Locale, Record<string, string> | null> = { az: null, en, ru };

let current: Locale = deviceLocale();
let chosen = false;
const listeners = new Set<() => void>();
const cache: Record<Locale, Map<string, string>> = { az: new Map(), en: new Map(), ru: new Map() };

/** Telefonun dili (expo-localization; test mühitində və ya xəta olanda az) */
export function deviceLocale(): Locale {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const loc = require('expo-localization') as typeof import('expo-localization');
    for (const l of loc.getLocales()) {
      const c = (l.languageCode ?? '').toLowerCase();
      if (c === 'az' || c === 'en' || c === 'ru') return c;
    }
  } catch { /* yoxdur */ }
  return 'az';
}

export function getLocale(): Locale { return current; }
export function hasChosenLocale(): boolean { return chosen; }

/** Saxlanmış seçimi oxuyur. Root layout-da bir dəfə çağırılır. */
export async function initLocale(): Promise<void> {
  try {
    const v = await AsyncStorage.getItem(STORAGE_KEY);
    if (v === 'az' || v === 'en' || v === 'ru') { current = v; chosen = true; emit(); }
  } catch { /* yaddaş əlçatan deyil */ }
}

export async function setLocale(l: Locale): Promise<void> {
  current = l; chosen = true; emit();
  try { await AsyncStorage.setItem(STORAGE_KEY, l); } catch { /* yaddaş əlçatan deyil */ }
}

function emit() { listeners.forEach((f) => f()); }
function subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; }

/** Dil dəyişəndə komponenti yenidən çəkir */
export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, getLocale, getLocale);
}

// ---------- Tərcümə mühərriki ----------
type Tpl = { re: RegExp; key: string };
const templates: Record<Locale, Tpl[] | null> = { az: null, en: null, ru: null };
function esc(s: string) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function tplFor(l: Locale): Tpl[] {
  const d = DICTS[l];
  if (!d) return [];
  if (!templates[l]) {
    templates[l] = Object.keys(d).filter((k) => /\{\d\}/.test(k)).map((key) => ({
      key, re: new RegExp('^' + key.split(/\{\d\}/).map(esc).join('(.+?)') + '$'),
    }));
  }
  return templates[l]!;
}
function fill(s: string, args: unknown[]) {
  return s.replace(/\{(\d)\}/g, (_, i) => String(args[Number(i)] ?? ''));
}

/** Bir sətiri cari dilə çevirir (tapılmasa olduğu kimi qaytarır, kənar boşluqlar saxlanılır). */
export function translate(s: string, l: Locale = current): string {
  const d = DICTS[l];
  if (!d || !s) return s;
  const hit = cache[l].get(s);
  if (hit !== undefined) return hit;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s)!;
  const core = m[2].replace(/\s+/g, ' ');
  let out: string | undefined = d[core];
  if (out === undefined && /\p{L}/u.test(core)) {
    for (const t of tplFor(l)) {
      const mm = t.re.exec(core);
      if (mm) { out = fill(d[t.key], mm.slice(1).map((x) => translate(x, l))); break; }
    }
  }
  const res = out === undefined ? s : m[1] + out + m[3];
  if (cache[l].size < 5000) cache[l].set(s, res);
  return res;
}

/** `t('Sifariş {0}', number)` — prop-lar, Alert və s. üçün */
export function t(az: string, ...args: unknown[]): string {
  const d = DICTS[current];
  const k = az.replace(/\s+/g, ' ').trim();
  return fill(d?.[k] ?? (args.length ? az : translate(az)), args);
}

/** `<Text>` uşaqlarını tərcümə edir (sətirlər və sətir massivləri) */
export function translateChildren<T>(children: T): T {
  if (current === 'az') return children;
  if (typeof children === 'string') return translate(children) as T;
  if (Array.isArray(children)) {
    // Hamısı sətir/rəqəmdirsə, birləşdirib bir şablon kimi tərcümə et ("3", " elan" → "3 listings")
    if (children.every((c) => typeof c === 'string' || typeof c === 'number')) {
      const joined = children.join('');
      const tr = translate(joined);
      if (tr !== joined) return tr as T;
    }
    return children.map((c) => (typeof c === 'string' ? translate(c) : c)) as T;
  }
  return children;
}

/** Tarix/rəqəm formatı üçün BCP-47 kodu */
export function intlLocale(l: Locale = current) { return l === 'az' ? 'az-Latn-AZ' : l === 'ru' ? 'ru-RU' : 'en-GB'; }
