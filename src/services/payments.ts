/**
 * Sifarişin pul əməliyyatları (escrow) — app-da YALNIZ bu funksiyalar çağırılır.
 *
 * Yol: app → Edge Function `payments` → (payments_mode = 'psp' olanda bank/PSP) → baza.
 * Funksiya hələ deploy edilməyibsə marketplace miqrasiyasındakı mock RPC-lərə keçir
 * (mock_pay_order, seller_mark_shipped, buyer_confirm_order, cancel_order, open_dispute) —
 * ekranlar dəyişmədən işləyir. Backend ümumiyyətlə yoxdursa (demo) uğurlu cavab simulyasiya olunur.
 *
 * Pulu platforma saxlamır: escrow bank tərəfindədir. Vəziyyət maşını: supabase/functions/_shared/escrow.ts
 */
import { COMMISSION_PCT } from '@/data/mock';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { supabase } from './supabase';
import { callFunction } from './functions';
import type { OrderStatus } from '../../supabase/functions/_shared/escrow';
import { track } from './analytics';

export { canTransition, isFundsHeld, isFinal, TRANSITIONS } from '../../supabase/functions/_shared/escrow';
export type { OrderStatus } from '../../supabase/functions/_shared/escrow';

export type PayResult = { ok: true; status: OrderStatus } | { ok: false; error: string };
export type DisputeReason = 'not_as_described' | 'not_received' | 'fake' | 'damaged' | 'other';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Server xəta kodları → istifadəçi mətni */
export function paymentErrorText(code: string): string {
  if (code.includes('bad_state')) return 'Sifarişin vəziyyəti dəyişib. Səhifəni yeniləyin.';
  if (code.includes('provider_')) return 'Bank əməliyyatı alınmadı. Bir az sonra yenidən cəhd edin.';
  if (code.includes('forbidden') || code.includes('unauthorized')) return 'Bu əməliyyata icazəniz yoxdur.';
  if (code.includes('payment_not_held')) return 'Ödəniş hələ bankda təsdiqlənməyib.';
  return 'Xəta baş verdi. İnternet bağlantısını yoxlayıb yenidən cəhd edin.';
}

async function run(
  action: string, orderId: string, extra: Record<string, unknown>,
  fallback: () => Promise<PayResult>, demoStatus: OrderStatus,
): Promise<PayResult & { checkoutUrl?: string }> {
  if (!supabase) { await wait(900); return { ok: true, status: demoStatus }; }
  const r = await callFunction<{ ok: boolean; status: OrderStatus; checkoutUrl?: string; error?: string }>('payments', { action, orderId, ...extra });
  if (r.ok) return r.data.ok ? { ok: true, status: r.data.status, checkoutUrl: r.data.checkoutUrl } : { ok: false, error: r.data.error ?? 'error' };
  if (r.notDeployed) return fallback();
  return { ok: false, error: r.error };
}

async function rpc(fn: string, args: Record<string, unknown>, status: OrderStatus): Promise<PayResult> {
  const { error } = await supabase!.rpc(fn, args);
  return error ? { ok: false, error: error.message } : { ok: true, status };
}

async function orderStatus(orderId: string): Promise<OrderStatus | null> {
  const { data } = await supabase!.from('orders').select('status').eq('id', orderId).maybeSingle();
  return (data?.status as OrderStatus) ?? null;
}

/**
 * Ödə. Bank səhifəsi lazımdırsa brauzerdə açılır; qayıdanda status bazadan oxunur
 * (bankın webhook-u bir neçə saniyə gecikə bilər — 10 saniyəyə qədər gözləyirik).
 */
export async function payOrder(orderId: string): Promise<PayResult> {
  track('checkout_started');
  const r = await run('checkout', orderId, {}, () => rpc('mock_pay_order', { p_order: orderId }, 'paid_escrow'), 'paid_escrow');
  if (!r.ok || !r.checkoutUrl) return r;
  await WebBrowser.openAuthSessionAsync(r.checkoutUrl, Linking.createURL(`/order/${orderId}`));
  for (let i = 0; i < 10; i++) {
    const s = await orderStatus(orderId);
    if (s && s !== 'pending_payment') return { ok: true, status: s };
    await wait(1000);
  }
  return { ok: false, error: 'payment_pending' };
}

export const shipOrder = (orderId: string) =>
  run('ship', orderId, {}, () => rpc('seller_mark_shipped', { p_order: orderId }, 'shipped'), 'shipped');

/** Alıcı məhsulu qəbul edir → bank pulu satıcıya buraxır */
export const confirmOrder = (orderId: string) =>
  run('confirm', orderId, {}, () => rpc('buyer_confirm_order', { p_order: orderId }, 'completed'), 'completed');

/** Göndərilməmiş sifarişi ləğv: ödənilibsə pul alıcıya qaytarılır */
export const cancelOrder = (orderId: string) =>
  run('cancel', orderId, {}, () => rpc('cancel_order', { p_order: orderId }, 'cancelled'), 'cancelled');

/** Problem bildir → pul donur, admin həll edir */
export const openDispute = (orderId: string, reason: DisputeReason, message: string, evidence: string[] = []) =>
  run('dispute', orderId, { reason, message, evidence },
    () => rpc('open_dispute', { p_order: orderId, p_reason: reason, p_message: message, p_evidence: evidence }, 'disputed'), 'disputed');

/** Komissiya faizi (app_config.commission_pct) — satıcı panelində "sizə çatacaq" hesabı üçün */
export async function fetchCommissionPct(): Promise<number> {
  if (!supabase) return COMMISSION_PCT;
  const { data } = await supabase.from('app_config').select('value').eq('key', 'commission_pct').maybeSingle();
  const v = Number(data?.value);
  return Number.isFinite(v) && data?.value != null ? v : COMMISSION_PCT;
}
