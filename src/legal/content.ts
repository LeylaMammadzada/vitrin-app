/**
 * Hüquqi sənədlər: tətbiqdaxili ekranlar (src/app/legal/[doc].tsx) və statik sayt
 * (legal-site/, `npm run legal:build`) eyni mətndən yaranır. Mətni yalnız burada dəyişin.
 *
 * QARALAMA: dərcdən əvvəl hüquqşünas yoxlamalıdır. [Kvadrat mötərizədəki] yerlər
 * şirkət qeydiyyatından sonra doldurulmalıdır.
 */

export type LegalDocId = 'privacy' | 'terms';

export type LegalSection = { heading: string; body: string[] };

export type LegalDoc = {
  id: LegalDocId;
  title: string;
  version: string;
  updatedAt: string; // ISO tarix
  intro: string;
  sections: LegalSection[];
};

export const COMPANY = {
  appName: 'Vitrin',
  legalName: '[Şirkətin hüquqi adı] MMC',
  voen: '[VÖEN]',
  address: '[Hüquqi ünvan], Bakı, Azərbaycan',
  email: '[privacy@vitrin.az]',
  supportEmail: '[support@vitrin.az]',
};

const C = COMPANY;

export const privacy: LegalDoc = {
  id: 'privacy',
  title: 'Məxfilik siyasəti',
  version: '0.1 (qaralama)',
  updatedAt: '2026-11-28',
  intro:
    `Bu siyasət ${C.appName} mobil tətbiqindən və saytından istifadə edərkən şəxsi məlumatlarınızın necə toplandığını, ` +
    'nə üçün istifadə olunduğunu, kimlərə ötürüldüyünü və hansı hüquqlarınızın olduğunu izah edir. Sənəd ' +
    '“Fərdi məlumatlar haqqında” Azərbaycan Respublikasının Qanununa (11 may 2010, № 998-IIIQ) uyğun hazırlanıb.',
  sections: [
    {
      heading: '1. Məlumatların sahibi və operatoru',
      body: [
        `Fərdi məlumatların operatoru ${C.legalName}dir (VÖEN ${C.voen}, ünvan: ${C.address}). Məxfiliklə bağlı sorğular üçün: ${C.email}.`,
      ],
    },
    {
      heading: '2. Hansı məlumatları toplayırıq',
      body: [
        'Hesab: mobil telefon nömrəsi (SMS kodu ilə giriş), ad, profil şəkli, istəyə görə Instagram istifadəçi adı.',
        'Satıcı doğrulaması (KYC): SİMA ilə daxil olduqda SİMA-nın ötürdüyü ad, soyad, FİN; vəsiqə ilə doğrulamada şəxsiyyət vəsiqəsinin hər iki üzünün şəkli və selfie (üz şəkli). Alıcılardan şəxsiyyət sənədi tələb olunmur.',
        'Elanlar: məhsul şəkilləri, təsvir, qiymət, vəziyyət, texnika üçün IMEI nömrəsi.',
        'Sifarişlər: çatdırılma ünvanı, sifariş tarixçəsi, ödəniş statusu. Kart məlumatlarını biz saxlamırıq: kart məlumatlarını birbaşa bank / ödəniş xidməti emal edir.',
        'Çat: tətbiqdaxili mesajlar və qiymət təklifləri (fırıldaqçılığın qarşısını almaq üçün avtomatik yoxlanır).',
        'Texniki: cihaz modeli, əməliyyat sistemi, tətbiq versiyası, IP ünvanı, xəta qeydləri, bildiriş (push) tokeni.',
        'Biz dəqiq məkan (GPS), kontaktlar, mikrofon və ya fonda kamera məlumatı toplamırıq. Kamera yalnız siz şəkil çəkəndə işləyir.',
      ],
    },
    {
      heading: '3. Məqsədlər və hüquqi əsas',
      body: [
        'Hesabın yaradılması və girişin təhlükəsizliyi (müqavilənin icrası).',
        'Satıcıların şəxsiyyətinin yoxlanılması, saxta hesabların və fırıldaqçılığın qarşısının alınması (açıq razılığınız və qanuni maraq).',
        'Elanların dərci, axtarış, sifariş, qorunan ödəniş (escrow) və çatdırılmanın təşkili (müqavilənin icrası).',
        'Mübahisələrin həlli, şikayətlərə baxılması və qanunvericiliyin tələblərinin icrası (hüquqi öhdəlik).',
        'Xidmətin yaxşılaşdırılması və xətaların aradan qaldırılması (qanuni maraq, ümumiləşdirilmiş şəkildə).',
        'Marketinq bildirişləri yalnız ayrıca razılığınızla göndərilir və istənilən vaxt ayarlardan söndürülə bilər.',
      ],
    },
    {
      heading: '4. Biometrik və şəxsiyyət məlumatları',
      body: [
        'Selfie və vəsiqə şəkilləri yalnız satıcının şəxsiyyətini təsdiqləmək üçün, siz “Doğrulamaya başla” düyməsinə basaraq açıq razılıq verdikdən sonra emal olunur.',
        'Bu şəkillər digər istifadəçilərə heç vaxt göstərilmir. Doğrulama nəticəsi (“Təsdiqlənmiş” nişanı) profilinizdə görünür.',
        'Doğrulamadan sonra sənəd şəkilləri [90 gün] ərzində silinir; yalnız nəticə, tarix və sənədin son 4 rəqəmi saxlanılır (fırıldaq araşdırmaları üçün).',
        'Razılığınızı istənilən vaxt geri götürə bilərsiniz; bu halda satıcı statusu dayandırılır.',
      ],
    },
    {
      heading: '5. Məlumatları kimlərlə paylaşırıq',
      body: [
        'Digər istifadəçilər: profil adınız, nişanlarınız, elanlarınız və reytinqiniz. Telefon nömrəniz alıcılara və satıcılara göstərilmir.',
        'Xidmət göstərənlər (yalnız bizim tapşırığımızla və müqavilə əsasında): bulud infrastrukturu və verilənlər bazası (Supabase), SMS göndərmə xidməti, SİMA (Rəqəmsal İnkişaf və Nəqliyyat Nazirliyi sistemi), tərəfdaş bank / ödəniş xidməti, kuryer xidməti, AI ilə elan doldurma (Anthropic) və şəkil fonunun təmizlənməsi (Photoroom).',
        'AI xidmətlərinə yalnız elan şəkilləri göndərilir; KYC sənədləri və selfie AI xidmətlərinə göndərilmir.',
        'Dövlət orqanları: yalnız qanunla nəzərdə tutulmuş hallarda və müvafiq sorğu əsasında.',
        'Məlumatlarınızı reklam məqsədilə satmırıq.',
      ],
    },
    {
      heading: '6. Sərhədkənar ötürmə',
      body: [
        'Bəzi xidmət göstərənlərin serverləri Azərbaycandan kənarda yerləşir. Belə ötürmə yalnız qanunun tələblərinə uyğun, adekvat qorunma təminatı və ya razılığınız əsasında, müqavilə ilə məxfilik öhdəliyi götürülməklə həyata keçirilir.',
        '[Hüquqşünasla yoxlanılmalı: fərdi məlumatların Azərbaycan ərazisində saxlanılması tələbləri və hansı məlumatların yerli serverdə qalmalı olduğu.]',
      ],
    },
    {
      heading: '7. Saxlama müddətləri',
      body: [
        'Hesab məlumatları: hesab aktiv olduğu müddətdə.',
        'Sifariş və ödəniş qeydləri: vergi və mühasibat qanunvericiliyinin tələb etdiyi müddətdə ([5 il]).',
        'Çat mesajları: son fəaliyyətdən [2 il] sonra və ya hesab silinəndə (açıq mübahisə yoxdursa).',
        'Hesab silindikdən sonra məlumatlar [30 gün] ərzində silinir və ya anonimləşdirilir; qanunla saxlanması tələb olunanlar istisnadır.',
      ],
    },
    {
      heading: '8. Təhlükəsizlik',
      body: [
        'Məlumatlar ötürülərkən (TLS) və saxlanılarkən şifrələnir. Bazaya giriş sətir səviyyəsində qaydalarla (RLS) məhdudlaşdırılıb: hər istifadəçi yalnız öz məlumatlarını görür.',
        'KYC sənədlərinə yalnız səlahiyyətli moderatorlar iki mərhələli giriş (2FA) ilə baxa bilər; hər baxış audit jurnalına yazılır.',
      ],
    },
    {
      heading: '9. Hüquqlarınız',
      body: [
        'Haqqınızda hansı məlumatların emal olunduğunu öyrənmək və surətini almaq.',
        'Yanlış məlumatların düzəldilməsini, lazımsız məlumatların silinməsini və ya emalın məhdudlaşdırılmasını tələb etmək.',
        'Razılığınızı geri götürmək (bu, əvvəlki emalın qanuniliyinə təsir etmir).',
        'Hüquqlarınızın pozulduğunu düşünürsünüzsə, müvafiq səlahiyyətli dövlət orqanına və ya məhkəməyə müraciət etmək.',
        `Sorğuları ${C.email} ünvanına və ya tətbiqdə Profil → Ayarlar → “Məlumatlarım” bölməsindən göndərə bilərsiniz. Cavab müddəti: qanunla müəyyən edilmiş müddətdə, adətən [7 iş günü].`,
      ],
    },
    {
      heading: '10. Hesabın silinməsi',
      body: [
        'Hesabınızı tətbiqdə Profil → Ayarlar → “Hesabı sil” ilə və ya saytda “Hesabın silinməsi” səhifəsindən istənilən vaxt silə bilərsiniz.',
        'Açıq sifariş və ya escrow-da saxlanılan məbləğ varsa, silinmə həmin əməliyyatlar bağlanandan sonra tamamlanır.',
      ],
    },
    {
      heading: '11. Yaş həddi',
      body: [
        'Xidmət 18 yaşdan yuxarı şəxslər üçündür. 18 yaşından kiçik olduğunu bildiyimiz şəxslərin hesabları bağlanır.',
      ],
    },
    {
      heading: '12. Dəyişikliklər və əlaqə',
      body: [
        'Siyasət dəyişəndə tətbiqdə bildiriş göstəririk; əhəmiyyətli dəyişikliklər üçün yenidən razılıq istəyə bilərik.',
        `Əlaqə: ${C.email} · ${C.legalName}, ${C.address}.`,
      ],
    },
  ],
};

export const terms: LegalDoc = {
  id: 'terms',
  title: 'İstifadə şərtləri',
  version: '0.1 (qaralama)',
  updatedAt: '2026-11-28',
  intro:
    `Bu şərtlər ${C.appName} platformasından (mobil tətbiq və sayt) istifadə qaydalarını müəyyən edir. ` +
    'Qeydiyyatdan keçməklə və ya xidmətdən istifadə etməklə bu şərtləri və Məxfilik siyasətini qəbul edirsiniz.',
  sections: [
    {
      heading: '1. Tərəflər',
      body: [
        `Xidməti ${C.legalName} (VÖEN ${C.voen}) göstərir. “İstifadəçi” platformada qeydiyyatdan keçmiş hər kəsdir; “Satıcı” elan yerləşdirən, “Alıcı” məhsul alan istifadəçidir.`,
      ],
    },
    {
      heading: '2. Platformanın rolu',
      body: [
        `${C.appName} alıcı ilə satıcını görüşdürən elektron ticarət vasitəçisidir. Satış müqaviləsi alıcı ilə satıcı arasında bağlanır. Mall bölməsindəki rəsmi mağazalar istisna olmaqla, biz məhsulların sahibi deyilik.`,
      ],
    },
    {
      heading: '3. Qeydiyyat və hesab',
      body: [
        'Qeydiyyat Azərbaycan mobil nömrəsi və SMS kodu ilə aparılır. Hər şəxs bir hesab aça bilər.',
        'Hesabınızın təhlükəsizliyinə (SMS kodlarını heç kimlə paylaşmamaq) siz cavabdehsiniz. Hesabdan icazəsiz istifadəni dərhal bizə bildirin.',
        'İstifadəçi ən azı 18 yaşında olmalıdır.',
      ],
    },
    {
      heading: '4. Satıcı doğrulaması',
      body: [
        'Elan yerləşdirmək üçün satıcı SİMA və ya şəxsiyyət vəsiqəsi + selfie ilə doğrulamadan keçməlidir. Alıcılar üçün doğrulama tələb olunmur.',
        'Yanlış və ya başqasına məxsus sənəd təqdim edilməsi hesabın dərhal bağlanmasına və hüquq-mühafizə orqanlarına məlumat verilməsinə səbəb ola bilər.',
      ],
    },
    {
      heading: '5. Elanlar',
      body: [
        'Satıcı elanın düzgünlüyünə (şəkillər, vəziyyət, ölçü, orijinallıq) tam cavabdehdir. AI ilə avtomatik doldurulmuş sahələr yalnız təklifdir: dərcdən əvvəl satıcı onları yoxlamalı və düzəltməlidir.',
        'Şəkillər real məhsula aid olmalıdır. Başqasının şəkillərindən və ya brend loqolarından icazəsiz istifadə qadağandır.',
        'Texnika satışında IMEI düzgün göstərilməlidir. Oğurluq və ya bloklanmış kimi qeydə alınmış cihazların satışı qadağandır.',
        'Qadağan olunmuş mallar: saxta brend məhsulları (replika), silah və döyüş sursatı, narkotik və psixotrop maddələr, dərman preparatları, tütün və alkoqol, oğurlanmış əmlak, şəxsi məlumat bazaları, qanunla dövriyyəsi məhdudlaşdırılmış digər mallar.',
        'Biz qaydalara uyğun olmayan elanları xəbərdarlıq etmədən silmək və ya gizlətmək hüququnu saxlayırıq.',
      ],
    },
    {
      heading: '6. Qorunan ödəniş (escrow) və komissiya',
      body: [
        'Ödəniş tərəfdaş bank vasitəsilə qəbul edilir və alıcı məhsulu qəbul edənə qədər saxlanılır. Alıcı qəbulu təsdiqlədikdən və ya [48 saat] ərzində problem bildirmədikdə məbləğ satıcının balansına keçir.',
        'Platforma hər uğurlu satışdan satıcıdan 5% xidmət haqqı (komissiya) tutur; alıcı əlavə komissiya ödəmir. Mövcud tariflər tətbiqdə göstərilir və dəyişiklikdən ən azı [14 gün] əvvəl elan olunur.',
        'Taksitlə ödəniş tərəfdaş bankın şərtləri ilə həyata keçirilir.',
      ],
    },
    {
      heading: '7. Platformadan kənar ödəniş qadağası',
      body: [
        'Fırıldaqçılığın qarşısını almaq üçün bütün ödənişlər tətbiq daxilində aparılmalıdır. Çatda telefon nömrəsi, kart nömrəsi və ya ödəniş linki paylaşmaq, alıcını platformadan kənara yönləndirmək qadağandır.',
        'Platformadan kənar edilən ödənişlər qorunan ödəniş zəmanətinə daxil deyil.',
      ],
    },
    {
      heading: '8. Çatdırılma, qəbul və qaytarma',
      body: [
        'Satıcı sifarişi [24 saat] ərzində göndərməli və ya görüş təyin etməlidir; əks halda sifariş ləğv edilir və məbləğ alıcıya qaytarılır.',
        'Məhsul elandakı təsvirə uyğun deyilsə, saxtadırsa və ya çatdırılmayıbsa, alıcı “Problem bildir” ilə mübahisə aça bilər. Mübahisə həll olunana qədər məbləğ saxlanılır.',
        'İkinci əl məhsullarda təsvirə uyğun olan məhsul üçün “fikrimi dəyişdim” qaytarması satıcının öz qaydaları ilə tənzimlənir. Mall bölməsində “İstehlakçıların hüquqlarının müdafiəsi haqqında” Qanun tətbiq olunur.',
      ],
    },
    {
      heading: '9. Mübahisələrin həlli',
      body: [
        'Mübahisəyə moderator tərəflərin təqdim etdiyi sübutlar (şəkillər, çat yazışması, kuryer qeydləri) əsasında [5 iş günü] ərzində baxır və məbləğin satıcıya buraxılması və ya alıcıya qaytarılması barədə qərar verir.',
        'Bu qərar tərəflərin məhkəməyə müraciət hüququnu məhdudlaşdırmır.',
      ],
    },
    {
      heading: '10. Davranış qaydaları',
      body: [
        'Təhqir, təhdid, spam, saxta rəy, başqasının adından hesab açmaq və platformanın işinə müdaxilə etmək qadağandır.',
        'Qaydaları pozan hesablara xəbərdarlıq edilə, funksiyaları məhdudlaşdırıla və ya hesab bağlana bilər. Qərardan şikayəti ' + C.supportEmail + ' ünvanına göndərə bilərsiniz.',
      ],
    },
    {
      heading: '11. Məzmun hüquqları',
      body: [
        'Yerləşdirdiyiniz şəkil və mətnlərin hüquqları sizdə qalır. Elanı göstərmək və tanıtmaq üçün bizə həmin məzmundan pulsuz, qeyri-eksklüziv istifadə hüququ verirsiniz; elan silinəndə bu hüquq bitir.',
        'Instagram-dan idxal zamanı yalnız sizə məxsus postlar əlavə olunur.',
      ],
    },
    {
      heading: '12. Məsuliyyətin məhdudlaşdırılması',
      body: [
        'Platforma “olduğu kimi” təqdim olunur. Qanunla icazə verilən həddə, satıcı ilə alıcı arasındakı müqavilənin icrasına görə məsuliyyət daşımırıq; bu, qorunan ödəniş üzrə öhdəliklərimizə təsir etmir.',
      ],
    },
    {
      heading: '13. Dəyişikliklər',
      body: [
        'Şərtləri dəyişə bilərik. Əhəmiyyətli dəyişikliklər tətbiqdə ən azı [14 gün] əvvəl elan olunur. Dəyişiklikdən sonra istifadəni davam etdirmək yeni şərtləri qəbul etmək deməkdir.',
      ],
    },
    {
      heading: '14. Tətbiq olunan hüquq',
      body: [
        'Bu şərtlər Azərbaycan Respublikasının qanunvericiliyi ilə, o cümlədən “Elektron ticarət haqqında” və “İstehlakçıların hüquqlarının müdafiəsi haqqında” qanunlarla tənzimlənir. Mübahisələr danışıqlar yolu ilə, mümkün olmadıqda Azərbaycan Respublikasının məhkəmələrində həll edilir.',
        `Əlaqə: ${C.supportEmail} · ${C.legalName}, ${C.address}.`,
      ],
    },
  ],
};

export const legalDocs: Record<LegalDocId, LegalDoc> = { privacy, terms };

export const isLegalDocId = (v: unknown): v is LegalDocId => v === 'privacy' || v === 'terms';
