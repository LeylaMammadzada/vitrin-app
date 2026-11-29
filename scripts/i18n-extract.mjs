// Azərbaycan dilindəki UI mətnlərini mənbədən çıxarır → src/i18n/strings.json (açarlar).
// Şablonlar (`${n} elan`) "{0} elan" kimi saxlanılır. İstifadə: node scripts/i18n-extract.mjs
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SKIP = [/__tests__/, /src\/legal\//, /src\/i18n\//, /\.d\.ts$/];
const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|ts)$/.test(f) && !SKIP.some((r) => r.test(p))) files.push(p);
  }
})(path.join(ROOT, 'src'));

const AZ = /[əƏıİöÖüÜşŞçÇğĞ]/;
const NON_UI_ATTR = new Set(['testID', 'nativeID', 'key', 'pathname', 'href', 'name', 'icon', 'variant', 'color', 'type', 'mode', 'edges', 'resizeMode', 'keyboardType', 'autoComplete', 'textContentType', 'returnKeyType', 'autoCapitalize']);
function looksUi(s) {
  const t = s.trim();
  if (t.length < 2 || !/\p{L}/u.test(t)) return false;
  if (/^[a-z0-9_.\-/:@#?=&%[\]]+$/.test(t)) return false;            // id, açar, yol
  if (/^(https?:|\/|\.\/|@\/)/.test(t)) return false;
  if (/^[A-Z_]+$/.test(t)) return false;
  if (/^#[0-9a-f]{3,8}$/i.test(t)) return false;
  return AZ.test(t) || /\s/.test(t) || /^[A-ZƏÖÜŞÇĞİ]/.test(t);
}
const out = new Map();
function add(s, file) { const k = s.replace(/\s+/g, ' ').trim(); if (looksUi(k)) { if (!out.has(k)) out.set(k, new Set()); out.get(k).add(path.relative(ROOT, file)); } }

for (const file of files) {
  const src = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visit = (n) => {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) return;
    if (ts.isJsxText(n)) add(n.text, file);
    else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
      const p = n.parent;
      const skip = (ts.isPropertyAssignment(p) && p.name === n) || ts.isImportDeclaration(p) || (ts.isLiteralTypeNode(p)) ||
        (ts.isJsxAttribute(p) && NON_UI_ATTR.has(p.name.getText())) ||
        (ts.isJsxExpression(p) && ts.isJsxAttribute(p.parent) && NON_UI_ATTR.has(p.parent.name.getText())) ||
        (ts.isElementAccessExpression(p)) || (ts.isCallExpression(p) && /^(require|console\.\w+|track|router\.\w+|db\(\)\.from|\w+\.rpc|from|select|eq|order|callFunction)$/.test(p.expression.getText().replace(/.*\.(from|select|eq|order|rpc)$/, '$1')));
      if (!skip) add(n.text, file);
    } else if (ts.isTemplateExpression(n)) {
      let s = n.head.text; n.templateSpans.forEach((sp, i) => { s += `{${i}}` + sp.literal.text; });
      if (looksUi(s.replace(/\{\d\}/g, ''))) add(s, file);
    }
    ts.forEachChild(n, visit);
  };
  visit(src);
}
const sorted = [...out.keys()].sort((a, b) => a.localeCompare(b));
fs.mkdirSync(path.join(ROOT, 'src/i18n'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'src/i18n/strings.json'), JSON.stringify(sorted, null, 1) + '\n');
console.log(sorted.length, 'mətn');
