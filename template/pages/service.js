// Service page (/<slug>/).
// Hero (breadcrumb, H1, intro, call button) → trust bar → body copy with a
// sidebar (quote form + other services) → FAQ accordion → areas strip →
// related services → closing quote band.
// On mobile the sidebar stacks under the body copy.
const { hero, trustBar, serviceCards, finalCta, areasStrip } = require('../partials/sections');
const leadForm = require('../partials/lead-form');

module.exports = (ctx) => {
  const { cfg, t, raw, esc, service: s } = ctx;
  const sp = cfg.servicePage;
  const others = cfg.services.filter((o) => o.slug !== s.slug);

  const breadcrumb = `
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">${t(sp.breadcrumbHome)}</a><span class="sep">›</span><a href="${esc(sp.servicesHref)}">${t(sp.breadcrumbServices)}</a><span class="sep">›</span><span aria-current="page">${t('{serviceTitle}')}</span></nav>`;

  const sidebarLinks = others
    .map((o) => `          <li><a href="/${o.slug}/">${esc(o.icon || '')} ${t(o.title)}</a></li>`)
    .join('\n');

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

  // Related: config list of slugs, else the next three services in order.
  const bySlug = Object.fromEntries(cfg.services.map((o) => [o.slug, o]));
  const related = (s.related && s.related.length
    ? s.related.map((slug) => bySlug[slug])
    : others.slice(0, 3)
  ).slice(0, 3);

  return `${hero(ctx, {
    breadcrumbHtml: breadcrumb,
    headlineHtml: s.h1Html || sp.defaultH1Html,
    sub: s.heroSub || s.shortDesc,
    withForm: false,
    withFeatures: false,
  })}
${trustBar(ctx)}

<!-- BODY -->
<section class="section">
  <div class="section-inner content-grid">
    <article class="prose">
${raw(s.bodyHtml)}
    </article>
    <aside class="sidebar">${leadForm(ctx, { selected: s.formServiceType })}
      <div class="sidebar-links">
        <h3>${t(sp.sidebarServicesTitle)}</h3>
        <ul>
${sidebarLinks}
        </ul>
      </div>
    </aside>
  </div>
</section>
${faqs}
${areasStrip(ctx, { label: sp.areasLabel, titleHtml: sp.areasTitleHtml })}

<!-- RELATED SERVICES -->
<section class="section services-section">
  <div class="section-inner">
    <div class="section-label">${t(sp.relatedLabel)}</div>
    <h2 class="section-title">${raw(sp.relatedTitleHtml)}</h2>
    <div class="services-grid">
${serviceCards(ctx, related)}
    </div>
  </div>
</section>
${finalCta(ctx, sp.finalCta)}`;
};
