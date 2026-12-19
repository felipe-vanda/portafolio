// Piezas reutilizables de las páginas.
import { html, raw, esc, inline, cx } from '../lib/html.mjs';
import { icon } from '../lib/icons.mjs';
import { fmt } from '../lib/i18n.mjs';
import { renderDiagramSvg, diagramSteps, legendItems } from '../lib/diagram.mjs';

/** Indicador redondo con icono (misma familia visual que los nodos de los diagramas). */
export const pilot = (name, tone = 'default') =>
  html`<span class="${cx('pilot', tone !== 'default' && `pilot--${tone}`)}" aria-hidden="true">${icon(name, { size: 18 })}</span>`;

export const lamp = (state) => html`<span class="lamp lamp--${state}" aria-hidden="true"></span>`;

export function tagList(items, className = '') {
  const list = (items ?? []).filter(Boolean);
  if (!list.length) return '';
  return html`<ul class="${cx('tags', className)}">${list.map((item) => html`<li>${item}</li>`)}</ul>`;
}

export function button(href, label, { variant = 'primary', iconName, className, attrs = '' } = {}) {
  return html`<a class="${cx('btn', `btn--${variant}`, className)}" href="${href}"${raw(attrs ? ` ${attrs}` : '')}>${iconName ? icon(iconName, { size: 18 }) : ''}<span>${label}</span></a>`;
}

/** Bloque tipo "cajetín" de plano técnico: filas de etiqueta y valor. */
export function titleBlock(rows, className = '') {
  return html`<dl class="${cx('titleblock', className)}">${rows
    .filter((row) => row && row.value !== '' && row.value !== undefined && row.value !== null)
    .map(
      (row) =>
        html`<div class="${cx('titleblock__cell', row.wide && 'titleblock__cell--wide')}"><dt>${row.label}</dt><dd${raw(row.attrs ? ` ${row.attrs}` : '')}>${row.value}</dd></div>`
    )}</dl>`;
}

/** Ficha de un nodo: se muestra al tocarlo en un diagrama interactivo. */
function nodeCard(ctx, n) {
  const { t, ui } = ctx;
  const tone = n.tone ?? 'default';
  const kind = tone !== 'default' ? ui.diagram.kinds[tone] : ui.diagram.kinds[n.kind ?? 'process'];
  const data = t(n.data);
  return html`<template data-dg-card="${n.id}"><div class="${cx('dg-card', `dg-card--${tone}`, !data && 'dg-card--nodata')}">
  <div class="dg-card__head">${pilot(n.icon || 'flow', tone)}<div><p class="dg-card__kind">${kind}</p><h3 class="dg-card__title">${t(n.label)}</h3>${n.detail ? html`<p class="dg-card__detail">${t(n.detail)}</p>` : ''}</div></div>
  <div class="dg-card__body"><p class="dg-card__text">${t(n.info)}</p></div>
  ${data ? html`<div class="dg-card__data">${codeBlock(ctx, { label: ui.diagram.dataLabel, language: 'json', code: data })}</div>` : ''}
</div></template>`;
}

/** Diagrama completo: versión horizontal, versión vertical, leyenda y lectura en texto. */
export function diagramFigure(ctx, def, { id, caption, details = true, className = '', interactive = false }) {
  const { t, ui } = ctx;
  const uid = `dg-${id}`;
  const title = t(def.title);
  const description = t(def.description);
  const action = interactive ? ui.diagram.seeDetail : false;
  const h = renderDiagramSvg(def, { variant: 'horizontal', t, uid: `${uid}-h`, details, title, description, interactive: action });
  const v = renderDiagramSvg(def, { variant: 'vertical', t, uid: `${uid}-v`, details, title, description, interactive: action });
  const steps = diagramSteps(def, t, ui.diagram);
  const legend = legendItems(def);
  const hasInfo = interactive && def.nodes.some((n) => n.info);
  return html`<figure class="${cx('diagram', hasInfo && 'diagram--interactive', className)}" data-diagram="${id}"${raw(hasInfo ? ' data-dg-interactive' : '')}>
  <div class="sheet diagram__sheet">
    ${hasInfo ? html`<div class="diagram__tools"><button class="dg-run" type="button" data-dg-run data-text-run="${ui.diagram.run}" data-text-running="${ui.diagram.running}" data-text-again="${ui.diagram.runAgain}"><span class="dg-run__icon" aria-hidden="true"></span><span data-dg-run-text>${ui.diagram.run}</span></button></div>` : ''}
    <div class="diagram__view diagram__view--h" style="--w:${h.width}px">${h.svg}</div>
    <div class="diagram__view diagram__view--v" style="--w:${v.width}px">${v.svg}</div>
  </div>
  ${hasInfo
    ? html`<div class="dg-panel" data-dg-panel aria-live="polite">
    <p class="dg-panel__hint" data-dg-hint>${ui.diagram.hint}</p>
    <div class="dg-panel__slot" data-dg-slot hidden></div>
    <button class="dg-panel__close" type="button" data-dg-close aria-label="${ui.diagram.close}" hidden>${icon('close', { size: 18 })}</button>
    ${def.nodes.filter((n) => n.info).map((n) => nodeCard(ctx, n))}
  </div>`
    : ''}
  <figcaption class="diagram__caption">
    ${caption ? html`<p>${caption}</p>` : ''}
    <ul class="legend" aria-label="${ui.diagram.legend}">${legend.map(
      (item) => html`<li class="legend__item legend__item--${item}"><span class="legend__key" aria-hidden="true"></span>${ui.diagram[item]}</li>`
    )}</ul>
  </figcaption>
  <details class="diagram__text">
    <summary>${ui.diagram.asText}</summary>
    <ol>${steps.map(
      (s) =>
        html`<li class="${cx(s.tone !== 'default' && `is-${s.tone}`)}"><strong>${s.label}</strong>${s.detail ? ` (${s.detail})` : ''}. ${s.next}</li>`
    )}</ol>
  </details>
</figure>`;
}

// ---------- Código con resaltado simple de JSON ----------

const JSON_TOKEN = /"(?:\\.|[^"\\])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}[\],]/g;

export function highlightJson(code) {
  let out = '';
  let last = 0;
  for (const m of code.matchAll(JSON_TOKEN)) {
    out += esc(code.slice(last, m.index));
    const tok = m[0];
    let cls = 'p';
    if (tok.startsWith('"')) cls = m[1] ? 'k' : 's';
    else if (/^(true|false|null)$/.test(tok)) cls = 'b';
    else if (/^-?\d/.test(tok)) cls = 'n';
    if (cls === 'k') {
      const key = tok.slice(0, tok.length - m[1].length);
      out += `<span class="tok-k">${esc(key)}</span>${esc(m[1])}`;
    } else out += `<span class="tok-${cls}">${esc(tok)}</span>`;
    last = m.index + tok.length;
  }
  out += esc(code.slice(last));
  return raw(out);
}

export function codeBlock(ctx, { label, language, code }) {
  const body = language === 'json' ? highlightJson(code) : esc(code);
  return html`<div class="code">
  <div class="code__head"><span class="code__label">${label}</span><button class="code__copy" type="button" data-copy data-copied="${ctx.ui.common.copied}" data-failed="${ctx.ui.common.copyFailed}" aria-label="${ctx.ui.common.copy}: ${label}">${icon('copy', { size: 16 })}<span>${ctx.ui.common.copy}</span></button></div>
  <pre tabindex="0"><code class="language-${language}">${raw(body)}</code></pre>
</div>`;
}

// ---------- Videos ----------

const VIDEO_PROVIDERS = {
  youtube: {
    name: 'YouTube',
    embed: (id) => `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`,
    poster: (id) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`,
  },
  vimeo: {
    name: 'Vimeo',
    embed: (id) => `https://player.vimeo.com/video/${encodeURIComponent(id)}?autoplay=1&dnt=1`,
  },
  loom: {
    name: 'Loom',
    embed: (id) => `https://www.loom.com/embed/${encodeURIComponent(id)}`,
  },
};

export function videoCard(ctx, video) {
  const { t, ui } = ctx;
  const title = t(video.title);
  const description = t(video.description);
  const provider = VIDEO_PROVIDERS[video.provider];
  const isFile = video.provider === 'file' && video.src;
  const ready = isFile || (provider && video.id);
  let frame;
  if (!ready) {
    frame = html`<div class="video__frame video__frame--soon">
      <div class="video__placeholder">${pilot('play')}<p>${ui.video.soon}</p></div>
    </div>`;
  } else if (isFile) {
    // Video propio: se sirve desde el sitio, con portada, subtítulos y un botón de reproducción propio.
    const file = t(video.src);
    const src = ctx.url(`assets/videos/${file}`);
    const posterFile = t(video.poster);
    const poster = posterFile ? ctx.url(`assets/img/${posterFile}`) : '';
    const type = video.type ?? (/\.mp4$/i.test(file) ? 'video/mp4' : /\.webm$/i.test(file) ? 'video/webm' : '');
    const captions = t(video.captions);
    const size = video.width && video.height ? ` width="${Number(video.width)}" height="${Number(video.height)}"` : '';
    frame = html`<div class="video__frame video__frame--file">
      <video controls preload="none" playsinline${raw(size)}${raw(poster ? ` poster="${esc(poster)}"` : '')} data-video-file>
        <source src="${src}"${raw(type ? ` type="${esc(type)}"` : '')}>
        ${captions?.src ? html`<track kind="captions" src="${ctx.url(`assets/videos/${captions.src}`)}" srclang="${captions.srclang}" label="${captions.label}">` : ''}
      </video>
      <button class="video__play video__play--file" type="button" data-play-file aria-label="${fmt(ui.video.play, { title })}" hidden>
        <span class="video__button">${pilot('play')}</span>
        ${t(video.duration) ? html`<span class="video__time">${t(video.duration)}</span>` : ''}
      </button>
    </div>`;
  } else {
    const poster = video.poster ? ctx.url(`assets/img/${video.poster}`) : provider.poster?.(video.id) ?? '';
    frame = html`<div class="video__frame">
      <button class="video__play" type="button" data-embed="${provider.embed(video.id)}" data-title="${title}" aria-label="${fmt(ui.video.play, { title })}">
        ${poster ? html`<img src="${poster}" alt="" loading="lazy" decoding="async">` : ''}
        <span class="video__button">${pilot('play')}</span>
      </button>
    </div>`;
  }
  const meta = t(video.meta);
  return html`<article class="${cx('video', !ready && 'video--soon', isFile && 'video--file')}">
  ${frame}
  <h3 class="video__title">${title}</h3>
  ${description ? html`<p class="video__desc">${description}</p>` : ''}
  ${meta ? html`<p class="video__meta">${meta}</p>` : ''}
  ${ready && provider ? html`<p class="video__note">${fmt(ui.video.loadsFrom, { provider: provider.name })}</p>` : ''}
</article>`;
}

/** Primer video propio (archivo) de un proyecto: lo usan la tarjeta de inicio y los datos estructurados. */
export function projectVideo(project) {
  for (const s of project.sections ?? []) {
    if (s.type !== 'videos') continue;
    const video = (s.items ?? []).find((v) => v.provider === 'file' && v.src);
    if (video) return video;
  }
  return null;
}

// ---------- Contacto ----------

export function channelList(ctx) {
  const { site, ui } = ctx;
  const links = site.links ?? {};
  const clean = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  const items = [];
  if (site.person.email) {
    items.push({ icon: 'mail', name: ui.channels.email, value: site.person.email, href: `mailto:${site.person.email}` });
  }
  const profile = (key, iconName) => {
    if (links[key]) items.push({ icon: iconName, name: ui.channels[key], value: ui.channels.viewProfile || clean(links[key]), href: links[key], external: true });
  };
  profile('upwork', 'briefcase');
  profile('workana', 'briefcase');
  profile('linkedin', 'idcard');
  profile('github', 'branch');
  if (links.whatsappNumber) {
    const digits = String(links.whatsappNumber).replace(/\D/g, '');
    items.push({ icon: 'chat', name: ui.channels.whatsapp, value: `+${digits}`, href: `https://wa.me/${digits}`, external: true });
  }
  if (!items.length) return '';
  return html`<ul class="channels">${items.map(
    (item) => html`<li><a class="channels__link" href="${item.href}"${raw(item.external ? ' rel="noopener" target="_blank"' : '')}>${pilot(item.icon)}<span class="channels__text"><span class="channels__name">${item.name}</span><span class="channels__value">${item.value}</span></span></a></li>`
  )}</ul>`;
}

/** Resuelve qué servicio de formulario usar según la configuración. */
export function resolveForm(site) {
  const cfg = site.contactForm ?? {};
  const email = site.person?.email ?? '';
  const provider = String(cfg.provider ?? '').toLowerCase();
  if (provider === 'web3forms' && cfg.web3formsAccessKey)
    return { provider, endpoint: 'https://api.web3forms.com/submit', key: cfg.web3formsAccessKey, email };
  if (provider === 'formspree' && cfg.formspreeFormId)
    return { provider, endpoint: `https://formspree.io/f/${cfg.formspreeFormId}`, email };
  if (provider === 'n8n' && cfg.n8nWebhookUrl) return { provider, endpoint: cfg.n8nWebhookUrl, email };
  if (provider === 'netlify') return { provider, endpoint: '/', email };
  // Vista previa: el formulario se ve igual que en Netlify, pero no envía y lo explica.
  if (provider === 'preview') return { provider, endpoint: '/', email };
  if (email) return { provider: 'mailto', endpoint: `mailto:${email}`, email };
  return { provider: 'none', endpoint: '', email };
}

export function contactForm(ctx) {
  const { ui, t, content, site } = ctx;
  const f = ui.form;
  const form = resolveForm(site);
  const topics = content.services.map((s) => t(s.title));
  const fid = (name) => `f-${name}`;
  const hidden = [];
  if (form.provider === 'web3forms') {
    hidden.push(html`<input type="hidden" name="access_key" value="${form.key}">`);
    hidden.push(html`<input type="hidden" name="subject" value="${f.subject}">`);
    hidden.push(html`<input type="hidden" name="from_name" value="${site.person.name}">`);
  }
  const netlify = form.provider === 'netlify' || form.provider === 'preview';
  if (netlify) hidden.push(html`<input type="hidden" name="form-name" value="contacto">`);
  const action = form.provider === 'none' ? '' : form.endpoint;
  const netlifyAttrs = netlify ? ' name="contacto" data-netlify="true" netlify-honeypot="website"' : '';
  const submitLabel = form.provider === 'mailto' ? f.submitMailto : f.submit;
  return html`<form class="form" data-form data-provider="${form.provider}" data-email="${form.email}" data-key="${form.key ?? ''}" data-lang="${ctx.lang}"
  data-msg="${JSON.stringify({
    errName: f.errName,
    errEmail: f.errEmail,
    errMessage: f.errMessage,
    errSummary: f.errSummary,
    sending: f.sending,
    successTitle: f.successTitle,
    successText: f.successText,
    mailtoTitle: f.mailtoTitle,
    mailtoText: f.mailtoText,
    errorTitle: f.errorTitle,
    errorText: form.email ? fmt(f.errorTextEmail, { email: form.email }) : f.errorText,
    notConfigured: f.notConfigured,
    previewTitle: f.previewTitle,
    previewText: f.previewText,
    subject: f.subject,
    mailSubject: f.mailSubject,
  })}"
  ${raw(action ? `action="${esc(action)}" method="post"` : '')}${raw(netlifyAttrs)} novalidate>
  ${hidden}
  <div class="form__status" data-form-status role="status" aria-live="polite" tabindex="-1" hidden></div>
  <div class="form__row">
    <div class="field">
      <label for="${fid('name')}">${f.name}</label>
      <input id="${fid('name')}" name="name" type="text" autocomplete="name" required aria-describedby="${fid('name')}-err">
      <p class="field__error" id="${fid('name')}-err" hidden></p>
    </div>
    <div class="field">
      <label for="${fid('email')}">${f.email}</label>
      <input id="${fid('email')}" name="email" type="email" inputmode="email" autocomplete="email" required aria-describedby="${fid('email')}-err">
      <p class="field__error" id="${fid('email')}-err" hidden></p>
    </div>
  </div>
  <div class="form__row">
    <div class="field">
      <label for="${fid('company')}">${f.company} <span class="field__optional">(${f.optional})</span></label>
      <input id="${fid('company')}" name="company" type="text" autocomplete="organization">
    </div>
    <div class="field">
      <label for="${fid('topic')}">${f.topic}</label>
      <div class="select">
        <select id="${fid('topic')}" name="topic">
          <option value="">${f.topicPlaceholder}</option>
          ${topics.map((topic) => html`<option>${topic}</option>`)}
          <option>${f.topicOther}</option>
          <option>${f.topicUnsure}</option>
        </select>
      </div>
    </div>
  </div>
  <div class="field">
    <label for="${fid('message')}">${f.message}</label>
    <p class="field__hint" id="${fid('message')}-hint">${f.messageHint}</p>
    <textarea id="${fid('message')}" name="message" rows="6" required aria-describedby="${fid('message')}-hint ${fid('message')}-err"></textarea>
    <p class="field__error" id="${fid('message')}-err" hidden></p>
  </div>
  <div class="hp" aria-hidden="true">
    <label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label>
  </div>
  <div class="form__actions">
    <button class="btn btn--primary" type="submit" data-submit>${icon(form.provider === 'mailto' ? 'mail' : 'send', { size: 18 })}<span>${submitLabel}</span></button>
    <p class="form__privacy">${f.privacy}</p>
  </div>
  ${form.provider === 'none' ? html`<p class="form__notice">${f.notConfigured}</p>` : ''}
</form>`;
}

export const paragraphs = (list) => (list ?? []).map((p) => html`<p>${inline(p)}</p>`);
