// Real Supabase-a qarşı icazə yoxlaması (GitHub Actions-da işləyir; bulud konteyneri supabase.co-ya çata bilmir).
// Test nömrəsi ilə daxil olur, hər cədvəli anon və istifadəçi kimi oxuyur, nəticəni çap edir.
const URL_ = process.env.EXPO_PUBLIC_SUPABASE_URL;
const KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const H = (tok) => ({ apikey: KEY, 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) });
const TABLES = ['profiles','kyc_submissions','listings','app_config','admin_users','admin_audit_log','categories','favorites','orders','disputes','conversations','messages','my_conversations','reports','imei_checks','payments','payment_events','push_tokens','notifications','reviews','follows','order_handover','payout_accounts','looks','look_items','instagram_imports','listing_views'];
async function login() {
  const r = await fetch(`${URL_}/auth/v1/verify`, { method: 'POST', headers: H(), body: JSON.stringify({ phone: '+994519212393', token: '123456', type: 'sms' }) });
  const j = await r.json();
  if (!j.access_token) { console.log('LOGIN FAIL', r.status, JSON.stringify(j).slice(0, 300)); return null; }
  console.log('LOGIN OK user', j.user?.id);
  return j;
}
async function get(path, tok) {
  const r = await fetch(`${URL_}/rest/v1/${path}`, { headers: H(tok) });
  const t = await r.text();
  return `${r.status} ${t.slice(0, 160).replace(/\s+/g, ' ')}`;
}
async function rpc(fn, args, tok) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: H(tok), body: JSON.stringify(args) });
  const t = await r.text();
  return `${r.status} ${t.slice(0, 200).replace(/\s+/g, ' ')}`;
}
const s = await login();
const tok = s?.access_token;
for (const t of TABLES) {
  console.log(`[anon] ${t}: ${await get(`${t}?select=*&limit=1`)}`);
  if (tok) console.log(`[user] ${t}: ${await get(`${t}?select=*&limit=1`, tok)}`);
}
if (tok) {
  console.log('[user] my profile:', await get(`profiles?id=eq.${s.user.id}&select=*`, tok));
  console.log('[user] orders join:', await get(`orders?select=*,listing:listings(title,photos)&limit=2`, tok));
  for (const [fn, a] of [['my_admin_role', {}], ['config', { p_key: 'commission_pct' }], ['is_staff', {}]]) console.log(`[user] rpc ${fn}:`, await rpc(fn, a, tok));
}
if (tok) {
  const uid = s.user.id;
  const w = async (label, method, path, body) => {
    const r = await fetch(`${URL_}/rest/v1/${path}`, { method, headers: { ...H(tok), Prefer: 'return=minimal' }, body: body ? JSON.stringify(body) : undefined });
    console.log(`[write] ${label}: ${r.status} ${(await r.text()).slice(0, 160)}`);
  };
  console.log('[user] my orders (buyer+seller):', await get(`orders?select=number,status&or=(buyer_id.eq.${uid},seller_id.eq.${uid})`, tok));
  console.log('[user] my conversations:', await get('my_conversations?select=other_name,last_message_preview&limit=10', tok));
  console.log('[anon] feed count:', await get('listings?select=id&status=eq.active', null).then((x) => x.slice(0, 12)));
  await w('favorite add', 'POST', 'favorites', { user_id: uid, listing_id: (await (await fetch(`${URL_}/rest/v1/listings?select=id&status=eq.active&seller_id=neq.${uid}&limit=1`, { headers: H(tok) })).json())[0]?.id });
  await w('favorite del', 'DELETE', `favorites?user_id=eq.${uid}&created_at=gt.${new Date(Date.now() - 60000).toISOString()}`);
  await w('profile update', 'PATCH', `profiles?id=eq.${uid}`, { city: 'Bakı' });
  await w('analytics', 'POST', 'analytics_events', { user_id: uid, anon_id: 'probe', name: 'probe', props: {}, platform: 'android', app_version: 'probe' });
}
// Schema info: what columns/grants exist (via OpenAPI)
const oa = await fetch(`${URL_}/rest/v1/`, { headers: H(tok) });
const spec = await oa.json().catch(() => ({}));
console.log('OPENAPI paths:', Object.keys(spec.paths ?? {}).join(' '));

// Şəkillər: bazadakı real foto URL-ləri Android (OkHttp/Fresco) kimi yüklənirmi?
{
  const rows = await (await fetch(`${URL_}/rest/v1/listings?select=photos&status=eq.active&limit=6`, { headers: H(null) })).json().catch(() => []);
  const urls = (Array.isArray(rows) ? rows : []).flatMap((r) => (r.photos ?? []).slice(0, 1));
  console.log('[img] sample photos:', urls.slice(0, 3));
  for (const u0 of urls.slice(0, 4)) {
    const u = /^https?:/.test(u0) ? u0 : `${URL_}/storage/v1/object/public/listing-photos/${u0}`;
    for (const accept of [undefined, 'image/webp,image/avif,image/*', 'image/avif,image/webp,*/*']) {
      const r = await fetch(u, { headers: { 'User-Agent': 'okhttp/4.12.0', ...(accept ? { Accept: accept } : {}) } });
      console.log(`[img] ${r.status} ${r.headers.get('content-type')} accept=${accept ?? '-'} ${u.slice(0, 90)}`);
    }
  }
}
