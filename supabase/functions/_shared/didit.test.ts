// deno test supabase/functions/_shared/didit.test.ts
import { mapDiditStatus, summarizeDecision, verifyDiditWebhook } from './didit.ts';
import { hmacHex } from './http.ts';

const assert = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const SECRET = 'whsec_test';
const body = JSON.stringify({ status: 'Approved', session_id: 's1', vendor_data: 'u1', decision: { ünvan: 'Bakı', a: 1 } });
const now = () => String(Math.floor(Date.now() / 1000));
const req = (h: Record<string, string>) => new Request('https://x', { method: 'POST', headers: h, body });

Deno.test('X-Signature (xam body) qəbul olunur', async () => {
  assert(await verifyDiditWebhook(req({ 'x-timestamp': now(), 'x-signature': await hmacHex(SECRET, body) }), body, SECRET), 'raw');
});
Deno.test('X-Signature-V2 (sıralanmış JSON) qəbul olunur', async () => {
  const canonical = JSON.stringify({ decision: { a: 1, ünvan: 'Bakı' }, session_id: 's1', status: 'Approved', vendor_data: 'u1' });
  assert(await verifyDiditWebhook(req({ 'x-timestamp': now(), 'x-signature-v2': await hmacHex(SECRET, canonical) }), body, SECRET), 'v2');
});
Deno.test('səhv imza və köhnə timestamp rədd olunur', async () => {
  assert(!(await verifyDiditWebhook(req({ 'x-timestamp': now(), 'x-signature': 'deadbeef' }), body, SECRET)), 'bad sig');
  const old = String(Math.floor(Date.now() / 1000) - 3600);
  assert(!(await verifyDiditWebhook(req({ 'x-timestamp': old, 'x-signature': await hmacHex(SECRET, body) }), body, SECRET)), 'replay');
});
Deno.test('status xəritəsi', () => {
  assert(mapDiditStatus('Approved').status === 'verified', 'approved');
  assert(mapDiditStatus('Declined').status === 'rejected', 'declined');
  assert(mapDiditStatus('In Review').status === null, 'in review → admin növbəsi');
  assert(mapDiditStatus('Abandoned').status === 'rejected', 'abandoned');
});
Deno.test('qərardan yalnız maskalanmış nömrə', () => {
  const s = summarizeDecision({ id_verifications: [{ document_number: 'AA1234567' }], face_matches: [{ score: 0.913 }] });
  assert(s.idMasked === '•••••67', String(s.idMasked));
  assert(s.faceMatch === 91.3, String(s.faceMatch));
});
