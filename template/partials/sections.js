// Page sections shared by home and service pages.
const leadForm = require('./lead-form');

// Hero: breadcrumb (optional), badge, H1, sub, ticked features, call button,
// and the lead form card on the right.
// opts: { headlineHtml, sub, breadcrumbHtml, formSelected,
//         withForm = true, withFeatures = true }
function hero(ctx, opts) {
  const { cfg, t, raw, tel } = ctx;
  const h = cfg.home;
  const withForm = opts.withForm !== false;
  const features = opts.withFeatures === false
    ? ''
    : `
      <div class="hero-features">
${h.heroFeatures.map((f) => `        <div class="hero-feature"><div class="check">✓</div> ${t(f)}</div>`).join('\n')}
      </div>`;
  const form = withForm ? `
    <!-- LEAD FORM -->${leadForm(ctx, { selected: opts.formSelected })}` : '';
  return `
<!-- HERO -->
<section class="hero">
  <div class="hero-inner${withForm ? '' : ' hero-inner--solo'}">
    <div class="hero-content">${opts.breadcrumbHtml || ''}
      <div class="hero-badge">
        ${h.heroBadgeLive ? '<span class="dot"></span>' : ''}
        ${t(h.heroBadge)}
      </div>
      <h1>${raw(opts.headlineHtml)}</h1>
      <p class="hero-sub">${t(opts.sub)}</p>${features}
      <a class="cta-btn-large" href="${tel}">${t(h.heroCta)}</a>
    </div>${form}
  </div>
</section>`;
}

// Trust bar: configured credentials first, plain trust items, then rating.
// Hidden entirely if there is nothing to show.
function trustBar(ctx) {
  const { cfg, t, esc } = ctx;
  const items = [
    ...cfg.certifications.map((c) => ({ icon: c.icon || '🏆', label: c.label })),
    ...cfg.home.trustItems,
  ];
  const rs = cfg.reviewSummary || {};
  if (rs.rating && rs.count) items.push({ icon: '⭐', label: `${rs.rating}★ (${rs.count} Reviews)` });
  if (!items.length) return '';
  return `
<!-- TRUST BAR -->
<div class="trust-bar">
  <div class="trust-bar-inner">
${items.map((i) => `    <div class="trust-item"><span class="trust-icon">${esc(i.icon)}</span> ${t(i.label)}</div>`).join('\n')}
  </div>
</div>`;
}

// Grid of service cards linking to /<slug>/.
function serviceCards(ctx, services) {
  const { cfg, t, esc } = ctx;
  return services
    .map(
      (s) => `      <div class="service-card">
        <div class="service-title">${esc(s.icon || '')} ${t(s.title)}</div>
        <p class="service-desc">${t(s.shortDesc)}</p>
        <a class="service-link" href="/${s.slug}/">${t(cfg.home.services.linkText)}</a>
      </div>`
    )
    .join('\n');
}

// "Serving all of {city}" neighbourhood tags.
// Optional link to the service-area hub under the area tags. Renders only
// when linkText is set in config, so sites without it are unchanged.
function hubLink(ctx, linkText) {
  const { cfg, t } = ctx;
  if (!linkText || !cfg.areaHub) return '';
  return `    <p class="section-sub"><a class="service-link" href="/${cfg.areaHub.slug}/">${t(linkText)}</a></p>\n`;
}

function coverage(ctx) {
  const { cfg, t, raw, esc } = ctx;
  const c = cfg.home.coverage;
  return `
<!-- COVERAGE -->
<section class="section coverage-section">
  <div class="section-inner">
    <div class="section-label">${t(c.label)}</div>
    <h2 class="section-title">${raw(c.titleHtml)}</h2>
    <p class="section-sub">${t(c.sub)}</p>
    <div class="neighborhoods">
${cfg.serviceAreas.map((a) => `      <span class="neighborhood-tag">${esc(a)}</span>`).join('\n')}
    </div>
${hubLink(ctx, c.linkText)}  </div>
</section>`;
}

// Accent-coloured closing CTA: big phone number + button to the form.
// override: { titleHtml, text, buttonText } replaces the homepage wording.
function finalCta(ctx, override) {
  const { cfg, t, raw, tel } = ctx;
  const f = { ...cfg.home.finalCta, ...(override || {}) };
  return `
<!-- FINAL CTA -->
<section class="final-cta">
  <h2>${raw(f.titleHtml)}</h2>
  <p>${t(f.text)}</p>
  <a class="phone-big" href="${tel}">${t('{phone}')}</a>
  <a class="btn-white" href="#lead-form" onclick="document.getElementById('lead-form').scrollIntoView({behavior:'smooth'}); return false;">${t(f.buttonText)}</a>
</section>`;
}

// FAQ accordion. Returns '' when there are no FAQs.
function faqSection(ctx, { label, titleHtml, faqs }) {
  const { t, raw } = ctx;
  if (!faqs || !faqs.length) return '';
  return `
<!-- FAQ -->
<section class="section faq-section">
  <div class="section-inner">
    <div class="section-label">${t(label)}</div>
    <h2 class="section-title">${raw(titleHtml)}</h2>
    <div class="faq-list">
${faqs
  .map(
    (f) => `      <details class="faq-item">
        <summary>${t(f.q)}</summary>
        <div class="faq-answer">${t(f.a)}</div>
      </details>`
  )
  .join('\n')}
    </div>
  </div>
</section>`;
}

// Breadcrumb from ctx.crumbs ([{ name, href }]); last item is the current page.
function breadcrumb(ctx) {
  const { esc, crumbs } = ctx;
  if (!crumbs || !crumbs.length) return '';
  const parts = crumbs.map((c, i) =>
    i === crumbs.length - 1
      ? `<span aria-current="page">${esc(c.name)}</span>`
      : `<a href="${esc(c.href)}">${esc(c.name)}</a>`
  );
  return `
      <nav class="breadcrumb" aria-label="Breadcrumb">${parts.join('<span class="sep">›</span>')}</nav>`;
}

// Compact "Areas we serve" strip (plain tags; area pages come later).
function areasStrip(ctx, { label, titleHtml, linkText }) {
  const { cfg, t, raw, esc } = ctx;
  return `
<!-- AREAS -->
<section class="section areas-strip">
  <div class="section-inner">
    <div class="section-label">${t(label)}</div>
    <h2 class="section-title">${raw(titleHtml)}</h2>
    <div class="neighborhoods">
${cfg.serviceAreas.map((a) => `      <span class="neighborhood-tag">${esc(a)}</span>`).join('\n')}
    </div>
${hubLink(ctx, linkText)}  </div>
</section>`;
}

module.exports = { hero, trustBar, serviceCards, coverage, finalCta, areasStrip, breadcrumb, faqSection };
