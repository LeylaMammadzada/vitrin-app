/**
 * Edge Function: kyc-webhook — Didit nəticəsi (status.updated).
 *
 * Approved → verified (profil "Təsdiqlənmiş satıcı" olur, push gedir)
 * Declined / Expired / Abandoned → rejected (səbəb ilə, istifadəçi yenidən cəhd edə bilər)
 * In Review → pending qalır, admin paneldəki KYC növbəsində əl ilə baxılır (admin_review_kyc)
 *
 * Didit konsolunda webhook URL: https://<ref>.supabase.co/functions/v1/kyc-webhook
 * Secret: DIDIT_WEBHOOK_SECRET (Didit webhook-u yaradanda bir dəfə göstərir).
 * Deploy: supabase functions deploy kyc-webhook --no-verify-jwt
 */
import { adminClient, env, json } from '../_shared/http.ts';
import { mapDiditStatus, summarizeDecision, verifyDiditWebhook } from '../_shared/didit.ts';

const admin = adminClient();

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ ok: false }, 405);
  const raw = await req.text();
  const secret = env('DIDIT_WEBHOOK_SECRET');
  if (!secret || !(await verifyDiditWebhook(req, raw, secret))) return json({ ok: false, error: 'bad_signature' }, 401);

  const ev = JSON.parse(raw);
  if (ev.session_kind === 'business') return json({ ok: true, ignored: true });
  const { data: sub } = await admin.from('kyc_submissions')
    .select('id, status, user_id').eq('provider_session_id', ev.session_id).maybeSingle();
  if (!sub) return json({ ok: false, error: 'unknown_session' }, 404);
  if (ev.vendor_data && ev.vendor_data !== sub.user_id) return json({ ok: false, error: 'vendor_mismatch' }, 400);

  const { faceMatch, idMasked } = summarizeDecision(ev.decision);
  const patch: Record<string, unknown> = { provider_status: ev.status };
  if (faceMatch != null) patch.face_match = faceMatch;
  if (idMasked) patch.id_number_masked = idMasked;

  const mapped = mapDiditStatus(ev.status);
  if (sub.status === 'pending' && mapped.status) {
    patch.status = mapped.status;
    patch.reviewed_at = new Date().toISOString();
    if (mapped.status === 'rejected') patch.reject_reason = mapped.reason;
  }
  // status dəyişəndə on_kyc_reviewed (profil) və notify_kyc_result (push) trigger-ləri işləyir
  const { error } = await admin.from('kyc_submissions').update(patch).eq('id', sub.id);
  if (error) return json({ ok: false, error: error.message }, 500);
  return json({ ok: true });
});
