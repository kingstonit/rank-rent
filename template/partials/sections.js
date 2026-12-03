// Page sections shared by home and service pages.
const leadForm = require('./lead-form');

// Hero: badge, H1, sub, ticked features, call button, lead form card.
// opts: { headlineHtml, sub, breadcrumbHtml, formSelected }
function hero(ctx, opts) {
  const { cfg, t, raw, tel } = ctx;
  const h = cfg.home;
  const features = h.heroFeatures
    .map((f) => `        <div class="hero-feature"><div class="check">✓</div> ${t(f)}</div>`)
    .join('\n');
  return `
<!-- HERO -->
<section class="hero">
  <div class="hero-inner">
    <div class="hero-content">${opts.breadcrumbHtml || ''}
      <div class="hero-badge">
        <span class="dot"></span>
        ${t(h.heroBadge)}
      </div>
      <h1>${raw(opts.headlineHtml)}</h1>
      <p class="hero-sub">${t(opts.sub)}</p>
      <div class="hero-features">
${features}
      </div>
      <a class="cta-btn-large" href="${tel}">${t(h.heroCta)}</a>
    </div>
    <!-- LEAD FORM -->${leadForm(ctx, { selected: opts.formSelected })}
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
  </div>
</section>`;
}

// Red closing CTA: big phone number + callback button.
function finalCta(ctx) {
  const { cfg, t, raw, tel } = ctx;
  const f = cfg.home.finalCta;
  return `
<!-- FINAL CTA -->
<section class="final-cta">
  <h2>${raw(f.titleHtml)}</h2>
  <p>${t(f.text)}</p>
  <a class="phone-big" href="${tel}">${t('{phone}')}</a>
  <a class="btn-white" href="#lead-form" onclick="document.getElementById('lead-form').scrollIntoView({behavior:'smooth'}); return false;">${t(f.buttonText)}</a>
</section>`;
}

module.exports = { hero, trustBar, serviceCards, coverage, finalCta };
