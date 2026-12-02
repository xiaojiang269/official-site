/* ============================================================
   Screens — flight, dispatch, plan, checklist, performance
   ============================================================ */
window.SCREENS = window.SCREENS || {};
window.SCREENS_SYNC = window.SCREENS_SYNC || {};

(function () {
  const S = () => SIM.state, F = () => SIM.flight, D = window.DATA;

  function tstr(dt) { return dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }
  function airportField(code, cls) {
    const ap = D.allAirports.find(a => a.icao === code) || D.airports[0];
    return `<span class="fake-select ${cls || ''}">${ap.icao}</span>`;
  }

  function meta(ap, seed) { return D.metar(ap, seed); }

  function weatherBlock(code, label) {
    const ap = D.allAirports.find(a => a.icao === code) || D.airports[0];
    const w = meta(ap, new Date().getHours());
    return `
      <div class="wx-block">
        <div class="wx-head"><span>${label} · ${ap.city}</span><span class="wx-icao">${ap.icao} — ${tstr(new Date())}</span></div>
        <div class="metar-card">
          <div class="compass">
            <div class="wind-arrow" style="--wd:${w.dir}deg"></div>
            <div class="wval">${String(w.dir).padStart(3, '0')}/${String(w.spd).padStart(2, '0')}</div>
          </div>
          <div class="weather-grid w3">
            <div class="wg">Wind</div><div class="wg">Visibility</div><div class="wg">Cloud</div>
            <div class="wg v">${String(w.dir).padStart(3, '0')}/${w.spd}${w.gust ? 'G' + w.gust : ''}</div><div class="wg v">${w.vis === '9999' ? '10 km' : '6 km'}</div><div class="wg v">${w.clouds.split(' ')[0]}</div>
          </div>
        </div>
        <div class="weather-grid wx-low">
          <div class="wg">QNH</div><div class="wg">Temp</div><div class="wg">Dew</div><div class="wg">Weather</div>
          <div class="wg v">${w.qnh}</div><div class="wg v">${w.temp}°C</div><div class="wg v">${w.dew}°C</div><div class="wg v">NOSIG</div>
        </div>
      </div>`;
  }

  /* ---------------- MyFlight ---------------- */
  window.flightHeader = function (opts) {
    const f = F(), s = S();
    opts = opts || {};
    const running = s.started;
    return `<div class="content-head mf-head">
      <div class="mf-title">
        <h1>Flight</h1>
        <div class="sub">${f.aircraft.name} · ${f.number}<br>
          <span class="mf-note" data-live="resumeNote">${s.started ? 'In flight · FL' + Math.round(f.cruiseAlt / 100) + ' · ' + f.dep.city + ' → ' + f.arr.city + ' · ' + f.pax + ' passengers' : s.persisted ? 'The last flight has not ended: ' + s.persisted.flight.number + ' · ' + s.persisted.flight.dep + '–' + s.persisted.flight.arr : 'Ready when you are · start a flight to connect the crew, ATC and cabin.'}</span>
        </div>
      </div>
      <div class="hdr-data">
        ${W.dv('gs', 'GS')}${W.dv('ias', 'IAS')}${W.dv('tas', 'TAS')}${W.dv('alt', 'ALT')}${W.dv('ra', 'RA')}${W.dv('hdg', 'HDG')}${W.dv('vs', 'V/S')}${W.dv('fpm', 'FPM', 'warn')}
      </div>
      <div class="head-actions">
        ${W.a('Discard', 'discard', '', 'ghost sm')}
        ${W.a('Continue Flight', 'continue', '', 'sm')}
        ${running ? W.a('Stop Flight', 'stopFlight', '', 'red sm') : W.a('Start Flight', 'startFlight', '', 'blue sm')}
      </div>
    </div>`;
  };

  function phaseStrip() {
    const s = S();
    return `<div class="panel"><div class="panel-head"><span class="ph-title">Flight Phase</span>
      <span class="ph-right"><span class="muted" data-live="phaseNow">Current: ${D.phases[s.phaseIdx].label}</span></span></div>
      <div class="phase-strip" data-phase-strip>
        ${D.phases.map((p, i) => `<div class="ph ${i === s.phaseIdx ? 'on' : ''} ${i < s.phaseIdx ? 'done' : ''}" data-act="setPhase" data-arg="${i}"><span>${p.label}</span><i></i></div>`).join('')}
      </div></div>`;
  }

  function progressPanel() {
    const f = F(), s = S();
    return `<div class="panel"><div class="panel-head"><span class="ph-title">Flight Progress</span>
      <span class="ph-right"><span data-live="progressState">${s.started ? 'In flight' : 'Not started'}</span></span></div>
      <div class="panel-body">
        <div class="dep-arr">
          <div class="da"><div class="k">DEP</div><div class="code">${f.dep.icao}</div><div class="city">${f.dep.city}</div></div>
          <div class="progress-line">
            <div class="track"></div>
            <div class="fill" data-live="progressFill" style="width:${(s.progress * 100).toFixed(1)}%"></div>
            <div class="dot" data-live="progressDot" style="left:${(s.progress * 100).toFixed(1)}%"></div>
          </div>
          <div class="da right"><div class="k">ARR</div><div class="code">${f.arr.icao}</div><div class="city">${f.arr.city}</div></div>
        </div>
        <div class="time-grid">
          <div class="tg"><div class="k">Local</div><div class="v" data-live="clock">--:--</div></div>
          <div class="tg"><div class="k">UTC</div><div class="v" data-live="utc">--:--</div></div>
          <div class="tg"><div class="k">Flight Time</div><div class="v" data-live="flightTime">00:00</div></div>
          <div class="tg"><div class="k">Remaining</div><div class="v" data-live="remainingTime">--:--</div></div>
          <div class="tg"><div class="k">ETA</div><div class="v" data-live="etaTime">--:--</div></div>
          <div class="tg"><div class="k">Distance Remaining</div><div class="v" data-live="distanceRemaining">${f.distance} nm</div></div>
          <div class="tg"><div class="k">Go-arounds</div><div class="v" data-live="goArounds">—</div></div>
        </div>
      </div></div>`;
  }

  const LIGHT_GROUPS = {
    external: [['nav', 'NAV'], ['bcn', 'BCN'], ['land', 'LAND'], ['taxi', 'TAXI'], ['nose', 'NOSE'], ['strobe', 'STROBE'], ['logo', 'LOGO'], ['wing', 'WING'], ['rwy', 'RWY']],
    internal: [['belt', 'BELT'], ['smk', 'SMK'], ['emer', 'EMER']]
  };

  function lightCell(k, label) {
    const v = S().lights[k];
    const cls = v === 'ON' ? (k === 'land' ? 'on-red' : k === 'belt' || k === 'smk' ? 'on-green' : 'on-blue') : '';
    return `<div class="light-cell"><div class="ln">${label}<span class="led ${v === 'ON' ? '' : v === 'AUTO' ? 'amber' : 'off'}"></span></div>
      <div class="lbtns">${['OFF', 'ON', 'AUTO'].map(x => `<button class="${v === x ? 'on ' + cls : ''}" data-act="cycleLight" data-arg="${k}">${x}</button>`).join('')}</div></div>`;
  }

  window.lightsPanels = function () {
    return `<div class="lights-wrap">
      <div class="panel"><div class="panel-head"><span class="ph-title">External Lights</span><span class="ph-right"><span class="badge">AUTO</span></span></div>
        <div class="lights-grid">${LIGHT_GROUPS.external.map(([k, l]) => lightCell(k, l)).join('')}</div></div>
      <div class="panel"><div class="panel-head"><span class="ph-title">Internal Lights</span><span class="ph-right"><span class="badge">CABIN</span></span></div>
        <div class="lights-grid internal">${LIGHT_GROUPS.internal.map(([k, l]) => lightCell(k, l)).join('')}</div></div>
    </div>`;
  };

  function mainFlight() {
    const f = F(), s = S(), d = SIM.data;
    const dep = f.dep, arr = f.arr;
    return `
    ${flightHeader()}
    <div class="mf-grid">
      <div>
        <section class="panel">
          <div class="panel-head"><span class="ph-title">Flight Info</span><span class="ph-right muted">TA ${Math.round(f.cruiseAlt + 1000).toLocaleString()} ft / TL ${Math.round((dep.transAlt || 11000) / 1000) * 1000} ft</span></div>
          <div class="panel-body">
            <div class="safety-card">
              <div class="sc1"><span>油断一秒</span><span>怪我一生</span></div>
              <div class="big">安全<span>+</span>第一</div>
              <div class="six">Safety First</div>
            </div>
            <div class="two-col" style="gap:8px">
              <div class="field"><div class="fl">Airline Code</div><div class="fv">${f.airline.code} / ${f.airline.icao}</div></div>
              <div class="field"><div class="fl">Flight Number</div><div class="fv">${f.number}</div></div>
            </div>
            <div class="row" style="margin-top:8px;padding-left:0;padding-right:0">
              <span class="rl">Cruise Level</span>
              <span class="rr"><b class="mono">${f.cruiseAlt.toLocaleString()}</b> ft
                <button class="ico-btn" data-act="cruiseAlt" data-arg="-1000">−</button>
                <button class="ico-btn" data-act="cruiseAlt" data-arg="1000">+</button></span>
            </div>
            ${W.row('Boarding', '<span class="badge green">By GSX</span>')}
            ${W.row('Current PA', '<span class="pa-current" data-live="currentPA">—</span>')}
          </div>
        </section>
      </div>

      <div>
        <section class="panel">
          <div class="panel-head"><span class="ph-title">Airport Weather</span><span class="ph-right muted">METAR</span></div>
          <div class="panel-body wx-body">
            ${weatherBlock(dep.icao, 'DEP · ' + dep.city)}
            ${weatherBlock(arr.icao, 'ARR · ' + arr.city)}
          </div>
        </section>
      </div>

      <div>
        <section class="panel">
          <div class="panel-head"><span class="ph-title">Before Start</span><span class="ph-right muted">STATUS</span></div>
          <div class="panel-body" style="padding:0">
            ${[['Simulator', 'Connected', 'green'], ['Aircraft', f.aircraft.name, 'green'], ['GSX', 'Connected', 'green'], ['Airline Code', s.started ? f.airline.code + ' / ' + f.airline.icao : 'Not set', s.started ? 'green' : 'off'], ['Airports', s.started ? f.dep.icao + '–' + f.arr.icao : 'Not set', s.started ? 'green' : 'off'], ['Cruise Level', s.started ? 'FL' + Math.round(f.cruiseAlt / 100) : 'Not set', s.started ? 'green' : 'off']].map(x => W.row(x[0], `<span class="led ${x[2] === 'green' ? '' : 'off'}" style="margin-right:7px"></span>${x[1]}`)).join('')}
            <div class="hint" style="padding:6px 12px 10px">A simple flight needs the three items above: a flight started from a plan does not.</div>
          </div>
        </section>
      </div>
    </div>

    ${phaseStrip()}
    ${progressPanel()}
    ${lightsPanels()}`;
  }

  /* MyFlight · flight plan */
  function flightPlan() {
    const f = F(), s = S(), editing = !!s.planEdit;
    const d = editing ? (s.planDraft || {}) : null;
    const dep = editing && d.dep ? (D.allAirports.find(a => a.icao === d.dep) || f.dep) : f.dep;
    const arr = editing && d.arr ? (D.allAirports.find(a => a.icao === d.arr) || f.arr) : f.arr;
    const airline = editing && d.airline ? (D.allAirlines.find(a => a.code === d.airline) || f.airline) : f.airline;
    const ac = editing && d.aircraft ? (D.allAircraft.find(a => a.id === d.aircraft) || f.aircraft) : f.aircraft;
    const runway = editing ? (d.runway || dep.runways[0][0]) : f.runway;
    const arrRwy = editing ? (d.arrRunway || arr.runways[0][0]) : (f.arrRunway || f.arr.runways[0][0]);
    const number = editing ? (d.number || f.number) : f.number;
    const pax = editing ? (d.pax || f.pax) : f.pax;
    const cruiseAlt = editing ? (d.cruiseAlt || f.cruiseAlt) : f.cruiseAlt;
    const gate = editing ? (d.gate || f.gate) : f.gate;
    const stand = editing ? (d.stand || f.stand) : f.stand;
    const depRwy = dep.runways.some(r => r[0] === runway) ? runway : dep.runways[0][0];
    const arrRwy2 = arr.runways.some(r => r[0] === arrRwy) ? arrRwy : arr.runways[0][0];
    const editField = (label, view, control) => `<div class="field"><div class="fl">${label}</div><div class="fv">${editing ? control : view}</div></div>`;
    const input = (id, value, type, extra) => `<input id="${id}" class="plan-in" type="${type || 'text'}" value="${W.esc(value)}" ${extra || ''}>`;
    const pick = (kind, label) => `<button class="plan-pick" data-act="pickPlan" data-arg="${kind}"><span>${W.esc(label)}</span><span class="pick-caret">⌄</span></button>`;
    const select = (id, options, value) => `<select id="${id}" class="sel" data-act="noop" style="width:100%;height:24px">` + options.map(o => {
      const v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o;
      return `<option value="${W.esc(v)}" ${v === value ? 'selected' : ''}>${W.esc(l)}</option>`;
    }).join('') + '</select>';
    const depRwyOptions = dep.runways.map(r => [r[0], r[0] + ' · ' + r[1] + ' m']);
    const arrRwyOptions = arr.runways.map(r => [r[0], r[0] + ' · ' + r[1] + ' m']);

    return `
      <div class="content-head"><div><h1>飞行计划</h1><div class="sub">${f.number} · ${f.dep.icao} → ${f.arr.icao} · ${f.distance} 海里 · 巡航 ${f.cruiseAlt.toLocaleString()} 英尺</div></div>
        <div class="head-actions">${editing
          ? W.a('计算并应用', 'savePlan', '', 'blue sm') + W.a('取消', 'cancelPlan', '', 'sm')
          : W.a('编辑计划', 'editPlan', '', 'blue sm') + W.a('导入 SimBrief', 'importPlan', '', 'sm') + W.a('发送管制', 'sendPlan', '', 'sm')}</div></div>
      ${editing ? `<div class="notice" style="margin-bottom:10px">${iconSvg('info')}<div>先从全球数据库中选好航空公司、机型、出发和到达机场，再点“计算并应用”。选择期间航路和距离不会变。</div></div>` : ''}
      ${s.started && !editing ? `<div class="notice" style="margin-bottom:10px">${iconSvg('info')}<div>航班正在运行，修改飞行计划前请先停止航班。</div></div>` : ''}
      <div class="two-col" style="margin-bottom:10px">
        ${W.panel('航班', `<div class="plan-grid">
          ${editField('航空公司', `${f.airline.code} · ${f.airline.name}`, pick('airline', `${airline.code} · ${airline.name}`))}
          ${editField('航班号', f.number, input('planNumber', number, 'text', 'maxlength="12" autocomplete="off"'))}
          ${editField('机型', f.aircraft.name, pick('aircraft', `${ac.name} · ${ac.id}`))}
          ${editField('乘客', `${f.pax} / ${f.aircraft.pax}`, input('planPax', pax, 'number', 'min="1" max="' + ac.pax + '" step="1"'))}
          ${editField('巡航高度', `${f.cruiseAlt.toLocaleString()} ft`, input('planCruise', cruiseAlt, 'number', 'min="10000" max="45000" step="500"'))}
        </div>`)}
        ${W.panel('运行飞行计划', `
          ${W.row('轮挡时间', SIM.fmtHours(f.blockMin * 60))}
          ${W.row('航程油量', Math.round(f.distance * 9 / 100) * 100 + ' kg')}
          ${W.row('备份油', '45 min · 3,200 kg')}
          ${W.row('备降场', f.arr.icao === 'ZSHC' ? 'ZSPD' : 'ZSHC')}
        `)}
      </div>
      <div class="two-col">
        ${W.panel('出发', `
          ${W.row('机场', editing ? pick('dep', `${dep.icao} · ${dep.city}`) : `${f.dep.icao} · ${f.dep.name}`)}
          ${W.row('跑道', editing ? select('planRunway', depRwyOptions, depRwy) : f.runway)}
          ${W.row('登机口', editing ? input('planGate', gate, 'text', 'maxlength="8" autocomplete="off"') : f.gate)}
          ${W.row('过渡高度', dep.transAlt.toLocaleString() + ' ft')}
        `)}
        ${W.panel('到达', `
          ${W.row('机场', editing ? pick('arr', `${arr.icao} · ${arr.city}`) : `${f.arr.icao} · ${f.arr.name}`)}
          ${W.row('跑道', editing ? select('planArrRunway', arrRwyOptions, arrRwy2) : arrRwy)}
          ${W.row('进近', 'ILS ' + arrRwy2)}
          ${W.row('停机位', editing ? input('planStand', stand, 'text', 'maxlength="8" autocomplete="off"') : f.stand)}
        `)}
      </div>
      ${W.panel('航路', `
        <div class="table-wrap"><table class="tbl"><thead><tr><th>航点</th><th>航迹</th><th>距离</th><th>高度层</th><th>预计时间</th></tr></thead><tbody>
        ${routeRows()}
        </tbody></table></div>`, { flush: true })}
      ${W.panel('飞机与机组', `
        <div class="two-col">
          <div>${W.row('机型', f.aircraft.name)}${W.row('注册号', 'B-20' + (1234 + s.phaseIdx))}${W.row('乘客', f.pax + ' / ' + f.aircraft.pax)}${W.row('机组', '2 飞行机组 · 8 客舱')}</div>
          <div>${W.row('机长', f.captain)}${W.row('乘务长', f.purser)}${W.row('日期', new Date().toLocaleDateString('zh-CN'))}${W.row('计划状态', editing ? '编辑中 — 尚未计算' : '已保存')}</div>
        </div>
      `)}`;
  }

  function routeRows() {
    const f = F();
    const pts = f.route;
    const total = D.gcDist(f.dep, f.arr) || 1;
    let acc = 0;
    return pts.map((p, i) => {
      if (i > 0) acc += D.gcDist(pts[i - 1], p);
      const track = i === 0 ? '—' : Math.round(D.bearing(pts[i - 1], p)) + '°';
      const ete = Math.round(acc / 460 * 60);
      return `<tr><td>${i === 0 ? f.dep.icao : (i === pts.length - 1 ? f.arr.icao : p.icao)}</td><td class="num">${track}</td><td class="num">${i === 0 ? '—' : Math.round(acc)} nm</td><td>${i === 0 ? 'GND' : (i === pts.length - 1 ? '—' : 'FL' + Math.round(f.cruiseAlt / 100))}</td><td class="num">${i === 0 ? '—' : '0' + Math.floor(ete / 60) + ':' + String(ete % 60).padStart(2, '0')}</td></tr>`;
    }).join('');
  }

  window.mainFlight = mainFlight;
  window.flightPlan = flightPlan;
  window.SCREENS.myflight = function (sub) {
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
  };

  /* Checklist */
  window.buildChecklist = function () {
    const s = S();
    return `
      <div class="content-head"><div><h1>Checklist</h1><div class="sub">${F().aircraft.name} · attached by aircraft type · items the aircraft can read tick themselves</div></div>
        <div class="head-actions">${W.a('Reset', 'resetChecklist', '', 'sm')}</div></div>
      ${D.checklists.map(cl => {
        const done = cl.items.filter((it, i) => s.checklistDone[cl.phase + ':' + i] || s.phaseIdx > D.phases.findIndex(p => p.id === cl.phase)).length;
        return W.panel(`${cl.name} <span class="muted" style="font-weight:400">· ${done}/${cl.items.length}</span>`, `<div class="panel-body flush">${cl.items.map((it, i) => {
          const on = s.checklistDone[cl.phase + ':' + i] || s.phaseIdx > D.phases.findIndex(p => p.id === cl.phase);
          return `<div class="cl-item"><span class="cl-ch ${on ? '' : 'off'}">${iconSvg('check')}</span><span>${it[0]}</span><span class="cl-r ${on ? 'ok' : ''}">${on ? 'CHECKED' : (it[1] === 'auto' ? 'AUTO' : 'MANUAL')}</span></div>`;
        }).join('')}</div>`);
      }).join('')}`;
  };

  /* ---------------- Performance ---------------- */
  function perfData() {
    const t = SIM.state.perf || (SIM.state.perf = { temp: 18, wind: 6, qnh: 1018, weight: 285, flaps: '15', runway: '36L', condition: 'DRY' });
    return t;
  }
  function perfCalc(p) {
    const base = 2100 + (p.weight - 250) * 22 + (p.temp - 15) * 26 + Math.max(0, 10 - p.wind) * 18;
    const tod = Math.round(base * (p.condition === 'WET' ? 1.18 : 1));
    const v1 = Math.round(138 + (p.weight - 250) * .12);
    const vr = v1 + 11, v2 = v1 + 19;
    return { tod, asd: Math.round(tod * .62), v1, vr, v2, limit: p.temp > 30 ? 'TYRE SPEED' : 'FIELD LENGTH' };
  }

  window.buildPerformance = function (mode) {
    const p = perfData(), r = perfCalc(p);
    const f = F();
    return `
      <div class="content-head"><div><h1>${mode === 'landing' ? 'Landing Performance' : 'Take-off Performance'}</h1>
        <div class="sub">${f.dep.icao} · runway ${p.runway} · ${f.aircraft.name} · ${p.condition.toLowerCase()} runway</div></div>
        <div class="head-actions">${W.a('Recalculate', 'perfRecalc', '', 'blue sm')}</div></div>
      <div class="two-col">
        ${W.panel('Inputs', `
          <div class="perf-grid">
            <div class="field"><div class="fl">Temperature</div><div class="fv"><input class="perf-in" data-k="temp" value="${p.temp}"><span class="unit">°C</span></div></div>
            <div class="field"><div class="fl">Wind</div><div class="fv"><input class="perf-in" data-k="wind" value="${p.wind}"><span class="unit">kt</span></div></div>
            <div class="field"><div class="fl">QNH</div><div class="fv"><input class="perf-in" data-k="qnh" value="${p.qnh}"><span class="unit">hPa</span></div></div>
            <div class="field"><div class="fl">Weight</div><div class="fv"><input class="perf-in" data-k="weight" value="${p.weight}"><span class="unit">t</span></div></div>
            <div class="field"><div class="fl">Flaps</div><div class="fv">${W.select('flaps', ['5', '10', '15', '20'], p.flaps, 'perfSet', 'flaps')}</div></div>
            <div class="field"><div class="fl">Runway</div><div class="fv">${W.select('rwy', f.dep.runways.map(x => x[0]), p.runway, 'perfSet', 'runway')}</div></div>
          </div>
          <div class="hint">Figures are computed from the aircraft performance model in the EFB. Actual take-off data must be confirmed against the operator's RTOW chart.</div>
        `)}
        ${W.panel('Result', `
          <div class="perf-result">
            <div class="pr-main"><div class="k">Take-off distance</div><div class="v">${r.tod.toLocaleString()} <small>m</small></div></div>
            <div class="pr-row">${W.kv('ASD', r.asd.toLocaleString() + ' m')}${W.kv('V1', r.v1 + ' kt')}${W.kv('VR', r.vr + ' kt')}${W.kv('V2', r.v2 + ' kt')}</div>
            <div class="pr-row">${W.kv('Limit', r.limit)}${W.kv('Runway', p.runway)}${W.kv('Condition', p.condition)}${W.kv('Flex', '—')}</div>
            <div class="pr-note">${W.badge('WITHIN LIMITS', 'green')} <span class="muted">${f.dep.runways[0][1]} m runway · ${((r.tod / f.dep.runways[0][1]) * 100).toFixed(0)}% used</span></div>
          </div>
        `)}
      </div>
      ${W.panel('Derate & assumed temperature', `<div class="row"><span class="rl">Derate</span><span class="rr">TO-1 · 88% N1</span></div><div class="row"><span class="rl">Assumed temperature</span><span class="rr">${p.temp}°C</span></div><div class="row"><span class="rl">Thrust reduction</span><span class="rr">1,500 ft AGL</span></div>`, { flush: true })}`;
  };

  /* ---------------- Plan builders ---------------- */
  window.buildMyBrief = function (sub) {
    const f = F();
    if (sub === 'performance') return buildPerformance('takeoff');
    if (sub === 'weather') return buildWeather('briefing');
    if (sub === 'map') return buildMap();
    const editing = !!S().planEdit && !!S().planDraft;
    const d = editing ? S().planDraft : null;
    const dep = editing ? (D.allAirports.find(a => a.icao === d.dep) || f.dep) : f.dep;
    const arr = editing ? (D.allAirports.find(a => a.icao === d.arr) || f.arr) : f.arr;
    const ac = editing ? (D.allAircraft.find(a => a.id === d.aircraft) || f.aircraft) : f.aircraft;
    const pick = (kind, label) => `<button class="plan-pick" data-act="pickPlan" data-arg="${kind}"><span>${W.esc(label)}</span><span class="pick-caret">⌄</span></button>`;
    const input = (id, value, type, extra) => `<input id="${id}" class="plan-in" type="${type || 'text'}" value="${W.esc(value)}" ${extra || ''}>`;
    return `
      <div class="content-head"><div><h1>飞行简报</h1><div class="sub">${f.number} · ${f.dep.icao} → ${f.arr.icao} · ${f.aircraft.name} · MyBrief 签派</div></div>
        <div class="head-actions">${editing
          ? W.a('计算并保存', 'savePlan', '', 'blue sm') + W.a('取消', 'cancelPlan', '', 'sm')
          : W.a('编辑简报', 'editPlan', '', 'blue sm') + W.a('新建计划', 'newPlan', '', 'sm') + W.a('生成 OFP', 'importPlan', '', 'sm')}</div></div>
      ${editing ? `<div class="notice" style="margin-bottom:10px">${iconSvg('info')}<div>在简报里直接更换航空公司、机型、出发和到达机场；保存后才重新计算航路、距离与油量。</div></div>` : ''}
      <div class="two-col">
        ${W.panel('航路', editing ? `
          <div class="plan-grid">
            <div class="field"><div class="fl">航空公司</div><div class="fv">${pick('airline', `${f.airline.code} · ${f.airline.name}`)}</div></div>
            <div class="field"><div class="fl">航班号</div><div class="fv">${input('planNumber', d.number, 'text', 'maxlength="12" autocomplete="off"')}</div></div>
            <div class="field"><div class="fl">出发机场</div><div class="fv">${pick('dep', `${dep.icao} · ${dep.city}`)}</div></div>
            <div class="field"><div class="fl">到达机场</div><div class="fv">${pick('arr', `${arr.icao} · ${arr.city}`)}</div></div>
            <div class="field"><div class="fl">机型</div><div class="fv">${pick('aircraft', `${ac.name} · ${ac.id}`)}</div></div>
            <div class="field"><div class="fl">乘客</div><div class="fv">${input('planPax', d.pax, 'number', 'min="1" max="' + ac.pax + '" step="1"')}</div></div>
            <div class="field"><div class="fl">巡航高度</div><div class="fv">${input('planCruise', d.cruiseAlt, 'number', 'min="10000" max="45000" step="500"')}</div></div>
          </div>
          <div class="hint" style="margin-top:8px">选择器打开全球机场 / 航司 / 机型库；点“计算并保存”才会应用。</div>
        ` : `
          <div class="mb-airports">
            <div class="field"><div class="fl">出发</div><div class="fv">${f.dep.icao} · ${f.dep.city}</div></div>
            <svg viewBox="0 0 24 24" class="mb-arrow"><path d="M4 12h16M14 6l6 6-6 6" fill="none" stroke="#7d7d88" stroke-width="1.6"/></svg>
            <div class="field"><div class="fl">到达</div><div class="fv">${f.arr.icao} · ${f.arr.city}</div></div>
          </div>
          <div class="two-col" style="margin-top:10px">
            <div class="field"><div class="fl">航空公司</div><div class="fv">${f.airline.code} · ${f.airline.name}</div></div>
            <div class="field"><div class="fl">机型</div><div class="fv">${f.aircraft.name}</div></div>
          </div>
          <div class="two-col" style="margin-top:10px">
            <div class="field"><div class="fl">巡航高度</div><div class="fv">${f.cruiseAlt.toLocaleString()} ft</div></div>
            <div class="field"><div class="fl">乘客</div><div class="fv">${f.pax} / ${f.aircraft.pax}</div></div>
          </div>
        `)}
        ${W.panel('摘要', `
          ${W.row('距离', f.distance + ' nm')}
          ${W.row('轮挡时间', SIM.fmtHours(f.blockMin * 60))}
          ${W.row('乘客', f.pax + ' / ' + f.aircraft.pax)}
          ${W.row('航程油量', Math.round(f.distance * 9 / 100) * 100 + ' kg')}
          ${W.row('起飞油量', Math.round(f.distance * 11 / 100) * 100 + ' kg')}
          ${W.row('备份油', '3,200 kg · 45 min')}
          ${W.row('备降场', f.arr.icao === 'ZSHC' ? 'ZSPD' : 'ZSHC')}
        `)}
      </div>
      ${W.panel('航路明细', `<div class="table-wrap"><table class="tbl"><thead><tr><th>航点</th><th>航路</th><th>航迹</th><th>距离</th><th>高度层</th></tr></thead><tbody>
        ${f.route.map((p, i) => `<tr><td>${p.icao}</td><td>${i === 0 ? '—' : ['A593', 'Y590', 'B221', 'R343'][i % 4]}</td><td class="num">${i ? Math.round(D.bearing(f.route[i - 1], p)) + '°' : '—'}</td><td class="num">${i ? Math.round(D.gcDist(f.route[i - 1], p)) + ' nm' : '—'}</td><td>${i === 0 ? 'GND' : (i === f.route.length - 1 ? '—' : 'FL' + Math.round(f.cruiseAlt / 100))}</td></tr>`).join('')}
      </tbody></table></div>`, { flush: true })}`;
  };

  window.buildCurrentPlan = function (sub) {
    const f = F();
    if (sub === 'route') return W.panel('Route', `<div class="table-wrap"><table class="tbl"><thead><tr><th>Waypoint</th><th>Track</th><th>Dist</th><th>ETE</th><th>Fuel</th></tr></thead><tbody>
      ${f.route.map((p, i) => `<tr><td>${p.icao}</td><td class="num">${i ? Math.round(D.bearing(f.route[i - 1], p)) + '°' : '—'}</td><td class="num">${i ? Math.round(D.gcDist(f.route[i - 1], p)) : 0}</td><td class="num">${i ? '00:' + String(i * 11).padStart(2, '0') : '—'}</td><td class="num">${i ? (18400 - i * 3100).toLocaleString() : '18,400'}</td></tr>`).join('')}
      </tbody></table></div>`, { flush: true });
    if (sub === 'weights') return W.panel('Weights', `${W.row('Maximum take-off weight', '351,500 kg')}${W.row('Take-off weight', '286,400 kg')}${W.row('Maximum landing weight', '251,290 kg')}${W.row('Landing weight', '268,000 kg')}${W.row('Zero fuel weight', '237,600 kg')}${W.row('Payload', '42,300 kg')}${W.row('Crew', '1,020 kg')}`, { flush: true });
    if (sub === 'fuel') return W.panel('Fuel', `${W.row('Trip fuel', '18,400 kg')}${W.row('Reserve fuel', '3,200 kg')}${W.row('Alternate fuel', '2,100 kg')}${W.row('Taxi fuel', '600 kg')}${W.row('Take-off fuel', '24,600 kg')}${W.row('Fuel flow (cruise)', '2,480 kg/h')}`, { flush: true });
    return `
      <div class="content-head"><div><h1>Current Plan</h1><div class="sub">${f.number} · ${f.dep.icao} → ${f.arr.icao} · ${f.aircraft.name} · OFP generated ${new Date().toLocaleDateString('zh-CN')}</div></div>
        <div class="head-actions">${W.a('Open in MyBrief', 'openApp', 'mybrief|plan', 'sm')}${W.a('Send to MyFlight', 'sendPlan', '', 'blue sm')}</div></div>
      <div class="two-col">
        ${W.panel('Flight', `${W.row('Callsign', f.airline.call + ' ' + f.airline.flight)}${W.row('Departure', f.dep.icao + ' · ' + f.dep.name)}${W.row('Arrival', f.arr.icao + ' · ' + f.arr.name)}${W.row('Distance', f.distance + ' nm')}${W.row('Block time', SIM.fmtHours(f.blockMin * 60))}${W.row('Cruise', 'FL' + Math.round(f.cruiseAlt / 1000))}`)}
        ${W.panel('Fuel & weights', `${W.row('Take-off fuel', '24,600 kg')}${W.row('Trip fuel', '18,400 kg')}${W.row('Take-off weight', '286,400 kg')}${W.row('Landing weight', '268,000 kg')}${W.row('Passengers', f.pax)}${W.row('Cargo', '8,400 kg')}`)}
      </div>
      ${W.panel('Operational flight plan', `<div class="ofp-strip"><span>${f.dep.icao}</span><i></i><span>${f.arr.icao}</span></div><div class="hint">Route: ${f.route.map(r => r.icao).join(' · ')}</div>`, { flush: false })}`;
  };

  window.SCREENS.mybrief = function (sub) { return window.buildMyBrief(sub); };
  window.SCREENS.currentplan = function (sub) { return window.buildCurrentPlan(sub); };
})();
