/* ============================================================
   Screens — map, weather, dashboard, career, logbook, settings…
   ============================================================ */
(function () {
  const D = window.DATA;
  const S = () => SIM.state, F = () => SIM.flight;

  function fmtTime(d) { return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }

  /* ================= Map ================= */
  window.buildMap = function () {
    return `
      <div class="content-head"><div><h1>Map</h1><div class="sub">${F().dep.icao} → ${F().arr.icao} · ${F().distance} nm · SimBrief route with live aircraft position</div></div>
        <div class="head-actions">${W.a('Airport detail', 'noop', '', 'sm')}${W.a('Centre', 'mapCentre', '', 'blue sm')}</div></div>
      <div class="map-wrap">
        <canvas id="mapCanvas"></canvas>
        <div class="map-hud">
          <div class="mh-row"><span>GS</span><b data-live="gs">0</b><span>ALT</span><b data-live="alt">0</b><span>HDG</span><b data-live="hdg">000</b></div>
          <div class="mh-row"><span data-live="mapPos">—</span></div>
        </div>
        <div class="map-legend"><span><i style="background:#0a84ff"></i>Route</span><span><i style="background:#30d158"></i>Airport</span><span><i style="background:#ffc531"></i>Traffic</span></div>
      </div>`;
  };

  window.drawMap = function (cv) {
    if (!cv) return;
    const rect = cv.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const W = Math.max(1, Math.round(rect.width)), H = Math.max(1, Math.round(rect.height));
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    }
    const ctx = cv.getContext('2d');
    const f = F(), s = S(), pos = SIM.position();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0a131c'); bg.addColorStop(.55, '#0b1824'); bg.addColorStop(1, '#091019');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    /* projection */
    const pts = f.route;
    const lats = pts.map(p => p.lat).concat([pos.lat]), lons = pts.map(p => p.lon).concat([pos.lon]);
    let latMin = Math.min(...lats) - 2.0, latMax = Math.max(...lats) + 2.0;
    let lonMin = Math.min(...lons) - 2.4, lonMax = Math.max(...lons) + 2.4;
    const pad = 56;
    const sc = Math.min((W - pad * 2) / (lonMax - lonMin), (H - pad * 2) / (latMax - latMin));
    const mcx = (lonMin + lonMax) / 2, mcy = (latMin + latMax) / 2;
    const X = lon => W / 2 + (lon - mcx) * sc;
    const Y = lat => H / 2 - (lat - mcy) * sc;

    /* land */
    if (window.LAND) {
      ctx.fillStyle = '#16222d';
      ctx.strokeStyle = 'rgba(96,132,160,.42)';
      ctx.lineWidth = 1;
      window.LAND.forEach(ring => {
        let any = false;
        for (const p of ring) { if (p[0] > lonMin - 6 && p[0] < lonMax + 6 && p[1] > latMin - 6 && p[1] < latMax + 6) { any = true; break; } }
        if (!any) return;
        ctx.beginPath();
        ring.forEach((p, i) => { const x = X(p[0]), y = Y(p[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
    }

    /* graticule */
    ctx.strokeStyle = 'rgba(86,140,190,.13)'; ctx.lineWidth = 1;
    ctx.font = '8px "Chivo Mono", monospace'; ctx.fillStyle = 'rgba(120,170,205,.45)';
    const gstep = sc > 200 ? 1 : sc > 90 ? 2 : 5;
    for (let lon = Math.floor(lonMin / gstep) * gstep; lon <= lonMax; lon += gstep) {
      ctx.beginPath(); ctx.moveTo(X(lon), 0); ctx.lineTo(X(lon), H); ctx.stroke();
      ctx.fillText(Math.abs(lon) + (lon >= 0 ? 'E' : 'W'), X(lon) + 3, H - 8);
    }
    for (let lat = Math.floor(latMin / gstep) * gstep; lat <= latMax; lat += gstep) {
      ctx.beginPath(); ctx.moveTo(0, Y(lat)); ctx.lineTo(W, Y(lat)); ctx.stroke();
      ctx.fillText(Math.abs(lat) + (lat >= 0 ? 'N' : 'S'), 6, Y(lat) - 3);
    }

    /* range rings around aircraft */
    const cyc = 50 / 60 * sc;
    ctx.setLineDash([4, 5]);
    [1, 2, 3].forEach(k => {
      ctx.strokeStyle = 'rgba(96,158,214,' + (0.26 - k * 0.05) + ')';
      ctx.beginPath(); ctx.arc(X(pos.lon), Y(pos.lat), cyc * k, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(120,170,205,.4)';
    ctx.fillText('50', X(pos.lon) + cyc + 2, Y(pos.lat) + 3);
    ctx.fillText('100', X(pos.lon) + cyc * 2 + 2, Y(pos.lat) + 3);

    /* route */
    ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(70,130,190,.55)';
    ctx.beginPath(); pts.forEach((p, i) => { const x = X(p.lon), y = Y(p.lat); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();

    /* flown */
    const total = D.gcDist(f.dep, f.arr) || 1;
    ctx.strokeStyle = '#3fa9ff'; ctx.lineWidth = 2.4; ctx.shadowColor = 'rgba(63,169,255,.6)'; ctx.shadowBlur = 6;
    ctx.beginPath();
    let acc = 0;
    ctx.moveTo(X(pts[0].lon), Y(pts[0].lat));
    for (let i = 0; i < pts.length - 1; i++) {
      const seg = D.gcDist(pts[i], pts[i + 1]);
      const frac = Math.max(0, Math.min(1, (total * s.progress - acc) / (seg || 1)));
      const lon = pts[i].lon + (pts[i + 1].lon - pts[i].lon) * frac;
      const lat = pts[i].lat + (pts[i + 1].lat - pts[i].lat) * frac;
      ctx.lineTo(X(lon), Y(lat));
      if (frac < 1) break;
      acc += seg;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    /* waypoints */
    pts.forEach((p, i) => {
      const x = X(p.lon), y = Y(p.lat);
      const end = i === 0 || i === pts.length - 1;
      ctx.fillStyle = end ? '#30d158' : '#9fb6ca';
      ctx.beginPath(); ctx.arc(x, y, end ? 3.5 : 2, 0, Math.PI * 2); ctx.fill();
      if (!end) {
        ctx.font = '8px "Chivo Mono", monospace';
        const tw = ctx.measureText(p.icao).width;
        ctx.fillStyle = 'rgba(8,14,22,.72)';
        ctx.fillRect(x + 5, y - 9, tw + 5, 11);
        ctx.fillStyle = 'rgba(206,224,240,.85)';
        ctx.fillText(p.icao, x + 7, y - 1);
      }
    });

    /* airports */
    [[f.dep, 'DEP'], [f.arr, 'ARR']].forEach(([ap], idx) => {
      const x = X(ap.lon), y = Y(ap.lat);
      ctx.strokeStyle = '#30d158'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(48,209,88,.12)'; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8fff0'; ctx.font = 'bold 11px "Chivo Mono", monospace';
      ctx.fillText(ap.icao, x + 12, y - 2);
      ctx.fillStyle = 'rgba(150,205,175,.85)'; ctx.font = '8px "Chivo Mono", monospace';
      ctx.fillText(ap.city, x + 12, y + 9);
    });

    /* traffic */
    const t = Date.now() / 1000;
    for (let i = 0; i < 7; i++) {
      const x = W * (0.14 + ((i * 0.137 + t / 1400) % 0.74));
      const y = H * (0.16 + ((i * 0.19 + t / 1700) % 0.7));
      ctx.save(); ctx.translate(x, y); ctx.rotate(i * 1.9);
      ctx.fillStyle = 'rgba(255,197,49,.75)';
      ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(2.8, 3.2); ctx.lineTo(0, 1.8); ctx.lineTo(-2.8, 3.2); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    /* own aircraft */
    const ax = X(pos.lon), ay = Y(pos.lat);
    const trk = (s.data.trk || s.data.hdg || 0) * Math.PI / 180;
    ctx.save(); ctx.translate(ax, ay);
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(trk) * 52, -Math.cos(trk) * 52); ctx.stroke();
    ctx.setLineDash([]);
    ctx.rotate(trk);
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 4;
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6.4, 7.5); ctx.lineTo(0, 4.4); ctx.lineTo(-6.4, 7.5); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(63,169,255,.85)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    /* compass */
    const nx = W - 26, ny = 26;
    ctx.strokeStyle = 'rgba(160,190,215,.6)';
    ctx.beginPath(); ctx.arc(nx, ny, 12, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#dfe9f2'; ctx.font = 'bold 9px "Chivo Mono", monospace'; ctx.fillText('N', nx - 3, ny - 3);
    ctx.beginPath(); ctx.moveTo(nx, ny + 9); ctx.lineTo(nx, ny - 8); ctx.stroke();

    /* scale bar */
    const bar = sc * (10 / 60);
    ctx.strokeStyle = 'rgba(190,212,232,.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(16, H - 20); ctx.lineTo(16 + bar, H - 20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, H - 24); ctx.lineTo(16, H - 16); ctx.moveTo(16 + bar, H - 24); ctx.lineTo(16 + bar, H - 16); ctx.stroke();
    ctx.fillStyle = 'rgba(190,212,232,.85)'; ctx.font = '8px "Chivo Mono", monospace';
    ctx.fillText('10 nm', 16 + bar + 5, H - 16);
  };

  /* ================= Weather ================= */
  window.buildWeather = function (sub) {
    const f = F();
    if (sub === 'briefing') {
      return `<div class="content-head"><div><h1>Briefing</h1><div class="sub">Weather for ${f.dep.icao} and ${f.arr.icao}, with the route and alternates</div></div></div>
        ${W.panel('Departure', wxDetail(f.dep))}
        ${W.panel('Arrival', wxDetail(f.arr))}
        ${W.panel('Alternates', `<div class="panel-body flush">${['ZSHC', 'ZSSS', 'ZGGG'].map(c => {
          const ap = D.airports.find(a => a.icao === c), w = D.metar(ap, new Date().getHours());
          return W.row(c + ' · ' + ap.city, `${w.dir}${String(w.spd).padStart(2, '0')}KT · ${w.vis === '9999' ? '10 km' : '6 km'} · ${w.temp}°C · Q${w.qnh}`);
        }).join('')}</div>`, { flush: true })}`;
    }
    return `
      <div class="content-head"><div><h1>Weather</h1><div class="sub">METAR, TAF and decoded conditions for the current plan</div></div>
        <div class="head-actions">${W.a('Refresh', 'refreshWx', '', 'sm')}${W.a('Set departure', 'wxSetDep', '', 'ghost sm')}</div></div>
      <div class="two-col">
        ${W.panel('Departure · ' + f.dep.icao, wxDetail(f.dep))}
        ${W.panel('Arrival · ' + f.arr.icao, wxDetail(f.arr))}
      </div>
      ${W.panel('Airport list', `<div class="table-wrap"><table class="tbl"><thead><tr><th>ICAO</th><th>Airport</th><th>Wind</th><th>Visibility</th><th>Temp</th><th>QNH</th></tr></thead><tbody>
        ${D.airports.map(ap => { const w = D.metar(ap, new Date().getHours()); return `<tr data-act="wxSelect" data-arg="${ap.icao}"><td>${ap.icao}</td><td>${ap.name}</td><td class="num">${String(w.dir).padStart(3, '0')}/${String(w.spd).padStart(2, '0')}</td><td class="num">${w.vis === '9999' ? '10 km' : '6 km'}</td><td class="num">${w.temp}°C</td><td class="num">${w.qnh}</td></tr>`; }).join('')}
      </tbody></table></div>`, { flush: true })}`;
  };

  function wxDetail(ap) {
    const w = D.metar(ap, new Date().getHours());
    const taf = `TAF ${ap.icao} ${new Date().toISOString().slice(5, 13).replace('T', '')}Z ${String(w.dir).padStart(3, '0')}${String(w.spd).padStart(2, '0')}KT ${w.vis} ${w.clouds} TEMPO ${String(w.dir + 30).padStart(3, '0')}12G20KT 4000 SHRA BKN020`;
    return `
      <div class="wx-hero"><div><div class="icao">${ap.icao}</div><div class="city">${ap.name} · ${ap.city} · elev ${ap.elev} ft</div></div>
        <div class="wx-hero-right">${W.badge('METAR', 'blue')}${W.badge(w.vis === '9999' ? 'VMC' : 'MVMC', 'green')}</div></div>
      <div class="wx-metrics">
        <div class="wm"><div class="k">Wind</div><div class="v">${String(w.dir).padStart(3, '0')}° / ${w.spd} kt${w.gust ? ' G' + w.gust : ''}</div></div>
        <div class="wm"><div class="k">Visibility</div><div class="v">${w.vis === '9999' ? '10 km' : '6 km'}</div></div>
        <div class="wm"><div class="k">Cloud</div><div class="v">${w.clouds}</div></div>
        <div class="wm"><div class="k">Temp / Dew</div><div class="v">${w.temp}° / ${w.dew}°</div></div>
        <div class="wm"><div class="k">QNH</div><div class="v">${w.qnh} hPa</div></div>
        <div class="wm"><div class="k">Runway</div><div class="v">${ap.runways[0][0]} · ${ap.runways[0][1]} m</div></div>
        <div class="wm"><div class="k">Transition alt</div><div class="v">${ap.transAlt.toLocaleString()} ft</div></div>
        <div class="wm"><div class="k">Mag var</div><div class="v">${ap.magVar}°</div></div>
      </div>
      <div class="wx-raw">${w.raw}</div>
      <div class="wx-raw">${taf}</div>`;
  }

  /* ================= Dashboard / PFD ================= */
  window.pfdHTML = function () {
    return `<div class="pfd"><svg viewBox="0 0 360 354" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a6bb5"/><stop offset="1" stop-color="#6fb6e8"/></linearGradient>
        <linearGradient id="gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b5330"/><stop offset="1" stop-color="#2c2418"/></linearGradient>
      </defs>
      <rect width="360" height="354" fill="#05070a"/>
      <!-- speed tape -->
      <g id="speedTape">
        <rect x="8" y="26" width="52" height="250" rx="4" fill="#12161c" stroke="#2a3138"/>
        <g id="speedTicks"></g>
        <rect x="8" y="134" width="52" height="30" fill="#0a84ff"/>
        <text id="spdVal" x="34" y="155" text-anchor="middle" font-size="18" font-weight="700" fill="#fff" font-family="Chivo Mono">0</text>
        <text x="34" y="290" text-anchor="middle" font-size="8" fill="#7b8794" font-family="Chivo Mono">IAS KT</text>
      </g>
      <!-- attitude -->
      <g id="attitude">
        <rect x="64" y="26" width="232" height="250" fill="#11151a"/>
        <g id="horizonGroup">
          <rect x="64" y="26" width="232" height="151" fill="url(#sky)"/>
          <rect x="64" y="177" width="232" height="99" fill="url(#gnd)"/>
          <g id="ladder" stroke="rgba(255,255,255,.75)" stroke-width="1" fill="none"></g>
          <line x1="64" y1="177" x2="296" y2="177" stroke="#fff" stroke-width="1.6"/>
        </g>
        <rect x="64" y="26" width="232" height="250" fill="none" stroke="#2a3138"/>
        <!-- flight director -->
        <path id="fd" d="M150 168 h20 v-6 h20 v12 h-40 z" fill="none" stroke="#30d158" stroke-width="1.4"/>
        <line x1="176" y1="176" x2="176" y2="196" stroke="#ff9f0a" stroke-width="1.2"/>
        <circle cx="176" cy="176" r="4.5" fill="none" stroke="#fff" stroke-width="1"/>
        <!-- bank scale -->
        <g stroke="rgba(255,255,255,.5)" stroke-width="1">
          <line x1="96" y1="34" x2="104" y2="34"/><line x1="120" y1="34" x2="124" y2="34"/>
          <line x1="232" y1="34" x2="236" y2="34"/><line x1="256" y1="34" x2="264" y2="34"/>
        </g>
        <polygon id="bankPtr" points="176,34 172,42 180,42" fill="#fff"/>
        <text id="fdPitch" x="176" y="316" text-anchor="middle" font-size="9" fill="#9fb0c0" font-family="Chivo Mono">PITCH 0.0°</text>
      </g>
      <!-- altitude tape -->
      <g id="altTape">
        <rect x="300" y="26" width="52" height="250" rx="4" fill="#12161c" stroke="#2a3138"/>
        <g id="altTicks"></g>
        <rect x="300" y="134" width="52" height="30" fill="#0a84ff"/>
        <text id="altVal" x="326" y="155" text-anchor="middle" font-size="16" font-weight="700" fill="#fff" font-family="Chivo Mono">0</text>
        <text x="326" y="290" text-anchor="middle" font-size="8" fill="#7b8794" font-family="Chivo Mono">ALT FT</text>
      </g>
      <!-- heading -->
      <g id="hdgBox">
        <rect x="64" y="286" width="232" height="46" rx="4" fill="#12161c" stroke="#2a3138"/>
        <g id="hdgRose"></g>
        <polygon points="176,288 172,295 180,295" fill="#fff"/>
        <text id="hdgVal" x="176" y="326" text-anchor="middle" font-size="16" font-weight="700" fill="#fff" font-family="Chivo Mono">000</text>
      </g>
      <text x="326" y="326" text-anchor="middle" font-size="10" fill="#30d158" font-family="Chivo Mono" id="gsBox">GS 0</text>
    </svg>
    <div class="pfd-mask" id="pfdMask">
      <div class="pfd-top"><span>${F().airline.code}${F().airline.flight}</span><span>${F().aircraft.name}</span><span id="pfdAlt">FL350</span></div>
    </div>
    </div>`;
  };

  window.buildDashboard = function (sub) {
    if (sub === 'engines') return enginesScreen();
    if (sub === 'cabin') return cabinDash();
    return `
      <div class="content-head"><div><h1>Dashboard</h1><div class="sub">Live aircraft data · ${F().aircraft.name} · ${F().airline.call} ${F().airline.flight}</div></div>
        <div class="head-actions">${W.a('PFD source', 'noop', '', 'sm')}${W.badge(S().started ? 'LIVE' : 'STANDBY', S().started ? 'green' : '')}</div></div>
      <div class="dash-grid">
        <div>
          ${pfdHTML()}
        </div>
        <div>
          <div class="pax-kpi" style="margin-bottom:10px">
            <div class="kpi"><div class="k">GS</div><div class="v" data-live="gs">0</div><div class="s">knots</div></div>
            <div class="kpi"><div class="k">ALT</div><div class="v" data-live="alt">0</div><div class="s">feet</div></div>
            <div class="kpi"><div class="k">V/S</div><div class="v" data-live="vs">0</div><div class="s">ft/min</div></div>
          </div>
          ${W.panel('Aircraft', `${W.row('Callsign', F().number)}${W.row('Type', F().aircraft.name)}${W.row('Engines', F().aircraft.engines)}${W.row('OAT', '<span data-live="oat">15</span> °C')}${W.row('Fuel', '18,400 kg')}${W.row('Phase', '<span data-live="phaseNow">' + D.phases[S().phaseIdx].label + '</span>')}`, { flush: true })}
          ${W.panel('Cabin', `${W.row('Passengers', '<span data-live="paxBoarded">0</span> / ' + S().pax.total)}${W.row('Cabin ready', S().phaseIdx >= 2 ? 'Yes' : '—')}${W.row('Calls', '<span data-live="paxCalls">0</span>')}`, { flush: true, cls: 'mt' })}
        </div>
      </div>`;
  };

  function enginesScreen() {
    return `<div class="content-head"><div><h1>Engines</h1><div class="sub">${F().aircraft.engines} · N1 / N2 / EGT / fuel flow</div></div></div>
      <div class="two-col">
        ${[1, 2].map(n => W.panel('Engine ' + n, `<div class="eng"><div class="en"><span>N1</span><span>%</span></div><div class="ev">${n === 1 ? '94.2' : '93.8'}</div><div class="bar"><i style="width:94%"></i></div></div>
          <div class="eng" style="margin-top:8px"><div class="en"><span>EGT</span><span>°C</span></div><div class="ev">782</div><div class="bar"><i style="width:78%;background:linear-gradient(90deg,#ffc531,#ff8a3d)"></i></div></div>
          <div class="row"><span class="rl">Fuel flow</span><span class="rr">1,240 kg/h</span></div><div class="row"><span class="rl">Oil pressure</span><span class="rr">58 psi</span></div>`, { flush: false })).join('')}
      </div>`;
  }
  function cabinDash() {
    return `<div class="content-head"><div><h1>Cabin</h1><div class="sub">Passenger cabin at a glance</div></div></div>
      <div class="two-col">
        ${W.panel('Cabin', `${W.row('On board', '<span data-live="paxBoarded">0</span>')}${W.row('Seat map', F().pax + ' seats')}${W.row('Mood', '<span data-live="paxMood">—</span>%')}${W.row('Service', S().phaseIdx >= 4 ? 'Meal service' : 'Not started')}`, { flush: true })}
        ${W.panel('Cabin crew', `${W.row('Purser', F().purser)}${W.row('Crew', '8')}${W.row('Interphone', 'Connected')}${W.row('Call bells', '<span data-live="paxCalls">0</span>')}`, { flush: true })}
      </div>`;
  }

  /* ================= Career ================= */
  window.buildCareer = function (sub) {
    if (sub === 'jobs') return `${W.panel('Open jobs', `${[['MU 501 · ZSPD–ZHHH', 'B777 · 1:38', 'Apply'], ['MU 737 · ZSPD–ZSHC', 'A320 · 0:52', 'Apply'], ['MU 215 · ZSPD–RJTT', 'A350 · 2:12', 'Apply']].map(j => `<div class="row"><span class="rl">${j[0]}<br><span class="muted tiny">${j[1]}</span></span><span class="rr">${W.a(j[2], 'noop', '', 'xs')}</span></div>`).join('')}`, { flush: true })}`;
    if (sub === 'roster') return `${W.panel('Roster', D.career.roster.map(r => `<div class="row"><span class="rl">${r[0]} · ${r[1]}<br><span class="muted tiny">${r[3]}</span></span><span class="rr">${r[2]}</span></div>`).join(''), { flush: true })}`;
    if (sub === 'licence') return `${W.panel('Type ratings', D.career.ratings.map(r => `<div class="row"><span class="rl">${r[0]}</span><span class="rr">${W.meter(r[1])}<span>${r[1]}%</span></span></div>`).join(''), { flush: true })}`;
    if (sub === 'airline') return `${W.panel('Own airline', `${W.row('Company', 'Not started')}${W.row('Aircraft', '—')}${W.row('Crew', '—')}${W.row('Routes', '—')}
      <div class="row">${W.a('Start an airline', 'noop', '', 'sm')}</div>`, { flush: true })}`;
    return `
      <div class="content-head"><div><h1>Career</h1><div class="sub">${D.career.rank} · ${D.career.airline} · base ${D.career.base}</div></div></div>
      <div class="pax-kpi">
        <div class="kpi"><div class="k">Rank</div><div class="v" style="font-size:14px">${D.career.rank}</div><div class="s">${D.career.base} base</div></div>
        <div class="kpi"><div class="k">Hours</div><div class="v">${D.career.hours}</div><div class="s">${D.career.sectors} sectors</div></div>
        <div class="kpi"><div class="k">Salary</div><div class="v">${D.career.salary}<span style="font-size:10px"> k</span></div><div class="s">per month</div></div>
      </div>
      <div class="two-col">
        ${W.panel('Type ratings', D.career.ratings.map(r => `<div class="row"><span class="rl">${r[0]}</span><span class="rr">${W.meter(r[1])}<span>${r[1]}%</span></span></div>`).join(''), { flush: true })}
        ${W.panel('Roster', D.career.roster.map(r => `<div class="row"><span class="rl">${r[0]} · ${r[1]}<br><span class="muted tiny">${r[3]}</span></span><span class="rr">${r[2]}</span></div>`).join(''), { flush: true })}
      </div>`;
  };

  /* ================= Logbook ================= */
  window.buildLogbook = function (sub) {
    const s = S();
    if (sub === 'landing') {
      const l = s.landing;
      return `<div class="content-head"><div><h1>Landing Analysis</h1><div class="sub">${l ? 'Touchdown at ' + F().arr.icao : 'No landing recorded yet'}</div></div></div>
        ${l ? `<div class="two-col">
          ${W.panel('Touchdown', `<div class="big-rating"><div class="br-num">${l.vsNum}<div class="br-sub-inline">fpm</div></div></div>${W.row('Vertical speed', l.vs)}${W.row('G-force', l.g + ' G')}${W.row('Pitch', l.pitch)}${W.row('Roll', l.roll)}`, { flush: true })}
          ${W.panel('Runway', `${W.row('Runway', F().runway)}${W.row('Touchdown point', l.dist)}${W.row('Score', l.score + ' / 100')}${W.row('Rating', l.score > 90 ? 'Smooth' : 'Firm')}`, { flush: true })}
        </div>` : W.empty('Land a flight to see the touchdown report.')}`;
    }
    if (sub === 'stats') return `<div class="content-head"><div><h1>Statistics</h1><div class="sub">Every flight you score counts towards your career</div></div></div>
      <div class="pax-kpi"><div class="kpi"><div class="k">Sectors</div><div class="v">${s.historyLog.length + 164}</div></div><div class="kpi"><div class="k">Hours</div><div class="v">412.6</div></div><div class="kpi"><div class="k">Average score</div><div class="v">91</div></div></div>
      ${W.panel('By aircraft', `${[['B777-300ER', 76], ['A320neo', 94], ['A350-900', 61], ['B737-800', 88]].map(r => `<div class="row"><span class="rl">${r[0]}</span><span class="rr">${W.meter(r[1])}<span>${r[1]}%</span></span></div>`).join('')}`, { flush: true })}`;
    return `<div class="content-head"><div><h1>Logbook</h1><div class="sub">Every submitted flight, with route, type and scores</div></div>
        <div class="head-actions">${W.a('Cloud backup', 'noop', '', 'sm')}${W.a('Export', 'noop', '', 'blue sm')}</div></div>
      ${W.panel('', `<div class="table-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Flight</th><th>Route</th><th>Type</th><th>Block</th><th>Score</th><th>Landing</th></tr></thead><tbody>
        ${s.historyLog.map(l => `<tr><td>${l.date}</td><td>${l.flight}</td><td>${l.route}</td><td>${l.type}</td><td class="num">${l.block}</td><td class="num">${l.score}</td><td class="num">${l.land}</td></tr>`).join('')}
      </tbody></table></div>`, { flush: true })}`;
  };

  /* ================= Real flights ================= */
  window.buildReal = function (sub) {
    const list = D.board;
    return `<div class="content-head"><div><h1>${sub === 'search' ? 'Search' : 'Today'}</h1><div class="sub">Live traffic at ${F().dep.icao} · updated from the network</div></div>
      <div class="head-actions">${W.a('Refresh', 'noop', '', 'sm')}</div></div>
      ${W.panel('', `<div class="table-wrap"><table class="tbl"><thead><tr><th>Flight</th><th>From</th><th>To</th><th>STD</th><th>Status</th><th>Gate</th></tr></thead><tbody>
        ${list.map(b => `<tr><td>${b[0]}</td><td>${b[1]}</td><td>${b[2]}</td><td class="num">${b[3]}</td><td>${b[4]}</td><td>${b[5]}</td></tr>`).join('')}
      </tbody></table></div>`, { flush: true })}`;
  };

  /* ================= Training / replay / atmosphere / tools ================= */
  window.buildTraining = function (sub) {
    if (sub === 'progress') return `${W.panel('Progress', `${W.row('Landings', '38')}${W.row('Stable approaches', '92%')}${W.row('Crosswind landings', '12')}${W.row('Engine failure drills', '4')}`, { flush: true })}`;
    return `<div class="content-head"><div><h1>Flight Training</h1><div class="sub">Scenario training with the crew on board</div></div></div>
      <div class="store-grid">${[['Engine failure after V1', 'Take-off · B777', 'Advanced'], ['Crosswind landing 25 kt', 'Approach · A320', 'Intermediate'], ['Go-around and re-approach', 'Approach · B737', 'Basic'], ['Decompression at FL350', 'Cruise · B777', 'Advanced'], ['Low visibility ILS', 'Approach · A350', 'Intermediate'], ['Rejected take-off', 'Take-off · B777', 'Basic']].map(x => `<div class="store-card"><div class="sc-top"><div class="sc-ic">${iconSvg('training')}</div><div><div class="sc-n">${x[0]}</div><div class="sc-s">${x[1]}</div></div></div><div class="sc-d">${x[2]} scenario. The crew, ATC and cabin react to your decisions.</div>${W.a('Start', 'noop', '', 'sm')}</div>`).join('')}</div>`;
  };

  window.buildReplay = function (sub) {
    if (sub === 'playback') return `<div class="content-head"><div><h1>Playback</h1><div class="sub">Last recording · 1:38 · MU 501</div></div></div>${W.panel('Timeline', `<div class="replay-line"><div class="track"></div><div class="dot" style="left:38%"></div></div><div class="toolbar">${W.a('Play', 'noop', '', 'blue sm')}${W.a('Pause', 'noop', '', 'sm')}${W.a('Speed 1×', 'noop', '', 'sm')}</div>`, {})}`;
    return `<div class="content-head"><div><h1>Recordings</h1><div class="sub">Flight recorder and landing video</div></div>
      <div class="head-actions">${W.a('Record', 'noop', '', 'blue sm')}</div></div>
      ${W.panel('', `<div class="panel-body flush">${[['MU 501 · ZSPD–ZHHH', 'Nov 26 · 1:38 · 24 fps'], ['MU 502 · ZHHH–ZSPD', 'Nov 25 · 1:41'], ['MU 737 · ZSPD–ZSHC', 'Nov 23 · 0:52']].map((r, i) => `<div class="row"><span class="rl">${r[0]}<br><span class="muted tiny">${r[1]}</span></span><span class="rr">${W.a('Play', 'noop', '', 'xs')}</span></div>`).join('')}</div>`, { flush: true })}`;
  };

  window.buildAtmosphere = function (sub) {
    if (sub === 'effects') return `<div class="content-head"><div><h1>Effects</h1><div class="sub">Condensation, contrails and wingtip vortices</div></div></div>
      ${W.panel('', `${W.row('Condensation', W.sw(true, 'noop'))}${W.row('Contrails', W.sw(true, 'noop'))}${W.row('Wingtip vortices', W.sw(true, 'noop'))}${W.row('Rain and snow', W.sw(false, 'noop'))}${W.row('Lighting bloom', W.sw(true, 'noop'))}`, { flush: true })}`;
    const themes = [['night', 'Night', 'Deep blue with teal'], ['dawn', 'Dawn', 'Violet and amber'], ['day', 'Day', 'Clear blue'], ['dusk', 'Dusk', 'Purple and orange']];
    return `<div class="content-head"><div><h1>Theme</h1><div class="sub">Adaptive sky theme for the home screen</div></div></div>
      <div class="store-grid">${themes.map(t => `<div class="store-card theme-card ${S().theme === t[0] ? 'on' : ''}" data-act="setTheme" data-arg="${t[0]}"><div class="theme-sw ${t[0]}"></div><div class="sc-n">${t[1]}</div><div class="sc-s">${t[2]}</div><div style="margin-top:8px">${S().theme === t[0] ? W.badge('ACTIVE', 'green') : W.badge('SELECT', '')}</div></div>`).join('')}</div>`;
  };

  window.buildTools = function (sub) {
    if (sub === 'navlog') return `${W.panel('Navigation log', `<div class="table-wrap"><table class="tbl"><thead><tr><th>Waypoint</th><th>Track</th><th>Dist</th><th>ETE</th><th>Fuel</th></tr></thead><tbody>${F().route.map((p, i) => `<tr><td>${p.icao}</td><td class="num">${i ? Math.round(D.bearing(F().route[i - 1], p)) + '°' : '—'}</td><td class="num">${i ? Math.round(D.gcDist(F().route[i - 1], p)) : 0}</td><td class="num">${i ? '00:' + String(i * 11).padStart(2, '0') : '—'}</td><td class="num">${i ? (18400 - i * 3100).toLocaleString() : ''}</td></tr>`).join('')}</tbody></table></div>`, { flush: true })}`;
    if (sub === 'sun') return `${W.panel('Sunrise / sunset', `${W.row('Departure', F().dep.icao)}${W.row('Sunrise', '06:38 local')}${W.row('Sunset', '17:12 local')}${W.row('Day length', '10 h 34 min')}${W.row('Arrival', F().arr.icao)}${W.row('Sunrise', '06:52 local')}${W.row('Sunset', '17:26 local')}`, { flush: true })}`;
    return `<div class="content-head"><div><h1>Unit Converter</h1><div class="sub">Feet, metres, knots and kilograms</div></div></div>
      ${W.panel('Converter', `<div class="two-col">
        <div class="field"><div class="fl">Altitude (ft)</div><div class="fv"><input class="conv-in" data-k="ft" value="35000"></div></div>
        <div class="field"><div class="fl">Altitude (m)</div><div class="fv"><input class="conv-in" data-k="m" value="10668"></div></div>
        <div class="field"><div class="fl">Speed (kt)</div><div class="fv"><input class="conv-in" data-k="kt" value="487"></div></div>
        <div class="field"><div class="fl">Speed (km/h)</div><div class="fv"><input class="conv-in" data-k="kmh" value="902"></div></div>
        <div class="field"><div class="fl">Weight (kg)</div><div class="fv"><input class="conv-in" data-k="kg" value="18400"></div></div>
        <div class="field"><div class="fl">Weight (lb)</div><div class="fv"><input class="conv-in" data-k="lb" value="40565"></div></div>
      </div>`, {})}`;
  };

  /* ================= Settings ================= */
  window.buildSettings = function (sub) {
    if (sub === 'account') return window.ACCOUNT ? ACCOUNT.render() : '';
    if (sub === 'audio') return `<div class="content-head"><div><h1>Audio</h1><div class="sub">Voices, volumes and devices</div></div></div>
      <div class="two-col">
        ${W.panel('Voice', `${W.row('PA voice', W.select('voice', [['', 'Automatic'], ...AUDIO.voices().map(v => [v.name, v.name + ' · ' + v.lang])], AUDIO.S.voiceName, 'setVoice'))}${W.row('Speed', 'Normal')}${W.row('PA volume', '<input class="range" type="range" min="0" max="100" value="100" data-act="volume" data-arg="voiceVol">')}${W.row('Chime volume', '<input class="range" type="range" min="0" max="100" value="55" data-act="volume" data-arg="chimeVol">')}${W.row('Boarding music', '<input class="range" type="range" min="0" max="100" value="35" data-act="volume" data-arg="bgmVol">')}`, { flush: true })}
        ${W.panel('Test', `<div class="row"><span class="rl">Chime</span><span class="rr">${W.a('Ding', 'testChime', 'ding', 'xs')}${W.a('Dong', 'testChime', 'dong', 'xs')}${W.a('DingDong', 'testChime', 'dingdong', 'xs')}</span></div>
          <div class="row"><span class="rl">Speech</span><span class="rr">${W.a('Test announcement', 'testSpeech', '', 'sm')}</span></div>
          <div class="hint" style="padding:0 12px 10px">Speech uses the voices installed in Windows. English, Chinese and Japanese are installed on most systems.</div>`, { flush: true })}
      </div>`;
    if (sub === 'sim') return `<div class="content-head"><div><h1>Simulation</h1><div class="sub">Flight phases, time and automatic playback</div></div></div>
      ${W.panel('', `${W.row('Time scale', W.seg([['1×', S().rate === 1, '1'], ['2×', S().rate === 2, '2'], ['4×', S().rate === 4, '4']], 'setRate'))}${W.row('Automatic flight phases', W.sw(S().started && !S().paused, 'noop'))}${W.row('Announcements by phase', W.sw(S().pa.auto, 'togglePAAuto'))}${W.row('First officer call-outs', W.sw(true, 'noop'))}${W.row('ATC auto read-back', W.sw(true, 'noop'))}${W.row('Continue flights from the log', W.sw(true, 'noop'))}`, { flush: true })}`;
    if (sub === 'about') return `<div class="content-head"><div><h1>About</h1><div class="sub">SkyDeck EFB · virtual crew, dispatch and cockpit panels</div></div><div class="head-actions">${W.a('检查更新', 'checkUpdate', '', 'blue sm')}</div></div>
      ${W.panel('', `${W.row('Version', window.SKY_VERSION + ' (EFB Cloud build 2026.11.29)')}${W.row('Platform', 'Flight tablet · 1280 × 800')}${W.row('Aircraft', '全球机型库 · 按所选机型计算')}${W.row('Airlines', '全球 4,021 机场 · 1,222 航司 · 245 机型')}${W.row('Account', 'SkyDeck Cloud · 邮箱激活')}${W.row('Interface', 'English · 中文 · 日本語')}${W.row('Manual', 'skydeck-efb.local/manual')}`, { flush: true })}
      ${W.notice('This is a self-contained replica for flight simulation. Announcements are spoken by the system voice; no airline audio is included.', 'info')}`;
    return `<div class="content-head"><div><h1>General</h1><div class="sub">Interface, units and appearance</div></div></div>
      ${W.panel('', `${W.row('Interface language', W.select('lang', [['en', 'English'], ['zh', '中文'], ['ja', '日本語']], S().lang, 'setLang'))}${W.row('Theme', W.select('theme', [['night', 'Night'], ['dawn', 'Dawn'], ['day', 'Day'], ['dusk', 'Dusk']], S().theme, 'setThemeSel'))}${W.row('Units', W.seg([['Imperial', true, 'imp'], ['Metric', false, 'met']], 'noop'))}${W.row('24-hour clock', W.sw(true, 'noop'))}${W.row('Tablet follows PC', W.sw(true, 'noop'))}${W.row('Always on top', W.sw(true, 'noop'))}${W.row('Mini PA panel', W.sw(S().miniPanel, 'toggleMini'))}`, { flush: true })}`;
  };

  /* ================= Store ================= */
  window.buildStore = function (sub) {
    if (sub === 'installed') return `<div class="content-head"><div><h1>Installed</h1><div class="sub">Resources on this tablet</div></div></div>${W.panel('', `${['Default PA · system voice', 'Asia ATC voices', 'Airport charts — Asia', 'B777 cabin layout'].map(n => `<div class="row"><span class="rl">${n}</span><span class="rr"><span class="badge green">INSTALLED</span></span></div>`).join('')}`, { flush: true })}`;
    if (sub === 'vouchers') return `<div class="content-head"><div><h1>Vouchers</h1><div class="sub">One voucher unlocks one airline pack permanently</div></div></div>${W.panel('', `${W.row('PA vouchers', '3')}${W.row('Used', '1 · China Eastern')}${W.row('Subscription', 'ULTRA · every airline')}`, { flush: true })}`;
    return `<div class="content-head"><div><h1>Official PA</h1><div class="sub">Recorded by real cabin crew · one voucher per airline</div></div>
      <div class="head-actions">${W.a('Restore purchases', 'noop', '', 'sm')}</div></div>
      <div class="store-grid">${D.store.map(p => `<div class="store-card"><div class="sc-top"><div class="sc-ic">${p.id.toUpperCase()}</div><div><div class="sc-n">${p.name}</div><div class="sc-s">${p.sub}</div></div></div><div class="sc-d">${p.desc}</div><div class="toolbar"><span class="badge">${p.size}</span>${W.a(p.vouchers ? 'Redeem 1 voucher' : 'Download', 'storeInstall', p.id, 'sm')}</div></div>`).join('')}</div>`;
  };

  /* ================= MyCockpit / capture / hardware ================= */
  window.buildCockpit = function (sub) {
    if (sub === 'nd') return `${W.panel('Navigation display', `<div class="nd-wrap"><canvas id="ndCanvas"></canvas></div>`, {})}`;
    if (sub === 'eicas') return enginesScreen();
    if (sub === 'systems') return `${W.panel('Systems', `${W.row('Electrical', 'GEN 1 · GEN 2 online')}${W.row('Hydraulics', '3 systems normal')}${W.row('Fuel', 'TANK 1 9,100 kg · TANK 2 9,300 kg')}${W.row('Air conditioning', 'Packs normal')}${W.row('Pressurisation', 'Auto · cabin 8,000 ft')}`, { flush: true })}`;
    return `<div class="content-head"><div><h1>PFD</h1><div class="sub">${F().aircraft.name} · two-way switches and live displays</div></div>
      <div class="head-actions">${W.badge('CONNECTED', 'green')}</div></div>${pfdHTML()}`;
  };

  window.buildCapture = function () { return `<div class="content-head"><div><h1>Displays</h1><div class="sub">Cockpit screens on another monitor or tablet</div></div><div class="head-actions">${W.a('Capture all', 'noop', '', 'blue sm')}</div></div>
    ${W.panel('', `${['Captain PFD', 'First officer PFD', 'ND · captain', 'EICAS'].map((n, i) => `<div class="row"><span class="rl">${n}</span><span class="rr">${W.badge(i === 0 ? 'CONNECTED' : 'STANDBY', i === 0 ? 'green' : '')}${W.a('Capture', 'noop', '', 'xs')}</span></div>`).join('')}`, { flush: true })}`; };

  window.buildHardware = function () { return `<div class="content-head"><div><h1>Devices</h1><div class="sub">WinWing hardware · two-way switches and lights</div></div></div>
    ${W.panel('', `${['MCDU', 'PFP-3N', 'EFIS-L', 'EFIS-R', 'Gear lever panel'].map((n, i) => `<div class="row"><span class="rl">${n}</span><span class="rr">${i < 2 ? W.badge('CONNECTED', 'green') : W.badge('NOT FOUND', '')}</span></div>`).join('')}`, { flush: true })}`; };
})();
