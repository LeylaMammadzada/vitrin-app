# Google Play: store listing və App content cavabları

Bu faylı Play Console-a köçürmək üçün istifadə edin. Şəkillər eyni qovluqdadır (`docs/play-store/graphics/`).
Ad hələ "Vitrin"dir; ad dəyişsə (məs. "Vitrinim") yalnız başlıq və mətnlərdəki ad dəyişir.

## 1. Əsas məlumat

| Sahə | Dəyər |
|---|---|
| App name (30) | **Vitrin — yoxlanılmış satıcılar** (30 simvol) |
| Default language | Azerbaijani (az-AZ) |
| App or game | App |
| Free or paid | Free |
| Category | Shopping |
| Tags | Shopping, Fashion, Marketplace |
| Contact email | (Leyla dəstək ünvanını yazmalıdır, məs. support@vitrinim.az) |
| Website | https://leylamammadzada.github.io/vitrin-app/ (domen alınanda dəyişin) |
| Privacy policy | https://leylamammadzada.github.io/vitrin-app/privacy.html |
| Account deletion URL | https://leylamammadzada.github.io/vitrin-app/delete-account.html |

## 2. Mətnlər

### Azərbaycan dili (əsas)

**Qısa təsvir (80):**
> Yoxlanılmış satıcılardan geyim və telefon. Pul siz qəbul edənə qədər qorunur.

(77 simvol)

**Tam təsvir (4000):**

> Vitrin — Bakıda şəxsiyyəti təsdiqlənmiş satıcıların və bloggerlərin geyim, telefon və aksesuar satdığı etibarlı marketplace-dir.
>
> **Niyə Vitrin?**
> • Hər satıcı yoxlanılıb: vəsiqə + canlı selfie ilə şəxsiyyət təsdiqi. Saxta profil yoxdur.
> • Pulunuz qorunur: ödəniş bankda saxlanılır və yalnız siz məhsulu qəbul edəndən sonra satıcıya keçir. Problem olsa, 48 saat ərzində bildirirsiniz.
> • Telefonlar yoxlanılır: hər telefon elanında IMEI oğurluq və blok bazalarında yoxlanılır, batareya sağlamlığı göstərilir.
> • Standart, təmiz şəkillər: AI fonu təmizləyir, hər elan eyni səliqəli görünür.
> • Blogger qarderobları: sevdiyiniz bloggerlərin geyimləri və “look” dəstləri bir yerdə.
>
> **Satmaq 1 dəqiqədir**
> Şəkil çəkin — AI kateqoriyanı, markanı, rəngi, ölçünü, təsviri və qiymət aralığını özü doldurur. Siz yalnız qiyməti təsdiqləyirsiniz. Bloggerlər Instagram postlarını bir kliklə elana çevirə bilir.
>
> **Rahat çatdırılma**
> Bakı daxilində kuryer və ya şəxsən görüş. Görüşdə QR kodu skan edirsiniz — məhsul təhvil alındı.
>
> **Təhlükəsiz ünsiyyət**
> Tətbiqdaxili çat: nömrəniz heç vaxt görünmür. Kart nömrəsi və “kartıma at” kimi platformadan kənar ödəniş təklifləri barədə xəbərdarlıq edirik.
>
> **Rəylər və reytinq**
> Rəyi yalnız məhsulu həqiqətən alan yazır — saxta rəy yoxdur.
>
> Alıcı üçün yalnız telefon nömrəsi kifayətdir. Satmaq üçün şəxsiyyətinizi bir dəfə təsdiqləyirsiniz.

### Русский

**Краткое описание (80):**
> Одежда и телефоны от проверенных продавцов. Деньги защищены до получения.

**Полное описание:**

> Vitrin — маркетплейс в Баку, где продают только продавцы с подтверждённой личностью: одежда, телефоны, аксессуары и гардеробы блогеров.
>
> • Проверенные продавцы: удостоверение личности + живое селфи.
> • Безопасная оплата: деньги хранятся в банке и переводятся продавцу только после того, как вы подтвердите получение. Спор можно открыть в течение 48 часов.
> • Проверка телефонов: IMEI проверяется по базам краж и блокировок, показывается состояние батареи.
> • Аккуратные фото: ИИ убирает фон, все объявления выглядят одинаково чисто.
> • Продать за минуту: сфотографируйте вещь — ИИ сам заполнит категорию, бренд, размер, описание и подскажет цену. Блогеры импортируют посты из Instagram.
> • Курьер по Баку или личная встреча с подтверждением по QR-коду.
> • Чат без раскрытия номера, отзывы только от реальных покупателей.

### English

**Short description (80):**
> Clothes and phones from verified Baku sellers. Money held until you accept.

**Full description:**

> Vitrin is a Baku marketplace where every seller is ID-verified. Buy pre-loved fashion, phones and accessories, and shop bloggers' wardrobes.
>
> • Verified sellers: ID document + live selfie check.
> • Protected payments: the bank holds your money and releases it to the seller only after you accept the item. Open a dispute within 48 hours if something is wrong.
> • Checked phones: every phone listing's IMEI is checked against theft and blacklist databases; battery health is shown.
> • Clean, consistent photos: AI removes backgrounds so every listing looks the same.
> • Sell in a minute: take a photo and AI fills in category, brand, size, description and a price range. Bloggers can turn Instagram posts into listings.
> • Courier delivery in Baku or meet in person and confirm handover with a QR code.
> • In-app chat that never shows your phone number, and reviews only from real buyers.

## 3. Qrafika (`docs/play-store/graphics/`)

| Fayl | Ölçü | Play tələbi |
|---|---|---|
| `icon-512.png` | 512×512 | App icon (32-bit PNG) |
| `feature-graphic.png` | 1024×500 | Feature graphic |
| `screenshot-1-home.png` … `screenshot-6-*.png` | 1080×1920 | Telefon skrinşotları (2–8 ədəd, 9:16) |

Skrinşotlar web demo rejimindən (nümunə məlumat) çəkilib; real məlumatla yeniləmək üçün: `node scripts/play-screenshots.mjs`
(əvvəlcə `EXPO_PUBLIC_DATA_MODE=mock npx expo export --platform web --output-dir /tmp/webdist`).

## 4. App content cavabları

| Bölmə | Cavab |
|---|---|
| Privacy policy | yuxarıdakı URL |
| Ads | **No**, tətbiqdə reklam yoxdur |
| App access | **All or some functionality is restricted** → Instructions: "Telefon: +994 51 921 23 93, SMS kodu: 123456. Satıcı funksiyaları üçün bu hesab artıq təsdiqlənib." |
| Content rating (IARC) | Category: **Shopping / Commerce**. Users interact/communicate: **Yes** (tətbiqdaxili çat). Shares user location: **No**. Digital purchases: **No** (fiziki mal). Violence/sexual/drugs/gambling: **No**. Gözlənilən nəticə: PEGI 12 / Teen (istifadəçilər arası ünsiyyətə görə) |
| Target audience | **18+** (ödəniş və şəxsiyyət təsdiqinə görə). "Appeals to children" — **No** |
| News app | No |
| COVID-19 | No |
| Data safety | aşağıda |
| Government app | No |
| Financial features | **Yes** → "Payments and transfers": ödəniş lisenziyalı tərəfdaş bank vasitəsilə, tətbiq pulu özü saxlamır |
| Health | No |
| Account deletion | Tətbiqdaxili: Profil → Hesabı sil. Veb: delete-account.html |

## 5. Data safety (yenilənmiş: Instagram, IBAN, analitika daxil)

**Ümumi:**
- Does your app collect or share any of the required user data types? — **Yes**
- Is all of the user data collected by your app encrypted in transit? — **Yes** (HTTPS/TLS)
- Do you provide a way for users to request that their data is deleted? — **Yes** (tətbiqdə və veb səhifədə)

**Məlumat növləri** (Collected = toplanır, Shared = üçüncü tərəfə ötürülür; xidmət göstərənlər "shared" sayılmır):

| Play kateqoriyası | Növ | Collected | Shared | Optional? | Məqsəd |
|---|---|---|---|---|---|
| Personal info | Name | Yes | No | Required (satıcı), optional (alıcı) | Account management, Fraud prevention |
| Personal info | Email address | Yes (yalnız Google/Apple ilə girişdə) | No | Optional | Account management |
| Personal info | Phone number | Yes | No | Required | Account management, Fraud prevention, App functionality |
| Personal info | Address | Yes (kuryer çatdırılmasında) | No¹ | Optional | App functionality |
| Personal info | Other info (vəsiqə, FİN) | Yes (yalnız satıcı) | No¹ | Optional (yalnız satmaq üçün) | Fraud prevention, security, compliance |
| Financial info | Purchase history | Yes | No | Required | App functionality |
| Financial info | Other financial info (IBAN) | Yes (yalnız satıcı) | No¹ | Optional | App functionality (payout) |
| Financial info | Credit/debit card | **No** — bank səhifəsində daxil edilir, bizdə saxlanmır | — | — | — |
| Photos and videos | Photos | Yes (elan şəkilləri, selfie, mübahisə sübutu) | No¹ | Optional | App functionality, Fraud prevention |
| Messages | Other in-app messages | Yes | No | Optional | App functionality, Fraud prevention |
| App activity | App interactions | Yes (funnel hadisələri, şəxsi məlumatsız) | No | Required | Analytics |
| App activity | In-app search history | No (axtarış sözü saxlanmır) | — | — | — |
| App activity | Other user-generated content (elan mətnləri, rəylər) | Yes | No | Optional | App functionality |
| App info and performance | Crash logs, Diagnostics | No (crash analitikası qoşulanda Yes) | — | — | — |
| Device or other IDs | Device or other IDs (push token) | Yes | No | Optional | App functionality (bildirişlər) |
| Location | Approximate / Precise | **No** (rayonu istifadəçi özü yazır) | — | — | — |
| Contacts, Calendar, Audio, Health, Web history | — | No | — | — | — |

¹ Xidmət göstərənlərə ötürülür (Play tərifinə görə "sharing" deyil): SMS provayderi (telefon), Didit (vəsiqə + selfie),
partnyor bank (sifariş, IBAN), kuryer şirkəti (ünvan, telefon), Anthropic / Photoroom (yalnız elan şəkilləri), Supabase (hostinq).
Instagram idxalı: yalnız istifadəçinin öz postlarının şəkil və mətni oxunur, Instagram-a heç nə yazılmır.

## 6. İlk buraxılış qeydi (Release notes, az)

> Vitrin-in ilk versiyası: yoxlanılmış satıcılar, AI ilə elan, bankda qorunan ödəniş, Bakı daxili kuryer və QR ilə təhvil.
