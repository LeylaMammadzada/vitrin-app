/**
 * Edge Function: payments — sifarişin bütün pul əməliyyatları (escrow).
 *
 * App yalnız bu funksiyanı çağırır: { action, orderId, ... }.
 *   checkout         alıcı   pending_payment → paid_escrow (bankın səhifəsi və ya dərhal hold)
 *   ship             satıcı  paid_escrow → shipped
 *   confirm          alıcı   shipped|delivered → completed  (bank pulu satıcıya BURAXIR)
 *   cancel           tərəf   pending_payment → cancelled | paid_escrow → refunded (bank QAYTARIR)
 *   dispute          alıcı   → disputed (pul donur)
 *   deliver          admin   shipped → delivered (kuryer inteqrasiyasına qədər)
 *   resolve          admin   disputed → completed | refunded   { disputeId, outcome: 'released'|'refunded', note }
 *   auto_release     cron    çatdırılıb və alıcı susub → completed;
 *                            72 saatda göndərilməyib → refunded; ödənilməmiş → cancelled   (header x-cron-secret)
 *
 * Rejim app_config.payments_mode-dan:
 *   'mock' → marketplace miqrasiyasındakı mock RPC-lər çağırılır (bank yoxdur), axın eynidir.
 *   'psp'  → əvvəl provayder (bank) əməliyyatı, UĞURLU olanda escrow_transition() (service_role).
 *            Bazadakı orders_escrow_guard trigger-i başqa yolla pul statusunu dəyişməyə imkan vermir.
 *
 * Secrets: PAYMENT_PROVIDER (mock|abb|birpay), APP_RETURN_URL (default vitrin://order),
 *          CRON_SECRET (auto_release üçün). SUPABASE_* avtomatik verilir.
 * Deploy: supabase functions deploy payments
 */
import { adminClient, cors, env, json, requireUser, safeEqual } from '../_shared/http.ts';
import { getProvider } from '../_shared/payments/index.ts';
import { escrowTransition, logPaymentEvent, markHeld as dbMarkHeld } from '../_shared/payments/db.ts';
import { canTransition, sellerPayout, targetFor, type EscrowAction, type OrderStatus } from '../_shared/escrow.ts';

type Order = {
  id: string; number: string; buyer_id: string; seller_id: string; amount: number; delivery_fee: number;
  commission: number; pay_method: 'card' | 'installment'; status: OrderStatus; listing_id: string;
};

const admin = adminClient();

async function config(key: string): Promise<string | null> {
  const { data } = await admin.from('app_config').select('value').eq('key', key).maybeSingle();
  return data?.value ?? null;
}

async function loadOrder(id: string): Promise<Order | null> {
  const { data } = await admin.from('orders').select('*').eq('id', id).maybeSingle();
  return (data as Order) ?? null;
}

const transition = (orderId: string, to: OrderStatus, actor: string, note?: string, payload?: unknown) =>
  escrowTransition(admin, orderId, to, actor, note, payload);
const logEvent = (row: Record<string, unknown>) => logPaymentEvent(admin, row);

const fail = (error: string, status = 400) => json({ ok: false, error }, status);
const rpcError = (e: { message: string }) => fail(e.message.replace(/^.*?:\s*/, '') || 'error');

// ---------- PSP: pul əməliyyatları ----------
async function pspCheckout(o: Order) {
  const provider = getProvider();
  const total = Number(o.amount) + Number(o.delivery_fee);
  const payout = sellerPayout(Number(o.amount), Number(o.commission));

  const { data: existing } = await admin.from('payments').select('*').eq('order_id', o.id).maybeSingle();
  if (existing?.status === 'created' && existing.checkout_url) {
    return json({ ok: true, status: o.status, checkoutUrl: existing.checkout_url });
  }
  const { data: pay, error } = await admin.from('payments').upsert({
    order_id: o.id, buyer_id: o.buyer_id, seller_id: o.seller_id, provider: provider.name,
    amount: total, commission: o.commission, seller_payout: payout, status: 'created',
  }, { onConflict: 'order_id' }).select().single();
  if (error) return fail(error.message, 500);

  const res = await provider.createPayment({
    paymentId: pay.id, orderNumber: o.number, amount: total, installment: o.pay_method === 'installment',
    description: `Vitrin sifarişi ${o.number}`,
    returnUrl: `${env('APP_RETURN_URL') || 'vitrin://order'}/${o.id}`,
  });
  await admin.from('payments').update({
    provider_payment_id: res.providerPaymentId,
    checkout_url: res.kind === 'redirect' ? res.checkoutUrl : null,
  }).eq('id', pay.id);
  await logEvent({ payment_id: pay.id, order_id: o.id, type: 'checkout_created', actor: 'buyer', payload: { kind: res.kind } });

  if (res.kind === 'redirect') return json({ ok: true, status: o.status, checkoutUrl: res.checkoutUrl });

  await dbMarkHeld(admin, pay.id, o.id, res.providerPaymentId, 'provider');
  return json({ ok: true, status: 'paid_escrow' });
}

async function pspMoveMoney(o: Order, to: 'completed' | 'refunded', actor: string, note?: string) {
  const { data: pay } = await admin.from('payments').select('*').eq('order_id', o.id).maybeSingle();
  if (!pay || pay.status !== 'held' || !pay.provider_payment_id) throw new Error('payment_not_held');
  const provider = getProvider();
  const res = to === 'completed'
    ? await provider.release(pay.provider_payment_id, Number(pay.seller_payout), o.seller_id)
    : await provider.refund(pay.provider_payment_id, Number(pay.amount));
  if (!res.ok) {
    await logEvent({ payment_id: pay.id, order_id: o.id, type: to === 'completed' ? 'release_failed' : 'refund_failed', actor, note: res.error });
    throw new Error(`provider_${res.error}`);
  }
  const now = new Date().toISOString();
  await admin.from('payments').update(to === 'completed'
    ? { status: 'released', released_at: now }
    : { status: 'refunded', refunded_at: now, refunded_amount: pay.amount }).eq('id', pay.id);
  await logEvent({ payment_id: pay.id, order_id: o.id, type: to === 'completed' ? 'released' : 'refunded', actor, payload: { reference: res.reference } });
  return transition(o.id, to, actor, note);
}


// ---------- Handler ----------
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail('method_not_allowed', 405);

  let body: { action?: EscrowAction | 'checkout' | 'resolve' | 'auto_release'; orderId?: string; [k: string]: unknown };
  try { body = await req.json(); } catch { return fail('bad_json'); }
  const mode = (await config('payments_mode')) ?? 'mock';

  // ----- Cron: avtomatik buraxılış -----
  if (body.action === 'auto_release') {
    const secret = env('CRON_SECRET');
    if (!secret || !safeEqual(req.headers.get('x-cron-secret') ?? '', secret)) return fail('forbidden', 403);
    const { data: due } = await admin.rpc('escrow_due_for_release');
    const done: string[] = []; const errors: string[] = [];
    for (const o of (due ?? []) as Order[]) {
      try {
        if (mode === 'psp') await pspMoveMoney(o, 'completed', 'cron', 'avtomatik buraxılış');
        else await transition(o.id, 'completed', 'cron', 'avtomatik buraxılış');
        done.push(o.number);
      } catch (e) { errors.push(`${o.number}: ${(e as Error).message}`); }
    }
    // Satıcı vaxtında göndərmədi → pul qaytarılır; ödənilməmiş köhnə sifariş → ləğv, elan açılır
    const { data: overdue } = await admin.rpc('orders_due_for_cancel');
    const cancelled: string[] = [];
    for (const o of (overdue ?? []) as Order[]) {
      try {
        if (o.status === 'pending_payment') await transition(o.id, 'cancelled', 'cron', 'ödəniş vaxtı bitdi');
        else if (mode === 'psp') await pspMoveMoney(o, 'refunded', 'cron', 'satıcı vaxtında göndərmədi');
        else await transition(o.id, 'refunded', 'cron', 'satıcı vaxtında göndərmədi');
        cancelled.push(o.number);
      } catch (e) { errors.push(`${o.number}: ${(e as Error).message}`); }
    }
    return json({ ok: true, released: done, cancelled, errors });
  }

  const user = await requireUser(req);
  if (!user) return fail('unauthorized', 401);
  const orderId = String(body.orderId ?? '');
  const o = await loadOrder(orderId);
  if (!o) return fail('order_not_found', 404);

  const role = user.id === o.buyer_id ? 'buyer' : user.id === o.seller_id ? 'seller' : null;
  const { data: adminRole } = await user.client.rpc('my_admin_role'); // aal2 (2FA) tələb olunur
  const isAdmin = adminRole === 'admin';
  if (!role && !isAdmin) return fail('forbidden', 403);
  const rpc = (fn: string, args: Record<string, unknown>) => user.client.rpc(fn, args);

  try {
    switch (body.action) {
      case 'checkout': {
        if (role !== 'buyer') return fail('forbidden', 403);
        if (o.status !== 'pending_payment') return json({ ok: true, status: o.status });
        if (mode === 'psp') return await pspCheckout(o);
        const { error } = await rpc('mock_pay_order', { p_order: o.id });
        return error ? rpcError(error) : json({ ok: true, status: 'paid_escrow', mock: true });
      }
      case 'ship': {
        const { error } = await rpc('seller_mark_shipped', { p_order: o.id });
        return error ? rpcError(error) : json({ ok: true, status: 'shipped' });
      }
      case 'dispute': {
        const { data, error } = await rpc('open_dispute', {
          p_order: o.id, p_reason: body.reason, p_message: body.message, p_evidence: body.evidence ?? [],
        });
        return error ? rpcError(error) : json({ ok: true, status: 'disputed', dispute: data });
      }
      case 'deliver': {
        if (!isAdmin) return fail('forbidden', 403);
        await transition(o.id, 'delivered', 'admin');
        return json({ ok: true, status: 'delivered' });
      }
      case 'confirm': {
        if (role !== 'buyer') return fail('forbidden', 403);
        if (mode !== 'psp') {
          const { error } = await rpc('buyer_confirm_order', { p_order: o.id });
          return error ? rpcError(error) : json({ ok: true, status: 'completed' });
        }
        if (!canTransition(o.status, 'completed')) return fail('bad_state');
        await pspMoveMoney(o, 'completed', 'buyer');
        return json({ ok: true, status: 'completed' });
      }
      case 'cancel': {
        const to = targetFor('cancel', o.status);
        if (mode !== 'psp' || to === 'cancelled') {
          const { error } = await rpc('cancel_order', { p_order: o.id });
          return error ? rpcError(error) : json({ ok: true, status: to });
        }
        if (!canTransition(o.status, 'refunded') || o.status !== 'paid_escrow') return fail('bad_state');
        await pspMoveMoney(o, 'refunded', role ?? 'admin', 'göndərilmədən ləğv');
        return json({ ok: true, status: 'refunded' });
      }
      case 'resolve': {
        if (!isAdmin) return fail('forbidden', 403);
        const outcome = body.outcome === 'released' ? 'released' : body.outcome === 'refunded' ? 'refunded' : null;
        const note = String(body.note ?? '').trim();
        if (!outcome || !note) return fail('outcome_and_note_required');
        if (mode !== 'psp') {
          const { error } = await rpc('admin_resolve_dispute', { p_id: body.disputeId, p_outcome: outcome, p_note: note });
          return error ? rpcError(error) : json({ ok: true, status: outcome === 'released' ? 'completed' : 'refunded' });
        }
        const { data: d } = await admin.from('disputes').select('id, status').eq('id', body.disputeId).eq('order_id', o.id).maybeSingle();
        if (!d || d.status !== 'open') return fail('already_resolved');
        await pspMoveMoney(o, outcome === 'released' ? 'completed' : 'refunded', 'admin', note);
        await admin.from('disputes').update({ status: outcome, resolution_note: note, resolved_by: user.id, resolved_at: new Date().toISOString() }).eq('id', d.id);
        await admin.from('admin_audit_log').insert({ admin_id: user.id, action: 'dispute_' + outcome, target: o.id, note });
        return json({ ok: true, status: outcome === 'released' ? 'completed' : 'refunded' });
      }
      default:
        return fail('unknown_action');
    }
  } catch (e) {
    console.error('payments', body.action, (e as Error).message);
    return fail((e as Error).message, 502);
  }
});
