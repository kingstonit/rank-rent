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
validateConfig(cfg);

const OUT = path.join(ROOT, 'dist', site);
const BASE_URL = `https://${cfg.domain}`;
const css = fs.readFileSync(path.join(TEMPLATE, 'styles.css'), 'utf8').trim();
const layout = require(path.join(TEMPLATE, 'partials', 'layout.js'));

// ── Pages to build ─────────────────────────────────────────────
// Built page by page: only the homepage is registered for now.
// service / about / reviews / service-area / contact / privacy get added
// here once each template is approved.
const pages = [{ type: 'home', template: 'home', path: '/' }];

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
      if (!(name in tokens)) fail(`Unknown token ${m} in config text: "${s}"`);
      return tokens[name];
    });
}

function canonicalFor(p) {
  return BASE_URL + p;
}

function buildJsonLd(fill) {
  const s = cfg.seo.schema || {};
  const data = {
    '@context': 'https://schema.org',
    '@type': s.type || 'LocalBusiness',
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
  // JSON.stringify drops undefined keys; escape "<" so "</script>" can't break out.
  return JSON.stringify(data, null, 2).replace(/</g, '\\u003c');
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
  if (problems.length) fail(`${p}: ${problems.join('; ')}`);
}

// ── Build ──────────────────────────────────────────────────────
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const year = new Date().getFullYear();
const tel = `tel:${cfg.phoneHref}`;
const baseFill = replacer(makeTokens());
const jsonLd = buildJsonLd(baseFill);

for (const page of pages) {
  const tokens = makeTokens(page.tokens || {});
  const fill = replacer(tokens);
  const ctx = {
    cfg,
    page,
    css,
    jsonLd,
    tel,
    year,
    esc,
    raw: fill, // token-replaced, NOT escaped: only for config fields named *Html
    t: (s) => esc(fill(s)), // token-replaced and escaped: default for text
    canonical: canonicalFor(page.path),
  };
  const seo = cfg.seo.pages[page.type] || {};
  if (!seo.title || !seo.description) fail(`seo.pages.${page.type} needs title and description`);
  const body = require(path.join(TEMPLATE, 'pages', `${page.template}.js`))(ctx);
  const html = layout(ctx, { title: ctx.t(seo.title), description: ctx.t(seo.description), body });
  checkPage(html, page.path);
  const file = outFile(page.path);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  console.log(`  ✓ ${page.path.padEnd(28)} → ${path.relative(ROOT, file)}`);
}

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
