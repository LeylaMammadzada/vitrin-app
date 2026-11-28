/**
 * Mock provayder: pul hərəkəti yoxdur, hər şey uğurlu. Bütün PSP axınını (Edge Function, webhook,
 * escrow_transition, bildirişlər) bank olmadan sınamaq üçün. PAYMENT_PROVIDER=mock (default).
 */
import type { PaymentProvider } from './types.ts';

export const mockProvider: PaymentProvider = {
  name: 'mock',
  async createPayment(input) {
    return { kind: 'held', providerPaymentId: `mock_${input.paymentId}` };
  },
  async release(id) {
    return { ok: true, reference: `mock_release_${id}` };
  },
  async refund(id) {
    return { ok: true, reference: `mock_refund_${id}` };
  },
  async parseWebhook(_req, rawBody) {
    // Sınaq üçün: { "eventId": "...", "providerPaymentId": "mock_...", "type": "held" }
    try {
      const b = JSON.parse(rawBody);
      if (!b.providerPaymentId || !b.type) return null;
      return { eventId: b.eventId ?? crypto.randomUUID(), providerPaymentId: b.providerPaymentId, type: b.type, raw: b };
    } catch {
      return null;
    }
  },
};
