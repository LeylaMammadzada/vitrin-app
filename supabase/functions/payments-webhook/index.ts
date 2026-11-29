/**
 * Edge Function: payments-webhook — bank/PSP-nin bildirişləri (pul bloklandı / uğursuz / qaytarıldı).
 *
 * İmzanı aktiv provayder yoxlayır (provider.parseWebhook). Təkrar webhook-lar payment_events.provider_event_id
 * unikal açarı ilə kəsilir. JWT yoxlaması söndürülməlidir (bank Supabase tokeni göndərmir):
 *   supabase functions deploy payments-webhook --no-verify-jwt
 */
import { adminClient, json } from '../_shared/http.ts';
import { getProvider } from '../_shared/payments/index.ts';
import { escrowTransition, logPaymentEvent, markHeld } from '../_shared/payments/db.ts';

const admin = adminClient();

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ ok: false }, 405);
  const raw = await req.text();
  const provider = getProvider();
  const ev = await provider.parseWebhook(req, raw);
  if (!ev) return json({ ok: false, error: 'bad_signature' }, 401);

  const { data: pay } = await admin.from('payments').select('*').eq('provider_payment_id', ev.providerPaymentId).maybeSingle();
  if (!pay) return json({ ok: false, error: 'unknown_payment' }, 404);

  const { duplicate } = await logPaymentEvent(admin, {
    payment_id: pay.id, order_id: pay.order_id, provider_event_id: `${provider.name}:${ev.eventId}`,
    type: `webhook:${ev.type}`, actor: 'provider', note: ev.reason ?? null, payload: ev.raw,
  });
  if (duplicate) return json({ ok: true, duplicate: true });

  try {
    if (ev.type === 'held' && pay.status === 'created') {
      await markHeld(admin, pay.id, pay.order_id, ev.providerPaymentId, 'provider');
    } else if (ev.type === 'failed' && pay.status === 'created') {
      await admin.from('payments').update({ status: 'failed', failure_reason: ev.reason ?? null }).eq('id', pay.id);
      // Sifariş pending_payment qalır: alıcı yenidən ödəyə və ya ləğv edə bilər
    } else if (ev.type === 'refunded' && pay.status === 'held') {
      // Bank tərəfində başladılmış qaytarma (məs. chargeback)
      await admin.from('payments').update({ status: 'refunded', refunded_at: new Date().toISOString(), refunded_amount: pay.amount }).eq('id', pay.id);
      const { data: o } = await admin.from('orders').select('status').eq('id', pay.order_id).single();
      if (o && ['paid_escrow', 'disputed'].includes(o.status)) await escrowTransition(admin, pay.order_id, 'refunded', 'provider', ev.reason);
    }
    return json({ ok: true });
  } catch (e) {
    console.error('payments-webhook', (e as Error).message);
    return json({ ok: false, error: (e as Error).message }, 500); // bank təkrar göndərəcək
  }
});
