-- Google ilə qeydiyyat: yeni istifadəçinin profilinə Google-dan gələn ad və şəkli yaz.
-- Telefonla qeydiyyatda metadata boşdur, ona görə profil əvvəlki kimi yalnız id ilə yaranır.
-- Supabase → SQL Editor-da bir dəfə işə salın (20261128220000_kyc_payments_push-dan sonra).

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    nullif(left(coalesce(meta->>'full_name', meta->>'name', ''), 80), ''),
    nullif(coalesce(meta->>'avatar_url', meta->>'picture', ''), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
