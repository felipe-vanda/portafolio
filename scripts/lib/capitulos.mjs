// Página de inicio "Capítulos" (rediseño de diciembre de 2026).
// Toma el diseño de design/capitulos-<idioma>.dc.html, lo dibuja ya armado en HTML (se ve sin JavaScript
// y lo leen los buscadores) y le suma src/js/capitulos-runtime.js, que lo vuelve interactivo.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// Imágenes del diseño (en el lienzo se guardan como /_blob/...) y el archivo que las reemplaza en el sitio.
const BLOBS = {
  '/_blob/ede5e281da8d415f8b0316cf9820a7fb': 'assets/img/home/felipe-polaroid.jpg',
  '/_blob/566c369939a89e39d8769c8bd8d8c79e': 'assets/img/home/felipe-avatar.jpg',
  '/_blob/824d90265f8da62d7056e95305d4d088': 'assets/img/home/logo-ff.png',
  '/_blob/6832a0b7996058d5fc721372130695ce': 'assets/img/home/logo-one-more.png',
  '/_blob/5d4d8a9a0fe7e1eaa3553f0bf1d3ccde': 'assets/img/home/logo-preactivity.png',
};

const COPY = {
  es: {
    title: 'Felipe Marti | Automatización de procesos, ventas y marketing',
    description:
      'Diseño y construyo automatizaciones con n8n, Google Sheets, CRM e IA para que un negocio venda, atienda y se organice sin tareas manuales. Proyectos, clientes y forma de trabajo.',
    og: 'assets/img/home/og-es.jpg',
    ids: {},
  },
  en: {
    title: 'Felipe Marti | Process, sales and marketing automation',
    description:
      'I design and build automations with n8n, Google Sheets, CRMs and AI so a business can sell, look after its customers and stay organized without manual work. Projects, clients and process.',
    og: 'assets/img/home/og-en.jpg',
    // En inglés las secciones usan ids en inglés (coinciden con los enlaces de las páginas de proyecto).
    ids: { inicio: 'top', hola: 'about', proyectos: 'projects', clientes: 'clients', proceso: 'process', simulador: 'simulator', notas: 'notes', preguntas: 'faq', contacto: 'contact' },
  },
};

// Sección del diseño donde cae cada ancla que usan el encabezado y el pie de las páginas de proyecto.
const ALIAS_HOST = { services: 'proyectos', projects: 'proyectos', process: 'proceso', about: 'hola', contact: 'contacto', howItWorks: 'simulador' };

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function between(text, start, end, file) {
  const a = text.indexOf(start);
  const b = text.indexOf(end, a + start.length);
  if (a < 0 || b < 0) throw new Error(`${file}: no se encontró ${start} … ${end}.`);
  return text.slice(a + start.length, b);
}

function loadDct() {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'js', 'capitulos-runtime.js'), 'utf8');
  const code = between(src, '/*DCT-START*/', '/*DCT-END*/', 'src/js/capitulos-runtime.js');
  return new Function(`${code}\nreturn DCT;`)();
}

export function capitulosHome(ctx) {
  const { lang, site, content } = ctx;
  const file = path.join('design', `capitulos-${lang}.dc.html`);
  const copy = COPY[lang];
  if (!copy) throw new Error(`No hay textos de cabecera para el idioma "${lang}" en scripts/lib/capitulos.mjs.`);
  let src = fs.readFileSync(path.join(ROOT, file), 'utf8');

  // Botón de CV: apunta al PDF de cada idioma (src/static/cv/). Si el archivo no existe, el botón no se muestra.
  const cvFile = `cv/Felipe-Marti-CV-${lang.toUpperCase()}.pdf`;
  const hasCv = fs.existsSync(path.join(ROOT, 'src', 'static', cvFile));
  src = src.replace(/<a href="#contacto"([^>]*>\s*<svg[^>]*>[\s\S]*?<\/svg>\s*(?:Descargar CV|Download CV)<\/a>)\n?/, (_, rest) =>
    hasCv ? `<a href="${ctx.url(cvFile)}" download${rest}\n` : ''
  );

  // Enlace al CV en la tarjeta «Conectemos»: mismo PDF que el botón de contacto. Si no existe, el enlace no se muestra.
  src = src.replace(/<a href="#cv-tarjeta"([^>]*>[\s\S]*?<\/a>)\n?/, (_, rest) =>
    hasCv ? `<a href="${ctx.url(cvFile)}" download${rest}\n` : ''
  );

  // Imágenes del lienzo -> archivos del sitio.
  src = src.replace(/\/_blob\/[0-9a-f]+/g, (blob) => {
    if (!BLOBS[blob]) throw new Error(`${file}: la imagen ${blob} no tiene archivo asignado en scripts/lib/capitulos.mjs (BLOBS).`);
    return ctx.url(BLOBS[blob]);
  });

  // «En números»: los totales salen de content/projects, así se actualizan solos al sumar un proyecto.
  // Sistemas = proyectos publicados + sistemas diseñados para clientes (clientsData). Pruebas = «testsPassed» de cada proyecto.
  const clients = (src.match(/\bmono: '/g) ?? []).length;
  const totals = {
    sistemas: content.projects.filter((p) => p.status !== 'in-progress').length + clients,
    workflows: content.projects.reduce((sum, p) => sum + (p.workflowsLive ?? 0), 0),
    pruebas: content.projects.reduce((sum, p) => sum + (p.testsPassed ?? 0), 0),
  };
  for (const [key, value] of Object.entries(totals)) {
    const mark = new RegExp(`(data-total="${key}" style="--n:)\\d+`);
    if (!mark.test(src)) throw new Error(`${file}: no se encontró el total "${key}" en «En números».`);
    src = src.replace(mark, `$1${value}`);
  }

  // Enlaces a los casos de estudio -> página del caso en este idioma.
  src = src.replace(/https:\/\/felipemarti\.netlify\.app\/(?:es|en)\/(?:proyectos|projects)\/([a-z0-9-]+)\//g, (whole, slug) => {
    const project = content.projects.find((p) => Object.values(p.slug ?? {}).includes(slug));
    if (!project) throw new Error(`${file}: el enlace ${whole} no corresponde a ningún proyecto de content/projects.`);
    return ctx.url(ctx.paths.project(lang, project));
  });

  // Selector de idioma: enlaces reales a cada versión.
  src = src.replace(/<button type="button" onClick="\{\{set(Es|En)\}\}" style="([^"]*)">(ES|EN)<\/button>/g, (_, which, style, label) => {
    const l = which.toLowerCase();
    return `<a href="${ctx.url(ctx.paths.home(l))}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="page"' : ''} style="${style};display:inline-block">${label}</a>`;
  });

  // Eventos del diseño -> atributos que lee el script del sitio.
  src = src.replace(/\sonClick="\{\{/g, ' data-on-click="{{').replace(/\sonPointerMove="\{\{/g, ' data-on-pointermove="{{');

  const helmet = between(src, '<helmet>', '</helmet>', file);
  const fontLink = (helmet.match(/<link[^>]*fonts\.googleapis[^>]*>/) ?? [''])[0];
  let css = between(helmet, '<style>', '</style>', file);
  let template = between(src, '</helmet>', '</x-dc>', file);
  let script = between(src, 'data-dc-script', '</script>', file);
  script = script.slice(script.indexOf('>') + 1);

  // ids de sección por idioma.
  const map = copy.ids;
  const name = (id) => map[id] ?? id;
  for (const [from, to] of Object.entries(map)) {
    template = template.replace(new RegExp(`(\\sid="|href="#)${reEsc(from)}"`, 'g'), `$1${to}"`);
    css = css.replace(new RegExp(`#${reEsc(from)}(?![\\w-])`, 'g'), `#${to}`);
    script = script.replace(new RegExp(`'#${reEsc(from)}'`, 'g'), `'#${to}'`).replace(new RegExp(`getElementById\\('${reEsc(from)}'\\)`, 'g'), `getElementById('${to}')`);
  }
  // Anclas que usan las páginas de proyecto (#servicios, #sobre-mi…) y no existen como sección propia.
  for (const [key, slug] of Object.entries(ctx.ui.sections ?? {})) {
    if (new RegExp(`\\sid="${reEsc(slug)}"`).test(template)) continue;
    const host = name(ALIAS_HOST[key] ?? 'inicio');
    const open = template.match(new RegExp(`<section id="${reEsc(host)}"[^>]*>`));
    if (!open) throw new Error(`${file}: no se encontró la sección "${host}" para el ancla "#${slug}".`);
    template = template.replace(open[0], `${open[0]}<span id="${slug}" class="anchor-alias" aria-hidden="true"></span>`);
  }

  // Dibujo inicial con el mismo motor que usa el navegador.
  const DCT = loadDct();
  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState() {}
    forceUpdate() {}
  }
  const Component = new Function('DCLogic', `${script}\nreturn Component;`)(DCLogic);
  const vals = new Component({}).renderVals();
  const body = DCT.expand(template, [vals], []);

  const pagePath = ctx.page.path;
  const alternates = Object.entries(ctx.page.alternates ?? {})
    .map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${ctx.abs(p)}">`)
    .concat(ctx.page.xDefault !== undefined ? [`<link rel="alternate" hreflang="x-default" href="${ctx.abs(ctx.page.xDefault)}">`] : [])
    .join('\n');
  const others = site.languages.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${ctx.allUi[l].ogLocale}">`).join('\n');
  const homeAbs = ctx.abs(pagePath);
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${homeAbs}#persona`,
    name: site.person.name,
    jobTitle: site.person.role?.[lang],
    url: homeAbs,
    email: site.person.email ? `mailto:${site.person.email}` : undefined,
    image: ctx.abs('assets/img/home/felipe-polaroid.jpg'),
    address: { '@type': 'PostalAddress', addressLocality: site.person.city, addressRegion: site.person.region, addressCountry: site.person.countryCode },
    knowsAbout: vals.tools,
    knowsLanguage: site.languages,
    sameAs: [site.links?.upwork, site.links?.linkedin, site.links?.github].filter(Boolean),
  };
  const json = (data) => JSON.stringify(data).replace(/</g, '\\u003c');
  const extraCss =
    'html{scroll-padding-top:88px;scroll-behavior:smooth}@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}.anchor-alias{display:block;height:0;overflow:hidden}';

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(copy.title)}</title>
<meta name="description" content="${esc(copy.description)}">
<link rel="canonical" href="${homeAbs}">
${alternates}
<meta name="theme-color" content="#F5F2EC">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.person.name)}">
<meta property="og:title" content="${esc(copy.title)}">
<meta property="og:description" content="${esc(copy.description)}">
<meta property="og:locale" content="${ctx.ui.ogLocale}">
${others}
<meta property="og:url" content="${homeAbs}">
<meta property="og:image" content="${ctx.abs(copy.og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(copy.title)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${ctx.url('favicon.svg')}" type="image/svg+xml">
<link rel="icon" href="${ctx.url('favicon-32.png')}" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${ctx.url('apple-touch-icon.png')}">
<link rel="manifest" href="${ctx.url('site.webmanifest')}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${fontLink}
<style>${css.trim()}
${extraCss}</style>
${site.seo?.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(site.seo.googleSiteVerification)}">\n` : ''}<script type="application/ld+json">${json(person)}</script>
</head>
<body>
<div id="dc-root">${body}</div>
<script type="application/json" id="dc-template">${json(template)}</script>
<script src="${ctx.url(ctx.assets.capitulos)}"></script>
<script>${script.trim().replace(/<\/script/gi, '<\\/script')}
DCBoot(Component);</script>
</body>
</html>
`;
}
