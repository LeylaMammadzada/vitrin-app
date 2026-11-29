# Vitrin Admin

Vitrin komandası üçün daxili web panel: KYC təsdiqi, elan moderasiyası, istifadəçilər (blok, təsdiq nişanı, blogger),
sifarişlər və escrow mübahisələri, IMEI yoxlamaları, şikayətlər, kateqoriyalar, statistika və audit jurnalı.

Mobil tətbiqdən ayrıdır (Vite + React + TypeScript), eyni repoda `admin/` qovluğunda yaşayır.

## İşə salmaq

```bash
cd admin
npm install
npm run dev          # http://localhost:5173
npm run typecheck
npm run build:demo   # tək HTML fayl: dist-demo/index.html
```

Demo giriş: `admin@vitrin.az` və ya `moderator@vitrin.az`, parol `vitrin2026`, 2FA kodu `123456`.

## Onlayn (öz linki)

**GitHub Pages (əsas yol, pulsuz):** `main`-ə hər push `.github/workflows/pages.yml`-i işə salır.
- Panel: https://leylamammadzada.github.io/vitrin-app/admin/
- Hüquqi səhifələr: https://leylamammadzada.github.io/vitrin-app/privacy.html
- Bir dəfəlik: repo **Settings → Pages → Source: GitHub Actions**.

**Vercel (alternativ):** Add New → Project → bu repo → Root Directory `admin` → Deploy. Ayarlar `admin/vercel.json`-dadır,
Supabase açarları `admin/.env.production`-dan gəlir (env dəyişəni lazım deyil).

Panel ictimai linkdədir, amma qorunur: giriş yalnız `admin_users`-də olan hesablara, 2FA (aal2) ilə; axtarış sistemləri indeksləmir (noindex).

## Təhlükəsizlik

- Giriş: e-poçt + parol → TOTP 2FA → `admin_users` cədvəlində rol. SMS OTP ilə daxil olan tətbiq istifadəçiləri panelə girə bilmir.
- 5 uğursuz cəhddən sonra kilid, 30 dəqiqə hərəkətsizlikdən sonra avtomatik çıxış.
- Rollar: **admin** hər şeyi edir; **moderator** KYC, elan, blok, IMEI və şikayətlərə baxır, amma pulu buraxa/qaytara, təsdiq nişanını əl ilə verə və kateqoriyaları dəyişə bilmir.
- Rədd, blok, silmə və pul qərarları səbəb tələb edir; hər əməliyyat audit jurnalına yazılır.

## Supabase-ə keçid

Bütün ekranlar yalnız `src/data/api.ts` funksiyalarını çağırır. Hazırda onlar yaddaşdakı mock data ilə işləyir.
Supabase qoşulanda:

1. `supabase/admin_schema_proposal.sql` faylını miqrasiya kimi tətbiq et (ilkin sxem PR-ı birləşdikdən sonra).
2. `.env.local` faylına `VITE_SUPABASE_URL` və `VITE_SUPABASE_ANON_KEY` yaz.
3. `src/data/auth.ts` → `supabase.auth.signInWithPassword` + `supabase.auth.mfa`, `src/data/api.ts` → `supabase.rpc('admin_…')`.
   Funksiya imzaları dəyişmir, ekranlara toxunmaq lazım deyil.
