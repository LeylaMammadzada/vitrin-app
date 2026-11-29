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

## Miqrasiyalar (SQL Editor-da ardıcıl işlədin)
| Fayl | Nə edir |
|---|---|
| `migrations/20261128150000_initial_schema.sql` | profillər, KYC, elanlar (artıq işlədilib) |
| `migrations/20261128210000_marketplace.sql` | elan sahələri + şəkil Storage, favoritlər, sifariş + escrow statusları, mübahisə, çat (Realtime), şikayət, IMEI, kateqoriyalar, admin rolları + RPC-lər |

Hər fayl bir dəfə işlədilir. Sınaq üçün: `dev/test-helpers.sql` (test nömrəsini satıcı kimi təsdiqləmək, admin hesabı).

## Qaydalar (anti-fraud)
- **Alıcıdan KYC tələb olunmur** (yalnız telefon OTP). Elan yerləşdirmək üçün `kyc_status = 'verified'` mütləqdir (RLS + Storage siyasəti).
- Bloklanmış istifadəçi elan yarada, mesaj yaza, sifariş verə bilmir; elanları gizlənir.
- Sifariş statusu yalnız RPC-lərlə dəyişir (`create_order`, `mock_pay_order`, `seller_mark_shipped`, `buyer_confirm_order`, `cancel_order`, `open_dispute`). Qiymət elandan götürülür.
- Çatda nömrə / kart / IBAN: app yazarkən xəbərdarlıq edir, baza mesajı `flagged_sensitive` kimi işarələyir.
- Admin RPC-ləri `admin_users` + 2FA (aal2) tələb edir, hər addım `admin_audit_log`-a yazılır.

## Mock qalanlar (qərar gözləyir)
- **Ödəniş**: `app_config.payments_mode = 'mock'`. Bank/PSP seçiləndən sonra `'psp'` olur və pul əməliyyatları yalnız Edge Function ilə gedir.
- **IMEI**: `app_config.imei_mode = 'mock'` — yalnız Luhn yoxlaması. Prod-dan əvvəl real provayder lazımdır.
- **KYC provayderi**: müraciət "gözləmədə" yaranır, admin paneldə əl ilə təsdiqlənir.
- **SİMA ilə giriş**: düymə var, SİMA İmza tərəfdaşlığı olmadan real rejimdə "tezliklə" deyir (`src/services/sima.ts`).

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
- **Komissiya: 5%** (`20261129100000_commission_5pct.sql`). Satıcıdan tutulur, alıcı yalnız qiymət + çatdırılma ödəyir.
  `create_order` `orders.commission`-u yazır, `payments` funksiyası satıcıya `qiymət − komissiya` buraxır.
  Faizi dəyişmək: `update public.app_config set value = '7' where key = 'commission_pct';` (yeni sifarişlərə aid olur).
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


## Audit 2026-11-29: `20261129110000_trust_growth.sql` + 3 yeni funksiya

**SQL Editor-da ardıcıllıq (hələ işlədilməyibsə):**
`20261128210000_marketplace` → `20261128220000_kyc_payments_push` → `20261129060000_google_profile` →
`20261129080000_delete_account` → `20261129100000_commission_5pct` → **`20261129110000_trust_growth`** → `dev/test-helpers.sql`.

Nə əlavə edir: translit axtarış (`search_text`), rəylər + reytinq, satıcını izləmək, "qiymət düşdü" və
"yeni elan" bildirişləri, 3 təsdiqlənmiş şikayətdə avtomatik dondurma, 72 saatda göndərilməyən sifarişin ləğvi,
görüşdə QR təhvil kodu, kuryer sahələri, satıcının IBAN-ı, analitika (`admin_funnel()`), Instagram hesabları,
batareya faizi, blogger look-ları.

**Yeni Edge Function-lar** (workflow avtomatik deploy edir): `instagram`, `imei-check`, `courier`.
Açar yoxdursa hamısı mock/demo rejimində işləyir.

| Secret | Nə üçün | Yoxdursa |
|---|---|---|
| `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` | Meta developer app → Instagram API with Instagram Login | Instagram ekranı demo postlar göstərir |
| `INSTAGRAM_REDIRECT_URI` | default `https://leylamammadzada.github.io/vitrin-app/ig-callback.html` (Meta app-da da eyni yazın) | default |
| `IMEI_API_KEY`, `IMEI_SERVICE_ID` (+ `update app_config set value='provider' where key='imei_mode'`) | imeicheck.net (blacklist + model + iCloud) | Luhn yoxlaması (PROD ÜÇÜN DEYİL) |
| `YANGO_TOKEN`, `COURIER_WEBHOOK_SECRET` (+ `update app_config set value='yango' where key='courier_mode'`) | Yango Delivery B2B | mock kuryer, "Test: kuryer çatdırdı" düyməsi |

Cron (6-cı addımdakı `escrow-auto-release`) artıq həm 48 saatlıq avtomatik qəbulu, həm 72 saatda göndərilməyən
sifarişin pulunu qaytarmağı, həm də 60 dəqiqədən köhnə ödənilməmiş sifarişin ləğvini edir — ayrıca cron lazım deyil.

Kuryer webhook-u: `https://wdhhswvcqrmqvpqcxjnv.supabase.co/functions/v1/courier`, header `x-courier-secret`.
