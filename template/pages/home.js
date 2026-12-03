// Homepage. Mirrors reference/index.html section by section.
// Sections backed by reviews / certifications / reviewSummary are hidden
// when those config values are empty.
const leadForm = require('../partials/lead-form');

module.exports = (ctx) => {
  const { cfg, t, raw, esc, tel } = ctx;
  const h = cfg.home;

  const heroFeatures = h.heroFeatures
    .map((f) => `        <div class="hero-feature"><div class="check">✓</div> ${t(f)}</div>`)
    .join('\n');

  // Trust bar: verified credentials first (config), then rating (config), then plain trust items.
  const trust = [
    ...cfg.certifications.map((c) => ({ icon: c.icon || '🏆', label: c.label })),
    ...h.trustItems,
  ];
  const rs = cfg.reviewSummary || {};
  if (rs.rating && rs.count) trust.push({ icon: '⭐', label: `${rs.rating}★ (${rs.count} Reviews)` });
  const trustBar = trust.length
    ? `
<!-- TRUST BAR -->
<div class="trust-bar">
  <div class="trust-bar-inner">
${trust.map((i) => `    <div class="trust-item"><span class="trust-icon">${esc(i.icon)}</span> ${t(i.label)}</div>`).join('\n')}
  </div>
</div>`
    : '';

  const whyCards = h.why.cards
    .map(
      (c) => `      <div class="why-card">
        <div class="why-icon">${esc(c.icon)}</div>
        <div class="why-number">${t(c.number)}</div>
        <div class="why-label">${t(c.label)}</div>
        <div class="why-desc">${t(c.desc)}</div>
      </div>`
    )
    .join('\n');

  const serviceCards = cfg.services
    .map(
      (s) => `      <div class="service-card">
        <div class="service-title">${esc(s.icon || '')} ${t(s.title)}</div>
        <p class="service-desc">${t(s.shortDesc)}</p>
        <a class="service-link" href="/${s.slug}/">${t(h.services.linkText)}</a>
      </div>`
    )
    .join('\n');

  const steps = h.process.steps
    .map(
      (s, i) => `      <div class="process-step">
        <div class="step-num">${i + 1}</div>
        <div class="step-title">${t(s.title)}</div>
        <p class="step-desc">${t(s.desc)}</p>
      </div>`
    )
    .join('\n');

  const reviewsSection = cfg.reviews.length
    ? `
<!-- TESTIMONIALS -->
<section class="section testimonials-section">
  <div class="section-inner">
    <div class="section-label" style="color:var(--gold);">${t(h.reviewsSection.label)}</div>
    <h2 class="section-title">${raw(h.reviewsSection.titleHtml)}</h2>
    ${h.reviewsSection.sub ? `<p class="section-sub">${t(h.reviewsSection.sub)}</p>` : ''}
    <div class="reviews-grid">
${cfg.reviews
  .map(
    (r) => `      <div class="review-card">
        <div class="stars">${'★'.repeat(Math.max(0, Math.min(5, Number(r.rating) || 5)))}</div>
        <p class="review-text">"${esc(r.text)}"</p>
        <div class="review-author">${esc(r.author)}</div>
        ${r.location ? `<div class="review-location">${esc(r.location)}</div>` : ''}
      </div>`
  )
  .join('\n')}
    </div>
  </div>
</section>`
    : '';

  const areas = cfg.serviceAreas
    .map((a) => `      <span class="neighborhood-tag">${esc(a)}</span>`)
    .join('\n');

  return `
<!-- HERO -->
<section class="hero">
  <div class="hero-inner">
    <div class="hero-content">
      <div class="hero-badge">
        <span class="dot"></span>
        ${t(h.heroBadge)}
      </div>
      <h1>${raw(h.heroHeadlineHtml)}</h1>
      <p class="hero-sub">${t(h.heroSub)}</p>
      <div class="hero-features">
${heroFeatures}
      </div>
      <a class="cta-btn-large" href="${tel}">${t(h.heroCta)}</a>
    </div>
    <!-- LEAD FORM -->${leadForm(ctx)}
  </div>
</section>
${trustBar}

<!-- WHY US -->
<section class="section">
  <div class="section-inner">
    <div class="section-label">${t(h.why.label)}</div>
    <h2 class="section-title">${raw(h.why.titleHtml)}</h2>
    <p class="section-sub">${t(h.why.sub)}</p>
    <div class="why-grid">
${whyCards}
    </div>
  </div>
</section>

<!-- SERVICES -->
<section class="section services-section">
  <div class="section-inner">
    <div class="section-label">${t(h.services.label)}</div>
    <h2 class="section-title">${raw(h.services.titleHtml)}</h2>
    <p class="section-sub">${t(h.services.sub)}</p>
    <div class="services-grid">
${serviceCards}
    </div>
  </div>
</section>

<!-- PROCESS -->
<section class="section">
  <div class="section-inner">
    <div class="section-label">${t(h.process.label)}</div>
    <h2 class="section-title">${t(h.process.title)}</h2>
    <p class="section-sub">${t(h.process.sub)}</p>
    <div class="process-steps">
${steps}
    </div>
  </div>
</section>
${reviewsSection}

<!-- COVERAGE -->
<section class="section coverage-section">
  <div class="section-inner">
    <div class="section-label">${t(h.coverage.label)}</div>
    <h2 class="section-title">${raw(h.coverage.titleHtml)}</h2>
    <p class="section-sub">${t(h.coverage.sub)}</p>
    <div class="neighborhoods">
${areas}
    </div>
  </div>
</section>

<!-- FINAL CTA -->
<section class="final-cta">
  <h2>${raw(h.finalCta.titleHtml)}</h2>
  <p>${t(h.finalCta.text)}</p>
  <a class="phone-big" href="${tel}">${t('{phone}')}</a>
  <a class="btn-white" href="#lead-form" onclick="document.getElementById('lead-form').scrollIntoView({behavior:'smooth'}); return false;">${t(h.finalCta.buttonText)}</a>
</section>`;
};
