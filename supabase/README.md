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
