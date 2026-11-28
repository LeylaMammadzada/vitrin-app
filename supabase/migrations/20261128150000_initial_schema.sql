-- Vitrin: ilk sxem — profillər, KYC (şəxsiyyət yoxlaması), elanlar.
-- Hamısında RLS aktivdir. Anon açar ictimai olduğu üçün qoruma yalnız buradakı qaydalardır.

-- ---------- Tiplər ----------
create type public.kyc_status as enum ('none', 'pending', 'verified', 'rejected');
create type public.kyc_method as enum ('sima', 'id-selfie');
create type public.listing_category as enum ('clothing', 'tech');
create type public.listing_condition as enum ('new', 'like_new', 'good', 'fair');
create type public.listing_status as enum ('draft', 'active', 'reserved', 'sold', 'archived');

-- ---------- updated_at köməkçisi ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- Profillər ----------
-- Telefon nömrəsi burada saxlanmır (auth.users-də qalır), ona görə profil ictimai oxuna bilər.
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text check (char_length(full_name) <= 80),
  handle      text unique check (handle ~ '^[a-z0-9_.]{3,30}$'),
  avatar_url  text,
  bio         text check (char_length(bio) <= 300),
  city        text not null default 'Bakı',
  is_seller   boolean not null default false,
  kyc_status  public.kyc_status not null default 'none',
  kyc_method  public.kyc_method,
  verified_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Yeni istifadəçi SMS ilə ilk dəfə daxil olanda profil avtomatik yaranır
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;

create policy "Profillər hamıya görünür" on public.profiles
  for select using (true);

create policy "Öz profilini dəyişə bilər" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- İstifadəçi yalnız bu sütunları dəyişə bilər; kyc_status/verified_at/is_seller yalnız backend (service_role) dəyişir
revoke update on public.profiles from anon, authenticated;
grant update (full_name, handle, avatar_url, bio, city) on public.profiles to authenticated;

-- ---------- KYC müraciətləri ----------
create table public.kyc_submissions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles (id) on delete cascade,
  method         public.kyc_method not null,
  status         public.kyc_status not null default 'pending'
                 check (status in ('pending', 'verified', 'rejected')),
  -- Şəxsiyyət vəsiqəsi və selfie şəkillərinin private Storage yolları (URL yox)
  document_paths text[] not null default '{}',
  reject_reason  text,
  submitted_at   timestamptz not null default now(),
  reviewed_at    timestamptz
);

create index kyc_submissions_user_idx on public.kyc_submissions (user_id, submitted_at desc);

alter table public.kyc_submissions enable row level security;

create policy "Öz KYC müraciətlərini görür" on public.kyc_submissions
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Öz adına KYC müraciəti göndərir" on public.kyc_submissions
  for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'pending' and reviewed_at is null and reject_reason is null);
-- update/delete siyasəti yoxdur: nəticəni yalnız backend yazır.

-- Müraciət gələndə profil "gözləmədə" olur
create or replace function public.on_kyc_submitted()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles
     set kyc_status = 'pending', kyc_method = new.method
   where id = new.user_id and kyc_status <> 'verified';
  return new;
end;
$$;

create trigger kyc_submitted after insert on public.kyc_submissions
  for each row execute function public.on_kyc_submitted();

-- Backend müraciəti təsdiqləyəndə/rədd edəndə profil yenilənir
create or replace function public.on_kyc_reviewed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status and new.status in ('verified', 'rejected') then
    update public.profiles
       set kyc_status  = new.status,
           verified_at = case when new.status = 'verified' then now() else null end,
           is_seller   = (new.status = 'verified') or is_seller
     where id = new.user_id;
  end if;
  return new;
end;
$$;

create trigger kyc_reviewed after update on public.kyc_submissions
  for each row execute function public.on_kyc_reviewed();

-- ---------- Elanlar ----------
create table public.listings (
  id          uuid primary key default gen_random_uuid(),
  seller_id   uuid not null references public.profiles (id) on delete cascade,
  title       text not null check (char_length(title) between 3 and 120),
  description text check (char_length(description) <= 4000),
  category    public.listing_category not null,
  subcategory text,
  brand       text,
  condition   public.listing_condition not null,
  size        text,                 -- geyim üçün
  imei        text check (imei ~ '^[0-9]{15}$'), -- telefon üçün
  price       numeric(10, 2) not null check (price > 0),
  currency    text not null default 'AZN' check (currency = 'AZN'),
  photos      text[] not null default '{}',
  city        text not null default 'Bakı',
  status      public.listing_status not null default 'draft',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index listings_feed_idx on public.listings (status, category, created_at desc);
create index listings_seller_idx on public.listings (seller_id, created_at desc);

create trigger listings_updated_at before update on public.listings
  for each row execute function public.set_updated_at();

alter table public.listings enable row level security;

-- Aktiv/rezerv/satılmış elanları hamı görür; satıcı öz qaralamalarını da görür
create policy "Elanlar hamıya görünür" on public.listings
  for select using (status in ('active', 'reserved', 'sold') or (select auth.uid()) = seller_id);

-- Anti-fraud: yalnız şəxsiyyəti təsdiqlənmiş satıcı elan yerləşdirə bilər
create policy "Təsdiqlənmiş satıcı elan yaradır" on public.listings
  for insert to authenticated
  with check (
    (select auth.uid()) = seller_id
    and exists (select 1 from public.profiles p where p.id = seller_id and p.kyc_status = 'verified')
  );

create policy "Satıcı öz elanını dəyişir" on public.listings
  for update to authenticated
  using ((select auth.uid()) = seller_id)
  with check (
    (select auth.uid()) = seller_id
    and exists (select 1 from public.profiles p where p.id = seller_id and p.kyc_status = 'verified')
  );

create policy "Satıcı öz elanını silir" on public.listings
  for delete to authenticated using ((select auth.uid()) = seller_id);
