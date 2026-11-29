-- Lokal E2E icazə testi: app-ın etdiyi HƏR əməliyyatı real rollarla (anon / authenticated) yoxlayır.
-- İşlətmə: scripts/db-e2e.sh (stub + bütün miqrasiyalar + seed + bu fayl). Hər sətir "ERROR" verməməlidir.
\set ON_ERROR_STOP 0
\pset footer off
\set leyla '''f4b9522f-4d4b-4e10-982b-b10481a1e79a'''

create or replace function public.__sid(k text) returns uuid language sql immutable as $$
  select (substr(md5('vitrin-seed:' || k), 1, 8) || '-' || substr(md5('vitrin-seed:' || k), 9, 4) || '-4' ||
          substr(md5('vitrin-seed:' || k), 14, 3) || '-a' || substr(md5('vitrin-seed:' || k), 18, 3) || '-' ||
          substr(md5('vitrin-seed:' || k), 21, 12))::uuid $$;
grant execute on function public.__sid(text) to anon, authenticated;

-- ===================== QONAQ (anon) =====================
set role anon; select set_config('request.jwt.claim.sub', '', false);
\echo [anon] feed
select count(*) > 0 as feed_ok from public.listings l join public.profiles p on p.id = l.seller_id where l.status = 'active';
\echo [anon] categories, config, reviews, looks
select count(*) from public.categories; select value from public.app_config where key = 'commission_pct';
select count(*) from public.reviews; select count(*) from public.looks l left join public.look_items i on i.look_id = l.id;
\echo [anon] analytics insert
insert into public.analytics_events (user_id, anon_id, name, props, platform, app_version) values (null, 'anon-1', 'app_open', '{}', 'android', '1.0.0');
\echo [anon] bump view
select public.bump_listing_view(public.__sid('listing:a1'));
reset role;

-- ===================== LEYLA (authenticated) =====================
set role authenticated; select set_config('request.jwt.claim.sub', :leyla, false);
\echo [leyla] profil oxu + yenilə
select handle, kyc_status, is_blogger from public.profiles where id = :leyla;
update public.profiles set bio = 'Test bio', city = 'Bakı', district = 'Nərimanov', instagram = 'leyla.vitrin' where id = :leyla;
\echo [leyla] KYC status + müraciət
select status from public.kyc_submissions where user_id = :leyla;
insert into public.kyc_submissions (user_id, method) values (:leyla, 'id-selfie');

\echo [leyla] feed + elan detalı + baxış
select count(*) from public.listings where status = 'active';
select public.bump_listing_view(public.__sid('listing:e1'));
\echo [leyla] seçilmişlər
insert into public.favorites (user_id, listing_id) values (:leyla, public.__sid('listing:r3'));
select count(*) from public.favorites where user_id = :leyla;
delete from public.favorites where user_id = :leyla and listing_id = public.__sid('listing:r3');
\echo [leyla] izləmə
insert into public.follows (follower_id, seller_id) values (:leyla, public.__sid('resad'));
select count(*) from public.follows where follower_id = :leyla;
delete from public.follows where follower_id = :leyla and seller_id = public.__sid('resad');

\echo [leyla] SATICI: elan yarat (geyim + telefon), yenilə, arxivlə, qaralama sil
insert into public.listings (seller_id, title, description, category, subcategory, brand, color, size, condition, price, imei, photos, section, department, status)
values (:leyla, 'Test don', 'Təsvir', 'clothing', 'Qadın › Donlar', 'Zara', 'Qara', 'M', 'good', 40, null, '{}', 'bloggers', 'Qadın', 'active') returning id as new_listing \gset
insert into public.listings (seller_id, title, category, subcategory, condition, price, imei, battery_health, photos, section, department, status)
values (:leyla, 'Test iPhone', 'tech', 'Telefonlar', 'good', 500, '490154203237518', 88, '{}', 'second-hand', 'Texnika', 'active') returning id as new_phone \gset
select public.check_listing_imei(:'new_phone');
update public.listings set price = 45, title = 'Test don (yeni qiymət)' where id = :'new_listing';
update public.listings set status = 'archived' where id = :'new_listing';
update public.listings set status = 'active' where id = :'new_listing';
update public.listings set title = 'Kətan köynək', price = 42, status = 'active' where id = public.__sid('listing:y7');
insert into public.listings (seller_id, title, category, condition, price, photos, section, department, status, import_source, source_ref)
values (:leyla, 'IG qaralama', 'clothing', 'good', 10, '{}', 'second-hand', 'Qadın', 'draft', 'instagram', 'ig-1') returning id as draft_id \gset
delete from public.listings where id = :'draft_id' and status = 'draft';
\echo [leyla] look yarat
select public.create_look('Test look', array[public.__sid('listing:y1'), public.__sid('listing:y2')]::uuid[]);

\echo [leyla] çat: başla, yaz, təklif, oxu, siyahı
select public.start_conversation(public.__sid('listing:e2')) as conv \gset
insert into public.messages (conversation_id, sender_id, body) values (:'conv', :leyla, 'Salam, hələ satışdadır?');
insert into public.messages (conversation_id, sender_id, offer_amount) values (:'conv', :leyla, 1100);
select public.mark_conversation_read(public.__sid('conv:c1'));
select count(*) from public.my_conversations;
select count(*) from public.messages where conversation_id = public.__sid('conv:c4');

\echo [leyla] ALICI: sifariş → ödə → (satıcı göndərir) → təsdiq → rəy
select (public.create_order(public.__sid('listing:r1'), 'courier', 'card', 'Nərimanov r.')).id as ord \gset
select status from public.mock_pay_order(:'ord');
select count(*) from public.orders o join public.listings l on l.id = o.listing_id where o.buyer_id = :leyla or o.seller_id = :leyla;
reset role;
set role authenticated; select set_config('request.jwt.claim.sub', public.__sid('resad')::text, false);
\echo [resad] satıcı göndərir
select status from public.seller_mark_shipped(:'ord');
reset role;
set role authenticated; select set_config('request.jwt.claim.sub', :leyla, false);
\echo [leyla] qəbul təsdiqi + rəy
select status from public.buyer_confirm_order(:'ord');
select stars from public.submit_review(:'ord', 5, 'Əla satıcı');
select count(*) from public.reviews where seller_id = public.__sid('resad');
\echo [leyla] sifariş ləğvi (ödəniş gözləyən)
select status from public.cancel_order(public.__sid('order:b1'));
\echo [leyla] mübahisə (çatdırılmış sifariş)
select status from public.open_dispute(public.__sid('order:b4'), 'not_as_described', 'Qulaqlığın sol tərəfi işləmir', '{}');
select count(*) from public.disputes;
\echo [leyla] görüş kodu (alıcı) + təhvil
select code from public.order_handover where order_id = public.__sid('order:b2');
\echo [leyla] SATICI: gələn sifarişi göndər
select status from public.seller_mark_shipped(public.__sid('order:s1'));
\echo [leyla] MAĞAZA: variantla sifariş (stok azalır, elan aktiv qalır), ləğv (stok qayıdır)
select stock from public.listings where id = public.__sid('listing:sn1');
select (public.create_order_v2(public.__sid('listing:sn1'), 'courier', 'card', 'Nərimanov r.', '{"size":"M","color":"Şampan"}'::jsonb)).id as shop_ord \gset
select (public.create_order_v2(public.__sid('listing:sn1'), 'courier', 'card', 'Nərimanov r.', '{"size":"S","color":"Şampan"}'::jsonb)).id as shop_ord2 \gset
select status, stock, variants->1->>'stock' as m_stock from public.listings where id = public.__sid('listing:sn1');
select variant->>'size' from public.orders where id = :'shop_ord';
select status from public.cancel_order(:'shop_ord');
select status, stock, variants->1->>'stock' as m_stock_back from public.listings where id = public.__sid('listing:sn1');
\echo [leyla] mağaza vitrini oxu
select shop_name, banner_url is not null as banner from public.profiles where is_shop limit 2;
\echo [leyla] şikayət
insert into public.reports (target_type, target_id, reporter_id, reason, details) values ('listing', public.__sid('listing:r2'), :leyla, 'fake', 'Şübhəli');
\echo [leyla] push token upsert
insert into public.push_tokens (token, user_id, platform, last_seen_at) values ('ExponentPushToken[test]', :leyla, 'android', now())
  on conflict (token) do update set user_id = excluded.user_id, platform = excluded.platform, last_seen_at = excluded.last_seen_at;
delete from public.push_tokens where token = 'ExponentPushToken[test]';
\echo [leyla] bildirişlər
select count(*) from public.notifications where user_id = :leyla;
update public.notifications set read_at = now() where user_id = :leyla and read_at is null;
\echo [leyla] ödəniş hesabı (IBAN) upsert
insert into public.payout_accounts (user_id, holder_name, iban) values (:leyla, 'LEYLA MAMMADZADA', 'AZ21NABZ00000000137010001944')
  on conflict (user_id) do update set holder_name = excluded.holder_name, iban = excluded.iban;
select holder_name from public.payout_accounts where user_id = :leyla;
\echo [leyla] analitika
insert into public.analytics_events (user_id, anon_id, name, props, platform, app_version) values (:leyla, 'a', 'listing_view', '{}', 'android', '1.0.0');
\echo [leyla] ödənişlər / IMEI nəticələri oxu
select count(*) from public.payments; select count(*) from public.imei_checks;
\echo [leyla] admin funksiyaları BAĞLI olmalıdır (gözlənilən xəta: not_staff / permission)
select public.is_staff();
reset role;

-- ===================== Hesab silmə (yeni istifadəçi) =====================
insert into auth.users (id, phone) values ('00000000-0000-4000-a000-00000000dead', '994500009999');
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-4000-a000-00000000dead', false);
\echo [new] mağaza ol
select public.become_shop('Test Butik', '1234567890');
select is_shop, shop_name from public.profiles where id = '00000000-0000-4000-a000-00000000dead';
select voen = '1234567890' as oz_voen_gorunur from public.shop_legal;
select count(*) as profile_star_ok from (select * from public.profiles) x;
reset role; set role anon;
\echo [anon] VÖEN cədvəli bağlı olmalıdır
do $$ begin perform count(*) from public.shop_legal; raise exception 'VOEN_LEAK: anon shop_legal oxuya bildi';
exception when insufficient_privilege then raise notice 'ok: anon shop_legal bağlıdır'; end $$;
reset role;
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-4000-a000-00000000dead', false);
\echo [new] hesab sil
select public.delete_my_account();
reset role;
select count(*) as silindi_0 from auth.users where id = '00000000-0000-4000-a000-00000000dead';
drop function public.__sid(text);
