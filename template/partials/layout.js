// Page shell: <head> (title, description, canonical, inline CSS, JSON-LD)
// plus the top bar, header, footer and mobile CTA around the page body.
const ctaBar = require('./cta-bar');
const header = require('./header');
const footer = require('./footer');
const leadForm = require('./lead-form');

module.exports = (ctx, { title, description, body }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>${title}</title>
<meta name="description" content="${description}"/>
<link rel="canonical" href="${ctx.canonical}"/>
${ctx.cfg.noindex ? '<meta name="robots" content="noindex"/>\n' : ''}<link rel="preload" href="/fonts/barlow-condensed-900.woff2" as="font" type="font/woff2" crossorigin/>
<link rel="preload" href="/fonts/barlow-400.woff2" as="font" type="font/woff2" crossorigin/>
<style>
${ctx.css}
</style>
<script type="application/ld+json">
${ctx.jsonLd}
</script>
</head>
<body>
${ctaBar.topbar(ctx)}
${header(ctx)}
${body}
${footer(ctx)}
${ctaBar.mobileCta(ctx)}
${leadForm.script}
</body>
</html>
`;
