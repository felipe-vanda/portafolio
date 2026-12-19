#!/usr/bin/env node
// Genera el sitio estático en la carpeta dist/ a partir de content/, src/ y site.config.json.
// Uso: node scripts/build.mjs   (no necesita instalar dependencias)

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { createTranslator, relativeUrl, absoluteUrl, fileFor, slugFor } from './lib/i18n.mjs';
import { validateDiagram } from './lib/diagram.mjs';
import { homePage } from './templates/home.mjs';
import { projectPage } from './templates/project.mjs';
import { rootPage, notFoundPage } from './templates/special.mjs';
import { resolveForm } from './templates/components.mjs';
import { capitulosHome } from './lib/capitulos.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const rel = (p) => path.relative(ROOT, p) || '.';

class BuildError extends Error {}

function readJson(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    throw new BuildError(`No se encontró el archivo ${rel(file)}.`);
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new BuildError(`El archivo ${rel(file)} tiene un error de formato JSON: ${error.message}`);
  }
}

const hashOf = (content) => crypto.createHash('sha256').update(content).digest('hex').slice(0, 10);

function writeFile(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function copyDir(from, to) {
  if (!fs.existsSync(from)) return 0;
  let count = 0;
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) count += copyDir(src, dest);
    else {
      fs.mkdirSync(to, { recursive: true });
      fs.copyFileSync(src, dest);
      count++;
    }
  }
  return count;
}

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};,])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function normalizeSiteUrl(url) {
  if (!url) return '';
  try {
    const u = new URL(url);
    if (!u.pathname.endsWith('/')) u.pathname += '/';
    u.hash = '';
    u.search = '';
    return u.href;
  } catch {
    throw new BuildError(`"siteUrl" no es una URL válida: ${url}. Ejemplo: https://tu-usuario.github.io/portafolio/`);
  }
}

// ---------- Validación de contenido ----------

function findMissingTranslations(value, languages, where, out) {
  if (Array.isArray(value)) {
    value.forEach((v, i) => findMissingTranslations(v, languages, `${where}[${i}]`, out));
    return;
  }
  if (!value || typeof value !== 'object') return;
  const keys = Object.keys(value);
  const isLocalized = keys.length > 0 && keys.every((k) => languages.includes(k));
  if (isLocalized) {
    for (const lang of languages) {
      const v = value[lang];
      if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) out.push(`${where}: falta el texto en "${lang}".`);
    }
    return;
  }
  for (const [k, v] of Object.entries(value)) findMissingTranslations(v, languages, `${where}.${k}`, out);
}

const SECTION_TYPES = ['text', 'list', 'diagram', 'modules', 'code', 'videos', 'leadflow', 'scoring', 'pipeline', 'sequence', 'stack', 'benefits', 'roadmap', 'gallery'];
const ROADMAP_STATUSES = ['planned', 'in-progress', 'done'];
const VIDEO_PROVIDERS = ['youtube', 'vimeo', 'loom', 'file'];

function validateContent({ site, home, services, projects, i18n }) {
  const errors = [];
  const { languages } = site;
  if (!Array.isArray(languages) || !languages.length) errors.push('site.config.json: "languages" debe ser una lista, por ejemplo ["es", "en"].');
  if (!languages.includes(site.defaultLanguage)) errors.push('site.config.json: "defaultLanguage" debe estar dentro de "languages".');
  for (const lang of languages) if (!i18n[lang]) errors.push(`Falta content/i18n/${lang}.json.`);
  if (!site.person?.name) errors.push('site.config.json: falta "person.name".');

  findMissingTranslations(home, languages, 'content/home.json', errors);
  findMissingTranslations(services, languages, 'content/services.json', errors);
  services.forEach((s, i) => {
    if (!s.title) errors.push(`content/services.json [${i}]: falta "title".`);
  });

  const seenIds = new Set();
  const seenSlugs = new Set();
  for (const p of projects) {
    const where = `content/projects/${p.__file}`;
    findMissingTranslations(p, languages, where, errors);
    if (!p.id) errors.push(`${where}: falta "id".`);
    if (seenIds.has(p.id)) errors.push(`${where}: el id "${p.id}" ya lo usa otro proyecto.`);
    seenIds.add(p.id);
    for (const lang of languages) {
      const slug = slugFor(p, lang, site);
      if (!/^[a-z0-9-]+$/.test(slug)) errors.push(`${where}: el slug "${slug}" solo puede tener minúsculas, números y guiones.`);
      const key = `${lang}/${slug}`;
      if (seenSlugs.has(key)) errors.push(`${where}: el slug "${slug}" (${lang}) está repetido.`);
      seenSlugs.add(key);
    }
    if (!['in-progress', 'tested', 'completed'].includes(p.status)) errors.push(`${where}: "status" debe ser "in-progress", "tested" o "completed".`);
    for (const [id, def] of Object.entries(p.diagrams ?? {})) errors.push(...validateDiagram(def, `${where} › diagrams.${id}`, languages));
    if (p.coverDiagram && !p.diagrams?.[p.coverDiagram]) errors.push(`${where}: "coverDiagram" apunta a "${p.coverDiagram}", que no existe en "diagrams".`);
    (p.sections ?? []).forEach((s, i) => {
      if (!SECTION_TYPES.includes(s.type)) errors.push(`${where}: la sección ${i + 1} tiene type "${s.type}". Opciones: ${SECTION_TYPES.join(', ')}.`);
      if (s.type === 'diagram' && !p.diagrams?.[s.diagram]) errors.push(`${where}: la sección ${i + 1} usa el diagrama "${s.diagram}", que no existe.`);
      if (s.type === 'roadmap')
        (s.items ?? []).forEach((item, j) => {
          if (!ROADMAP_STATUSES.includes(item.status)) errors.push(`${where}: la función ${j + 1} del estado de desarrollo tiene status "${item.status}". Opciones: ${ROADMAP_STATUSES.join(', ')}.`);
        });
      if (s.type === 'pipeline') {
        const ids = new Set((s.deals ?? []).map((d) => d.id));
        (s.events ?? []).forEach((ev, j) => {
          if (!ids.has(ev.deal)) errors.push(`${where}: el evento ${j + 1} del pipeline usa el negocio "${ev.deal}", que no existe.`);
          if (!Number.isInteger(ev.to) || ev.to < 0 || ev.to >= (s.stages ?? []).length) errors.push(`${where}: el evento ${j + 1} del pipeline tiene una etapa "to" fuera de rango.`);
        });
      }
      if (s.type === 'videos')
        (s.items ?? []).forEach((v, j) => {
          if (!VIDEO_PROVIDERS.includes(v.provider)) errors.push(`${where}: el video ${j + 1} tiene provider "${v.provider}". Opciones: ${VIDEO_PROVIDERS.join(', ')}.`);
        });
    });
  }
  errors.push(...validateDiagram(home.demo.diagram, 'content/home.json › demo.diagram', languages));
  const demoIds = new Set(home.demo.diagram.nodes.map((n) => n.id));
  home.demo.cases.forEach((c) =>
    c.steps.forEach((s) => {
      if (!demoIds.has(s.node)) errors.push(`content/home.json › demo.cases.${c.id}: el paso usa el nodo "${s.node}", que no existe.`);
    })
  );
  return errors;
}

// ---------- Construcción ----------

export async function build({ quiet = false } = {}) {
  const started = Date.now();
  const log = (...args) => !quiet && console.log(...args);
  const warnings = [];

  const site = readJson(path.join(ROOT, 'site.config.json'));
  const envUrl = process.env.SITE_URL || (process.env.NETLIFY === 'true' ? process.env.URL : '') || '';
  site.siteUrl = normalizeSiteUrl(envUrl || site.siteUrl);
  site.fallbackLanguage = site.fallbackLanguage || site.defaultLanguage;
  const basePath = site.siteUrl ? new URL(site.siteUrl).pathname : '/';

  const i18n = Object.fromEntries(
    site.languages.map((lang) => [lang, readJson(path.join(ROOT, 'content', 'i18n', `${lang}.json`))])
  );
  const home = readJson(path.join(ROOT, 'content', 'home.json'));
  const services = readJson(path.join(ROOT, 'content', 'services.json'));
  const projectsDir = path.join(ROOT, 'content', 'projects');
  const projects = fs
    .readdirSync(projectsDir)
    .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
    .map((f) => ({ ...readJson(path.join(projectsDir, f)), __file: f }))
    .filter((p) => p.draft !== true)
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || String(a.id).localeCompare(String(b.id)));

  const errors = validateContent({ site, home, services, projects, i18n });
  if (errors.length) throw new BuildError(`Se encontraron ${errors.length} problema(s) en el contenido:\n  - ${errors.join('\n  - ')}`);

  // Carpeta de salida limpia
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  // Archivos estáticos
  copyDir(path.join(ROOT, 'src', 'static'), DIST);
  copyDir(path.join(ROOT, 'src', 'fonts'), path.join(DIST, 'assets', 'fonts'));
  copyDir(path.join(ROOT, 'src', 'img'), path.join(DIST, 'assets', 'img'));
  copyDir(path.join(ROOT, 'src', 'videos'), path.join(DIST, 'assets', 'videos'));

  // CSS y JS con huella en el nombre, para que el navegador nunca use una versión vieja
  // main.css es la base y capitulos.css le da a los casos la estética del inicio.
  const css = minifyCss(['main.css', 'capitulos.css'].map((f) => fs.readFileSync(path.join(ROOT, 'src', 'css', f), 'utf8')).join('\n'));
  const js = fs.readFileSync(path.join(ROOT, 'src', 'js', 'main.js'), 'utf8');
  const assets = { css: `assets/css/main.${hashOf(css)}.css`, js: `assets/js/main.${hashOf(js)}.js` };
  writeFile(path.join(DIST, assets.css), css);
  writeFile(path.join(DIST, assets.js), js);
  // Script del inicio "Capítulos" (rediseño): dibuja y actualiza la página a partir de design/.
  const capJs = fs.readFileSync(path.join(ROOT, 'src', 'js', 'capitulos-runtime.js'), 'utf8');
  assets.capitulos = `assets/js/capitulos.${hashOf(capJs)}.js`;
  writeFile(path.join(DIST, assets.capitulos), capJs);

  // PREVIEW=1 genera enlaces que terminan en index.html y usa el inicio del idioma principal como raíz.
  // Sirve para vistas previas en servidores que no resuelven carpetas; para publicar normalmente no hace falta.
  const preview = process.env.PREVIEW === '1';
  const withIndex = (href) => {
    if (!preview) return href;
    const [base, hash] = href.split('#');
    const full = base !== '' && base.endsWith('/') ? `${base}index.html` : base;
    return hash !== undefined ? `${full}#${hash}` : full;
  };

  const paths = {
    home: (lang) => `${lang}/`,
    project: (lang, project) => `${lang}/${i18n[lang].routes.projects}/${slugFor(project, lang, site)}/`,
  };
  const content = { home, services, projects };
  const year = new Date().getFullYear();

  const makeCtx = (lang, page) => ({
    site,
    lang,
    t: createTranslator(lang, site.defaultLanguage),
    ui: i18n[lang],
    allUi: i18n,
    content,
    page,
    paths,
    assets,
    basePath,
    year,
    url: (to) => withIndex(relativeUrl(page.path, to)),
    abs: (to) => absoluteUrl(site.siteUrl, to),
  });

  const pages = [];
  const homes = Object.fromEntries(site.languages.map((l) => [l, paths.home(l)]));
  for (const lang of site.languages) {
    const homeCtx = makeCtx(lang, { path: paths.home(lang), alternates: homes, xDefault: '' });
    pages.push({ path: homeCtx.page.path, html: capitulosHome(homeCtx), sitemap: true, alternates: homes });
    for (const project of projects) {
      const alternates = Object.fromEntries(site.languages.map((l) => [l, paths.project(l, project)]));
      const ctx = makeCtx(lang, { path: paths.project(lang, project), alternates });
      pages.push({ path: ctx.page.path, html: projectPage(ctx, project), sitemap: true, alternates });
    }
  }
  const rootCtx = makeCtx(site.defaultLanguage, { path: '', alternates: homes, xDefault: '' });
  if (preview) rootCtx.paths = { ...paths, home: (l) => (l === site.defaultLanguage ? '' : paths.home(l)) };
  pages.push({ path: '', html: preview ? homePage(rootCtx) : rootPage(rootCtx) });
  const notFoundCtx = makeCtx(site.defaultLanguage, { path: '404.html', absoluteAssets: true });
  pages.push({ path: '404.html', html: notFoundPage(notFoundCtx) });

  for (const page of pages) writeFile(path.join(DIST, fileFor(page.path)), page.html);

  // Manifest, robots y sitemap
  const manifest = {
    name: `${site.person.name} | ${site.person.role?.[site.defaultLanguage] ?? ''}`,
    short_name: site.person.name,
    start_url: './',
    display: 'browser',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
  writeFile(path.join(DIST, 'site.webmanifest'), JSON.stringify(manifest, null, 2));

  let robots = 'User-agent: *\nAllow: /\n';
  if (site.siteUrl) {
    robots += `\nSitemap: ${absoluteUrl(site.siteUrl, 'sitemap.xml')}\n`;
    const today = new Date().toISOString().slice(0, 10);
    const urls = pages
      .filter((p) => p.sitemap)
      .map((p) => {
        const alts = Object.entries(p.alternates ?? {})
          .map(([l, ap]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${absoluteUrl(site.siteUrl, ap)}"/>`)
          .join('\n');
        return `  <url>\n    <loc>${absoluteUrl(site.siteUrl, p.path)}</loc>\n    <lastmod>${today}</lastmod>\n${alts}\n  </url>`;
      })
      .join('\n');
    writeFile(
      path.join(DIST, 'sitemap.xml'),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`
    );
  } else {
    warnings.push('Falta "siteUrl": se omiten la URL canónica, hreflang, la imagen para redes y el sitemap. GitHub Actions y Netlify la completan solos; si publicas de otra forma, escríbela en site.config.json.');
  }
  writeFile(path.join(DIST, 'robots.txt'), robots);

  // Redirecciones (Netlify y Cloudflare Pages): las direcciones viejas de un proyecto ("previousSlugs")
  // llevan a la actual, así no se rompen los enlaces que ya se compartieron.
  const redirects = [];
  for (const project of projects) {
    for (const lang of site.languages) {
      const target = `${basePath}${paths.project(lang, project)}`;
      const old = project.previousSlugs?.[lang] ?? [];
      for (const slug of Array.isArray(old) ? old : [old]) {
        const from = `${basePath}${paths.project(lang, { ...project, slug })}`;
        if (from === target) continue;
        redirects.push(`${from} ${target} 301`, `${from.replace(/\/$/, '')} ${target} 301`, `${from}index.html ${target} 301`);
      }
    }
  }
  if (redirects.length) writeFile(path.join(DIST, '_redirects'), `# Generado por scripts/build.mjs a partir de "previousSlugs".\n${redirects.join('\n')}\n`);

  // Avisos de configuración pendiente
  const form = resolveForm(site);
  if (form.provider === 'none')
    warnings.push('El formulario de contacto no tiene destino: completa "person.email" o la clave del servicio de formularios en site.config.json.');
  else if (form.provider === 'mailto')
    warnings.push('El formulario abre el correo del visitante (modo mailto). Para recibir los mensajes directamente, agrega "web3formsAccessKey" en site.config.json.');
  const missingLinks = Object.entries(site.links ?? {}).filter(([, v]) => !v).map(([k]) => k);
  if (missingLinks.length) warnings.push(`Enlaces sin completar (no se muestran en el sitio): ${missingLinks.join(', ')}.`);
  const pendingVideos = projects.flatMap((p) => (p.sections ?? []).filter((s) => s.type === 'videos').flatMap((s) => s.items ?? [])).filter((v) => !v.id && !v.src).length;
  if (pendingVideos) warnings.push(`${pendingVideos} video(s) se muestran como "en preparación" hasta que agregues su id.`);

  log(`\n✔ Sitio generado en ${rel(DIST)}/ en ${Date.now() - started} ms`);
  log(`  ${pages.length} páginas, ${projects.length} proyecto(s), idiomas: ${site.languages.join(', ')}`);
  log(`  URL del sitio: ${site.siteUrl || '(sin definir)'}`);
  if (warnings.length) log(`\nPendientes:\n${warnings.map((w) => `  • ${w}`).join('\n')}`);
  log('');
  return { pages, warnings, site };
}

const isMain = import.meta.url === pathToFileURL(process.argv[1] ?? '').href;
if (isMain) {
  build().catch((error) => {
    if (error instanceof BuildError) {
      console.error(`\n✖ No se pudo generar el sitio.\n${error.message}\n`);
    } else {
      console.error(error);
    }
    process.exit(1);
  });
}
