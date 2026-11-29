-- Vitrin: PRD-də qalan boşluqlar (audit 2026-11-29).
--   1. Axtarış: translit + sinonimlər ("ayfon" = "iphone" = "айфон")          FR-3.1, US-08
--   2. Rəy və reytinq (yalnız qəbul edilmiş sifarişdən sonra, 14 gün)          FR-6.2, US-13
--   3. Satıcını izləmək + yeni elan / qiymət düşdü bildirişləri               FR-3.3
--   4. 3 təsdiqlənmiş şikayət → hesab dondurulur                              FR-6.3
--   5. Satıcı 72 saatda göndərmirsə sifariş ləğv + ödənilməmiş sifariş vaxtı   US-09
--   6. Görüşdə QR / kod ilə təhvil təsdiqi                                    FR-5.2, US-11
--   7. Kuryer sahələri (partnyor inteqrasiyası üçün)                          FR-5.1
--   8. Satıcının ödəniş hesabı (IBAN / kart)                                  FR-4.4
--   9. Analitika hadisələri (funnel)                                          NFR Analitika
--  10. Instagram idxalı: qoşulmuş hesab + elan mənbəyi                        FR-2.8, US-07
--  11. Telefon: batareya faizi, IMEI provayder nəticəsi                      FR-2.7, US-05
--  12. Blogger "look" dəstləri                                                FR-3.4, US-14
--
-- Ardıcıllıq: 20261129100000_commission_5pct.sql-dən SONRA SQL Editor-da bir dəfə işə salın.

-- =====================================================================
-- 0. Konfiqurasiya
-- =====================================================================
insert into public.app_config (key, value) values
  ('seller_ship_hours', '72'),        -- ödənişdən sonra satıcı bu müddətdə göndərmirsə pul qaytarılır
  ('pending_payment_minutes', '60'),  -- ödənilməmiş sifariş bu müddətdən sonra ləğv olunur, elan açılır
  ('review_window_days', '14'),
  ('reports_to_freeze', '3'),
  ('courier_mode', 'mock')            -- mock | yango | <partnyor>
on conflict (key) do nothing;

-- =====================================================================
-- 1. Axtarış normallaşdırması
-- =====================================================================
-- App-dakı src/services/search.ts → normalizeSearch() ilə EYNİ qayda. Birini dəyişsəniz, digərini də.
create or replace function public.search_normalize(p text) returns text
language plpgsql immutable parallel safe set search_path = '' as $$
declare s text := lower(replace(coalesce(p, ''), 'İ', 'i'));
begin
  -- Kiril → latın (çoxhərfli əvvəl)
  s := replace(s, 'щ', 'sh'); s := replace(s, 'ш', 'sh'); s := replace(s, 'ч', 'ch');
  s := replace(s, 'ж', 'zh'); s := replace(s, 'ц', 'ts'); s := replace(s, 'ю', 'yu');
  s := replace(s, 'я', 'ya'); s := replace(s, 'ё', 'yo'); s := replace(s, 'х', 'kh');
  s := translate(s, 'абвгдезийклмнопрстуфыэъь', 'abvgdeziyklmnoprstufie');
  -- Azərbaycan hərfləri
  s := translate(s, 'əıöüşçğ', 'eiouscg');
  -- Latın translit variantları bir formaya
  s := replace(s, 'sh', 's'); s := replace(s, 'ch', 'c'); s := replace(s, 'zh', 'j'); s := replace(s, 'kh', 'x');
  s := regexp_replace(s, '[^a-z0-9]+', ' ', 'g');
  -- Marka sinonimləri (tam söz) — src/services/search.ts SYNONYMS ilə eyni
  s := regexp_replace(s, '\m(ayfon|aifon|ayfoun|ifon|iphon)\M', 'iphone', 'g');
  s := regexp_replace(s, '\m(samsunq|samsunk|samsng)\M', 'samsung', 'g');
  s := regexp_replace(s, '\m(ksiaomi|ksiomi|syaomi|siaomi|xiomi)\M', 'xiaomi', 'g');
  s := regexp_replace(s, '\m(eyrpods|eirpods|airpod)\M', 'airpods', 'g');
  s := regexp_replace(s, '\m(makbuk|macbuk|makbook)\M', 'macbook', 'g');
  s := regexp_replace(s, '\m(ayped|aipad)\M', 'ipad', 'g');
  s := regexp_replace(s, '\m(qalaksi|galaksi|galaxi)\M', 'galaxy', 'g');
  s := regexp_replace(s, '\m(pleystesn|pleisteysn)\M', 'playstation', 'g');
  s := regexp_replace(s, '\m(zaira)\M', 'zara', 'g');
  s := regexp_replace(s, '\m(nayk|naik)\M', 'nike', 'g');
  s := regexp_replace(s, '\m(adidaz)\M', 'adidas', 'g');
  return btrim(regexp_replace(s, '\s+', ' ', 'g'));
end;
$$;

alter table public.listings
  add column search_text text generated always as (
    public.search_normalize(coalesce(title, '') || ' ' || coalesce(brand, '') || ' ' || coalesce(subcategory, '') || ' ' || department)
  ) stored;
create index listings_search_trgm on public.listings using gin (search_text extensions.gin_trgm_ops);

-- =====================================================================
-- 2. Rəylər
-- =====================================================================
create table public.reviews (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null unique references public.orders (id) on delete cascade,  -- bir sifarişə bir rəy
  seller_id  uuid not null references public.profiles (id) on delete cascade,
  buyer_id   uuid not null references public.profiles (id) on delete cascade,
  stars      int not null check (stars between 1 and 5),
  body       text check (char_length(body) <= 1000),
  hidden     boolean not null default false,   -- admin gizlədə bilər
  created_at timestamptz not null default now()
);
create index reviews_seller_idx on public.reviews (seller_id, created_at desc);
alter table public.reviews enable row level security;
create policy "Rəylər hamıya görünür" on public.reviews
  for select using (not hidden or (select auth.uid()) in (buyer_id, seller_id) or public.is_staff());
-- insert/update yalnız RPC ilə

alter table public.profiles add column review_count int not null default 0;

create or replace function public.submit_review(p_order uuid, p_stars int, p_body text default null)
returns public.reviews language plpgsql security definer set search_path = '' as $$
declare v_o public.orders; v_r public.reviews;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into v_o from public.orders where id = p_order;
  if v_o.id is null or v_o.buyer_id <> auth.uid() then raise exception 'not_found'; end if;
  if v_o.status <> 'completed' then raise exception 'order_not_completed'; end if;
  if v_o.completed_at < now() - make_interval(days => coalesce(public.config('review_window_days'), '14')::int) then
    raise exception 'review_window_closed';
  end if;
  insert into public.reviews (order_id, seller_id, buyer_id, stars, body)
  values (v_o.id, v_o.seller_id, v_o.buyer_id, p_stars, nullif(btrim(p_body), ''))
  returning * into v_r;
  return v_r;
exception when unique_violation then
  raise exception 'already_reviewed';
end;
$$;

create or replace function public.refresh_seller_rating()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_seller uuid := coalesce(new.seller_id, old.seller_id);
begin
  update public.profiles p
     set rating = (select round(avg(stars)::numeric, 1) from public.reviews r where r.seller_id = v_seller and not r.hidden),
         review_count = (select count(*) from public.reviews r where r.seller_id = v_seller and not r.hidden)
   where p.id = v_seller;
  if tg_op = 'INSERT' then
    perform public.notify(new.seller_id, 'review', 'Yeni rəy: ' || repeat('★', new.stars),
                          coalesce(left(new.body, 140), 'Alıcı sifarişi qiymətləndirdi.'),
                          jsonb_build_object('url', '/store/' || new.seller_id));
  end if;
  return null;
end;
$$;
create trigger reviews_rating after insert or update or delete on public.reviews
  for each row execute function public.refresh_seller_rating();

create or replace function public.admin_hide_review(p_id uuid, p_hidden boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.admin_role() is null then raise exception 'not authorized'; end if;
  update public.reviews set hidden = p_hidden where id = p_id;
  perform public.audit(case when p_hidden then 'review_hide' else 'review_show' end, p_id::text);
end;
$$;

-- =====================================================================
-- 3. İzləmə + bildirişlər
-- =====================================================================
create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  seller_id   uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (follower_id, seller_id),
  check (follower_id <> seller_id)
);
create index follows_seller_idx on public.follows (seller_id);
alter table public.follows enable row level security;
-- Kim kimi izləyir — şəxsi məlumatdır: hər kəs yalnız öz izləmələrini görür; say profildədir
create policy "Öz izləmələrini görür" on public.follows
  for select to authenticated using ((select auth.uid()) = follower_id);
create policy "İzləyir" on public.follows
  for insert to authenticated with check ((select auth.uid()) = follower_id);
create policy "İzləməni dayandırır" on public.follows
  for delete to authenticated using ((select auth.uid()) = follower_id);

alter table public.profiles add column follower_count int not null default 0;

create or replace function public.refresh_follower_count()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_seller uuid := coalesce(new.seller_id, old.seller_id);
begin
  update public.profiles set follower_count = (select count(*) from public.follows f where f.seller_id = v_seller)
   where id = v_seller;
  return null;
end;
$$;
create trigger follows_count after insert or delete on public.follows
  for each row execute function public.refresh_follower_count();

-- Yeni aktiv elan → izləyicilərə; qiymət düşdü → elanı seçilmişlərə əlavə edənlərə
create or replace function public.notify_listing_events()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_name text; v_data jsonb := jsonb_build_object('url', '/product/' || new.id, 'listingId', new.id);
begin
  if new.status = 'active' and (tg_op = 'INSERT' or old.status = 'draft') then
    select coalesce(nullif(full_name, ''), '@' || handle, 'Satıcı') into v_name from public.profiles where id = new.seller_id;
    insert into public.notifications (user_id, type, title, body, data)
    select f.follower_id, 'follow', v_name || ' yeni elan qoydu', left(new.title, 80) || ' · ' || new.price || ' ₼', v_data
      from public.follows f where f.seller_id = new.seller_id;
  elsif tg_op = 'UPDATE' and new.status = 'active' and new.price < old.price then
    insert into public.notifications (user_id, type, title, body, data)
    select fav.user_id, 'price_drop', 'Qiymət düşdü', left(new.title, 80) || ': ' || old.price || ' → ' || new.price || ' ₼', v_data
      from public.favorites fav where fav.listing_id = new.id and fav.user_id <> new.seller_id;
  end if;
  return null;
end;
$$;
create trigger listings_notify after insert or update of status, price on public.listings
  for each row execute function public.notify_listing_events();

-- =====================================================================
-- 4. Şikayət → dondurma
-- =====================================================================
create or replace function public.admin_resolve_report(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_r public.reports; v_user uuid; v_count int;
begin
  if public.admin_role() is null then raise exception 'not authorized'; end if;
  if p_status not in ('actioned', 'dismissed') then raise exception 'bad status'; end if;
  update public.reports set status = p_status, resolved_at = now() where id = p_id and status = 'open'
  returning * into v_r;
  perform public.audit('report_' || p_status, p_id::text);
  if v_r.id is null or p_status <> 'actioned' then return; end if;

  v_user := case v_r.target_type
    when 'user' then v_r.target_id::uuid
    when 'listing' then (select seller_id from public.listings where id::text = v_r.target_id)
    when 'message' then (select sender_id from public.messages where id::text = v_r.target_id)
  end;
  if v_user is null then return; end if;

  select count(distinct r.reporter_id) into v_count from public.reports r
   where r.status = 'actioned' and (
         (r.target_type = 'user' and r.target_id = v_user::text)
      or (r.target_type = 'listing' and r.target_id in (select id::text from public.listings where seller_id = v_user))
      or (r.target_type = 'message' and r.target_id in (select id::text from public.messages where sender_id = v_user)));

  if v_count >= coalesce(public.config('reports_to_freeze'), '3')::int then
    update public.profiles set blocked_at = coalesce(blocked_at, now()),
                               block_reason = coalesce(block_reason, v_count || ' təsdiqlənmiş şikayət (avtomatik)')
     where id = v_user;
    perform public.audit('auto_freeze', v_user::text, v_count || ' şikayət');
  end if;
end;
$$;

-- =====================================================================
-- 5. Vaxtı keçmiş sifarişlər (cron → Edge Function payments, action auto_release)
-- =====================================================================
create or replace function public.orders_due_for_cancel()
returns setof public.orders language sql stable security definer set search_path = '' as $$
  select o.* from public.orders o
   where (o.status = 'paid_escrow'
          and o.paid_at < now() - make_interval(hours => coalesce(public.config('seller_ship_hours'), '72')::int))
      or (o.status = 'pending_payment'
          and o.created_at < now() - make_interval(mins => coalesce(public.config('pending_payment_minutes'), '60')::int));
$$;
revoke execute on function public.orders_due_for_cancel() from public, anon, authenticated;
grant execute on function public.orders_due_for_cancel() to service_role;

-- =====================================================================
-- 6. Görüşdə təhvil kodu (QR)
-- =====================================================================
-- Kod YALNIZ satıcıya görünür. Alıcı satıcının ekranındakı QR-ı skan edir (və ya 6 rəqəmi yazır) →
-- sifariş "Çatdırıldı" olur, 48 saatlıq yoxlama müddəti başlayır.
create table public.order_handover (
  order_id   uuid primary key references public.orders (id) on delete cascade,
  code       text not null check (code ~ '^\d{6}$'),
  attempts   int not null default 0,
  used_at    timestamptz,
  created_at timestamptz not null default now()
);
alter table public.order_handover enable row level security;
create policy "Satıcı təhvil kodunu görür" on public.order_handover
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.seller_id = (select auth.uid())));

create or replace function public.create_handover_code()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.delivery = 'meetup' and new.status = 'paid_escrow' and old.status is distinct from 'paid_escrow' then
    insert into public.order_handover (order_id, code)
    values (new.id, lpad((floor(random() * 1000000))::int::text, 6, '0'))
    on conflict (order_id) do nothing;
  end if;
  return null;
end;
$$;
create trigger orders_handover after update of status on public.orders
  for each row execute function public.create_handover_code();

create or replace function public.confirm_handover(p_order uuid, p_code text)
returns public.orders language plpgsql security definer set search_path = '' as $$
declare v_o public.orders; v_h public.order_handover;
begin
  select * into v_o from public.orders where id = p_order for update;
  if v_o.id is null or v_o.buyer_id <> auth.uid() then raise exception 'not_found'; end if;
  if v_o.delivery <> 'meetup' or v_o.status not in ('paid_escrow', 'shipped') then raise exception 'bad_state'; end if;
  select * into v_h from public.order_handover where order_id = p_order for update;
  if v_h.order_id is null then raise exception 'no_code'; end if;
  if v_h.attempts >= 5 then raise exception 'too_many_attempts'; end if;
  if v_h.code <> regexp_replace(coalesce(p_code, ''), '\D', '', 'g') then
    update public.order_handover set attempts = attempts + 1 where order_id = p_order;
    return null;  -- səhv kod (exception istifadə etmirik ki, cəhd sayı yadda qalsın)
  end if;
  update public.order_handover set used_at = now() where order_id = p_order;
  if v_o.status = 'paid_escrow' then
    update public.orders set status = 'shipped', shipped_at = now() where id = p_order;
  end if;
  update public.orders set status = 'delivered', delivered_at = now() where id = p_order returning * into v_o;
  return v_o;
end;
$$;

-- =====================================================================
-- 7. Kuryer (Edge Function `courier` yazır)
-- =====================================================================
alter table public.orders
  add column courier_provider     text,
  add column courier_ref          text,
  add column courier_status       text,
  add column courier_tracking_url text,
  add column courier_eta          timestamptz;
create unique index orders_courier_ref on public.orders (courier_provider, courier_ref) where courier_ref is not null;

-- =====================================================================
-- 8. Satıcının ödəniş hesabı
-- =====================================================================
create table public.payout_accounts (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  holder_name text not null check (char_length(holder_name) between 3 and 80),
  iban        text check (iban ~ '^AZ\d{2}[A-Z]{4}[A-Z0-9]{20}$'),
  card_last4  text check (card_last4 ~ '^\d{4}$'),    -- tam kart nömrəsi bizdə saxlanılmır (PCI DSS)
  card_token  text,                                    -- bank/PSP tokeni (yalnız backend yazır)
  verified_at timestamptz,
  updated_at  timestamptz not null default now(),
  check (iban is not null or card_last4 is not null)
);
alter table public.payout_accounts enable row level security;
create policy "Öz ödəniş hesabını görür" on public.payout_accounts
  for select to authenticated using ((select auth.uid()) = user_id or public.admin_role() = 'admin');
create policy "Öz ödəniş hesabını yazır" on public.payout_accounts
  for insert to authenticated with check ((select auth.uid()) = user_id and verified_at is null and card_token is null);
create policy "Öz ödəniş hesabını dəyişir" on public.payout_accounts
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
revoke update on public.payout_accounts from anon, authenticated;
grant update (user_id, holder_name, iban, card_last4, updated_at) on public.payout_accounts to authenticated;
create trigger payout_accounts_updated_at before update on public.payout_accounts
  for each row execute function public.set_updated_at();
-- Hesab dəyişəndə təsdiq sıfırlanır (bank yenidən yoxlayır)
create or replace function public.payout_reset_verified()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.iban is distinct from old.iban or new.card_last4 is distinct from old.card_last4 then
    new.verified_at := null;
  end if;
  return new;
end;
$$;
create trigger payout_accounts_reset before update on public.payout_accounts
  for each row execute function public.payout_reset_verified();

-- =====================================================================
-- 9. Analitika
-- =====================================================================
create table public.analytics_events (
  id         bigint generated always as identity primary key,
  user_id    uuid references public.profiles (id) on delete set null,
  anon_id    text check (char_length(anon_id) <= 64),
  name       text not null check (name ~ '^[a-z][a-z0-9_]{1,48}$'),
  props      jsonb not null default '{}' check (octet_length(props::text) <= 4000),
  platform   text check (platform in ('ios', 'android', 'web')),
  app_version text check (char_length(app_version) <= 20),
  created_at timestamptz not null default now()
);
create index analytics_events_name_idx on public.analytics_events (name, created_at desc);
alter table public.analytics_events enable row level security;
create policy "Hadisə yazır" on public.analytics_events
  for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));
create policy "Komanda hadisələri oxuyur" on public.analytics_events
  for select to authenticated using (public.is_staff());

-- Admin hesabatı: son N gündə funnel
create or replace function public.admin_funnel(p_days int default 30)
returns table (step text, users bigint, events bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.admin_role() is null then raise exception 'not authorized'; end if;
  return query
    select e.name, count(distinct coalesce(e.user_id::text, e.anon_id)), count(*)
      from public.analytics_events e
     where e.created_at > now() - make_interval(days => p_days)
       and e.name in ('app_open', 'otp_sent', 'signed_in', 'kyc_started', 'kyc_verified', 'listing_started',
                      'listing_published', 'listing_viewed', 'checkout_started', 'order_paid', 'order_completed')
     group by e.name;
end;
$$;

-- =====================================================================
-- 10. Instagram idxalı
-- =====================================================================
-- Token yalnız serverdə (Edge Function `instagram`, service_role). App bu cədvəli oxuya bilməz.
create table public.instagram_accounts (
  user_id          uuid primary key references public.profiles (id) on delete cascade,
  ig_user_id       text not null,
  username         text not null,
  access_token     text not null,
  token_expires_at timestamptz,
  connected_at     timestamptz not null default now()
);
alter table public.instagram_accounts enable row level security;  -- siyasət yoxdur = yalnız service_role

alter table public.listings
  add column import_source  text check (import_source in ('instagram')),
  add column source_ref     text check (char_length(source_ref) <= 64),
  add column battery_health int check (battery_health between 1 and 100);
create unique index listings_source_ref on public.listings (seller_id, import_source, source_ref) where source_ref is not null;
grant insert (import_source, source_ref, battery_health) on public.listings to authenticated;
grant delete on public.listings to authenticated;
create policy "Satıcı öz qaralamasını silir" on public.listings
  for delete to authenticated using ((select auth.uid()) = seller_id and status = 'draft');
grant update (battery_health) on public.listings to authenticated;

-- Instagram-dan gələn telefon qaralamasında IMEI hələ yoxdur: IMEI yalnız dərc anında məcburidir
create or replace function public.listings_check_imei()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status <> 'draft' and new.category = 'tech' and new.subcategory ilike 'telefon%' and new.imei is null then
    raise exception 'imei_required';
  end if;
  return new;
end;
$$;

-- =====================================================================
-- 11. IMEI provayder nəticəsi
-- =====================================================================
-- imei_mode = 'provider' olanda app Edge Function `imei-check`-i çağırır (service_role yazır).
-- check_listing_imei() mock rejimində əvvəlki kimi işləyir.
alter table public.imei_checks add column if not exists raw jsonb;

-- Qaralamanı dərc edərkən satıcı IMEI-ni yazır; IMEI dəyişəndə "yoxlanılıb" nişanı sıfırlanır
grant update (imei) on public.listings to authenticated;
create or replace function public.listings_reset_imei_verified()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.imei is distinct from old.imei then new.imei_verified := false; end if;
  return new;
end;
$$;
create trigger listings_imei_reset before update of imei on public.listings
  for each row execute function public.listings_reset_imei_verified();

-- =====================================================================
-- 12. Blogger "look" dəstləri
-- =====================================================================
create table public.looks (
  id         uuid primary key default gen_random_uuid(),
  seller_id  uuid not null references public.profiles (id) on delete cascade,
  title      text not null check (char_length(title) between 2 and 80),
  cover      text,                                   -- Storage yolu (listing-photos) və ya null = ilk məhsulun şəkli
  created_at timestamptz not null default now()
);
create table public.look_items (
  look_id    uuid not null references public.looks (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  sort       int not null default 0,
  primary key (look_id, listing_id)
);
create index looks_seller_idx on public.looks (seller_id, created_at desc);
alter table public.looks enable row level security;
alter table public.look_items enable row level security;
create policy "Look-lar hamıya görünür" on public.looks for select using (not public.is_blocked(seller_id));
create policy "Look məhsulları hamıya görünür" on public.look_items for select using (true);
create policy "Blogger look yaradır" on public.looks for insert to authenticated
  with check ((select auth.uid()) = seller_id
              and exists (select 1 from public.profiles p where p.id = seller_id and p.is_blogger and p.blocked_at is null));
create policy "Blogger look-unu silir" on public.looks for delete to authenticated using ((select auth.uid()) = seller_id);
create policy "Blogger look-a öz elanını əlavə edir" on public.look_items for insert to authenticated
  with check (exists (select 1 from public.looks l join public.listings li on li.id = listing_id
                       where l.id = look_id and l.seller_id = (select auth.uid()) and li.seller_id = l.seller_id));
create policy "Blogger look-dan çıxarır" on public.look_items for delete to authenticated
  using (exists (select 1 from public.looks l where l.id = look_id and l.seller_id = (select auth.uid())));

-- Look 2–6 məhsuldan ibarətdir (yaradılması RPC ilə, bir əməliyyatda)
create or replace function public.create_look(p_title text, p_listings uuid[])
returns public.looks language plpgsql security definer set search_path = '' as $$
declare v_l public.looks; v_n int := coalesce(array_length(p_listings, 1), 0);
begin
  if v_n < 2 or v_n > 6 then raise exception 'look_size'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and is_blogger and blocked_at is null) then
    raise exception 'not_blogger';
  end if;
  if (select count(*) from public.listings where id = any(p_listings) and seller_id = auth.uid()) <> v_n then
    raise exception 'not_own_listing';
  end if;
  insert into public.looks (seller_id, title) values (auth.uid(), btrim(p_title)) returning * into v_l;
  insert into public.look_items (look_id, listing_id, sort)
  select v_l.id, x.id, x.ord from unnest(p_listings) with ordinality as x(id, ord);
  return v_l;
end;
$$;

-- =====================================================================
-- İcazələr
-- =====================================================================
do $$
declare f text;
begin
  foreach f in array array[
    'submit_review(uuid, int, text)', 'admin_hide_review(uuid, boolean)', 'confirm_handover(uuid, text)',
    'admin_funnel(int)', 'create_look(text, uuid[])', 'admin_resolve_report(uuid, text)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
revoke execute on function public.refresh_seller_rating() from public, anon, authenticated;
revoke execute on function public.refresh_follower_count() from public, anon, authenticated;
revoke execute on function public.notify_listing_events() from public, anon, authenticated;
revoke execute on function public.create_handover_code() from public, anon, authenticated;
