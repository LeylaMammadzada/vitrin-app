/**
 * Statik hüquqi səhifələr: legal-site/*.html
 * İşlətmək: npm run legal:build  (Node 22.18+, TypeScript birbaşa işləyir)
 * Mətn mənbəyi: src/legal/content.ts — tətbiqdəki ekranlarla eyni.
 * Hostinq: GitHub Pages / Netlify / Vercel; Google Play və App Store-a privacy.html URL-i verilir.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPANY, legalDocs } from '../src/legal/content.ts';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'legal-site');
mkdirSync(out, { recursive: true });

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const css = `
:root{--bg:#FAF8F5;--surface:#FFFFFF;--ink:#16181D;--muted:#5B6170;--line:#E7E2DA;--accent:#0E5E4E}
@media (prefers-color-scheme:dark){:root{--bg:#121417;--surface:#1A1D21;--ink:#F1EEE9;--muted:#A3A9B5;--line:#2A2E35;--accent:#4FBF9F}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:760px;margin:0 auto;padding:32px 16px 64px}
header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:24px}
.logo{font:600 28px/1 Georgia,"Fraunces",serif;color:var(--ink);text-decoration:none}
nav a{color:var(--muted);margin-left:14px;text-decoration:none;font-size:14px}nav a[aria-current]{color:var(--accent);font-weight:600}
h1{font-size:30px;line-height:1.2;margin:8px 0 4px}h2{font-size:19px;margin:32px 0 8px}
.meta{color:var(--muted);font-size:14px}.intro{color:var(--muted)}
ul{padding-left:20px;margin:0}li{margin:6px 0;color:var(--muted)}p{color:var(--muted)}
.card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:20px;margin-top:16px}
.draft{background:#FFF6E0;color:#6B4E00;border-radius:12px;padding:10px 14px;font-size:14px}
@media (prefers-color-scheme:dark){.draft{background:#3A2F12;color:#F4D58A}}
footer{margin-top:48px;color:var(--muted);font-size:13px}
`;

const pages = [
  { file: 'privacy.html', label: 'Məxfilik' },
  { file: 'terms.html', label: 'Şərtlər' },
  { file: 'delete-account.html', label: 'Hesabın silinməsi' },
];

function layout(title, current, body) {
  const nav = pages.map((p) => `<a href="${p.file}"${p.file === current ? ' aria-current="page"' : ''}>${p.label}</a>`).join('');
  return `<!doctype html>
<html lang="az">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · ${COMPANY.appName}</title>
<style>${css}</style>
</head>
<body><main>
<header><a class="logo" href="index.html">${COMPANY.appName}</a><nav>${nav}</nav></header>
${body}
<footer>${esc(COMPANY.legalName)} · VÖEN ${esc(COMPANY.voen)} · ${esc(COMPANY.address)}</footer>
</main></body></html>
`;
}

function docPage(d) {
  const sections = d.sections
    .map((s) => `<h2>${esc(s.heading)}</h2>` + (s.body.length > 1 ? `<ul>${s.body.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : `<p>${esc(s.body[0])}</p>`))
    .join('\n');
  return layout(d.title, `${d.id}.html`, `
<p class="draft">Qaralama: hüquqşünas yoxlamasından əvvəl dərc etməyin.</p>
<h1>${esc(d.title)}</h1>
<div class="meta">Versiya ${esc(d.version)} · Yenilənib: ${esc(d.updatedAt)}</div>
<p class="intro">${esc(d.intro)}</p>
${sections}`);
}

writeFileSync(join(out, 'privacy.html'), docPage(legalDocs.privacy));
writeFileSync(join(out, 'terms.html'), docPage(legalDocs.terms));

// Google Play "Data safety" tələbi: tətbiqi quraşdırmadan hesab silinməsi üçün veb səhifə
writeFileSync(join(out, 'delete-account.html'), layout('Hesabın silinməsi', 'delete-account.html', `
<h1>Hesabın silinməsi</h1>
<p class="intro">${COMPANY.appName} hesabınızı və ona bağlı məlumatları silmək üçün iki yol var.</p>
<div class="card"><h2 style="margin-top:0">1. Tətbiqdə</h2>
<ul><li>Profil → Ayarlar → “Hesabı sil”.</li><li>SMS kodu ilə təsdiqləyin.</li></ul></div>
<div class="card"><h2 style="margin-top:0">2. E-poçtla</h2>
<p>Qeydiyyatdan keçdiyiniz telefon nömrəsini yazaraq <strong>${esc(COMPANY.email)}</strong> ünvanına “Hesabı sil” mövzusu ilə yazın. Nömrəyə SMS ilə təsdiq göndəririk.</p></div>
<h2>Nə silinir</h2>
<ul><li>Profil, elanlar, şəkillər, seçilmişlər, çat mesajları, bildiriş tokeni: 30 gün ərzində.</li>
<li>KYC sənəd şəkilləri və selfie: dərhal (doğrulamadan 90 gün sonra onsuz da silinir).</li></ul>
<h2>Nə saxlanılır</h2>
<ul><li>Sifariş və ödəniş qeydləri: vergi/mühasibat qanunvericiliyinin tələb etdiyi müddətdə.</li>
<li>Açıq mübahisə və ya escrow-da məbləğ varsa: əməliyyat bağlanana qədər.</li></ul>`));

writeFileSync(join(out, 'index.html'), layout('Hüquqi məlumat', 'index.html', `
<h1>Hüquqi məlumat</h1>
<div class="card"><a href="privacy.html">Məxfilik siyasəti</a></div>
<div class="card"><a href="terms.html">İstifadə şərtləri</a></div>
<div class="card"><a href="delete-account.html">Hesabın silinməsi</a></div>`));

console.log('legal-site/ yaradıldı:', pages.map((p) => p.file).join(', '), '+ index.html');
