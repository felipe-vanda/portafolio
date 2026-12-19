// Página de caso de estudio (una por proyecto y por idioma).
import { html, inline, cx } from '../lib/html.mjs';
import { icon } from '../lib/icons.mjs';
import { layout } from './layout.mjs';
import { pilot, lamp, button, titleBlock, diagramFigure, codeBlock, videoCard, paragraphs } from './components.mjs';
import { projectJsonLd, jsonLdScript } from '../lib/seo.mjs';
import { renderDiagramSvg } from '../lib/diagram.mjs';
import { CASE_SECTIONS, CASE_WIDE, statusPill, leadsCover } from './case-sections.mjs';

const SECTION_RENDERERS = {
  text(ctx, s) {
    return html`<div class="prose">${paragraphs(ctx.t(s.body))}</div>`;
  },
  list(ctx, s) {
    return html`<ul class="checklist">${(ctx.t(s.items) || []).map((item) => html`<li>${inline(item)}</li>`)}</ul>`;
  },
  diagram(ctx, s, project) {
    const def = project.diagrams?.[s.diagram];
    if (!def) return '';
    return diagramFigure(ctx, def, { id: `${project.id}-${s.diagram}`, caption: ctx.t(s.caption), details: true, interactive: true });
  },
  modules(ctx, s) {
    return html`<ul class="modules" role="list">${s.items.map(
      (m) => html`<li class="module">
      ${pilot(m.icon)}
      <h3 class="module__title">${ctx.t(m.title)}</h3>
      <p class="module__text">${ctx.t(m.body)}</p>
      ${m.uses ? html`<p class="module__uses"><span>${ctx.ui.common.uses}:</span> ${ctx.t(m.uses)}</p>` : ''}
    </li>`
    )}</ul>`;
  },
  code(ctx, s) {
    // layout "pair": dos bloques lado a lado con la misma altura.
    return html`${s.intro ? html`<p class="case-section__intro">${ctx.t(s.intro)}</p>` : ''}
    <div class="${cx('code-group', s.layout === 'pair' && 'code-group--pair')}">${s.blocks.map((b) =>
      codeBlock(ctx, { label: ctx.t(b.label), language: b.language ?? 'text', code: ctx.t(b.code) })
    )}</div>`;
  },
  videos(ctx, s) {
    const items = s.items ?? [];
    return html`${s.intro ? html`<p class="case-section__intro">${ctx.t(s.intro)}</p>` : ''}
    <div class="${cx('videos', items.length === 1 && 'videos--single')}">${items.map((v) => videoCard(ctx, v))}</div>`;
  },
};

Object.assign(SECTION_RENDERERS, CASE_SECTIONS);
const WIDE = new Set(['diagram', 'modules', 'code', 'videos', ...CASE_WIDE]);

/** Herramientas del proyecto: una lista, o una lista por idioma. */
export function projectStack(ctx, project) {
  const stack = project.stack ?? [];
  return Array.isArray(stack) ? stack : ctx.t(stack) || [];
}

/** Miniatura del proyecto: un diagrama del propio proyecto o una portada animada. */
export function projectCover(ctx, project, uid) {
  if (project.cover === 'leads') return leadsCover({ uid });
  const def = project.diagrams?.[project.coverDiagram];
  return def ? renderDiagramSvg(def, { variant: 'mini', t: ctx.t, uid }).svg : '';
}

function section(ctx, s, project) {
  const render = SECTION_RENDERERS[s.type];
  if (!render) return '';
  const id = ctx.t(s.id) || s.type;
  return html`<section class="${cx('case-section', WIDE.has(s.type) && 'case-section--wide', `case-section--${s.type}`)}" id="${id}" aria-labelledby="${id}-title">
  <h2 class="case-section__title" id="${id}-title">${ctx.t(s.title)}</h2>
  <div class="case-section__content">${render(ctx, s, project)}</div>
</section>`;
}

/** Capítulo del inicio al que pertenece cada proyecto: define el color y la etiqueta de su página. */
const CHAPTERS = {
  ops: { number: '01', es: 'Operaciones', en: 'Operations' },
  crm: { number: '02', es: 'Ventas y CRM', en: 'Sales & CRM' },
  mkt: { number: '03', es: 'Marketing', en: 'Marketing' },
  adm: { number: '04', es: 'Administración', en: 'Administration' },
};

export function projectPage(ctx, project) {
  const { t, ui, lang, site, content } = ctx;
  const title = t(project.title);
  const homePath = ctx.paths.home(lang);
  const back = ctx.url(`${homePath}#${ui.sections.projects}`);
  const contactHref = ctx.url(`${homePath}#${ui.sections.contact}`);
  const state = project.status === 'completed' ? 'ok' : 'warn';
  const others = content.projects.filter((p) => p.id !== project.id);
  const pageAbs = ctx.abs(ctx.page.path);
  const homeAbs = ctx.abs(homePath);
  const cover = projectCover(ctx, project, `case-${project.id}`);
  const stack = projectStack(ctx, project);
  const facts = [
    ...(project.company ? [{ label: ui.common.company, value: html`<span class="case__company">${project.company.name}<span class="case__note">${t(project.company.note)}</span></span>` }] : []),
    ...(project.category ? [{ label: ui.common.category, value: t(project.category) }] : []),
    // Datos propios del proyecto (por ejemplo, cuántos workflows tiene o en qué entorno se probó).
    ...(project.facts ?? []).map((f) => ({ label: t(f.label), value: t(f.value) })),
    { label: ui.common.type, value: t(project.type) },
    { label: ui.common.status, value: statusPill(ctx, project.status) },
    { label: ui.common.year, value: project.year },
    { label: ui.common.author, value: site.person.name },
    { label: ui.common.tools, value: stack.join(', '), wide: true },
  ];
  const chapter = CHAPTERS[project.chapter];
  const eyebrow = [`${lang === 'en' ? 'Project' : 'Proyecto'} ${String(project.order).padStart(2, '0')}`, 'Demo', ...(project.company ? [t(project.company.note)] : [])].join(' · ');
  const body = html`<article class="case" data-chapter="${project.chapter ?? 'ops'}">
  <header class="case__head">
    <div class="container">
      <a class="back-link" href="${back}">${icon('arrowleft', { size: 18 })}<span>${ui.common.backToProjects}</span></a>
      <div class="case__intro">
        <div>
          ${chapter ? html`<p class="case__chapter"><a href="${ctx.url(`${homePath}#cap-${project.chapter}`)}"><span class="case__blob" aria-hidden="true"></span><b>${chapter.number}</b> ${chapter[lang] ?? chapter.es}</a></p>` : ''}
          <p class="case__eyebrow">${eyebrow}</p>
          <h1 class="case__title" style="view-transition-name: pt-${project.id}">${title}</h1>
          <p class="case__summary">${t(project.summary)}</p>
        </div>
        ${cover ? html`<div class="${`case__visual sheet case__visual--${project.cover ?? 'diagram'}`}" style="view-transition-name: pv-${project.id}" aria-hidden="true">${cover}</div>` : ''}
      </div>
      ${titleBlock(
        facts,
        facts.filter((f) => !f.wide).length % 3 === 0 ? 'case__titleblock case__titleblock--3' : 'case__titleblock'
      )}
    </div>
  </header>
  <div class="container case__body">
    ${(project.sections ?? []).map((s) => section(ctx, s, project))}
  </div>
  ${project.cta
    ? html`<aside class="case-cta">
    <div class="container case-cta__inner">
      <div>
        <h2 class="case-cta__title">${t(project.cta.title)}</h2>
        <p class="case-cta__text">${t(project.cta.text)}</p>
      </div>
      ${button(contactHref, t(project.cta.button), { variant: 'primary' })}
    </div>
  </aside>`
    : ''}
  ${others.length
    ? html`<nav class="container more-projects" aria-labelledby="more-projects-title">
    <h2 class="more-projects__title" id="more-projects-title">${ui.common.otherProjects}</h2>
    <ul>${others.map(
      (p) => html`<li><a href="${ctx.url(ctx.paths.project(lang, p))}"><span class="more-projects__name">${t(p.title)}</span><span class="more-projects__summary">${t(p.summary)}</span></a></li>`
    )}</ul>
  </nav>`
    : ''}
</article>`;
  return layout(ctx, {
    title: t(project.seo?.title) || `${title} | ${site.person.name}`,
    description: t(project.seo?.description) || t(project.summary),
    body,
    ogType: 'article',
    // Imagen para redes propia del proyecto (1200 × 630, en src/img/), o la general del sitio.
    ogImage: project.ogImage ? `assets/img/${t(project.ogImage)}` : `assets/img/og-${lang}.png`,
    jsonLd: jsonLdScript(projectJsonLd(ctx, { project, pageAbs, homeAbs, title })),
    bodyClass: 'page-case',
  });
}
