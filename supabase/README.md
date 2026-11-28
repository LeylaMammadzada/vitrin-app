# Vitrin — Supabase backend

## Qurulma
1. Supabase layihəsi: `wdhhswvcqrmqvpqcxjnv` (https://wdhhswvcqrmqvpqcxjnv.supabase.co).
2. Sxem: `migrations/` qovluğundakı SQL faylları (SQL Editor-da və ya `supabase db push`).
3. Telefon girişi: **Authentication → Sign In / Providers → Phone** — Enable, SMS provider: Twilio
   (Account SID, Auth Token, Message Service SID). Bu açarları yalnız Supabase panelinə yazın, repoya yox.
4. App: URL artıq `.env`-dədir; **anon** açarı `.env`-də `EXPO_PUBLIC_SUPABASE_ANON_KEY`-ə yazın
   (Project Settings → API). `service_role` açarı app-a heç vaxt qoyulmur.

`.env.local` yoxdursa app mock rejimdə işləyir (sınaq kodu 123456).

## Sxem qısaca
- `profiles` — hər istifadəçi üçün avtomatik yaranır; telefon burada saxlanmır.
  İstifadəçi `kyc_status`, `is_seller`, `verified_at` sütunlarını özü dəyişə bilməz.
- `kyc_submissions` — şəxsiyyət yoxlaması müraciətləri; nəticəni yalnız backend yazır.
- `listings` — elanlar; **yalnız KYC-si təsdiqlənmiş satıcı** elan yarada bilər (anti-fraud).
