import path from 'node:path';

/**
 * Devuelve el valor en el idioma pedido.
 * Acepta textos simples ("n8n"), objetos por idioma ({ "es": "...", "en": "..." })
 * y listas por idioma ({ "es": [...], "en": [...] }).
 * Si falta una traducción usa el idioma por defecto.
 */
export function createTranslator(lang, fallbackLang) {
  const t = (value) => {
    if (value === null || value === undefined) return '';
    if (typeof value === 'string' || typeof value === 'number') return value;
    if (Array.isArray(value)) return value;
    if (typeof value === 'object') {
      if (lang in value) return value[lang];
      if (fallbackLang in value) return value[fallbackLang];
    }
    return '';
  };
  return t;
}

/** Reemplaza {nombre} por valores: fmt("Hola {name}", { name: "Ana" }). */
export const fmt = (text, vars = {}) =>
  String(text ?? '').replace(/\{(\w+)\}/g, (m, key) => (key in vars ? String(vars[key]) : m));

export function slugFor(project, lang, site) {
  const slug = project.slug;
  if (typeof slug === 'string') return slug;
  return slug?.[lang] ?? slug?.[site.defaultLanguage] ?? project.id;
}

export const fileFor = (urlPath) => (urlPath.endsWith('/') || urlPath === '' ? `${urlPath}index.html` : urlPath);

/**
 * Calcula un enlace relativo entre dos rutas del sitio.
 * Los enlaces relativos funcionan igual en un dominio propio, en GitHub Pages
 * dentro de una subcarpeta (/repositorio/) o en el servidor local.
 */
export function relativeUrl(fromPath, toPath) {
  const [target, hash] = String(toPath).split('#');
  if (target === '') return hash !== undefined ? `#${hash}` : './';
  const fromDir = fromPath.endsWith('/') ? fromPath : path.posix.dirname(fromPath) + '/';
  const isDir = target.endsWith('/') || target === '';
  let rel = path.posix.relative(fromDir === './' ? '.' : fromDir, target || '.');
  if (isDir && rel !== '') rel += '/';
  if (rel === '') rel = './';
  return hash !== undefined ? `${rel === './' && hash ? '' : rel}#${hash}` : rel;
}

/** URL absoluta (para canonical, hreflang, sitemap y Open Graph). Requiere siteUrl. */
export function absoluteUrl(siteUrl, urlPath) {
  if (!siteUrl) return '';
  return new URL(urlPath, siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`).href;
}
