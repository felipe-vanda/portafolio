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

export function siteHeader(ctx) {
  const { ui, site, lang, page } = ctx;
  const home = ctx.url(ctx.paths.home(lang));
  const anchor = (key) => ctx.url(`${ctx.paths.home(lang)}#${ui.sections[key]}`);
  const langLinks = site.languages.map((l) => {
    const target = page.alternates?.[l] ?? ctx.paths.home(l);
    const current = l === lang;
    return html`<li><a href="${ctx.url(target)}" hreflang="${l}" lang="${l}" title="${ctx.allUi[l].langName}" data-lang-link="${l}"${raw(current ? ' aria-current="true"' : '')}>${ctx.allUi[l].langShort}</a></li>`;
  });
  return html`<header class="site-header" data-header>
  <div class="scroll-cable" aria-hidden="true"><span data-scroll-cable></span></div>
  <div class="container site-header__bar">
    <a class="brand" href="${home}">
      <span class="brand__name">${site.person.name}</span>
      <span class="brand__tag" aria-hidden="true">${ui.brandTag}</span>
    </a>
    <button class="theme-toggle" type="button" data-theme-toggle aria-pressed="false" aria-label="${ui.theme.dark}" title="${ui.theme.dark}">
      <span class="theme-toggle__icon theme-toggle__icon--moon">${icon('moon', { size: 19 })}</span>
      <span class="theme-toggle__icon theme-toggle__icon--sun">${icon('sun', { size: 19 })}</span>
    </button>
    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" data-menu-toggle data-label-open="${ui.nav.menu}" data-label-close="${ui.nav.closeMenu}">
      <span class="menu-toggle__icon menu-toggle__icon--open">${icon('menu')}</span>
      <span class="menu-toggle__icon menu-toggle__icon--close">${icon('close')}</span>
      <span class="menu-toggle__label" data-menu-label>${ui.nav.menu}</span>
    </button>
    <nav class="site-nav" id="site-nav" aria-label="${ui.nav.main}" data-nav>
      <ul class="site-nav__list">
        <li><a href="${anchor('services')}">${ui.nav.services}</a></li>
        <li><a href="${anchor('projects')}">${ui.nav.projects}</a></li>
        <li><a href="${anchor('process')}">${ui.nav.process}</a></li>
        <li><a href="${anchor('about')}">${ui.nav.about}</a></li>
      </ul>
      <div class="site-nav__extra">
        <ul class="lang-switch" aria-label="${ui.nav.language}">${langLinks}</ul>
        <a class="btn btn--primary btn--small" href="${anchor('contact')}">${ui.nav.contact}</a>
      </div>
    </nav>
  </div>
</header>`;
}

export function siteFooter(ctx) {
  const { ui, site, lang, t, page } = ctx;
  const home = ctx.url(ctx.paths.home(lang));
  const anchor = (key) => ctx.url(`${ctx.paths.home(lang)}#${ui.sections[key]}`);
  return html`<footer class="site-footer">
  <div class="container site-footer__grid">
    <div class="site-footer__id">
      <a class="brand brand--footer" href="${home}"><span class="brand__mark" aria-hidden="true"></span><span class="brand__name">${site.person.name}</span></a>
      <p>${t(site.person.role)}</p>
      <p>${site.person.city}, ${site.person.region}, ${t(site.person.country)}</p>
    </div>
    <nav class="site-footer__nav" aria-label="${ui.nav.main}">
      <ul>
        <li><a href="${anchor('services')}">${ui.nav.services}</a></li>
        <li><a href="${anchor('projects')}">${ui.nav.projects}</a></li>
        <li><a href="${anchor('process')}">${ui.nav.process}</a></li>
        <li><a href="${anchor('about')}">${ui.nav.about}</a></li>
        <li><a href="${anchor('contact')}">${ui.nav.contact}</a></li>
      </ul>
    </nav>
    <ul class="site-footer__langs" aria-label="${ui.nav.language}">
      ${site.languages.map((l) => {
        const target = page.alternates?.[l] ?? ctx.paths.home(l);
        return html`<li><a href="${ctx.url(target)}" hreflang="${l}" lang="${l}" data-lang-link="${l}"${raw(l === lang ? ' aria-current="true"' : '')}>${ctx.allUi[l].langName}</a></li>`;
      })}
    </ul>
  </div>
  <div class="container site-footer__legal">
    <p>© ${ctx.year} ${site.person.name}</p>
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
  const doc = html`<html lang="${lang}" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
${noindex ? html`<meta name="robots" content="noindex">
` : ''}${canonical && !noindex ? html`<link rel="canonical" href="${canonical}">
` : ''}${hreflangLinks(ctx)}
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f3f2ee" data-theme-color>
<script>(function(){var t=null;try{t=localStorage.getItem('theme')}catch(e){}if(t!=='light'&&t!=='dark'){t='light'}var d=document.documentElement;d.setAttribute('data-theme',t);var m=document.querySelector('[data-theme-color]');if(m)m.setAttribute('content',t==='dark'?'#121211':'#f3f2ee')})();</script>
${socialMeta(ctx, { title, description, ogType, ogImage })}
<link rel="icon" href="${asset('favicon.svg')}" type="image/svg+xml">
<link rel="icon" href="${asset('favicon-32.png')}" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${asset('apple-touch-icon.png')}">
<link rel="manifest" href="${asset('site.webmanifest')}">
<link rel="preload" href="${asset('assets/fonts/bricolage-grotesque-latin.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${asset('assets/fonts/instrument-sans-latin.woff2')}" as="font" type="font/woff2" crossorigin>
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
