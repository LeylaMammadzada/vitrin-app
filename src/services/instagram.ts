/**
 * Instagram idxalı (FR-2.8, US-07): blogger Business/Creator hesabını qoşur, postları seçir,
 * server hər postdan AI ilə elan qaralaması yaradır ("Dərcə hazır"). Qiymət təsdiqlənmədən dərc olunmur.
 * Açarlar (INSTAGRAM_APP_ID/SECRET) yoxdursa demo rejim: nümunə postlar + mock AI.
 */
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { callFunction } from './functions';
import { LIVE } from './db';

export type IgPost = { id: string; caption: string; thumb?: string; photos: number; permalink?: string; at?: string; imported: boolean };
export type IgStatus = { mode: 'live' | 'demo'; connected: boolean; username?: string | null };
export type IgImportResult = { id: string; listingId?: string; error?: string };

export async function instagramStatus(): Promise<IgStatus> {
  if (!LIVE) return { mode: 'demo', connected: true, username: 'aysel.style' };
  const r = await callFunction<{ configured: boolean; connected: boolean; username: string | null }>('instagram', { action: 'status' });
  if (!r.ok || !r.data.configured) return { mode: 'demo', connected: true, username: null };
  return { mode: 'live', connected: r.data.connected, username: r.data.username };
}

/** Instagram girişi: brauzer → ig-callback.html → vitrin://instagram?code=... */
export async function connectInstagram(): Promise<string> {
  const u = await callFunction<{ url: string }>('instagram', { action: 'auth_url' });
  if (!u.ok) throw new Error('Instagram qoşulması hələ aktiv deyil');
  const res = await WebBrowser.openAuthSessionAsync(u.data.url, Linking.createURL('/instagram'));
  if (res.type !== 'success') throw new Error('Qoşulma ləğv edildi');
  const code = Linking.parse(res.url).queryParams?.code;
  if (typeof code !== 'string') throw new Error('Instagram kod qaytarmadı');
  const ex = await callFunction<{ username: string }>('instagram', { action: 'exchange', code });
  if (!ex.ok) throw new Error('Instagram hesabı qoşulmadı. Hesab Business və ya Creator olmalıdır.');
  return ex.data.username;
}

export async function fetchInstagramPosts(): Promise<IgPost[]> {
  const r = await callFunction<{ posts: IgPost[] }>('instagram', { action: 'media' });
  if (!r.ok) throw new Error(r.error === 'not_connected' ? 'Instagram qoşulmayıb' : 'Postlar yüklənmədi');
  return r.data.posts;
}

export async function importInstagramPosts(ids: string[]): Promise<IgImportResult[]> {
  const r = await callFunction<{ results: IgImportResult[] }>('instagram', { action: 'import', ids: ids.slice(0, 10) });
  if (!r.ok) throw new Error(r.error === 'kyc_required' ? 'Əvvəlcə şəxsiyyətinizi təsdiqləyin' : 'İdxal alınmadı');
  return r.data.results;
}

export async function disconnectInstagram() {
  await callFunction('instagram', { action: 'disconnect' });
}
