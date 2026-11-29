// scripts/i18n/translations.tsv (az \t en \t ru) → src/i18n/dict.ts. İstifadə: node scripts/i18n-build.mjs
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const rows = fs.readFileSync(path.join(ROOT, 'scripts/i18n/translations.tsv'), 'utf8').split('\n').filter(Boolean).map((l) => l.split('\t'));
const en = {}, ru = {};
for (const [az, e, r] of rows) {
  if (!az || e === undefined || r === undefined) { console.error('Səhv sətir:', az); process.exit(1); }
  const k = az.replace(/\s+/g, ' ').trim();
  en[k] = e; ru[k] = r;
}
const body = `// AVTOMATİK yaradılıb: node scripts/i18n-build.mjs (mənbə: scripts/i18n/translations.tsv). Əl ilə dəyişməyin.\n` +
  `export const en: Record<string, string> = ${JSON.stringify(en, null, 1)};\n\nexport const ru: Record<string, string> = ${JSON.stringify(ru, null, 1)};\n`;
fs.writeFileSync(path.join(ROOT, 'src/i18n/dict.ts'), body);
console.log(rows.length, 'tərcümə');
