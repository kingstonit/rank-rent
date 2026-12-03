// Urgency CTAs: the top bar above the header and the sticky mobile call bar.
module.exports = {
  topbar: ({ cfg, t, tel }) => `
<div class="topbar">
  ${t(cfg.home.topbarText)} <a href="${tel}">${t(cfg.home.topbarLinkText)}</a>
</div>`,

  mobileCta: ({ t, tel }) => `
<div class="mobile-cta">
  <a href="${tel}">⚡ Call Now — ${t('{phone}')} — Available 24/7</a>
</div>`,
};
