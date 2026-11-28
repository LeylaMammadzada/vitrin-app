/** payments / escrow üçün baza köməkçiləri (service_role klienti ilə). */
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import type { OrderStatus } from '../escrow.ts';

export async function escrowTransition(admin: SupabaseClient, orderId: string, to: OrderStatus, actor: string, note?: string, payload?: unknown) {
  const { data, error } = await admin.rpc('escrow_transition', {
    p_order: orderId, p_to: to, p_actor: actor, p_note: note ?? null, p_payload: payload ?? null,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function logPaymentEvent(admin: SupabaseClient, row: Record<string, unknown>) {
  const { error } = await admin.from('payment_events').insert(row);
  // provider_event_id unikaldır: təkrar webhook → 23505
  return { duplicate: error?.code === '23505', error };
}

/** Bank pulu blokladı (dərhal və ya webhook ilə) → sifariş paid_escrow */
export async function markHeld(admin: SupabaseClient, paymentId: string, orderId: string, providerPaymentId: string, actor: string) {
  await admin.from('payments').update({ status: 'held', held_at: new Date().toISOString() }).eq('id', paymentId);
  await admin.from('orders').update({ psp_payment_id: providerPaymentId }).eq('id', orderId);
  await escrowTransition(admin, orderId, 'paid_escrow', actor);
}
