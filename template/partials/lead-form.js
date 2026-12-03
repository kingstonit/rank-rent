// Lead form card + submit script.
// If leadFormEndpoint is set, the form POSTs JSON to it. If it is empty, the
// form shows the "please call" message instead of faking a success, so a
// lead is never silently dropped.
// opts.selected: a serviceTypes entry to pre-select (used on service pages).
module.exports = ({ cfg, t, tel, esc, page }, opts = {}) => {
  const f = cfg.leadForm;
  const L = f.labels;
  const options = f.serviceTypes
    .map((d) => `<option${d === opts.selected ? ' selected' : ''}>${t(d)}</option>`)
    .join('\n            ');
  return `
    <div class="form-card">
      <div class="form-card-header">
        <h3>${t(f.title)}</h3>
        <p>${t(f.subtitle)}</p>
      </div>
      <form id="lead-form" data-endpoint="${esc(cfg.leadFormEndpoint || '')}" data-site="${esc(cfg.domain)}" data-page="${esc(page.path)}">
        <div class="form-group">
          <label for="lf-name">${t(L.name)}</label>
          <input id="lf-name" type="text" name="name" placeholder="${t(f.namePlaceholder)}" autocomplete="name" required/>
        </div>
        <div class="form-group">
          <label for="lf-phone">${t(L.phone)}</label>
          <input id="lf-phone" type="tel" name="phone" placeholder="${t(f.phonePlaceholder)}" autocomplete="tel" required/>
        </div>
        <div class="form-group">
          <label for="lf-address">${t(L.address)}</label>
          <input id="lf-address" type="text" name="address" placeholder="${t(f.addressPlaceholder)}" autocomplete="street-address" required/>
        </div>
        <div class="form-group">
          <label for="lf-type">${t(L.type)}</label>
          <select id="lf-type" name="service_type">
            <option value="">— Select one —</option>
            ${options}
          </select>
        </div>
        <div class="form-group">
          <label for="lf-notes">${t(L.notes)}</label>
          <textarea id="lf-notes" name="notes" placeholder="${t(f.notesPlaceholder)}"></textarea>
        </div>
        <input type="text" name="company" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;"/>
        <button type="submit" class="form-submit">${t(f.submitText)}</button>
        <p class="form-note">${t(f.note)}</p>
      </form>
      <div class="success-msg" id="success-msg">
        ${t(f.successText)}
      </div>
      <div class="form-error" id="form-error">
        ${t(f.errorText)} <a href="${tel}">${t('{phone}')}</a>
      </div>
    </div>`;
};

module.exports.script = `
<script>
(function () {
  var form = document.getElementById('lead-form');
  if (!form) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var err = document.getElementById('form-error');
    var ok = document.getElementById('success-msg');
    err.style.display = 'none';
    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    if (data.company) return; // honeypot: bots fill hidden field
    delete data.company;
    data.site = form.dataset.site;
    data.page = form.dataset.page;
    var endpoint = form.dataset.endpoint;
    if (!endpoint) { err.style.display = 'block'; return; }
    var btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); form.style.display = 'none'; ok.style.display = 'block'; })
      .catch(function () { btn.disabled = false; err.style.display = 'block'; });
  });
})();
</script>`;
