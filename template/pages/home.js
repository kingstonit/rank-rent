// Homepage. Mirrors reference/index.html section by section.
// Sections backed by reviews / certifications / reviewSummary are hidden
// when those config values are empty.
const { hero, trustBar, serviceCards, coverage, finalCta, faqSection } = require('../partials/sections');

module.exports = (ctx) => {
  const { cfg, t, raw, esc } = ctx;
  const h = cfg.home;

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
    <div class="section-label" style="color:var(--highlight);">${t(h.reviewsSection.label)}</div>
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

  return `${hero(ctx, { headlineHtml: h.heroHeadlineHtml, sub: h.heroSub })}
${trustBar(ctx)}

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
<section class="section services-section" id="services">
  <div class="section-inner">
    <div class="section-label">${t(h.services.label)}</div>
    <h2 class="section-title">${raw(h.services.titleHtml)}</h2>
    <p class="section-sub">${t(h.services.sub)}</p>
    <div class="services-grid${h.services.columns === 4 ? ' services-grid--4' : ''}">
${serviceCards(ctx, cfg.services.some((s) => 'showOnHome' in s) ? cfg.services.filter((s) => s.showOnHome) : cfg.services)}
    </div>${h.services.allLinkText && h.services.allHref ? `
    <p class="section-sub"><a class="service-link" href="${esc(h.services.allHref)}">${t(h.services.allLinkText)}</a></p>` : ''}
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
${reviewsSection}${h.faqs && h.faqs.length ? '\n' + faqSection(ctx, { label: h.faqLabel || 'Common Questions', titleHtml: h.faqTitleHtml || 'Questions, Answered.', faqs: h.faqs }) : ''}
${coverage(ctx)}
${finalCta(ctx)}`;
};
