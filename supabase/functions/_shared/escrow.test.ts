// node --experimental-strip-types supabase/functions/_shared/escrow.test.ts
import { ACTIONS, canTransition, moneyActionFor, sellerPayout, targetFor, TRANSITIONS, type OrderStatus } from './escrow.ts';

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.error('FAIL', m); } else console.log('ok  ', m); };

ok(canTransition('pending_payment', 'paid_escrow'), 'ödəniş → pul bankda');
ok(!canTransition('pending_payment', 'completed'), 'ödənilməmiş sifariş tamamlana bilməz');
ok(!canTransition('completed', 'refunded'), 'tamamlanmış sifariş qaytarıla bilməz');
ok(!canTransition('refunded', 'completed'), 'qaytarılmış sifariş buraxıla bilməz');
ok(moneyActionFor('shipped', 'completed') === 'release', 'qəbul → release');
ok(moneyActionFor('disputed', 'refunded') === 'refund', 'mübahisə alıcı xeyrinə → refund');
ok(moneyActionFor('paid_escrow', 'shipped') === null, 'göndərmə pul hərəkəti deyil');
ok(moneyActionFor('completed', 'refunded') === null, 'icazəsiz keçiddə pul hərəkəti yoxdur');
ok(targetFor('cancel', 'pending_payment') === 'cancelled', 'ödənilməmiş ləğv → cancelled');
ok(targetFor('cancel', 'paid_escrow') === 'refunded', 'ödənilmiş ləğv → refunded');
ok(sellerPayout(900, 45) === 855, 'payout = məbləğ − komissiya');
ok(sellerPayout(10, 20) === 0, 'payout mənfi olmur');
for (const [a, { to }] of Object.entries(ACTIONS)) {
  ok(Object.values(TRANSITIONS).some((t) => t.includes(to as OrderStatus)), `action ${a} hədəfi əlçatandır`);
}
// SQL ilə eyni cədvəl (miqrasiyadakı escrow_can_transition)
const SQL_PAIRS = [
  ['pending_payment', 'paid_escrow'], ['pending_payment', 'cancelled'], ['paid_escrow', 'shipped'], ['paid_escrow', 'disputed'],
  ['paid_escrow', 'refunded'], ['shipped', 'delivered'], ['shipped', 'completed'], ['shipped', 'disputed'],
  ['delivered', 'completed'], ['delivered', 'disputed'], ['disputed', 'completed'], ['disputed', 'refunded'],
];
const tsPairs = Object.entries(TRANSITIONS).flatMap(([f, ts]) => ts.map((t) => `${f}>${t}`)).sort();
ok(JSON.stringify(tsPairs) === JSON.stringify(SQL_PAIRS.map(([f, t]) => `${f}>${t}`).sort()), 'TS cədvəli SQL ilə eynidir');
if (fails) { console.error(`${fails} test uğursuz`); process.exit(1); }
