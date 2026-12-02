/* ============================================================
   UI shell, router, actions, live updates
   ============================================================ */
window.UI = (function () {
  const D = window.DATA, S = SIM.state;
  function F() { return SIM.flight; }
  const temp = { paFilter: 'all', selPA: null, atcSide: 'req', atcTab: 'mine', commsLog: [], mini: false };
  let current = null;
  let toastTimer = 0;

  /* ---------- home ---------- */
  function homeApps() {
    return window.APPS.filter(a => a.id !== 'store');
  }
  function tile(a, dock) {
    return `<button class="app-icon" data-act="openApp" data-arg="${a.id}" title="${a.name}">
      <span class="tile" style="--i1:${a.i1};--i2:${a.i2}">${iconSvg(a.icon)}</span>
      <span class="nm">${a.name}</span></button>`;
  }
  function renderHome() {
    const grid = document.getElementById('appGrid');
    const dock = document.getElementById('dock');
    if (!grid) return;
    grid.innerHTML = homeApps().map(a => tile(a)).join('');
    dock.innerHTML = ['mybrief', 'currentplan', 'map', 'store', 'settings'].map(id => {
      const a = window.APPS_BY_ID[id];
      return `<button class="app-icon" data-act="openApp" data-arg="${a.id}" title="${a.name}">
        <span class="tile" style="--i1:${a.i1};--i2:${a.i2}">${iconSvg(a.icon)}</span></button>`;
    }).join('');
  }

  /* ---------- app window ---------- */
  function appStatus(app) {
    const s = SIM.state, f = SIM.flight;
    if (app.id === 'myflight') {
      if (s.complete) return 'Flight complete · ' + f.number;
      if (s.started) return 'In flight · ' + f.number + ' · ' + f.dep.icao + '–' + f.arr.icao;
      return s.persisted ? 'Flight can be continued' : 'No flight started';
    }
    if (app.id === 'atc') return (s.started ? 'Radio · ' : 'Standby · ') + (s.started ? D.phases[s.phaseIdx].label : '121.650');
    return app.sub;
  }

  function appHTML(app, sub) {
    const nav = (app.nav || []).map(([id, label, ic]) => `<a href="#" data-act="nav" data-arg="${app.id}|${id}" class="${id === sub ? 'on' : ''}">${iconSvg(ic)}<span>${label}</span></a>`).join('');
    return `<div class="winbar">
        <button class="wb-home" data-act="goHome" title="Home">${iconSvg('home')}</button>
        <span class="wb-sq"></span><span class="wb-sq"></span>
        <div class="wintitle">${app.title}</div>
        <div class="win-right">EFB · ${appStatus(app)}</div>
      </div>
      <div class="appbody">
        <aside class="sidebar">
          <div class="sb-title"><h2>${app.title}</h2><span class="sb-icon">${iconSvg('screens')}</span></div>
          <div class="sb-sub">${appStatus(app)}</div>
          <nav class="nav">${nav}</nav>
        </aside>
        <main class="content" id="appContent"></main>
      </div>`;
  }

  function navLabel(app, sub) {
    const item = (app.nav || []).find(n => n[0] === sub);
    return item ? item[1] : app.title;
  }

  function contentHTML(app, sub) {
    const fallback = appHTMLFallback(app, sub);
    let html = fallback;
    if (!/content-head/.test(html)) {
      html = `<div class="content-head"><div><h1>${navLabel(app, sub)}</h1><div class="sub">${app.sub}</div></div></div>` + html;
    }
    return html;
  }

  function appHTMLFallback(app, sub) {
    switch (app.id) {
      case 'myflight':
        if (sub === 'flight') return mainFlight();
        if (sub === 'plan') return flightPlan();
        if (sub === 'gsx') return buildGSX('services');
        if (sub === 'checklist') return buildChecklist();
        if (sub === 'dashboard') return buildDashboard('flight');
        if (sub === 'map') return buildMap();
        if (sub === 'ground') return buildGround('overview');
        if (sub === 'atc') return buildATC('radio');
        if (sub === 'interphone') return buildComms('interphone');
        return buildLogbook('landing');
      case 'mybrief': return buildMyBrief(sub);
      case 'currentplan': return buildCurrentPlan(sub);
      case 'map':
        if (sub === 'airport') return airportDetail();
        if (sub === 'traffic') return buildReal('today');
        return buildMap();
      case 'weather': return buildWeather(sub);
      case 'performance': return buildPerformance(sub);
      case 'atc': return buildATC(sub);
      case 'pa': return buildPA(sub);
      case 'comms': return buildComms(sub);
      case 'ground': return buildGround(sub);
      case 'gsx': return buildGSX(sub);
      case 'pax': return buildPax(sub);
      case 'mycokpit': return buildCockpit(sub);
      case 'capture': return buildCapture();
      case 'hardware': return buildHardware();
      case 'raas': return buildRAAS(sub);
      case 'fo': return buildFO(sub);
      case 'dashboard': return buildDashboard(sub);
      case 'career': return buildCareer(sub);
      case 'logbook': return buildLogbook(sub);
      case 'realflights': return buildReal(sub);
      case 'training': return buildTraining(sub);
      case 'replay': return buildReplay(sub);
      case 'atmosphere': return buildAtmosphere(sub);
      case 'tools': return buildTools(sub);
      case 'settings': return buildSettings(sub);
      case 'store': return buildStore(sub);
      default: return `<div class="empty">App not available</div>`;
    }
  }

  function airportDetail() {
    const ap = F().arr, w = D.metar(ap, new Date().getHours());
    return `<div class="content-head"><div><h1>${ap.icao}</h1><div class="sub">${ap.name} · ${ap.city} · elevation ${ap.elev} ft</div></div>
      <div class="head-actions">${W.a('Set departure', 'wxSetDep', '', 'sm')}</div></div>
      <div class="two-col">
        ${W.panel('Airport information', `${W.row('ICAO', ap.icao)}${W.row('IATA', ap.iata)}${W.row('Name', ap.name)}${W.row('City', ap.city)}${W.row('Magnetic variation', ap.magVar + '°')}${W.row('Transition altitude', ap.transAlt.toLocaleString() + ' ft')}`, { flush: true })}
        ${W.panel('Runways', `${ap.runways.map(r => `<div class="row"><span class="rl">Runway ${r[0]}<br><span class="muted tiny">${r[1]} × ${r[2]} m</span></span><span class="rr">${W.badge('ILS', 'blue')}</span></div>`).join('')}`, { flush: true })}
      </div>
      ${W.panel('Weather', `<div class="wx-raw">${w.raw}</div>`, {})}`;
  }

  function open(appId, sub, opts) {
    const app = window.APPS_BY_ID[appId];
    if (!app) return;
    sub = sub || app.defaultSub || (app.nav[0] && app.nav[0][0]);
    const win = document.createElement('div');
    win.className = 'appwin';
    win.dataset.app = app.id;
    win.innerHTML = appHTML(app, sub);
    const layer = document.getElementById('appLayer');
    layer.innerHTML = '';
    layer.appendChild(win);
    document.getElementById('home').classList.add('away');
    current = { app: app.id, sub };
    renderContent();
    localize(win);
    if (appId === 'map') setTimeout(() => drawMap(document.getElementById('mapCanvas')), 30);
  }

  function renderContent() {
    if (!current) return;
    const app = window.APPS_BY_ID[current.app];
    const host = document.getElementById('appContent');
    if (!host) return;
    const scroll = host.scrollTop;
    const html = contentHTML(app, current.sub);
    host.innerHTML = html;
    /* active nav */
    const win = document.querySelector('.appwin');
    if (win) {
      win.querySelectorAll('.nav a').forEach(a => a.classList.toggle('on', a.dataset.arg === app.id + '|' + current.sub));
      const subEl = win.querySelector('.sb-sub');
      if (subEl) subEl.textContent = S.lang === 'zh' ? I18N.t(appStatus(app)) : appStatus(app);
      const wr = win.querySelector('.win-right');
      if (wr) wr.textContent = 'EFB · ' + (S.lang === 'zh' ? I18N.t(appStatus(app)) : appStatus(app));
    }
    host.scrollTop = scroll;
    mount(host);
    localize(host);
  }

  function mount(host) {
    initPFD(host);
    const map = host.querySelector('#mapCanvas');
    if (map) drawMap(map);
    const nd = host.querySelector('#ndCanvas');
    if (nd) drawND(nd);
  }

  function close() {
    const layer = document.getElementById('appLayer');
    layer.innerHTML = '';
    document.getElementById('home').classList.remove('away');
    current = null;
  }

  function nav(appId, sub) {
    if (!current) return;
    current.sub = sub;
    const title = document.querySelector('.winbar .wintitle');
    const app = window.APPS_BY_ID[current.app];
    if (title) title.textContent = app.title;
    renderContent();
  }

  function captureDraft() {
    const d = S.planDraft;
    if (!d) return;
    const get = id => { const el = document.getElementById(id); return el ? el.value : null; };
    ['planNumber', 'planPax', 'planCruise', 'planGate', 'planStand', 'planRunway', 'planArrRunway'].forEach(id => {
      const v = get(id);
      if (v == null) return;
      if (id === 'planNumber') d.number = v;
      else if (id === 'planPax') d.pax = Number(v);
      else if (id === 'planCruise') d.cruiseAlt = Number(v);
      else if (id === 'planGate') d.gate = v;
      else if (id === 'planStand') d.stand = v;
      else if (id === 'planRunway') d.runway = v;
      else if (id === 'planArrRunway') d.arrRunway = v;
    });
  }

  function closePlanPicker() {
    temp.planPicker = null;
    const root = document.getElementById('planPickerRoot');
    if (root) root.remove();
  }

  function planPickerRows() {
    const p = temp.planPicker;
    if (!p) return [];
    const q = String(p.query || '').trim().toLowerCase();
    let list, label, meta;
    if (p.kind === 'dep' || p.kind === 'arr') {
      list = D.allAirports;
      label = p.kind === 'dep' ? '选择出发机场' : '选择到达机场';
      meta = '全球机场 · 输入 ICAO / IATA / 城市 / 机场名搜索';
      if (q) list = list.filter(a => (a.icao + ' ' + a.iata + ' ' + a.name + ' ' + a.city + ' ' + a.country).toLowerCase().includes(q));
      else list = list.slice(0, 80);
      return { label, meta, items: list.slice(0, 80).map(a => ({
        code: a.icao, title: a.icao + (a.iata ? ' / ' + a.iata : ''), sub: a.name + ' · ' + a.city + ', ' + a.country
      })) };
    }
    if (p.kind === 'airline') {
      list = D.allAirlines; label = '选择航空公司'; meta = '全球航空公司 · 输入 IATA / ICAO / 名称搜索';
      if (q) list = list.filter(a => (a.code + ' ' + a.icao + ' ' + a.name + ' ' + a.call + ' ' + a.hub).toLowerCase().includes(q));
      else list = list.slice(0, 80);
      return { label, meta, items: list.slice(0, 80).map(a => ({
        code: a.code, title: a.code + ' · ' + a.name, sub: [a.icao, a.call, a.hub].filter(Boolean).join(' · ')
      })) };
    }
    list = D.allAircraft; label = '选择机型'; meta = '全球机型 · 输入 ICAO / 机型名搜索';
    if (q) list = list.filter(a => (a.id + ' ' + a.name + ' ' + (a.type || '')).toLowerCase().includes(q));
    else list = list.slice(0, 80);
    return { label, meta, items: list.slice(0, 80).map(a => ({
      code: a.id, title: a.name, sub: [a.id, '乘客 ' + a.pax, '航程 ' + a.range + ' nm'].join(' · ')
    })) };
  }

  function renderPlanPickerList() {
    const body = document.getElementById('planPickerList');
    if (!body) return;
    const r = planPickerRows();
    body.innerHTML = r.items.length ? r.items.map(it => `<button class="picker-item" data-act="pickerChoose" data-arg="${temp.planPicker.kind}|${W.esc(it.code)}"><span class="pi-t">${W.esc(it.title)}</span><span class="pi-s">${W.esc(it.sub)}</span></button>`).join('') : '<div class="picker-empty">没有匹配结果</div>';
  }

  function openPlanPicker(kind) {
    temp.planPicker = { kind, query: '' };
    const old = document.getElementById('planPickerRoot');
    if (old) old.remove();
    const r = planPickerRows();
    const root = document.createElement('div');
    root.id = 'planPickerRoot';
    root.innerHTML = `<div class="picker-overlay" data-act="closePicker"><div class="picker-box">
      <div class="picker-head"><div><h3>${r.label}</h3><div class="picker-meta">${r.meta}</div></div><button class="picker-x" data-act="closePicker">×</button></div>
      <input id="planPickerSearch" class="plan-in" autocomplete="off" placeholder="搜索代码、名称或城市">
      <div id="planPickerList" class="picker-list"></div>
    </div></div>`;
    document.body.appendChild(root);
    renderPlanPickerList();
    setTimeout(() => { const s = document.getElementById('planPickerSearch'); if (s) s.focus(); }, 30);
  }

  /* ---------- toast ---------- */
  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = S.lang === 'zh' && window.I18N ? I18N.t(msg) : msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  /* ---------- PFD ---------- */
  function initPFD(root) {
    const ladder = root.querySelector('#ladder');
    if (!ladder) return;
    let rows = '';
    for (let a = -20; a <= 20; a += 5) {
      if (a === 0) continue;
      const y = 177 - a * 6;
      const w = a % 10 === 0 ? 34 : 18;
      rows += `<line x1="${176 - w}" y1="${y}" x2="${176 - 14}" y2="${y}"/><line x1="${176 + 14}" y1="${y}" x2="${176 + w}" y2="${y}"/>`;
      if (a % 10 === 0) rows += `<text x="${176 + w + 8}" y="${y + 3}" font-size="7" fill="rgba(255,255,255,.85)" font-family="Chivo Mono">${Math.abs(a)}</text>`;
    }
    ladder.innerHTML = rows;
    const speed = root.querySelector('#speedTicks');
    if (speed) {
      let s = '';
      for (let v = 40; v <= 220; v += 10) {
        const y = 155 - (v - 90) * 1.1;
        if (y < 30 || y > 270) continue;
        s += `<line x1="44" y1="${y}" x2="58" y2="${y}" stroke="#3b444e"/><text x="40" y="${y + 3}" text-anchor="end" font-size="7" fill="#8d99a6" font-family="Chivo Mono">${v}</text>`;
      }
      speed.innerHTML = s;
    }
    const altT = root.querySelector('#altTicks');
    if (altT) {
      let s = '';
      for (let v = 0; v <= 40000; v += 500) {
        const y = 155 - (v % 5000 === 0 ? 0 : 0);
        if (v % 5000) continue;
        s += `<text x="356" y="${y}" text-anchor="end" font-size="7" fill="#8d99a6" font-family="Chivo Mono">${(v / 1000)}</text>`;
      }
      altT.innerHTML = '';
    }
    const rose = root.querySelector('#hdgRose');
    if (rose) {
      let s = '';
      for (let h = 0; h < 360; h += 30) {
        s += `<text x="${176 + h * 0}" y="314" font-size="8" fill="#8d99a6" font-family="Chivo Mono">${String(h).padStart(3, '0')}</text>`;
      }
      rose.innerHTML = `<g id="roseInner">${s}</g>`;
    }
  }

  function updatePFD() {
    const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    const d = SIM.data;
    set('spdVal', String(Math.round(d.ias)));
    set('altVal', String(Math.round(d.alt)));
    set('hdgVal', String(Math.round(d.hdg || 0)).padStart(3, '0'));
    set('gsBox', 'GS ' + Math.round(d.gs));
    set('pfdAlt', 'FL' + String(Math.round((d.alt || 0) / 100) * 100).padStart(3, '0'));
    const hz = document.getElementById('horizonGroup');
    const pitch = Math.max(-10, Math.min(10, (d.vs || 0) / 300));
    if (hz) hz.setAttribute('transform', `translate(0 ${pitch * 6})`);
    const fdp = document.getElementById('fdPitch');
    if (fdp) fdp.textContent = 'PITCH ' + pitch.toFixed(1) + '°';
  }

  function drawND(cv) {
    if (!cv) return;
    const rect = cv.getBoundingClientRect(), dpr = devicePixelRatio || 1;
    cv.width = Math.round(rect.width * dpr); cv.height = Math.round(rect.height * dpr);
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = rect.width, h = rect.height, cx = w / 2, cy = h / 2, rad = Math.min(w, h) / 2 - 18;
    ctx.fillStyle = '#0a0d10'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2c3a46'; ctx.lineWidth = 1;
    [0.33, 0.66, 1].forEach(k => { ctx.beginPath(); ctx.arc(cx, cy, rad * k, 0, Math.PI * 2); ctx.stroke(); });
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.strokeStyle = '#3c4c5a'; ctx.stroke();
    const hdg = SIM.data.hdg || 0;
    for (let deg = 0; deg < 360; deg += 10) {
      const a = (deg - 90) * Math.PI / 180;
      const len = deg % 30 === 0 ? 10 : 5;
      ctx.strokeStyle = '#5d6c78';
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); ctx.lineTo(cx + Math.cos(a) * (rad - len), cy + Math.sin(a) * (rad - len)); ctx.stroke();
      if (deg % 30 === 0) {
        ctx.fillStyle = '#9fb0be'; ctx.font = '10px "Chivo Mono", monospace'; ctx.textAlign = 'center';
        ctx.fillText(String(deg).padStart(3, '0'), cx + Math.cos(a) * (rad - 22), cy + Math.sin(a) * (rad - 22) + 3);
      }
    }
    ctx.save(); ctx.translate(cx, cy);
    ctx.strokeStyle = '#39c56a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -rad + 26); ctx.lineTo(0, rad - 30); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 8); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#8fa3b4'; ctx.font = '10px "Chivo Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillText('HDG ' + String(Math.round(hdg)).padStart(3, '0') + '°', 12, h - 12);
    ctx.fillText('ILS 04R · 7.2 nm', 12, 20);
  }

  /* ---------- live ---------- */
  const pad3 = n => String(Math.round(n || 0)).padStart(3, '0');
  function fmtSec(sec) {
    if (!sec || sec < 0) sec = 0;
    sec = Math.round(sec / 60) * 60;
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
    return h ? h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') : String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
  function liveValues() {
    const d = SIM.data, s = S, now = new Date();
    const np = s.nowPlaying;
    const remMin = (() => {
      const r = SIM.remaining();
      const gs = Math.max(140, d.gs || 460);
      return Math.round(r / gs * 3600);
    })();
    return {
      clock: now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      date: now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: '2-digit' }),
      utc: now.toISOString().slice(11, 16) + ' UTC',
      account: (window.ACCOUNT && ACCOUNT.email()) || 'Not signed in',
      gs: String(Math.round(d.gs)),
      ias: String(Math.round(d.ias)),
      tas: String(Math.round(d.tas)),
      alt: Math.round(d.alt).toLocaleString(),
      ra: String(Math.round(d.ra)),
      hdg: pad3(d.hdg),
      vs: (d.vs > 0 ? '+' : '') + Math.round(d.vs),
      fpm: (d.fpm > 0 ? '+' : '') + Math.round(d.fpm),
      oat: String(Math.round(d.oat)),
      phaseNow: 'Current: ' + D.phases[s.phaseIdx].label,
      currentPA: np ? np.name + ' · ' + np.langLabel : '—',
      progressState: s.started ? (s.complete ? 'Completed' : (s.paused ? 'Paused' : 'In flight')) : 'Not started',
      flightTime: fmtSec(s.flightTime),
      remainingTime: remMin ? Math.floor(remMin / 60) + ':' + String(remMin % 60).padStart(2, '0') : '--:--',
      etaTime: new Date(Date.now() + remMin * 60000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      distanceRemaining: SIM.remaining().toLocaleString() + ' nm',
      goArounds: s.goArounds ? String(s.goArounds) : '—',
      cruiseAlt: s.cruiseAlt || F().cruiseAlt.toLocaleString(),
      paxBoarded: String(s.pax.boarded),
      paxTotal: String(s.pax.total),
      paxCalls: String(s.pax.calls),
      paxMood: String(Math.round(s.pax.mood)),
      paxRating: s.pax.rating ? String(s.pax.rating) : '—',
      ccBoarding: s.pax.boarded + '/' + s.pax.total,
      ccDoors: s.phaseIdx >= 1 ? 'All closed' : 'Boarding',
      ccService: s.phaseIdx >= 4 ? 'In progress' : 'Not started',
      ccReady: s.phaseIdx >= 2 ? 'Yes' : '—',
      atcTx: np ? 'Transmitting · ' + np.name : 'Standby · ' + facility(),
      mapPos: SIM.position().lat.toFixed(2) + '°N ' + SIM.position().lon.toFixed(2) + '°E',
      foLast: temp.foLast || '—',
      miniNow: np ? np.name : 'No announcement playing',
      miniMeta: np ? np.langLabel + ' · ' + (np.id ? 'playing' : '') : 'Ready',
      resumeNote: s.started ? 'In flight · FL' + Math.round((s.cruiseAlt || F().cruiseAlt) / 100) + ' · ' + F().dep.city + ' → ' + F().arr.city + ' · ' + F().pax + ' passengers' : s.persisted ? 'The last flight has not ended: ' + s.persisted.flight.number + ' · ' + s.persisted.flight.dep + '–' + s.persisted.flight.arr : 'Ready when you are · start a flight to connect the crew, ATC and cabin.'
    };
  }
  function facility() {
    const p = D.phases[S.phaseIdx].id;
    return p === 'ready' || p === 'taxi_out' ? 'Hongqiao Ground' : p === 'takeoff' || p === 'landing' ? 'Tower' : p === 'climb' ? 'Departure' : p === 'approach' ? 'Approach' : 'Control';
  }

  function live() {
    const v = liveValues();
    document.querySelectorAll('[data-live]').forEach(el => {
      const k = el.dataset.live;
      if (k === 'progressFill') { el.style.width = (S.progress * 100).toFixed(1) + '%'; return; }
      if (k === 'progressDot') { el.style.left = (S.progress * 100).toFixed(1) + '%'; return; }
      const val = v[k];
      if (val == null) return;
      const shown = S.lang === 'zh' && window.I18N ? I18N.t(val) : val;
      if (el.textContent !== shown) el.textContent = shown;
    });
    updatePFD();
    const seats = document.querySelectorAll('[data-act="paxSeat"]');
    if (seats.length) {
      S.seatMap.forEach((p, i) => {
        const el = seats[i];
        if (!el) return;
        el.className = 'seat ' + (p.boarded ? p.kind : 'empty') + (p.bell ? ' bell' : '');
      });
    }
    const eq = document.querySelector('.mini-eq');
    if (eq) eq.classList.toggle('on', !!S.nowPlaying);
    const mapEl = document.getElementById('mapCanvas');
    if (mapEl && Date.now() % 2 === 0) drawMap(mapEl);
    const nd = document.getElementById('ndCanvas');
    if (nd) drawND(nd);
  }

  /* ---------- actions ---------- */
  function acctVal(id) {
    const el = document.getElementById(id);
    return el ? el.value : '';
  }
  function acctError(err) {
    const msg = ACCOUNT.errorText(err && err.message ? err.message : err);
    const el = document.getElementById('acctErr');
    if (el) { el.textContent = msg; el.classList.add('show'); }
    else toast(msg);
  }
  function acctButton(text) {
    return document.querySelector(`[data-act="${text}"]`);
  }
  function acctStart(text) {
    if (ACCOUNT.busy()) return false;
    ACCOUNT.setBusy(true);
    const b = acctButton(text);
    if (b) { b.disabled = true; b.dataset.old = b.textContent; b.textContent = '处理中…'; }
    return true;
  }
  function acctEnd(text) {
    ACCOUNT.setBusy(false);
    const b = acctButton(text);
    if (b) { b.disabled = false; if (b.dataset.old) b.textContent = b.dataset.old; }
  }

  const ACT = {
    noop() {},
    openAccount() { open('settings', 'account'); },
    acctTab(arg) { ACCOUNT.setView(arg); renderContent(); },
    async acctLogin() {
      if (!acctStart('acctLogin')) return;
      try {
        const acc = await ACCOUNT.login(acctVal('acctEmail'), acctVal('acctPass'));
        renderContent(); live(); toast('已登录：' + acc.email);
      } catch (e) { acctError(e); acctEnd('acctLogin'); }
    },
    async acctRegister() {
      if (!acctStart('acctRegister')) return;
      try {
        await ACCOUNT.register(acctVal('acctRegEmail'), acctVal('acctRegName'));
        renderContent(); live(); toast('激活邮件已发送，请查收邮箱');
      } catch (e) { acctError(e); acctEnd('acctRegister'); }
    },
    async acctForgot() {
      if (!acctStart('acctForgot')) return;
      try {
        const email = acctVal('acctForgotEmail') || (ACCOUNT.current() ? ACCOUNT.email() : '');
        await ACCOUNT.forgot(email);
        renderContent(); toast('重置邮件已发送，请查收邮箱');
      } catch (e) { acctError(e); acctEnd('acctForgot'); }
    },
    async acctResend() {
      try {
        await ACCOUNT.resend();
        renderContent(); toast('邮件已重新发送，请查收邮箱');
      } catch (e) { acctError(e); }
    },
    acctUseCode() {
      ACCOUNT.useMail(); renderContent();
      const p = document.getElementById('acctPass');
      if (p) p.focus();
    },
    acctCopyCode() { toast('激活码已复制'); },
    async acctSync() {
      try { await ACCOUNT.syncNow(); renderContent(); toast('飞行快照已同步到云端'); }
      catch (e) { acctError(e); }
    },
    acctMailClose() { ACCOUNT.closeMail(); renderContent(); },
    async acctLogout() {
      try { await ACCOUNT.logout(); } catch (e) {}
      renderContent(); live(); toast('已退出登录');
    },
    async acctReset() {
      const email = ACCOUNT.email();
      try { await ACCOUNT.logout(); } catch (e) {}
      ACCOUNT.setView('forgot'); ACCOUNT.state.prefill = email; renderContent(); live(); toast('请通过邮件重置密码');
    },
    closeApp() { close(); },
    goHome() { close(); },
    openApp(arg) { const [id, sub] = arg.split('|'); open(id, sub); },
    nav(arg) { const [app, sub] = arg.split('|'); nav(app, sub); },
    startFlight() { AUDIO.init(); AUDIO.resume(); SIM.start(); renderContent(); toast('Flight ' + F().number + ' started'); },
    stopFlight() { SIM.stop(); renderContent(); toast('Flight stopped · ' + F().number); },
    pauseFlight() { SIM.pause(); },
    continue() {
      if (SIM.continueFlight()) { open('myflight', 'flight'); toast('Flight continued · ' + F().number); }
      else toast('No flight to continue');
    },
    discard() { SIM.stop(); close(); toast('Flight discarded'); },
    setPhase(arg) { SIM.setPhase(Number(arg), { jump: true }); syncPhase(); renderContent(); },
    cycleLight(arg) { SIM.cycleLight(arg); renderContent(); },
    cruiseAlt(arg) { F().cruiseAlt = Math.max(10000, Math.min(45000, F().cruiseAlt + Number(arg))); SIM.save(); renderContent(); },
    paFilter(arg) { temp.paFilter = arg; renderContent(); },
    selectPA(arg) { temp.selPA = arg; renderContent(); },
    togglePA(arg) {
      const a = DATA.announcements.find(x => x.id === arg);
      if (a) { a.auto = !a.auto; renderContent(); toast(a.name + (a.auto ? ' will play automatically' : ' will not play automatically')); }
    },
    paSource(arg) {
      const a = DATA.announcements.find(x => x.id === arg);
      if (!a) return;
      a.source = a.source === 'tts' ? 'record' : a.source === 'record' ? 'none' : 'tts';
      renderContent();
    },
    paChime(arg) {
      const a = DATA.announcements.find(x => x.id === arg);
      if (!a) return;
      const seq = ['none', 'ding', 'dong', 'dingdong'];
      a.chime = seq[(seq.indexOf(a.chime) + 1) % seq.length];
      renderContent();
    },
    paBgm(arg) {
      const a = DATA.announcements.find(x => x.id === arg);
      if (!a) return;
      a.bgm = !a.bgm; renderContent();
    },
    paAutoAll(arg) {
      const list = DATA.announcements.filter(a => a.phase === arg);
      const anyOn = list.some(a => a.auto);
      list.forEach(a => a.auto = !anyOn);
      renderContent();
      toast('Automatic playback for ' + list.length + ' announcements set to ' + (anyOn ? 'off' : 'on'));
    },
    selectAnnouncement() {},
    playPA(arg) {
      const id = arg || temp.selPA;
      if (!id) { toast('Select an announcement first'); return; }
      AUDIO.init(); AUDIO.resume();
      SIM.playById(id, { manual: true });
    },
    pausePA() { AUDIO.pauseSpeaking(); },
    resumePA() { AUDIO.resumeSpeaking(); },
    stopPA() { SIM.stopPA(); toast('PA stopped'); },
    paSetChime(arg) { const a = DATA.announcements.find(x => x.id === temp.selPA); if (a) { a.chime = arg; renderContent(); } },
    paSetBgm(arg) { const a = DATA.announcements.find(x => x.id === temp.selPA); if (a) { a.bgm = arg === 'on'; renderContent(); } },
    setPASound(arg) { S.pa.sound = arg; renderContent(); },
    setPALang(arg) { S.pa.lang = arg; renderContent(); },
    setVoiceSource(arg) { S.pa.voice = arg; renderContent(); },
    togglePAAuto() { S.pa.auto = !S.pa.auto; renderContent(); },
    togglePAChime() { S.pa.chime = !S.pa.chime; renderContent(); },
    togglePABgm() { S.pa.bgm = !S.pa.bgm; renderContent(); },
    setRate(arg) { S.rate = Number(arg); renderContent(); toast('Time scale ' + arg + '×'); },
    setTheme(arg) { S.theme = arg; applyTheme(); renderContent(); },
    setThemeSel(arg) { S.theme = arg; applyTheme(); renderContent(); },
    toggleMini() { temp.mini = !temp.mini; S.miniPanel = temp.mini; mini(); renderContent(); },
    closeMini() { temp.mini = false; mini(); },
    miniPlay() { if (S.lastPA) SIM.playById(S.lastPA.id); },
    bgmPlay() { AUDIO.init(); AUDIO.startBGM(); toast('Boarding music started'); },
    bgmStop() { AUDIO.stopBGM(); toast('Boarding music stopped'); },
    ambiencePlay() { AUDIO.init(); AUDIO.startAmbience(); toast('Cabin ambience started'); },
    ambienceStop() { AUDIO.stopAmbience(); },
    setBgmPack(arg) { toast('Boarding music pack selected'); },
    atcReq(arg) { AUDIO.init(); SIM.atcRequest(arg); renderATC(); },
    atcSide(arg) { temp.atcSide = arg; renderContent(); },
    atcTab(arg) { temp.atcTab = arg; toast(arg === 'other' ? 'Showing other aircraft on frequency' : arg === 'cpdlc' ? 'CPDLC data link' : 'Showing my aircraft'); renderContent(); },
    atcConnect() { SIM.atcAdd('atc', 'Hongqiao Ground', 'China Eastern 501, radar contact, frequency 121.650.'); renderATC(); toast('ATC connected · Hongqiao Ground 121.650'); },
    atcTransfer() { toast('Frequency transferred'); },
    nextFreq() { SIM.state.atcFreq.com1 = SIM.state.atcFreq.com1 === '121.650' ? '118.100' : '121.650'; renderContent(); },
    copyLog() { copyText(SIM.state.atcLog.map(m => m.who + ': ' + m.text).join('\n')); },
    cpdlcLogon() { SIM.cpdlc('LOGON ACCEPTED · Shanghai Control · 125.900'); renderContent(); },
    cpdlcClearance() { SIM.cpdlc('CLIMB TO FL350 · REPORT LEAVING PIKAS'); renderContent(); },
    comms(arg) { commsAction(arg); },
    groundCall(arg) { SIM.atcAdd('atc', 'Ground Crew', arg === 'push' ? 'Pushback approved, brakes released, tail west.' : 'Engine start approved, start number two.'); toast('Ground crew: ' + (arg === 'push' ? 'pushback approved' : 'engine start approved')); },
    clearComms() { temp.commsLog = []; renderContent(); },
    foToggle(arg) { SIM.toggleFO(arg); renderContent(); },
    foTest() { AUDIO.init(); AUDIO.speak('V one. Rotate. V two. Positive rate, gear up.', 'en-US', {}); toast('First officer test call'); },
    foGroupTest(arg) { const g = D.foGroups.find(x => x.id === arg); if (g) { AUDIO.init(); AUDIO.speak(g.calls[0].t, 'en-US', {}); temp.foLast = g.calls[0].t; renderContent(); } },
    toggleAllFO() { D.foGroups.forEach(g => S.foOn[g.id] = true); renderContent(); toast('All call-out groups enabled'); },
    paxSeat(arg) {
      const p = S.seatMap[Number(arg)];
      if (p) toast(p.name + ' · seat ' + p.seat + ' · ' + (p.boarded ? 'on board' : 'not boarded') + ' · mood ' + p.mood + '%');
    },
    paxBell() {
      const p = S.seatMap.find(s => s.boarded) || S.seatMap[0];
      if (p) { p.bell = true; S.pax.calls++; renderContent(); setTimeout(() => { p.bell = false; }, 8000); toast('Call bell · seat ' + p.seat); }
    },
    raasTest() {
      AUDIO.init();
      const lines = ['Approaching runway three six left', 'On runway three six left', 'Seven thousand seven hundred eighty four metres remaining'];
      lines.forEach((t, i) => setTimeout(() => { AUDIO.chime('ding'); setTimeout(() => AUDIO.speak(t, 'en-US', { rate: 1 }), 500); }, i * 3600));
      toast('RAAS self test');
    },
    raasCall() { AUDIO.init(); AUDIO.speak('Approaching runway three six left', 'en-US', {}); },
    gsLoad(arg) { toast('Ground services load: ' + arg); },
    gsContent(arg) { toast('Ground services content: ' + arg); },
    gsAction() { toast('Jet bridges re-docked'); },
    gsxService(arg) { SIM.toggleService(arg); renderContent(); },
    gsxAll() { ['fuel', 'catering', 'baggage', 'boarding'].forEach(k => S.services[k] = 1); renderContent(); toast('All services requested'); },
    editPlan() {
      if (S.started) { toast('航班正在运行，请先停止航班再修改飞行计划'); return; }
      S.planEdit = true;
      S.planDraft = {
        dep: F().dep.icao, arr: F().arr.icao, airline: F().airline.code, aircraft: F().aircraft.id,
        runway: F().runway, arrRunway: F().arrRunway || F().arr.runways[0][0],
        number: F().number, pax: F().pax, cruiseAlt: F().cruiseAlt, gate: F().gate, stand: F().stand
      };
      renderContent();
    },
    cancelPlan() {
      S.planEdit = false;
      S.planDraft = null;
      renderContent();
      toast('已取消飞行计划修改');
    },
    pickPlan(kind) {
      if (!S.planEdit || !S.planDraft) { toast('请先点击编辑计划'); return; }
      openPlanPicker(kind);
    },
    closePicker() { closePlanPicker(); },
    pickerChoose(arg) {
      const [kind, code] = String(arg || '').split('|');
      const d = S.planDraft;
      if (!d) { closePlanPicker(); return; }
      captureDraft();
      if (kind === 'dep' || kind === 'arr') {
        const ap = D.allAirports.find(a => a.icao === code);
        if (!ap) return;
        if (kind === 'dep') { d.dep = code; d.runway = ap.runways[0][0]; }
        else { d.arr = code; d.arrRunway = ap.runways[0][0]; }
      } else if (kind === 'airline') {
        const a = D.allAirlines.find(x => x.code === code);
        if (!a) return;
        d.airline = code;
        const m = String(d.number || '').match(/([0-9]+)\s*$/);
        d.number = a.code + ' ' + ((m && m[1]) || a.flight || '101');
      } else if (kind === 'aircraft') {
        const ac = D.allAircraft.find(x => x.id === code);
        if (!ac) return;
        d.aircraft = code;
        d.pax = Math.max(1, Math.min(Number(d.pax) || ac.pax, ac.pax));
      }
      closePlanPicker();
      renderContent();
    },
    savePlan() {
      if (S.started) { toast('航班正在运行，请先停止航班再修改飞行计划'); return; }
      const val = id => { const el = document.getElementById(id); return el ? el.value : null; };
      const d = S.planDraft;
      if (!document.getElementById('planNumber') || !d) { toast('编辑表单未打开'); return; }
      const res = SIM.updateFlightPlan({
        number: val('planNumber'), dep: d.dep, arr: d.arr, airlineCode: d.airline,
        aircraftId: d.aircraft, pax: val('planPax'), cruiseAlt: val('planCruise'),
        gate: val('planGate'), stand: val('planStand'),
        runwayId: val('planRunway'), arrRunwayId: val('planArrRunway')
      });
      if (!res || !res.ok) { toast((res && res.error) || '飞行计划保存失败'); return; }
      S.planEdit = false;
      S.planDraft = null;
      renderContent();
      toast('飞行计划已更新 · ' + F().number + ' · ' + F().dep.icao + ' → ' + F().arr.icao);
    },
    importPlan() { toast('SimBrief OFP imported · ' + F().number + ' · ' + F().distance + ' nm'); },
    sendPlan() { toast('Flight plan sent to ATC and MyFlight'); },
    newPlan() { toast('New plan started'); },
    setDep() {}, setArr() {}, setAircraft() {}, setAirline() {},
    checkUpdate() { if (window.SKY_UPDATER) window.SKY_UPDATER.check({ manual: true }); else toast('更新模块未加载'); },
    perfRecalc() {
      const inputs = document.querySelectorAll('.perf-in');
      const p = SIM.state.perf || {};
      inputs.forEach(i => p[i.dataset.k] = Number(i.value));
      SIM.state.perf = p;
      renderContent();
      toast('Take-off data recalculated');
    },
    resetChecklist() { S.checklistDone = {}; renderContent(); toast('Checklist reset'); },
    setLang(arg) { S.lang = arg; applyLang(); renderHome(); renderContent(); toast(arg === 'zh' ? '界面语言：中文' : 'Interface language: English'); },
    setVoice() {}, volume() {},
    testChime(arg) { AUDIO.init(); AUDIO.chime(arg); },
    testSpeech() { AUDIO.init(); AUDIO.chime('dingdong'); setTimeout(() => AUDIO.speak('Ladies and gentlemen, welcome aboard. 女士们、先生们，欢迎登机。', 'en-US', {}), 800); },
    refreshWx() { renderContent(); toast('Weather refreshed'); },
    wxSelect(arg) { SIM.setAirports(F().dep.icao, arg); renderContent(); toast('Arrival set to ' + arg); },
    wxSetDep() { SIM.setAirports(F().arr.icao, F().dep.icao); renderContent(); toast('Departure set to ' + F().dep.icao); },
    storeInstall(arg) { const p = D.store.find(x => x.id === arg); toast((p ? p.name : 'Pack') + ' downloaded'); },
    mapCentre() { drawMap(document.getElementById('mapCanvas')); },
    setDepSel() {}, sendToBrief() {},
    goMyBrief() { open('mybrief', 'plan'); },
    closeAll() {}
  };

  function copyText(t) {
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('Radio log copied'), () => toast('Copy failed'));
    else toast('Copy not available');
  }

  function commsAction(kind) {
    const f = F(), now = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const lines = {
      call: [['cap', 'Captain', 'Cabin, this is the flight deck. Cabin report, please.'], ['purser', 'Cabin Crew', 'Captain, boarding is complete, 154 passengers on board. Cabin is secure and ready for take-off.']],
      turb: [['cap', 'Captain', 'Cabin crew, we are expecting light turbulence. Secure the cabin and seat the passengers.'], ['purser', 'Cabin Crew', 'Copied, cabin secured, seat belt sign on.']],
      turbover: [['cap', 'Captain', 'Cabin crew, turbulence has passed. You may resume the service.'], ['purser', 'Cabin Crew', 'Thank you captain, resuming the service.']],
      delay: [['cap', 'Captain', 'Cabin crew, we are holding for a slot. Expect thirty five minutes.'], ['purser', 'Cabin Crew', 'Copied, we will inform the passengers.']],
      report: [['purser', 'Cabin Crew', 'Captain, cabin report: all passengers seated, one passenger feeling unwell, no medical assistance required yet.'], ['cap', 'Captain', 'Copied, thank you. Keep me informed.']]
    };
    (lines[kind] || []).forEach((l, i) => setTimeout(() => {
      temp.commsLog.push({ role: l[0], who: l[1], text: l[2], time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) });
      if (l[0] === 'purser') AUDIO.chime('ding');
      renderContent();
      const log = document.getElementById('commsLog');
      if (log) log.scrollTop = log.scrollHeight;
    }, i * 2200));
  }

  function renderATC() {
    const log = document.getElementById('atcLog');
    if (!log) return;
    log.innerHTML = SIM.state.atcLog.map(window.atcBubbleHTML).join('') || '<div class="empty">No radio traffic yet.</div>';
    log.scrollTop = log.scrollHeight;
  }

  function mini() {
    const el = document.getElementById('miniPanel');
    if (!el) return;
    if (!temp.mini) { el.hidden = true; return; }
    el.hidden = false;
    live();
  }

  function applyTheme() {
    const screen = document.getElementById('screen');
    screen.dataset.theme = S.theme || 'night';
  }
  function applyLang() {
    document.body.dataset.lang = S.lang || 'en';
    document.querySelectorAll('.content, .home-grid, .dock, .appwin').forEach(localize);
  }

  /* ---------- phase sync ---------- */
  function syncPhase() {
    const strip = document.querySelector('[data-phase-strip]');
    if (strip) strip.querySelectorAll('.ph').forEach((el, i) => {
      el.classList.toggle('on', i === S.phaseIdx);
      el.classList.toggle('done', i < S.phaseIdx);
    });
    live();
  }

  /* ---------- localization (main chrome) ---------- */
  const ZH = {
    'MyFlight': '我的航班', 'MyBrief Plan': '计划', 'Current Plan': '当前计划', 'Map': '地图', 'Weather': '天气', 'Performance': '性能',
    'ATC': '管制', 'PA': '客舱广播', 'Crew Comms': '机组通讯', 'Ground Services': '地面服务', 'GSX': 'GSX', 'Passengers': '乘客',
    'MyCockpit': '驾驶舱面板', 'Panel Capture': '面板采集', 'Cockpit Hardware': '驾驶舱硬件', 'RAAS': '跑道警报', 'First Officer': '副驾驶',
    'Dashboard': '仪表板', 'Career': '生涯', 'Logbook': '飞行记录', 'Real Flights': '真实航班', 'Flight Training': '飞行训练',
    'Replay': '回放', 'Atmosphere': '氛围', 'Tools': '工具', 'Settings': '设置', 'App Store': '应用商店',
    'Flight': '航班', 'Flight Plan': '飞行计划', 'Checklist': '检查单', 'Ground comms': '地面通讯', 'Cabin Interphone': '客舱内话',
    'Landing & Score': '着陆与评分', 'Airport': '机场', 'Traffic': '交通', 'Briefing': '简报', 'Take-off': '起飞', 'Landing': '着陆',
    'Radio': '无线电', 'Flight Board': '航班看板', 'Background Music': '背景音乐', 'Aircraft Settings': '飞机设置', 'Comms Settings': '通讯设置',
    'Overview': '总览', 'My Aircraft': '我的飞机', 'Aircraft profiles': '机型档案', 'Airport profiles': '机场档案', 'Services & People': '服务与人员',
    'Jet bridges': '廊桥', 'Services': '服务', 'Cabin': '客舱', 'Cabin setup': '客舱设置', 'Captain announcements': '机长广播',
    'Passenger results': '乘客评价', 'Cabin layouts': '客舱布局', 'PFD': '主飞行显示', 'ND': '导航显示', 'EICAS': '发动机显示', 'Systems': '系统',
    'Displays': '显示器', 'Devices': '设备', 'Callouts': '喊话', 'Sound': '声音', 'How to Call': '如何喊话', 'Which Callouts': '喊话项目',
    'Engines': '发动机', 'Jobs': '任务', 'Roster': '排班', 'Licence': '执照', 'Own airline': '自有航司', 'Flights': '航班',
    'Landing Analysis': '着陆分析', 'Statistics': '统计', 'Today': '今日', 'Search': '搜索', 'Scenarios': '场景', 'Progress': '进度',
    'Recordings': '记录', 'Playback': '回放', 'Theme': '主题', 'Effects': '效果', 'Unit Converter': '单位换算', 'Nav Log': '导航记录',
    'Sunrise / Sunset': '日出/日落', 'General': '通用', 'Account': '账号', 'Audio': '音频', 'Simulation': '模拟', 'About': '关于',
    'Official PA': '官方广播包', 'Installed': '已安装', 'Vouchers': '兑换券',
    'Start Flight': '开始航班', 'Stop Flight': '停止航班', 'Continue Flight': '继续航班', 'Discard': '放弃', 'Reset': '重置',
    'Import SimBrief': '导入 SimBrief', 'Send to ATC': '发送给管制', 'Generate OFP': '生成 OFP', 'New plan': '新建计划',
    'Recalculate': '重新计算', 'Self test': '自检', 'Test call-outs': '测试喊话', 'Test': '测试', 'Play': '播放', 'Pause': '暂停',
    'Resume': '继续', 'Stop': '停止', 'Clear': '清空', 'Refresh': '刷新', 'Copy log': '复制记录', 'Connect': '连接',
    'Read back': '复诵', 'Say again': '再说一遍', 'Other requests': '其他请求', 'Logon': '登录', 'Request clearance': '请求许可',
    'Call the cabin': '呼叫客舱', 'Turbulence': '颠簸', 'Turbulence over': '颠簸结束', 'Delay': '延误', 'Cabin report': '客舱报告',
    'Call bell test': '呼唤铃测试', 'Seat map': '座位图', 'Request all services': '请求全部服务', 'Call': '呼叫', 'Cancel': '取消',
    'Cloud backup': '云端备份', 'Export': '导出', 'Restore purchases': '恢复购买', 'Download': '下载', 'Use': '使用', 'Apply': '应用',
    'Flight Info': '航班信息', 'Airport Weather': '机场天气', 'Before Start': '起飞前', 'Flight Phase': '飞行阶段', 'Flight Progress': '飞行进度',
    'External Lights': '外部灯光', 'Internal Lights': '内部灯光', 'Controls': '控制', 'Selected Announcement': '已选广播',
    'Announcements': '广播列表', 'Airline': '航空公司', 'Announcement Language': '广播语言', 'Voice Source': '语音来源',
    'Chime': '提示音', 'BGM': '背景音乐', 'Source': '来源', 'Automatic / PA': '自动/广播', 'ATC Instructions': '管制指令',
    'Requests': '请求', 'Frequencies': '频率', 'CPDLC': '数据链', 'Cabin status': '客舱状态', 'Boarding': '登机', 'Doors': '舱门',
    'Cabin Service': '客舱服务', 'Cabin Ready': '客舱就绪', 'Units': '单位', 'Interface language': '界面语言',
    'Take-off Performance': '起飞性能', 'Landing Performance': '着陆性能', 'Inputs': '输入', 'Result': '结果',
    'Aircraft': '飞机', 'Passengers': '乘客', 'Distance': '距离', 'Cruise Level': '巡航高度', 'Current PA': '当前广播'
  };
  function localize(root) {
    if (!root || S.lang !== 'zh' || !window.I18N) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n => {
      const v = n.nodeValue;
      if (v && v.trim()) {
        const tv = I18N.t(v);
        if (tv !== v) n.nodeValue = tv;
      }
    });
    root.querySelectorAll('[title],[placeholder]').forEach(el => {
      ['title', 'placeholder'].forEach(a => {
        const v = el.getAttribute(a);
        if (v) el.setAttribute(a, I18N.t(v));
      });
    });
  }

  /* ---------- events ---------- */
  function bind() {
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el) return;
      if (el.tagName === 'SELECT') return;
      if (e.target.closest('.picker-box') && !e.target.closest('.picker-box [data-act]')) return;
      const act = el.dataset.act, arg = el.dataset.arg || '';
      if (!ACT[act]) return;
      e.preventDefault();
      e.stopPropagation();
      AUDIO.init(); AUDIO.resume();
      ACT[act](arg, el);
    });
    document.addEventListener('dblclick', e => {
      const el = e.target.closest('[data-dbl]');
      if (!el) return;
      const [act, arg] = el.dataset.dbl.split('|');
      if (ACT[act]) { AUDIO.init(); AUDIO.resume(); ACT[act](arg); }
    });
    document.addEventListener('change', e => {
      const el = e.target.closest('select[data-act]');
      if (!el) return;
      const act = el.dataset.act, val = el.value;
      if (act === 'setAirline') { SIM.setAirline(val); renderContent(); }
      else if (act === 'setDep') { SIM.setAirports(val, F().arr.icao); renderContent(); }
      else if (act === 'setArr') { SIM.setAirports(F().dep.icao, val); renderContent(); }
      else if (act === 'setAircraft') { SIM.setAircraft(val); renderContent(); }
      else if (act === 'setLang') { S.lang = val; applyLang(); renderHome(); renderContent(); }
      else if (act === 'setThemeSel') { S.theme = val; applyTheme(); renderContent(); }
      else if (act === 'setVoice') { AUDIO.set('voiceName', val); toast('Voice set to ' + (val || 'Automatic')); }
      else if (act === 'perfSet') { const p = SIM.state.perf || {}; p[el.dataset.name || el.name] = val; SIM.state.perf = p; }
    });
    document.addEventListener('input', e => {
      if (e.target.id === 'planPickerSearch' && temp.planPicker) {
        temp.planPicker.query = e.target.value;
        renderPlanPickerList();
        return;
      }
      const r = e.target.closest('input[type=range][data-act]');
      if (r) AUDIO.set(r.dataset.arg, Number(r.value) / 100);
      const conv = e.target.closest('.conv-in');
      if (conv) {
        const v = Number(conv.value) || 0, k = conv.dataset.k;
        const map = { ft: ['m', v * .3048, 0], m: ['ft', v * 3.28084, 0], kt: ['kmh', v * 1.852, 0], kmh: ['kt', v / 1.852, 0], kg: ['lb', v * 2.20462, 0], lb: ['kg', v / 2.20462, 0] };
        const out = conv.parentElement.parentElement.querySelector('.conv-in[data-k="' + map[k][0] + '"]');
        if (out) out.value = Math.round(map[k][1]);
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (temp.planPicker) { closePlanPicker(); return; }
        if (window.ACCOUNT && ACCOUNT.pending()) { ACCOUNT.closeMail(); renderContent(); }
        else close();
        return;
      }
      if (e.key === 'Enter') {
        const id = e.target && e.target.id;
        if (id === 'acctEmail' || id === 'acctPass') { e.preventDefault(); ACT.acctLogin(); }
        else if (id === 'acctRegEmail' || id === 'acctRegName') { e.preventDefault(); ACT.acctRegister(); }
        else if (id === 'acctForgotEmail') { e.preventDefault(); ACT.acctForgot(); }
      }
    });
    window.addEventListener('resize', fit);
  }

  function fit() {
    const w = window.innerWidth, h = window.innerHeight;
    const ratio = w / h;
    const dev = document.getElementById('device');
    let sx, sy;
    if (ratio >= 1.2 && ratio <= 2.6) {
      sx = w / 1280;
      sy = h / 800;
    } else {
      const scale = Math.min(w / 1280, h / 800);
      sx = sy = scale;
    }
    dev.style.position = 'absolute';
    dev.style.left = '50%';
    dev.style.top = '50%';
    dev.style.transformOrigin = 'center center';
    dev.style.transform = 'translate(-50%,-50%) scale(' + sx + ',' + sy + ')';
  }

  /* ---------- sim events ---------- */
  function initSimEvents() {
    SIM.on('phase', p => { syncPhase(); if (current) renderContent(); });
    SIM.on('toast', m => toast(m));
    SIM.on('atc', () => renderATC());
    SIM.on('pa', np => {
      live();
      const miniNow = document.querySelector('[data-live="miniNow"]');
      if (miniNow) miniNow.textContent = np ? np.name : 'No announcement playing';
    });
    SIM.on('fo', d => { temp.foLast = d.text; });
    SIM.on('complete', () => { toast('Flight complete · score ' + (S.score ? S.score.total : '—')); if (current && (current.app === 'logbook' || current.sub === 'score')) renderContent(); });
    SIM.on('start', () => { if (current) renderContent(); });
    SIM.on('stop', () => { if (current) renderContent(); });
  }

  let locTimer = null, locBusy = false;
  function watchLocalize() {
    const layer = document.getElementById('appLayer');
    if (!layer) return;
    new MutationObserver(() => {
      if (S.lang !== 'zh' || locBusy || !window.I18N) return;
      clearTimeout(locTimer);
      locTimer = setTimeout(() => {
        const wins = layer.querySelectorAll('.appwin');
        const win = wins[wins.length - 1];
        if (!win) return;
        locBusy = true; localize(win); locBusy = false;
      }, 120);
    }).observe(layer, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    if (window.ACCOUNT) ACCOUNT.init();
    renderHome();
    fit();
    bind();
    initSimEvents();
    applyTheme();
    applyLang();
    watchLocalize();
    setInterval(live, 500);
    if (SIM.state.persisted && SIM.state.persisted.started) toast('A flight can be continued from MyFlight');
  }

  return { boot, open, close, nav, toast, temp, live, renderContent, fit, localize };
})();
