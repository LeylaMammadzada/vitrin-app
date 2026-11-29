-- Platforma komissiyası: 5% (Leyla, 2026-11-29).
-- Komissiya satıcıdan tutulur: alıcı elanın qiymətini + çatdırılmanı ödəyir, satıcıya qiymət − 5% köçür.
-- Hesab create_order-də aparılır (orders.commission = round(price * commission_pct / 100, 2)),
-- Edge Function `payments` isə satıcıya `amount − commission` buraxır (_shared/escrow.ts → sellerPayout).
-- Supabase → SQL Editor-da bir dəfə işə salın (əvvəlki miqrasiyalardan sonra). Təkrar işə salmaq zərərsizdir.

insert into public.app_config (key, value) values ('commission_pct', '5')
on conflict (key) do update set value = excluded.value;

-- Hələ ödənilməmiş sifarişlər yeni faizlə yenidən hesablanır.
-- Ödənilmiş / tamamlanmış sifarişlərə toxunulmur: onlar köhnə şərtlə bağlanıb.
update public.orders
   set commission = round(amount * 5 / 100, 2)
 where status = 'pending_payment';
