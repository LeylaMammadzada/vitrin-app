-- Vitrin: satıcı KYC (Didit + mock), ödəniş/escrow (provayder abstraksiyası), push bildirişlər.
--
-- 20261128150000_initial_schema.sql və 20261128210000_marketplace.sql-dən SONRA işlədilir. Bir dəfəlik.
--
-- Əsas prinsiplər:
--  * Alıcıdan KYC yoxdur (yalnız telefon OTP). KYC yalnız satıcı üçündür.
--  * Pulu platforma saxlamır: escrow bank/PSP tərəfindədir. Bizim bazada yalnız onun vəziyyəti var.
--  * payments_mode = 'psp' olanda pul ilə bağlı status keçidləri (ödənildi / pul buraxıldı / qaytarıldı)
--    YALNIZ Edge Function (service_role) vasitəsilə mümkündür. Bunu orders üzərindəki qoruyucu trigger təmin edir.
--  * Komissiya app_config.commission_pct-dədir (hələ 0, qərar verilməyib) — dəyişmək üçün bir UPDATE kifayətdir.

-- =====================================================================
-- 1. KYC: provayder sahələri
-- =====================================================================
alter table public.kyc_submissions
  add column provider            text not null default 'manual' check (provider in ('didit', 'sima', 'mock', 'manual')),
  add column provider_session_id text unique,
  add column provider_status     text,          -- Didit: "Not Started" | "In Progress" | "In Review" | "Approved" | "Declined" | ...
  add column verification_url    text,          -- Didit hosted axın linki (istifadəçi yarımçıq qoyubsa yenidən açmaq üçün)
  add column face_match          numeric(5, 2), -- 0–100, provayderdən
  add column id_number_masked    text,          -- "•••••12" (tam nömrə saxlanmır)
  add column updated_at          timestamptz not null default now();

create trigger kyc_submissions_updated_at before update on public.kyc_submissions
  for each row execute function public.set_updated_at();

-- Bir istifadəçinin eyni anda yalnız bir gözləyən müraciəti
create unique index kyc_one_pending_per_user on public.kyc_submissions (user_id) where status = 'pending';

insert into public.app_config (key, value) values
  ('kyc_provider', 'mock'),           -- mock | didit   (Edge Function açar varsa didit işlədir; bu yalnız məlumat üçündür)
  ('escrow_auto_release_hours', '48') -- çatdırıldıqdan sonra alıcı susarsa pul neçə saata avtomatik buraxılır
on conflict (key) do nothing;

-- =====================================================================
-- 2. Ödəniş / escrow
-- =====================================================================
-- Bir sifarişin bir ödənişi var. Pul bank/PSP-dədir; burada onun vəziyyəti və tarixçəsi.
--   created → held (pul bankda bloklandı) → released (satıcıya köçdü)
--                                         ↘ refunded (alıcıya qaytarıldı)
--   created → failed | cancelled
create type public.payment_status as enum ('created', 'held', 'released', 'refunded', 'failed', 'cancelled');

create table public.payments (
  id                  uuid primary key default gen_random_uuid(),
  order_id            uuid not null unique references public.orders (id) on delete restrict,
  buyer_id            uuid not null references public.profiles (id),
  seller_id           uuid not null references public.profiles (id),
  provider            text not null,                  -- mock | abb | birpay | ...
  provider_payment_id text unique,
  status              public.payment_status not null default 'created',
  amount              numeric(10, 2) not null check (amount > 0),   -- alıcının ödədiyi cəm (məhsul + çatdırılma)
  commission          numeric(10, 2) not null default 0,            -- platformanın payı (satıcıdan tutulur)
  seller_payout       numeric(10, 2) not null,                      -- satıcıya köçəcək məbləğ
  refunded_amount     numeric(10, 2) not null default 0,
  currency            text not null default 'AZN' check (currency = 'AZN'),
  checkout_url        text,
  failure_reason      text,
  held_at             timestamptz,
  released_at         timestamptz,
  refunded_at         timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

alter table public.payments enable row level security;
create policy "Tərəflər və komanda ödənişi görür" on public.payments
  for select to authenticated
  using ((select auth.uid()) in (buyer_id, seller_id) or public.is_staff());
-- insert/update siyasəti yoxdur: yalnız Edge Function (service_role).

-- Hər hadisə (webhook, release, refund) yazılır. provider_event_id təkrar webhook-ları kəsir.
create table public.payment_events (
  id                bigint generated always as identity primary key,
  payment_id        uuid references public.payments (id) on delete cascade,
  order_id          uuid references public.orders (id) on delete cascade,
  provider_event_id text unique,
  type              text not null,       -- checkout_created | held | released | refunded | failed | order:<status>
  from_status       text,
  to_status         text,
  actor             text,                -- buyer | seller | admin | provider | cron
  note              text,
  payload           jsonb,               -- provayder cavabı (kart məlumatı YOX)
  created_at        timestamptz not null default now()
);
create index payment_events_order_idx on public.payment_events (order_id, created_at);
alter table public.payment_events enable row level security;
create policy "Komanda ödəniş hadisələrini görür" on public.payment_events
  for select to authenticated using (public.is_staff());

-- ---------- Escrow vəziyyət maşını ----------
-- App/Edge Function-dakı supabase/functions/_shared/escrow.ts ilə EYNİ cədvəl. Birini dəyişəndə digərini də dəyişin.
create or replace function public.escrow_can_transition(p_from public.order_status, p_to public.order_status)
returns boolean language sql immutable set search_path = '' as $$
  select (p_from, p_to) in (
    ('pending_payment'::public.order_status, 'paid_escrow'::public.order_status),
    ('pending_payment', 'cancelled'),
    ('paid_escrow', 'shipped'),
    ('paid_escrow', 'disputed'),
    ('paid_escrow', 'refunded'),     -- göndərilmədən ləğv
    ('shipped', 'delivered'),
    ('shipped', 'completed'),        -- alıcı qəbul etdi (kuryer "çatdırıldı" yazmasa da)
    ('shipped', 'disputed'),
    ('delivered', 'completed'),
    ('delivered', 'disputed'),
    ('disputed', 'completed'),       -- mübahisə satıcının xeyrinə
    ('disputed', 'refunded')         -- mübahisə alıcının xeyrinə
  );
$$;

-- PSP rejimində pul hərəkəti olan keçidlər yalnız escrow_transition() içində mümkündür.
-- (marketplace miqrasiyasındakı mock RPC-lər — buyer_confirm_order, cancel_order, admin_resolve_dispute —
--  psp rejimində avtomatik bloklanır, app Edge Function `payments`-i çağırır.)
create or replace function public.orders_escrow_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    if not public.escrow_can_transition(old.status, new.status) then
      raise exception 'bad_transition % -> %', old.status, new.status;
    end if;
    if public.config('payments_mode') = 'psp'
       and new.status in ('paid_escrow', 'completed', 'refunded')
       and coalesce(current_setting('vitrin.escrow', true), '') <> 'on' then
      raise exception 'use_payments_function';
    end if;
  end if;
  return new;
end;
$$;
create trigger orders_escrow_guard before update of status on public.orders
  for each row execute function public.orders_escrow_guard();

-- Yalnız service_role (Edge Function) çağırır. Bank/PSP əməliyyatı UĞURLU olandan SONRA çağırılır.
create or replace function public.escrow_transition(
  p_order uuid, p_to public.order_status, p_actor text, p_note text default null, p_payload jsonb default null
) returns public.orders language plpgsql security definer set search_path = '' as $$
declare v_o public.orders; v_from public.order_status;
begin
  select * into v_o from public.orders where id = p_order for update;
  if v_o.id is null then raise exception 'order_not_found'; end if;
  v_from := v_o.status;
  if v_from = p_to then return v_o; end if;  -- idempotent (təkrar webhook)
  if not public.escrow_can_transition(v_from, p_to) then raise exception 'bad_transition % -> %', v_from, p_to; end if;

  perform set_config('vitrin.escrow', 'on', true);
  update public.orders set
    status       = p_to,
    paid_at      = case when p_to = 'paid_escrow' then now() else paid_at end,
    shipped_at   = case when p_to = 'shipped' then now() else shipped_at end,
    delivered_at = case when p_to = 'delivered' then now() when p_to = 'completed' then coalesce(delivered_at, now()) else delivered_at end,
    completed_at = case when p_to = 'completed' then now() else completed_at end,
    cancelled_at = case when p_to in ('cancelled', 'refunded') then now() else cancelled_at end
  where id = p_order returning * into v_o;
  perform set_config('vitrin.escrow', 'off', true);

  -- Elan statusu
  if p_to = 'completed' then
    update public.listings set status = 'sold' where id = v_o.listing_id;
    update public.profiles set sales_count = sales_count + 1 where id = v_o.seller_id;
  elsif p_to in ('cancelled', 'refunded') then
    update public.listings set status = 'active' where id = v_o.listing_id and status = 'reserved';
  end if;

  insert into public.payment_events (payment_id, order_id, type, from_status, to_status, actor, note, payload)
  values ((select id from public.payments where order_id = p_order), p_order, 'order:' || p_to,
          v_from::text, p_to::text, p_actor, p_note, p_payload);
  return v_o;
end;
$$;
revoke execute on function public.escrow_transition(uuid, public.order_status, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.escrow_transition(uuid, public.order_status, text, text, jsonb) to service_role;

-- Avtomatik buraxılış üçün namizədlər: çatdırılıb (və ya 7 gün əvvəl göndərilib), mübahisə yoxdur
create or replace function public.escrow_due_for_release()
returns setof public.orders language sql stable security definer set search_path = '' as $$
  select o.* from public.orders o
   where (o.status = 'delivered'
          and o.delivered_at < now() - make_interval(hours => coalesce(public.config('escrow_auto_release_hours'), '48')::int))
      or (o.status = 'shipped' and o.shipped_at < now() - interval '7 days');
$$;
revoke execute on function public.escrow_due_for_release() from public, anon, authenticated;
grant execute on function public.escrow_due_for_release() to service_role;

-- =====================================================================
-- 3. Push bildirişlər
-- =====================================================================
create table public.push_tokens (
  token        text primary key,                  -- ExponentPushToken[...]
  user_id      uuid not null references public.profiles (id) on delete cascade,
  platform     text not null check (platform in ('ios', 'android')),
  last_seen_at timestamptz not null default now(),
  created_at   timestamptz not null default now()
);
create index push_tokens_user_idx on public.push_tokens (user_id);
alter table public.push_tokens enable row level security;
create policy "Öz tokenlərini görür" on public.push_tokens
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Öz tokenini əlavə edir" on public.push_tokens
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Öz tokenini yeniləyir" on public.push_tokens
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Öz tokenini silir" on public.push_tokens
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Bildiriş qutusu (app-da "Bildirişlər" ekranı) + push növbəsi.
-- Yeni sətir → Database Webhook → Edge Function `push-send` → Expo Push API.
create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  type       text not null,   -- message | order | kyc
  title      text not null,
  body       text not null,
  data       jsonb not null default '{}',   -- { "url": "/order/<id>" } — toxunanda açılan ekran
  read_at    timestamptz,
  pushed_at  timestamptz,
  push_error text,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
create policy "Öz bildirişlərini görür" on public.notifications
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Öz bildirişini oxunmuş edir" on public.notifications
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

alter publication supabase_realtime add table public.notifications;

create or replace function public.notify(p_user uuid, p_type text, p_title text, p_body text, p_data jsonb default '{}')
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, type, title, body, data) values (p_user, p_type, p_title, p_body, coalesce(p_data, '{}'));
$$;
revoke execute on function public.notify(uuid, text, text, text, jsonb) from public, anon, authenticated;

-- ---------- Yeni mesaj ----------
create or replace function public.notify_new_message()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_c public.conversations; v_to uuid; v_name text;
begin
  select * into v_c from public.conversations where id = new.conversation_id;
  v_to := case when new.sender_id = v_c.buyer_id then v_c.seller_id else v_c.buyer_id end;
  select coalesce(nullif(full_name, ''), '@' || handle, 'Vitrin istifadəçisi') into v_name from public.profiles where id = new.sender_id;
  perform public.notify(
    v_to, 'message', coalesce(v_name, 'Yeni mesaj'),
    case
      when new.offer_amount is not null then 'Qiymət təklifi: ' || new.offer_amount || ' ₼'
      when new.flagged_sensitive then 'Yeni mesaj'           -- nömrə/kart olan mətni bildirişdə göstərmirik
      else left(new.body, 140)
    end,
    jsonb_build_object('url', '/chat/' || new.conversation_id, 'conversationId', new.conversation_id)
  );
  return null;
end;
$$;
create trigger messages_notify after insert on public.messages
  for each row execute function public.notify_new_message();

-- ---------- Sifariş statusu ----------
create or replace function public.notify_order_status()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_data jsonb := jsonb_build_object('url', '/order/' || new.id, 'orderId', new.id);
        v_n text := new.number;
begin
  if new.status is not distinct from old.status then return null; end if;
  case new.status
    when 'paid_escrow' then
      perform public.notify(new.seller_id, 'order', 'Yeni sifariş · ' || v_n, 'Ödəniş bankda qorunur. Məhsulu göndərin.', v_data);
      perform public.notify(new.buyer_id, 'order', 'Ödəniş qəbul olundu', v_n || ': pul qorunur, satıcı məhsulu hazırlayır.', v_data);
    when 'shipped' then
      perform public.notify(new.buyer_id, 'order', 'Sifarişiniz yoldadır', v_n || ': satıcı məhsulu göndərdi.', v_data);
    when 'delivered' then
      perform public.notify(new.buyer_id, 'order', 'Çatdırıldı', v_n || ': məhsulu yoxlayıb qəbul edin.', v_data);
    when 'completed' then
      perform public.notify(new.seller_id, 'order', 'Pul sizə köçürülür', v_n || ': alıcı məhsulu qəbul etdi.', v_data);
    when 'disputed' then
      perform public.notify(new.seller_id, 'order', 'Alıcı problem bildirdi', v_n || ': pul mübahisə bitənə qədər dondurulub.', v_data);
    when 'refunded' then
      perform public.notify(new.buyer_id, 'order', 'Pulunuz qaytarıldı', v_n || ': ödəniş kartınıza qaytarılır.', v_data);
      perform public.notify(new.seller_id, 'order', 'Sifariş ləğv olundu', v_n || ': pul alıcıya qaytarıldı.', v_data);
    when 'cancelled' then
      perform public.notify(new.seller_id, 'order', 'Sifariş ləğv olundu', v_n, v_data);
    else null;
  end case;
  return null;
end;
$$;
create trigger orders_notify after update of status on public.orders
  for each row execute function public.notify_order_status();

-- ---------- KYC nəticəsi ----------
create or replace function public.notify_kyc_result()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    if new.status = 'verified' then
      perform public.notify(new.user_id, 'kyc', 'Təsdiqləndiniz!', 'Artıq “Təsdiqlənmiş satıcı” nişanınız var. Elan yerləşdirə bilərsiniz.',
                            jsonb_build_object('url', '/verified'));
    elsif new.status = 'rejected' then
      perform public.notify(new.user_id, 'kyc', 'Doğrulama alınmadı',
                            coalesce(new.reject_reason, 'Zəhmət olmasa yenidən cəhd edin.'),
                            jsonb_build_object('url', '/kyc-pending'));
    end if;
  end if;
  return null;
end;
$$;
create trigger kyc_notify after update of status on public.kyc_submissions
  for each row execute function public.notify_kyc_result();
