// Página raíz (elige idioma) y página 404.
import { html, raw } from '../lib/html.mjs';
import { layout } from './layout.mjs';

/**
 * La raíz del sitio redirige al idioma guardado o al del navegador.
 * Sin JavaScript muestra dos enlaces, así que siempre funciona.
 */
export function rootPage(ctx) {
  const { site } = ctx;
  const langs = JSON.stringify(site.languages);
  const script = `(function(){var L=${langs},F=${JSON.stringify(site.fallbackLanguage || site.defaultLanguage)},p=null;try{p=localStorage.getItem('lang')}catch(e){}if(L.indexOf(p)<0){var n=navigator.languages||[navigator.language||''];for(var i=0;i<n.length&&L.indexOf(p)<0;i++){p=String(n[i]).slice(0,2).toLowerCase()}}if(L.indexOf(p)<0)p=F;location.replace(p+'/'+location.hash)})();`;
  const body = html`<section class="root-picker">
  <div class="container">
    <p class="root-picker__name"><span class="brand__mark" aria-hidden="true"></span>${site.person.name}</p>
    <ul class="root-picker__list">
      ${site.languages.map((l) => {
        const ui = ctx.allUi[l];
        return html`<li lang="${l}"><a class="root-picker__link" href="${ctx.url(ctx.paths.home(l))}" hreflang="${l}" data-lang-link="${l}"><span class="root-picker__lang">${ui.langName}</span><span class="root-picker__hint">${ui.root.text}</span></a></li>`;
      })}
    </ul>
  </div>
</section>
<script>${raw(script)}</script>`;
  const titles = site.languages.map((l) => ctx.allUi[l].root.title).join(' / ');
  return layout(ctx, {
    title: `${site.person.name} | ${titles}`,
    description: `${site.person.name}: ${site.languages.map((l) => site.person.role?.[l] ?? '').filter(Boolean).join(' / ')}.`,
    body,
    header: false,
    bodyClass: 'page-root',
  });
}

export function notFoundPage(ctx) {
  const { site } = ctx;
  const body = html`<section class="not-found">
  <div class="container">
    <p class="not-found__code" aria-hidden="true">404</p>
    ${site.languages.map((l) => {
      const ui = ctx.allUi[l];
      return html`<div class="not-found__block" lang="${l}">
      <h1 class="not-found__title">${ui.notFound.title}</h1>
      <p>${ui.notFound.text}</p>
      <p><a class="btn btn--secondary" href="${ctx.basePath}${ctx.paths.home(l)}" hreflang="${l}">${ui.notFound.cta}</a></p>
    </div>`;
    })}
  </div>
</section>`;
  return layout(ctx, {
    title: `404 | ${site.person.name}`,
    description: ctx.allUi[site.defaultLanguage].notFound.text,
    body,
    header: false,
    noindex: true,
    bodyClass: 'page-404',
  });
}
