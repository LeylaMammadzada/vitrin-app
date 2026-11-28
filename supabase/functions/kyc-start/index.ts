/**
 * Edge Function: kyc-start — satıcı şəxsiyyət yoxlamasını başladır.
 *
 * Body: { method: 'id-selfie' | 'sima' }
 * Cavab:
 *   { mode: 'didit', url, status: 'pending' }   → app Didit səhifəsini brauzerdə açır
 *   { mode: 'mock', status: 'pending'|'verified' } → açar yoxdur; app öz kamera ekranlarını göstərir,
 *                                                    müraciət admin paneldə təsdiq növbəsinə düşür
 *   { status: 'verified' }                       → artıq təsdiqlənib
 *
 * Secrets:
 *   DIDIT_API_KEY, DIDIT_WORKFLOW_ID   — ikisi də varsa Didit işləyir, yoxdursa mock
 *   KYC_CALLBACK_URL                   — Didit bitəndə brauzeri bura qaytarır (default vitrin://kyc-pending)
 *   KYC_MOCK_AUTO_APPROVE = "true"     — yalnız test: mock müraciət dərhal təsdiqlənir
 * SİMA: rəsmi inteqrasiya (müqavilə) olana qədər mock kimi işləyir.
 *
 * Deploy: supabase functions deploy kyc-start
 */
import { adminClient, cors, env, json, requireUser } from '../_shared/http.ts';
import { createDiditSession } from '../_shared/didit.ts';

const admin = adminClient();

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const user = await requireUser(req);
  if (!user) return json({ error: 'unauthorized' }, 401);

  const body = await req.json().catch(() => ({}));
  const method = body.method === 'sima' ? 'sima' : 'id-selfie';

  const { data: profile } = await admin.from('profiles').select('kyc_status, blocked_at').eq('id', user.id).single();
  if (!profile) return json({ error: 'no_profile' }, 404);
  if (profile.blocked_at) return json({ error: 'blocked' }, 403);
  if (profile.kyc_status === 'verified') return json({ status: 'verified' });

  const useDidit = method === 'id-selfie' && !!env('DIDIT_API_KEY') && !!env('DIDIT_WORKFLOW_ID');

  // Gözləyən müraciət varsa onu davam etdir
  const { data: pending } = await admin.from('kyc_submissions')
    .select('id, provider, verification_url').eq('user_id', user.id).eq('status', 'pending').maybeSingle();
  if (pending) {
    if (pending.provider === 'didit' && pending.verification_url) {
      return json({ mode: 'didit', url: pending.verification_url, status: 'pending' });
    }
    if (!useDidit) return json({ mode: 'mock', status: 'pending' });
    // mock müraciət var, amma indi Didit qoşulub → köhnəni bağla, yenisini aç
    await admin.from('kyc_submissions').update({ status: 'rejected', reject_reason: 'Yeni yoxlama başladıldı', reviewed_at: new Date().toISOString() }).eq('id', pending.id);
  }

  if (useDidit) {
    try {
      const s = await createDiditSession(env('DIDIT_API_KEY'), env('DIDIT_WORKFLOW_ID'), user.id, env('KYC_CALLBACK_URL') || 'vitrin://kyc-pending');
      const { error } = await admin.from('kyc_submissions').insert({
        user_id: user.id, method, provider: 'didit', provider_session_id: s.session_id,
        provider_status: s.status ?? 'Not Started', verification_url: s.url,
      });
      if (error) throw new Error(error.message);
      return json({ mode: 'didit', url: s.url, status: 'pending' });
    } catch (e) {
      console.error('kyc-start didit', (e as Error).message);
      return json({ error: 'provider_unavailable' }, 502);
    }
  }

  const { data: sub, error } = await admin.from('kyc_submissions')
    .insert({ user_id: user.id, method, provider: 'mock' }).select('id').single();
  if (error) return json({ error: error.message }, 500);
  if (env('KYC_MOCK_AUTO_APPROVE') === 'true') {
    await admin.from('kyc_submissions').update({ status: 'verified', reviewed_at: new Date().toISOString(), provider_status: 'Approved' }).eq('id', sub.id);
    return json({ mode: 'mock', status: 'verified' });
  }
  return json({ mode: 'mock', status: 'pending' });
});
