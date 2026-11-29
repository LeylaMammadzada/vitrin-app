-- =====================================================================
-- Vitrin — NÜMUNƏ MƏLUMAT (demo / test). Prod-a çıxmazdan əvvəl "demo-data-remove.sql" ilə silin.
--
-- Nə yaradır:
--   * 6 satıcı (4 blogger + 2 telefon satıcısı) və 2 alıcı — hamısı uydurma adlardır, Bakı
--   * ~34 elan: qadın geyimi, ayaqqabı, çanta, aksesuar, telefon və texnika (Unsplash şəkilləri)
--   * Leyla (test nömrəsi 994519212393) üçün:
--       SATICI kimi: 7 elan, gələn sifarişlər (hər statusda), alıcılarla çatlar, rəylər
--       ALICI kimi: alışlar (ödəniş gözlənilir → tamamlandı, mübahisə, ləğv), çatlar, seçilmişlər, izləmələr
--   * Bildirişlər, look-lar, rəylər
--
-- Təkrar işlətmək təhlükəsizdir: sabit id-lər + "on conflict do nothing".
-- SIRA: bütün miqrasiyalardan SONRA (20261129150000_api_grants daxil).
-- Əvvəlcə app-da test nömrəsi ilə bir dəfə daxil olun ki, Leyla profili yaransın.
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

-- ---------- 1) İstifadəçilər (auth.users → profil trigger ilə yaranır) ----------
insert into auth.users (instance_id, id, aud, role, phone, phone_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
select '00000000-0000-0000-0000-000000000000', pg_temp.sid(u.k), 'authenticated', 'authenticated', u.phone, now(),
       '{"provider":"phone","providers":["phone"],"demo":true}'::jsonb, jsonb_build_object('full_name', u.name), now() - interval '120 days', now(),
       '', '', '', ''
from (values
  ('aysel',  '994500000101', 'Aysel Məmmədova'),
  ('nigar',  '994500000102', 'Nigar Əliyeva'),
  ('gunay',  '994500000103', 'Günay Həsənova'),
  ('lale',   '994500000104', 'Lalə Hüseynova'),
  ('elvin',  '994500000105', 'Elvin Quliyev'),
  ('resad',  '994500000106', 'Rəşad Babayev'),
  ('kamila', '994500000107', 'Kamilə İsmayılova'),
  ('murad',  '994500000108', 'Murad Kərimov')
) as u(k, phone, name)
on conflict (id) do nothing;

insert into public.profiles (id) select pg_temp.sid(k) from unnest(array['aysel','nigar','gunay','lale','elvin','resad','kamila','murad']) k
on conflict (id) do nothing;

update public.profiles p set
  full_name = v.name, handle = v.handle, avatar_url = pg_temp.img(v.avatar), bio = v.bio, city = 'Bakı', district = v.district,
  is_seller = v.seller, is_blogger = v.blogger, instagram = v.ig, followers = v.followers,
  kyc_status = case when v.seller then 'verified'::public.kyc_status else 'none'::public.kyc_status end,
  kyc_method = case when v.seller then 'id-selfie'::public.kyc_method end,
  verified_at = case when v.seller then now() - interval '90 days' end,
  created_at = now() - interval '120 days'
from (values
  ('aysel',  'Aysel Məmmədova',   'aysel.style',    '1494790108377-be9c29b29330', 'Moda blogeri · Qarderobumdan seçilmişlər. Hər şey orijinaldır, çeki var.', 'Nəsimi',     true,  true,  'aysel.style',   48200),
  ('nigar',  'Nigar Əliyeva',     'nigar.closet',   '1438761681033-6461ffad8d80', 'Minimal stil, premium brendlər. Bakı daxili görüş və kuryer.',           'Yasamal',    true,  true,  'nigar.closet',  23100),
  ('gunay',  'Günay Həsənova',    'gunay.vintage',  '1544005313-94ddf0286df2',    'Vintage və second-hand. Hər məhsul yuyulub, ütülənib.',                 'Xətai',      true,  true,  'gunay.vintage', 12800),
  ('lale',   'Lalə Hüseynova',    'lale.atelier',   '1534528741775-53994a69daeb', 'Əl işi çantalar və aksesuarlar. Sifarişlə də hazırlayıram.',            'Səbail',     true,  true,  'lale.atelier',  9400),
  ('elvin',  'Elvin Quliyev',     'elvin.tech',     '1507003211169-0a1dd7228f2d', 'Orijinal iPhone və Samsung. IMEI yoxlanılıb, zəmanət kağızı ilə.',      'Nərimanov',  true,  false, 'elvin.tech',    5100),
  ('resad',  'Rəşad Babayev',     'resad.mobile',   '1500648767791-00dcc994a43e', 'Telefon, qulaqlıq, saat. Batareya sağlamlığı göstərilir.',              'Binəqədi',   true,  false, null,            null),
  ('kamila', 'Kamilə İsmayılova', 'kamila.i',       '1517841905240-472988babdf9', null,                                                                       'Nəsimi',     false, false, null,            null),
  ('murad',  'Murad Kərimov',     'murad.k',        '1506794778202-cad84cf45f1d', null,                                                                       'Xəzər',      false, false, null,            null)
) as v(k, name, handle, avatar, bio, district, seller, blogger, ig, followers)
where p.id = pg_temp.sid(v.k);

-- Leyla: satıcı (KYC təsdiqli) + blogger. Profil yoxdursa bu blok heç nə etmir.
update public.profiles set
  kyc_status = 'verified', kyc_method = 'id-selfie', verified_at = coalesce(verified_at, now() - interval '30 days'),
  is_seller = true, is_blogger = true,
  full_name = coalesce(full_name, 'Leyla Məmmədzadə'),
  handle = coalesce(handle, 'leyla.vitrin'),
  avatar_url = coalesce(avatar_url, pg_temp.img('1531123897727-8f129e1688ce')),
  bio = coalesce(bio, 'Qarderobumu yeniləyirəm · Bakı · Görüş: Gənclik, 28 May'),
  district = coalesce(district, 'Nərimanov'),
  instagram = coalesce(instagram, 'leyla.vitrin'),
  followers = coalesce(followers, 15600)
where id = (select id from auth.users where phone = '994519212393');

-- ---------- 2) Elanlar ----------
-- (açar, satıcı, başlıq, təsvir, kateqoriya, alt kateqoriya, brend, vəziyyət, ölçü, IMEI, qiymət, mağaza qiyməti, şəkillər, bölmə, şöbə, rəng, material, status, günlər əvvəl, batareya)
drop table if exists pg_temp.seed_listings;
create temp table seed_listings (k text, seller text, title text, descr text, cat public.listing_category, sub text, brand text,
  cond public.listing_condition, size text, imei text, price numeric, retail numeric, photos text[], section text, dept text,
  color text, material text, status public.listing_status, days int, battery int);

insert into seed_listings values
-- Aysel (blogger)
('a1','aysel','Zara ağ midi don','Bir dəfə fotosessiyada geyinilib. Yüngül, astarlı, yay üçün ideal.','clothing','Qadın › Donlar','Zara','like_new','S',null,65,129,array['1595777457583-95e059d581b8'],'bloggers','Qadın','Ağ','Pambıq','active',1,null),
('a2','aysel','Massimo Dutti dəri pencək','Əsl dəri, qəhvəyi. 2 mövsüm geyinilib, cızıq yoxdur.','clothing','Qadın › Pencəklər','Massimo Dutti','good','M',null,240,520,array['1591047139829-d91aecb6caea'],'bloggers','Qadın','Qəhvəyi','Dəri','active',2,null),
('a3','aysel','Çiçəkli yay donu','Instagram-da “Bakı yayı” paylaşımındakı don. Uzun, axıcı parça.','clothing','Qadın › Donlar','Mango','like_new','M',null,55,119,array['1515372039744-b8f02a3ae446'],'bloggers','Qadın','Çiçəkli','Viskoza','active',3,null),
('a4','aysel','Çəhrayı lak tufli','Yalnız evdə sınamışam, ölçü uyğun gəlmədi. Qutusu ilə.','clothing','Qadın › Ayaqqabı','Bershka','new','38',null,45,79,array['1543163521-1bf539c55dd2'],'bloggers','Qadın','Çəhrayı','Lak dəri','active',4,null),
('a5','aysel','Ray-Ban günəş eynəyi','Orijinal, futlyar və salfetlə. Çeki var.','clothing','Qadın › Aksesuarlar','Ray-Ban','like_new',null,null,140,290,array['1511499767150-a48a237f0083'],'bloggers','Qadın','Qara','Asetat','active',6,null),
-- Nigar (blogger)
('n1','nigar','Bej klassik çanta','Minimal, hər geyimə uyğun. İçi təmizdir, künclərdə aşınma yoxdur.','clothing','Qadın › Çantalar','Charles & Keith','good',null,null,85,169,array['1584917865442-de89df76afd3'],'bloggers','Qadın','Bej','Eko-dəri','active',1,null),
('n2','nigar','Yun trikotaj sviter','İsti, yumşaq. Payız-qış üçün. Tük vermir.','clothing','Qadın › Sviterlər','COS','like_new','S',null,70,150,array['1434389677669-e08b4cac3105'],'bloggers','Qadın','Krem','Yun','active',2,null),
('n3','nigar','Levi''s 501 cins','Klassik düz kəsim, orta mavi. Uzunluğu qısaldılmayıb.','clothing','Qadın › Cinslər','Levi''s','good','W27 L30',null,60,140,array['1542272604-787c3835535d'],'bloggers','Qadın','Mavi','Cins','active',5,null),
('n4','nigar','Qəhvəyi dəri çanta','Böyük həcm, noutbuk da yerləşir. İtaliya istehsalı.','clothing','Qadın › Çantalar','Furla','good',null,null,180,420,array['1548036328-c9fa89d128fa'],'bloggers','Qadın','Qəhvəyi','Dəri','active',7,null),
('n5','nigar','Klassik qol saatı','Mineral şüşə, dəri kəmər. Batareyası yenidir.','clothing','Qadın › Aksesuarlar','Daniel Wellington','like_new',null,null,95,220,array['1523170335258-f5ed11844a49'],'bloggers','Qadın','Qızılı','Polad','active',9,null),
-- Günay (vintage)
('g1','gunay','Vintage yay donu','90-cı illər, sarı-qırmızı naxış. Əla vəziyyətdə.','clothing','Qadın › Donlar',null,'good','M',null,38,null,array['1572804013309-59a88b7e92f1'],'second-hand','Qadın','Sarı','Pambıq','active',1,null),
('g2','gunay','Çəhrayı axşam donu','Toy və ad günü üçün. Bir dəfə geyinilib, kimyəvi təmizləmədən keçib.','clothing','Qadın › Donlar',null,'like_new','S',null,90,null,array['1496747611176-843222e1e57c'],'second-hand','Qadın','Çəhrayı','Şifon','active',3,null),
('g3','gunay','Basic ağ futbolka','Qalın pambıq, forma saxlayır. 2 ədəd var.','clothing','Qadın › Futbolkalar','Uniqlo','good','M',null,12,29,array['1576566588028-4147f3842f27'],'second-hand','Qadın','Ağ','Pambıq','active',4,null),
('g4','gunay','Ağ sneaker','Rahat, gündəlik. Altı az yeyilib, təmizlənib.','clothing','Qadın › Ayaqqabı','Adidas','good','39',null,48,130,array['1549298916-b41d501d3772'],'second-hand','Qadın','Ağ','Dəri','active',6,null),
('g5','gunay','Qırmızı Nike krossovka','Limited rəng. Kolleksiyadan, az geyinilib.','clothing','Kişi › Ayaqqabı','Nike','like_new','42',null,120,260,array['1542291026-7eec264c27ff'],'second-hand','Kişi','Qırmızı','Tekstil','active',8,null),
-- Lalə (əl işi)
('l1','lale','Əl işi hörmə çanta','Təbii hörmə, dəri qulplar. Hər biri təkdir.','clothing','Qadın › Çantalar','Lalə Atelier','new',null,null,75,null,array['1590874103328-eac38a683ce7'],'handmade','Qadın','Bej','Rafiya','active',2,null),
('l2','lale','Mini dəri çanta','Əl ilə tikilib, zəncirli qayış. Sifarişlə rəng seçimi.','clothing','Qadın › Çantalar','Lalə Atelier','new',null,null,95,null,array['1566150905458-1bf1fc113f0d'],'handmade','Qadın','Qəhvəyi','Dəri','active',4,null),
('l3','lale','Gümüş üzük dəsti','925 əyar gümüş, 3 üzük. Hədiyyə qutusu ilə.','clothing','Qadın › Zinət əşyaları','Lalə Atelier','new','16-17',null,60,null,array['1599643478518-a784e5dc4c8f'],'handmade','Qadın','Gümüş','Gümüş','active',5,null),
('l4','lale','Mirvari boyunbağı','Şirin su mirvarisi, əl işi bağlama.','clothing','Qadın › Zinət əşyaları','Lalə Atelier','new',null,null,85,null,array['1617038220319-276d3cfab638'],'handmade','Qadın','Ağ','Mirvari','active',10,null),
-- Elvin (telefonlar)
('e1','elvin','iPhone 14 Pro 256GB','Deep Purple. Batareya 89%. Qutu, kabel. Heç təmir görməyib.','tech','Telefonlar','Apple','like_new',null,'356789104523871',1650,2399,array['1678652197831-2d180705cd2c'],'second-hand','Texnika','Bənövşəyi',null,'active',1,89),
('e2','elvin','iPhone 13 Pro 128GB','Sierra Blue. Ekranda qoruyucu şüşə olub, cızıq yoxdur.','tech','Telefonlar','Apple','good',null,'353918107264519',1180,1899,array['1632661674596-df8be070a5c5'],'second-hand','Texnika','Mavi',null,'active',2,85),
('e3','elvin','iPhone 12 64GB','Ağ. Batareya 82%. Ailə üçün ideal ikinci telefon.','tech','Telefonlar','Apple','good',null,'352066114872903',690,1299,array['1605236453806-6ff36851218e'],'second-hand','Texnika','Ağ',null,'active',4,82),
('e4','elvin','AirPods Pro (2-ci nəsil)','Orijinal, seriya nömrəsi yoxlanılır. Qutu və kabel.','tech','Qulaqlıqlar','Apple','like_new',null,null,290,499,array['1600294037681-c80b4cb5b434'],'second-hand','Texnika','Ağ',null,'active',3,null),
('e5','elvin','MacBook Air M1 8/256','Gümüşü. 120 dövr batareya. Klaviatura rus-ingilis.','tech','Noutbuklar','Apple','like_new',null,null,1350,2199,array['1517336714731-489689fd1ca8'],'second-hand','Texnika','Gümüşü',null,'active',6,null),
-- Rəşad (telefonlar)
('r1','resad','Samsung Galaxy S22 128GB','Phantom Black. Ekran tam təmiz. Şarj cihazı ilə.','tech','Telefonlar','Samsung','good',null,'351234106789042',720,1499,array['1610945415295-d9bbf067e59c'],'second-hand','Texnika','Qara',null,'active',1,90),
('r2','resad','iPhone 11 Pro 64GB','Midnight Green. Batareya 78%, qiymətə təsir edib.','tech','Telefonlar','Apple','fair',null,'353245109876543',520,null,array['1592750475338-74b7b21085ab'],'second-hand','Texnika','Yaşıl',null,'active',3,78),
('r3','resad','Sony WH-1000XM4 qulaqlıq','Səs-küy söndürmə əla işləyir. Futlyar ilə.','tech','Qulaqlıqlar','Sony','good',null,null,310,699,array['1505740420928-5e560c06d30e'],'second-hand','Texnika','Qara',null,'active',5,null),
('r4','resad','Apple Watch Series 7 45mm','Midnight. 3 kəmər hədiyyə. Batareya 91%.','tech','Saatlar','Apple','good',null,null,420,899,array['1579586337278-3befd40fd17a'],'second-hand','Texnika','Qara',null,'active',7,91),
('r5','resad','iPad 9-cu nəsil 64GB','Uşaq üçün alınıb, az işlənib. Örtüklə.','tech','Planşetlər','Apple','like_new',null,null,430,749,array['1544244015-0df4b3ffc6b0'],'second-hand','Texnika','Boz',null,'active',9,null),
-- Leyla (satıcı tərəfi)
('y1','leyla','Mango qara blazer','Ofis üçün. Bir neçə dəfə geyinilib, ütülənib.','clothing','Qadın › Pencəklər','Mango','like_new','S',null,70,159,array['1594633312681-425c7b97ccd1'],'bloggers','Qadın','Qara','Polyester','active',1,null),
('y2','leyla','Bej uzun palto','Klassik kəsim, kəmərli. Qış üçün isti.','clothing','Qadın › Paltolar','H&M','good','M',null,110,249,array['1485968579580-b6d095142e6e'],'bloggers','Qadın','Bej','Yun qarışıq','active',2,null),
('y3','leyla','Ağ yay donu','Yüngül, nazik qayışlı. Dəniz kənarı üçün.','clothing','Qadın › Donlar','Zara','like_new','S',null,50,99,array['1539008835657-9e8e9680c956'],'bloggers','Qadın','Ağ','Kətan','active',3,null),
('y4','leyla','Sneaker, ağ-boz','Rahat, gündəlik. 2 ay geyinilib.','clothing','Qadın › Ayaqqabı','New Balance','good','38',null,85,189,array['1560769629-975ec94e6a86'],'second-hand','Qadın','Ağ','Süet','reserved',5,null),
('y5','leyla','iPhone XR 64GB','Qırmızı. Batareya 80%. Qutusu yoxdur.','tech','Telefonlar','Apple','fair',null,'356123108765432',380,null,array['1510557880182-3d4d3cba35a5'],'second-hand','Texnika','Qırmızı',null,'reserved',6,80),
('y6','leyla','Mini çanta, qara','Axşam üçün. Zəncirli qayış.','clothing','Qadın › Çantalar','Aldo','like_new',null,null,55,129,array['1611312449408-fcece27cdbb7'],'bloggers','Qadın','Qara','Eko-dəri','sold',14,null),
('y7','leyla','Kətan köynək','Yay üçün, geniş kəsim. (qaralama)','clothing','Qadın › Köynəklər','COS','good','M',null,40,null,array['1618354691373-d851c5c3a990'],'second-hand','Qadın','Ağ','Kətan','draft',0,null),
-- Satılıb / rezerv (sifariş tarixçəsi üçün)
('a6','aysel','Trikotaj kardiqan','Yumşaq, oversize. (Leylaya satılıb)','clothing','Qadın › Sviterlər','Zara','good','M',null,40,89,array['1581044777550-4cfa60707c03'],'bloggers','Qadın','Boz','Pambıq','sold',20,null),
('n6','nigar','Qara sneaker','Platformalı. (Leyla almaq istəyir)','clothing','Qadın › Ayaqqabı','Puma','like_new','38',null,70,149,array['1595950653106-6c9ebd614d3a'],'bloggers','Qadın','Qara','Dəri','reserved',4,null),
('e6','elvin','Samsung Galaxy A54','128GB, ağ. Batareya 93%.','tech','Telefonlar','Samsung','like_new',null,'352999104455667',390,699,array['1598327105666-5b89351aff97'],'second-hand','Texnika','Ağ',null,'reserved',3,93),
('r6','resad','Sony qulaqlıq (ağ)','Simsiz, 30 saat batareya.','tech','Qulaqlıqlar','Sony','good',null,null,180,null,array['1606220945770-b5b6c2c55bf1'],'second-hand','Texnika','Ağ',null,'reserved',5,null),
('g6','gunay','Vintage cins gödəkcə','Oversize, 90-lar. (mübahisə nümunəsi)','clothing','Qadın › Pencəklər','Levi''s','good','L',null,55,null,array['1541099649105-f69ad21f3246'],'second-hand','Qadın','Mavi','Cins','reserved',10,null),
('l5','lale','Hörmə səbət çanta','(ləğv olunmuş sifariş nümunəsi)','clothing','Qadın › Çantalar','Lalə Atelier','new',null,null,65,null,array['1553062407-98eeb64c6a62'],'handmade','Qadın','Bej','Rafiya','active',12,null),
('a7','aysel','Ağ kətan köynək','(Leylanın ödəniş gözləyən sifarişi)','clothing','Qadın › Köynəklər','Massimo Dutti','like_new','S',null,45,99,array['1564584217132-2271feaeb3c5'],'bloggers','Qadın','Ağ','Kətan','reserved',2,null);

drop table if exists pg_temp.seed_users;
create temp table seed_users (k text, id uuid);
insert into seed_users select k, pg_temp.sid(k) from unnest(array['aysel','nigar','gunay','lale','elvin','resad','kamila','murad']) k;
insert into seed_users select 'leyla', id from auth.users where phone = '994519212393';

insert into public.listings (id, seller_id, title, description, category, subcategory, brand, condition, size, imei, price, retail_price,
  photos, city, district, status, section, department, color, material, moderation, imei_verified, battery_health, views, created_at, updated_at)
select pg_temp.sid('listing:' || l.k), u.id, l.title, l.descr, l.cat, l.sub, l.brand, l.cond, l.size, l.imei, l.price, l.retail,
       (select array_agg(pg_temp.img(x)) from unnest(l.photos) x), 'Bakı', p.district, l.status, l.section, l.dept, l.color, l.material,
       'approved', l.imei is not null, l.battery, 20 + (abs(hashtext(l.k)) % 400),
       now() - make_interval(days => l.days, hours => abs(hashtext(l.k)) % 20), now() - make_interval(days => l.days)
from seed_listings l join seed_users u on u.k = l.seller join public.profiles p on p.id = u.id
on conflict (id) do nothing;

-- ---------- 3) Sifarişlər ----------
-- (açar, elan, alıcı, status, çatdırılma, ünvan, günlər əvvəl)
drop table if exists pg_temp.seed_orders;
create temp table seed_orders (k text, listing text, buyer text, status public.order_status, delivery text, address text, days int);
insert into seed_orders values
-- Leyla ALICI kimi
('b1','a7','leyla','pending_payment','courier','Nərimanov r., Təbriz küç. 44', 0),
('b2','n6','leyla','paid_escrow','meetup',null, 1),
('b3','e6','leyla','shipped','courier','Nərimanov r., Təbriz küç. 44', 2),
('b4','r6','leyla','delivered','courier','Nərimanov r., Təbriz küç. 44', 4),
('b5','a6','leyla','completed','courier','Nərimanov r., Təbriz küç. 44', 18),
('b6','g6','leyla','disputed','courier','Nərimanov r., Təbriz küç. 44', 8),
('b7','l5','leyla','cancelled','meetup',null, 11),
-- Leyla SATICI kimi (gələn sifarişlər)
('s1','y4','kamila','paid_escrow','courier','Nəsimi r., Rəşid Behbudov küç. 12', 1),
('s2','y5','murad','shipped','courier','Xəzər r., Mərdəkan qəs., 5-ci döngə', 3),
('s3','y6','kamila','completed','meetup',null, 12);

insert into public.orders (id, listing_id, buyer_id, seller_id, amount, delivery_fee, commission, delivery, address, pay_method, status,
  paid_at, shipped_at, delivered_at, completed_at, cancelled_at, created_at, updated_at, courier_provider, courier_status, courier_ref)
select pg_temp.sid('order:' || o.k), li.id, b.id, li.seller_id, li.price,
       case when o.delivery = 'courier' then 5 else 0 end, round(li.price * 0.05, 2), o.delivery, o.address, 'card', o.status,
       case when o.status not in ('pending_payment','cancelled') then now() - make_interval(days => o.days) + interval '20 minutes' end,
       case when o.status in ('shipped','delivered','completed','disputed') then now() - make_interval(days => o.days) + interval '1 day' end,
       case when o.status in ('delivered','completed','disputed') then now() - make_interval(days => greatest(o.days - 2, 0)) end,
       case when o.status = 'completed' then now() - make_interval(days => greatest(o.days - 5, 0)) end,
       case when o.status = 'cancelled' then now() - make_interval(days => o.days) + interval '2 hours' end,
       now() - make_interval(days => o.days), now() - make_interval(days => greatest(o.days - 1, 0)),
       case when o.delivery = 'courier' and o.status in ('shipped','delivered','completed','disputed') then 'mock' end,
       case when o.delivery = 'courier' and o.status = 'shipped' then 'in_transit'
            when o.delivery = 'courier' and o.status in ('delivered','completed','disputed') then 'delivered' end,
       case when o.delivery = 'courier' and o.status in ('shipped','delivered','completed','disputed') then 'BK-' || (40000 + abs(hashtext(o.k)) % 9999) end
from seed_orders o join public.listings li on li.id = pg_temp.sid('listing:' || o.listing) join seed_users b on b.k = o.buyer
on conflict (id) do nothing;

-- Görüşlə təhvil üçün kod (ödənilmiş meetup)
insert into public.order_handover (order_id, code)
select pg_temp.sid('order:b2'), '482915' where exists (select 1 from public.orders where id = pg_temp.sid('order:b2'))
on conflict (order_id) do nothing;

-- Mübahisə
insert into public.disputes (id, order_id, opened_by, reason, message, status, opened_at)
select pg_temp.sid('dispute:b6'), o.id, o.buyer_id, 'not_as_described', 'Gödəkcənin qolunda şəkildə görünməyən ləkə var. Pulun qaytarılmasını istəyirəm.', 'open', now() - interval '6 days'
from public.orders o where o.id = pg_temp.sid('order:b6')
on conflict (id) do nothing;

-- ---------- 4) Rəylər (tamamlanmış sifarişlər + digər satıcılar üçün tarixçə) ----------
insert into public.reviews (id, order_id, seller_id, buyer_id, stars, body, created_at)
select pg_temp.sid('review:' || r.k), o.id, o.seller_id, o.buyer_id, r.stars, r.body, now() - make_interval(days => r.days)
from (values
  ('b5', 5, 'Kardiqan şəkildəki kimidir, çox tez çatdırdılar. Təşəkkürlər!', 12),
  ('s3', 5, 'Leyla çox mehribandır, çanta təzə kimidir. Tövsiyə edirəm.', 9)
) as r(k, stars, body, days)
join public.orders o on o.id = pg_temp.sid('order:' || r.k)
on conflict do nothing;

-- ---------- 5) Çatlar ----------
drop table if exists pg_temp.seed_convs;
create temp table seed_convs (k text, listing text, buyer text);
insert into seed_convs values
('c1','e1','leyla'),   -- Leyla iPhone 14 Pro haqqında soruşur
('c2','a2','leyla'),   -- Leyla dəri pencək üçün təklif
('c3','n6','leyla'),   -- sifariş verdiyi sneaker, görüş yeri
('c4','y1','kamila'),  -- Kamilə Leylanın blazerini soruşur
('c5','y2','murad'),   -- Murad palto üçün qiymət təklifi
('c6','y4','kamila');  -- Kamilə aldığı sneaker haqqında

insert into public.conversations (id, listing_id, buyer_id, seller_id, created_at)
select pg_temp.sid('conv:' || c.k), li.id, b.id, li.seller_id, now() - interval '3 days'
from seed_convs c join public.listings li on li.id = pg_temp.sid('listing:' || c.listing) join seed_users b on b.k = c.buyer
on conflict do nothing;

drop table if exists pg_temp.seed_msgs;
create temp table seed_msgs (conv text, n int, from_buyer boolean, body text, offer numeric, mins_ago int, read boolean);
insert into seed_msgs values
('c1',1,true ,'Salam! iPhone hələ satışdadır? Batareya neçə faizdir?',null,2900,true),
('c1',2,false,'Salam, bəli satışdadır. Batareya 89%-dir, heç təmir görməyib.',null,2880,true),
('c1',3,true ,'IMEI yoxlanılıb deyə yazılıb, kuryerlə göndərə bilərsiniz?',null,2860,true),
('c1',4,false,'Əlbəttə. Vitrin kuryeri ilə sabah çatdıraram, pul siz təsdiqləyənə qədər qorunur.',null,2850,false),
('c2',1,true ,'Salam Aysel xanım! Pencəyin qoltuq altı ölçüsü neçədir?',null,1500,true),
('c2',2,false,'Salam! 48 sm-dir, M ölçüsüdür, ortaq.',null,1490,true),
('c2',3,true ,null,210,1480,true),
('c2',4,false,'225 ola bilər, son qiymət 🙂',null,1400,false),
('c3',1,true ,'Salam, sifariş verdim. Görüş üçün 28 May metrosu uyğundur?',null,1300,true),
('c3',2,false,'Bəli, sabah saat 19:00-da çıxışda olaram. Təhvil kodunu unutmayın.',null,1290,true),
('c3',3,true ,'Əla, görüşərik!',null,1280,true),
('c4',1,true ,'Salam! Blazer S ölçüdür, çiyin eni neçədir?',null,180,true),
('c4',2,false,'Salam Kamilə, 38 sm-dir. Bədənə oturan kəsimdir.',null,170,true),
('c4',3,true ,'Yaxşı, bu axşam sifariş verəcəm 🙏',null,25,false),
('c5',1,true ,'Salam, palto üçün 95 ₼ olar?',null,600,true),
('c5',2,true ,null,95,598,false),
('c6',1,true ,'Salam, sneakerləri nə vaxt göndərəcəksiniz?',null,90,true),
('c6',2,false,'Salam! Bu gün kuryerə verirəm, axşama çatar.',null,80,true),
('c6',3,true ,'Təşəkkür edirəm 💛',null,12,false);

insert into public.messages (id, conversation_id, sender_id, body, offer_amount, read_at, created_at)
select pg_temp.sid('msg:' || m.conv || ':' || m.n), c.id, case when m.from_buyer then c.buyer_id else c.seller_id end,
       m.body, m.offer, case when m.read then now() - make_interval(mins => m.mins_ago - 1) end, now() - make_interval(mins => m.mins_ago)
from seed_msgs m join public.conversations c on c.id = pg_temp.sid('conv:' || m.conv)
order by m.conv, m.n
on conflict (id) do nothing;

-- ---------- 6) Seçilmişlər, izləmələr ----------
insert into public.favorites (user_id, listing_id)
select u.id, pg_temp.sid('listing:' || x) from seed_users u, unnest(array['e1','a2','n4','l2','r4']) x
where u.k = 'leyla' and exists (select 1 from public.listings where id = pg_temp.sid('listing:' || x))
on conflict do nothing;
insert into public.favorites (user_id, listing_id)
select u.id, pg_temp.sid('listing:' || x) from seed_users u, unnest(array['y1','y2','y3']) x
where u.k in ('kamila','murad') and exists (select 1 from public.listings where id = pg_temp.sid('listing:' || x))
on conflict do nothing;

insert into public.follows (follower_id, seller_id)
select f.id, s.id from seed_users f, seed_users s
where (f.k = 'leyla' and s.k in ('aysel','nigar','lale','elvin'))
   or (f.k in ('kamila','murad') and s.k in ('leyla','aysel','nigar'))
   or (f.k in ('aysel','nigar','gunay') and s.k = 'leyla')
on conflict do nothing;

-- ---------- 7) Look-lar (blogger obrazları) ----------
insert into public.looks (id, seller_id, title, cover, created_at)
select pg_temp.sid('look:' || l.k), u.id, l.title, pg_temp.img(l.cover), now() - make_interval(days => l.days)
from (values ('aysel1','aysel','Bakı yayı','1509631179647-0177331693ae',2), ('nigar1','nigar','Ofis minimal','1487222477894-8943e31ef7b2',3),
             ('leyla1','leyla','Həftəsonu obrazım','1490481651871-ab68de25d43d',1)) as l(k, seller, title, cover, days)
join seed_users u on u.k = l.seller
on conflict (id) do nothing;
insert into public.look_items (look_id, listing_id, sort)
select pg_temp.sid('look:' || i.look), pg_temp.sid('listing:' || i.listing), i.sort
from (values ('aysel1','a1',1),('aysel1','a4',2),('aysel1','a5',3),('nigar1','n2',1),('nigar1','n1',2),('nigar1','n5',3),
             ('leyla1','y1',1),('leyla1','y3',2)) as i(look, listing, sort)
where exists (select 1 from public.looks where id = pg_temp.sid('look:' || i.look))
  and exists (select 1 from public.listings where id = pg_temp.sid('listing:' || i.listing))
on conflict do nothing;

-- ---------- 8) Satıcı statistikası (rəy triggeri reytinqi hesablayır; satış sayı burada) ----------
update public.profiles p set sales_count = v.n
from (values ('aysel', 37), ('nigar', 21), ('gunay', 54), ('lale', 18), ('elvin', 63), ('resad', 29)) as v(k, n)
where p.id = pg_temp.sid(v.k);
update public.profiles set rating = v.r, review_count = greatest(review_count, v.c)
from (values ('aysel', 4.9, 31), ('nigar', 4.8, 17), ('gunay', 4.7, 40), ('lale', 5.0, 15), ('elvin', 4.9, 52), ('resad', 4.6, 22)) as v(k, r, c)
where id = pg_temp.sid(v.k);

-- ---------- 9) Leyla üçün bildirişlər ----------
insert into public.notifications (id, user_id, type, title, body, data, read_at, created_at)
select pg_temp.sid('notif:' || n.k), u.id, n.type, n.title, n.body, n.data::jsonb,
       case when n.read then now() - make_interval(mins => n.mins - 1) end, now() - make_interval(mins => n.mins)
from (values
  ('n1','order','Yeni sifariş: Sneaker, ağ-boz','Kamilə ödəniş etdi. Pul qorunur, 48 saat ərzində göndərin.','{}',false,60),
  ('n2','message','Kamilə İsmayılova','Təşəkkür edirəm 💛','{}',false,12),
  ('n3','order','Sifarişiniz yoldadır','Samsung Galaxy A54 kuryerə verildi.','{}',true,2800),
  ('n4','order','Sifariş çatdırıldı','Sony qulaqlığı yoxlayın və təsdiqləyin. Problem varsa mübahisə açın.','{}',false,5700),
  ('n5','review','Yeni rəy ★★★★★','Kamilə: “Leyla çox mehribandır, çanta təzə kimidir.”','{}',true,12900),
  ('n6','follow','Yeni izləyici','Aysel Məmmədova sizi izləyir.','{}',true,20000)
) as n(k, type, title, body, data, read, mins)
join seed_users u on u.k = 'leyla'
on conflict (id) do nothing;

-- ---------- Yoxlama ----------
select (select count(*) from public.profiles where id in (select id from seed_users)) as profillər,
       (select count(*) from public.listings where id in (select pg_temp.sid('listing:' || k) from seed_listings)) as elanlar,
       (select count(*) from public.orders where id in (select pg_temp.sid('order:' || k) from seed_orders)) as sifarişlər,
       (select count(*) from public.messages where id in (select pg_temp.sid('msg:' || conv || ':' || n) from seed_msgs)) as mesajlar,
       exists (select 1 from seed_users where k = 'leyla') as leyla_tapıldı;

commit;
