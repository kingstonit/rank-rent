// Footer. The "Licensed & Insured · IICRC Certified" style line renders only
// from config.certifications, so nothing is claimed unless configured.
module.exports = ({ cfg, t, esc, tel, year }) => {
  const serviceLine = [t(cfg.footer.serviceLine), ...cfg.certifications.map((c) => esc(c.label))].join(' · ');
  const disclaimers = cfg.footer.disclaimers.map((d) => `  <p>${t(d)}</p>`).join('\n');
  return `
<footer>
  <p><strong>${t(cfg.brand.footerName)}</strong></p>
  <p>${serviceLine}</p>
  <p style="margin-top:12px;">
    <a href="/privacy/">Privacy Policy</a> &nbsp;·&nbsp;
    <a href="${tel}">${t('{phone}')}</a>
  </p>
  <p style="margin-top:10px;">© ${year} ${t('{businessName}')}. All rights reserved.</p>
${disclaimers}
</footer>`;
};
