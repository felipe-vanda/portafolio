// Motor de plantillas mínimo.
// html`...` escapa todo lo que se interpola, salvo lo que venga envuelto en raw().
// Así un texto con comillas, < o & nunca rompe la página ni inyecta código.

class SafeHtml {
  constructor(value) {
    this.value = value;
  }
  toString() {
    return this.value;
  }
}

export const raw = (value) => new SafeHtml(String(value ?? ''));

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);

function render(value) {
  if (value === null || value === undefined || value === false || value === true) return '';
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(render).join('');
  return esc(value);
}

export function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) out += render(values[i]) + strings[i + 1];
  return new SafeHtml(out);
}

export const toString = (value) => render(value);

const SAFE_URL = /^(https?:|mailto:|tel:|#|\/|\.\.?\/)/i;

/**
 * Formato en línea para los textos de contenido:
 * **negrita**, `código` y [texto del enlace](https://...).
 * Todo lo demás se escapa.
 */
export function inline(text) {
  const codes = [];
  let s = esc(text ?? '').replace(/`([^`]+)`/g, (m, code) => {
    codes.push(code);
    return `\u0000${codes.length - 1}\u0000`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, url) => {
    const href = SAFE_URL.test(url) ? url : '#';
    const external = /^https?:/i.test(url);
    return `<a href="${href}"${external ? ' rel="noopener" target="_blank"' : ''}>${label}</a>`;
  });
  s = s.replace(/\u0000(\d+)\u0000/g, (m, i) => `<code>${codes[Number(i)]}</code>`);
  return raw(s);
}

/** Une clases CSS ignorando valores vacíos. */
export const cx = (...names) => names.flat().filter(Boolean).join(' ');
