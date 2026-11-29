-- =====================================================================
-- Vitrin — DEMO MAĞAZALAR (yerli butiklər, YENİ məhsullar, ölçü/rəng + stok).
-- SIRA: 20261129160000_shops.sql miqrasiyasından və demo-data.sql-dən SONRA. Təkrar işlətmək təhlükəsizdir.
-- Silmək: demo-data-remove.sql (mağazalar da daxil).
-- =====================================================================
begin;

create or replace function pg_temp.sid(k text) returns uuid language sql immutable as $$
  select (substr(md5('vitrin-seed:' || k), 1, 8) || '-' || substr(md5('vitrin-seed:' || k), 9, 4) || '-4' ||
          substr(md5('vitrin-seed:' || k), 14, 3) || '-a' || substr(md5('vitrin-seed:' || k), 18, 3) || '-' ||
          substr(md5('vitrin-seed:' || k), 21, 12))::uuid
$$;
create or replace function pg_temp.img(id text) returns text language sql immutable as $$
  select 'https://images.unsplash.com/photo-' || id || '?w=1000&q=80&auto=format&fit=crop'
$$;

insert into auth.users (instance_id, id, aud, role, phone, phone_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
select '00000000-0000-0000-0000-000000000000', pg_temp.sid(u.k), 'authenticated', 'authenticated', u.phone, now(),
       '{"provider":"phone","providers":["phone"],"demo":true}'::jsonb, jsonb_build_object('full_name', u.name), now() - interval '200 days', now(),
       '', '', '', ''
from (values
  ('shop_nergiz', '994500000201', 'Nərgiz Butik'),
  ('shop_denim',  '994500000202', 'Bakı Denim Co.'),
  ('shop_bags',   '994500000203', 'Lumière Bags'),
  ('shop_tech',   '994500000204', 'iStore Gənclik')
) as u(k, phone, name)
on conflict (id) do nothing;

insert into public.profiles (id) select pg_temp.sid(k) from unnest(array['shop_nergiz','shop_denim','shop_bags','shop_tech']) k
on conflict (id) do nothing;

update public.profiles p set
  full_name = v.name, shop_name = v.name, handle = v.handle, is_shop = true, is_seller = true,
  avatar_url = pg_temp.img(v.avatar), banner_url = pg_temp.img(v.banner), bio = v.bio, district = v.district, city = 'Bakı',
  instagram = v.handle, followers = v.followers, kyc_status = 'verified', kyc_method = 'id-selfie', verified_at = now() - interval '150 days',
  shop_categories = v.cats, rating = v.rating, review_count = v.reviews, sales_count = v.sales, created_at = now() - interval '200 days'
from (values
  ('shop_nergiz', 'Nərgiz Butik',   'nergiz.butik',   '1529626455594-4ff0802cfb7e', '1525507119028-ed4c629a60a3', 'Qadın geyimi · Türkiyə və İtaliya istehsalı. Hər gün yeni gələnlər. Bakı daxili çatdırılma 1 günə.', 'Nəsimi',    31200, array['Donlar','Pencəklər','Bluzlar'], 4.9, 214, 860),
  ('shop_denim',  'Bakı Denim Co.', 'bakudenim',      '1500648767791-00dcc994a43e', '1490481651871-ab68de25d43d', 'Cins və gündəlik geyim. Bütün ölçülər stokda. Dəyişdirmə 14 gün.',                                'Yasamal',   12400, array['Cinslər','Futbolkalar','Köynəklər'], 4.8, 96, 410),
  ('shop_bags',   'Lumière Bags',   'lumiere.az',     '1517841905240-472988babdf9', '1584917865442-de89df76afd3', 'Çanta və aksesuarlar. Orijinal dəri, zəmanətlə. Hədiyyə qablaşdırması pulsuz.',                    'Səbail',    18900, array['Çantalar','Aksesuarlar'], 5.0, 142, 530),
  ('shop_tech',   'iStore Gənclik', 'istore.genclik', '1507003211169-0a1dd7228f2d', '1556656793-08538906a9f8',    'Yeni Apple və Samsung. Rəsmi zəmanət 1 il, taksit 12 ayadək.',                                    'Nərimanov', 22700, array['Telefonlar','Qulaqlıqlar','Saatlar'], 4.9, 301, 1240)
) as v(k, name, handle, avatar, banner, bio, district, followers, cats, rating, reviews, sales)
where p.id = pg_temp.sid(v.k);

drop table if exists pg_temp.shop_listings;
create temp table shop_listings (k text, seller text, title text, descr text, cat public.listing_category, sub text, brand text,
  imei text, price numeric, retail numeric, photos text[], dept text, color text, material text, variants jsonb, days int);

insert into shop_listings values
('sn1','shop_nergiz','Atlas midi don','Yeni kolleksiya. Axıcı atlas parça, belində kəmər. Türkiyə istehsalı.','clothing','Qadın › Donlar','Nərgiz Butik',null,89,null,array['1515372039744-b8f02a3ae446'],'Qadın','Şampan','Atlas',
  '[{"size":"S","color":"Şampan","stock":3},{"size":"M","color":"Şampan","stock":5},{"size":"L","color":"Şampan","stock":2},{"size":"M","color":"Qara","stock":4}]',1),
('sn2','shop_nergiz','Klassik qadın pencəyi','Oversize kəsim, astarlı. Ofis və gündəlik üçün.','clothing','Qadın › Pencəklər','Nərgiz Butik',null,129,null,array['1594633312681-425c7b97ccd1'],'Qadın','Qara','Polyester',
  '[{"size":"S","color":"Qara","stock":2},{"size":"M","color":"Qara","stock":6},{"size":"M","color":"Bej","stock":3}]',2),
('sn3','shop_nergiz','Yay donu, çiçəkli','Yüngül viskoza, uzun. Yeni gəlib.','clothing','Qadın › Donlar','Nərgiz Butik',null,69,null,array['1572804013309-59a88b7e92f1'],'Qadın','Çiçəkli','Viskoza',
  '[{"size":"S","color":"Çiçəkli","stock":4},{"size":"M","color":"Çiçəkli","stock":4},{"size":"L","color":"Çiçəkli","stock":1}]',3),
('sn4','shop_nergiz','Trikotaj kardiqan','Yumşaq, isti. 3 rəngdə.','clothing','Qadın › Sviterlər','Nərgiz Butik',null,59,null,array['1434389677669-e08b4cac3105'],'Qadın','Krem','Akril',
  '[{"size":"Standart","color":"Krem","stock":6},{"size":"Standart","color":"Boz","stock":3},{"size":"Standart","color":"Qəhvəyi","stock":0}]',5),
('sd1','shop_denim','Mom jeans, yüksək bel','Klassik mavi, 100% pambıq cins.','clothing','Qadın › Cinslər','Bakı Denim Co.',null,75,null,array['1541099649105-f69ad21f3246'],'Qadın','Mavi','Cins',
  '[{"size":"26","color":"Mavi","stock":4},{"size":"27","color":"Mavi","stock":6},{"size":"28","color":"Mavi","stock":5},{"size":"30","color":"Mavi","stock":2}]',1),
('sd2','shop_denim','Basic futbolka','Qalın pambıq, forma saxlayır. Unisex.','clothing','Kişi › Futbolkalar','Bakı Denim Co.',null,25,null,array['1583743814966-8936f5b7be1a'],'Kişi','Ağ','Pambıq',
  '[{"size":"S","color":"Ağ","stock":10},{"size":"M","color":"Ağ","stock":12},{"size":"L","color":"Ağ","stock":8},{"size":"M","color":"Qara","stock":9}]',2),
('sd3','shop_denim','Düz kəsim kişi cinsi','Tünd mavi, elastik.','clothing','Kişi › Cinslər','Bakı Denim Co.',null,85,null,array['1542272604-787c3835535d'],'Kişi','Tünd mavi','Cins',
  '[{"size":"30","color":"Tünd mavi","stock":3},{"size":"32","color":"Tünd mavi","stock":5},{"size":"34","color":"Tünd mavi","stock":3}]',4),
('sb1','shop_bags','Dəri çiyin çantası','Orijinal dəri, İtaliya. Zəmanət 1 il.','clothing','Qadın › Çantalar','Lumière',null,189,null,array['1548036328-c9fa89d128fa'],'Qadın','Qəhvəyi','Dəri',
  '[{"size":"Standart","color":"Qəhvəyi","stock":3},{"size":"Standart","color":"Qara","stock":2}]',1),
('sb2','shop_bags','Mini çanta, zəncirli','Axşam üçün. Hədiyyə qutusu ilə.','clothing','Qadın › Çantalar','Lumière',null,99,null,array['1566150905458-1bf1fc113f0d'],'Qadın','Qəhvəyi','Eko-dəri',
  '[{"size":"Standart","color":"Qəhvəyi","stock":5},{"size":"Standart","color":"Bej","stock":4}]',3),
('sb3','shop_bags','Günəş eynəyi, klassik','UV400 qoruma, futlyarla.','clothing','Qadın › Aksesuarlar','Lumière',null,49,null,array['1511499767150-a48a237f0083'],'Qadın','Qara','Asetat',
  '[{"size":"Standart","color":"Qara","stock":8}]',6),
('st1','shop_tech','iPhone 15 128GB (yeni)','Rəsmi zəmanət 1 il. Bağlı qutu. Taksit mümkündür.','tech','Telefonlar','Apple','356781109876501',1899,null,array['1592750475338-74b7b21085ab'],'Texnika','Qara',null,
  '[{"size":"128 GB","color":"Qara","stock":4},{"size":"128 GB","color":"Mavi","stock":2},{"size":"256 GB","color":"Qara","stock":3}]',1),
('st2','shop_tech','AirPods Pro 2 (yeni)','Bağlı qutu, rəsmi zəmanət.','tech','Qulaqlıqlar','Apple',null,449,null,array['1600294037681-c80b4cb5b434'],'Texnika','Ağ',null,
  '[{"size":"USB-C","color":"Ağ","stock":7}]',2),
('st3','shop_tech','Samsung Galaxy S24 (yeni)','256GB, rəsmi zəmanət. Hədiyyə: örtük.','tech','Telefonlar','Samsung','352991107766554',1599,null,array['1610945415295-d9bbf067e59c'],'Texnika','Qara',null,
  '[{"size":"256 GB","color":"Qara","stock":3},{"size":"256 GB","color":"Bənövşəyi","stock":1}]',3),
('st4','shop_tech','Apple Watch SE (yeni)','44mm, GPS. Rəsmi zəmanət.','tech','Saatlar','Apple',null,529,null,array['1579586337278-3befd40fd17a'],'Texnika','Gümüşü',null,
  '[{"size":"40mm","color":"Gümüşü","stock":2},{"size":"44mm","color":"Gümüşü","stock":3}]',5);

insert into public.listings (id, seller_id, title, description, category, subcategory, brand, condition, imei, price, retail_price, photos, city, district,
  status, section, department, color, material, moderation, imei_verified, variants, stock, is_stocked, size, views, created_at, updated_at)
select pg_temp.sid('listing:' || l.k), pg_temp.sid(l.seller), l.title, l.descr, l.cat, l.sub, l.brand, 'new', l.imei, l.price, l.retail,
       (select array_agg(pg_temp.img(x)) from unnest(l.photos) x), 'Bakı', p.district, 'active', 'mall', l.dept, l.color, l.material, 'approved',
       l.imei is not null, l.variants, (select coalesce(sum((v->>'stock')::int), 0) from jsonb_array_elements(l.variants) v), true,
       (select string_agg(distinct v->>'size', ', ') from jsonb_array_elements(l.variants) v),
       40 + (abs(hashtext(l.k)) % 600), now() - make_interval(days => l.days), now() - make_interval(days => l.days)
from shop_listings l join public.profiles p on p.id = pg_temp.sid(l.seller)
on conflict (id) do nothing;

-- Leyla mağazaları izləyir
insert into public.follows (follower_id, seller_id)
select u.id, pg_temp.sid(s) from auth.users u, unnest(array['shop_nergiz','shop_bags']) s where u.phone = '994519212393'
on conflict do nothing;

select (select count(*) from public.profiles where is_shop) as mağazalar,
       (select count(*) from public.listings where is_stocked) as mağaza_məhsulları;
commit;
