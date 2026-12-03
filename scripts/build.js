#!/usr/bin/env node
// Static site builder. Zero dependencies.
//   node scripts/build.js <site> [--draft]   e.g. node scripts/build.js detroit-water
//   --draft: broken internal links are warnings instead of errors
// Reads sites/<site>/config.json, renders template/pages/*, inlines
// template/styles.css into every page, writes dist/<site>/.
//
// URL style: directory indexes (/flooded-basement/index.html served as
// /flooded-basement/). Works identically on Netlify and Cloudflare Pages
// with no redirect rules or "pretty URL" settings.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TEMPLATE = path.join(ROOT, 'template');

const site = process.argv[2];
if (!site) fail('Usage: node scripts/build.js <site>   (a folder name under sites/)');
const configPath = path.join(ROOT, 'sites', site, 'config.json');
if (!fs.existsSync(configPath)) fail(`No config at ${path.relative(ROOT, configPath)}`);

const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
// Service body copy comes from sites/<site>/content/<slug>.html if that file
// exists; otherwise from bodyHtml in config (a string or an array of lines).
const CONTENT_DIR = path.join(ROOT, 'sites', site, 'content');
for (const s of cfg.services || []) {
  const file = path.join(CONTENT_DIR, `${s.slug}.html`);
  if (fs.existsSync(file)) s.bodyHtml = fs.readFileSync(file, 'utf8').trim();
  else if (Array.isArray(s.bodyHtml)) s.bodyHtml = s.bodyHtml.join('\n');
}
validateConfig(cfg);

const OUT = path.join(ROOT, 'dist', site);
const BASE_URL = `https://${cfg.domain}`;
const BUSINESS_ID = `${BASE_URL}/#business`;
const baseCss = fs.readFileSync(path.join(TEMPLATE, 'styles.css'), 'utf8').trim();
const css = baseCss + themeCss(cfg.theme);
const layout = require(path.join(TEMPLATE, 'partials', 'layout.js'));

// ── Pages to build ─────────────────────────────────────────────
// Built page by page. A service page is built once its bodyHtml is written;
// about / reviews / service-area / contact / privacy get added here once
// each template is approved.
const pages = [{ type: 'home', template: 'home', path: '/' }];
const skipped = [];
for (const s of cfg.services) {
  if (!s.bodyHtml) { skipped.push(s.slug); continue; }
  pages.push({
    type: 'service',
    template: 'service',
    path: `/${s.slug}/`,
    service: s,
    tokens: { serviceTitle: s.headline || s.title, seoName: s.seoName || s.headline || s.title },
  });
}

// ── Helpers ────────────────────────────────────────────────────
function fail(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// config.theme { accent: '#c2410c', brandDark: '#14231c', ... } -> :root overrides.
// Only variables that styles.css already declares in :root are accepted.
function themeCss(theme) {
  if (!theme || !Object.keys(theme).length) return '';
  const rootBlock = (baseCss.match(/:root\s*\{([^}]*)\}/) || ['', ''])[1];
  const known = new Set(rootBlock.match(/--[a-z-]+(?=:)/g) || []);
  const decls = Object.entries(theme).map(([k, v]) => {
    const name = '--' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
    if (!known.has(name)) fail(`theme.${k}: ${name} is not a variable in styles.css :root (known: ${[...known].join(' ')})`);
    if (!/^[#a-zA-Z0-9(),.%\s]+$/.test(String(v))) fail(`theme.${k}: "${v}" is not a plain colour value`);
    return `  ${name}: ${v};`;
  });
  return ['', '', '/* ── SITE THEME (config.theme) ── */', ':root {', ...decls, '}'].join('\n');
}

function stripTags(s) {
  return String(s ?? '').replace(/<[^>]*>/g, '');
}

function validateConfig(c) {
  const required = ['domain', 'businessName', 'niche', 'city', 'state', 'phone', 'phoneHref'];
  const missing = required.filter((k) => !c[k]);
  if (missing.length) fail(`config.json is missing: ${missing.join(', ')}`);
  const nested = [
    'header.phoneLabel', 'mobileCta.text', 'home.heroBadge', 'home.heroHeadlineHtml',
    'leadForm.labels.name', 'leadForm.labels.phone', 'leadForm.labels.address', 'leadForm.labels.type',
    'leadForm.labels.notes', 'leadForm.serviceTypes', 'seo.pages.home.title', 'seo.pages.home.description',
  ];
  const absent = nested.filter((p) => p.split('.').reduce((o, k) => (o == null ? o : o[k]), c) == null);
  if (absent.length) fail(`config.json is missing: ${absent.join(', ')}`);
  if (c.topBar && c.topBar.enabled && !c.topBar.text) fail('topBar.enabled is true but topBar.text is empty');
  for (const k of ['serviceAreas', 'services', 'reviews', 'team', 'certifications']) {
    if (!Array.isArray(c[k])) fail(`config.json: "${k}" must be an array (use [] to hide the section)`);
  }
  const slugs = new Set();
  for (const s of c.services) {
    if (!/^[a-z0-9-]+$/.test(s.slug || '')) fail(`service slug "${s.slug}" must be lowercase letters, digits and dashes`);
    if (slugs.has(s.slug)) fail(`duplicate service slug "${s.slug}"`);
    slugs.add(s.slug);
    if (!Array.isArray(s.faqs)) fail(`service "${s.slug}": faqs must be an array`);
    if (s.formServiceType && !c.leadForm.serviceTypes.includes(s.formServiceType)) {
      fail(`service "${s.slug}": formServiceType "${s.formServiceType}" is not in leadForm.serviceTypes`);
    }
  }
  if (/555-01\d\d/.test(c.phone)) console.warn(`⚠ Using placeholder phone ${c.phone}. Swap in the CallRail number before launch.`);
  if (!c.leadFormEndpoint) console.warn('⚠ leadFormEndpoint is empty. The form will tell visitors to call instead of submitting.');
}

// Tokens usable in any config string: {city}, {phone}, ...
function makeTokens(extra = {}) {
  const promise = cfg.responseTimePromise || '';
  const minutes = (promise.match(/\d+/) || [''])[0];
  return {
    city: cfg.city,
    state: cfg.state,
    phone: cfg.phone,
    phoneHref: cfg.phoneHref,
    businessName: cfg.businessName,
    niche: cfg.niche,
    domain: cfg.domain,
    ...(promise ? { responseTime: promise, responseMinutes: minutes } : {}),
    ...extra,
  };
}

function replacer(tokens) {
  return (s) =>
    String(s ?? '').replace(/\{([a-zA-Z]+)\}/g, (m, name) => {
      if (!(name in tokens)) {
        const why = /^response/.test(name) ? ' (responseTimePromise is empty, so response-time wording must be removed)' : '';
        fail(`Unknown token ${m}${why} in config text: "${String(s).slice(0, 80)}"`);
      }
      return tokens[name];
    });
}

function canonicalFor(p) {
  return BASE_URL + p;
}

function businessSchema(fill) {
  const s = cfg.seo.schema || {};
  return {
    '@type': s.type || 'LocalBusiness',
    '@id': BUSINESS_ID,
    name: fill(s.name || '{businessName}'),
    url: BASE_URL + '/',
    telephone: cfg.phoneHref,
    description: s.description ? fill(s.description) : undefined,
    priceRange: s.priceRange || undefined,
    openingHours: s.openingHours || undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: s.streetAddress || undefined,
      addressLocality: cfg.city,
      addressRegion: cfg.state,
      postalCode: s.postalCode || undefined,
      addressCountry: 'US',
    },
    geo:
      s.geo && s.geo.latitude && s.geo.longitude
        ? { '@type': 'GeoCoordinates', latitude: s.geo.latitude, longitude: s.geo.longitude }
        : undefined,
    areaServed: [cfg.city, ...cfg.serviceAreas].map((name) => ({ '@type': 'Place', name })),
  };
}

// One JSON-LD @graph per page: the business everywhere, plus Service,
// BreadcrumbList and FAQPage on service pages.
function buildJsonLd(page, fill, description) {
  const graph = [businessSchema(fill)];
  if (page.type === 'service') {
    const name = fill('{serviceTitle}');
    const url = canonicalFor(page.path);
    graph.push({
      '@type': 'Service',
      '@id': `${url}#service`,
      name: `${name} in ${cfg.city}, ${cfg.state}`,
      serviceType: name,
      description: stripTags(description),
      url,
      provider: { '@id': BUSINESS_ID },
      areaServed: { '@type': 'City', name: `${cfg.city}, ${cfg.state}` },
    });
    const sp = cfg.servicePage || {};
    const crumbs = [{ name: fill(sp.breadcrumbHome || 'Home'), item: BASE_URL + '/' }];
    if (sp.breadcrumbServices) {
      crumbs.push({ name: fill(sp.breadcrumbServices), item: new URL(sp.servicesHref || '/', BASE_URL).href });
    }
    crumbs.push({ name, item: url });
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, ...c })),
    });
    if (page.service.faqs.length) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: page.service.faqs.map((f) => ({
          '@type': 'Question',
          name: fill(f.q),
          acceptedAnswer: { '@type': 'Answer', text: fill(f.a) },
        })),
      });
    }
  }
  // JSON.stringify drops undefined keys; escape "<" so "</script>" can't break out.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/</g, '\\u003c');
}

function outFile(p) {
  return path.join(OUT, p === '/' ? 'index.html' : path.join(p, 'index.html'));
}

// Safety checks on every generated page (hard rule: CSS inline only).
function checkPage(html, p) {
  const problems = [];
  if (/<link[^>]+rel=["']?stylesheet/i.test(html)) problems.push('contains <link rel="stylesheet">');
  if (/@import/i.test(html)) problems.push('contains @import');
  if (!/<style>[\s\S]+<\/style>/.test(html)) problems.push('has no inline <style>');
  const leftover = html.replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, '').match(/\{[a-zA-Z]+\}/);
  if (leftover) problems.push(`unreplaced token ${leftover[0]}`);
  if ((html.match(/<h1[\s>]/g) || []).length !== 1) problems.push('must have exactly one <h1>');
  if (problems.length) fail(`${p}: ${problems.join('; ')}`);
}

// ── Content checks (run after all pages are rendered) ──────────
function decodeEntities(s) {
  return s
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}

// Text a visitor reads: no CSS, scripts or tags.
function visibleText(html) {
  return decodeEntities(
    html
      .replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  ).replace(/\s+/g, ' ').trim();
}

function wordCount(text) {
  return (text.match(/\S+/g) || []).length;
}

// Sentences long enough to matter, normalised for comparison.
function sentences(text) {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((s) => s.split(' ').length >= 6);
}

function runContentChecks() {
  const rules = cfg.contentRules || {};
  const errors = [];
  const warnings = [];

  // 1. Banned wording: title, meta description and the visible page, minus
  //    the footer (its legal disclaimer mentions licences and guarantees).
  const banned = [
    ...(rules.bannedWords || []).map((w) => ({ label: w, re: new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}($|[^a-z0-9])`, 'i') })),
    ...(rules.bannedPatterns || []).map((p) => ({ label: p, re: new RegExp(p, 'i') })),
  ];
  for (const b of built) {
    const text = [b.title, b.description, visibleText(b.html.replace(/<footer[\s\S]*?<\/footer>/i, ''))].join(' \n ');
    for (const { label, re } of banned) {
      const m = text.match(re);
      if (m) {
        const at = text.indexOf(m[0]);
        errors.push(`${b.page.path}: banned wording "${label}" in "…${text.slice(Math.max(0, at - 40), at + 50).trim()}…"`);
      }
    }
  }

  // 2. Internal links must point at a built page (or an allowed placeholder).
  const allow = new Set((rules.linkCheck && rules.linkCheck.allowMissing) || []);
  // --draft: report broken links as warnings while a site is half-built.
  const strict = !!(rules.linkCheck && rules.linkCheck.strict) && !process.argv.includes('--draft');
  const missing = new Map();
  for (const b of built) {
    for (const [, href] of b.html.matchAll(/href=["'](\/[^"'#?]*)/g)) {
      if (href.startsWith('/fonts/')) continue;
      const target = href.endsWith('/') ? path.join(OUT, href, 'index.html') : path.join(OUT, href);
      if (!fs.existsSync(target)) {
        if (!missing.has(href)) missing.set(href, new Set());
        missing.get(href).add(b.page.path);
      }
    }
  }
  for (const [href, from] of missing) {
    const msg = `link to ${href} (not built) on ${from.size} page(s)`;
    if (allow.has(href)) warnings.push(`${msg}: allowed placeholder`);
    else if (strict) errors.push(`broken ${msg}: ${[...from].join(', ')}`);
    else warnings.push(msg);
  }

  // 3. No sentence repeated across service pages (body, FAQs, intro, meta).
  const seen = new Map();
  for (const b of built.filter((x) => x.page.service)) {
    const s = b.page.service;
    const fill = replacer(makeTokens(b.page.tokens));
    const own = [b.bodyText, s.heroSub, s.metaDescription, ...s.faqs.flatMap((f) => [f.q, f.a])]
      .filter(Boolean).map((x) => fill(x)).join(' ');
    for (const sen of new Set(sentences(own))) {
      if (!seen.has(sen)) seen.set(sen, new Set());
      seen.get(sen).add(b.page.path);
    }
  }
  for (const [sen, where] of seen) {
    if (where.size > 1) errors.push(`sentence repeated on ${[...where].join(', ')}: "${sen.slice(0, 90)}"`);
  }

  const checked = ['external CSS', 'one <h1>', 'tokens'];
  if (banned.length) checked.push(`banned wording (${banned.length} rules)`);
  checked.push('internal links', 'repeated sentences');
  for (const w of warnings) console.warn(`  ⚠ ${w}`);
  if (errors.length) fail(`Content checks failed:\n  - ${errors.join('\n  - ')}`);
  console.log(`  ✓ checks passed: ${checked.join(', ')}`);
}

// ── Build ──────────────────────────────────────────────────────
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const year = new Date().getFullYear();
const tel = `tel:${cfg.phoneHref}`;
const built = [];

for (const page of pages) {
  const fill = replacer(makeTokens(page.tokens || {}));
  const pattern = cfg.seo.pages[page.type] || {};
  const s = page.service || {};
  const title = fill(s.seoTitle || pattern.title);
  const description = fill(s.metaDescription || pattern.description);
  if (!title || !description) fail(`${page.path}: needs an SEO title and description (seo.pages.${page.type})`);
  const ctx = {
    cfg,
    page,
    service: page.service,
    css,
    jsonLd: buildJsonLd(page, fill, description),
    tel,
    year,
    esc,
    raw: fill, // token-replaced, NOT escaped: only for config fields named *Html
    t: (str) => esc(fill(str)), // token-replaced and escaped: default for text
    canonical: canonicalFor(page.path),
  };
  const body = require(path.join(TEMPLATE, 'pages', `${page.template}.js`))(ctx);
  const html = layout(ctx, { title: esc(title), description: esc(description), body });
  checkPage(html, page.path);
  const file = outFile(page.path);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  built.push({ page, html, title, description, bodyText: page.service ? visibleText(fill(page.service.bodyHtml)) : '' });
  const notes = [];
  if (title.length > 60) notes.push(`⚠ title ${title.length} chars`);
  if (page.service) notes.push(`${wordCount(built[built.length - 1].bodyText)} words`);
  console.log(`  ✓ ${page.path.padEnd(40)} ${notes.join('  ')}`);
}
if (skipped.length) console.log(`  · not built yet (no body copy): ${skipped.join(', ')}`);

runContentChecks();

// Fonts (self-hosted; referenced by @font-face in the inline CSS)
fs.cpSync(path.join(TEMPLATE, 'fonts'), path.join(OUT, 'fonts'), { recursive: true });

// sitemap.xml + robots.txt
const today = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${canonicalFor(p.path)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${BASE_URL}/sitemap.xml\n`);

console.log(`\nBuilt ${pages.length} page(s) for ${cfg.domain} → ${path.relative(ROOT, OUT)}/`);
