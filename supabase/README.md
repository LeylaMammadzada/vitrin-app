# Vitrin — Supabase backend

## Qurulma
1. Supabase layihəsi: `wdhhswvcqrmqvpqcxjnv` (https://wdhhswvcqrmqvpqcxjnv.supabase.co).
2. Sxem: `migrations/` qovluğundakı SQL faylları (SQL Editor-da və ya `supabase db push`).
3. Telefon girişi: **Authentication → Sign In / Providers → Phone** — Enable, SMS provider: Twilio
   (Account SID, Auth Token, Message Service SID). Bu açarları yalnız Supabase panelinə yazın, repoya yox.
4. App: URL və publishable (anon) açar artıq `.env`-dədir.
   `service_role` / secret açarı app-a heç vaxt qoyulmur.

Açarlar silinsə app mock rejimə qayıdır (sınaq kodu 123456).

## Sxem qısaca
- `profiles` — hər istifadəçi üçün avtomatik yaranır; telefon burada saxlanmır.
  İstifadəçi `kyc_status`, `is_seller`, `verified_at` sütunlarını özü dəyişə bilməz.
- `kyc_submissions` — şəxsiyyət yoxlaması müraciətləri; nəticəni yalnız backend yazır.
- `listings` — elanlar; **yalnız KYC-si təsdiqlənmiş satıcı** elan yarada bilər (anti-fraud).

---

## KYC, ödəniş (escrow) və push bildirişlər

Miqrasiya: `migrations/20261128220000_kyc_payments_push.sql` (marketplace miqrasiyasından **sonra**).

### Necə işləyir
- **Satıcı KYC** (alıcıdan KYC yoxdur). App → `kyc-start` → Didit hosted səhifəsi (vəsiqə + canlılıq + üz uyğunluğu)
  → `kyc-webhook` → `kyc_submissions` → profil "Təsdiqlənmiş" → push. Didit "In Review" desə müraciət admin paneldəki
  KYC növbəsində qalır (`admin_review_kyc`). Didit açarı yoxdursa: app-ın öz kamera ekranları + admin əl ilə təsdiqləyir.
  SİMA müqavilə olana qədər eyni mock yolla gedir.
- **Ödəniş / escrow.** App yalnız `src/services/payments.ts`-i çağırır → `payments` funksiyası.
  `app_config.payments_mode = 'mock'` → bank yoxdur, mock RPC-lər. `'psp'` → əvvəl bank (provayder) əməliyyatı,
  uğurlu olanda `escrow_transition()`. Bazadakı `orders_escrow_guard` trigger-i psp rejimində pul statusunu
  başqa yolla dəyişməyə imkan vermir. Pulu platforma saxlamır — bankda bloklanır (hold/escrow).
  Vəziyyət maşını: `functions/_shared/escrow.ts` (= SQL `escrow_can_transition`). Yeni bank: `functions/_shared/payments/`
  altında `PaymentProvider` interfeysini doldurmaq (şablon: `hosted.ts`).
- **Komissiya:** `update public.app_config set value = '5' where key = 'commission_pct';` (faiz, satıcıdan tutulur).
- **Push:** hadisə → trigger → `notifications` cədvəli → Database Webhook → `push-send` → Expo Push API.
  Yeni mesaj, sifariş statusu, KYC nəticəsi. App-da "Profil → Bildirişlər" ekranı.

### Qurulma addımları
1. SQL Editor: `20261128220000_kyc_payments_push.sql`-i işlədin.
2. Funksiyaları deploy: GitHub → Settings → Secrets → Actions → `SUPABASE_ACCESS_TOKEN` əlavə edin, sonra
   Actions → "Supabase functions" → Run workflow. (Və ya CLI: `supabase functions deploy <ad> --no-verify-jwt`.)
3. Supabase → Edge Functions → Secrets:
   - `PUSH_WEBHOOK_SECRET` — istənilən uzun təsadüfi sətir
   - `CRON_SECRET` — istənilən uzun təsadüfi sətir (avtomatik pul buraxılışı üçün)
   - Didit olanda: `DIDIT_API_KEY`, `DIDIT_WORKFLOW_ID`, `DIDIT_WEBHOOK_SECRET`
   - Test üçün ixtiyari: `KYC_MOCK_AUTO_APPROVE=true` (mock KYC dərhal təsdiqlənir)
   - Bank qoşulanda: `PAYMENT_PROVIDER` (+ bankın açarları), sonra `update app_config set value='psp' where key='payments_mode'`
4. Database → Webhooks → Create: table `notifications`, event `Insert`, type "Supabase Edge Functions" → `push-send`,
   HTTP header `x-webhook-secret: <PUSH_WEBHOOK_SECRET>`.
5. Didit konsolu: webhook URL `https://wdhhswvcqrmqvpqcxjnv.supabase.co/functions/v1/kyc-webhook`.
6. (İxtiyari) Avtomatik pul buraxılışı — Integrations → Cron (pg_cron + pg_net yandırın), SQL:
   ```sql
   select cron.schedule('escrow-auto-release', '15 * * * *', $$
     select net.http_post(
       url := 'https://wdhhswvcqrmqvpqcxjnv.supabase.co/functions/v1/payments',
       headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', '<CRON_SECRET>'),
       body := '{"action":"auto_release"}'::jsonb);
   $$);
   ```
7. Push üçün app tərəfi: `eas init` (app.json-a `extra.eas.projectId` yazılır), Android üçün FCM:
   Firebase layihəsi → service account açarı → `eas credentials` (Android → Push Notifications → FCM V1). iOS-da EAS özü APNs açarı yaradır.

### Sınaqlar
- `node --experimental-strip-types supabase/functions/_shared/escrow.test.ts` — vəziyyət maşını (+ SQL ilə eyniliyi)
- `deno test supabase/functions/_shared/didit.test.ts` — Didit imza yoxlaması, status xəritəsi
