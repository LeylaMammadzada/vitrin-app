-- Vitrin: SINAQ köməkçiləri (yalnız test üçün, prod-da işlətməyin).
-- SQL Editor-da lazım olan blokun hissəsini seçib işlədin.

-- 1) Test nömrəsini (994519212393) satıcı kimi təsdiqlə — KYC provayderi hələ yoxdur.
--    Əvvəlcə app-da bu nömrə ilə bir dəfə daxil olun ki, profil yaransın.
update public.profiles
   set kyc_status = 'verified', kyc_method = 'id-selfie', verified_at = now(), is_seller = true,
       full_name = coalesce(full_name, 'Leyla Test'), handle = coalesce(handle, 'leyla.test')
 where id = (select id from auth.users where phone = '994519212393');

-- 1b) İstəsəniz blogger da edin (elanı "Blogger qarderobu" bölməsinə qoya bilsin)
-- update public.profiles set is_blogger = true where id = (select id from auth.users where phone = '994519212393');

-- 2) Admin panel üçün hesab:
--    Authentication → Users → Add user → Create new user (e-poçt + parol, "Auto confirm" işarəli).
--    Sonra aşağıda e-poçtu dəyişib işlədin. İlk girişdə panel 2FA üçün QR göstərəcək.
insert into public.admin_users (user_id, role, full_name)
select id, 'admin', 'Leyla Məmmədzadə' from auth.users where email = 'SİZİN-EPOÇTUNUZ@example.com'
on conflict (user_id) do update set role = excluded.role;

-- 3) Yoxlama: nə qədər data var?
select (select count(*) from public.listings) as elanlar, (select count(*) from public.orders) as sifarisler,
       (select count(*) from public.messages) as mesajlar, (select count(*) from public.reports) as sikayetler;
