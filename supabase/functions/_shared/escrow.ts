/**
 * Escrow vəziyyət maşını — sifariş statusları və icazəli keçidlər.
 *
 * TƏK MƏNBƏ: həm Edge Function-lar (Deno), həm də app (src/services/payments.ts) bu faylı import edir.
 * Bazadakı eyni qayda: public.escrow_can_transition() (migrations/20261128220000_kyc_payments_push.sql).
 * Birini dəyişəndə digərini də dəyişin. Bu fayl heç nə import etməməlidir (Deno + Metro uyğunluğu).
 *
 *   pending_payment → paid_escrow (pul bankda bloklandı) → shipped → delivered → completed (pul satıcıya)
 *          ↘ cancelled          ↘ refunded (göndərilmədən ləğv)   ↘ disputed → completed | refunded
 */
export type OrderStatus =
  | 'pending_payment' | 'paid_escrow' | 'shipped' | 'delivered'
  | 'completed' | 'disputed' | 'refunded' | 'cancelled';

export const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ['paid_escrow', 'cancelled'],
  paid_escrow: ['shipped', 'disputed', 'refunded'],
  shipped: ['delivered', 'completed', 'disputed'],
  delivered: ['completed', 'disputed'],
  disputed: ['completed', 'refunded'],
  completed: [],
  refunded: [],
  cancelled: [],
};

export const canTransition = (from: OrderStatus, to: OrderStatus) => TRANSITIONS[from].includes(to);
export const isFinal = (s: OrderStatus) => TRANSITIONS[s].length === 0;

/** Pul bu statusda bankda bloklanıb (heç kimə ödənilməyib) */
export const isFundsHeld = (s: OrderStatus) => ['paid_escrow', 'shipped', 'delivered', 'disputed'].includes(s);

/** Bank/PSP-də hansı pul əməliyyatı lazımdır (yoxdursa null — yalnız status dəyişir) */
export function moneyActionFor(from: OrderStatus, to: OrderStatus): 'release' | 'refund' | null {
  if (!canTransition(from, to)) return null;
  if (to === 'completed') return 'release';
  if (to === 'refunded') return 'refund';
  return null;
}

/** İstifadəçi hərəkətləri → hədəf status və kimin edə biləcəyi */
export type EscrowAction = 'ship' | 'deliver' | 'confirm' | 'cancel' | 'dispute' | 'resolve_release' | 'resolve_refund';
export type Actor = 'buyer' | 'seller' | 'admin' | 'provider' | 'cron';

export const ACTIONS: Record<EscrowAction, { to: OrderStatus; by: Actor[] }> = {
  ship: { to: 'shipped', by: ['seller'] },
  deliver: { to: 'delivered', by: ['admin', 'cron'] },        // kuryer inteqrasiyası / admin
  confirm: { to: 'completed', by: ['buyer', 'cron'] },        // cron: avtomatik buraxılış
  cancel: { to: 'refunded', by: ['buyer', 'seller', 'admin'] }, // pending_payment-də isə 'cancelled'
  dispute: { to: 'disputed', by: ['buyer'] },
  resolve_release: { to: 'completed', by: ['admin'] },
  resolve_refund: { to: 'refunded', by: ['admin'] },
};

/** Ləğv: ödənilməyibsə 'cancelled', ödənilibsə 'refunded' */
export function targetFor(action: EscrowAction, from: OrderStatus): OrderStatus {
  if (action === 'cancel' && from === 'pending_payment') return 'cancelled';
  return ACTIONS[action].to;
}

/** Satıcıya köçəcək məbləğ: məhsulun qiyməti − komissiya (çatdırılma haqqı kuryerə/platformaya qalır) */
export function sellerPayout(amount: number, commission: number) {
  return Math.max(0, Math.round((amount - commission) * 100) / 100);
}
