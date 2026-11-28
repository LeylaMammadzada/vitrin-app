/** Aktiv ödəniş provayderi: PAYMENT_PROVIDER secret-i ilə seçilir (default: mock). */
import type { PaymentProvider } from './types.ts';
import { mockProvider } from './mock.ts';
import { hostedBankProvider } from './hosted.ts';

export function getProvider(): PaymentProvider {
  const name = (Deno.env.get('PAYMENT_PROVIDER') ?? 'mock').toLowerCase();
  switch (name) {
    case 'mock': return mockProvider;
    case 'abb': return hostedBankProvider('abb');
    case 'birpay': return hostedBankProvider('birpay');
    default: throw new Error(`Naməlum PAYMENT_PROVIDER: ${name}`);
  }
}
export type { PaymentProvider } from './types.ts';
