# iOS: TestFlight-a ilk build (Kamranın Apple hesabı ilə)

Kod hazırdır: bundle id `az.vitrin.app`, ikon, splash, Apple ilə giriş, tətbiq daxilində hesab silmə,
şifrələmə bəyannaməsi (`usesNonExemptEncryption: false`), Azərbaycan dilində kamera/qalereya icazə mətnləri.
Mac lazım deyil: build EAS buludunda yığılır.

Cəmi 4 hissə var. Təxmini vaxt 40–60 dəqiqə, bunun 20–25 dəqiqəsi build-i gözləməkdir.

---

## 1. Kamran: App Store Connect (10 dəq)

1. **developer.apple.com → Account → Membership**: **Team ID**-ni kopyalayın (10 simvol, məs. `AB12CD34EF`).
2. **appstoreconnect.apple.com → Apps → “+” → New App**
   - Platform: iOS
   - Name: `Vitrinim` (“Vitrin” adı App Store-da tutula bilər; ad sonra dəyişdirilə bilər)
   - Primary language: English (Azərbaycan dili siyahıda yoxdur; tətbiqin özü azərbaycancadır)
   - Bundle ID: `az.vitrin.app` (siyahıda yoxdursa: developer.apple.com → Identifiers → “+” → App IDs → `az.vitrin.app`,
     **Sign In with Apple** və **Push Notifications** işarələyin, sonra geri qayıdın)
   - SKU: `vitrin-001`
   - User Access: Full Access
3. **Users and Access → Integrations → App Store Connect API → Team Keys → “+”**
   - Name: `Vitrin EAS`, Access: **App Manager**
   - **Download API Key** (`AuthKey_XXXX.p8`). Bu fayl yalnız bir dəfə endirilir.
   - Səhifədəki **Key ID** və **Issuer ID**-ni kopyalayın.
4. Bu 4 şeyi Leylaya təhlükəsiz yolla göndərin (WhatsApp mesajı yox, məsələn şifrəli qeyd):
   `.p8 fayl`, `Key ID`, `Issuer ID`, `Team ID`.
   Açar yalnız Vitrin build-i üçündür. Test bitəndə Kamran onu eyni yerdən **Revoke** edə bilər.

> Kamranın hesabı **şirkət** hesabıdırsa: GitHub → Settings → Variables → `APPLE_TEAM_TYPE` = `COMPANY_OR_ORGANIZATION`.

## 2. Leyla: Expo və GitHub (10 dəq)

1. **expo.dev**: pulsuz hesab açın → **Account settings → Access tokens → Create token** (`github-ci`) → kopyalayın.
2. **GitHub → LeylaMammadzada/vitrin-app → Settings → Secrets and variables → Actions → New repository secret**:

   | Ad | Dəyər |
   |---|---|
   | `EXPO_TOKEN` | Expo token |
   | `ASC_API_KEY_P8` | `.p8` faylını mətn redaktorunda açın, `-----BEGIN PRIVATE KEY-----`-dən sonuna qədər hamısını yapışdırın |
   | `ASC_KEY_ID` | Key ID |
   | `ASC_ISSUER_ID` | Issuer ID |
   | `APPLE_TEAM_ID` | Team ID |

3. **GitHub → Actions → iOS TestFlight → Run workflow** (branch: `main`) → **Run**.
   Workflow yoxlamaları keçir və build-i EAS-a göndərir. Build-in gedişini **expo.dev → Projects → vitrin → Builds**-də izləyin.
   İlk dəfə EAS Apple-da sertifikat və provisioning profile-ı özü yaradır.
4. Build bitəndə avtomatik TestFlight-a göndərilir. Apple 5–30 dəqiqə “Processing” edir.

## 3. Kamran: TestFlight-da test edənlər (5 dəq)

1. App Store Connect → **Vitrinim → TestFlight**.
2. Build-də “Missing Compliance” görünsə: **Manage → None of the algorithms mentioned** (app.json-da artıq var, adətən soruşulmur).
3. **Internal Testing → “+” → qrup “Komanda”** → Leylanı və digərlərini əlavə edin.
   Internal tester olmaq üçün şəxs **Users and Access**-də komandaya əlavə olunmalıdır (rol: Developer və ya Marketing kifayətdir).
   Alternativ: **External Testing**, e-poçt ilə dəvət (Apple-ın qısa beta yoxlaması lazımdır, ~1 gün).
4. Test edənlər iPhone-da **TestFlight** tətbiqini quraşdırır → dəvətdən **Install**.

## 4. Leyla: Supabase (5 dəq)

1. **Authentication → Providers → Apple → Enable**
   - **Client IDs**: `az.vitrin.app`
   - Secret Key boş qala bilər (iPhone-da yerli Apple girişi üçün lazım deyil).
2. **Authentication → URL Configuration → Redirect URLs**: `vitrin://**` (Google girişi üçün; əvvəl əlavə olunubsa, keçin).
3. **SQL Editor**-də bu fayl(lar)ı sırayla işə salın (əvvəl işə salınıbsa, keçin):
   - `supabase/migrations/20261129060000_google_profile.sql`
   - `supabase/migrations/20261129080000_delete_account.sql` (Profil → Hesabı sil)

---

## Alternativ: GitHub əvəzinə Kamranın kompüterindən

Kamranda Node.js varsa, API açarı paylaşmadan:

```bash
git clone https://github.com/LeylaMammadzada/vitrin-app && cd vitrin-app && npm ci
npx eas-cli@latest login          # Leylanın Expo hesabı (və ya Kamranın; layihə onun adına yaranır)
npx eas-cli@latest init
npx eas-cli@latest build -p ios --profile production --auto-submit
# Apple ID ilə daxil olun, 2FA kodu Kamranın iPhone-una gəlir; "Generate new certificate" → Yes
```

## Yeni versiya

Kodu `main`-ə birləşdirin → **Actions → iOS TestFlight → Run workflow**. Build nömrəsi avtomatik artır
(`eas.json`: `appVersionSource: remote`, `autoIncrement`). Müştəriyə görünən versiya `app.json` → `version`.

## App Store-a çıxmazdan əvvəl (TestFlight üçün lazım deyil)

- Öz Apple hesabı (ideal: şirkət/VÖEN). Tətbiq sonra **App Transfer** ilə Kamranın hesabından köçürülə bilər.
- Məxfilik siyasəti və hesab silmə səhifəsi: `legal-site/` hostinqə qoyulmalı, URL App Store Connect-ə yazılmalıdır.
- App Privacy anketi: telefon, ad, e-poçt (Google/Apple), şəkillər, şəxsiyyət sənədi (KYC), alış tarixçəsi.
- Ekran görüntüləri (6.9" iPhone), təsvir, açar sözlər.
- Apple-ın yoxlaması üçün demo hesab: telefon `+994 51 921 23 93`, kod `123456` (Supabase test nömrəsi).
- Real SMS (Twilio), real ödəniş (bank partnyoru) və Didit KYC açarları.

## Tez-tez rast gəlinən xətalar

| Xəta | Həll |
|---|---|
| `Çatışmayan secret-lər` | 2-ci addımdakı 5 secret-in adını yoxlayın (böyük hərflə) |
| `Bundle identifier az.vitrin.app is not available` | Başqa komandada qeydiyyatdadır: app.json-da `ios.bundleIdentifier`-i `az.vitrinim.app` edin |
| `You have no team associated` / 403 | API açarının rolu App Manager və ya Admin olmalıdır |
| Build-də “Missing Compliance” | 3-cü hissə, 2-ci bənd |
| Apple ilə giriş: “not_enabled” | 4-cü hissə, 1-ci bənd |
| Push bildirişləri gəlmir | `eas init` app.json-a projectId yazmalıdır; workflow bunu özü edir |
