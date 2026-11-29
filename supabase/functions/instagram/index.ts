/**
 * Edge Function: instagram — blogger postlarını elan qaralamasına çevirmək (FR-2.8, US-07).
 *
 * Instagram API with Instagram Login (Business / Creator hesabı, Facebook səhifəsi lazım deyil).
 *   status    → { configured, connected, username }
 *   auth_url  → { url }  — app WebBrowser ilə açır; Instagram REDIRECT_URI-yə qaytarır,
 *                          o səhifə də vitrin://instagram?code=...-ə yönləndirir (legal-site/ig-callback.html)
 *   exchange  { code }   → qısa token → 60 günlük token, hesab yadda saxlanılır
 *   media                → son 50 post (yalnız şəkil / karusel)
 *   import    { ids[] }  → hər post üçün: şəkillər yüklənir → listing-ai (AI + fon) → Storage → elan 'draft'
 *   disconnect
 *
 * Secrets: INSTAGRAM_APP_ID, INSTAGRAM_APP_SECRET, INSTAGRAM_REDIRECT_URI
 *   (default https://leylamammadzada.github.io/vitrin-app/ig-callback.html — Meta app-da eyni ünvan yazılmalıdır).
 * Açarlar yoxdursa: { ok:false, error:'not_configured' } → app demo rejiminə keçir.
 * Deploy: supabase functions deploy instagram --no-verify-jwt
 */
import { decodeBase64, encodeBase64 } from 'jsr:@std/encoding@1/base64';
import { adminClient, cors, env, json, requireUser } from '../_shared/http.ts';
import { aiToListingRow, type AiListingOut } from '../_shared/listing.ts';

const GRAPH = 'https://graph.instagram.com';
const DEFAULT_REDIRECT = 'https://leylamammadzada.github.io/vitrin-app/ig-callback.html';
const MAX_IMPORT = 10;
const MAX_PHOTOS_PER_POST = 4;

const admin = adminClient();
const fail = (error: string, status = 400) => json({ ok: false, error }, status);
const configured = () => Boolean(env('INSTAGRAM_APP_ID') && env('INSTAGRAM_APP_SECRET'));
const redirectUri = () => env('INSTAGRAM_REDIRECT_URI') || DEFAULT_REDIRECT;

type Media = {
  id: string; caption?: string; media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM'; media_url?: string;
  thumbnail_url?: string; permalink?: string; timestamp?: string;
  children?: { data: { id: string; media_type: string; media_url?: string }[] };
};

async function igGet<T>(path: string, token: string, params: Record<string, string> = {}): Promise<T> {
  const u = new URL(`${GRAPH}${path}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  u.searchParams.set('access_token', token);
  const r = await fetch(u);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`instagram_${j?.error?.code ?? r.status}`);
  return j as T;
}

async function account(userId: string) {
  const { data } = await admin.from('instagram_accounts').select('*').eq('user_id', userId).maybeSingle();
  return data as { ig_user_id: string; username: string; access_token: string; token_expires_at: string | null } | null;
}

/** 60 günlük token 24 saatdan köhnədirsə və bitməsinə 10 gündən az qalıbsa yenilənir */
async function freshToken(userId: string, a: NonNullable<Awaited<ReturnType<typeof account>>>) {
  const exp = a.token_expires_at ? Date.parse(a.token_expires_at) : 0;
  if (exp && exp - Date.now() > 10 * 864e5) return a.access_token;
  try {
    const j = await igGet<{ access_token: string; expires_in: number }>('/refresh_access_token', a.access_token, { grant_type: 'ig_refresh_token' });
    await admin.from('instagram_accounts').update({
      access_token: j.access_token, token_expires_at: new Date(Date.now() + j.expires_in * 1000).toISOString(),
    }).eq('user_id', userId);
    return j.access_token;
  } catch {
    return a.access_token;
  }
}

function photosOf(m: Media): string[] {
  if (m.media_type === 'CAROUSEL_ALBUM') {
    return (m.children?.data ?? []).filter((c) => c.media_type === 'IMAGE' && c.media_url).map((c) => c.media_url!).slice(0, MAX_PHOTOS_PER_POST);
  }
  if (m.media_type === 'IMAGE' && m.media_url) return [m.media_url];
  return [];
}

async function download(url: string): Promise<string | null> {
  const r = await fetch(url);
  if (!r.ok) return null;
  const buf = new Uint8Array(await r.arrayBuffer());
  if (buf.byteLength > 4 * 1024 * 1024) return null;
  return encodeBase64(buf);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail('method_not_allowed', 405);
  const user = await requireUser(req);
  if (!user) return fail('unauthorized', 401);
  let body: { action?: string; code?: string; ids?: string[] };
  try { body = await req.json(); } catch { return fail('bad_json'); }

  if (body.action === 'status') {
    const a = configured() ? await account(user.id) : null;
    return json({ ok: true, configured: configured(), connected: !!a, username: a?.username ?? null });
  }
  if (!configured()) return fail('not_configured', 503);

  switch (body.action) {
    case 'auth_url': {
      const u = new URL('https://www.instagram.com/oauth/authorize');
      u.searchParams.set('client_id', env('INSTAGRAM_APP_ID'));
      u.searchParams.set('redirect_uri', redirectUri());
      u.searchParams.set('response_type', 'code');
      u.searchParams.set('scope', 'instagram_business_basic');
      u.searchParams.set('state', user.id.slice(0, 8));
      return json({ ok: true, url: u.toString() });
    }

    case 'exchange': {
      const code = String(body.code ?? '').replace(/#_$/, '');
      if (!code) return fail('code_required');
      const form = new URLSearchParams({
        client_id: env('INSTAGRAM_APP_ID'), client_secret: env('INSTAGRAM_APP_SECRET'),
        grant_type: 'authorization_code', redirect_uri: redirectUri(), code,
      });
      const r = await fetch('https://api.instagram.com/oauth/access_token', { method: 'POST', body: form });
      const short = await r.json().catch(() => ({}));
      if (!r.ok || !short.access_token) return fail('exchange_failed');
      const long = await igGet<{ access_token: string; expires_in: number }>('/access_token', short.access_token, {
        grant_type: 'ig_exchange_token', client_secret: env('INSTAGRAM_APP_SECRET'),
      });
      const me = await igGet<{ user_id: string; username: string; followers_count?: number }>('/me', long.access_token, {
        fields: 'user_id,username,followers_count',
      });
      await admin.from('instagram_accounts').upsert({
        user_id: user.id, ig_user_id: String(me.user_id), username: me.username, access_token: long.access_token,
        token_expires_at: new Date(Date.now() + long.expires_in * 1000).toISOString(), connected_at: new Date().toISOString(),
      });
      await admin.from('profiles').update({ instagram: me.username, followers: me.followers_count ?? null }).eq('id', user.id);
      return json({ ok: true, username: me.username });
    }

    case 'media': {
      const a = await account(user.id);
      if (!a) return fail('not_connected', 409);
      const token = await freshToken(user.id, a);
      const j = await igGet<{ data: Media[] }>('/me/media', token, {
        fields: 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,children{media_type,media_url}',
        limit: '50',
      });
      const { data: imported } = await admin.from('listings').select('source_ref')
        .eq('seller_id', user.id).eq('import_source', 'instagram');
      const done = new Set((imported ?? []).map((x: { source_ref: string }) => x.source_ref));
      const posts = j.data
        .map((m) => ({ id: m.id, caption: m.caption ?? '', thumb: m.media_type === 'VIDEO' ? m.thumbnail_url : photosOf(m)[0],
                       photos: photosOf(m).length, permalink: m.permalink, at: m.timestamp, imported: done.has(m.id) }))
        .filter((p) => p.photos > 0);
      return json({ ok: true, username: a.username, posts });
    }

    case 'import': {
      const a = await account(user.id);
      if (!a) return fail('not_connected', 409);
      const ids = (body.ids ?? []).slice(0, MAX_IMPORT);
      if (!ids.length) return fail('ids_required');
      const token = await freshToken(user.id, a);
      const results: { id: string; listingId?: string; error?: string }[] = [];
      const { data: prof } = await admin.from('profiles').select('is_blogger').eq('id', user.id).maybeSingle();

      for (const id of ids) {
        try {
          const m = await igGet<Media>(`/${id}`, token, { fields: 'id,caption,media_type,media_url,children{media_type,media_url}' });
          const images = (await Promise.all(photosOf(m).map(download))).filter((x): x is string => !!x);
          if (!images.length) { results.push({ id, error: 'no_photos' }); continue; }

          // AI + fon təmizləmə: mövcud listing-ai funksiyası, istifadəçinin öz tokeni ilə (KYC yoxlaması orada)
          const ai = await fetch(`${env('SUPABASE_URL')}/functions/v1/listing-ai`, {
            method: 'POST',
            headers: { Authorization: req.headers.get('Authorization')!, 'Content-Type': 'application/json' },
            body: JSON.stringify({ photos: images.map((b) => ({ base64: b, mediaType: 'image/jpeg' })), caption: m.caption ?? '' }),
          });
          const aj = await ai.json().catch(() => ({}));
          if (!ai.ok || !aj.listing) { results.push({ id, error: aj.error ?? 'ai_failed' }); continue; }
          const finalPhotos: string[] = (aj.photos?.length ? aj.photos.map((p: { base64: string }) => p.base64) : images);

          const folder = `${user.id}/ig-${id}`;
          const paths: string[] = [];
          for (let i = 0; i < finalPhotos.length; i++) {
            const path = `${folder}/${i + 1}.jpg`;
            const { error } = await user.client.storage.from('listing-photos')
              .upload(path, decodeBase64(finalPhotos[i]), { contentType: 'image/jpeg', upsert: true });
            if (!error) paths.push(path);
          }
          const row = aiToListingRow(aj.listing as AiListingOut, m.caption ?? '');
          const { data: l, error } = await user.client.from('listings').insert({
            ...row, section: prof?.is_blogger ? 'bloggers' : 'second-hand', seller_id: user.id, photos: paths, status: 'draft', import_source: 'instagram', source_ref: id,
          }).select('id').single();
          if (error) { results.push({ id, error: error.code === '23505' ? 'already_imported' : error.message }); continue; }
          results.push({ id, listingId: l.id });
        } catch (e) {
          results.push({ id, error: (e as Error).message });
        }
      }
      return json({ ok: true, results });
    }

    case 'disconnect':
      await admin.from('instagram_accounts').delete().eq('user_id', user.id);
      return json({ ok: true });

    default:
      return fail('unknown_action');
  }
});
