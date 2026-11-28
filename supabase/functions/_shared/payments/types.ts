/**
 * Ödəniş provayderi interfeysi (bank / PSP).
 *
 * Escrow modeli: alıcının kartından pul ÇIXILIR, amma satıcıya köçmür — bank/PSP-də bloklanır
 * (hold / pre-authorization və ya bankın escrow hesabı). Platforma pulu öz hesabında saxlamır.
 *   createPayment → (alıcı bankın səhifəsində ödəyir) → webhook "held"
 *   release       → bank pulu satıcının hesabına köçürür (komissiya tutularaq)
 *   refund        → bank pulu alıcıya qaytarır (hold ləğvi və ya refund)
 *
 * Yeni bank qoşmaq = bu interfeysi implementasiya edən bir fayl + index.ts-də bir sətir.
 */
export type CreatePaymentInput = {
  paymentId: string;       // bizim payments.id (bank tərəfində order/reference kimi)
  orderNumber: string;     // VT-10001
  amount: number;          // AZN, alıcının ödədiyi cəm
  description: string;
  installment: boolean;    // taksit (bank kartı ilə)
  returnUrl: string;       // ödənişdən sonra bankın brauzeri bura qaytarır (vitrin://order/<id>)
};

export type CreatePaymentResult =
  | { kind: 'redirect'; providerPaymentId: string; checkoutUrl: string }   // alıcı bankın səhifəsinə gedir
  | { kind: 'held'; providerPaymentId: string };                           // dərhal bloklandı (mock / saxlanmış kart)

export type MoneyResult = { ok: true; reference?: string } | { ok: false; error: string };

export type WebhookEvent = {
  eventId: string;                 // təkrar webhook-ları kəsmək üçün
  providerPaymentId: string;
  type: 'held' | 'failed' | 'released' | 'refunded';
  reason?: string;
  raw: unknown;
};

export interface PaymentProvider {
  readonly name: string;
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  /** Pulu satıcıya burax. payout = satıcıya düşən hissə; qalan (komissiya + çatdırılma) platformaya. */
  release(providerPaymentId: string, payout: number, sellerId: string): Promise<MoneyResult>;
  /** Pulu alıcıya qaytar (tam və ya qismən) */
  refund(providerPaymentId: string, amount: number): Promise<MoneyResult>;
  /** Bankın webhook-unu yoxla (imza!) və hadisəyə çevir. İmza səhvdirsə null. */
  parseWebhook(req: Request, rawBody: string): Promise<WebhookEvent | null>;
}
