/**
 * Bankın "hosted payment page" (ödəniş səhifəsi) şablonu — ABB, Kapital Bank (BirPay) və s. üçün.
 *
 * Azərbaycan banklarının e-commerce şlüzləri (adətən) eyni məntiqlə işləyir:
 *   1. Server → bank: sifariş yarat (məbləğ, valyuta 944/AZN, description, approve/decline URL),
 *      "pre-authorization" (hold) rejimində → bank orderId + ödəniş səhifəsi URL-i qaytarır.
 *   2. Alıcı bankın səhifəsində kartı daxil edir (3-D Secure). Kart məlumatı bizə GƏLMİR (PCI DSS bankdadır).
 *   3. Bank → server: callback/webhook (imzalı) — status APPROVED (hold edildi) / DECLINED.
 *   4. Release: "completion" (pre-auth-u tamamla) + satıcıya köçürmə (split / payout API və ya
 *      bankın escrow/nominal hesabı). Refund: "reverse" (hold ləğvi) və ya "refund".
 *
 * Bank müqaviləsi imzalananda bankın API sənədinə görə bu fayl doldurulur və index.ts-də qeyd olunur.
 * Açarlar: PAYMENT_MERCHANT_ID, PAYMENT_API_KEY (və ya sertifikat), PAYMENT_WEBHOOK_SECRET, PAYMENT_API_URL.
 * Hazırda hər metod "not_configured" qaytarır ki, səhvən canlı rejimə keçilməsin.
 */
import type { PaymentProvider } from './types.ts';

export function hostedBankProvider(name: string): PaymentProvider {
  const notConfigured = () => { throw new Error(`${name}: bank inteqrasiyası hələ qoşulmayıb (not_configured)`); };
  return {
    name,
    createPayment: async () => notConfigured(),
    release: async () => ({ ok: false, error: 'not_configured' }),
    refund: async () => ({ ok: false, error: 'not_configured' }),
    parseWebhook: async () => null,
  };
}
