-- Vitrin — nümunə məlumatı SİL (prod-dan əvvəl). Leylanın öz hesabı qalır, yalnız demo elan/sifariş/çatları silinir.
begin;
create or replace function pg_temp.sid(k text) returns uuid language sql immutable as $$
  select (substr(md5('vitrin-seed:' || k), 1, 8) || '-' || substr(md5('vitrin-seed:' || k), 9, 4) || '-4' ||
          substr(md5('vitrin-seed:' || k), 14, 3) || '-a' || substr(md5('vitrin-seed:' || k), 18, 3) || '-' ||
          substr(md5('vitrin-seed:' || k), 21, 12))::uuid
$$;
-- Demo istifadəçilər (kaskadla: profil, elan, çat, izləmə...)
create temp table demo_ids as select pg_temp.sid(k) id from unnest(array['aysel','nigar','gunay','lale','elvin','resad','kamila','murad','shop_nergiz','shop_denim','shop_bags','shop_tech']) k;
delete from public.reviews  where buyer_id in (select id from demo_ids) or seller_id in (select id from demo_ids);
delete from public.disputes where order_id in (select id from public.orders where buyer_id in (select id from demo_ids) or seller_id in (select id from demo_ids));
delete from public.payments where buyer_id in (select id from demo_ids) or seller_id in (select id from demo_ids);
delete from public.orders   where buyer_id in (select id from demo_ids) or seller_id in (select id from demo_ids);
delete from public.notifications where id in (select pg_temp.sid('notif:n' || g) from generate_series(1, 6) g);
delete from auth.users where id in (select id from demo_ids);
-- Leylanın demo elanları (y1..y7) və look-u
delete from public.looks where id = pg_temp.sid('look:leyla1');
delete from public.listings where id in (select pg_temp.sid('listing:y' || g) from generate_series(1, 7) g);
commit;
