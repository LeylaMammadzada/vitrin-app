# Android buraxılışı: test APK-dan Google Play-ə

## 0. İndi: test APK (hesab lazım deyil)

Hər push-da `.github/workflows/android-apk.yml` işləyir və APK yığır:

- GitHub → **Actions → Android APK** → son run → **Artifacts → vitrin-android-apk**, və ya
- GitHub → **Releases** → `apk-N` (pre-release) → `vitrin-<commit>.apk` — telefondan birbaşa açmaq rahatdır.

Telefonda: faylı açın → "Naməlum mənbələrdən quraşdırma" icazəsi → Quraşdır.
APK test (debug) açarı ilə imzalanıb və yalnız `arm64-v8a` üçündür (2017-dən sonrakı demək olar ki, bütün telefonlar).
Google Play-ə bu APK yüklənmir.

## 1. Lazım olanlar

| Nə | Qiymət | Qeyd |
|---|---|---|
| Google Play Console hesabı | 25 $ birdəfəlik | play.google.com/console. Fərdi və ya təşkilat (təşkilat üçün D-U-N-S nömrəsi). |
| Expo hesabı (EAS) | Pulsuz plan kifayətdir | `npx eas-cli@latest login`; bulud build növbəsi pulsuzda yavaş ola bilər. |
| Məxfilik siyasəti URL-i | — | `legal-site/privacy.html` hostinqə qoyulmalıdır (GitHub Pages / Netlify). |
| Hesab silinməsi URL-i | — | `legal-site/delete-account.html` (Play tələbidir). |
| Google Cloud service account JSON | Pulsuz | yalnız `eas submit` ilə avtomatik yükləmə üçün. |

**Fərdi vs təşkilat hesabı.** Hazırda yeni **fərdi** hesablar production-a çıxmazdan əvvəl
**closed testing**-də ən azı **12 testçi 14 gün ardıcıl** qoşulu olmalıdır. Təşkilat hesabında bu tələb yoxdur,
amma D-U-N-S və şirkət sənədləri lazımdır. Apple hesabında olduğu kimi, uzunmüddətli həll şirkət (VÖEN) hesabıdır.
Qaydalar dəyişə bilər: hesab açanda Play Console-dakı cari tələbi yoxlayın.

## 2. Bir dəfəlik qurulum

```bash
npx eas-cli@latest login
npx eas-cli@latest init                 # app.json-a projectId yazır
npx eas-cli@latest credentials -p android   # "Generate new keystore" — EAS upload açarını saxlayır
```

Play Console-da **Play App Signing** aktiv olur (defolt): Google son imza açarını saxlayır, EAS yalnız upload açarını.
Upload açarını itirmək problem deyil (Play-dən sıfırlanır), amma `eas credentials`-dan backup endirin.

## 3. Build profilləri (`eas.json`)

| Profil | Nəticə | Nə üçün |
|---|---|---|
| `development` | APK + dev client | Native modul sınağı, Metro ilə |
| `preview` | APK, internal distribution | Testçilərə link ilə paylamaq |
| `production` | AAB (app bundle), `versionCode` avtomatik artır | Google Play |

```bash
npx eas-cli@latest build -p android --profile preview      # test APK (EAS-da)
npx eas-cli@latest build -p android --profile production   # Play üçün .aab
npx eas-cli@latest submit -p android --latest               # internal track-a draft kimi
```

İlk AAB-ni Play Console-a **əl ilə** yükləmək lazımdır (API ilə ilk yükləmə qəbul olunmur), sonrakılar `eas submit` ilə.

## 4. Play Console addımları (ardıcıllıqla)

1. **App yarat**: ad "Vitrin" (sonra dəyişmək olar), dil Azərbaycan, App, Pulsuz.
2. **Paket adı**: `az.vitrin.app` — ilk yükləmədən sonra **dəyişmək olmur**. Domen `vitrinim` olacaqsa, indi `az.vitrinim.app` seçmək daha yaxşıdır.
3. **App content** bölməsi:
   - Privacy policy URL
   - App access: "Bəzi funksiyalar girişlə məhduddur" → baxış üçün test nömrəsi `+994 51 921 23 93`, kod `123456`
   - Ads: Yoxdur
   - Content rating anketi (IARC): istifadəçilər arası mesajlaşma və alış-veriş var → adətən "Everyone/3+" yox, "Teen"/"12+" çıxır
   - Target audience: 18+
   - Data safety (aşağıda)
   - Account deletion: tətbiqdaxili yol + `delete-account.html` URL
   - Financial features: escrow/ödəniş tərəfdaş bank vasitəsilə — "Payments: third-party" seçilir
4. **Store listing**: qısa təsvir (80 simvol), tam təsvir, ikon 512×512, feature graphic 1024×500, ən azı 2 telefon skrinşotu (Maestro `takeScreenshot` ilə yığmaq olar).
5. **Testing → Internal testing**: 100 nəfərə qədər, review demək olar ki, dərhal. İlk yoxlama burada.
6. **Testing → Closed testing**: fərdi hesabda 12+ testçi × 14 gün. Testçilər Google hesabı ilə opt-in linkindən qoşulur.
7. **Production access** üçün müraciət (fərdi hesabda anket) → **Production** → staged rollout (10% → 50% → 100%).

## 5. Data safety formu (Vitrin üçün cavablar)

> Yenilənmiş tam versiya (Instagram, IBAN, analitika daxil), store mətnləri (az/ru/en) və qrafika: [`docs/play-store/listing.md`](play-store/listing.md).

| Məlumat növü | Toplanır | Paylaşılır | Məqsəd | Məcburi |
|---|---|---|---|---|
| Telefon nömrəsi | Bəli | SMS provayderi (xidmət göstərən) | Hesab, təhlükəsizlik | Bəli |
| Ad | Bəli | Xeyr | Hesab | Bəli |
| Ünvan (çatdırılma) | Bəli | Kuryer | Funksionallıq | Xeyr |
| Şəxsiyyət sənədi, FİN (satıcı) | Bəli | Xeyr | Fırıldaq qarşısı, təhlükəsizlik | Satıcılar üçün |
| Fotolar (elan, selfie) | Bəli | AI xidməti (yalnız elan şəkilləri) | Funksionallıq | Xeyr |
| Mesajlar (tətbiqdaxili) | Bəli | Xeyr | Funksionallıq, fırıldaq qarşısı | Xeyr |
| Alış tarixçəsi | Bəli | Bank / ödəniş xidməti | Funksionallıq | Bəli |
| Ödəniş məlumatı (kart) | **Xeyr** — bank birbaşa emal edir | — | — | — |
| Dəqiq məkan, kontaktlar | Xeyr | — | — | — |
| Crash / diaqnostika | Analitika qoşulanda Bəli | — | Analitika | Xeyr |

Ümumi suallar: məlumat ötürülərkən şifrələnir — **Bəli**; istifadəçi silinmə tələb edə bilər — **Bəli**.
"Xidmət göstərənə ötürmə" Play-in tərifinə görə "sharing" sayılmır; yuxarıdakı "Paylaşılır" sütunu məlumat üçündür.

## 6. Buraxılışdan əvvəl Android yoxlama siyahısı

- [ ] `npm run verify` (typecheck + lint + Jest) yaşıl
- [ ] Maestro: `maestro test .maestro/` real telefonda (Android 10, 13, 15) — xüsusən `07-android-back`
- [ ] Sistem "geri": ödəniş uğurlu / elan dərc olundu / təsdiqləndi ekranlarından vitrinə qayıdır
- [ ] Klaviatura: telefon, OTP, çat, elan yoxlama ekranlarında düymə klaviaturanın altında qalmır
- [ ] SMS kodu Android avtodoldurma (Google Messages təklif zolağı)
- [ ] Kamera icazəsi rədd ediləndə ekran izah göstərir, "Ayarlara keç" işləyir
- [ ] Kiçik ekran (360×640) və böyük şrift (Ayarlar → Şrift ölçüsü maksimum)
- [ ] Qaranlıq rejim: tətbiq hələlik yalnız açıq rejimdədir (`userInterfaceStyle: light`) — status bar oxunur
- [ ] Gesture navigation və 3 düyməli naviqasiya: tab bar sistem zolağının altında qalmır
- [ ] Offline / zəif internet: OTP göndərmədə "Bağlantı xətası" mesajı
- [ ] `versionCode` artıb (EAS `autoIncrement`), `version` dəyişib (`app.json`)

## 7. Android-ə xas qeydlər (kodda edilənlər)

- `app.json`: `package: az.vitrin.app`, `versionCode`, `softwareKeyboardLayoutMode: resize`, `allowBackup: false`
  (sessiya tokeni Google backup-a getməsin), lazımsız icazələr (`RECORD_AUDIO`, köhnə storage, `SYSTEM_ALERT_WINDOW`) bloklanıb.
- Expo SDK 58-də Android həmişə edge-to-edge-dir: `Screen` komponenti `KeyboardAvoidingView`-u Android-də də `padding` ilə işlədir.
- `Text`: `includeFontPadding: false` — Inter şrifti Android-də şaquli sürüşmür, düymə mətnləri mərkəzdədir.
- `useBackToHome()` (`src/hooks/useHardwareBack.ts`): yekun ekranlarda sistem "geri" düyməsi.
- `predictiveBackGestureEnabled: false` — Android 15+ proqnozlu geri animasiyası hələlik bağlıdır (expo-router ilə sınaqdan sonra açılacaq).
