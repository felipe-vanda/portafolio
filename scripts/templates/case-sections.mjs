// Secciones de caso de estudio para proyectos con CRM y prospectos (leads).
// Cada una se alimenta del JSON del proyecto, así se pueden actualizar sin tocar el diseño.
import { html, raw, inline, cx } from '../lib/html.mjs';
import { icon, iconPaths } from '../lib/icons.mjs';
import { fmt } from '../lib/i18n.mjs';
import { highlightJson } from './components.mjs';

/** Aviso fijo en toda visualización que no muestra datos reales. */
export function simBadge(ctx) {
  return html`<p class="sim-badge"><span class="sim-badge__dot" aria-hidden="true"></span>${ctx.ui.common.simulationNote}</p>`;
}

/** Indicador de estado discreto: un punto que late y el texto del estado. */
export function statusPill(ctx, status) {
  const label = ctx.ui.status?.[status] ?? ctx.ui.roadmap?.[status] ?? status;
  return html`<span class="status-pill" data-status="${status}"><span class="status-pill__dot" aria-hidden="true"></span>${label}</span>`;
}

/**
 * Portada animada del proyecto de leads: consultas que entran por tres canales,
 * pasan por el puntaje y terminan clasificadas como Hot, Warm o Cold.
 * Usa animación SVG (sin JavaScript); el script la pausa con "reducir movimiento".
 */
export function leadsCover({ uid = 'leads' } = {}) {
  const sources = [
    'M18 46 C70 46 96 100 150 100',
    'M18 100 L150 100',
    'M18 154 C70 154 96 100 150 100',
  ];
  const outs = [
    { d: 'C236 100 250 44 300 44 L318 44', color: '#ff7a45', label: 'Hot', y: 44 },
    { d: 'L318 100', color: '#ffb43a', label: 'Warm', y: 100 },
    { d: 'C236 100 250 156 300 156 L318 156', color: '#4da3ff', label: 'Cold', y: 156 },
  ];
  const route = [
    [0, 0], [1, 1], [2, 2], [1, 0], [0, 1], [2, 0],
  ];
  const dots = route
    .map(([s, o], i) => {
      const path = `${sources[s]} L190 100 ${outs[o].d}`;
      const begin = (i * 0.62).toFixed(2);
      return `<circle class="lc-dot" r="6" fill="#c5d0db" opacity="0"><animateMotion dur="3.6s" begin="${begin}s" repeatCount="indefinite" path="${path}" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.45 0 0.35 1"/><animate attributeName="fill" dur="3.6s" begin="${begin}s" repeatCount="indefinite" values="#c5d0db;#c5d0db;${outs[o].color};${outs[o].color}" keyTimes="0;0.5;0.58;1"/><animate attributeName="opacity" dur="3.6s" begin="${begin}s" repeatCount="indefinite" values="0;1;1;0" keyTimes="0;0.06;0.9;1"/></circle>`;
    })
    .join('');
  const lines = [...sources.map((d) => `<path class="lc-line" d="${d}"/>`), ...outs.map((o) => `<path class="lc-line" d="M190 100 ${o.d}"/>`)].join('');
  const buckets = outs
    .map((o) => `<g class="lc-bucket"><rect x="300" y="${o.y - 15}" width="52" height="30" rx="15" fill="none" stroke="${o.color}"/><text x="326" y="${o.y + 4.5}" text-anchor="middle" fill="${o.color}">${o.label}</text></g>`)
    .join('');
  const srcDots = [46, 100, 154].map((y) => `<circle class="lc-src" cx="18" cy="${y}" r="5"/>`).join('');
  return raw(`<svg class="leads-cover" id="${uid}" viewBox="0 0 360 200" width="360" height="200" aria-hidden="true" focusable="false">
<g class="lc-lines">${lines}</g>${srcDots}<g class="lc-dots">${dots}</g>
<g class="lc-gate"><rect x="150" y="80" width="40" height="40" rx="11"/><g class="lc-icon" transform="translate(158 88)" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${iconPaths('gauge')}</g></g>
${buckets}</svg>`);
}

const TEMPS = ['hot', 'warm', 'cold'];

export const CASE_SECTIONS = {
  /** Flujo de prospectos: cada consulta pasa por los controles hasta el CRM. */
  leadflow(ctx, s) {
    const { t, ui } = ctx;
    const labels = s.labels ?? {};
    const outcomeText = (lead) => {
      if (lead.outcome === 'rejected') return `${t(labels.rejected)}: ${t(lead.reason)}`;
      if (lead.outcome === 'merged') return t(labels.merged);
      return lead.outcome.charAt(0).toUpperCase() + lead.outcome.slice(1);
    };
    const stopAt = { rejected: 'validate', merged: 'dedupe' };
    const totals = Object.fromEntries(TEMPS.map((k) => [k, s.leads.filter((l) => l.outcome === k).length]));
    return html`${s.intro ? html`<p class="case-section__intro">${t(s.intro)}</p>` : ''}
    <div class="leadflow" data-leadflow data-labels="${JSON.stringify({ rejected: t(labels.rejected), merged: t(labels.merged) })}">
      <div class="viz-bar">${simBadge(ctx)}<button class="viz-pause" type="button" data-viz-pause data-aria-pause="${ui.common.pauseSim}" data-aria-play="${ui.common.playSim}" aria-label="${ui.common.pauseSim}"><span class="viz-pause__icon" aria-hidden="true"></span></button></div>
      <div class="leadflow__board" data-leadflow-board>
        <ol class="leadflow__stages" role="list">${s.stages.map(
          (st, i) => html`<li class="leadflow__stage" data-stage="${st.id}" style="--i:${i}"><span class="leadflow__gate">${icon(st.icon, { size: 20 })}</span><span class="leadflow__label">${t(st.label)}</span></li>`
        )}</ol>
        <div class="leadflow__lane" data-leadflow-lane aria-hidden="true">${s.leads.map(
          (lead) => html`<div class="lead-chip" data-lead data-outcome="${lead.outcome}" data-stop="${stopAt[lead.outcome] ?? ''}" data-reason="${t(lead.reason) ?? ''}">
            <span class="lead-chip__icon">${icon(lead.icon ?? 'user', { size: 14 })}</span>
            <span class="lead-chip__text"><span class="lead-chip__name">${lead.name}</span><span class="lead-chip__channel">${t(lead.channel)}</span></span>
            <span class="lead-chip__tag" data-tag></span>
          </div>`
        )}</div>
        <p class="leadflow__foot" aria-hidden="true"><span>${t(labels.crm)}</span>${TEMPS.map((k) => html`<span class="temp temp--${k}">${k.charAt(0).toUpperCase() + k.slice(1)} <b data-count="${k}">${totals[k]}</b></span>`)}</p>
      </div>
      <details class="viz-text">
        <summary>${ui.common.simulationText}</summary>
        <ul>${s.leads.map((lead) => html`<li><strong>${lead.name}</strong> (${t(lead.channel)}): ${outcomeText(lead)}</li>`)}</ul>
      </details>
    </div>`;
  },

  /** Simulador de puntaje: presupuesto, urgencia e interés dan Hot, Warm o Cold. */
  scoring(ctx, s, project) {
    const { t } = ctx;
    const hot = s.thresholds?.hot ?? 70;
    const warm = s.thresholds?.warm ?? 40;
    const scoreOf = (values) =>
      Math.round(s.criteria.reduce((sum, c, i) => sum + (c.weight * values[i]) / ((t(c.levels) || []).length - 1 || 1), 0));
    const defaults = s.criteria.map((c) => c.default ?? 0);
    const score = scoreOf(defaults);
    const cls = score >= hot ? 'hot' : score >= warm ? 'warm' : 'cold';
    const uid = `${project.id}-score`;
    // Arco del medidor (media circunferencia de radio 80)
    const arc = 'M20 100 A80 80 0 0 1 180 100';
    return html`${s.intro ? html`<p class="case-section__intro">${t(s.intro)}</p>` : ''}
    <div class="scoring" data-scoring data-hot="${hot}" data-warm="${warm}" data-classes="${JSON.stringify(Object.fromEntries(TEMPS.map((k) => [k, { label: s.classes[k].label, text: t(s.classes[k].text) }])))}">
      <div class="scoring__controls">
        ${s.criteria.map((c, i) => {
          const levels = t(c.levels) || [];
          const id = `${uid}-${c.id}`;
          return html`<div class="scoring__field">
            <div class="scoring__row"><label for="${id}">${t(c.label)}</label><span class="scoring__weight">${c.weight} %</span></div>
            <input class="scoring__range" type="range" id="${id}" min="0" max="${levels.length - 1}" step="1" value="${defaults[i]}" data-weight="${c.weight}" data-levels="${JSON.stringify(levels)}" aria-valuetext="${levels[defaults[i]]}" style="--p:${(defaults[i] / (levels.length - 1)) * 100}%">
            <output class="scoring__level" for="${id}" data-level>${levels[defaults[i]]}</output>
          </div>`;
        })}
        <p class="scoring__note">${t(s.note)}</p>
      </div>
      <div class="scoring__result" data-tone="${cls}">
        <svg class="gauge" viewBox="0 0 200 116" aria-hidden="true" focusable="false">
          <path class="gauge__track" d="${arc}" pathLength="100"/>
          <path class="gauge__zone gauge__zone--cold" d="${arc}" pathLength="100" stroke-dasharray="${warm - 1} 200"/>
          <path class="gauge__zone gauge__zone--warm" d="${arc}" pathLength="100" stroke-dasharray="0 ${warm} ${hot - warm - 1} 200"/>
          <path class="gauge__zone gauge__zone--hot" d="${arc}" pathLength="100" stroke-dasharray="0 ${hot} ${100 - hot} 200"/>
          <path class="gauge__fill" d="${arc}" pathLength="100" stroke-dasharray="${score} 200" data-gauge-fill/>
          <g class="gauge__needle" style="--a:${(score / 100) * 180 - 90}deg" data-gauge-needle><line x1="100" y1="100" x2="100" y2="34"/><circle cx="100" cy="100" r="6"/></g>
        </svg>
        <p class="scoring__score" aria-live="polite"><span class="sr-only">${t(s.scoreLabel)}: </span><span data-score>${score}</span><span class="scoring__max" aria-hidden="true">/100</span><span class="sr-only">, </span><span class="scoring__class temp temp--${cls}" data-class>${s.classes[cls].label}</span></p>
        <p class="scoring__action" data-action>${t(s.classes[cls].text)}</p>
      </div>
      <ul class="scoring__legend" role="list">${TEMPS.map(
        (k) => html`<li class="scoring__legend-item" data-temp="${k}"><span class="temp temp--${k}">${s.classes[k].label}</span><span class="scoring__range-text">${k === 'hot' ? `${hot}–100` : k === 'warm' ? `${warm}–${hot - 1}` : `0–${warm - 1}`}</span><span>${t(s.classes[k].text)}</span></li>`
      )}</ul>
    </div>`;
  },

  /** Pipeline del CRM simulado: los negocios avanzan solos y cada acción queda registrada. */
  pipeline(ctx, s) {
    const { t, ui } = ctx;
    const tempLabel = (k) => k.charAt(0).toUpperCase() + k.slice(1);
    const events = s.events.map((e) => ({ deal: e.deal, to: e.to, log: t(e.log) }));
    // Estado final: se aplican los eventos en orden, igual que en la simulación
    const lists = s.stages.map((_, i) => s.deals.filter((d) => d.stage === i).map((d) => d.id));
    for (const e of s.events) {
      for (const l of lists) {
        const k = l.indexOf(e.deal);
        if (k >= 0) l.splice(k, 1);
      }
      lists[e.to]?.unshift(e.deal);
    }
    const byId = Object.fromEntries(s.deals.map((d, i) => [d.id, { ...d, i }]));
    return html`${s.intro ? html`<p class="case-section__intro">${t(s.intro)}</p>` : ''}
    <div class="pipeline" data-pipeline data-events="${JSON.stringify(events)}">
      <div class="viz-bar">${simBadge(ctx)}<button class="viz-pause" type="button" data-viz-pause data-aria-pause="${ui.common.pauseSim}" data-aria-play="${ui.common.playSim}" aria-label="${ui.common.pauseSim}"><span class="viz-pause__icon" aria-hidden="true"></span></button></div>
      <div class="pipeline__wrap">
        <div class="pipeline__board" data-pipeline-board>
          ${s.stages.map(
            (st, i) => html`<section class="pipeline__col" data-col="${i}" aria-label="${t(st.label)}">
            <header class="pipeline__head"><span>${t(st.label)}</span><span class="pipeline__count" data-count>${lists[i].length}</span></header>
            <ul class="pipeline__list" role="list" data-list>${lists[i]
              .map((id) => byId[id])
              .map(
                (d) => html`<li class="deal" data-deal="${d.id}" data-temp="${d.temp}" data-home="${d.stage}" data-i="${d.i}">
                <p class="deal__name">${d.name}</p>
                <p class="deal__prop">${icon('home', { size: 13 })}<span>${t(d.property)}</span></p>
                <p class="deal__foot"><span class="deal__budget">${d.budget}</span><span class="temp temp--${d.temp}">${tempLabel(d.temp)}</span></p>
              </li>`
              )}</ul>
          </section>`
          )}
        </div>
        <aside class="pipeline__log" aria-label="${t(s.logTitle)}">
          <p class="pipeline__log-title">${icon('bolt', { size: 15 })}<span>${t(s.logTitle)}</span></p>
          <ol class="pipeline__feed" role="list" data-feed>${events
            .slice()
            .reverse()
            .map((e, i) => html`<li class="feed-item"><span class="feed-item__time">${`09:${String(14 + (events.length - 1 - i) * 3).padStart(2, '0')}`}</span><span>${e.log}</span></li>`)}</ol>
        </aside>
      </div>
    </div>`;
  },

  /** Secuencia de seguimiento: con y sin respuesta del cliente. */
  sequence(ctx, s) {
    const { t } = ctx;
    const L = s.labels ?? {};
    const replyDay = s.replyDay ?? 5;
    const chosen = s.intents.find((i) => i.id === s.chosenIntent) ?? s.intents[0];
    const lastDay = s.steps.at(-1)?.day ?? 0;
    return html`${s.intro ? html`<p class="case-section__intro">${t(s.intro)}</p>` : ''}
    <div class="sequence is-reply" data-sequence data-reply-day="${replyDay}" data-chosen="${chosen.id}" data-stopped="${t(L.stopped)}">
      <div class="viz-bar">${simBadge(ctx)}
        <div class="seg-toggle" role="group" aria-label="${t(L.scenario)}">
          <button type="button" class="seg-toggle__btn" data-scenario="none" aria-pressed="false">${t(L.noReply)}</button>
          <button type="button" class="seg-toggle__btn" data-scenario="reply" aria-pressed="true">${t(L.withReply)}</button>
        </div>
      </div>
      <ol class="sequence__track" role="list">${s.steps.map((st, i) => {
        const stopped = st.day > replyDay;
        return html`<li class="${cx('seq-step', 'is-sent', stopped && 'is-stopped')}" data-day="${st.day}" style="--i:${i}">
          <p class="seq-step__day">${t(L.day)} ${st.day}</p>
          <span class="seq-step__node">${icon(st.icon, { size: 20 })}</span>
          <h3 class="seq-step__title">${t(st.title)}</h3>
          <p class="seq-step__text">${t(st.text)}</p>
          <p class="seq-step__state" data-state>${stopped ? t(L.stopped) : ''}</p>
        </li>`;
      })}</ol>
      ${L.ended ? html`<p class="sequence__end">${icon('stop', { size: 16 })}<span>${t(L.ended).replace('{day}', lastDay)}</span></p>` : ''}
      <div class="sequence__outcome">
        <div class="seq-reply" data-reply>
          <p class="seq-reply__label">${icon('chat', { size: 16 })}<span>${t(L.replied)} (${t(L.day)} ${replyDay})</span></p>
          <p class="seq-reply__text">${t(s.reply)}</p>
        </div>
        <div class="seq-ai" data-ai>
          <p class="seq-ai__label">${icon('sparkles', { size: 16 })}<span>${t(L.ai)}</span></p>
          <ul class="seq-ai__intents" role="list">${s.intents.map(
            (it) => html`<li class="${cx('seq-intent', it.id === chosen.id && 'is-chosen')}" data-intent="${it.id}">${t(it.label)}</li>`
          )}</ul>
          <p class="seq-ai__action" data-ai-action>${t(chosen.action)}</p>
        </div>
      </div>
    </div>`;
  },

  /** Tecnologías y para qué se usa cada una. */
  stack(ctx, s) {
    const { t } = ctx;
    return html`<ul class="stack" role="list">${s.items.map(
      (item, i) => html`<li class="stack__item" style="--i:${i}"><span class="stack__icon">${icon(item.icon, { size: 22 })}</span><span class="stack__name">${t(item.name)}</span><span class="stack__role">${t(item.role)}</span></li>`
    )}</ul>`;
  },

  /** Beneficios esperados (no medidos). */
  benefits(ctx, s) {
    const { t, ui } = ctx;
    return html`${s.intro ? html`<p class="case-section__intro">${t(s.intro)}</p>` : ''}
    <ul class="benefits" role="list">${s.items.map(
      (item) => html`<li class="benefit"><span class="benefit__icon">${icon(item.icon, { size: 22 })}</span><span class="benefit__tag">${ui.common.expected}</span><h3 class="benefit__title">${t(item.title)}</h3><p class="benefit__text">${t(item.text)}</p></li>`
    )}</ul>`;
  },

  /** Estado de cada función: planificada, en desarrollo o lista. */
  roadmap(ctx, s) {
    const { t, ui } = ctx;
    const items = s.items ?? [];
    const count = (st) => items.filter((i) => i.status === st).length;
    const allDone = items.length > 0 && count('done') === items.length;
    const summary = ((allDone && ui.roadmap?.summaryDone) || ui.roadmap?.summary || '')
      .replace('{done}', count('done'))
      .replace('{total}', items.length)
      .replace('{progress}', count('in-progress'));
    const pct = items.length ? (count('done') / items.length) * 100 : 0;
    const pctProgress = items.length ? (count('in-progress') / items.length) * 100 : 0;
    return html`${s.intro ? html`<p class="case-section__intro">${t(s.intro)}</p>` : ''}
    <div class="roadmap">
      <div class="roadmap__summary">
        <div class="roadmap__bar" aria-hidden="true"><span class="roadmap__bar-done" style="width:${pct}%"></span><span class="roadmap__bar-progress" style="width:${pctProgress}%"></span></div>
        <p>${summary}</p>
      </div>
      <ol class="roadmap__list" role="list">${items.map(
        (item) => html`<li class="roadmap__item" data-status="${item.status}">
          <span class="roadmap__wf">${item.workflow ? `${t(s.workflowLabel)} ${item.workflow}` : t(s.allLabel)}</span>
          <span class="roadmap__title">${t(item.title)}</span>
          ${statusPill(ctx, item.status)}
        </li>`
      )}</ol>
    </div>`;
  },

  /**
   * Capturas reales y documentación: muestran "en preparación" hasta que se agreguen.
   * Cada captura se amplía en la misma página (sin JavaScript, el enlace abre la imagen).
   * layout: "wide" (pantalla completa, ocupa dos columnas) o "top" (se recorta desde arriba).
   */
  gallery(ctx, s) {
    const { t, ui } = ctx;
    return html`${s.intro ? html`<p class="case-section__intro">${t(s.intro)}</p>` : ''}
    <div class="gallery" data-lightbox-close="${ui.gallery.close}">${(s.items ?? []).map((item) => {
      const caption = t(item.caption);
      if (!item.src)
        return html`<figure class="shot shot--soon"><div class="shot__frame"><span class="shot__icon">${icon('file', { size: 22 })}</span><span>${ui.common.screenshotSoon}</span></div><figcaption>${caption}</figcaption></figure>`;
      const src = ctx.url(item.src);
      const size = item.width && item.height ? raw(` width="${Number(item.width)}" height="${Number(item.height)}"`) : '';
      return html`<figure class="${cx('shot', item.layout && `shot--${item.layout}`)}"><a class="shot__frame" href="${src}" target="_blank" rel="noopener" data-lightbox aria-label="${fmt(ui.gallery.enlarge, { caption })}"><img src="${src}" alt="${t(item.alt)}" loading="lazy" decoding="async"${size}></a><figcaption>${caption}</figcaption></figure>`;
    })}</div>
    ${s.resources?.length
      ? html`<ul class="resources" role="list">${s.resources.map((r) =>
          r.url
            ? html`<li><a class="resource" href="${r.url}" target="_blank" rel="noopener">${icon('external', { size: 16 })}<span>${t(r.label)}</span></a></li>`
            : html`<li><span class="resource resource--soon">${icon('clock', { size: 16 })}<span>${t(r.label)}</span><span class="resource__soon">${ui.common.soon}</span></span></li>`
        )}</ul>`
      : ''}`;
  },
};

export const CASE_WIDE = new Set(['leadflow', 'scoring', 'pipeline', 'sequence', 'stack', 'benefits', 'roadmap', 'gallery']);
