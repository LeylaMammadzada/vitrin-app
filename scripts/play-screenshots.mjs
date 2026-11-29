/**
 * Google Play skrinşotları (1080×1920) web demo build-dən.
 *   EXPO_PUBLIC_SUPABASE_URL= EXPO_PUBLIC_SUPABASE_ANON_KEY= EXPO_PUBLIC_DATA_MODE=mock \
 *     npx expo export --platform web --output-dir /tmp/webdist
 *   node scripts/play-screenshots.mjs /tmp/webdist
 * Nəticə: docs/play-store/graphics/screenshot-*.png
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

// Playwright layihənin asılılığı deyil: lokal və ya qlobal quraşdırılmış versiyanı götürürük
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(join(execSync('npm root -g').toString().trim(), 'playwright')); }
const { chromium } = pw;

const dist = process.argv[2] ?? '/tmp/webdist';
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'play-store', 'graphics');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ttf': 'font/ttf', '.json': 'application/json', '.ico': 'image/x-icon' };

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = join(dist, path);
  let body;
  try { body = await readFile(file); } catch { file = join(dist, 'index.html'); body = await readFile(file); }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(body);
}).listen(0);
const base = `http://localhost:${server.address().port}`;

const shots = [
  ['1-home', '/', 'Yoxlanılmış satıcılar,\nqorunan ödəniş'],
  ['2-product', '/product/p2', 'Hər elan standart,\ntəmiz şəkillə'],
  ['3-sell', '/sell/review?kind=clothing', 'AI elanı\n1 dəqiqəyə doldurur'],
  ['4-store', '/store/aysel.style', 'Blogger qarderobları\nvə look-lar'],
  ['5-imei', '/product/p1', 'Telefonlar IMEI ilə\nyoxlanılır'],
  ['6-checkout', '/checkout/p2', 'Pul siz qəbul edənə\nqədər bankda qorunur'],
];

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, locale: 'az-AZ' });
const page = await ctx.newPage();

// Demo girişi: telefon + 123456
await page.goto(`${base}/phone`);
await page.waitForTimeout(1500);
try {
  await page.getByTestId('phone-input').fill('501234567');
  await page.getByTestId('send-code').click();
  await page.waitForTimeout(1200);
  await page.getByTestId('otp-input').fill('123456');
  await page.waitForTimeout(500);
  await page.getByTestId('verify-code').click().catch(() => undefined);
  await page.waitForTimeout(2500);
} catch (e) { console.warn('giriş addımı keçildi:', e.message); }

for (const [name, path, caption] of shots) {
  // Mock sessiya yaddaşdadır: "/" üçün səhifəni yenidən yükləmirik (girişdən sonra artıq lentdəyik)
  if (path !== '/') { await page.goto(`${base}${path}`); }
  await page.waitForTimeout(2500);
  const app = await page.screenshot({ type: 'png' });
  // Başlıqlı kadr: yuxarıda mətn, aşağıda tətbiq ekranı (Play-də "marketing" skrinşot formatı)
  const framed = await ctx.newPage();
  await framed.setViewportSize({ width: 360, height: 640 });
  await framed.setContent(`<!doctype html><html><body style="margin:0;width:360px;height:640px;background:#0E5E4E;font-family:Georgia,serif;overflow:hidden">
    <div style="color:#fff;font-size:24px;line-height:1.2;text-align:center;padding:30px 20px 0;white-space:pre-line;font-weight:600">${caption}</div>
    <img src="data:image/png;base64,${app.toString('base64')}" style="display:block;width:272px;margin:22px auto 0;border-radius:22px;box-shadow:0 12px 32px rgba(0,0,0,.35)">
  </body></html>`);
  await framed.waitForTimeout(300);
  await framed.screenshot({ path: join(out, `screenshot-${name}.png`) });
  await framed.close();
  console.log('ok', name);
}
await browser.close();
server.close();
