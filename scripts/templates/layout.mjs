// Estructura común de todas las páginas: <head>, encabezado, pie y scripts.
import { html, raw, cx } from '../lib/html.mjs';
import { icon } from '../lib/icons.mjs';

function hreflangLinks(ctx) {
  const { page, site } = ctx;
  if (!site.siteUrl || !page.alternates) return '';
  const links = Object.entries(page.alternates).map(
    ([lang, path]) => html`<link rel="alternate" hreflang="${lang}" href="${ctx.abs(path)}">`
  );
  if (page.xDefault !== undefined) links.push(html`<link rel="alternate" hreflang="x-default" href="${ctx.abs(page.xDefault)}">`);
  return links;
}

function socialMeta(ctx, { title, description, ogType, ogImage }) {
  const { site, ui, page } = ctx;
  const url = ctx.abs(page.path);
  const image = ogImage ? ctx.abs(ogImage) : '';
  const others = site.languages.filter((l) => l !== ctx.lang).map((l) => ctx.allUi[l].ogLocale);
  return html`<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${site.person.name}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:locale" content="${ui.ogLocale}">
${others.map((loc) => html`<meta property="og:locale:alternate" content="${loc}">
`)}${url ? html`<meta property="og:url" content="${url}">
` : ''}${image ? html`<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${title}">
` : ''}<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">`;
}

/** Secciones del inicio «Capítulos»: las mismas, en el mismo orden, que muestra su menú. */
const HOME_NAV = {
  es: [['hola', 'Hola'], ['proyectos', 'Proyectos'], ['clientes', 'Clientes'], ['proceso', 'Proceso'], ['simulador', 'Simulador'], ['contacto', 'Contacto']],
  en: [['about', 'Hello'], ['projects', 'Projects'], ['clients', 'Clients'], ['process', 'Process'], ['simulator', 'Simulator'], ['contact', 'Contact']],
};
const HOME_TEXT = {
  es: { talk: 'Hablemos', tagline: 'Automatización de procesos, ventas y marketing', top: 'Volver arriba' },
  en: { talk: "Let's talk", tagline: 'Process, sales and marketing automation', top: 'Back to top' },
};

const wordmark = html`<span class="brand__name">felipe<i>marti</i></span>`;

export function siteHeader(ctx) {
  const { ui, site, lang, page } = ctx;
  const home = ctx.url(ctx.paths.home(lang));
  const anchor = (id) => ctx.url(`${ctx.paths.home(lang)}#${id}`);
  const nav = HOME_NAV[lang] ?? HOME_NAV.es;
  const text = HOME_TEXT[lang] ?? HOME_TEXT.es;
  const langLinks = site.languages.map((l) => {
    const target = page.alternates?.[l] ?? ctx.paths.home(l);
    const current = l === lang;
    return html`<li><a href="${ctx.url(target)}" hreflang="${l}" lang="${l}" title="${ctx.allUi[l].langName}" data-lang-link="${l}"${raw(current ? ' aria-current="true"' : '')}>${ctx.allUi[l].langShort}</a></li>`;
  });
  return html`<header class="site-header" data-header>
  <div class="site-header__bar">
    <a class="brand" href="${home}" aria-label="${site.person.name}">
      <img class="brand__avatar" src="${ctx.url('assets/img/home/felipe-avatar.jpg')}" alt="" width="38" height="38">
      ${wordmark}
    </a>
    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" data-menu-toggle data-label-open="${ui.nav.menu}" data-label-close="${ui.nav.closeMenu}">
      <span class="menu-toggle__icon menu-toggle__icon--open">${icon('menu')}</span>
      <span class="menu-toggle__icon menu-toggle__icon--close">${icon('close')}</span>
      <span class="menu-toggle__label" data-menu-label>${ui.nav.menu}</span>
    </button>
    <nav class="site-nav" id="site-nav" aria-label="${ui.nav.main}" data-nav>
      <ul class="site-nav__list">
        ${nav.map(([id, label]) => html`<li><a href="${anchor(id)}">${label}</a></li>`)}
      </ul>
      <div class="site-nav__extra">
        <ul class="lang-switch" aria-label="${ui.nav.language}">${langLinks}</ul>
        <a class="btn btn--primary btn--small" href="${anchor(nav.at(-1)[0])}">${text.talk}</a>
      </div>
    </nav>
  </div>
</header>`;
}

export function siteFooter(ctx) {
  const { site, lang } = ctx;
  const text = HOME_TEXT[lang] ?? HOME_TEXT.es;
  const links = [['Email', site.person.email && `mailto:${site.person.email}`], ['Upwork ↗', site.links?.upwork], ['LinkedIn ↗', site.links?.linkedin]].filter(([, href]) => href);
  return html`<footer class="site-footer">
  <a class="site-footer__wordmark" href="${ctx.url(ctx.paths.home(lang))}" aria-label="${site.person.name}">${wordmark}</a>
  <div class="site-footer__bar">
    <span>© ${ctx.year} ${site.person.name} · ${text.tagline}</span>
    <span class="site-footer__links">${links.map(([label, href]) => html`<a href="${href}">${label}</a>`)}</span>
    <a class="site-footer__top" href="#main">↑ ${text.top}</a>
  </div>
</footer>`;
}

/**
 * Documento HTML completo.
 * opts: { title, description, body, jsonLd, ogImage, ogType, bodyClass, noindex, header }
 */
export function layout(ctx, opts) {
  const { site, lang, page, assets } = ctx;
  const { title, description, body, jsonLd, ogImage, ogType = 'website', bodyClass, noindex, header = true } = opts;
  const canonical = ctx.abs(page.path);
  const asset = (p) => (page.absoluteAssets ? `${ctx.basePath}${p}` : ctx.url(p));
  const doc = html`<html lang="${lang}" class="no-js" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
${noindex ? html`<meta name="robots" content="noindex">
` : ''}${canonical && !noindex ? html`<link rel="canonical" href="${canonical}">
` : ''}${hreflangLinks(ctx)}
<meta name="color-scheme" content="light">
<meta name="theme-color" content="#F5F2EC">
${socialMeta(ctx, { title, description, ogType, ogImage })}
<link rel="icon" href="${asset('favicon.svg')}" type="image/svg+xml">
<link rel="icon" href="${asset('favicon-32.png')}" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${asset('apple-touch-icon.png')}">
<link rel="manifest" href="${asset('site.webmanifest')}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Instrument+Serif:ital@1&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${asset(assets.css)}">
<script>document.documentElement.classList.replace('no-js','js')</script>
${site.seo?.googleSiteVerification ? html`<meta name="google-site-verification" content="${site.seo.googleSiteVerification}">
` : ''}${site.headHtml ? raw(site.headHtml) : ''}
${jsonLd ?? ''}
</head>
<body class="${cx(bodyClass)}">
<a class="skip-link" href="#main">${ctx.ui.nav.skip}</a>
${header ? siteHeader(ctx) : ''}
<main id="main" tabindex="-1">
${body}
</main>
${header ? siteFooter(ctx) : ''}
<script src="${asset(assets.js)}" defer></script>
</body>
</html>`;
  return `<!doctype html>\n${doc}\n`;
}
