# listing-ai: şəkildən elan

```
App (expo-camera / qalereya)
  └─ 4:5 kəsim, 1080×1350 JPEG  (src/services/photos.ts, telefonda)
      └─ POST /functions/v1/listing-ai   (istifadəçi JWT ilə)
           ├─ Photoroom  → ağ fon, işıq düzəltmə, yumşaq kölgə
           └─ Claude     → kateqoriya, marka, model, rəng, vəziyyət, təsvir, qiymət aralığı (AZ dilində)
      └─ Yoxlama ekranı: satıcı hər sahəni düzəldə bilər
```

Açarlar yalnız serverdədir. App-da heç bir gizli açar yoxdur.

## Qoşmaq

1. Supabase layihəsi yaradılıb, PR #1-in miqrasiyası tətbiq olunub (profiles.kyc_status lazımdır).
2. Açarlar:
   ```bash
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...      # console.anthropic.com → API Keys
   supabase secrets set PHOTOROOM_API_KEY=...             # ixtiyari, photoroom.com/api
   # test zamanı KYC-siz yoxlamaq üçün: supabase secrets set REQUIRE_KYC=false
   ```
3. `supabase functions deploy listing-ai`
4. App-da `.env.local`: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` (PR #1 ilə eyni).
5. `src/services/supabase.ts`-də (PR #1) tokeni ötürmək üçün bir sətir:
   ```ts
   import { setAccessTokenProvider } from './listingAi';
   if (supabase) setAccessTokenProvider(async () => (await supabase.auth.getSession()).data.session?.access_token ?? null);
   ```

Bunlardan biri yoxdursa app avtomatik demo (mock) nəticə göstərir, axın dayanmır.

## Nə üçün belə

- **Fon təmizləmə: Photoroom API (server).** Marketplace məhsul şəkilləri üçün qurulub (ağ fon + AI işıq + kölgə bir sorğuda), nəticə hər telefonda eynidir. Alternativlər: remove.bg (yalnız fon, işıq yoxdur), on-device (iOS Vision / ML Kit: pulsuz, amma Android/iOS fərqli keyfiyyət, Expo Go-da işləmir, dev build lazımdır). Qiymət: Photoroom plan və şəkil sayına görədir, sandbox rejimi pulsuzdur.
- **Tanıma: Claude (`claude-opus-5-5`), structured outputs.** Cavab JSON sxemə (`_shared/listing.ts`) tam uyğun gəlir, parse xətası olmur. Effort `medium`. Təhlükəsizlik imtinası olarsa server avtomatik tövsiyə olunan modeldə təkrarlayır (`fallbacks: "default"`).
- Claude orijinal şəkilləri görür (etiket, qutu, kontekst itməsin), Photoroom paralel işləyir: ümumi vaxt təxminən 10–20 saniyə.
- Yalnız KYC təsdiqli satıcı çağıra bilər (xərc və sui-istifadəyə qarşı). Növbəti addım: istifadəçi başına gündəlik limit.

## Xəta kodları

| Kod | Mənası | App nə edir |
|---|---|---|
| 401 unauthorized | Token yoxdur/köhnədir | mock |
| 403 kyc_required | Satıcı təsdiqlənməyib | mock (sonra: KYC ekranına yönləndirmə) |
| 503 not_configured | ANTHROPIC_API_KEY yoxdur | mock |
| 429 rate_limited / 502 ai_* | AI müvəqqəti əlçatan deyil | mock |
