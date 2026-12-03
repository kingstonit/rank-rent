// Call-to-action bars.
// topbar: optional strip above the header (config.topBar.enabled). Emergency
//   sites use it for urgency; planned-purchase sites can switch it off.
// mobileCta: sticky call bar on phones, text from config.mobileCta.text.
module.exports = {
  topbar: ({ cfg, t, tel }) => {
    const tb = cfg.topBar || {};
    if (!tb.enabled) return '';
    const link = tb.linkText ? ` <a href="${tel}">${t(tb.linkText)}</a>` : '';
    return `
<div class="topbar">
  ${t(tb.text)}${link}
</div>`;
  },

  mobileCta: ({ cfg, t, tel }) => `
<div class="mobile-cta">
  <a href="${tel}">${t(cfg.mobileCta.text)}</a>
</div>`,
};
