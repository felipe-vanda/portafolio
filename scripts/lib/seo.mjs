// Datos estructurados (JSON-LD) para buscadores. Solo se incluyen datos reales del sitio.
import { raw } from './html.mjs';

const clean = (obj) => {
  if (Array.isArray(obj)) return obj.map(clean).filter((v) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length));
  if (obj && typeof obj === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      const c = clean(v);
      if (c === undefined || c === '' || c === null) continue;
      if (Array.isArray(c) && !c.length) continue;
      if (typeof c === 'object' && !Array.isArray(c) && !Object.keys(c).length) continue;
      out[k] = c;
    }
    return out;
  }
  return obj;
};

export function jsonLdScript(data) {
  // Se escapa "<" para que ningún texto pueda cerrar la etiqueta <script>.
  const json = JSON.stringify(clean(data)).replace(/</g, '\\u003c');
  return raw(`<script type="application/ld+json">${json}</script>`);
}

export function sameAsLinks(site) {
  const l = site.links ?? {};
  return [l.upwork, l.workana, l.linkedin, l.github].filter(Boolean);
}

export function personNode(ctx, { homeAbs }) {
  const { site, t, content } = ctx;
  const p = site.person;
  return {
    '@type': 'Person',
    '@id': homeAbs ? `${homeAbs}#persona` : undefined,
    name: p.name,
    jobTitle: t(p.role),
    url: homeAbs || undefined,
    email: p.email ? `mailto:${p.email}` : undefined,
    address: {
      '@type': 'PostalAddress',
      addressLocality: p.city,
      addressRegion: p.region,
      addressCountry: p.countryCode,
    },
    knowsAbout: t(content.home.hero.tools),
    knowsLanguage: site.languages,
    sameAs: sameAsLinks(site),
  };
}

export function homeJsonLd(ctx, { pageAbs, siteAbs, title, description }) {
  const { t, content, lang } = ctx;
  const person = personNode(ctx, { homeAbs: pageAbs });
  person.makesOffer = content.services.map((s) => ({
    '@type': 'Offer',
    itemOffered: { '@type': 'Service', name: t(s.title), description: t(s.description) },
  }));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': siteAbs ? `${siteAbs}#sitio` : undefined, url: siteAbs || undefined, name: ctx.site.person.name },
      person,
      {
        '@type': 'ProfilePage',
        url: pageAbs || undefined,
        name: title,
        description,
        inLanguage: lang,
        mainEntity: pageAbs ? { '@id': `${pageAbs}#persona` } : undefined,
      },
    ],
  };
}

export function projectJsonLd(ctx, { project, pageAbs, homeAbs, title }) {
  const { t, ui, lang } = ctx;
  const graph = [
    {
      '@type': 'CreativeWork',
      name: t(project.title),
      headline: t(project.title),
      description: t(project.summary),
      inLanguage: lang,
      url: pageAbs || undefined,
      author: { '@type': 'Person', name: ctx.site.person.name, url: homeAbs || undefined },
      keywords: (Array.isArray(project.stack) ? project.stack : ctx.t(project.stack) || []).join(', '),
      creativeWorkStatus: ctx.ui.status[project.status] ?? undefined,
    },
  ];
  if (pageAbs && homeAbs) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: ui.nav.home, item: homeAbs },
        { '@type': 'ListItem', position: 2, name: ui.nav.projects, item: `${homeAbs}#${ui.sections.projects}` },
        { '@type': 'ListItem', position: 3, name: title, item: pageAbs },
      ],
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}
