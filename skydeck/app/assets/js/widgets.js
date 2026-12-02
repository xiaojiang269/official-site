/* ============================================================
   Shared widgets
   ============================================================ */
window.W = (function () {
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function a(label, act, arg, cls) {
    return `<button class="btn ${cls || ''}" data-act="${act}" data-arg="${esc(arg || '')}">${label}</button>`;
  }
  function sw(on, act, arg, cls) {
    return `<button class="sw ${on ? 'on' : ''} ${cls || ''}" data-act="${act}" data-arg="${esc(arg || '')}" aria-pressed="${on ? 'true' : 'false'}"></button>`;
  }
  function seg(items, act, argPrefix, cls) {
    return `<div class="seg ${cls || ''}">` + items.map(it => {
      const label = it[0], active = it[1], extra = it[2] || '';
      return `<button class="${active ? 'on' : ''}" data-act="${act}" data-arg="${esc((argPrefix ? argPrefix + '|' : '') + extra)}">${label}</button>`;
    }).join('') + '</div>';
  }
  function panel(title, body, opts) {
    opts = opts || {};
    return `<section class="panel ${opts.cls || ''}">
      ${title ? `<div class="panel-head"><span class="ph-title">${title}</span><span class="ph-right">${opts.right || ''}</span></div>` : ''}
      <div class="panel-body ${opts.flush ? 'flush' : ''}">${body}</div>
    </section>`;
  }
  function row(label, value, opts) {
    opts = opts || {};
    return `<div class="row ${opts.cls || ''}"><span class="rl">${label}</span><span class="rr ${opts.mut ? 'mut' : ''}">${value}</span></div>`;
  }
  function kv(k, v) { return `<div class="kval"><span class="k">${k}</span><span class="v">${v}</span></div>`; }
  function badge(text, cls) { return `<span class="badge ${cls || ''}">${text}</span>`; }
  function ledger(k, v, cls) { return `<div class="ledger"><span class="lk">${k}</span><span class="lv ${cls || ''}">${v}</span></div>`; }
  function select(name, options, value, act, arg) {
    return `<select class="sel" data-act="${act}" data-arg="${esc(arg || '')}" data-name="${esc(name)}">` +
      options.map(o => { const v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o;
        return `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`; }).join('') + '</select>';
  }
  function fake(text, cls) { return `<span class="fake-select ${cls || ''}">${text}</span>`; }
  function notice(text, icon) {
    return `<div class="notice">${iconSvg(icon || 'info')}<div>${text}</div></div>`;
  }
  function empty(text) { return `<div class="empty">${text}</div>`; }
  function dv(key, label, cls) {
    return `<div class="d"><div class="k">${label}</div><div class="v ${cls || ''}" data-live="${key}">—</div></div>`;
  }
  function field(label, value, id) {
    return `<div class="field"><div class="fl">${label}</div><div class="fv" ${id ? 'id="' + id + '"' : ''}>${value}</div></div>`;
  }
  function meter(v, cls) {
    return `<div class="meter ${cls || ''}"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></div>`;
  }
  return { esc, a, sw, seg, panel, row, kv, badge, ledger, select, fake, notice, empty, dv, field, meter };
})();
