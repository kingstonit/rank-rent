// Town page (/service-area/<town>/), e.g. /service-area/wexford-pa/.
// Hero (Home › Service Area › Town) → trust bar → body copy for this town with
// a sidebar (quote form + other towns) → services offered here → areas strip
// → closing CTA. Tokens available in copy: {town}, {county}.
const { hero, trustBar, serviceCards, finalCta, areasStrip, breadcrumb, faqSection } = require('../partials/sections');
const leadForm = require('../partials/lead-form');

module.exports = (ctx) => {
  const { cfg, t, raw, esc, area: a } = ctx;
  const ap = cfg.areaPage || {};
  const sp = cfg.servicePage || {};

  // Other built town pages first (linked), so visitors can hop between towns.
  const otherTowns = cfg.areaPages.filter((o) => o.slug !== a.slug && o.bodyHtml);
  const townLinks = otherTowns
    .map((o) => `          <li><a href="/${o.slug}/">📍 ${esc(o.town)}</a></li>`)
    .join('\n');
  // Services shown on a town page: areaPage.serviceSlugs if set (e.g. when
  // every service sits under one hub), else the top-level services.
  const topLevel = ap.serviceSlugs
    ? ap.serviceSlugs.map((slug) => cfg.services.find((s) => s.slug === slug)).filter(Boolean)
    : cfg.services.filter((s) => !s.parent);

  return `${hero(ctx, {
    breadcrumbHtml: breadcrumb(ctx),
    headlineHtml: a.h1Html || ap.defaultH1Html || '{niche}<br/><span>in {town}, {state}</span>',
    sub: a.intro || ap.defaultIntro || '',
    withForm: false,
    withFeatures: false,
  })}
${trustBar(ctx)}

<!-- BODY -->
<section class="section">
  <div class="section-inner content-grid">
    <article class="prose">
${raw(a.bodyHtml)}
    </article>
    <aside class="sidebar">${leadForm(ctx, {})}${townLinks ? `
      <div class="sidebar-links">
        <h3>${t(ap.otherTownsTitle || 'Other Areas We Serve')}</h3>
        <ul>
${townLinks}
        </ul>
      </div>` : ''}
    </aside>
  </div>
</section>

<!-- SERVICES IN THIS TOWN -->
<section class="section services-section">
  <div class="section-inner">
    <div class="section-label">${t(ap.servicesLabel || 'Services in {town}')}</div>
    <h2 class="section-title">${raw(ap.servicesTitleHtml || 'What We Do in {town}')}</h2>
    <div class="services-grid${topLevel.length > 6 ? ' services-grid--4' : ''}">
${serviceCards(ctx, topLevel)}
    </div>
  </div>
</section>
${faqSection(ctx, { label: ap.faqLabel || 'Common Questions', titleHtml: ap.faqTitleHtml || '{town}<br/>Questions, Answered.', faqs: a.faqs })}
${areasStrip(ctx, { label: sp.areasLabel || 'Areas We Serve', titleHtml: sp.areasTitleHtml || 'Serving {city}', linkText: sp.areasLinkText })}
${finalCta(ctx, sp.finalCta)}`;
};
