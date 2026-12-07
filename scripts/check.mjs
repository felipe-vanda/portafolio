#!/usr/bin/env node
// Revisa el sitio generado en dist/: HTML bien cerrado, enlaces internos y anclas,
// ids repetidos, imágenes sin texto alternativo, títulos, descripciones, idiomas y JSON-LD.
// Uso: node scripts/check.mjs   (después de generar el sitio)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

if (!fs.existsSync(DIST)) {
  console.error('No existe dist/. Primero ejecuta: node scripts/build.mjs');
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));
const siteUrl = process.env.SITE_URL || config.siteUrl || '';
const basePath = siteUrl ? new URL(siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`).pathname : '/';

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

const files = walk(DIST).filter((f) => f.endsWith('.html'));
const errors = [];
const warnings = [];
const relName = (f) => path.relative(DIST, f);
const idCache = new Map();

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

function stripRawText(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(<script\b[^>]*>)[\s\S]*?(<\/script>)/gi, '$1$2')
    .replace(/(<style\b[^>]*>)[\s\S]*?(<\/style>)/gi, '$1$2');
}

function checkBalance(html, name) {
  const stack = [];
  const re = /<(\/?)([a-zA-Z][\w:-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*?(\/?)>/g;
  let m;
  while ((m = re.exec(html))) {
    const [, closing, rawName, selfClosing] = m;
    const tag = rawName.toLowerCase();
    if (closing) {
      const open = stack.pop();
      if (open !== tag) {
        errors.push(`${name}: etiqueta </${tag}> no coincide con <${open ?? 'nada'}> (posición ${m.index}).`);
        return;
      }
    } else if (!VOID.has(tag) && !selfClosing) stack.push(tag);
  }
  if (stack.length) errors.push(`${name}: quedaron etiquetas sin cerrar: ${stack.join(', ')}.`);
}

function idsOf(file) {
  if (!idCache.has(file)) {
    const html = fs.readFileSync(file, 'utf8');
    idCache.set(file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  }
  return idCache.get(file);
}

function resolveTarget(fromFile, href) {
  const [rawPath] = href.split(/[?#]/);
  let target;
  if (rawPath.startsWith('/')) {
    const stripped = rawPath.startsWith(basePath) ? rawPath.slice(basePath.length) : rawPath.slice(1);
    target = path.join(DIST, stripped);
  } else if (rawPath === '') target = fromFile;
  else target = path.join(path.dirname(fromFile), rawPath);
  if (rawPath.endsWith('/') || (fs.existsSync(target) && fs.statSync(target).isDirectory())) target = path.join(target, 'index.html');
  return target;
}

const alternatesByPage = new Map();

for (const file of files) {
  const name = relName(file);
  const html = fs.readFileSync(file, 'utf8');
  const stripped = stripRawText(html);

  checkBalance(stripped, name);

  if (!/<html[^>]*\slang="[a-z]{2}(-[A-Z]{2})?"/.test(html)) errors.push(`${name}: falta el atributo lang en <html>.`);
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  if (!title) errors.push(`${name}: falta <title>.`);
  else if (title.length > 75) warnings.push(`${name}: el título tiene ${title.length} caracteres (conviene menos de 75).`);
  const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  if (!desc) errors.push(`${name}: falta la meta descripción.`);
  else if (desc.length > 300) warnings.push(`${name}: la descripción tiene ${desc.length} caracteres.`);
  if ((stripped.match(/<h1\b/g) ?? []).length > 1 && !name.startsWith('404')) warnings.push(`${name}: tiene más de un <h1>.`);

  const ids = [...stripped.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) errors.push(`${name}: ids repetidos: ${[...new Set(dup)].join(', ')}.`);

  for (const m of stripped.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(m[0])) errors.push(`${name}: imagen sin alt: ${m[0].slice(0, 80)}`);

  for (const m of stripped.matchAll(/<(?:a|link|script|img|source|iframe|video)\b[^>]*?\s(?:href|src)="([^"]+)"/g)) {
    const href = m[1].replace(/&amp;/g, '&');
    if (/^(https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(href)) continue;
    const target = resolveTarget(file, href);
    if (!fs.existsSync(target)) {
      errors.push(`${name}: enlace roto "${href}".`);
      continue;
    }
    const hash = href.split('#')[1];
    if (hash && target.endsWith('.html') && !idsOf(target).has(decodeURIComponent(hash)))
      errors.push(`${name}: el ancla "#${hash}" no existe en ${relName(target)}.`);
  }

  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(m[1]);
    } catch (e) {
      errors.push(`${name}: JSON-LD inválido (${e.message}).`);
    }
  }
  for (const m of html.matchAll(/<script type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(m[1]);
    } catch (e) {
      errors.push(`${name}: datos JSON inválidos (${e.message}).`);
    }
  }

  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  const alternates = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]);
  if (canonical && alternates.length) alternatesByPage.set(canonical, alternates);
}

// hreflang recíproco: si A apunta a B, B debe apuntar a A
for (const [page, alternates] of alternatesByPage) {
  for (const [lang, href] of alternates) {
    if (lang === 'x-default' || href === page) continue;
    const back = alternatesByPage.get(href);
    if (back && !back.some(([, h]) => h === page)) errors.push(`hreflang: ${href} no enlaza de vuelta a ${page}.`);
  }
}

if (fs.existsSync(path.join(DIST, 'sitemap.xml'))) {
  const xml = fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8');
  if (!xml.startsWith('<?xml') || !xml.includes('</urlset>')) errors.push('sitemap.xml no parece un XML completo.');
}

console.log(`\nRevisión de ${files.length} páginas HTML en dist/`);
if (warnings.length) console.log(`\nAvisos:\n${warnings.map((w) => `  • ${w}`).join('\n')}`);
if (errors.length) {
  console.log(`\n✖ ${errors.length} error(es):\n${errors.map((e) => `  - ${e}`).join('\n')}\n`);
  process.exit(1);
}
console.log('\n✔ Sin errores: HTML cerrado, enlaces y anclas válidos, ids únicos, imágenes con alt y JSON-LD correcto.\n');
