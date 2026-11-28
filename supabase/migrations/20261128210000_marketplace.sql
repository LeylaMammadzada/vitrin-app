-- Vitrin: marketplace sxemi — elanlar (genişləndirmə), şəkillər (Storage), favoritlər,
-- sifarişlər + escrow statusları, mübahisələr, çat (Realtime), şikayətlər, IMEI, kateqoriyalar,
-- admin rolları + audit + admin RPC-ləri.
--
-- İlkin sxemdən (20261128150000_initial_schema.sql) SONRA işlədilir. Təkrar işlədilə bilməz (bir dəfəlik).
-- Ödəniş hələ MOCK-dur: app_config.payments_mode = 'mock'. Bank/PSP seçiləndən sonra 'psp' edilir
-- və pul əməliyyatları yalnız Edge Function (PSP webhook) vasitəsilə gedir.

create extension if not exists pg_trgm with schema extensions;

-- =====================================================================
-- 0. Konfiqurasiya
-- =====================================================================
create table public.app_config (
  key   text primary key,
  value text not null
);
alter table public.app_config enable row level security;
create policy "Konfiqurasiya hamıya görünür" on public.app_config for select using (true);
insert into public.app_config (key, value) values
  ('payments_mode', 'mock'),   -- mock | psp
  ('imei_mode', 'mock'),       -- mock | provider
  ('commission_pct', '0'),     -- komissiya hələ qərar verilməyib
  ('delivery_fee', '7');

create or replace function public.config(p_key text) returns text
language sql stable security definer set search_path = '' as $$
  select value from public.app_config where key = p_key;
$$;

-- =====================================================================
-- 1. Admin rolları, audit
-- =====================================================================
create type public.admin_role as enum ('admin', 'moderator');

create table public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       public.admin_role not null,
  full_name  text not null default '',
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
-- Siyasət yoxdur: cədvəli yalnız Supabase dashboard (service_role / SQL Editor) dəyişir.


-- Admin olmaq üçün iki şərt: admin_users-də sətir + bu sessiyada 2FA (aal2) keçilib.
create or replace function public.admin_role()
returns public.admin_role language sql stable security definer set search_path = '' as $$
  select a.role from public.admin_users a
   where a.user_id = auth.uid()
     and coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.admin_role() is not null;
$$;

-- Komanda bir-birinin adını görür (audit jurnalı üçün); yazmaq yenə yalnız dashboard-dan
create policy "Komanda admin siyahısını görür" on public.admin_users
  for select to authenticated using (public.is_staff());

-- Panel girişdə rolu öyrənmək üçün (2FA-dan əvvəl də işləyir, yalnız öz sətrini qaytarır)
create or replace function public.my_admin_role()
returns table (role public.admin_role, full_name text) language sql stable security definer set search_path = '' as $$
  select a.role, a.full_name from public.admin_users a where a.user_id = auth.uid();
$$;

create table public.admin_audit_log (
  id       bigint generated always as identity primary key,
  admin_id uuid not null references auth.users (id),
  action   text not null,
  target   text not null,
  note     text,
  at       timestamptz not null default now()
);
alter table public.admin_audit_log enable row level security;
create policy "Komanda jurnalı oxuyur" on public.admin_audit_log for select to authenticated using (public.is_staff());

create or replace function public.audit(p_action text, p_target text, p_note text default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.admin_audit_log (admin_id, action, target, note) values (auth.uid(), p_action, p_target, p_note);
$$;
revoke execute on function public.audit(text, text, text) from public, anon, authenticated;

-- =====================================================================
-- 2. Profil sahələri
-- =====================================================================
alter table public.profiles
  add column is_blogger   boolean not null default false,
  add column instagram    text check (instagram ~ '^@?[A-Za-z0-9_.]{1,30}$'),
  add column followers    int check (followers >= 0),
  add column district     text check (char_length(district) <= 40),
  add column rating       numeric(2, 1) check (rating between 0 and 5),
  add column sales_count  int not null default 0,
  add column blocked_at   timestamptz,
  add column block_reason text;

-- İstifadəçi özü yalnız bunları dəyişir (is_blogger, rating, blocked_* — yalnız backend/admin)
grant update (district, instagram) on public.profiles to authenticated;

create or replace function public.is_blocked(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select blocked_at is not null from public.profiles where id = p_user), false);
$$;

create policy "Komanda KYC müraciətlərini görür" on public.kyc_submissions
  for select to authenticated using (public.is_staff());

-- =====================================================================
-- 3. Kateqoriyalar
-- =====================================================================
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
create policy "Aktiv kateqoriyalar hamıya görünür" on public.categories
  for select using (active or public.is_staff());

insert into public.categories (name, slug, sort, requires_imei) values
  ('Qadın', 'qadin', 1, false), ('Kişi', 'kisi', 2, false), ('Uşaq', 'usaq', 3, false),
  ('Ev', 'ev', 4, false), ('Texnika', 'texnika', 5, false);
insert into public.categories (parent_id, name, slug, sort, requires_imei)
  select id, 'Telefonlar', 'telefonlar', 1, true from public.categories where slug = 'texnika';

-- =====================================================================
-- 4. Elanlar: əlavə sahələr, moderasiya, axtarış
-- =====================================================================
alter type public.listing_category add value if not exists 'other';

alter table public.listings
  add column section        text not null default 'second-hand'
                            check (section in ('second-hand', 'mall', 'handmade', 'bloggers')),
  add column department     text not null default 'Qadın'
                            check (department in ('Qadın', 'Kişi', 'Uşaq', 'Ev', 'Texnika')),
  add column color          text check (char_length(color) <= 40),
  add column material       text check (char_length(material) <= 40),
  add column worn_times     int check (worn_times between 0 and 999),
  add column retail_price   numeric(10, 2) check (retail_price > 0),
  add column district       text check (char_length(district) <= 40),
  add column imei_verified  boolean not null default false,
  add column moderation     text not null default 'pending' check (moderation in ('pending', 'approved', 'removed')),
  add column flags          text[] not null default '{}',
  add column removal_reason text,
  add column views          int not null default 0,
  add constraint listings_photos_max check (cardinality(photos) <= 8);

-- Post-moderasiya: elan dərhal görünür, admin şübhəlini silir ('removed')
create index listings_title_trgm on public.listings using gin (title extensions.gin_trgm_ops);
create index listings_section_idx on public.listings (section, department, created_at desc);

-- Satıcı yalnız bu sütunları yaza bilər (imei_verified, moderation, flags, views — yalnız backend)
revoke insert, update on public.listings from anon, authenticated;
grant insert (seller_id, title, description, category, subcategory, brand, condition, size, imei, price,
              photos, city, status, section, department, color, material, worn_times, retail_price, district)
  on public.listings to authenticated;
grant update (title, description, subcategory, brand, condition, size, price, photos, status,
              color, material, worn_times, retail_price, district)
  on public.listings to authenticated;

drop policy "Elanlar hamıya görünür" on public.listings;
drop policy "Təsdiqlənmiş satıcı elan yaradır" on public.listings;
drop policy "Satıcı öz elanını dəyişir" on public.listings;

create policy "Elanlar hamıya görünür" on public.listings
  for select using (
    (status in ('active', 'reserved', 'sold') and moderation <> 'removed' and not public.is_blocked(seller_id))
    or (select auth.uid()) = seller_id
    or public.is_staff()
  );

-- Anti-fraud: yalnız şəxsiyyəti təsdiqlənmiş, bloklanmamış satıcı elan yerləşdirir.
-- Mall bölməsi rəsmi mağazalar üçündür (VÖEN) — hələlik yalnız admin açır.
create policy "Təsdiqlənmiş satıcı elan yaradır" on public.listings
  for insert to authenticated
  with check (
    (select auth.uid()) = seller_id
    and section <> 'mall'
    and status in ('draft', 'active')
    and exists (select 1 from public.profiles p
                 where p.id = seller_id and p.kyc_status = 'verified' and p.blocked_at is null
                   and (section <> 'bloggers' or p.is_blogger))
  );

create policy "Satıcı öz elanını dəyişir" on public.listings
  for update to authenticated
  using ((select auth.uid()) = seller_id and moderation <> 'removed')
  with check (
    (select auth.uid()) = seller_id
    and status in ('draft', 'active', 'archived')   -- reserved/sold yalnız sifariş axını ilə
    and exists (select 1 from public.profiles p
                 where p.id = seller_id and p.kyc_status = 'verified' and p.blocked_at is null)
  );

-- Telefon elanında IMEI mütləqdir
create or replace function public.listings_check_imei()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.category = 'tech' and new.subcategory ilike 'telefon%' and new.imei is null then
    raise exception 'imei_required';
  end if;
  return new;
end;
$$;
create trigger listings_imei before insert or update on public.listings
  for each row execute function public.listings_check_imei();

-- Baxış sayı (hər açılışda +1, RLS-dən asılı olmadan)
create or replace function public.bump_listing_view(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.listings set views = views + 1 where id = p_id and status = 'active';
$$;

-- =====================================================================
-- 5. Storage: elan şəkilləri (public oxu), mübahisə sübutları (private)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('listing-photos', 'listing-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('dispute-evidence', 'dispute-evidence', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Yol: {user_id}/{fayl}. Yalnız təsdiqlənmiş satıcı öz qovluğuna yükləyir.
create policy "Satıcı elan şəkli yükləyir" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.kyc_status = 'verified' and p.blocked_at is null)
  );
create policy "Satıcı öz şəklini silir" on storage.objects
  for delete to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Mübahisə sübutu yükləyir" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'dispute-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Mübahisə sübutunu sahibi və komanda görür" on storage.objects
  for select to authenticated
  using (bucket_id = 'dispute-evidence' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_staff()));

-- =====================================================================
-- 6. Favoritlər
-- =====================================================================
create table public.favorites (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
create index favorites_listing_idx on public.favorites (listing_id);
alter table public.favorites enable row level security;
create policy "Öz favoritlərini görür" on public.favorites
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Favorit əlavə edir" on public.favorites
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Favorit silir" on public.favorites
  for delete to authenticated using ((select auth.uid()) = user_id);

-- =====================================================================
-- 7. Sifarişlər + escrow statusları
-- =====================================================================
-- pending_payment → paid_escrow (pul bankda/PSP-də saxlanılır) → shipped → delivered → completed (pul satıcıya)
--                                         ↘ disputed → completed | refunded          ↘ cancelled
create type public.order_status as enum
  ('pending_payment', 'paid_escrow', 'shipped', 'delivered', 'completed', 'disputed', 'refunded', 'cancelled');

create sequence public.order_number_seq start 10001;

create table public.orders (
  id             uuid primary key default gen_random_uuid(),
  number         text not null unique default ('VT-' || nextval('public.order_number_seq')),
  listing_id     uuid not null references public.listings (id),
  buyer_id       uuid not null references public.profiles (id),
  seller_id      uuid not null references public.profiles (id),
  amount         numeric(10, 2) not null check (amount > 0),   -- elanın qiyməti (sifariş anında)
  delivery_fee   numeric(10, 2) not null default 0,
  commission     numeric(10, 2) not null default 0,
  delivery       text not null check (delivery in ('courier', 'meetup')),
  address        text check (char_length(address) <= 300),
  pay_method     text not null check (pay_method in ('card', 'installment')),
  status         public.order_status not null default 'pending_payment',
  psp_payment_id text,                                         -- bank/PSP tərəfindəki escrow ödənişi
  paid_at        timestamptz,
  shipped_at     timestamptz,
  delivered_at   timestamptz,
  completed_at   timestamptz,
  cancelled_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (buyer_id <> seller_id)
);
create index orders_buyer_idx on public.orders (buyer_id, created_at desc);
create index orders_seller_idx on public.orders (seller_id, created_at desc);
-- Bir elan üçün eyni anda yalnız bir aktiv sifariş
create unique index orders_one_active_per_listing on public.orders (listing_id)
  where status in ('pending_payment', 'paid_escrow', 'shipped', 'delivered', 'disputed');

create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

alter table public.orders enable row level security;
create policy "Alıcı və satıcı öz sifarişini görür" on public.orders
  for select to authenticated
  using ((select auth.uid()) in (buyer_id, seller_id) or public.is_staff());
-- insert/update siyasəti yoxdur: hamısı aşağıdakı RPC-lərlə (status keçidləri yoxlanılır)

-- Sifariş yaradılır, elan rezerv olunur. Qiymət elandan götürülür (client-ə etibar edilmir).
create or replace function public.create_order(p_listing uuid, p_delivery text, p_pay_method text, p_address text default null)
returns public.orders language plpgsql security definer set search_path = '' as $$
declare
  v_l public.listings;
  v_o public.orders;
  v_fee numeric := case when p_delivery = 'courier' then coalesce(public.config('delivery_fee'), '0')::numeric else 0 end;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if public.is_blocked(auth.uid()) then raise exception 'blocked'; end if;
  select * into v_l from public.listings where id = p_listing for update;
  if v_l.id is null or v_l.status <> 'active' or v_l.moderation = 'removed' then raise exception 'listing_unavailable'; end if;
  if v_l.seller_id = auth.uid() then raise exception 'own_listing'; end if;
  if p_delivery = 'courier' and coalesce(trim(p_address), '') = '' then raise exception 'address_required'; end if;

  insert into public.orders (listing_id, buyer_id, seller_id, amount, delivery_fee, commission, delivery, address, pay_method)
  values (v_l.id, auth.uid(), v_l.seller_id, v_l.price, v_fee,
          round(v_l.price * coalesce(public.config('commission_pct'), '0')::numeric / 100, 2),
          p_delivery, p_address, p_pay_method)
  returning * into v_o;

  update public.listings set status = 'reserved' where id = v_l.id;
  return v_o;
end;
$$;

-- MOCK ödəniş: yalnız payments_mode = 'mock' olanda işləyir. PSP qoşulanda bu funksiya bağlanır,
-- status PSP webhook-u (Edge Function, service_role) ilə 'paid_escrow' olur.
create or replace function public.mock_pay_order(p_order uuid)
returns public.orders language plpgsql security definer set search_path = '' as $$
declare v_o public.orders;
begin
  if public.config('payments_mode') <> 'mock' then raise exception 'payments_not_mock'; end if;
  update public.orders
     set status = 'paid_escrow', paid_at = now(), psp_payment_id = 'mock-' || substr(md5(random()::text), 1, 10)
   where id = p_order and buyer_id = auth.uid() and status = 'pending_payment'
  returning * into v_o;
  if v_o.id is null then raise exception 'bad_state'; end if;
  return v_o;
end;
$$;

create or replace function public.seller_mark_shipped(p_order uuid)
returns public.orders language plpgsql security definer set search_path = '' as $$
declare v_o public.orders;
begin
  update public.orders set status = 'shipped', shipped_at = now()
   where id = p_order and seller_id = auth.uid() and status = 'paid_escrow'
  returning * into v_o;
  if v_o.id is null then raise exception 'bad_state'; end if;
  return v_o;
end;
$$;

-- Alıcı məhsulu qəbul edir → escrow satıcıya buraxılır (mock), elan "satılıb"
create or replace function public.buyer_confirm_order(p_order uuid)
returns public.orders language plpgsql security definer set search_path = '' as $$
declare v_o public.orders;
begin
  update public.orders
     set status = 'completed', completed_at = now(), delivered_at = coalesce(delivered_at, now())
   where id = p_order and buyer_id = auth.uid() and status in ('shipped', 'delivered')
  returning * into v_o;
  if v_o.id is null then raise exception 'bad_state'; end if;
  update public.listings set status = 'sold' where id = v_o.listing_id;
  update public.profiles set sales_count = sales_count + 1 where id = v_o.seller_id;
  -- payments_mode = 'psp' olanda: burada pul köçürülmür, Edge Function PSP-də "release" çağırır
  return v_o;
end;
$$;

-- Göndərilməmiş sifarişi alıcı ləğv edə bilər (ödənilibsə pul qaytarılır — mock)
create or replace function public.cancel_order(p_order uuid)
returns public.orders language plpgsql security definer set search_path = '' as $$
declare v_o public.orders;
begin
  update public.orders
     set status = case when status = 'paid_escrow' then 'refunded'::public.order_status else 'cancelled'::public.order_status end,
         cancelled_at = now()
   where id = p_order and auth.uid() in (buyer_id, seller_id) and status in ('pending_payment', 'paid_escrow')
  returning * into v_o;
  if v_o.id is null then raise exception 'bad_state'; end if;
  update public.listings set status = 'active' where id = v_o.listing_id and status = 'reserved';
  return v_o;
end;
$$;

-- =====================================================================
-- 8. Mübahisələr
-- =====================================================================
create table public.disputes (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references public.orders (id),
  opened_by       uuid not null references public.profiles (id),
  reason          text not null check (reason in ('not_as_described', 'not_received', 'fake', 'damaged', 'other')),
  message         text not null check (char_length(message) between 10 and 2000),
  evidence_paths  text[] not null default '{}' check (cardinality(evidence_paths) <= 6),
  seller_reply    text check (char_length(seller_reply) <= 2000),
  status          text not null default 'open' check (status in ('open', 'released', 'refunded', 'partial')),
  resolution_note text,
  resolved_by     uuid references auth.users (id),
  opened_at       timestamptz not null default now(),
  resolved_at     timestamptz
);
create unique index disputes_one_open on public.disputes (order_id) where status = 'open';
alter table public.disputes enable row level security;
create policy "Tərəflər və komanda mübahisəni görür" on public.disputes
  for select to authenticated
  using (public.is_staff() or exists (select 1 from public.orders o where o.id = order_id and (select auth.uid()) in (o.buyer_id, o.seller_id)));

-- Alıcı problem bildirir → pul donur (status disputed)
create or replace function public.open_dispute(p_order uuid, p_reason text, p_message text, p_evidence text[] default '{}')
returns public.disputes language plpgsql security definer set search_path = '' as $$
declare v_o public.orders; v_d public.disputes;
begin
  update public.orders set status = 'disputed'
   where id = p_order and buyer_id = auth.uid() and status in ('paid_escrow', 'shipped', 'delivered')
  returning * into v_o;
  if v_o.id is null then raise exception 'bad_state'; end if;
  -- Sübut faylları yalnız alıcının öz qovluğundan
  if exists (select 1 from unnest(p_evidence) e where split_part(e, '/', 1) <> auth.uid()::text) then
    raise exception 'bad_evidence_path';
  end if;
  insert into public.disputes (order_id, opened_by, reason, message, evidence_paths)
  values (p_order, auth.uid(), p_reason, p_message, coalesce(p_evidence, '{}'))
  returning * into v_d;
  return v_d;
end;
$$;

create or replace function public.seller_reply_dispute(p_dispute uuid, p_reply text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.disputes d set seller_reply = p_reply
    from public.orders o
   where d.id = p_dispute and o.id = d.order_id and o.seller_id = auth.uid() and d.status = 'open';
  if not found then raise exception 'bad_state'; end if;
end;
$$;

-- =====================================================================
-- 9. Çat (Supabase Realtime)
-- =====================================================================
create table public.conversations (
  id                   uuid primary key default gen_random_uuid(),
  listing_id           uuid not null references public.listings (id) on delete cascade,
  buyer_id             uuid not null references public.profiles (id) on delete cascade,
  seller_id            uuid not null references public.profiles (id) on delete cascade,
  last_message_at      timestamptz,
  last_message_preview text,
  created_at           timestamptz not null default now(),
  unique (listing_id, buyer_id),
  check (buyer_id <> seller_id)
);
create index conversations_buyer_idx on public.conversations (buyer_id, last_message_at desc);
create index conversations_seller_idx on public.conversations (seller_id, last_message_at desc);
alter table public.conversations enable row level security;
create policy "İştirakçılar söhbəti görür" on public.conversations
  for select to authenticated using ((select auth.uid()) in (buyer_id, seller_id) or public.is_staff());

create table public.messages (
  id                 uuid primary key default gen_random_uuid(),
  conversation_id    uuid not null references public.conversations (id) on delete cascade,
  sender_id          uuid not null references public.profiles (id) on delete cascade,
  body               text check (char_length(body) between 1 and 2000),
  offer_amount       numeric(10, 2) check (offer_amount > 0),
  flagged_sensitive  boolean not null default false,
  read_at            timestamptz,
  created_at         timestamptz not null default now(),
  check (body is not null or offer_amount is not null)
);
create index messages_conv_idx on public.messages (conversation_id, created_at);
alter table public.messages enable row level security;

create or replace function public.is_participant(p_conv uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversations c where c.id = p_conv and auth.uid() in (c.buyer_id, c.seller_id));
$$;

create policy "İştirakçılar mesajları görür" on public.messages
  for select to authenticated using (public.is_participant(conversation_id) or public.is_staff());
create policy "İştirakçı mesaj göndərir" on public.messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and public.is_participant(conversation_id)
    and not public.is_blocked((select auth.uid()))
    and read_at is null
  );
revoke update on public.messages from anon, authenticated;

-- Nömrə / kart / IBAN paylaşılırsa server tərəfdə də işarələnir (admin görür; app xəbərdarlıq göstərir).
-- App-dakı looksSensitive() ilə eyni qayda.
create or replace function public.looks_sensitive(p text) returns boolean
language sql immutable set search_path = '' as $$
  select p is not null and (
    p ~ '(\+?994|(^|\D)0)\s?\d{2}'
    or length(regexp_replace(p, '\D', '', 'g')) >= 9
    or p ~* '(kart|card|iban)'
  );
$$;

create or replace function public.on_message_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.flagged_sensitive := public.looks_sensitive(new.body);
  update public.conversations
     set last_message_at = new.created_at,
         last_message_preview = coalesce(left(new.body, 120), 'Qiymət təklifi: ' || new.offer_amount || ' ₼')
   where id = new.conversation_id;
  return new;
end;
$$;
create trigger messages_before_insert before insert on public.messages
  for each row execute function public.on_message_insert();

-- Elana görə söhbəti tap və ya yarat (satıcı elandan götürülür)
create or replace function public.start_conversation(p_listing uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_seller uuid; v_id uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select seller_id into v_seller from public.listings where id = p_listing and status in ('active', 'reserved');
  if v_seller is null then raise exception 'listing_unavailable'; end if;
  if v_seller = auth.uid() then raise exception 'own_listing'; end if;
  insert into public.conversations (listing_id, buyer_id, seller_id)
  values (p_listing, auth.uid(), v_seller)
  on conflict (listing_id, buyer_id) do nothing;
  select id into v_id from public.conversations where listing_id = p_listing and buyer_id = auth.uid();
  return v_id;
end;
$$;

create or replace function public.mark_conversation_read(p_conv uuid) returns void
language sql security definer set search_path = '' as $$
  update public.messages set read_at = now()
   where conversation_id = p_conv and sender_id <> auth.uid() and read_at is null
     and public.is_participant(p_conv);
$$;

-- Mesajlar siyahısı üçün: qarşı tərəf, elan, oxunmamış say (RLS çağıranın hüquqları ilə işləyir)
create view public.my_conversations with (security_invoker = true) as
select c.id,
       c.listing_id,
       case when c.buyer_id = auth.uid() then 'buying' else 'selling' end as role,
       case when c.buyer_id = auth.uid() then c.seller_id else c.buyer_id end as other_id,
       p.full_name as other_name,
       p.handle    as other_handle,
       l.title     as listing_title,
       l.price     as listing_price,
       l.photos[1] as listing_photo,
       c.last_message_at,
       c.last_message_preview,
       (select count(*) from public.messages m
         where m.conversation_id = c.id and m.sender_id <> auth.uid() and m.read_at is null)::int as unread
  from public.conversations c
  join public.profiles p on p.id = case when c.buyer_id = auth.uid() then c.seller_id else c.buyer_id end
  join public.listings l on l.id = c.listing_id
 where auth.uid() in (c.buyer_id, c.seller_id);

alter publication supabase_realtime add table public.messages;

-- =====================================================================
-- 10. Şikayətlər
-- =====================================================================
create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('listing', 'user', 'message')),
  target_id   text not null,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason      text not null check (char_length(reason) between 2 and 80),
  details     text check (char_length(details) <= 1000),
  status      text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz
);
-- Eyni şeyə eyni istifadəçidən bir açıq şikayət
create unique index reports_one_open on public.reports (reporter_id, target_type, target_id) where status = 'open';
alter table public.reports enable row level security;
create policy "Öz şikayətini və ya komanda görür" on public.reports
  for select to authenticated using ((select auth.uid()) = reporter_id or public.is_staff());
create policy "Şikayət göndərir" on public.reports
  for insert to authenticated
  with check ((select auth.uid()) = reporter_id and status = 'open' and resolved_at is null);

-- =====================================================================
-- 11. IMEI yoxlamaları
-- =====================================================================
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
alter table public.imei_checks enable row level security;
create policy "Satıcı öz IMEI nəticəsini, komanda hamısını görür" on public.imei_checks
  for select to authenticated
  using (public.is_staff() or exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = (select auth.uid())));

create or replace function public.luhn_ok(p text) returns boolean
language plpgsql immutable set search_path = '' as $$
declare s int := 0; d int;
begin
  if p !~ '^[0-9]{15}$' then return false; end if;
  for i in 1..15 loop
    d := substr(p, i, 1)::int;
    if i % 2 = 0 then d := d * 2; if d > 9 then d := d - 9; end if; end if;
    s := s + d;
  end loop;
  return s % 10 = 0;
end;
$$;

-- MOCK IMEI yoxlaması (imei_mode = 'mock'): Luhn düzgündürsə "clean". Provayder seçiləndən sonra
-- bu funksiya Edge Function ilə əvəz olunur (imei_mode = 'provider').
create or replace function public.check_listing_imei(p_listing uuid)
returns public.imei_checks language plpgsql security definer set search_path = '' as $$
declare v_l public.listings; v_c public.imei_checks;
begin
  select * into v_l from public.listings where id = p_listing and seller_id = auth.uid();
  if v_l.id is null or v_l.imei is null then raise exception 'not_found'; end if;
  if public.config('imei_mode') <> 'mock' then raise exception 'use_provider'; end if;
  insert into public.imei_checks (listing_id, imei, model_claimed, model_found, result, source)
  values (v_l.id, v_l.imei, v_l.title, case when public.luhn_ok(v_l.imei) then v_l.title end,
          case when public.luhn_ok(v_l.imei) then 'clean' else 'error' end, 'mock-luhn')
  returning * into v_c;
  update public.listings set imei_verified = (v_c.result = 'clean') where id = v_l.id;
  return v_c;
end;
$$;

-- =====================================================================
-- 12. Admin əməliyyatları (RPC): rol yoxlaması + audit
-- =====================================================================
-- Admin paneli üçün istifadəçilər + telefon (auth.users-dən; yalnız komanda)
create or replace function public.admin_list_profiles()
returns table (id uuid, full_name text, handle text, phone text, city text, is_seller boolean, is_blogger boolean,
               instagram text, followers int, kyc_status public.kyc_status, kyc_method public.kyc_method,
               verified_at timestamptz, blocked_at timestamptz, block_reason text, created_at timestamptz,
               rating numeric, sales_count int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'not authorized'; end if;
  return query
    select p.id, p.full_name, p.handle, u.phone::text, p.city, p.is_seller, p.is_blogger, p.instagram, p.followers,
           p.kyc_status, p.kyc_method, p.verified_at, p.blocked_at, p.block_reason, p.created_at, p.rating, p.sales_count
      from public.profiles p join auth.users u on u.id = p.id
     order by p.created_at desc;
end;
$$;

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
  perform public.audit('kyc_' || p_decision, v_user::text, p_reason);
end;
$$;

create or replace function public.admin_moderate_listing(p_id uuid, p_decision text, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.admin_role() is null then raise exception 'not authorized'; end if;
  if p_decision not in ('approved', 'removed') then raise exception 'bad decision'; end if;
  if p_decision = 'removed' and coalesce(trim(p_reason), '') = '' then raise exception 'reason required'; end if;
  update public.listings
     set moderation = p_decision, removal_reason = p_reason,
         status = case when p_decision = 'removed' then 'archived'::public.listing_status else status end
   where id = p_id;
  perform public.audit('listing_' || p_decision, p_id::text, p_reason);
end;
$$;

create or replace function public.admin_set_blocked(p_user uuid, p_blocked boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.admin_role() is null then raise exception 'not authorized'; end if;
  if p_blocked and coalesce(trim(p_reason), '') = '' then raise exception 'reason required'; end if;
  update public.profiles
     set blocked_at = case when p_blocked then now() end, block_reason = case when p_blocked then p_reason end
   where id = p_user;
  if p_blocked then
    update public.listings set status = 'archived' where seller_id = p_user and status = 'active';
  end if;
  perform public.audit(case when p_blocked then 'user_blocked' else 'user_unblocked' end, p_user::text, p_reason);
end;
$$;

create or replace function public.admin_set_blogger(p_user uuid, p_blogger boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.admin_role() is null then raise exception 'not authorized'; end if;
  update public.profiles set is_blogger = p_blogger where id = p_user;
  perform public.audit(case when p_blogger then 'blogger_on' else 'blogger_off' end, p_user::text);
end;
$$;

create or replace function public.admin_set_verified(p_user uuid, p_verified boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.admin_role() is distinct from 'admin' then raise exception 'admin only'; end if;
  update public.profiles
     set kyc_status = case when p_verified then 'verified'::public.kyc_status else 'none'::public.kyc_status end,
         verified_at = case when p_verified then now() end,
         is_seller = p_verified or is_seller
   where id = p_user;
  perform public.audit(case when p_verified then 'verified_manual' else 'verified_removed' end, p_user::text);
end;
$$;

create or replace function public.admin_decide_imei(p_id uuid, p_decision text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_c public.imei_checks;
begin
  if public.admin_role() is null then raise exception 'not authorized'; end if;
  update public.imei_checks set admin_decision = p_decision where id = p_id returning * into v_c;
  if v_c.id is null then raise exception 'not_found'; end if;
  if p_decision = 'confirmed' and v_c.result <> 'clean' then
    update public.listings set moderation = 'removed', removal_reason = 'IMEI yoxlaması: ' || v_c.result,
           status = 'archived', imei_verified = false
     where id = v_c.listing_id;
  elsif p_decision = 'overridden' then
    update public.listings set imei_verified = true where id = v_c.listing_id;
  end if;
  perform public.audit('imei_' || p_decision, v_c.imei);
end;
$$;

create or replace function public.admin_resolve_report(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.admin_role() is null then raise exception 'not authorized'; end if;
  if p_status not in ('actioned', 'dismissed') then raise exception 'bad status'; end if;
  update public.reports set status = p_status, resolved_at = now() where id = p_id and status = 'open';
  perform public.audit('report_' || p_status, p_id::text);
end;
$$;

create or replace function public.admin_upsert_category(p_id uuid, p_parent uuid, p_name text, p_slug text, p_active boolean, p_requires_imei boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.admin_role() is distinct from 'admin' then raise exception 'admin only'; end if;
  insert into public.categories (id, parent_id, name, slug, active, requires_imei, sort)
  values (coalesce(p_id, gen_random_uuid()), p_parent, p_name, p_slug, p_active, p_requires_imei,
          (select coalesce(max(sort), 0) + 1 from public.categories where parent_id is not distinct from p_parent))
  on conflict (id) do update set parent_id = excluded.parent_id, name = excluded.name, slug = excluded.slug,
                                 active = excluded.active, requires_imei = excluded.requires_imei;
  perform public.audit('category_upsert', p_name);
end;
$$;

-- Escrow mübahisəsi: MOCK rejimdə status dəyişir. PSP rejimində bu funksiya bağlıdır —
-- Edge Function `admin-resolve-dispute` (admin_role() = 'admin') PSP API-ni çağırır, sonra yazır.
create or replace function public.admin_resolve_dispute(p_id uuid, p_outcome text, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_d public.disputes;
begin
  if public.admin_role() is distinct from 'admin' then raise exception 'admin only'; end if;
  if public.config('payments_mode') <> 'mock' then raise exception 'use_psp_function'; end if;
  if p_outcome not in ('released', 'refunded') then raise exception 'bad outcome'; end if;
  if coalesce(trim(p_note), '') = '' then raise exception 'note required'; end if;
  update public.disputes set status = p_outcome, resolution_note = p_note, resolved_by = auth.uid(), resolved_at = now()
   where id = p_id and status = 'open' returning * into v_d;
  if v_d.id is null then raise exception 'already resolved'; end if;
  update public.orders
     set status = case when p_outcome = 'released' then 'completed'::public.order_status else 'refunded'::public.order_status end,
         completed_at = case when p_outcome = 'released' then now() end
   where id = v_d.order_id;
  update public.listings l
     set status = case when p_outcome = 'released' then 'sold'::public.listing_status else 'active'::public.listing_status end
    from public.orders o where o.id = v_d.order_id and l.id = o.listing_id;
  perform public.audit('dispute_' || p_outcome, v_d.order_id::text, p_note);
end;
$$;

-- Admin RPC-lərini anon çağıra bilməz (daxildə rol yoxlaması da var)
do $$
declare f text;
begin
  foreach f in array array[
    'admin_list_profiles()', 'admin_review_kyc(uuid, public.kyc_status, text)',
    'admin_moderate_listing(uuid, text, text)', 'admin_set_blocked(uuid, boolean, text)',
    'admin_set_blogger(uuid, boolean)', 'admin_set_verified(uuid, boolean)', 'admin_decide_imei(uuid, text)',
    'admin_resolve_report(uuid, text)', 'admin_upsert_category(uuid, uuid, text, text, boolean, boolean)',
    'admin_resolve_dispute(uuid, text, text)',
    'create_order(uuid, text, text, text)', 'mock_pay_order(uuid)', 'seller_mark_shipped(uuid)',
    'buyer_confirm_order(uuid)', 'cancel_order(uuid)', 'open_dispute(uuid, text, text, text[])',
    'seller_reply_dispute(uuid, text)', 'start_conversation(uuid)', 'mark_conversation_read(uuid)',
    'check_listing_imei(uuid)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
