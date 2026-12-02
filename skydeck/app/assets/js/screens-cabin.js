/* ============================================================
   Screens — PA, ATC, crew comms, first officer, passengers,
   RAAS, ground services, GSX
   ============================================================ */
(function () {
  const D = window.DATA;
  const S = () => SIM.state, F = () => SIM.flight;
  const GROUP_LABEL = { ready: 'Boarding', taxi_out: 'Before Take-off', takeoff: 'After Take-off', climb: 'Climb', cruise: 'Cruise', descent: 'Descent', approach: 'Approach', landing: 'Landing', taxi_in: 'Taxi In', parked: 'Arrival' };

  /* ================= PA ================= */
  window.buildPA = function (sub) {
    if (sub === 'bgm') return bgmScreen();
    if (sub === 'settings') return paSettings();
    const ui = UI.temp;
    const filter = ui.paFilter || 'all';
    const sel = D.announcements.find(a => a.id === ui.selPA) || null;
    const lang = SIM.annLang(sel || D.announcements[0]);
    const ttsCount = D.announcements.filter(a => a.source === 'tts').length;
    const noneCount = D.announcements.filter(a => a.source === 'none').length;
    const list = D.announcements.filter(a => filter === 'all' ? true : filter === 'none' ? a.source === 'none' : a.source === 'tts');
    let rows = '', lastPhase = '';
    list.forEach(a => {
      if (a.phase !== lastPhase) {
        rows += `<div class="pa-group"><span>${GROUP_LABEL[a.phase]}</span><span class="link" data-act="paAutoAll" data-arg="${a.phase}">All Auto ${a.auto ? 'Off' : 'On'}</span></div>`;
        lastPhase = a.phase;
      }
      const selected = sel && sel.id === a.id;
      rows += `<div class="row pa-row ${selected ? 'sel' : ''}" data-act="selectPA" data-arg="${a.id}" data-dbl="playPA|${a.id}">
        <span class="pa-check ${a.auto ? '' : 'off'}" data-act="togglePA" data-arg="${a.id}">${iconSvg('check')}</span>
        <div class="pa-name"><div class="n">${a.name}</div><div class="f">${a.file}</div></div>
        <span class="pa-col small"><span class="fake-select" data-act="paSource" data-arg="${a.id}">${a.source === 'tts' ? 'System Voice' : a.source === 'none' ? 'None' : 'Recording'}</span></span>
        <span class="pa-col small"><span class="fake-select" data-act="paChime" data-arg="${a.id}">${a.chime === 'none' ? '—' : a.chime === 'ding' ? 'Ding' : a.chime === 'dong' ? 'Dong' : 'DingDong'}</span></span>
        <span class="pa-col small"><span class="fake-select" data-act="paBgm" data-arg="${a.id}">${a.bgm ? 'BGM' : '—'}</span></span>
      </div>`;
    });

    return `
      <div class="content-head"><div><h1>PA</h1>
        <div class="sub">${F().airline.name} · ${ttsCount} by system voice · ${noneCount} will not play · ${D.announcements.length} announcements in the pack</div></div>
      </div>
      <div class="pa-layout">
        <section class="panel pa-table">
          <div class="panel-head"><span class="ph-title">Announcements</span><span class="muted tiny">${list.length} / ${D.announcements.length}</span>
            <span class="ph-right">${W.seg([['All', filter === 'all', 'all'], ['Will Not Play', filter === 'none', 'none'], ['System Voice', filter === 'tts', 'tts']], 'paFilter')}</span>
          </div>
          <div class="pa-tbl-head"><span style="width:15px"></span><span style="flex:1">Automatic / PA</span><span class="pa-col small">Source</span><span class="pa-col small">Chime</span><span class="pa-col small">BGM</span></div>
          <div class="pa-list">${rows}</div>
        </section>

        <div class="pa-side">
          <section class="panel">
            <div class="panel-head"><span class="ph-title">Controls</span></div>
            <div class="panel-body">
              <div class="ctrl-label">Airline</div>
              <div class="airline-row">${W.select('airline', D.airlines.map(a => [a.code, a.name]), F().airline.code, 'setAirline')}<span class="badge">${F().airline.langs.map(l => D.langMeta[l].label).join(' / ')}</span></div>
              <div class="ctrl-label">Announcement Language</div>
              ${W.select('paLang', [['auto', 'Automatic'], ['en', 'English'], ['zh', 'Chinese'], ['ja', 'Japanese'], ['de', 'German'], ['fr', 'French']], S().pa.lang, 'setPALang')}
              <div class="ctrl-label">Voice Source</div>
              ${W.seg([['Default', S().pa.voice === 'default', 'default'], ['Audio', S().pa.voice === 'audio', 'audio'], ['Official PA', S().pa.voice === 'official', 'official'], ['Own Script', S().pa.voice === 'own', 'own']], 'setVoiceSource')}
              <div class="hint">Default is the generic set: every airline without recordings of its own uses it. Audio uses this machine's system voice. Official PA reads the downloaded airline pack. Own Script speaks your edited script.</div>
            </div>
          </section>

          <section class="panel" style="margin-top:10px">
            <div class="panel-head"><span class="ph-title">Selected Announcement</span></div>
            <div class="panel-body">
              <div class="sel-ann">
                ${sel ? `<div class="t">${sel.name}</div><div class="d">${D.langMeta[lang].label} · ${sel.source === 'none' ? 'No audio source' : sel.source === 'record' ? 'Recording pack' : 'System voice'} · ${sel.file}</div><div class="np">${S().nowPlaying && S().nowPlaying.id === sel.id ? '<span class="led"></span> Playing now' : 'Ready'}</div>`
        : `<div class="t">Nothing Selected</div><div class="d">Select an announcement in the list on the left; double-click to play it.</div><div class="np">Nothing playing</div>`}
              </div>
              <div class="ctrl-label">Chime</div>
              <div class="sound-seg">${[['None', sel && sel.chime === 'none', 'none'], ['Ding', sel && sel.chime === 'ding', 'ding'], ['Dong', sel && sel.chime === 'dong', 'dong'], ['DingDong', sel && sel.chime === 'dingdong', 'dingdong']].map(x => `<button class="btn sm ${x[1] ? 'blue' : ''}" data-act="paSetChime" data-arg="${x[2]}">${x[0]}</button>`).join('')}</div>
              <div class="ctrl-label">BGM</div>
              <div class="sound-seg">${[['None', sel && !sel.bgm, 'off'], ['Boarding music', sel && !!sel.bgm, 'on']].map(x => `<button class="btn sm ${x[1] ? 'blue' : ''}" data-act="paSetBgm" data-arg="${x[2]}">${x[0]}</button>`).join('')}</div>
              <div class="ctrl-label">Sound</div>
              <div class="sound-seg">${[['Female', S().pa.sound === 'female', 'female'], ['Male', S().pa.sound === 'male', 'male']].map(x => `<button class="btn sm ${x[1] ? 'blue' : ''}" data-act="setPASound" data-arg="${x[2]}">${x[0]}</button>`).join('')}</div>
              <div class="pa-play-row">
                ${W.a('Play', 'playPA', sel ? sel.id : '', 'ghost blue-t sm')}
                ${W.a('Pause', 'pausePA', '', 'ghost sm')}
                ${W.a('Resume', 'resumePA', '', 'ghost sm')}
                ${W.a('Stop', 'stopPA', '', 'ghost red-t sm')}
              </div>
            </div>
          </section>
        </div>
      </div>`;
  };

  function bgmScreen() {
    return `
      <div class="content-head"><div><h1>Background Music</h1><div class="sub">Boarding music and cabin ambience, played under the announcements</div></div></div>
      <div class="two-col">
        ${W.panel('Boarding music', `${W.row('Source', 'Airline pack · boarding music')}${W.row('Volume', '35%')}${W.row('Loop', 'On')}${W.row('Play during boarding', '<span class="led"></span> Yes')}
          <div class="row"><span class="rl">Preview</span><span class="rr">${W.a('Play', 'bgmPlay', '', 'sm')}${W.a('Stop', 'bgmStop', '', 'red sm')}</span></div>`, { flush: true })}
        ${W.panel('Cabin ambience', `${W.row('Engine & air-conditioning', 'On')}${W.row('Volume', '18%')}${W.row('Call bells', 'On')}${W.row('Turbulence creaks', 'On')}
          <div class="row"><span class="rl">Preview</span><span class="rr">${W.a('Play ambience', 'ambiencePlay', '', 'sm')}${W.a('Stop', 'ambienceStop', '', 'red sm')}</span></div>`, { flush: true })}
      </div>
      ${W.panel('Available boarding music', `<div class="panel-body flush">
        ${['Default boarding music', 'ANA · boarding', 'China Eastern · boarding', 'Singapore Airlines · boarding', 'Emirates · boarding'].map((n, i) => `<div class="row"><span class="rl">${n}</span><span class="rr">${i === 0 ? '<span class="badge green">In use</span>' : W.a('Use', 'setBgmPack', i, 'xs')}</span></div>`).join('')}
      </div>`, { flush: true })}`;
  }

  function paSettings() {
    return `<div class="content-head"><div><h1>PA Settings</h1><div class="sub">Automatic playback, interlock and language behaviour</div></div></div>
      ${W.panel('Playback', `${W.row('Play announcements automatically by phase', W.sw(S().pa.auto, 'togglePAAuto'))}${W.row('Chime before announcement', W.sw(S().pa.chime, 'togglePAChime'))}${W.row('Boarding music underneath', W.sw(S().pa.bgm, 'togglePABgm'))}${W.row('Cabin ambience', W.sw(true, 'noop'))}${W.row('Interrupt PA on phase change', W.sw(false, 'noop'))}`, { flush: true })}`;
  }

  /* ================= ATC ================= */
  function atcBubble(m) {
    if (m.role === 'cpdlc') return `<div class="msg sys"><div class="meta">CPDLC · ${m.time}</div><div class="bub">${m.text}</div></div>`;
    const me = m.role === 'pilot';
    return `<div class="msg ${me ? 'me' : 'atc'}"><div class="meta"><span class="who">${m.who} · ${m.time}</span></div><div class="bub">${m.text}</div></div>`;
  }

  window.atcBubbleHTML = atcBubble;
  window.buildATC = function (sub) {
    if (sub === 'board') return flightBoard();
    if (sub === 'settings') return atcSettings();
    const f = F();
    const fac = D.atcPhraseology[S().phaseIdx] ? facilityForPhase() : 'Ground';
    return `
      <div class="content-head"><div><h1>Radio</h1><div class="sub">${f.route.map(r => r.icao).join(' ')} · ${f.number} · ${f.airline.call}</div></div>
        <div class="head-actions">${W.a('Copy log', 'copyLog', '', 'sm')}${W.a('Connect', 'atcConnect', '', 'blue sm')}</div></div>
      <div class="atc-layout">
        <div class="radio-log">
          <div class="rl-head">
            <span class="tab on" data-act="atcTab" data-arg="mine"><i class="dot"></i>My Aircraft</span>
            <span class="tab" data-act="atcTab" data-arg="other"><i class="dot" style="background:#3a3a42"></i>Other Aircraft</span>
            <span class="tab" data-act="atcTab" data-arg="cpdlc"><i class="dot" style="background:#3a3a42"></i>CPDLC</span>
            <span class="spacer"></span>
            <button class="ico-btn" data-act="copyLog">${iconSvg('clipboard')}</button>
            <button class="ico-btn" data-act="atcTransfer">${iconSvg('arrow')}</button>
          </div>
          <div class="rl-body" id="atcLog">${S().atcLog.map(atcBubble).join('') || `<div class="empty">No radio traffic yet. Start a flight to talk to clearance delivery.</div>`}</div>
          <div class="tx-bar"><span class="dots"><i></i><i></i><i></i></span><span data-live="atcTx">Standby · ${fac}</span><span class="spacer"></span><span class="muted">PTT</span></div>
        </div>

        <div class="rpanel">
          <div class="freq-card">
            <div class="fc-top"><span>${fac}</span><span>${W.badge('TX', 'blue')} ${W.badge('IFR', 'green')}</span></div>
            <div class="fc-big">${S().atcFreq.com1}</div>
            <div class="fc-sub">COM1 · 121.650 MHz<span class="fc-mon">COM2 · Hongqiao ATIS Monitor</span></div>
            <div class="fc-traffic">AT Traffic <b>44</b> <span>± 37</span></div>
            <div class="freq-grid">
              <div class="fg"><div class="k">COM2</div><div class="v">${S().atcFreq.com2}</div></div>
              <div class="fg"><div class="k">Squawk</div><div class="v">${S().squawk}</div></div>
              <div class="fg"><div class="k">ATIS</div><div class="v">K · 127.850</div></div>
              <div class="fg"><div class="k">Runway</div><div class="v">36L</div></div>
              <div class="fg"><div class="k">Stand</div><div class="v">108</div></div>
            </div>
          </div>
          <div class="panel"><div class="panel-head"><span class="ph-title">ATC Instructions</span><span class="ph-right muted">ASIA</span></div>
            <div class="panel-body ins-card">
              <div class="ir"><span>Squawk</span><b>${S().squawk}</b></div>
              <div class="ir"><span>Runway</span><b>${F().runway}</b></div>
              <div class="ir"><span>Hold position</span><b>B3</b></div>
              <div class="ir"><span>Height</span><b>FL350</b></div>
            </div>
          </div>
          <div class="panel">
            <div class="panel-head" style="padding:6px 6px 0;border:0"><div class="tabs" style="margin:0;width:100%">
              ${[['Requests', 'req'], ['Frequencies', 'freq'], ['CPDLC', 'cpdlc']].map(x => `<button data-act="atcSide" data-arg="${x[1]}">${x[0]}</button>`).join('')}
            </div></div>
            <div class="req-list" id="atcSide">${atcSide()}</div>
          </div>
        </div>
      </div>`;
  };

  function facilityForPhase() {
    const p = D.phases[S().phaseIdx].id;
    return p === 'ready' ? 'Hongqiao Ground' : p === 'taxi_out' ? 'Hongqiao Ground' : p === 'takeoff' ? 'Tower 118.100' : p === 'climb' ? 'Shanghai Departure' : p === 'approach' ? 'Wuhan Approach' : p === 'landing' ? 'Wuhan Tower' : p === 'taxi_in' ? 'Wuhan Ground' : 'Shanghai Control';
  }

  function atcSide(tab) {
    tab = UI.temp.atcSide || 'req';
    if (tab === 'freq') return `<div class="cpdlc">COM1 121.650<br>COM2 127.850<br>Guard 121.500<br>ATIS 127.200<br><br><span class="muted">Primary frequency is tuned for the current facility.</span></div><button class="btn sm" data-act="nextFreq">Next frequency</button>`;
    if (tab === 'cpdlc') return `<div class="cpdlc">${S().atcLog.filter(m => m.role === 'cpdlc').map(m => m.text).join('<br>') || 'CPDLC not logged on. Connect to the data link to receive clearances as text.'}</div><div class="toolbar" style="margin-top:6px">${W.a('Logon', 'cpdlcLogon', '', 'sm')}${W.a('Request clearance', 'cpdlcClearance', '', 'sm')}</div>`;
    return `
      ${W.a('Read back', 'atcReq', 'readback', 'wide sm')}
      ${W.a('Request crossing 36R', 'atcReq', 'crossing', 'wide sm')}
      ${W.a('Report ready for departure', 'atcReq', 'ready', 'wide sm')}
      ${W.a('Other requests', 'atcReq', 'push', 'wide sm')}
      ${W.a('Say again', 'atcReq', 'sayagain', 'wide sm')}`;
  }

  function flightBoard() {
    return `<div class="content-head"><div><h1>Flight Board</h1><div class="sub">Departures and arrivals · Shanghai Pudong (ZSPD) · ${new Date().toLocaleDateString('en-GB')}</div></div></div>
      ${W.panel('Departures', `<div class="table-wrap"><table class="tbl"><thead><tr><th>Flight</th><th>To</th><th>Time</th><th>Status</th><th>Gate</th></tr></thead><tbody>
        ${D.board.map(b => `<tr><td>${b[0]}</td><td>${b[2]}</td><td class="num">${b[3]}</td><td>${b[4]}</td><td>${b[5]}</td></tr>`).join('')}
      </tbody></table></div>`, { flush: true })}`;
  }

  function atcSettings() {
    return `<div class="content-head"><div><h1>ATC Settings</h1><div class="sub">Controller language, auto read-back and auto tuning</div></div></div>
      ${W.panel('Radio', `${W.row('Enable ATC', W.sw(true, 'noop'))}${W.row('ATC call language', 'English')}${W.row('Automatic read-back', W.sw(true, 'noop'))}${W.row('Auto tune frequency', W.sw(true, 'noop'))}${W.row('Auto squawk', W.sw(true, 'noop'))}${W.row('CPDLC', W.sw(true, 'noop'))}${W.row('AI traffic on frequency', W.sw(true, 'noop'))}`, { flush: true })}`;
  }

  /* ================= Crew comms ================= */
  window.buildComms = function (sub) {
    if (sub === 'ground') return groundComms();
    if (sub === 'settings' || sub === 'aircraft') return commsSettings(sub);
    const log = UI.temp.commsLog || [];
    return `
      <div class="content-head"><div><h1>Cabin Interphone</h1><div class="sub">Standby · purser on the interphone</div></div>
        <div class="head-actions">${W.a('Clear', 'clearComms', '', 'sm')}</div></div>
      <div class="cc-status">
        <div class="cs"><div class="k">Boarding</div><div class="v" data-live="ccBoarding">${S().pax.boarded}/${S().pax.total}</div></div>
        <div class="cs"><div class="k">Doors</div><div class="v" data-live="ccDoors">${S().phaseIdx >= 1 ? 'All closed' : 'Boarding'}</div></div>
        <div class="cs"><div class="k">Cabin Service</div><div class="v" data-live="ccService">${S().phaseIdx >= 4 ? 'In progress' : 'Not started'}</div></div>
        <div class="cs"><div class="k">Cabin Ready</div><div class="v" data-live="ccReady">${S().phaseIdx >= 2 ? 'Yes' : '—'}</div></div>
      </div>
      <div class="radio-log comms-log"><div class="rl-body" id="commsLog">
        ${log.length ? log.map(m => `<div class="msg ${m.role === 'cap' ? 'me' : 'atc'}"><div class="meta"><span class="who">${m.who} · ${m.time}</span></div><div class="bub">${m.text}</div></div>`).join('') : '<div class="empty">No interphone calls yet. Press “Call the cabin” to speak to the purser.</div>'}
      </div>
      <div class="comms-actions">
        ${W.a('Call the cabin', 'comms', 'call', 'sm')}
        ${W.a('Turbulence', 'comms', 'turb', 'sm')}
        ${W.a('Turbulence over', 'comms', 'turbover', 'sm')}
        ${W.a('Delay', 'comms', 'delay', 'sm')}
        ${W.a('Cabin report', 'comms', 'report', 'sm')}
      </div></div>`;
  };

  function groundComms() {
    return `<div class="content-head"><div><h1>Ground Comms</h1><div class="sub">Pushback, engine start and de-icing with the ground crew</div></div></div>
      <div class="two-col">
        ${W.panel('Ground crew', `${W.row('Pushback', '<span class="led"></span> Connected')}${W.row('Engine start', 'Available')}${W.row('De-icing', 'Not required')}${W.row('Marshaller', 'Stand 108')}
          <div class="row">${W.a('Request pushback', 'groundCall', 'push', 'sm')}${W.a('Request engine start', 'groundCall', 'start', 'sm')}</div>`, { flush: true })}
        ${W.panel('Interphone', `${W.row('Ground frequency', '121.900')}${W.row('Headset', 'Connected')}${W.row('Last call', 'Push and start approved')}${W.row('Crew', '3 on stand')}`, { flush: true })}
      </div>`;
  }

  function commsSettings(sub) {
    return `<div class="content-head"><div><h1>${sub === 'aircraft' ? 'Aircraft Settings' : 'Comms Settings'}</h1><div class="sub">Interphone, ground crew and purser behaviour</div></div></div>
      ${W.panel('Options', `${W.row('Enable crew comms', W.sw(true, 'noop'))}${W.row('Show dialogue as subtitles', W.sw(true, 'noop'))}${W.row('Cabin crew voice', 'Female · system')}${W.row('Purser name spoken in PA', W.sw(true, 'noop'))}${W.row('Interphone volume', '70%')}`, { flush: true })}`;
  }

  /* ================= First officer ================= */
  window.buildFO = function (sub) {
    if (sub === 'sound') return `<div class="content-head"><div><h1>Sound</h1><div class="sub">Call-out voice, volume and speed</div></div></div>
      ${W.panel('Voice', `${W.row('Voice pack', 'System voice · English')}${W.row('Voice', W.select('foVoice', ['Female', 'Male', 'Airline FO pack'], 'Female', 'noop'))}${W.row('Volume', '80%')}${W.row('Speed', 'Normal')}${W.row('Call-outs enabled', W.sw(true, 'toggleAllFO'))}`, { flush: true })}`;
    if (sub === 'how') return `<div class="content-head"><div><h1>How to Call</h1><div class="sub">The first officer calls out from the moment a flight begins; groups can be switched independently</div></div></div>
      ${W.panel('Behaviour', `${W.row('Start calling when a flight begins', W.sw(true, 'noop'))}${W.row('Call the landing rating after touchdown', W.sw(true, 'noop'))}${W.row('Call minimums', W.sw(true, 'noop'))}${W.row('Mute during PA', W.sw(true, 'noop'))}${W.row('Female or male voice', W.seg([['Female', true, 'f'], ['Male', false, 'm']], 'noop'))}`, { flush: true })}`;
    return `
      <div class="content-head"><div><h1>Which Callouts</h1><div class="sub">Switch call-out groups; each group plays its standard calls in the right phase</div></div>
        <div class="head-actions">${W.a('Test call-outs', 'foTest', '', 'sm')}</div></div>
      <section class="panel"><div class="panel-head"><span class="ph-title">Call-out groups</span><span class="ph-right muted">${D.foGroups.filter(g => S().foOn[g.id] !== false).length} / ${D.foGroups.length} enabled</span></div>
        <div class="panel-body flush">
          ${D.foGroups.map(g => `<div class="row fo-row"><span class="rl">${g.label}</span><span class="rr">${W.a('Test', 'foGroupTest', g.id, 'xs')}${W.sw(S().foOn[g.id] !== false, 'foToggle', g.id)}</span></div>`).join('')}
        </div>
      </section>
      ${W.panel('Last call-out', `<div class="row"><span class="rl" data-live="foLast">—</span><span class="rr muted">First Officer</span></div>`, { flush: true })}`;
  };

  /* ================= Passengers ================= */
  window.buildPax = function (sub) {
    if (sub === 'setup') return paxSetup();
    if (sub === 'captain') return paxCaptain();
    if (sub === 'results') return paxResults();
    if (sub === 'layouts') return paxLayouts();
    if (sub === 'settings') return paxSettings();
    const s = S();
    const seats = s.seatMap;
    return `
      <div class="content-head"><div><h1>Cabin</h1><div class="sub">${s.pax.boarded} of ${s.pax.total} on board · ${F().aircraft.name} · layout Standard</div></div>
        <div class="head-actions">${W.a('Call bell test', 'paxBell', '', 'sm')}${W.a('Seat map', 'noop', '', 'blue sm')}</div></div>
      <div class="pax-grid">
        <section class="panel"><div class="panel-head"><span class="ph-title">Cabin · seat map</span><span class="ph-right muted">A B C · D E F</span></div>
          <div class="seatmap">${seats.map((p, i) => `<div class="seat ${p.boarded ? p.kind + (p.bell ? ' bell' : '') : 'empty'}" data-act="paxSeat" data-arg="${i}" title="${p.name} · ${p.seat}">${p.seat}</div>`).join('')}</div>
        </section>
        <div>
          <div class="pax-kpi">
            <div class="kpi"><div class="k">On board</div><div class="v" data-live="paxBoarded">${s.pax.boarded}</div><div class="s">of ${s.pax.total} manifest</div></div>
            <div class="kpi"><div class="k">Call bells</div><div class="v" data-live="paxCalls">${s.pax.calls}</div><div class="s">this sector</div></div>
            <div class="kpi"><div class="k">Mood</div><div class="v" data-live="paxMood">${Math.round(s.pax.mood)}%</div><div class="s">cabin satisfaction</div></div>
          </div>
          ${W.panel('Cabin status', `${W.row('Boarding', s.phaseIdx === 0 ? 'In progress' : 'Complete')}${W.row('Doors', s.phaseIdx >= 1 ? 'All closed' : 'Open')}${W.row('Meal service', s.phaseIdx >= 4 ? 'In progress' : 'Not started')}${W.row('Cabin ready', s.phaseIdx >= 2 ? 'Yes' : '—')}${W.row('Cabin crew', D.crew.join(', '))}`, { flush: true })}
          ${W.panel('Passenger results', `${W.row('Satisfaction', s.pax.rating ? s.pax.rating + ' / 100' : 'At arrival')}${W.row('Events', '2 cabin events')}${W.row('Service', 'Standard')}`, { flush: true })}
        </div>
      </div>`;
  };

  function paxSetup() {
    return `<div class="content-head"><div><h1>Cabin setup</h1><div class="sub">Layout, ambience and the events that can happen in the cabin</div></div></div>
      <div class="two-col">
        ${W.panel('Layout', `${W.row('Aircraft', F().aircraft.name)}${W.row('Layout', 'Standard')}${W.row('Seats', F().pax)}${W.row('Rows', F().aircraft.rows)}${W.row('Classes', 'Business 1–8 · Economy 9–44')}`, { flush: true })}
        ${W.panel('Events', `${W.row('Story events', 'Occasional')}${W.row('Cabin events', 'Occasional')}${W.row('Medical events', 'Rare')}${W.row('Cabin ambience', W.sw(true, 'noop'))}${W.row('Call bells', W.sw(true, 'noop'))}`, { flush: true })}
      </div>`;
  }

  function paxCaptain() {
    const list = D.announcements.filter(a => ['welcome_aboard', 'turbulence', 'descent', 'delay_apology', 'go_around', 'emergency'].includes(a.id));
    return `<div class="content-head"><div><h1>Captain announcements</h1><div class="sub">Captain PA spoken in your own voice, independent of the cabin crew</div></div></div>
      ${W.panel('Announcements', `<div class="panel-body flush">${list.map(a => `<div class="row"><span class="rl">${a.name}</span><span class="rr">${W.a('Play', 'playPA', a.id, 'xs')}</span></div>`).join('')}</div>`, { flush: true })}`;
  }

  function paxResults() {
    const s = S();
    return `<div class="content-head"><div><h1>Passenger results</h1><div class="sub">How the cabin felt about this sector</div></div></div>
      <div class="two-col">
        ${W.panel('Rating', `<div class="big-rating"><div class="br-num" data-live="paxRating">${s.pax.rating || '—'}</div><div class="br-sub">out of 100</div></div>${W.row('Cabin crew', '92')}${W.row('Comfort', '88')}${W.row('Service', '90')}${W.row('Announcements', '94')}`, { flush: true })}
        ${W.panel('Events this sector', `${W.row('Call bells', s.pax.calls)}${W.row('Medical events', '0')}${W.row('Drunk passengers', '1')}${W.row('Scenic views', '0')}${W.row('Go-arounds', s.goArounds)}`, { flush: true })}
      </div>`;
  }

  function paxLayouts() {
    return `<div class="content-head"><div><h1>Cabin layouts</h1><div class="sub">Per aircraft type, with a library you can edit, import and export</div></div></div>
      ${W.panel('', `<div class="table-wrap"><table class="tbl"><thead><tr><th>Aircraft</th><th>Name</th><th>Source</th><th>Seats</th></tr></thead><tbody>
      ${[['B77W', 'Standard', 'Library', 354], ['B77W', 'High density', 'Library', 396], ['A20N', 'Standard', 'Library', 174], ['A359', 'Standard', 'Library', 325], ['B738', 'Standard', 'Library', 162]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><span class="badge">${r[2]}</span></td><td class="num">${r[3]}</td></tr>`).join('')}
      </tbody></table></div>`, { flush: true })}
      <div class="toolbar" style="margin-top:10px">${W.a('New', 'noop', '', 'sm')}${W.a('Edit', 'noop', '', 'sm')}${W.a('Duplicate', 'noop', '', 'sm')}${W.a('Import', 'noop', '', 'sm')}${W.a('Export', 'noop', '', 'sm')}</div>`;
  }

  function paxSettings() {
    return `<div class="content-head"><div><h1>Passengers Settings</h1><div class="sub">Passenger system behaviour</div></div></div>
      ${W.panel('Options', `${W.row('Enable passenger system', W.sw(true, 'noop'))}${W.row('SimBrief manifest', W.sw(true, 'noop'))}${W.row('Cabin crew calls', W.sw(true, 'noop'))}${W.row('Captain announcements', W.sw(true, 'noop'))}`, { flush: true })}`;
  }

  /* ================= RAAS ================= */
  window.buildRAAS = function (sub) {
    if (sub === 'callouts') return raasCallouts();
    if (sub === 'displays') return raasDisplays();
    if (sub === 'settings') return raasSettings();
    return `
      <div class="content-head"><div><h1>Overview</h1><div class="sub">Working · runway awareness on taxi, take-off, approach and landing</div></div>
        <div class="head-actions">${W.a('Self test', 'raasTest', '', 'blue sm')}</div></div>
      ${W.panel('', `<div class="panel-body flush">
        ${[['RAAS', '<span class="led"></span> Working'], ['This Aircraft', F().aircraft.name], ['Aircraft profiles', "This aircraft's own file"], ['Distance Unit', 'Meters'], ['ROP', 'On']].map(x => `<div class="row"><span class="rl">${x[0]}</span><span class="rr">${x[1]}</span></div>`).join('')}
      </div>`, { flush: true })}
      <div class="two-col">
        ${W.panel('Runway', `<div class="panel-body flush">
          ${W.row('Nearest Runway', `<b class="amber">${F().arr.runways[0][0]}</b>`)}
          ${W.row('To Threshold', '7,784 m')}
          ${W.row('Runway Length', F().arr.runways[0][1].toLocaleString() + ' m')}
          ${W.row('Nearby Airports', '3 airports · 8 runway directions')}
          ${W.row('Transition altitude', F().arr.transAlt.toLocaleString() + ' ft')}
        </div>`, { flush: true })}
        ${W.panel('Display messages', `<div class="panel-body flush">
          ${W.row('Showing Now', 'None')}${W.row('Screen Injection', 'On')}${W.row('Displays', '4')}${W.row('Cockpit Pages', '1 connected · 11 on standby')}${W.row('In-Sim Files', 'Installed (SkyDeck\'s)')}
        </div>`, { flush: true })}
      </div>`;
  };

  function raasCallouts() {
    return `<div class="content-head"><div><h1>Callouts</h1><div class="sub">Approaching and on-runway calls with remaining length</div></div></div>
      ${W.panel('Call-outs', `<div class="panel-body flush">
        ${['Approaching runway', 'On runway', 'Extended holding', 'Distance remaining', 'Taxiway advisory', 'Landing runway'].map((n, i) => `<div class="row"><span class="rl">${n}</span><span class="rr">${W.a('Test', 'raasCall', i, 'xs')}${W.sw(true, 'noop')}</span></div>`).join('')}
      </div>`, { flush: true })}`;
  }

  function raasDisplays() {
    return `<div class="content-head"><div><h1>Displays</h1><div class="sub">Optional RAAS / ROP text injected into the cockpit displays</div></div></div>
      ${W.panel('Screen injection', `${W.row('Enable injection', W.sw(true, 'noop'))}${W.row('Font', 'Boeing PFD')}${W.row('Position', 'Above attitude indicator')}${W.row('Colour', 'Amber / Green')}${W.row('Show on landing', W.sw(true, 'noop'))}`, { flush: true })}
      ${W.panel('Preview', `<div class="raas-preview"><span class="rp-a">27L</span><span class="rp-b">7,784</span><span class="rp-c">36L</span></div>`, {})}`;
  }

  function raasSettings() {
    return `<div class="content-head"><div><h1>RAAS Settings</h1><div class="sub">Speaker tone, distances and self-test</div></div></div>
      ${W.panel('Options', `${W.row('Speaker tone', 'High quality')}${W.row('Distance units', 'Meters')}${W.row('Alert volume', '80%')}${W.row('Power-up self-test', W.sw(true, 'noop'))}${W.row('Applies to', 'All aircraft')}`, { flush: true })}`;
  }

  /* ================= Ground services ================= */
  window.buildGround = function (sub) {
    const s = S();
    if (sub === 'aircraft') return `${W.panel('My Aircraft', `${W.row('Type', F().aircraft.name)}${W.row('Stand', F().stand)}${W.row('Doors', '4')}${W.row('Fuel capacity', F().aircraft.fuelCap.toLocaleString() + ' kg')}${W.row('Cargo holds', '3')}`, { flush: true })}`;
    if (sub === 'profiles' || sub === 'airports' || sub === 'settings' || sub === 'services' || sub === 'jetbridges')
      return `<div class="content-head"><div><h1>${sub[0].toUpperCase() + sub.slice(1)}</h1><div class="sub">Ground services configuration</div></div></div>
        ${W.panel('', `${W.row('Profile', 'Airport default')}${W.row('Services', 'Fuel, catering, baggage, boarding')}${W.row('Vehicles', '17 models detected')}${W.row('Walking passengers', W.sw(true, 'noop'))}${W.row('Jet bridges', W.sw(true, 'noop'))}`, { flush: true })}`;
    return `
      <div class="content-head"><div><h1>Overview</h1><div class="sub">Needs ATC · services follow ATC's AI traffic</div></div></div>
      ${W.notice('Ground services follow ATC\'s AI traffic, so ATC must be running. ATC is on in the EFB; services start when you start a flight.', 'info')}
      <div class="gs-status">
        ${[['Airport', F().dep.icao], ['ATC Traffic', S().started ? '14' : '—'], ['Turnarounds', S().started ? '3' : '—'], ['Vehicles', S().services.fuel ? '8' : '—'], ['People', S().services.boarding ? '42' : '—'], ['Stand', F().stand], ['GSX Airport Profile', 'Default']].map(x => `<div class="gs-cell"><div class="k">${x[0]}</div><div class="v">${x[1]}</div></div>`).join('')}
      </div>
      ${W.panel('Quick actions', `<div class="panel-body flush">
        <div class="row"><span class="rl">Load</span><span class="rr">${W.seg([['Light', true, 'light'], ['Medium', false, 'medium'], ['Full', false, 'full']], 'gsLoad')}</span></div>
        <div class="row"><span class="rl">Content</span><span class="rr">${W.seg([['All', true, 'all'], ['Bridges only', false, 'bridges'], ['No people', false, 'none']], 'gsContent')}</span></div>
        <div class="row"><span class="rl">Bubble mode</span><span class="rr">${W.sw(true, 'noop')}</span></div>
        <div class="row"><span class="rl">Re-dock jet bridges</span><span class="rr">${W.a('Run', 'gsAction', 'jetbridge', 'sm')}</span></div>
      </div>`, { flush: true })}
      <div class="two-col">
        ${W.panel('Service progress', `${['fuel', 'catering', 'baggage', 'boarding'].map(k => `<div class="row"><span class="rl" style="text-transform:capitalize">${k}</span><span class="rr"><span class="progress-mini"><i style="width:${Math.round(s.services[k] * 100)}%"></i></span>${Math.round(s.services[k] * 100)}%</span></div>`).join('')}`, { flush: true })}
        ${W.panel('Vehicle models', `${W.row('Detected', '17 models · 2026-10-07')}${W.row('Pushback', 'Towbarless')}${W.row('Fuel', 'Hydrant dispenser')}${W.row('Catering', 'Hi-lift')}${W.row('Baggage', 'Belt loader · 2')}`, { flush: true })}
      </div>`;
  };

  window.buildGSX = function (sub) {
    if (sub === 'settings') return `<div class="content-head"><div><h1>GSX Settings</h1><div class="sub">Couatl live update, automation and menu language</div></div></div>${W.panel('', `${W.row('GSX Pro detected', '<span class="led"></span> Yes')}${W.row('Menu language', 'Chinese (auto)')}${W.row('Auto close after service', W.sw(true, 'noop'))}${W.row('Show progress badge', W.sw(true, 'noop'))}`, { flush: true })}`;
    return `
      <div class="content-head"><div><h1>Services</h1><div class="sub">GSX Pro · Stand ${F().stand} · ${F().aircraft.name}</div></div>
        <div class="head-actions">${W.a('Request all services', 'gsxAll', '', 'blue sm')}</div></div>
      ${W.panel('', `<div class="panel-body flush">
        ${[['Fuel', 'fuel', '18,400 kg'], ['Catering', 'catering', '154 pax'], ['Baggage', 'baggage', '8,400 kg'], ['Boarding', 'boarding', S().pax.boarded + ' pax'], ['Pushback', 'pushback', 'Tail west'], ['De-icing', 'deice', 'Not required']].map(x => `<div class="row"><span class="rl">${x[0]}</span><span class="rr">${W.a(S().services[x[1]] ? 'Cancel' : 'Call', 'gsxService', x[1], 'xs')}<span class="muted">${x[2]}</span><span class="progress-mini"><i style="width:${Math.round(S().services[x[1]] * 100)}%"></i></span></span></div>`).join('')}
      </div>`, { flush: true })}
      ${W.notice('GSX is operated from the EFB; the menu is translated into the interface language.', 'info')}`;
  };
})();
