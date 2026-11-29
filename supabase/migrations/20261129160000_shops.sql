-- =====================================================================
-- Vitrin — Yerli mağazalar ("yerli Trendyol"): mağaza hesabı, vitrin səhifəsi, ölçü/rəng variantları və stok.
-- SIRA: 20261129150000_api_grants-dan SONRA. Təkrar işlətmək təhlükəsizdir.
--
--  * profiles: is_shop, shop_name, banner_url, shop_categories; VÖEN ayrıca shop_legal cədvəlində (yalnız sahibi)
--  * listings: stock (say), variants ([{size, color, stock}]), is_stocked (mağaza məhsulu: bir neçə ədəd)
--  * Mağaza (is_shop) "mall" (Yeni · Mall) bölməsinə yerləşdirə bilər; KYC tələbi qalır
--  * Sifariş: variant seçimi (create_order_v2), stok avtomatik azalır / ləğvdə qayıdır
-- =====================================================================

-- ---------- Profil: mağaza sahələri ----------
alter table public.profiles add column if not exists is_shop boolean not null default false;
alter table public.profiles add column if not exists shop_name text check (char_length(shop_name) <= 60);
alter table public.profiles add column if not exists banner_url text;
alter table public.profiles add column if not exists shop_categories text[] not null default '{}';
grant update (shop_name, banner_url, shop_categories, avatar_url) on public.profiles to authenticated;

-- VÖEN ictimai deyil: ayrıca cədvəldə, yalnız sahibi görür (profiles hamıya açıqdır)
create table if not exists public.shop_legal (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  voen       text check (voen ~ '^[0-9]{10}$'),
  updated_at timestamptz not null default now()
);
alter table public.shop_legal enable row level security;
drop policy if exists "Sahibi VÖEN-i görür" on public.shop_legal;
create policy "Sahibi VÖEN-i görür" on public.shop_legal for select to authenticated using ((select auth.uid()) = profile_id);
grant select on public.shop_legal to authenticated;
grant all on public.shop_legal to service_role;

-- ---------- Elan: stok və variantlar ----------
alter table public.listings add column if not exists stock int not null default 1 check (stock >= 0 and stock <= 9999);
alter table public.listings add column if not exists variants jsonb not null default '[]'::jsonb
  check (jsonb_typeof(variants) = 'array' and jsonb_array_length(variants) <= 60);
alter table public.listings add column if not exists is_stocked boolean not null default false;
grant insert (stock, variants, is_stocked) on public.listings to authenticated;
grant update (stock, variants, is_stocked) on public.listings to authenticated;

-- Mağaza "mall" bölməsinə də yerləşdirir (əvvəl yalnız admin)
drop policy if exists "Təsdiqlənmiş satıcı elan yaradır" on public.listings;
create policy "Təsdiqlənmiş satıcı elan yaradır" on public.listings
  for insert to authenticated
  with check (
    (select auth.uid()) = seller_id
    and status in ('draft', 'active')
    and exists (select 1 from public.profiles p
                 where p.id = seller_id and p.kyc_status = 'verified' and p.blocked_at is null
                   and (section <> 'bloggers' or p.is_blogger)
                   and (section <> 'mall' or p.is_shop))
  );

-- ---------- Sifariş: variant ----------
alter table public.orders add column if not exists variant jsonb;

-- Bir elan üçün bir aktiv sifariş qaydası yalnız TƏK məhsullara aiddir (trigger ilə); mağaza stoku bir neçə sifarişə icazə verir
drop index if exists public.orders_one_active_per_listing;

create or replace function public.orders_stock_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_l public.listings; v_var jsonb; v_idx int;
begin
  -- təkrar seed (on conflict) və ya artıq bağlı sifariş: stok/aktivlik yoxlaması lazım deyil
  if exists (select 1 from public.orders where id = new.id)
     or new.status not in ('pending_payment', 'paid_escrow', 'shipped', 'delivered', 'disputed') then
    return new;
  end if;
  select * into v_l from public.listings where id = new.listing_id for update;
  if new.variant is null and coalesce(current_setting('vitrin.variant', true), '') <> '' then
    new.variant := current_setting('vitrin.variant', true)::jsonb;
  end if;
  if not v_l.is_stocked then
    if exists (select 1 from public.orders o where o.listing_id = new.listing_id
                and o.status in ('pending_payment', 'paid_escrow', 'shipped', 'delivered', 'disputed')) then
      raise exception 'listing_unavailable';
    end if;
    return new;
  end if;
  if v_l.stock <= 0 then raise exception 'out_of_stock'; end if;
  if jsonb_array_length(v_l.variants) > 0 then
    if new.variant is null then raise exception 'variant_required'; end if;
    select i - 1 into v_idx from jsonb_array_elements(v_l.variants) with ordinality as e(v, i)
     where coalesce(e.v->>'size', '') = coalesce(new.variant->>'size', '') and coalesce(e.v->>'color', '') = coalesce(new.variant->>'color', '')
     limit 1;
    if v_idx is null then raise exception 'variant_required'; end if;
    v_var := v_l.variants -> v_idx;
    if coalesce((v_var->>'stock')::int, 0) <= 0 then raise exception 'out_of_stock'; end if;
    update public.listings set variants = jsonb_set(variants, array[v_idx::text, 'stock'], to_jsonb((v_var->>'stock')::int - 1)),
                               stock = stock - 1
     where id = v_l.id;
  else
    update public.listings set stock = stock - 1 where id = v_l.id;
  end if;
  return new;
end;
$$;
drop trigger if exists orders_stock_insert on public.orders;
create trigger orders_stock_insert before insert on public.orders
  for each row execute function public.orders_stock_before_insert();

-- Ləğv / geri qaytarma → stok geri qayıdır
create or replace function public.orders_stock_after_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_l public.listings; v_idx int;
begin
  if new.status not in ('cancelled', 'refunded') or old.status in ('cancelled', 'refunded') then return null; end if;
  select * into v_l from public.listings where id = new.listing_id for update;
  if v_l.id is null or not v_l.is_stocked then return null; end if;
  if new.variant is not null and jsonb_array_length(v_l.variants) > 0 then
    select i - 1 into v_idx from jsonb_array_elements(v_l.variants) with ordinality as e(v, i)
     where coalesce(e.v->>'size', '') = coalesce(new.variant->>'size', '') and coalesce(e.v->>'color', '') = coalesce(new.variant->>'color', '')
     limit 1;
    if v_idx is not null then
      update public.listings set variants = jsonb_set(variants, array[v_idx::text, 'stock'],
        to_jsonb(coalesce((variants -> v_idx ->> 'stock')::int, 0) + 1)) where id = v_l.id;
    end if;
  end if;
  perform set_config('vitrin.stock', 'on', true);
  update public.listings set stock = stock + 1, status = case when status in ('reserved', 'sold') then 'active'::public.listing_status else status end
   where id = v_l.id;
  perform set_config('vitrin.stock', '', true);
  return null;
end;
$$;
drop trigger if exists orders_stock_update on public.orders;
create trigger orders_stock_update after update of status on public.orders
  for each row execute function public.orders_stock_after_update();

-- Mağaza məhsulu: sifariş axını "reserved/sold" qoymaq istəyəndə stok qalıbsa aktiv qalır
create or replace function public.listings_stock_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.is_stocked and new.status is distinct from old.status and coalesce(current_setting('vitrin.stock', true), '') <> 'on' then
    if new.status in ('reserved', 'sold') and new.stock > 0 then
      new.status := 'active';
    elsif new.status = 'reserved' and new.stock <= 0 then
      new.status := 'sold';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists listings_stock_guard on public.listings;
create trigger listings_stock_guard before update of status on public.listings
  for each row execute function public.listings_stock_guard();

-- Variantla sifariş (köhnə create_order dəyişmir; app variant olanda bunu çağırır)
create or replace function public.create_order_v2(p_listing uuid, p_delivery text, p_pay_method text, p_address text default null, p_variant jsonb default null)
returns public.orders language plpgsql security definer set search_path = '' as $$
declare v_o public.orders;
begin
  perform set_config('vitrin.variant', coalesce(p_variant::text, ''), true);
  v_o := public.create_order(p_listing, p_delivery, p_pay_method, p_address);
  perform set_config('vitrin.variant', '', true);
  return v_o;
end;
$$;
revoke execute on function public.create_order_v2(uuid, text, text, text, jsonb) from public, anon;
grant execute on function public.create_order_v2(uuid, text, text, text, jsonb) to authenticated;
revoke execute on function public.orders_stock_before_insert() from public, anon, authenticated;
revoke execute on function public.orders_stock_after_update() from public, anon, authenticated;

-- Mağaza ol: ad + istəyə görə VÖEN (satıcı KYC ayrıca tələb olunur)
create or replace function public.become_shop(p_name text, p_voen text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'shop_name_required'; end if;
  if p_voen is not null and regexp_replace(p_voen, '\D', '', 'g') !~ '^([0-9]{10})?$' then raise exception 'voen_invalid'; end if;
  update public.profiles set is_shop = true, is_seller = true, shop_name = left(trim(p_name), 60)
   where id = auth.uid();
  insert into public.shop_legal (profile_id, voen)
  values (auth.uid(), nullif(regexp_replace(coalesce(p_voen, ''), '\D', '', 'g'), ''))
  on conflict (profile_id) do update set voen = excluded.voen, updated_at = now();
end;
$$;
revoke execute on function public.become_shop(text, text) from public, anon;
grant execute on function public.become_shop(text, text) to authenticated;

notify pgrst, 'reload schema';
