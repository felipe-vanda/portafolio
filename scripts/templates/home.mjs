// Página de inicio (una por idioma).
// Diseño A2: titular con área que rota, panel de "en ejecución", áreas de la empresa,
// herramientas, proyectos, proceso, sobre mí y contacto. Las animaciones son CSS puro
// y respetan "reducir movimiento".
import { html, raw, cx } from '../lib/html.mjs';
import { fmt } from '../lib/i18n.mjs';
import { layout } from './layout.mjs';
import { button, titleBlock, channelList, contactForm, paragraphs, projectVideo } from './components.mjs';
import { icon } from '../lib/icons.mjs';
import { projectStack } from './project.mjs';
import { statusPill } from './case-sections.mjs';
import { homeJsonLd, jsonLdScript } from '../lib/seo.mjs';

const pad = (n) => String(n).padStart(2, '0');

/** Lista que rota: repite el primer elemento al final para que el ciclo no salte. */
function rotating(items, className) {
  const list = [...items, items[0]];
  return html`<span class="${className}" aria-hidden="true"><span class="${className}__track">${list.map((w) => html`<span>${w}</span>`)}</span></span>`;
}

function sectionHead(ctx, s, id) {
  const { t } = ctx;
  return html`<header class="h-head">
  <div>
    <p class="h-kicker">${t(s.kicker)}</p>
    <h2 class="h-title" id="${id}">${t(s.headline ?? s.title)}</h2>
  </div>
  ${s.lead ? html`<p class="h-head__lead">${t(s.lead)}</p>` : ''}
</header>`;
}

function hero(ctx) {
  const { t, ui, content, site } = ctx;
  const h = content.home.hero;
  const words = t(h.words) || [];
  const p = h.panel;
  return html`<section class="h-hero" aria-labelledby="hero-title">
  <div class="container">
    ${site.availableForWork ? html`<p class="h-avail h-fade"><span class="h-live" aria-hidden="true"></span>${t(h.kicker)}</p>` : ''}
    <div class="h-hero__grid">
      <h1 class="h-hero__title" id="hero-title">
        <span class="sr-only">${t(h.title)}</span>
        <span aria-hidden="true" class="h-line"><span class="h-w" style="--d:.05s">${t(h.titleStart)}</span></span>
        ${rotating(words, 'h-rot')}
        <span class="h-uline" aria-hidden="true"></span>
        <span aria-hidden="true" class="h-line">${(t(h.titleEnd) || '').split(' ').map((w, i) => html`<span class="h-w" style="--d:${(0.2 + i * 0.08).toFixed(2)}s">${w}</span> `)}<span class="h-cur"></span></span>
      </h1>
      <aside class="h-panel h-fade" style="--d:.5s" aria-label="${t(p.label)}">
        <div class="h-panel__bar"><span><span class="h-live h-live--soft" aria-hidden="true"></span>${t(p.status)}</span><span class="h-panel__note">${t(p.note)}</span></div>
        <div class="h-panel__body">
          ${p.rows.map((r) => html`<div class="h-panel__row"><span class="h-panel__label">${t(r.label)}</span>${rotating(t(r.values) || [], cx('h-rs', r.accent && 'h-rs--accent'))}</div>`)}
          <div class="h-panel__prog" aria-hidden="true"><span></span></div>
        </div>
      </aside>
    </div>
    <div class="h-hero__foot h-fade" style="--d:.6s">
      <p class="h-hero__lead">${t(h.lead)}</p>
      <div class="h-hero__actions">
        ${button(`#${ui.sections.projects}`, t(h.primaryCta), { variant: 'primary', className: 'h-btn-arrow' })}
        ${button(`#${ui.sections.contact}`, t(h.secondaryCta), { variant: 'secondary' })}
      </div>
    </div>
  </div>
</section>`;
}

function stats(ctx) {
  const { t } = ctx;
  const s = ctx.content.home.stats;
  return html`<section class="container" aria-label="${t(s.label)}">
  <dl class="h-stats">${s.items.map((it) => html`<div class="h-stat"><dt class="h-stat__text">${t(it.text)}</dt><dd class="h-stat__value">${it.value}</dd></div>`)}</dl>
</section>`;
}

function areaViz(ctx, a) {
  const { t } = ctx;
  const d = a.viz_data || {};
  switch (a.viz) {
    case 'pipeline':
      return html`<div class="h-viz h-viz--pipe" aria-hidden="true"><div class="h-viz__cols">${(t(d.columns) || []).map((c) => html`<span>${c}</span>`)}</div><div class="h-deal"><b>${d.card}</b><span>${t(d.cardMeta)}</span></div></div>`;
    case 'chat':
      return html`<div class="h-viz h-viz--chat" aria-hidden="true"><div class="h-msg h-msg--in">${t(d.question)}</div><div class="h-msg h-msg--typing" style="--d:.9s"><i></i><i style="--d:.2s"></i><i style="--d:.4s"></i></div><div class="h-msg h-msg--out" style="--d:1.8s">${t(d.answer)}</div></div>`;
    case 'stock':
      return html`<div class="h-viz h-viz--stock" aria-hidden="true"><span>${t(d.sku)}</span><div class="h-stock"><span></span></div><span class="h-alert">${t(d.alert)}</span></div>`;
    case 'bars':
      return html`<div class="h-viz h-viz--bars" aria-hidden="true">${[40, 65, 50, 85, 70, 100].map((v, i) => html`<span style="--h:${v}%;--d:${(i * 0.15).toFixed(2)}s"></span>`)}</div>`;
    case 'calendar':
      return html`<div class="h-viz h-viz--cal" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => html`<span style="--d:${(i * 0.3).toFixed(1)}s"></span>`)}</div>`;
    default:
      return '';
  }
}

function areas(ctx) {
  const { t, ui, content, lang } = ctx;
  const s = content.home.areas;
  const words = t(content.home.hero.words) || [];
  // El orden de las palabras del titular decide cuándo se ilumina cada área.
  const order = ['ventas', 'operaciones', 'atencion', 'reportes', 'marketing'];
  return html`<section class="h-section" id="${ui.sections.services}" aria-labelledby="areas-title">
  <div class="container">
    ${sectionHead(ctx, s, 'areas-title')}
    <div class="h-bento">
      ${s.items.map((a, i) => {
        const project = a.project ? content.projects.find((p) => p.id === a.project) : null;
        const num = project ? content.projects.indexOf(project) + 1 : 0;
        const slot = Math.max(0, order.indexOf(a.id));
        const delay = words.length ? `${(slot * 2.5).toFixed(1)}s` : '0s';
        const tag = html`<p class="h-tile__tag"><span>${pad(i + 1)} · ${t(a.title)}</span><span><span class="h-on" style="--d:${delay}">● ${t(s.active)} </span>${project ? html`<span class="h-tile__link">${t(s.projectLabel)} ${pad(num)} →</span>` : t(s.soon)}</span></p>`;
        const inner = html`${tag}${areaViz(ctx, a)}<h3 class="h-tile__title">${t(a.headline)}</h3>${a.text ? html`<p class="h-tile__text">${t(a.text)}</p>` : ''}`;
        const cls = cx('h-tile', `h-tile--${a.size === 'wide' ? 'wide' : 'third'}`, !project && 'h-tile--soon');
        return project
          ? html`<a class="${cls}" style="--d:${delay}" href="${ctx.url(ctx.paths.project(lang, project))}">${inner}</a>`
          : html`<div class="${cls}" style="--d:${delay}">${inner}</div>`;
      })}
    </div>
  </div>
</section>`;
}

function toolsStrip(ctx) {
  const { t, content } = ctx;
  const tools = t(content.home.hero.tools) || [];
  const shown = tools.filter((x) => !['JSON', 'JavaScript', 'APIs REST', 'REST APIs'].includes(x));
  const item = (x, hidden) => html`<span${raw(hidden ? ' aria-hidden="true"' : '')}>${x}</span><span class="h-marq__sep" aria-hidden="true">/</span>`;
  return html`<div class="h-marq" role="region" aria-label="${t(content.home.tools.label)}">
  <ul class="sr-only">${shown.map((x) => html`<li>${x}</li>`)}</ul>
  <div class="h-marq__track" aria-hidden="true">${shown.map((x) => item(x, true))}${shown.map((x) => item(x, true))}</div>
</div>`;
}

function projects(ctx) {
  const { t, ui, content, lang } = ctx;
  const s = content.home.projects;
  const areaOf = (p) => content.home.areas.items.filter((a) => a.project === p.id).map((a) => t(a.title));
  return html`<section class="h-section" id="${ui.sections.projects}" aria-labelledby="projects-title">
  <div class="container">
    ${sectionHead(ctx, s, 'projects-title')}
    <div class="h-cards">
      ${content.projects.map((p, i) => {
        const href = ctx.url(ctx.paths.project(lang, p));
        const image = p.card?.image ? t(p.card.image) : '';
        const video = projectVideo(p);
        const visual = image
          ? html`<img src="${ctx.url(`assets/img/${image}`)}" alt=""${raw(p.card.width ? ` width="${Number(p.card.width)}" height="${Number(p.card.height)}"` : '')} loading="lazy" decoding="async">`
          : html`<span class="h-mini" aria-hidden="true">${[0, 1, 2, 3].map((k) => html`<b style="--d:${k}s"></b>${k < 3 ? html`<i style="--d:${k}s"></i>` : ''}`)}</span>`;
        return html`<article class="h-card">
        <a class="h-card__visual" href="${href}" tabindex="-1" aria-hidden="true">
          ${visual}
          <span class="h-card__code">P-${pad(i + 1)}</span>
          ${video?.duration ? html`<span class="h-card__badge">${icon('play', { size: 13 })}<span>${fmt(ui.video.badge, { duration: video.duration })}</span></span>` : ''}
        </a>
        <div class="h-card__body">
          <p class="h-card__meta">${statusPill(ctx, p.status)}<span>${(areaOf(p).length ? areaOf(p) : [t(p.type)]).join(' · ')}</span></p>
          <h3 class="h-card__title"><a href="${href}">${t(p.title)}</a></h3>
          <p class="h-card__summary">${t(p.summary)}</p>
          <p class="h-card__stack">${(projectStack(ctx, p) || []).join(' · ')}</p>
          <p class="h-card__cta"><a href="${href}">${ui.common.viewCaseStudy} <span class="h-arr" aria-hidden="true">→</span></a></p>
        </div>
      </article>`;
      })}
      ${s.next ? html`<article class="h-card h-card--next">
        <p class="h-card__meta"><span class="h-card__code h-card__code--inline">${s.next.code}</span><span>${t(s.next.area)}</span><span class="h-cur h-cur--sm" aria-hidden="true"></span></p>
        <h3 class="h-card__title">${t(s.next.title)}</h3>
        <p class="h-card__summary">${t(s.next.text)}</p>
      </article>` : ''}
    </div>
  </div>
</section>`;
}

function processSection(ctx) {
  const { t, ui, content } = ctx;
  const s = content.home.process;
  return html`<section class="h-section" id="${ui.sections.process}" aria-labelledby="process-title">
  <div class="container">
    ${sectionHead(ctx, s, 'process-title')}
    <div class="h-track" aria-hidden="true"></div>
    <ol class="h-steps" role="list">
      ${s.steps.map((step, i) => html`<li class="h-step"><p class="h-step__num">${pad(i + 1)}</p><h3 class="h-step__title">${t(step.title)}</h3><p class="h-step__text">${t(step.text)}</p></li>`)}
    </ol>
  </div>
</section>`;
}

function about(ctx) {
  const { t, ui, content, site } = ctx;
  const s = content.home.about;
  return html`<section class="h-section" id="${ui.sections.about}" aria-labelledby="about-title">
  <div class="container h-about">
    <div>
      <p class="h-kicker">${t(s.kicker)}</p>
      <h2 class="h-title" id="about-title">${t(s.headline)}</h2>
    </div>
    <div>
      ${site.person.photo ? html`<img class="h-about__photo" src="${ctx.url(`assets/img/${site.person.photo}`)}" alt="${site.person.name}" width="480" height="560" loading="lazy" decoding="async">` : ''}
      <div class="prose h-about__text">${paragraphs(t(s.paragraphs))}</div>
      ${titleBlock(s.facts.map((f) => ({ label: t(f.label), value: t(f.value) })), 'h-about__facts')}
    </div>
  </div>
</section>`;
}

function contact(ctx) {
  const { t, ui, content } = ctx;
  const s = content.home.contact;
  const channels = channelList(ctx);
  return html`<section class="h-contact" id="${ui.sections.contact}" aria-labelledby="contact-title">
  <div class="h-contact__grid" aria-hidden="true"></div>
  <div class="container h-contact__inner">
    <div class="h-contact__intro">
      <p class="h-kicker h-kicker--light">${t(s.kicker)}</p>
      <h2 class="h-title" id="contact-title">${t(s.headline)}</h2>
      <p class="h-contact__lead">${t(s.lead)}</p>
      ${channels ? html`<h3 class="h-contact__subtitle">${t(s.channelsTitle)}</h3>${channels}` : ''}
    </div>
    <div class="h-contact__form">${contactForm(ctx)}</div>
  </div>
</section>`;
}

export function homePage(ctx) {
  const { t, content } = ctx;
  const title = t(content.home.seo.title);
  const description = t(content.home.seo.description);
  const pageAbs = ctx.abs(ctx.page.path);
  const body = html`<div class="h-page">
${hero(ctx)}
${stats(ctx)}
${areas(ctx)}
${toolsStrip(ctx)}
${projects(ctx)}
${processSection(ctx)}
${about(ctx)}
${contact(ctx)}
</div>`;
  return layout(ctx, {
    title,
    description,
    body,
    ogImage: `assets/img/og-${ctx.lang}.png`,
    jsonLd: jsonLdScript(homeJsonLd(ctx, { pageAbs, siteAbs: ctx.abs(''), title, description })),
    bodyClass: 'page-home',
  });
}
