-- =====================================================================
-- Vitrin — API icazələri (GRANT) — "permission denied for table orders" düzəlişi
--
-- Səbəb: bu Supabase layihəsində public sxemindəki YENİ cədvəllər avtomatik olaraq
-- anon / authenticated / service_role rollarına açılmır (Data API default grant yoxdur).
-- Ona görə RLS siyasətləri düzgün olsa da, PostgREST hər sorğuda 42501 qaytarırdı.
--
-- Prinsip: cədvəl səviyyəsində yalnız RLS siyasəti olan əməliyyatlar açılır, sətirləri RLS süzür.
-- Sütun səviyyəsində məhdudiyyəti olan yazılar (profiles/listings update, listings insert,
-- notifications.read_at, payout_accounts update) olduğu kimi qalır — burada cədvəl səviyyəsində
-- UPDATE/INSERT VERİLMİR. Status keçidləri (sifariş, ödəniş, mübahisə) yenə yalnız RPC ilədir.
--
-- Təkrar işlətmək təhlükəsizdir (GRANT idempotentdir). 20261129110000_trust_growth-dən SONRA.
-- =====================================================================

-- service_role (Edge Functions, webhook-lar): RLS-i keçir, amma cədvəl icazəsi yenə lazımdır
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- ---------- Oxu (SELECT) ----------
-- Hamıya açıq məlumat (qonaq da baxa bilər): RLS "using (true / aktiv)" siyasətləri
grant select on public.profiles, public.listings, public.categories, public.app_config,
                public.reviews, public.looks, public.look_items
  to anon, authenticated;

-- Yalnız daxil olmuş istifadəçi (RLS: öz sətirləri / iştirakçı / komanda)
grant select on public.kyc_submissions, public.favorites, public.orders, public.disputes,
                public.conversations, public.messages, public.my_conversations, public.reports,
                public.imei_checks, public.payments, public.payment_events, public.push_tokens,
                public.notifications, public.follows, public.order_handover, public.payout_accounts,
                public.admin_users, public.admin_audit_log, public.analytics_events
  to authenticated;

-- ---------- Yazı (INSERT / DELETE / UPDATE) ----------
grant insert on public.kyc_submissions, public.favorites, public.messages, public.reports,
                public.push_tokens, public.follows, public.payout_accounts, public.looks, public.look_items
  to authenticated;
grant insert on public.analytics_events to anon, authenticated;

grant delete on public.favorites, public.follows, public.push_tokens, public.listings,
                public.looks, public.look_items
  to authenticated;

grant update on public.push_tokens to authenticated;

-- Sütun səviyyəsində yazılar (əvvəlki miqrasiyalarda verilib; burada təkrar — idempotent)
grant update (full_name, handle, avatar_url, bio, city, district, instagram) on public.profiles to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant update (user_id, holder_name, iban, card_last4, updated_at) on public.payout_accounts to authenticated;

-- Sifariş nömrəsi sequence-i (RPC daxilində işlənir, amma ehtiyat üçün)
grant usage, select on sequence public.order_number_seq to authenticated;

-- Gələcək cədvəllər service_role-a avtomatik açılsın (app rolları üçün hər miqrasiya öz GRANT-ını yazır)
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;

-- PostgREST sxem keşini yenilə
notify pgrst, 'reload schema';
