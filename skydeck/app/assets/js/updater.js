/* SkyDeck EFB — remote update check */
(function () {
  if (window.SKY_PLATFORM === "web") {
    window.SKY_VERSION = '1.2.4';
    window.SKY_UPDATER = { check: async function () { return { ok: true, update: false, web: true }; }, version: function () { return '1.2.4'; } };
    return;
  }
  window.SKY_VERSION = '1.2.4';
  var MANIFEST = 'https://xiaojiang269.github.io/official-site/skydeck/version.json';
  var current = function () { return window.SKY_VERSION || '1.2.4'; };
  function newer(a, b) {
    var pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
    for (var i = 0; i < 3; i++) { if ((pa[i] || 0) > (pb[i] || 0)) return true; if ((pa[i] || 0) < (pb[i] || 0)) return false; }
    return false;
  }
  function platform() { return /Android/i.test(navigator.userAgent || '') ? 'android' : 'windows'; }
  function bar(release) {
    var old = document.getElementById('skyUpdateBar');
    if (old) old.remove();
    var url = release[platform()] || release.page;
    var el = document.createElement('div');
    el.id = 'skyUpdateBar';
    el.innerHTML = '<div class="sub-up-t">发现新版本 <b>' + String(release.version || '') + '</b></div>' +
      '<div class="sub-up-s">' + String(release.notes || 'SkyDeck EFB 已推送新版本') + '</div>' +
      '<div class="sub-up-a"><a href="' + url + '" target="_blank" rel="noopener">立即更新</a>' +
      '<button type="button" data-up-close>稍后</button></div>';
    document.body.appendChild(el);
    el.querySelector('[data-up-close]').onclick = function () { el.remove(); };
  }
  async function check(opts) {
    opts = opts || {};
    try {
      var r = await fetch(MANIFEST + '?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var d = await r.json();
      if (newer(d.version, current())) {
        bar(d);
        if (window.UI && UI.toast) UI.toast('发现新版本 ' + d.version + '，可在更新条中直接下载');
        return { ok: true, update: true, release: d };
      }
      if (opts.manual && window.UI && UI.toast) UI.toast('已是最新版本 ' + current());
      return { ok: true, update: false };
    } catch (e) {
      if (opts.manual && window.UI && UI.toast) UI.toast('检查更新失败，请稍后再试');
      return { ok: false, error: String(e && e.message || e) };
    }
  }
  window.SKY_UPDATER = { check: check, version: current };
  window.addEventListener('load', function () { setTimeout(function () { check({ silent: true }); }, 2200); });
})();
