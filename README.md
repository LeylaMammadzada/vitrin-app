# Vitrin (müvəqqəti ad)

Bakı üçün premium ikinci əl / blogger marketplace. React Native + Expo (TypeScript), Expo Router.
Əvvəlcə iOS, sonra Android.

## Sprint 1-də nə var

| Ekran (dizayn №) | Fayl | Vəziyyət |
|---|---|---|
| 01 Xoş gəldiniz | `src/app/(auth)/welcome.tsx` | ✅ |
| 02 Telefon nömrəsi (+994, format, yoxlama) | `src/app/(auth)/phone.tsx` | ✅ mock |
| 03 SMS kod (6 xana, 60 san. taymer, iOS kod avtodoldurma) | `src/app/(auth)/otp.tsx` | ✅ mock |
| 04 KYC seçimi (SİMA / Vəsiqə + selfie) | `src/app/(auth)/kyc.tsx` | ✅ |
| SİMA keçidi | `src/app/(auth)/sima.tsx` | simulyasiya |
| 05 Vəsiqə çəkimi | `src/app/(auth)/kyc-id.tsx` | UI, kamera Sprint 2 |
| 06 Selfie | `src/app/(auth)/selfie.tsx` | UI, kamera Sprint 2 |
| 07 Təsdiqləndi | `src/app/(auth)/verified.tsx` | ✅ |
| 08 Əsas səhifə + tab bar | `src/app/(tabs)/index.tsx` | ✅ mock data |
| 09/10 Bölmələr (2-ci əl, Mall, Handmade, Bloggerlər) + çip filtri | `src/app/section/[slug].tsx` | ✅ mock data |
| 13/14 Məhsul (sadə önizləmə) | `src/app/product/[id].tsx` | Sprint 2-də tam |

Dizayn tokenləri: `src/theme/` (rənglər, Inter + Fraunces, boşluq, radius, kölgə).
Komponentlər: `src/components/` (Button, Badge, Chip, OtpInput, ProductCard, EscrowBanner, Stepper, NavBar…).
Mock auth: `src/services/auth.ts` — **test kodu: 123456**. Supabase qoşulanda yalnız bu fayl dəyişir.

## iPhone-da test (Apple Developer hesabı lazım deyil)

1. Kompüterdə Node.js 20+ olsun.
2. `npm install`
3. `npx expo start`
4. iPhone-a App Store-dan **Expo Go** yükləyin.
5. Terminaldakı QR kodu iPhone kamerası ilə oxudun → Expo Go-da açılır.
   Telefon və kompüter eyni Wi‑Fi-da olmalıdır (olmursa: `npx expo start --tunnel`).

Brauzerdə tez baxmaq üçün: `npx expo start --web`.

## Sonra: TestFlight / App Store

Expo Go yalnız inkişaf üçündür. Testçilərə real tətbiq paylamaq üçün:
1. Apple Developer Program (99 $/il) — fiziki şəxs kimi və ya şirkət (D-U-N-S) ilə.
2. `npx eas-cli@latest login` → `npx eas-cli@latest build -p ios --profile preview` (bulud build, Mac lazım deyil).
3. `npx eas-cli@latest submit -p ios` → TestFlight.

## Yoxlama

```bash
npm run typecheck   # tsc --noEmit
npx expo export --platform ios   # iOS bundle yığılırmı
```

## Android

- Test APK: hər push-dan sonra GitHub **Releases → apk-N** (və ya Actions → Android APK → Artifacts). Expo hesabı lazım deyil.
- Google Play prosesi, Data safety cavabları və buraxılış yoxlama siyahısı: [`docs/android-release.md`](docs/android-release.md).
- iOS TestFlight (Kamranın Apple hesabı ilə, Mac lazım deyil): [`docs/ios-testflight.md`](docs/ios-testflight.md), GitHub → Actions → **iOS TestFlight**.

## QA

```bash
npm run verify        # typecheck + lint + Jest
npm test              # yalnız Jest (src/__tests__)
maestro test .maestro/   # E2E: OTP, KYC, elan, checkout, çat, Android geri düyməsi
```

CI (`.github/workflows/ci.yml`) hər PR-da typecheck, lint, Jest və Android bundle yığımını yoxlayır.
Maestro emulatorda: Actions → **E2E Android (Maestro)** → Run workflow.

## Hüquqi sənədlər

Mətn: `src/legal/content.ts` (qaralama, hüquqşünas yoxlamalıdır). Tətbiqdə: Xoş gəldiniz və Profil ekranlarından.
Statik sayt: `npm run legal:build` → `legal-site/` (privacy, terms, delete-account).

## Google ilə giriş (Supabase Auth)

Kod: `src/services/google.ts` (OAuth + PKCE, `expo-web-browser`). Gizli açar app-da yoxdur; Google Client ID/Secret Supabase-də saxlanır.

1. **Google Cloud Console** → APIs & Services → OAuth consent screen: "External", app adı Vitrin, dəstək e-poçtu. Scopes: `email`, `profile`, `openid`.
2. Credentials → Create credentials → OAuth client ID → **Web application**.
   Authorized redirect URIs: `https://wdhhswvcqrmqvpqcxjnv.supabase.co/auth/v1/callback`. Client ID və Client Secret-i kopyalayın.
3. **Supabase** → Authentication → Sign In / Providers → Google → Enable, Client ID + Client Secret → Save.
4. Supabase → Authentication → URL Configuration → Redirect URLs: `vitrin://**` və `exp://**` (Expo Go üçün).
5. SQL Editor-da `supabase/migrations/20261129060000_google_profile.sql` (profilə Google adı və şəkli).
