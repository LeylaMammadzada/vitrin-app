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
