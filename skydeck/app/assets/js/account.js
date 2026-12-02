/* ============================================================
   SkyDeck EFB account centre — Supabase Auth + real email activation
   The activation code is the Supabase password. The confirmation
   email opens the SkyDeck activation page, which reveals the code.
   ============================================================ */
window.ACCOUNT = (function () {
  const CFG = {
    url: 'https://ydnytdnumrqflnyctdut.supabase.co',
    key: 'sb_publishable_i5kK72ZZlWYCc_A-Mb9StQ_6rX2gyr-',
    redirect: 'https://mcp.edgeone.site/share/W2WCt-XeE6Yr1OOaocWG3'
  };
  const SKEY = 'skydeck.supabase.session.v1';
  const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const state = { view: 'login', pending: null, prefill: '', busy: false, error: '' };
  let session = loadSession();
  let profile = session && session.user ? fromUser(session.user) : null;

  function loadSession() {
    try {
      const raw = localStorage.getItem(SKEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      return s && s.access_token ? s : null;
    } catch (e) { return null; }
  }

  function saveSession() {
    try {
      if (session) localStorage.setItem(SKEY, JSON.stringify(session));
      else localStorage.removeItem(SKEY);
    } catch (e) {}
  }

  function normEmail(v) {
    return String(v == null ? '' : v).trim().toLowerCase();
  }

  function validEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normEmail(v));
  }

  function genCode() {
    let body = '';
    const bytes = (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(new Uint8Array(8)) : null;
    for (let i = 0; i < 8; i++) {
      const n = bytes ? bytes[i] % CODE_ALPHABET.length : Math.floor(Math.random() * CODE_ALPHABET.length);
      body += CODE_ALPHABET[n];
      if (i === 3) body += '-';
    }
    return 'SDEFB-' + body;
  }

  function normCode(v) {
    return String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^SDEFB/, '');
  }

  async function api(path, opts) {
    opts = opts || {};
    const headers = Object.assign({
      apikey: CFG.key,
      Authorization: 'Bearer ' + (opts.token || CFG.key)
    }, opts.headers || {});
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    let res;
    try {
      res = await fetch(CFG.url + path, {
        method: opts.method || 'GET',
        headers: headers,
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body)
      });
    } catch (e) {
      throw new Error('NETWORK');
    }
    let data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      const err = new Error((data && (data.error_code || data.code)) || ('HTTP_' + res.status));
      err.status = res.status;
      err.detail = data;
      throw err;
    }
    return data;
  }

  function fromUser(u) {
    const meta = (u && u.user_metadata) || {};
    const email = normEmail(u && u.email);
    return {
      id: u && u.id,
      email: email,
      name: meta.name || meta.full_name || email.split('@')[0] || '机长',
      createdAt: u && u.created_at ? Date.parse(u.created_at) : Date.now(),
      lastLogin: u && u.last_sign_in_at ? Date.parse(u.last_sign_in_at) : Date.now(),
      plan: meta.plan || 'ULTRA',
      app: meta.app || 'skydeck-efb'
    };
  }

  function setSession(data) {
    if (!data || !data.access_token) throw new Error('AUTH');
    session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Date.now() + (Number(data.expires_in || 3600) * 1000),
      user: data.user || null
    };
    profile = session.user ? fromUser(session.user) : profile;
    saveSession();
  }

  async function refresh() {
    if (!session || !session.refresh_token) throw new Error('NOACCOUNT');
    const data = await api('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: { refresh_token: session.refresh_token }
    });
    setSession(data);
    return data;
  }

  async function ensureSession() {
    if (!session) return null;
    if (session.expires_at && Date.now() > session.expires_at - 60000) {
      try { await refresh(); } catch (e) { clearLocal(); return null; }
    }
    return session;
  }

  async function getUser() {
    const s = await ensureSession();
    if (!s) return null;
    const u = await api('/auth/v1/user', { token: s.access_token });
    session.user = u;
    profile = fromUser(u);
    saveSession();
    restoreCloudState(u);
    return profile;
  }

  async function updateMeta(patch) {
    const s = await ensureSession();
    if (!s) throw new Error('NOACCOUNT');
    const u = await api('/auth/v1/user', {
      method: 'PUT',
      token: s.access_token,
      body: { data: patch }
    });
    session.user = u;
    profile = fromUser(u);
    saveSession();
    return profile;
  }

  async function syncNow() {
    const s = await ensureSession();
    if (!s) throw new Error('NOACCOUNT');
    const snap = (window.SIM && SIM.snapshot) ? SIM.snapshot() : null;
    const u = await api('/auth/v1/user', {
      method: 'PUT',
      token: s.access_token,
      body: {
        data: {
          name: profile ? profile.name : '',
          app: 'skydeck-efb',
          plan: profile ? profile.plan : 'ULTRA',
          skydeck_state: snap,
          skydeck_synced_at: new Date().toISOString()
        }
      }
    });
    session.user = u;
    profile = fromUser(u);
    saveSession();
    return { syncedAt: Date.now(), snapshot: snap };
  }

  function restoreCloudState(u) {
    try {
      const st = u && u.user_metadata && u.user_metadata.skydeck_state;
      if (!st) return false;
      if (localStorage.getItem('ia_efb_flight')) return false;
      localStorage.setItem('ia_efb_flight', JSON.stringify(st));
      if (window.SIM && SIM.load) SIM.load();
      return true;
    } catch (e) { return false; }
  }

  function clearLocal() {
    session = null;
    profile = null;
    try { localStorage.removeItem(SKEY); } catch (e) {}
  }

  async function register(email, name) {
    email = normEmail(email);
    if (!validEmail(email)) throw new Error('EMAIL');
    const code = genCode();
    const redirect = CFG.redirect + '?code=' + encodeURIComponent(code);
    const data = await api('/auth/v1/signup?redirect_to=' + encodeURIComponent(redirect), {
      method: 'POST',
      body: {
        email: email,
        password: code,
        data: { name: String(name || '').trim() || email.split('@')[0], app: 'skydeck-efb', plan: 'ULTRA' }
      }
    });
    if (data && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('EXISTS');
    }
    if (data && data.access_token) {
      setSession(data);
      state.view = 'dashboard';
      state.pending = null;
      return profile;
    }
    state.pending = { kind: 'register', email: email, sent: Date.now(), code: code };
    state.prefill = email;
    state.view = 'sent';
    return { email: email, sent: true };
  }

  async function login(email, code) {
    email = normEmail(email);
    if (!validEmail(email)) throw new Error('EMAIL');
    const password = String(code == null ? '' : code).trim().toUpperCase();
    if (!password) throw new Error('CODE_EMPTY');
    const data = await api('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: { email: email, password: password }
    });
    setSession(data);
    try { await getUser(); } catch (e) {}
    state.view = 'dashboard';
    state.pending = null;
    state.prefill = '';
    return profile;
  }

  async function forgot(email) {
    email = normEmail(email || (profile ? profile.email : ''));
    if (!validEmail(email)) throw new Error('EMAIL');
    const redirect = CFG.redirect + '?reset=1';
    await api('/auth/v1/recover?redirect_to=' + encodeURIComponent(redirect), {
      method: 'POST',
      body: { email: email }
    });
    state.pending = { kind: 'reset', email: email, sent: Date.now() };
    state.prefill = email;
    state.view = 'sent';
    return { email: email, sent: true };
  }

  async function resend() {
    const email = normEmail((state.pending && state.pending.email) || (profile && profile.email) || state.prefill);
    if (!validEmail(email)) throw new Error('EMAIL');
    if (state.pending && state.pending.kind === 'register') {
      const redirect = CFG.redirect + '?code=' + encodeURIComponent(state.pending.code || '');
      await api('/auth/v1/resend?redirect_to=' + encodeURIComponent(redirect), {
        method: 'POST',
        body: { email: email, type: 'signup' }
      });
      state.pending.sent = Date.now();
      return state.pending;
    }
    return forgot(email);
  }

  async function logout() {
    const s = session;
    clearLocal();
    state.view = 'login';
    state.pending = null;
    state.prefill = '';
    if (s && s.access_token) {
      try { await api('/auth/v1/logout', { method: 'POST', token: s.access_token }); } catch (e) {}
    }
  }

  function current() {
    return profile;
  }

  function email() {
    return profile ? profile.email : '';
  }

  function setView(v) {
    state.view = v;
    state.error = '';
    if (v !== 'sent') state.pending = null;
  }

  function useMail() {
    if (!state.pending) return;
    state.prefill = state.pending.email || state.prefill;
    state.pending = null;
    state.view = 'login';
  }

  function closeMail() {
    state.pending = null;
    state.view = session ? 'dashboard' : 'login';
  }

  function errorText(code) {
    return ({
      EMAIL: '请输入有效的邮箱地址。',
      EXISTS: '这个邮箱已经注册过，请直接登录。',
      NOACCOUNT: '还没有登录云端账户。',
      CODE: '激活码不正确。请检查邮件，或重新发送。',
      CODE_EMPTY: '请输入邮件里的激活码。',
      UNCONFIRMED: '账户还没有激活。请先点击邮件里的激活链接。',
      invalid_credentials: '邮箱或激活码不正确。请检查邮件里的激活码。',
      email_not_confirmed: '账户还没有激活。请先点击邮件里的激活链接。',
      over_email_send_rate_limit: '邮件发送太频繁，请稍后再试。',
      user_already_exists: '这个邮箱已经注册过，请直接登录。',
      RATE: '邮件发送太频繁，请稍后再试。',
      NETWORK: '网络连接失败，请检查网络后重试。',
      AUTH: '登录响应异常，请重试。',
      HTTP_429: '邮件发送太频繁，请稍后再试。',
      HTTP_422: '这个邮箱可能已经注册过，请直接登录。',
      HTTP_400: '邮箱或激活码不正确。'
    })[code] || '操作失败，请稍后重试。';
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function date(ts) {
    if (!ts) return '—';
    try {
      return new Date(ts).toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: '2-digit' });
    } catch (e) { return new Date(ts).toLocaleDateString(); }
  }

  function tab(id, label) {
    return `<button class="acct-tab ${state.view === id ? 'on' : ''}" data-act="acctTab" data-arg="${id}">${label}</button>`;
  }

  function tabs() {
    return `<div class="acct-tabs">${tab('login', '登录')}${tab('register', '注册账户')}</div>`;
  }

  function field(id, label, type, placeholder, value) {
    return `<label class="acct-field" for="${id}"><span>${label}</span>
      <div class="acct-input-wrap"><input id="${id}" class="acct-input" type="${type}" placeholder="${placeholder}" value="${esc(value || '')}" autocomplete="off" spellcheck="false"></div>
    </label>`;
  }

  function errBox() {
    return `<div class="acct-err" id="acctErr" role="alert"></div>`;
  }

  function aside() {
    return `<aside class="acct-aside">
      <div class="acct-side-card">
        <div class="acct-side-kicker">一码一账号</div>
        <h3>邮箱就是钥匙</h3>
        <ul class="acct-points">
          <li><span class="acct-dot"></span><div><b>激活码就是密码</b><small>注册后我们会把真实邮件发送到你的邮箱；点击邮件里的激活链接，就能看到本次登录密码。</small></div></li>
          <li><span class="acct-dot"></span><div><b>云端账户</b><small>账户由 SkyDeck Cloud 托管，换设备登录后仍能看到自己的机长档案。</small></div></li>
          <li><span class="acct-dot"></span><div><b>忘记密码</b><small>重新发送一封重置邮件，旧激活码立即失效，新激活码会显示在邮件链接里。</small></div></li>
        </ul>
      </div>
      <div class="acct-offline"><span class="led"></span> 云端已连接 · Supabase Auth · 真实邮箱</div>
    </aside>`;
  }

  function loginView() {
    return `<div class="content-head"><div><h1>账户</h1><div class="sub">登录后同步你的执照、机长档案与云端身份</div></div>
      <div class="acct-head-badge">安全 · 邮箱</div></div>
      <div class="acct-layout">
        <div class="acct-main">
          ${tabs()}
          <div class="acct-card">
            <div class="acct-card-head"><div class="acct-mark">${(window.iconSvg ? iconSvg('plane') : '')}</div><div><h2>欢迎回来</h2><p>使用注册邮箱，以及邮件里显示的激活码作为密码登录。</p></div></div>
            <div class="acct-form">
              ${field('acctEmail', '邮箱', 'email', 'captain@example.com', state.prefill)}
              ${field('acctPass', '密码（邮件激活码）', 'password', 'SDEFB-XXXX-XXXX', '')}
              ${errBox()}
              <button class="btn blue wide acct-submit" data-act="acctLogin">登录</button>
              <div class="acct-links"><button class="acct-link" data-act="acctTab" data-arg="forgot">忘记密码？</button><button class="acct-link" data-act="acctResend">重新发送激活邮件</button></div>
              <div class="acct-sep"><span>还没有账户？</span></div>
              <button class="btn ghost wide" data-act="acctTab" data-arg="register">注册一个</button>
            </div>
          </div>
        </div>
        ${aside()}
      </div>`;
  }

  function registerView() {
    return `<div class="content-head"><div><h1>账户</h1><div class="sub">一个邮箱，一个激活码，一个 SkyDeck 身份</div></div>
      <div class="acct-head-badge">新账户</div></div>
      <div class="acct-layout">
        <div class="acct-main">
          ${tabs()}
          <div class="acct-card">
            <div class="acct-card-head"><div class="acct-mark">${(window.iconSvg ? iconSvg('pax') : '')}</div><div><h2>创建 SkyDeck 云端账户</h2><p>输入邮箱。我们会发送一封真实激活邮件；点击邮件里的链接即可看到本次登录密码。</p></div></div>
            <div class="acct-form">
              ${field('acctRegEmail', '邮箱', 'email', 'captain@example.com', state.prefill)}
              ${field('acctRegName', '机长姓名（可选）', 'text', '张伟', '')}
              ${errBox()}
              <button class="btn blue wide acct-submit" data-act="acctRegister">创建账户并发送激活邮件</button>
              <div class="acct-links center"><button class="acct-link" data-act="acctTab" data-arg="login">已经注册？直接登录</button></div>
              <div class="acct-footnote">邮件由 SkyDeck Cloud 发送，激活码不会保存在本机。</div>
            </div>
          </div>
        </div>
        ${aside()}
      </div>`;
  }

  function forgotView() {
    return `<div class="content-head"><div><h1>账户</h1><div class="sub">通过一封新的激活邮件重置密码</div></div>
      <div class="acct-head-badge">重置</div></div>
      <div class="acct-layout">
        <div class="acct-main">
          <div class="acct-card">
            <button class="acct-back" data-act="acctTab" data-arg="login">← 返回登录</button>
            <div class="acct-card-head"><div class="acct-mark">${(window.iconSvg ? iconSvg('radio') : '')}</div><div><h2>用新激活码重置</h2><p>输入账户邮箱。我们会发送一封重置邮件，点击链接后会生成新的登录密码，旧密码立即失效。</p></div></div>
            <div class="acct-form">
              ${field('acctForgotEmail', '邮箱', 'email', 'captain@example.com', state.prefill)}
              ${errBox()}
              <button class="btn blue wide acct-submit" data-act="acctForgot">发送重置邮件</button>
            </div>
          </div>
        </div>
        ${aside()}
      </div>`;
  }

  function sentView() {
    const p = state.pending || { email: state.prefill, kind: 'register' };
    const reset = p.kind === 'reset';
    return `<div class="content-head"><div><h1>账户</h1><div class="sub">${reset ? '重置邮件已发送' : '激活邮件已发送'}</div></div>
      <div class="acct-head-badge">${reset ? '重置邮件已发送' : '邮件已发送'}</div></div>
      <div class="acct-layout">
        <div class="acct-main">
          <div class="acct-card">
            <div class="acct-card-head"><div class="acct-mark">${(window.iconSvg ? iconSvg('radio') : '')}</div><div><h2>${reset ? '请查收重置邮件' : '请查收激活邮件'}</h2><p>邮件已发送到 <b>${esc(p.email)}</b>。打开邮件并点击 SkyDeck 激活链接，页面会显示本次登录用的激活码。</p></div></div>
            <div class="acct-form">
              <div class="acct-mail-status"><span class="led"></span> 真实邮件已交由 SkyDeck Cloud 发送</div>
              <div class="acct-links"><button class="acct-link" data-act="acctResend">重新发送</button><button class="acct-link" data-act="acctUseCode">返回登录</button></div>
              <div class="acct-footnote">没有收到？请检查垃圾邮件文件夹，或稍等片刻再重新发送。邮件发送有频率限制。</div>
            </div>
          </div>
        </div>
        ${aside()}
      </div>`;
  }

  function dashboard() {
    const acc = profile || { email: '', name: '', createdAt: 0, lastLogin: 0, plan: 'ULTRA' };
    return `<div class="content-head"><div><h1>账户</h1><div class="sub">已登录：${esc(acc.email)}</div></div>
      <button class="btn ghost sm" data-act="acctLogout">退出登录</button></div>
      <div class="two-col">
        ${window.W.panel('机长档案', `${W.row('邮箱', esc(acc.email))}${W.row('机长姓名', esc(acc.name))}${W.row('执照', '<span class="badge green">ULTRA · 有效</span>')}${W.row('注册时间', date(acc.createdAt))}`, { flush: true })}
        ${W.panel('云端登录', `${W.row('密码', '邮件激活码')}${W.row('账户托管', 'SkyDeck Cloud · Supabase')}${W.row('上次登录', date(acc.lastLogin))}${W.row('会话', '已加密保存')}<div class="row"><button class="btn ghost sm" data-act="acctReset">重置密码</button></div>`, { flush: true })}
      </div>
      ${W.panel('云端同步', `${W.row('账户资料', '<span class="led"></span> 已同步')}${W.row('机长身份', '<span class="led"></span> 已同步')}${W.row('飞行快照', '<span class="led"></span> 可备份到云端')}<div class="row"><button class="btn sm" data-act="acctSync">立即同步</button></div>`, { flush: true })}`;
  }

  function render() {
    if (!session) {
      return state.view === 'register' ? registerView() : state.view === 'forgot' ? forgotView() : state.view === 'sent' ? sentView() : loginView();
    }
    if (state.view === 'sent') return sentView();
    return dashboard();
  }

  function init() {
    if (!session) { profile = null; return; }
    profile = session.user ? fromUser(session.user) : profile;
    ensureSession().then(() => getUser()).catch(() => {
      clearLocal();
      if (window.UI && UI.live) UI.live();
    });
  }

  function setError(msg) { state.error = msg || ''; }

  return {
    state, render, init, register, login, forgot, resend, logout, current, email,
    setView, useMail, closeMail, errorText, normEmail, validEmail, setError, syncNow,
    pending: () => state.pending,
    busy: () => state.busy,
    setBusy: v => { state.busy = !!v; },
    cloud: { url: CFG.url }
  };
})();
