// Service page (/<slug>/).
// Hero (breadcrumb, H1, intro, call button) → trust bar → body copy with a
// sidebar (quote form + other services) → FAQ accordion → areas strip →
// related services → closing quote band.
// On mobile the sidebar stacks under the body copy.
// Hub pages (services that other services name as "parent") also list their
// sub-services; sub-pages show Home › Services › Parent › Page.
const { hero, trustBar, serviceCards, finalCta, areasStrip, breadcrumb, faqSection } = require('../partials/sections');
const leadForm = require('../partials/lead-form');

module.exports = (ctx) => {
  const { cfg, t, raw, esc, service: s } = ctx;
  const sp = cfg.servicePage;
  const others = cfg.services.filter((o) => o.slug !== s.slug);
  const children = cfg.services.filter((o) => o.parent === s.slug);

  const subServices = children.length
    ? `

<!-- SUB-SERVICES -->
<section class="section services-section">
  <div class="section-inner">
    <div class="section-label">${t(sp.childrenLabel || '{serviceTitle}')}</div>
    <h2 class="section-title">${raw(sp.childrenTitleHtml || 'What We Handle')}</h2>
    <div class="services-grid">
${serviceCards(ctx, children)}
    </div>
  </div>
</section>`
    : '';

  const sidebarLinks = others
    .map((o) => `          <li><a href="/${o.slug}/">${esc(o.icon || '')} ${t(o.title)}</a></li>`)
    .join('\n');

  const faqs = faqSection(ctx, { label: sp.faqLabel, titleHtml: sp.faqTitleHtml, faqs: s.faqs });

  // Related: config list of slugs; else, for a sub-page, its parent and
  // siblings first; else the next three services in order.
  const bySlug = Object.fromEntries(cfg.services.map((o) => [o.slug, o]));
  let pool = others.filter((o) => o.parent !== s.slug); // a hub's children are already listed above
  if (s.parent) {
    const family = [bySlug[s.parent], ...others.filter((o) => o.parent === s.parent)];
    pool = [...family, ...others.filter((o) => !family.includes(o))];
  }
  const related = (s.related && s.related.length ? s.related.map((slug) => bySlug[slug]) : pool).slice(0, 3);

  return `${hero(ctx, {
    breadcrumbHtml: breadcrumb(ctx),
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
</section>${subServices}
${faqs}
${areasStrip(ctx, { label: sp.areasLabel, titleHtml: sp.areasTitleHtml, linkText: sp.areasLinkText })}
${related.length ? `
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
` : ''}${finalCta(ctx, sp.finalCta)}`;
};
