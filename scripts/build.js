#!/usr/bin/env node
// Static site builder. Zero dependencies.
//   node scripts/build.js <site>            e.g. node scripts/build.js detroit-water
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
// bodyHtml may be a string or an array of strings (one block per line, easier to edit).
for (const s of cfg.services || []) {
  if (Array.isArray(s.bodyHtml)) s.bodyHtml = s.bodyHtml.join('\n');
}
validateConfig(cfg);

const OUT = path.join(ROOT, 'dist', site);
const BASE_URL = `https://${cfg.domain}`;
const BUSINESS_ID = `${BASE_URL}/#business`;
const css = fs.readFileSync(path.join(TEMPLATE, 'styles.css'), 'utf8').trim();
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
    tokens: { serviceTitle: s.headline || s.title },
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

function stripTags(s) {
  return String(s ?? '').replace(/<[^>]*>/g, '');
}

function validateConfig(c) {
  const required = ['domain', 'businessName', 'niche', 'city', 'state', 'phone', 'phoneHref', 'responseTimePromise'];
  const missing = required.filter((k) => !c[k]);
  if (missing.length) fail(`config.json is missing: ${missing.join(', ')}`);
  for (const k of ['serviceAreas', 'services', 'reviews', 'team', 'certifications']) {
    if (!Array.isArray(c[k])) fail(`config.json: "${k}" must be an array (use [] to hide the section)`);
  }
  const slugs = new Set();
  for (const s of c.services) {
    if (!/^[a-z0-9-]+$/.test(s.slug || '')) fail(`service slug "${s.slug}" must be lowercase letters, digits and dashes`);
    if (slugs.has(s.slug)) fail(`duplicate service slug "${s.slug}"`);
    slugs.add(s.slug);
    if (!Array.isArray(s.faqs)) fail(`service "${s.slug}": faqs must be an array`);
    if (s.formDamageType && !c.leadForm.damageTypes.includes(s.formDamageType)) {
      fail(`service "${s.slug}": formDamageType "${s.formDamageType}" is not in leadForm.damageTypes`);
    }
  }
  if (/555-01\d\d/.test(c.phone)) console.warn(`⚠ Using placeholder phone ${c.phone}. Swap in the CallRail number before launch.`);
  if (!c.leadFormEndpoint) console.warn('⚠ leadFormEndpoint is empty. The form will tell visitors to call instead of submitting.');
}

// Tokens usable in any config string: {city}, {phone}, ...
function makeTokens(extra = {}) {
  const minutes = (cfg.responseTimePromise.match(/\d+/) || [''])[0];
  return {
    city: cfg.city,
    state: cfg.state,
    phone: cfg.phone,
    phoneHref: cfg.phoneHref,
    businessName: cfg.businessName,
    niche: cfg.niche,
    domain: cfg.domain,
    responseTime: cfg.responseTimePromise,
    responseMinutes: minutes,
    ...extra,
  };
}

function replacer(tokens) {
  return (s) =>
    String(s ?? '').replace(/\{([a-zA-Z]+)\}/g, (m, name) => {
      if (!(name in tokens)) fail(`Unknown token ${m} in config text: "${String(s).slice(0, 80)}"`);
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
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL + '/' },
        { '@type': 'ListItem', position: 2, name, item: url },
      ],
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

// ── Build ──────────────────────────────────────────────────────
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const year = new Date().getFullYear();
const tel = `tel:${cfg.phoneHref}`;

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
  const warn = title.length > 65 ? `  ⚠ title ${title.length} chars` : '';
  console.log(`  ✓ ${page.path.padEnd(28)} → ${path.relative(ROOT, file)}${warn}`);
}
if (skipped.length) console.log(`  · not built yet (no bodyHtml): ${skipped.join(', ')}`);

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
