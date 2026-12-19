// Página de inicio (una por idioma).
import { html, raw, inline, esc, cx } from '../lib/html.mjs';
import { fmt } from '../lib/i18n.mjs';
import { renderDiagramSvg } from '../lib/diagram.mjs';
import { layout } from './layout.mjs';
import { pilot, lamp, tagList, button, titleBlock, channelList, contactForm, paragraphs, highlightJson, projectVideo } from './components.mjs';
import { icon } from '../lib/icons.mjs';
import { projectCover, projectStack } from './project.mjs';
import { statusPill } from './case-sections.mjs';
import { homeJsonLd, jsonLdScript } from '../lib/seo.mjs';

/** Una tarjeta de trabajo de la portada: un pedido, un mensaje, una planilla… */
function deskCard(ctx, card, i) {
  const { t } = ctx;
  const extra =
    card.kind === 'sheet'
      ? html`<span class="desk__mini desk__mini--sheet" aria-hidden="true"><i></i><i></i><i class="is-hit"></i><i></i><i></i><i></i></span>`
      : card.kind === 'report'
        ? html`<span class="desk__mini desk__mini--bars" aria-hidden="true"><i style="--h:45%"></i><i style="--h:70%"></i><i style="--h:55%"></i><i style="--h:90%"></i></span>`
        : '';
  return html`<div class="desk__card desk__card--${card.kind}" data-card data-stage="" style="--i:${i}">
  <span class="desk__head"><span class="desk__icon">${icon(card.icon, { size: 15 })}</span><span class="desk__label">${t(card.label)}</span><span class="desk__badge" data-badge></span></span>
  <span class="desk__title">${t(card.title)}</span>
  <span class="desk__meta">${t(card.meta)}</span>
  ${extra}
</div>`;
}

function hero(ctx) {
  const { t, ui, content, site } = ctx;
  const h = content.home.hero;
  const contactHref = `#${ui.sections.contact}`;
  const howHref = `#${ui.sections.howItWorks}`;
  const desk = h.desk;
  const columns = (desk?.columns ?? []).map((c) => ({ id: c.id, label: t(c.label), badge: c.badge ? t(c.badge) : '' }));
  const data = JSON.stringify({ badges: columns.map((c) => c.badge) }).replace(/</g, '\\u003c');
  const title = t(h.title);
  return html`<section class="hero" aria-labelledby="hero-title" data-hero>
  <div class="hero__glow" aria-hidden="true"></div>
  <div class="container hero__layout">
    <div class="hero__intro">
      ${site.availableForWork ? html`<p class="status-badge">${lamp('ok')}<span>${ui.common.available}</span></p>` : ''}
      <h1 class="hero__title" id="hero-title"><span class="sr-only">${title}</span><span class="hero__type" aria-hidden="true" data-type>${title}</span></h1>
    </div>
    ${desk ? html`<div class="hero__stage" data-desk-stage aria-hidden="true">
      <div class="desk" data-desk>
        <svg class="desk__wires" data-desk-wires focusable="false"></svg>
        <ol class="desk__cols" role="list">${columns.map((c, i) => html`<li class="desk__col" data-col="${i}"><span class="desk__lamp"></span><span class="desk__col-label">${c.label}</span></li>`)}</ol>
        ${desk.cards.map((card, i) => deskCard(ctx, card, i))}
      </div>
    </div>` : ''}
    <div class="hero__side">
      <p class="hero__lead">${t(h.lead)}</p>
      <div class="hero__actions">
        ${button(contactHref, t(h.primaryCta), { variant: 'primary' })}
        ${button(howHref, t(h.secondaryCta), { variant: 'secondary' })}
      </div>
    </div>
  </div>
  ${h.pause ? html`<button class="hero__pause" type="button" data-hero-pause data-aria-pause="${t(h.pause)}" data-aria-play="${t(h.play)}" aria-label="${t(h.pause)}"><span class="hero__pause-icon" aria-hidden="true"></span></button>` : ''}
  <script type="application/json" data-desk-data>${raw(data)}</script>
</section>`;
}

/**
 * Marca en el SVG el recorrido del primer caso como ya ejecutado (clases s-*).
 * Es lo que se ve si JavaScript no está disponible; con JavaScript la animación lo reemplaza.
 */
function applyStaticRun(svg, steps) {
  const escId = (id) => String(id).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let out = String(svg).replace(/class="dg (dg--[a-z]+)"/, 'class="dg $1 s-done"');
  steps.forEach((step, i) => {
    const id = escId(step.node);
    out = out.replace(new RegExp(`class="(dg-node[^"]*)" data-node="${id}"`), `class="$1 s-${step.state} s-visited" data-node="${step.node}"`);
    out = out.replace(new RegExp(`class="(dg-label[^"]*)" data-label-for="${id}"`), `class="$1 s-visited" data-label-for="${step.node}"`);
    if (i > 0) {
      const from = escId(steps[i - 1].node);
      out = out.replace(
        new RegExp(`class="(dg-edge[^"]*)" data-edge="${from}&gt;${id}"`),
        `class="$1 s-${steps[i - 1].state} s-visited" data-edge="${steps[i - 1].node}&gt;${step.node}"`
      );
    }
  });
  return raw(out);
}

function demo(ctx, { level = 2 } = {}) {
  const { t, site } = ctx;
  const heading = `h${level}`;
  const d = ctx.content.home.demo;
  const title = t(d.diagram.title);
  const description = t(d.diagram.description);
  const staticSteps = d.cases[0]?.steps ?? [];
  const h = renderDiagramSvg(d.diagram, { variant: 'horizontal', t, uid: 'demo-h', details: false, title, description });
  const v = renderDiagramSvg(d.diagram, { variant: 'vertical', t, uid: 'demo-v', details: false, title, description });
  h.svg = applyStaticRun(h.svg, staticSteps);
  v.svg = applyStaticRun(v.svg, staticSteps);
  const cases = d.cases.map((c) => ({
    id: c.id,
    label: t(c.label),
    result: c.result,
    steps: c.steps.map((s) => ({ node: s.node, state: s.state, tag: t(s.tag), log: t(s.log) })),
  }));
  const first = cases[0];
  const statuses = Object.fromEntries(Object.entries(d.statuses).map(([k, v2]) => [k, t(v2)]));
  const data = JSON.stringify({ auto: first.id, statuses, cases }).replace(/</g, '\\u003c');
  const ctl = d.controls;
  return html`<div class="demo" data-demo aria-labelledby="demo-title">
  <div class="demo__head">
    <div class="demo__heading">
      ${raw(`<${heading} class="demo__title" id="demo-title">`)}${t(d.title)}${raw(`</${heading}>`)}
      <p class="demo__intro">${t(d.intro)}</p>
    </div>
    <div class="demo__controls">
      <div class="demo__cases" role="group" aria-label="${t(d.casesLabel)}">
        ${cases.map(
          (c) =>
            html`<button class="case-btn" type="button" data-case="${c.id}" aria-pressed="false">${lamp(c.result)}<span>${c.label}</span></button>`
        )}
      </div>
      <button class="demo__toggle" type="button" data-demo-toggle data-text-pause="${t(ctl.pause)}" data-text-play="${t(ctl.play)}" data-aria-pause="${t(ctl.pauseLabel)}" data-aria-play="${t(ctl.playLabel)}" aria-label="${t(ctl.pauseLabel)}"><span class="demo__toggle-icon" aria-hidden="true"></span><span data-toggle-text>${t(ctl.pause)}</span></button>
    </div>
  </div>
  <div class="demo__canvas">
    <div class="diagram__view diagram__view--h" style="--w:${h.width}px">${h.svg}</div>
    <div class="diagram__view diagram__view--v" style="--w:${v.width}px">${v.svg}</div>
  </div>
  <div class="demo__foot">
    <div class="demo__log">
      <p class="demo__log-title">${t(d.logTitle)}</p>
      <ol class="log" data-log>${first.steps.map(
        (s) => html`<li class="log__line log__line--${s.state} is-static"><span class="log__tag">${s.tag}</span><span class="log__msg">${s.log}</span></li>`
      )}</ol>
      <span class="log__cursor" aria-hidden="true"></span>
    </div>
    ${titleBlock(
      [
        { label: t(d.sheet.sheetLabel), value: t(d.sheet.sheetValue) },
        { label: t(d.sheet.caseLabel), value: first.label, attrs: 'data-case-name' },
        { label: t(d.sheet.statusLabel), value: statuses[first.result], attrs: 'data-status aria-live="polite"' },
        { label: ctx.ui.common.author, value: site.person.shortName },
      ],
      'demo__titleblock'
    )}
  </div>
  <script type="application/json" data-demo-data>${raw(data)}</script>
</div>`;
}

/** Tarjetas de ejemplo que acompañan a cada capítulo de la historia. */
function storyCards(ctx, cards) {
  const { t, ui } = ctx;
  const head = (label) => html`<p class="scard__label"><span>${t(label)}</span><span class="scard__tag">${ui.common.example}</span></p>`;
  const out = [];
  if (cards.order) out.push(html`<div class="scard scard--order" data-scard="order">${head(cards.order.label)}<pre class="scard__code"><code>${highlightJson(t(cards.order.code))}</code></pre></div>`);
  if (cards.checks)
    out.push(html`<div class="scard scard--checks" data-scard="checks">${head(cards.checks.label)}<ul class="scard__checks">${(t(cards.checks.items) || []).map(
      (item, i) => html`<li style="--i:${i}"><span class="scard__tick" aria-hidden="true"></span>${item}</li>`
    )}</ul></div>`);
  if (cards.sheet) {
    const rows = t(cards.sheet.rows) || [];
    out.push(html`<div class="scard scard--sheet" data-scard="sheet">${head(cards.sheet.label)}<table class="scard__table"><thead><tr>${(t(cards.sheet.columns) || []).map((c) => html`<th scope="col">${c}</th>`)}</tr></thead><tbody>${rows.map(
      (r, i) => html`<tr class="${i === rows.length - 1 ? 'is-new' : ''}">${r.map((c) => html`<td>${c}</td>`)}</tr>`
    )}</tbody></table></div>`);
  }
  if (cards.mail)
    out.push(html`<div class="scard scard--mail" data-scard="mail">${head(cards.mail.label)}<p class="scard__subject">${icon('mail', { size: 16 })}<span>${t(cards.mail.subject)}</span></p><p class="scard__body">${t(cards.mail.body)}</p></div>`);
  if (cards.chart) {
    const values = cards.chart.values || [];
    const max = Math.max(...values, 1);
    const days = t(cards.chart.days) || [];
    out.push(html`<div class="scard scard--chart" data-scard="chart">${head(cards.chart.label)}<div class="scard__bars">${values.map(
      (v, i) => html`<span class="scard__bar" style="--h:${Math.round((v / max) * 100)}%;--i:${i}"><span class="scard__bar-fill"></span><span class="scard__bar-day">${days[i] ?? ''}</span></span>`
    )}</div></div>`);
  }
  return out;
}

function story(ctx) {
  const { t, ui, content } = ctx;
  const s = content.home.story;
  const d = content.home.demo;
  if (!s) return html`<section class="section section--how" id="${ui.sections.howItWorks}"><div class="container">${demo(ctx)}</div></section>`;
  const svg = renderDiagramSvg(d.diagram, { variant: 'horizontal', t, uid: 'story-h', details: false, title: t(d.diagram.title), description: t(d.diagram.description) });
  return html`<section class="story" id="${ui.sections.howItWorks}" aria-labelledby="story-title" data-story>
  <div class="container">
    <header class="story__head">
      <h2 class="story__title" id="story-title">${t(s.title)}</h2>
      <p class="story__lead">${t(s.lead)}</p>
    </header>
    <div class="story__body">
      <div class="story__stage">
        <div class="demo demo--story" data-story-stage>
          <div class="story__viewport" data-story-viewport><div class="story__zoom">${svg.svg}</div></div>
          <div class="story__cards">${storyCards(ctx, s.cards || {})}</div>
        </div>
      </div>
      <ol class="story__steps" role="list">
        ${s.chapters.map((c, i) => {
          const value = c.number !== undefined
            ? html`<span class="chapter__num"><span data-count-to="${c.number}" data-count-from="${c.from ?? 0}">${c.number}</span>${c.suffix ?? ''}</span>`
            : html`<span class="chapter__num chapter__num--word">${t(c.text_value)}</span>`;
          return html`<li class="chapter" data-chapter="${i}" data-focus="${(c.focus || []).join(' ')}" data-light="${(c.light || []).join(' ')}" data-card="${c.card ?? ''}">
          <p class="chapter__value">${value}${c.unit ? html`<span class="chapter__unit">${t(c.unit)}</span>` : ''}</p>
          <h3 class="chapter__title">${t(c.title)}</h3>
          <p class="chapter__text">${t(c.text)}</p>
        </li>`;
        })}
      </ol>
    </div>
    ${s.try ? html`<div class="story__try">
      <header class="story__try-head">
        <h3 class="story__try-title">${t(s.try.title)}</h3>
        <p class="story__try-text">${t(s.try.text)}</p>
      </header>
      ${demo(ctx, { level: 4 })}
    </div>` : demo(ctx)}
  </div>
</section>`;
}

function ticker(ctx) {
  const { t } = ctx;
  const tk = ctx.content.home.ticker;
  if (!tk?.items?.length) return '';
  const list = (hidden) => html`<ul class="ticker__list"${raw(hidden ? ' aria-hidden="true"' : '')}>${tk.items.map(
    (item) => html`<li class="ticker__item">${(t(item) || []).map(
      (step, i, all) => html`<span class="ticker__step${i === 0 ? ' ticker__step--start' : ''}${i === all.length - 1 ? ' ticker__step--end' : ''}">${step}</span>${i < all.length - 1 ? raw('<span class="ticker__arrow" aria-hidden="true">→</span>') : ''}`
    )}</li>`
  )}</ul>`;
  return html`<section class="ticker" aria-label="${t(tk.label)}" data-ticker>
  <div class="ticker__bar">
    <p class="ticker__label">${t(tk.label)}</p>
    <div class="ticker__viewport"><div class="ticker__track">${list(false)}${list(true)}</div></div>
    <button class="ticker__toggle" type="button" data-ticker-toggle data-aria-pause="${t(tk.pause)}" data-aria-play="${t(tk.play)}" aria-label="${t(tk.pause)}"><span class="ticker__toggle-icon" aria-hidden="true"></span></button>
  </div>
</section>`;
}

/** Mini flujo de cada servicio: tres luces conectadas que se encienden en orden. */
function serviceFlow(ctx, flow) {
  const { t } = ctx;
  return html`<ol class="sflow" role="list">${(flow || []).map(
    (step, i) => html`<li class="sflow__step" style="--i:${i}"><span class="sflow__lamp">${icon(step.icon, { size: 22 })}</span><span class="sflow__label">${t(step.label)}</span></li>`
  )}</ol>`;
}

function services(ctx) {
  const { t, ui, content } = ctx;
  const s = content.home.services;
  const items = content.services;
  return html`<section class="section section--services" id="${ui.sections.services}" aria-labelledby="services-title" data-wire-stop>
  <div class="container">
    <header class="section__head">
      <h2 class="section__title" id="services-title">${t(s.title)}</h2>
      <p class="section__lead">${t(s.lead)}</p>
    </header>
    <div class="svc" data-svc>
      <div class="svc__tabs" role="tablist" aria-label="${t(s.title)}" aria-orientation="vertical">
        ${items.map(
          (item, i) => html`<button class="svc__tab" type="button" role="tab" id="svc-tab-${item.id}" aria-controls="svc-panel-${item.id}" aria-selected="${i === 0 ? 'true' : 'false'}" tabindex="${i === 0 ? '0' : '-1'}" data-tone="${item.tone ?? 'signal'}">
          ${pilot(item.icon)}<span class="svc__tab-title">${t(item.title)}</span>
        </button>`
        )}
      </div>
      <div class="svc__panels">
        ${items.map(
          (item, i) => html`<article class="svc__panel" role="tabpanel" id="svc-panel-${item.id}" aria-labelledby="svc-tab-${item.id}" data-tone="${item.tone ?? 'signal'}"${raw(i === 0 ? '' : ' hidden')}>
          <div class="svc__glow" aria-hidden="true"></div>
          <h3 class="svc__title">${t(item.title)}</h3>
          <p class="svc__desc">${t(item.description)}</p>
          ${serviceFlow(ctx, item.flow)}
          <div class="svc__bottom">
            <div>
              <p class="svc__label">${ui.common.examples}</p>
              <ul class="svc__examples">${(t(item.examples) || []).map((ex) => html`<li>${ex}</li>`)}</ul>
            </div>
            <div class="svc__tools">${tagList(t(item.tools))}</div>
          </div>
        </article>`
        )}
      </div>
    </div>
  </div>
</section>`;
}

function compare(ctx) {
  const { t, content } = ctx;
  const c = content.home.compare;
  if (!c) return '';
  const cols = t(c.columns) || [];
  return html`<section class="section section--compare" aria-labelledby="compare-title" data-wire-stop>
  <div class="container">
    <header class="section__head">
      <h2 class="section__title" id="compare-title">${t(c.title)}</h2>
      <p class="section__lead">${t(c.lead)}</p>
    </header>
    <table class="compare">
      <thead><tr>${cols.map((col, i) => html`<th scope="col" class="${i === 2 ? 'compare__auto' : i === 1 ? 'compare__manual' : ''}">${i === 2 ? html`${lamp('ok')}${col}` : col}</th>`)}</tr></thead>
      <tbody>${c.rows.map((row, r) => {
        const cells = t(row) || [];
        return html`<tr style="--r:${r}"><th scope="row">${cells[0]}</th><td class="compare__manual" data-label="${cols[1] ?? ''}">${cells[1]}</td><td class="compare__auto" data-label="${cols[2] ?? ''}">${cells[2]}</td></tr>`;
      })}</tbody>
    </table>
  </div>
</section>`;
}

function projects(ctx) {
  const { t, ui, content, lang } = ctx;
  const s = content.home.projects;
  return html`<section class="section section--projects" id="${ui.sections.projects}" aria-labelledby="projects-title" data-wire-stop>
  <div class="container">
    <header class="section__head">
      <h2 class="section__title" id="projects-title">${t(s.title)}</h2>
      <p class="section__lead">${t(s.lead)}</p>
    </header>
    <div class="projects">
      ${content.projects.map((p, i) => {
        const href = ctx.url(ctx.paths.project(lang, p));
        // Tarjeta con imagen (por ejemplo, la portada del video) o con la miniatura animada del proyecto.
        const image = p.card?.image ? t(p.card.image) : '';
        const video = projectVideo(p);
        const videoHref = video && p.card?.video ? `${href}#${t(p.card.video)}` : '';
        const kind = image ? 'image' : p.cover ?? 'diagram';
        const visual = image
          ? html`<a class="project__visual project__visual--image" href="${videoHref || href}" tabindex="-1" aria-hidden="true"><img src="${ctx.url(`assets/img/${image}`)}" alt=""${raw(p.card.width ? ` width="${Number(p.card.width)}" height="${Number(p.card.height)}"` : '')} loading="lazy" decoding="async">${videoHref && t(video.duration) ? html`<span class="project__badge">${icon('play', { size: 14 })}<span>${fmt(ui.video.badge, { duration: t(video.duration) })}</span></span>` : ''}</a>`
          : html`<a class="project__visual sheet" href="${href}" tabindex="-1" aria-hidden="true" style="view-transition-name: pv-${p.id}">${projectCover(ctx, p, `mini-${p.id}`)}</a>`;
        return html`<article class="${cx('project', `project--${kind}`, p.status === 'completed' && 'project--completed')}">
        ${visual}
        <div class="project__body">
          <p class="project__meta"><span class="project__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${statusPill(ctx, p.status)}<span>${t(p.type)}, ${p.year}</span></p>
          <h3 class="project__title" style="view-transition-name: pt-${p.id}"><a href="${href}">${t(p.title)}</a></h3>
          ${p.company ? html`<p class="project__company">${p.company.name} <span>(${t(p.company.note)})</span>${p.category ? html`<span class="project__category">${t(p.category)}</span>` : ''}</p>` : ''}
          <p class="project__summary">${t(p.summary)}</p>
          ${tagList(projectStack(ctx, p))}
          <div class="project__actions">
            ${button(href, ui.common.viewCaseStudy, { variant: 'secondary' })}
            ${videoHref ? button(videoHref, ui.common.watchVideo, { variant: 'text', iconName: 'play' }) : ''}
          </div>
        </div>
      </article>`;
      })}
    </div>
  </div>
</section>`;
}

function processSection(ctx) {
  const { t, ui, content } = ctx;
  const s = content.home.process;
  return html`<section class="section section--process" id="${ui.sections.process}" aria-labelledby="process-title" data-wire-stop>
  <div class="container">
    <header class="section__head">
      <h2 class="section__title" id="process-title">${t(s.title)}</h2>
      <p class="section__lead">${t(s.lead)}</p>
    </header>
    <ol class="process" role="list">
      ${s.steps.map(
        (step, i) => html`<li class="process__step" style="--s:${i}">
        <span class="process__num" aria-hidden="true">${i + 1}</span>
        <h3 class="process__title">${t(step.title)}</h3>
        <p class="process__text">${t(step.text)}</p>
      </li>`
      )}
    </ol>
  </div>
</section>`;
}

function about(ctx) {
  const { t, ui, content, site } = ctx;
  const s = content.home.about;
  return html`<section class="section section--about" id="${ui.sections.about}" aria-labelledby="about-title" data-wire-stop>
  <div class="container about">
    <div class="about__text">
      <h2 class="section__title" id="about-title">${t(s.title)}</h2>
      <div class="prose">${paragraphs(t(s.paragraphs))}</div>
    </div>
    <div class="about__side">
      ${site.person.photo ? html`<img class="about__photo" src="${ctx.url(`assets/img/${site.person.photo}`)}" alt="${site.person.name}" width="480" height="560" loading="lazy" decoding="async">` : ''}
      ${titleBlock(
        s.facts.map((f) => ({ label: t(f.label), value: t(f.value) })),
        'about__facts'
      )}
    </div>
  </div>
</section>`;
}

function contact(ctx) {
  const { t, ui, content } = ctx;
  const s = content.home.contact;
  const channels = channelList(ctx);
  return html`<section class="section section--contact" id="${ui.sections.contact}" aria-labelledby="contact-title" data-wire-stop>
  <div class="container contact">
    <div class="contact__intro">
      <h2 class="section__title" id="contact-title">${t(s.title)}</h2>
      <p class="section__lead">${t(s.lead)}</p>
      ${channels ? html`<h3 class="contact__subtitle">${t(s.channelsTitle)}</h3>${channels}` : ''}
    </div>
    <div class="contact__form sheet">${contactForm(ctx)}</div>
  </div>
</section>`;
}

export function homePage(ctx) {
  const { t, content } = ctx;
  const title = t(content.home.seo.title);
  const description = t(content.home.seo.description);
  const pageAbs = ctx.abs(ctx.page.path);
  const body = html`${hero(ctx)}
${ticker(ctx)}
${story(ctx)}
<div class="wired" data-wire>
  <div class="wire" aria-hidden="true"><div class="wire__track"></div><div class="wire__fill" data-wire-fill></div><div class="wire__head" data-wire-head></div></div>
${compare(ctx)}
${services(ctx)}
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
