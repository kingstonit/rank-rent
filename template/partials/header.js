// Red sticky header: logo on the left, click-to-call phone on the right.
module.exports = ({ cfg, t, tel }) => `
<header>
  <div class="header-inner">
    <a class="logo" href="/" style="text-decoration:none">
      <span class="logo-main">${t(cfg.brand.logoMain)}</span>
      <span class="logo-sub">${t(cfg.brand.logoSub)}</span>
    </a>
    <div class="header-cta">
      <a class="phone-number" href="${tel}">${t('{phone}')}</a>
      <span class="phone-label">${t(cfg.header.phoneLabel)}</span>
    </div>
  </div>
</header>`;
