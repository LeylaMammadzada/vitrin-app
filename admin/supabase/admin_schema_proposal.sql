-- Vitrin admin panel: Supabase sxem TƏKLİFİ (hələ tətbiq edilməyib).
-- İlkin sxem (profiles, kyc_submissions, listings) ayrıca PR-dadır. O birləşəndən sonra
-- bu fayl supabase/migrations/ altına köçürülüb ayrıca miqrasiya kimi işlədiləcək.

-- ---------- Admin rolları ----------
create type public.admin_role as enum ('admin', 'moderator');

create table public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       public.admin_role not null,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
-- Siyasət yoxdur: cədvəli yalnız service_role (Supabase dashboard) dəyişir.

-- Admin olmaq üçün iki şərt: admin_users-də sətir + bu sessiyada 2FA (aal2) keçilib.
create or replace function public.admin_role()
returns public.admin_role language sql stable security definer set search_path = '' as $$
  select a.role from public.admin_users a
   where a.user_id = auth.uid()
     and coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$$;

create or replace function public.is_staff() returns boolean language sql stable as $$
  select public.admin_role() is not null;
$$;

-- ---------- Audit jurnalı (yalnız əlavə olunur, silinmir) ----------
create table public.admin_audit_log (
  id         bigint generated always as identity primary key,
  admin_id   uuid not null references auth.users (id),
  action     text not null,
  target     text not null,
  note       text,
  at         timestamptz not null default now()
);
alter table public.admin_audit_log enable row level security;
create policy "Komanda jurnalı oxuyur" on public.admin_audit_log for select to authenticated using (public.is_staff());

-- ---------- Moderasiya sahələri ----------
alter table public.listings
  add column moderation text not null default 'pending' check (moderation in ('pending', 'approved', 'removed')),
  add column flags text[] not null default '{}',
  add column removal_reason text;
alter table public.profiles
  add column is_blogger boolean not null default false,
  add column blocked_at timestamptz,
  add column block_reason text;

-- ---------- Kateqoriyalar ----------
create table public.categories (
  id            uuid primary key default gen_random_uuid(),
  parent_id     uuid references public.categories (id),
  name          text not null,
  slug          text not null unique,
  active        boolean not null default true,
  requires_imei boolean not null default false,
  sort          int not null default 0
);
alter table public.categories enable row level security;
create policy "Aktiv kateqoriyalar hamıya görünür" on public.categories for select using (active or public.is_staff());

-- ---------- Sifarişlər, mübahisələr, IMEI, şikayətlər ----------
create type public.order_status as enum ('paid_escrow', 'shipped', 'delivered', 'completed', 'disputed', 'refunded', 'cancelled');

create table public.orders (
  id          text primary key,              -- VT-10482
  listing_id  uuid not null references public.listings (id),
  buyer_id    uuid not null references public.profiles (id),
  seller_id   uuid not null references public.profiles (id),
  amount      numeric(10, 2) not null,
  commission  numeric(10, 2) not null,
  status      public.order_status not null default 'paid_escrow',
  psp_payment_id text,                       -- bank/PSP tərəfindəki escrow ödənişi
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.disputes (
  id              uuid primary key default gen_random_uuid(),
  order_id        text not null references public.orders (id),
  opened_by       uuid not null references public.profiles (id),
  reason          text not null,
  message         text not null,
  seller_reply    text,
  status          text not null default 'open' check (status in ('open', 'released', 'refunded', 'partial')),
  resolution_note text,
  resolved_by     uuid references auth.users (id),
  opened_at       timestamptz not null default now(),
  resolved_at     timestamptz
);

create table public.imei_checks (
  id             uuid primary key default gen_random_uuid(),
  listing_id     uuid not null references public.listings (id) on delete cascade,
  imei           text not null,
  model_claimed  text,
  model_found    text,
  result         text not null check (result in ('clean', 'blacklisted', 'mismatch', 'icloud_locked', 'error')),
  source         text not null,
  admin_decision text check (admin_decision in ('confirmed', 'overridden')),
  checked_at     timestamptz not null default now()
);

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('listing', 'user', 'message')),
  target_id   text not null,
  reporter_id uuid not null references public.profiles (id),
  reason      text not null,
  details     text,
  status      text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz
);

alter table public.orders enable row level security;
alter table public.disputes enable row level security;
alter table public.imei_checks enable row level security;
alter table public.reports enable row level security;
create policy "Komanda sifarişləri görür" on public.orders for select to authenticated using (public.is_staff());
create policy "Komanda mübahisələri görür" on public.disputes for select to authenticated using (public.is_staff());
create policy "Komanda IMEI nəticələrini görür" on public.imei_checks for select to authenticated using (public.is_staff());
create policy "Komanda şikayətləri görür" on public.reports for select to authenticated using (public.is_staff());
-- Alıcı/satıcı siyasətləri (öz sifarişini görmək və s.) sifariş axını qurulanda əlavə olunacaq.

-- Admin KYC, profillər və elanları da görür
create policy "Komanda KYC müraciətlərini görür" on public.kyc_submissions for select to authenticated using (public.is_staff());

-- ---------- Admin əməliyyatları: hamısı RPC ilə, rol yoxlaması + audit ----------
create or replace function public.admin_review_kyc(p_id uuid, p_decision public.kyc_status, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid;
begin
  if public.admin_role() is null then raise exception 'not authorized'; end if;
  if p_decision not in ('verified', 'rejected') then raise exception 'bad decision'; end if;
  if p_decision = 'rejected' and coalesce(trim(p_reason), '') = '' then raise exception 'reason required'; end if;
  update public.kyc_submissions
     set status = p_decision, reject_reason = p_reason, reviewed_at = now()
   where id = p_id and status = 'pending'
  returning user_id into v_user;              -- on_kyc_reviewed trigger-i profili yeniləyir
  if v_user is null then raise exception 'already reviewed'; end if;
  insert into public.admin_audit_log (admin_id, action, target, note)
  values (auth.uid(), 'kyc_' || p_decision, v_user::text, p_reason);
end;
$$;

-- Qalan RPC-lər eyni nümunə ilə: admin_moderate_listing, admin_set_blocked, admin_set_blogger,
-- admin_set_verified (yalnız 'admin'), admin_decide_imei, admin_resolve_report, admin_upsert_category (yalnız 'admin').
-- Escrow (pulu burax / qaytar) RPC deyil: Edge Function `admin-resolve-dispute` admin_role() = 'admin'
-- yoxlayır, bank/PSP API-sini çağırır, uğurlu cavabdan sonra disputes/orders + audit yazır.
