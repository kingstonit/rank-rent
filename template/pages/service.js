// Service page (/<slug>/). Same hero, trust bar, coverage and closing CTA as
// the homepage, plus: breadcrumb, long-form body with a sticky call card,
// FAQ accordion (hidden if no faqs) and links to the other services.
const { hero, trustBar, serviceCards, coverage, finalCta } = require('../partials/sections');

module.exports = (ctx) => {
  const { cfg, t, raw, esc, tel, service: s } = ctx;
  const sp = cfg.servicePage;

  const breadcrumb = `
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">${t(sp.breadcrumbHome)}</a><span class="sep">›</span>${t('{serviceTitle}')}</nav>`;

  const faqs = s.faqs.length
    ? `
<!-- FAQ -->
<section class="section faq-section">
  <div class="section-inner">
    <div class="section-label">${t(sp.faqLabel)}</div>
    <h2 class="section-title">${raw(sp.faqTitleHtml)}</h2>
    <div class="faq-list">
${s.faqs
  .map(
    (f) => `      <details class="faq-item">
        <summary>${t(f.q)}</summary>
        <div class="faq-answer">${t(f.a)}</div>
      </details>`
  )
  .join('\n')}
    </div>
  </div>
</section>`
    : '';

  const others = cfg.services.filter((o) => o.slug !== s.slug);

  return `${hero(ctx, {
    breadcrumbHtml: breadcrumb,
    headlineHtml: s.h1Html || sp.defaultH1Html,
    sub: s.heroSub || s.shortDesc,
    formSelected: s.formDamageType,
  })}
${trustBar(ctx)}

<!-- BODY -->
<section class="section">
  <div class="section-inner content-grid">
    <article class="prose">
${raw(s.bodyHtml)}
    </article>
    <aside class="sidebar">
      <div class="sidebar-card">
        <h3>${t(sp.sidebar.title)}</h3>
        <p>${t(sp.sidebar.text)}</p>
        <a class="sidebar-phone" href="${tel}">${t('{phone}')}</a>
        <a class="cta-btn-large" href="${tel}">${t(sp.sidebar.buttonText)}</a>
        <p class="sidebar-note">${t(sp.sidebar.note)}</p>
      </div>
    </aside>
  </div>
</section>
${faqs}

<!-- OTHER SERVICES -->
<section class="section">
  <div class="section-inner">
    <div class="section-label">${t(sp.otherLabel)}</div>
    <h2 class="section-title">${raw(sp.otherTitleHtml)}</h2>
    <div class="services-grid">
${serviceCards(ctx, others)}
    </div>
  </div>
</section>
${coverage(ctx)}
${finalCta(ctx)}`;
};
