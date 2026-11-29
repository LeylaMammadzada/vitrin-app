/**
 * Satıcının pul alacağı hesab (FR-4.4): AZN IBAN və ya kart (yalnız son 4 rəqəm saxlanılır,
 * kartın özü bankın səhifəsində tokenləşdirilir — PCI DSS). Hesab dəyişəndə bank yenidən təsdiqləyir.
 */
import { currentUserId, db, LIVE, must } from './db';

export type PayoutAccount = { holderName: string; iban?: string; cardLast4?: string; verified: boolean };

/** Azərbaycan IBAN: AZ + 2 nəzarət + 4 hərf bank kodu + 20 simvol = 28; ISO 13616 mod-97 yoxlaması */
export function normalizeIban(s: string) {
  return s.replace(/\s+/g, '').toUpperCase();
}
export function isValidAzIban(input: string): boolean {
  const s = normalizeIban(input);
  if (!/^AZ\d{2}[A-Z]{4}[A-Z0-9]{20}$/.test(s)) return false;
  const moved = s.slice(4) + s.slice(0, 4);
  const digits = moved.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let r = 0;
  for (const ch of digits) r = (r * 10 + Number(ch)) % 97;
  return r === 1;
}
export const formatIban = (s: string) => normalizeIban(s).replace(/(.{4})/g, '$1 ').trim();

let mockAccount: PayoutAccount | null = null;

export async function getPayoutAccount(): Promise<PayoutAccount | null> {
  if (!LIVE) return mockAccount;
  const uid = await currentUserId();
  if (!uid) return null;
  const { data } = await db().from('payout_accounts').select('*').eq('user_id', uid).maybeSingle();
  if (!data) return null;
  return { holderName: data.holder_name, iban: data.iban ?? undefined, cardLast4: data.card_last4 ?? undefined, verified: !!data.verified_at };
}

export async function savePayoutAccount(a: { holderName: string; iban: string }): Promise<PayoutAccount> {
  const iban = normalizeIban(a.iban);
  if (a.holderName.trim().length < 3) throw new Error('Hesab sahibinin adını yazın');
  if (!isValidAzIban(iban)) throw new Error('IBAN düzgün deyil (AZ ilə başlayan 28 simvol)');
  if (!LIVE) {
    mockAccount = { holderName: a.holderName.trim(), iban, verified: false };
    return mockAccount;
  }
  const uid = await currentUserId();
  if (!uid) throw new Error('Daxil olun');
  await must(db().from('payout_accounts').upsert({ user_id: uid, holder_name: a.holderName.trim(), iban }, { onConflict: 'user_id' }));
  return { holderName: a.holderName.trim(), iban, verified: false };
}
