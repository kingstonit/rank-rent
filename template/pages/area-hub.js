// Service area hub (/service-area/): intro, optional body copy, a card for
// each built town page, every town served as plain tags, closing CTA.
const { hero, trustBar, finalCta, breadcrumb, faqSection } = require('../partials/sections');

module.exports = (ctx) => {
  const { cfg, t, raw, esc, hub } = ctx;
  const ap = cfg.areaPage || {};
  const sp = cfg.servicePage || {};
  const towns = cfg.areaPages.filter((a) => a.bodyHtml);

  const cards = towns
    .map(
      (a) => `      <div class="service-card">
        <div class="service-title">📍 ${esc(a.town)}</div>
        <p class="service-desc">${t(a.cardDesc || a.intro || '')}</p>
        <a class="service-link" href="/${a.slug}/">${t(ap.cardLinkText || 'View Area →')}</a>
      </div>`
    )
    .join('\n');

  const body = hub.bodyHtml
    ? `

<!-- BODY -->
<section class="section">
  <div class="section-inner">
    <article class="prose">
${raw(hub.bodyHtml)}
    </article>
  </div>
</section>`
    : '';

  return `${hero(ctx, {
    breadcrumbHtml: breadcrumb(ctx),
    headlineHtml: hub.h1Html || '{businessName}<br/><span>Service Area</span>',
    sub: hub.intro || '',
    withFeatures: false,
  })}
${trustBar(ctx)}${body}

<!-- TOWNS -->
<section class="section services-section">
  <div class="section-inner">
    <div class="section-label">${t(ap.hubTownsLabel || 'Areas We Serve')}</div>
    <h2 class="section-title">${raw(ap.hubTownsTitleHtml || 'Find Your Town')}</h2>${cards ? `
    <div class="services-grid">
${cards}
    </div>` : ''}
    <div class="neighborhoods">
${cfg.serviceAreas.map((a) => `      <span class="neighborhood-tag">${esc(a)}</span>`).join('\n')}
    </div>
  </div>
</section>
${faqSection(ctx, { label: ap.faqLabel || 'Common Questions', titleHtml: ap.hubFaqTitleHtml || 'Service Area<br/>Questions, Answered.', faqs: hub.faqs })}
${finalCta(ctx, sp.finalCta)}`;
};
