// Motor de diagramas: convierte la descripción JSON de un flujo en un SVG.
//
// Cada nodo se ubica con dos números:
//   step: la posición a lo largo del flujo (0, 1, 2…)
//   lane: el carril; 0 es el camino principal y 1 el de las excepciones (errores, alertas, salidas extra)
// El mismo diagrama se dibuja en horizontal (pantallas anchas) y en vertical (celulares).
//
// Tipos de nodo (kind): trigger, process, decision, storage, output.
//   - "decision" se dibuja como rombo; el resto, como una luz piloto redonda.
// Tonos (tone): "warn" (alerta) y "fault" (error) pintan el nodo o la conexión con su color.

import { FIRA_WIDTHS } from './font-metrics.mjs';
import { esc, raw } from './html.mjs';
import { iconPaths, hasIcon } from './icons.mjs';

const TEXT = {
  label: { size: 14, weight: 500, lh: 17 },
  detail: { size: 12.5, weight: 400, lh: 15 },
  edge: { size: 12, weight: 500 },
};

const GEOMETRY = {
  horizontal: { r: 22, half: 18, stepGap: 160, laneGap: 136, labelW: 148, labelGap: 12, pad: 14, iconSize: 18 },
  vertical: { r: 20, half: 16.5, stepGap: 96, laneGap: 92, labelW: 112, labelGap: 10, pad: 8, iconSize: 16 },
  mini: { r: 14, half: 11.5, stepGap: 66, laneGap: 54, labelW: 0, labelGap: 0, pad: 10, iconSize: 12 },
};

const KINDS = ['trigger', 'process', 'decision', 'storage', 'output'];
const TONES = ['default', 'warn', 'fault'];

const r1 = (n) => Math.round(n * 10) / 10;

export function measure(text, style) {
  const table = FIRA_WIDTHS[style.weight] ?? FIRA_WIDTHS[400];
  let units = 0;
  for (const ch of String(text)) units += table[ch.codePointAt(0)] ?? 560;
  return (units / 1000) * style.size;
}

export function wrap(text, maxWidth, style, maxLines = 3) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (!current || measure(candidate, style) <= maxWidth) current = candidate;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1]} ${lines.slice(maxLines).join(' ')}`;
    return kept;
  }
  return lines;
}

/** Revisa que el diagrama esté bien armado. Devuelve una lista de errores legibles. */
export function validateDiagram(def, where, languages) {
  const errors = [];
  const ids = new Set();
  const positions = new Set();
  if (!Array.isArray(def?.nodes) || !def.nodes.length) return [`${where}: el diagrama no tiene nodos.`];
  for (const n of def.nodes) {
    if (!n.id) errors.push(`${where}: hay un nodo sin "id".`);
    if (ids.has(n.id)) errors.push(`${where}: el id de nodo "${n.id}" está repetido.`);
    ids.add(n.id);
    if (!Number.isInteger(n.step) || n.step < 0) errors.push(`${where}: el nodo "${n.id}" necesita "step" (0, 1, 2…).`);
    if (![0, 1].includes(n.lane ?? 0)) errors.push(`${where}: el nodo "${n.id}" tiene "lane" ${n.lane}; usa 0 o 1.`);
    const key = `${n.step}:${n.lane ?? 0}`;
    if (positions.has(key)) errors.push(`${where}: dos nodos ocupan el mismo lugar (step ${n.step}, lane ${n.lane ?? 0}).`);
    positions.add(key);
    if (n.kind && !KINDS.includes(n.kind)) errors.push(`${where}: el nodo "${n.id}" tiene kind "${n.kind}". Opciones: ${KINDS.join(', ')}.`);
    if (n.tone && !TONES.includes(n.tone)) errors.push(`${where}: el nodo "${n.id}" tiene tone "${n.tone}". Opciones: ${TONES.join(', ')}.`);
    if (n.icon && !hasIcon(n.icon)) errors.push(`${where}: el icono "${n.icon}" no existe (ver scripts/lib/icons.mjs).`);
    for (const lang of languages) {
      const label = typeof n.label === 'object' ? n.label?.[lang] : n.label;
      if (!label) errors.push(`${where}: al nodo "${n.id}" le falta "label" en "${lang}".`);
    }
  }
  for (const e of def.edges ?? []) {
    if (!ids.has(e.from)) errors.push(`${where}: la conexión sale de "${e.from}", que no existe.`);
    if (!ids.has(e.to)) errors.push(`${where}: la conexión llega a "${e.to}", que no existe.`);
    if (e.tone && !TONES.includes(e.tone)) errors.push(`${where}: la conexión ${e.from} → ${e.to} tiene tone "${e.tone}".`);
  }
  return errors;
}

function prepareNodes(def, variant, t, { details }) {
  const g = GEOMETRY[variant];
  return def.nodes.map((n, index) => {
    const lane = n.lane ?? 0;
    const showText = variant !== 'mini';
    const labelLines = showText ? wrap(t(n.label), g.labelW, TEXT.label, 3) : [];
    const detailLines = showText && details ? wrap(t(n.detail), g.labelW, TEXT.detail, 2) : [];
    const blockH =
      labelLines.length * TEXT.label.lh + (detailLines.length ? 3 + detailLines.length * TEXT.detail.lh : 0);
    const kind = n.kind ?? 'process';
    const ext = kind === 'decision' ? g.half * Math.SQRT2 : g.r;
    return { ...n, index, lane, kind, tone: n.tone ?? 'default', labelLines, detailLines, blockH, ext };
  });
}

function placeHorizontal(nodes, g) {
  const lane0 = nodes.filter((n) => n.lane === 0);
  const lane1 = nodes.filter((n) => n.lane === 1);
  const maxExt = Math.max(...nodes.map((n) => n.ext));
  const sideMargin = Math.max(g.labelW / 2, maxExt);
  const cy0 = g.pad + maxExt + Math.max(0, ...lane0.map((n) => (n.blockH ? n.blockH + g.labelGap : 0)));
  const cy1 = cy0 + g.laneGap;
  const maxStep = Math.max(...nodes.map((n) => n.step));
  for (const n of nodes) {
    n.cx = g.pad + sideMargin + n.step * g.stepGap;
    n.cy = n.lane === 0 ? cy0 : cy1;
  }
  const bottom = lane1.length
    ? Math.max(...lane1.map((n) => n.cy + maxExt + (n.blockH ? g.labelGap + n.blockH : 0)))
    : cy0 + maxExt + 18;
  return { width: g.pad * 2 + sideMargin * 2 + maxStep * g.stepGap, height: bottom + g.pad };
}

function placeVertical(nodes, g) {
  const hasLane1 = nodes.some((n) => n.lane === 1);
  const maxExt = Math.max(...nodes.map((n) => n.ext));
  const cx0 = g.pad + g.labelW + g.labelGap + maxExt;
  const cx1 = cx0 + g.laneGap;
  const reach = (n) => Math.max(n.ext, n.blockH / 2);
  const first = nodes.filter((n) => n.step === 0);
  const maxStep = Math.max(...nodes.map((n) => n.step));
  const last = nodes.filter((n) => n.step === maxStep);
  const top = g.pad + Math.max(...first.map(reach));
  for (const n of nodes) {
    n.cx = n.lane === 0 ? cx0 : cx1;
    n.cy = top + n.step * g.stepGap;
  }
  const width = hasLane1 ? cx1 + maxExt + g.labelGap + g.labelW + g.pad : cx0 + maxExt + 44 + g.pad;
  const height = top + maxStep * g.stepGap + Math.max(...last.map(reach)) + g.pad;
  return { width, height };
}

function placeMini(nodes, g) {
  const maxExt = Math.max(...nodes.map((n) => n.ext));
  const maxStep = Math.max(...nodes.map((n) => n.step));
  const hasLane1 = nodes.some((n) => n.lane === 1);
  for (const n of nodes) {
    n.cx = g.pad + maxExt + n.step * g.stepGap;
    n.cy = g.pad + maxExt + n.lane * g.laneGap;
  }
  return {
    width: g.pad * 2 + maxExt * 2 + maxStep * g.stepGap,
    height: g.pad * 2 + maxExt * 2 + (hasLane1 ? g.laneGap : 0),
  };
}

function edgeGeometry(a, b) {
  const dx = b.cx - a.cx;
  const dy = b.cy - a.cy;
  const arrow = 7;
  let sx, sy, ex, ey, dir;
  if (Math.abs(dx) >= Math.abs(dy)) {
    const s = Math.sign(dx) || 1;
    sx = a.cx + s * a.ext;
    sy = a.cy;
    ex = b.cx - s * b.ext;
    ey = b.cy;
    dir = s > 0 ? 'right' : 'left';
  } else {
    const s = Math.sign(dy) || 1;
    sx = a.cx;
    sy = a.cy + s * a.ext;
    ex = b.cx;
    ey = b.cy - s * b.ext;
    dir = s > 0 ? 'down' : 'up';
  }
  const back = arrow - 1;
  const lx = dir === 'right' ? ex - back : dir === 'left' ? ex + back : ex;
  const ly = dir === 'down' ? ey - back : dir === 'up' ? ey + back : ey;
  const horizontal = dir === 'right' || dir === 'left';
  let c1x = sx, c1y = sy, c2x = lx, c2y = ly;
  if (sx !== lx && sy !== ly) {
    if (horizontal) {
      const k = (lx - sx) / 2;
      c1x = sx + k;
      c2x = lx - k;
    } else {
      const k = (ly - sy) / 2;
      c1y = sy + k;
      c2y = ly - k;
    }
  }
  const straight = sx === lx || sy === ly;
  const d = straight
    ? `M${r1(sx)} ${r1(sy)}L${r1(lx)} ${r1(ly)}`
    : `M${r1(sx)} ${r1(sy)}C${r1(c1x)} ${r1(c1y)} ${r1(c2x)} ${r1(c2y)} ${r1(lx)} ${r1(ly)}`;
  const w = 4;
  const tip = [ex, ey];
  const base =
    dir === 'right'
      ? [[ex - arrow, ey - w], [ex - arrow, ey + w]]
      : dir === 'left'
        ? [[ex + arrow, ey - w], [ex + arrow, ey + w]]
        : dir === 'down'
          ? [[ex - w, ey - arrow], [ex + w, ey - arrow]]
          : [[ex - w, ey + arrow], [ex + w, ey + arrow]];
  const arrowD = `M${r1(tip[0])} ${r1(tip[1])}L${r1(base[0][0])} ${r1(base[0][1])}L${r1(base[1][0])} ${r1(base[1][1])}Z`;
  const mx = (sx + lx) / 2;
  const my = (sy + ly) / 2;
  const labelPos = horizontal ? { x: mx, y: my + 15, anchor: 'middle' } : { x: mx + 8, y: my + 4, anchor: 'start' };
  return {
    d,
    arrowD,
    labelPos,
    points: [sx, sy, c1x, c1y, c2x, c2y, ex, ey].map(r1).join(','),
  };
}

function nodeSvg(n, g, variant, interactive) {
  const scale = g.iconSize / 24;
  const iconOffset = -g.iconSize / 2;
  const glow = variant !== 'mini';
  const shape =
    n.kind === 'decision'
      ? (glow ? `<rect class="dg-halo2" x="${-g.half - 13}" y="${-g.half - 13}" width="${(g.half + 13) * 2}" height="${(g.half + 13) * 2}" rx="12" transform="rotate(45)"/>` : '') +
        `<rect class="dg-halo" x="${-g.half - 6}" y="${-g.half - 6}" width="${(g.half + 6) * 2}" height="${(g.half + 6) * 2}" rx="7" transform="rotate(45)"/>` +
        `<rect class="dg-lamp" x="${-g.half}" y="${-g.half}" width="${g.half * 2}" height="${g.half * 2}" rx="3.5" transform="rotate(45)"/>`
      : (glow ? `<circle class="dg-halo2" r="${g.r + 15}"/>` : '') +
        `<circle class="dg-halo" r="${g.r + 7}"/><circle class="dg-lamp" r="${g.r}"/>` +
        (n.kind === 'trigger' && variant !== 'mini' ? `<circle class="dg-ring" r="${g.r - 4}"/>` : '');
  const ico = n.icon
    ? `<g class="dg-icon" transform="translate(${iconOffset} ${iconOffset}) scale(${r1(scale * 1000) / 1000})">${iconPaths(n.icon)}</g>`
    : '';
  // Sin JavaScript el nodo no hace nada: el script le da foco, rol de botón y esta etiqueta al iniciar.
  const a11y = interactive ? ` data-dg-label="${esc(`${interactive.label(n)}: ${interactive.action}`)}"` : '';
  return `<g class="dg-node dg-node--${n.kind} dg-tone--${n.tone}" data-node="${esc(n.id)}" style="--i:${n.step}" transform="translate(${r1(n.cx)} ${r1(n.cy)})"${a11y}>${shape}${ico}</g>`;
}

function labelSvg(n, g, variant, alignExt) {
  if (!n.labelLines.length) return '';
  const L = TEXT.label;
  const D = TEXT.detail;
  const baseline = (style) => (style.lh + style.size * 0.69) / 2;
  let x, top, anchor;
  if (variant === 'horizontal') {
    x = n.cx;
    anchor = 'middle';
    top = n.lane === 0 ? n.cy - alignExt - g.labelGap - n.blockH : n.cy + alignExt + g.labelGap;
  } else {
    anchor = n.lane === 0 ? 'end' : 'start';
    x = n.lane === 0 ? n.cx - alignExt - g.labelGap : n.cx + alignExt + g.labelGap;
    top = n.cy - n.blockH / 2;
  }
  const spans = [];
  n.labelLines.forEach((line, i) => {
    spans.push(`<tspan x="${r1(x)}" y="${r1(top + i * L.lh + baseline(L))}">${esc(line)}</tspan>`);
  });
  const detailTop = top + n.labelLines.length * L.lh + 3;
  n.detailLines.forEach((line, i) => {
    spans.push(`<tspan class="dg-detail" x="${r1(x)}" y="${r1(detailTop + i * D.lh + baseline(D))}">${esc(line)}</tspan>`);
  });
  return `<text class="dg-label dg-tone--${n.tone}" data-label-for="${esc(n.id)}" text-anchor="${anchor}">${spans.join('')}</text>`;
}

/**
 * Dibuja un diagrama en una orientación.
 * opts: { variant: 'horizontal' | 'vertical' | 'mini', t, uid, details, title, description }
 */
export function renderDiagramSvg(def, opts) {
  const { variant = 'horizontal', t, uid, details = true } = opts;
  const g = GEOMETRY[variant];
  const nodes = prepareNodes(def, variant, t, { details });
  const size =
    variant === 'horizontal' ? placeHorizontal(nodes, g) : variant === 'vertical' ? placeVertical(nodes, g) : placeMini(nodes, g);
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const alignExt = Math.max(...nodes.map((n) => n.ext));

  const edges = (def.edges ?? [])
    .map((e) => {
      const a = byId[e.from];
      const b = byId[e.to];
      if (!a || !b) return '';
      const geo = edgeGeometry(a, b);
      const tone = e.tone ?? 'default';
      const dashed = tone !== 'default';
      const label = variant !== 'mini' && e.label ? t(e.label) : '';
      const labelSvgText = label
        ? `<text class="dg-edge-label" x="${r1(geo.labelPos.x)}" y="${r1(geo.labelPos.y)}" text-anchor="${geo.labelPos.anchor}">${esc(label)}</text>`
        : '';
      const extras = variant === 'mini' ? ['', ''] : [`<path class="dg-glow" d="${geo.d}" pathLength="1"/>`, `<path class="dg-pulse" d="${geo.d}"/>`];
      return (
        `<g class="dg-edge dg-tone--${tone}${dashed ? ' dg-edge--dashed' : ''}" data-edge="${esc(`${e.from}>${e.to}`)}" data-from="${esc(e.from)}" data-to="${esc(e.to)}" data-points="${geo.points}" style="--i:${a.step}">` +
        extras[0] +
        `<path class="dg-line" d="${geo.d}"${dashed ? '' : ' pathLength="1"'}/>` +
        extras[1] +
        `<path class="dg-arrow" d="${geo.arrowD}"/>${labelSvgText}</g>`
      );
    })
    .join('');

  const w = Math.ceil(size.width);
  const h = Math.ceil(size.height);
  const interactive = variant !== 'mini' && opts.interactive ? { label: (n) => t(n.label), action: opts.interactive } : null;
  const a11y =
    variant === 'mini'
      ? 'aria-hidden="true" focusable="false"'
      : `role="img" aria-labelledby="${uid}-t ${uid}-d"`;
  const titles =
    variant === 'mini'
      ? ''
      : `<title id="${uid}-t">${esc(opts.title ?? '')}</title><desc id="${uid}-d">${esc(opts.description ?? '')}</desc>`;

  const svg =
    `<svg class="dg dg--${variant}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" ${a11y} data-variant="${variant}">` +
    titles +
    `<g class="dg-edges">${edges}</g>` +
    `<g class="dg-nodes">${nodes.map((n) => nodeSvg(n, g, variant, interactive)).join('')}</g>` +
    (variant === 'mini' ? '' : `<g class="dg-labels">${nodes.map((n) => labelSvg(n, g, variant, alignExt)).join('')}</g>`) +
    `<g class="dg-tokens"></g></svg>`;
  return { svg: raw(svg), width: w, height: h };
}

/** Descripción en texto del flujo, para lectores de pantalla y para quien prefiera leerlo. */
export function diagramSteps(def, t, strings) {
  const nodes = [...def.nodes].sort((a, b) => a.step - b.step || (a.lane ?? 0) - (b.lane ?? 0));
  const byId = Object.fromEntries(def.nodes.map((n) => [n.id, n]));
  return nodes.map((n) => {
    const outs = (def.edges ?? []).filter((e) => e.from === n.id && byId[e.to]);
    const next = outs.map((e) => {
      const target = t(byId[e.to].label);
      const cond = e.label ? ` (${t(e.label)})` : '';
      return `${target}${cond}`;
    });
    return {
      id: n.id,
      label: t(n.label),
      detail: t(n.detail),
      tone: n.tone ?? 'default',
      next: next.length ? `${strings.next}: ${next.join(', ')}.` : strings.end,
    };
  });
}

/** Qué elementos de la leyenda corresponden a este diagrama. */
export function legendItems(def) {
  const kinds = new Set(def.nodes.map((n) => (n.kind === 'decision' ? 'decision' : 'step')));
  const tones = new Set((def.edges ?? []).map((e) => e.tone ?? 'default'));
  const items = [];
  if (kinds.has('step')) items.push('step');
  if (kinds.has('decision')) items.push('decision');
  items.push('flow');
  if (tones.has('warn')) items.push('warn');
  if (tones.has('fault')) items.push('fault');
  return items;
}
