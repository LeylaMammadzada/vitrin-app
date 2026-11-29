-- Hesabı silmək (App Store qaydası 5.1.1(v): hesab yaradan app-da hesabı app-ın içindən silmək mümkün olmalıdır).
-- Ardıcıllıq: 20261129060000_google_profile.sql-dən sonra SQL Editor-da işə salın.
--
-- Qayda:
--   * Aktiv sifariş (ödənilib, yolda, mübahisədə və s.) varsa — silmək olmur, əvvəl sifariş bağlanmalıdır.
--   * Heç sifarişi olmayan istifadəçi tam silinir (auth.users → profiles → elanlar, çat, seçilmişlər kaskadla).
--   * Bağlanmış sifarişi olan istifadəçi: maliyyə qeydləri qanunla saxlanılır, amma şəxsi məlumat silinir,
--     giriş üsulları silinir və hesab bloklanır (anonimləşdirmə).
-- Qeyd: Storage-dakı şəkillər (avatar, elan, KYC) SQL ilə yox, Storage API ilə silinməlidir — ayrıca iş.

create or replace function public.delete_my_account()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if exists (
    select 1 from public.orders o
    where (o.buyer_id = uid or o.seller_id = uid)
      and o.status in ('pending_payment', 'paid_escrow', 'shipped', 'delivered', 'disputed')
  ) then
    raise exception 'active_orders' using errcode = 'P0001';
  end if;

  -- Hər iki halda silinən şəxsi məlumatlar
  delete from public.push_tokens where user_id = uid;
  delete from public.notifications where user_id = uid;
  delete from public.favorites where user_id = uid;
  delete from public.kyc_submissions where user_id = uid;
  delete from public.conversations where buyer_id = uid or seller_id = uid;
  delete from public.listings l
    where l.seller_id = uid and not exists (select 1 from public.orders o where o.listing_id = l.id);
  update public.listings set status = 'archived' where seller_id = uid;

  if not exists (select 1 from public.orders o where o.buyer_id = uid or o.seller_id = uid) then
    begin
      delete from auth.users where id = uid;   -- profiles və qalan hər şey kaskadla
      return 'deleted';
    exception when foreign_key_violation then
      null; -- başqa cədvəl istinad edir → anonimləşdirməyə keç
    end;
  end if;

  update public.profiles
     set full_name = 'Silinmiş istifadəçi', handle = null, avatar_url = null, bio = null,
         is_seller = false, updated_at = now()
   where id = uid;

  delete from auth.identities where user_id = uid;
  delete from auth.sessions where user_id = uid;
  update auth.users
     set email = null, phone = null, raw_user_meta_data = '{}'::jsonb,
         banned_until = 'infinity'::timestamptz, updated_at = now()
   where id = uid;

  return 'anonymized';
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
