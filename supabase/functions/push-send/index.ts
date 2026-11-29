/**
 * Edge Function: push-send — yeni bildirişi Expo Push API ilə telefona göndərir.
 *
 * Çağıran: Supabase Database Webhook (notifications cədvəli, INSERT).
 * Qoruma: webhook-a "x-webhook-secret: <PUSH_WEBHOOK_SECRET>" header-i əlavə edin.
 * Expo Push API APNs (iOS) və FCM (Android) ilə özü danışır; açarlar EAS-dadır (eas credentials).
 * EXPO_ACCESS_TOKEN ixtiyaridir (Expo-da "enhanced push security" yandırılıbsa lazımdır).
 *
 * Deploy: supabase functions deploy push-send --no-verify-jwt
 */
import { adminClient, env, json, safeEqual } from '../_shared/http.ts';

const admin = adminClient();
const EXPO_URL = 'https://exp.host/--/api/v2/push/send';

type Notif = { id: string; user_id: string; type: string; title: string; body: string; data: Record<string, unknown> };

Deno.serve(async (req) => {
  const secret = env('PUSH_WEBHOOK_SECRET');
  if (!secret || !safeEqual(req.headers.get('x-webhook-secret') ?? '', secret)) return json({ ok: false }, 403);

  const payload = await req.json().catch(() => null);
  const n: Notif | undefined = payload?.record;
  if (!n?.id) return json({ ok: false, error: 'no_record' }, 400);

  const { data: tokens } = await admin.from('push_tokens').select('token').eq('user_id', n.user_id);
  if (!tokens?.length) {
    await admin.from('notifications').update({ push_error: 'no_token' }).eq('id', n.id);
    return json({ ok: true, sent: 0 });
  }

  const messages = tokens.map(({ token }) => ({
    to: token,
    title: n.title,
    body: n.body,
    data: { ...n.data, notificationId: n.id, type: n.type },
    sound: 'default',
    channelId: n.type === 'message' ? 'messages' : 'orders', // Android kanalları (app-da yaradılır)
    priority: 'high',
  }));

  const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (env('EXPO_ACCESS_TOKEN')) headers.Authorization = `Bearer ${env('EXPO_ACCESS_TOKEN')}`;
  const res = await fetch(EXPO_URL, { method: 'POST', headers, body: JSON.stringify(messages) });
  const out = await res.json().catch(() => ({}));

  // Silinmiş app / etibarsız token → cədvəldən sil
  const tickets: { status: string; details?: { error?: string } }[] = out?.data ?? [];
  const dead = tickets.flatMap((t, i) => (t.details?.error === 'DeviceNotRegistered' ? [tokens[i].token] : []));
  if (dead.length) await admin.from('push_tokens').delete().in('token', dead);

  const errors = tickets.filter((t) => t.status === 'error').map((t) => t.details?.error ?? 'error');
  await admin.from('notifications').update({
    pushed_at: res.ok ? new Date().toISOString() : null,
    push_error: !res.ok ? `http_${res.status}` : errors.length ? errors.join(',') : null,
  }).eq('id', n.id);
  return json({ ok: res.ok, sent: tickets.length - errors.length });
});
