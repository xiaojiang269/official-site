/* ============================================================
   Flight simulation, cabin PA playback, ATC, first officer
   ============================================================ */
window.SIM = (function () {
  const D = window.DATA;
  const listeners = {};
  const now = () => new Date();

  const state = {
    started: false, complete: false, paused: false, rate: 1,
    phaseIdx: 0, phaseT: 0, simTime: 0, blend: 1,
    data: { gs: 0, ias: 0, tas: 0, alt: 0, ra: 14, hdg: 177, vs: 0, fpm: 0, oat: 15 },
    from: null, target: null,
    flightTime: 0, progress: 0, goArounds: 0,
    lights: { nav: 'ON', bcn: 'OFF', land: 'OFF', taxi: 'OFF', nose: 'OFF', strobe: 'OFF', logo: 'AUTO', wing: 'OFF', rwy: 'OFF', smk: 'AUTO', belt: 'OFF', emer: 'OFF' },
    lightAuto: { nav: 1, bcn: 1, land: 1, taxi: 1, nose: 0, strobe: 1, logo: 1, wing: 0, rwy: 0, smk: 1, belt: 1, emer: 1 },
    pa: { airline: 'MU', lang: 'auto', voice: 'default', chime: true, bgm: true, sound: 'female', auto: true, history: [] },
    nowPlaying: null, lastPA: null, history: [],
    atcLog: [], atcTx: false, atcFreq: { com1: '121.650', com2: '127.850' }, squawk: '4521',
    foOn: {}, foFired: {}, foPending: [],
    services: { fuel: 0, catering: 0, baggage: 0, boarding: 0, pushback: 0, deice: 0 },
    seatMap: [], pax: { total: 154, boarded: 0, rating: null, calls: 0, mood: 92 },
    checklistDone: {}, checkTick: 0,
    landing: null, score: null,
    historyLog: D.logbookSeed.slice(),
    persisted: null,
    theme: 'night', lang: 'zh', miniPanel: false, planEdit: false,
    perf: { temp: 18, wind: 6, qnh: 1018, weight: 285, flaps: '15', runway: '36L', condition: 'DRY' }
  };

  const flight = {
    airline: D.airlines[2], number: 'MU 501', aircraft: D.aircraft[0],
    dep: D.airports[1], arr: D.airports[3],
    gate: 'A12', stand: '108', runway: '36L', arrRunway: D.airports[3].runways[0][0], cruiseAlt: 35000, pax: 154,
    captain: '张伟', purser: '李思颖',
    distance: 0, route: [], blockMin: 0, date: null
  };

  /* ---------- tiny event bus ---------- */
  function on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); return () => off(ev, fn); }
  function off(ev, fn) { listeners[ev] = (listeners[ev] || []).filter(f => f !== fn); }
  function emit(ev, payload) { (listeners[ev] || []).forEach(f => { try { f(payload); } catch (e) { console.error(e); } }); }

  /* ---------- init ---------- */
  function refreshPlan() {
    if (!flight.arrRunway) flight.arrRunway = flight.arr.runways[0][0];
    flight.route = D.buildRoute(flight.dep, flight.arr);
    let routeDist = 0;
    for (let i = 1; i < flight.route.length; i++) routeDist += D.gcDist(flight.route[i - 1], flight.route[i]);
    flight.distance = Math.round(routeDist || D.gcDist(flight.dep, flight.arr));
    flight.blockMin = Math.max(35, Math.round(flight.distance / 460 * 60) + 24);
    flight.date = now();
    state.pax.total = flight.pax;
    buildSeats();
    seedRadio();
    save();
  }

  function buildSeats() {
    const rows = flight.aircraft.rows, letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    const used = {};
    const seats = [];
    for (let r = 1; r <= rows * 6; r++) {
      const row = Math.ceil(r / 6), seat = row + letters[(r - 1) % 6];
      let name, kind;
      if (r % 7 === 0) { name = D.enNames[r % D.enNames.length]; kind = 'man'; }
      else {
        name = D.surnames[(r * 13) % D.surnames.length] + D.given[(r * 7) % D.given.length];
        kind = r % 11 === 0 ? 'child' : (r % 2 ? 'man' : 'woman');
      }
      used[seat] = true;
      seats.push({ seat, row, col: letters[(r - 1) % 6], name, kind, boarded: false, bell: false, mood: 80 + (r % 18) });
    }
    state.seatMap = seats.slice(0, flight.pax);
    state.pax.total = state.seatMap.length;
  }

  function setAirline(code) {
    const a = D.allAirlines.find(x => x.code === code);
    if (!a) return;
    flight.airline = a;
    flight.number = a.code + ' ' + a.flight;
    state.pa.airline = code;
    refreshPlan();
    emit('flight');
  }

  function setAirports(depIcao, arrIcao) {
    const dep = D.allAirports.find(a => a.icao === depIcao), arr = D.allAirports.find(a => a.icao === arrIcao);
    if (dep) flight.dep = dep;
    if (arr) flight.arr = arr;
    flight.runway = flight.dep.runways[0][0];
    flight.arrRunway = flight.arr.runways[0][0];
    refreshPlan();
    emit('flight');
  }

  function setAircraft(id) {
    const ac = D.allAircraft.find(a => a.id === id);
    if (ac) { flight.aircraft = ac; flight.pax = Math.min(flight.pax, ac.pax); refreshPlan(); emit('flight'); }
  }

  function updateFlightPlan(patch) {
    patch = patch || {};
    const dep = patch.dep ? D.allAirports.find(a => a.icao === patch.dep) : null;
    const arr = patch.arr ? D.allAirports.find(a => a.icao === patch.arr) : null;
    const ac = patch.aircraftId ? D.allAircraft.find(a => a.id === patch.aircraftId) : null;
    const al = patch.airlineCode ? D.allAirlines.find(a => a.code === patch.airlineCode) : null;
    if (patch.dep && !dep) return { ok: false, error: '未知出发机场' };
    if (patch.arr && !arr) return { ok: false, error: '未知到达机场' };
    if (patch.aircraftId && !ac) return { ok: false, error: '未知机型' };
    if (patch.airlineCode && !al) return { ok: false, error: '未知航空公司' };
    const nextDep = dep || flight.dep, nextArr = arr || flight.arr, nextAc = ac || flight.aircraft;
    const nextAirline = al || flight.airline;
    if (nextDep.icao === nextArr.icao) return { ok: false, error: '出发和到达机场不能相同' };
    let nextNumber = flight.number;
    if (patch.number != null) {
      nextNumber = String(patch.number).trim().toUpperCase().slice(0, 12);
      if (!nextNumber) return { ok: false, error: '航班号不能为空' };
    }
    if (al) {
      const m = nextNumber.match(/([0-9]+)\s*$/);
      const digits = m ? m[1] : '';
      nextNumber = al.code + ' ' + (digits || al.flight || '101');
    }
    let nextAlt = flight.cruiseAlt;
    if (patch.cruiseAlt != null) {
      nextAlt = Math.round(Number(patch.cruiseAlt));
      if (!Number.isFinite(nextAlt) || nextAlt < 10000 || nextAlt > 45000) return { ok: false, error: '巡航高度需在 10,000–45,000 ft' };
      nextAlt = Math.round(nextAlt / 500) * 500;
    }
    let nextPax = flight.pax;
    if (patch.pax != null) {
      nextPax = Math.round(Number(patch.pax));
      if (!Number.isFinite(nextPax) || nextPax < 1 || nextPax > nextAc.pax) return { ok: false, error: '乘客数需在 1–' + nextAc.pax + ' 之间' };
    }
    nextPax = Math.max(1, Math.min(nextPax, nextAc.pax));
    flight.dep = nextDep;
    flight.arr = nextArr;
    flight.aircraft = nextAc;
    flight.airline = nextAirline;
    state.pa.airline = nextAirline.code;
    flight.number = nextNumber;
    flight.cruiseAlt = nextAlt;
    flight.pax = nextPax;
    if (patch.gate != null) flight.gate = String(patch.gate).trim().toUpperCase().slice(0, 8) || flight.gate;
    if (patch.stand != null) flight.stand = String(patch.stand).trim().toUpperCase().slice(0, 8) || flight.stand;
    if (patch.runwayId) flight.runway = String(patch.runwayId).trim().toUpperCase().slice(0, 8);
    if (patch.arrRunwayId) flight.arrRunway = String(patch.arrRunwayId).trim().toUpperCase().slice(0, 8);
    if (patch.dep && !patch.runwayId) flight.runway = flight.dep.runways[0][0];
    if (patch.arr && !patch.arrRunwayId) flight.arrRunway = flight.arr.runways[0][0];
    if (!flight.arrRunway || !flight.arr.runways.some(r => r[0] === flight.arrRunway)) flight.arrRunway = flight.arr.runways[0][0];
    if (!flight.dep.runways.some(r => r[0] === flight.runway)) flight.runway = flight.dep.runways[0][0];
    refreshPlan();
    emit('flight');
    save();
    return { ok: true };
  }

  /* ---------- data ---------- */
  function phase() { return D.phases[state.phaseIdx]; }

  function applyPhase(idx, opts) {
    opts = opts || {};
    state.phaseIdx = idx;
    state.phaseT = 0;
    const p = D.phases[idx];
    state.from = Object.assign({}, state.data);
    state.target = { gs: p.gs, ias: p.ias, tas: p.tas, alt: p.alt, vs: p.vs, fpm: p.vs, ra: p.onGround ? (idx === 0 ? 14 : 0) : Math.min(p.alt, 2200) };
    state.blend = opts.jump ? 1 : 0;
    if (opts.jump) Object.assign(state.data, state.target);
    state.phaseStart = now().getTime();
    onPhase(p);
    emit('phase', { idx, phase: p });
  }

  function progressFor(idx, t, dur) {
    const base = { 0: 0, 1: 0.005, 2: 0.02, 3: 0.10, 4: 0.42, 5: 0.66, 6: 0.85, 7: 0.965, 8: 0.992, 9: 1 };
    const next = { 0: 0.005, 1: 0.02, 2: 0.10, 3: 0.42, 4: 0.66, 5: 0.85, 6: 0.965, 7: 0.992, 8: 1, 9: 1 };
    const k = dur ? Math.min(1, t / dur) : 1;
    return base[idx] + (next[idx] - base[idx]) * k;
  }

  /* ---------- phase events ---------- */
  function onPhase(p) {
    const idx = state.phaseIdx;
    /* lights logic */
    if (p.id === 'taxi_out') { setLight('bcn', 'ON'); setLight('taxi', 'ON'); setLight('nav', 'ON'); setLight('strobe', 'OFF'); }
    if (p.id === 'takeoff') { setLight('land', 'ON'); setLight('strobe', 'ON'); setLight('rwy', 'OFF'); setLight('taxi', 'OFF'); }
    if (p.id === 'landing') { setLight('land', 'ON'); setLight('strobe', 'ON'); }
    if (p.id === 'taxi_in') { setLight('land', 'OFF'); setLight('strobe', 'OFF'); setLight('taxi', 'ON'); }
    if (p.id === 'parked') { setLight('taxi', 'OFF'); setLight('bcn', 'OFF'); }
    if (p.id === 'climb') setLight('rwy', 'OFF');

    /* seat belt */
    if (p.id === 'takeoff') state.lights.belt = 'ON';
    if (p.id === 'climb') state.lights.belt = 'AUTO';
    if (p.id === 'descent') state.lights.belt = 'ON';
    if (p.id === 'parked') state.lights.belt = 'OFF';

    /* PA auto */
    if (state.pa.auto) {
      const items = D.announcements.filter(a => a.phase === p.id && a.auto && a.source !== 'none');
      items.forEach((a, i) => setTimeout(() => queueAnnouncement(a), 2500 + i * 900));
    }

    /* FO call-outs */
    state.foFired[idx] = false;
    const fo = D.foGroups.filter(g => state.foOn[g.id] !== false);
    fo.forEach(g => g.calls.filter(c => c.phase === p.id).forEach(c => {
      if (!c.at) setTimeout(() => foCall(g.id, c.t), 1800);
    }));

    /* ATC */
    const ph = D.atcPhraseology[p.id] || [];
    ph.forEach((m, i) => setTimeout(() => atcAdd(m[0], m[1], m[2], true), 1800 + i * 2600));

    /* services / pax */
    if (p.id === 'takeoff') state.pax.boardingDone = true;
    if (p.id === 'taxi_in') state.services.pushback = 0;
    if (p.id === 'parked') finish();

    /* BGM */
    if (p.id === 'ready' && state.pa.bgm) AUDIO.startBGM();
    if (p.id === 'taxi_out') AUDIO.stopBGM();

    /* checklist auto-tick */
    autoChecklist(p.id);

    /* cabin event */
    if (p.id === 'cruise') setTimeout(cabinEvent, 26000);

    save();
  }

  function autoChecklist(ph) {
    const cl = D.checklists.find(c => c.phase === ph);
    if (!cl) return;
    cl.items.forEach((it, i) => {
      if (it[1] === 'auto') {
        setTimeout(() => { state.checklistDone[ph + ':' + i] = true; emit('checklist'); }, 900 + i * 700);
      }
    });
  }

  function finish() {
    if (state.complete) return;
    state.complete = true;
    calcScore();
    state.historyLog.unshift({
      date: now().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
      flight: flight.number, route: flight.dep.icao + '–' + flight.arr.icao,
      type: flight.aircraft.name, block: fmtHours(state.flightTime),
      score: state.score.total, land: state.landing ? state.landing.vs + ' fpm' : '—'
    });
    state.pax.rating = state.score.paxRating;
    emit('complete');
    save();
  }

  function cabinEvent() {
    if (state.phaseIdx !== 4) return;
    const seat = state.seatMap[Math.floor(Math.random() * state.seatMap.length)];
    if (!seat) return;
    seat.bell = true; state.pax.calls++;
    emit('cabin', { seat });
    setTimeout(() => { seat.bell = false; emit('cabin', { seat }); }, 12000);
  }

  function calcScore() {
    const l = state.landing || {};
    const total = Math.max(62, Math.round(100 - Math.abs((l.vsNum || -180) + 150) / 12 - (l.g || 1.3) * 6 + (l.centre || 0)));
    state.score = {
      total: Math.min(99, total),
      landing: l.score || 90,
      stability: 92,
      phase: 94,
      paxRating: Math.max(70, Math.min(99, 82 + Math.round((100 - state.pax.calls * 3) / 3))),
      pax: Math.round((state.pax.mood + 8) / 10)
    };
    state.landing = Object.assign({ vs: '-186 fpm', vsNum: -186, g: 1.32, pitch: '3.1°', roll: '0.4°', dist: '1,240 ft', score: 90, centre: 6 }, state.landing || {});
  }

  /* ---------- tick ---------- */
  let lastTick = Date.now();
  function tick() {
    const t = Date.now();
    let dt = (t - lastTick) / 1000;
    lastTick = t;
    if (dt > 1.2) dt = 1.2;
    if (!state.started || state.paused) return;
    dt *= state.rate;
    state.simTime += dt;
    state.phaseT += dt;

    const p = phase();
    if (p.dur && state.phaseT >= p.dur) {
      if (state.phaseIdx < D.phases.length - 1) applyPhase(state.phaseIdx + 1);
      else state.paused = true;
    }

    /* blend values */
    if (state.blend < 1) state.blend = Math.min(1, state.blend + dt / 5.5);
    const e = state.blend < 1 ? 1 - Math.pow(1 - state.blend, 3) : 1;
    ['gs', 'ias', 'tas', 'alt', 'vs', 'fpm', 'ra'].forEach(k => {
      const a = state.from ? state.from[k] : 0, b = state.target ? state.target[k] : 0;
      state.data[k] = a + (b - a) * e;
    });
    /* live jitter */
    const j = (n) => (Math.random() - .5) * n;
    state.data.ias = Math.round(state.data.ias + j(1.2));
    state.data.tas = Math.round(state.data.tas + j(1.4));
    state.data.gs = Math.round(state.data.gs + j(1.2));
    state.data.alt = Math.round(state.data.alt + j(6));
    state.data.ra = p.onGround ? Math.max(0, Math.round((state.data.ra || 0) + j(2))) : Math.min(Math.round(state.data.alt), Math.round(state.data.ra || 0));
    state.data.vs = Math.round(state.data.vs + j(20));
    state.data.fpm = state.data.vs;
    state.data.hdg = Math.round(bearingAt(progressFor(state.phaseIdx, state.phaseT, p.dur)));
    state.data.oat = Math.round(15 - state.data.alt / 1000 * 1.9);

    /* flight time airborne */
    if (state.phaseIdx >= 2 && state.phaseIdx <= 8) state.flightTime += dt;

    /* pax boarding during ready */
    if (state.phaseIdx === 0) {
      const target = Math.min(state.pax.total, Math.round(state.pax.total * Math.min(1, state.phaseT / 62)));
      if (target > state.pax.boarded) {
        for (let i = state.pax.boarded; i < target; i++) if (state.seatMap[i]) state.seatMap[i].boarded = true;
        state.pax.boarded = target;
      }
    }
    /* cruise pax mood */
    if (state.phaseIdx === 4 && Math.random() < 0.01) {
      const s = state.seatMap[Math.floor(Math.random() * state.seatMap.length)];
      if (s) s.mood = Math.min(100, s.mood + 1);
    }

    /* landing analysis at touchdown */
    if (state.phaseIdx === 7 && state.phaseT > 6 && !state.landing) {
      const vs = -Math.round(150 + Math.random() * 90);
      state.landing = { vs: vs + ' fpm', vsNum: vs, g: (1.28 + Math.random() * .1).toFixed(2), pitch: (2.6 + Math.random()).toFixed(1) + '°', roll: (Math.random() * .8).toFixed(1) + '°', dist: Math.round(980 + Math.random() * 520).toLocaleString() + ' ft', score: Math.max(70, 100 - Math.abs(vs + 160) / 8), centre: 4 };
      state.data.ra = 0;
      emit('landing', state.landing);
      AUDIO.chime('ding');
    }

    /* FO timed calls */
    const fo = D.foGroups.filter(g => state.foOn[g.id] !== false);
    fo.forEach(g => g.calls.filter(c => c.phase === p.id && c.at && state.phaseT >= c.at).forEach(c => {
      const key = p.id + g.id + c.t;
      if (!state.foFired[key]) { state.foFired[key] = true; foCall(g.id, c.t); }
    }));

    state.progress = progressFor(state.phaseIdx, state.phaseT, p.dur);

    /* ground services progress */
    if (state.phaseIdx === 0) {
      const t0 = Math.min(1, state.phaseT / 60);
      state.services.fuel = t0; state.services.catering = t0; state.services.baggage = t0; state.services.boarding = t0; state.services.pushback = 0; state.services.deice = 0;
    }
    if (state.phaseIdx === 1) { state.services.pushback = Math.min(1, state.phaseT / 20); state.services.boarding = state.services.fuel = state.services.baggage = Math.max(0, state.services.fuel - dt / 20); }
    if (state.phaseIdx >= 2) state.services = { fuel: 0, catering: 0, baggage: 0, boarding: 0, pushback: 0, deice: 0 };

    /* save periodically */
    if (Math.floor(state.simTime) % 15 === 0) save();
  }
  setInterval(tick, 250);

  function bearingAt(p) {
    const total = D.gcDist(flight.dep, flight.arr);
    let acc = 0, target = total * p;
    for (let i = 0; i < flight.route.length - 1; i++) {
      const a = flight.route[i], b = flight.route[i + 1];
      const seg = D.gcDist(a, b);
      if (acc + seg >= target || i === flight.route.length - 2) {
        const t = seg ? Math.min(1, (target - acc) / seg) : 0;
        const lat = a.lat + (b.lat - a.lat) * t, lon = a.lon + (b.lon - a.lon) * t;
        return D.bearing(a, { lat, lon });
      }
      acc += seg;
    }
    return 0;
  }

  function position() {
    const total = D.gcDist(flight.dep, flight.arr);
    let acc = 0, target = total * state.progress;
    for (let i = 0; i < flight.route.length - 1; i++) {
      const a = flight.route[i], b = flight.route[i + 1];
      const seg = D.gcDist(a, b);
      if (acc + seg >= target || i === flight.route.length - 2) {
        const t = seg ? Math.min(1, Math.max(0, (target - acc) / seg)) : 0;
        return { lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t, leg: i };
      }
      acc += seg;
    }
    return { lat: flight.arr.lat, lon: flight.arr.lon, leg: 4 };
  }

  function start() {
    if (state.started && !state.paused) return;
    if (!state.started) {
      state.started = true;
      state.complete = false;
      state.phaseIdx = 0;
      state.flightTime = 0; state.simTime = 0; state.pa.history = [];
      state.landing = null; state.score = null; state.pax.boarded = 0; state.pax.calls = 0; state.pax.rating = null;
      state.pax.mood = 86 + Math.floor(Math.random() * 10);
      state.seatMap.forEach(s => { s.boarded = false; s.bell = false; });
    }
    state.paused = false;
    lastTick = Date.now();
    AUDIO.resume();
    applyPhase(state.phaseIdx, { jump: state.phaseIdx > 0 });
    emit('start');
    toast('Flight ' + flight.number + ' started — ' + flight.dep.icao + ' → ' + flight.arr.icao);
    save();
  }

  function stop() {
    state.started = false; state.paused = false; state.phaseIdx = 0; state.phaseT = 0;
    state.flightTime = 0; state.progress = 0; state.complete = false;
    stopPA(); AUDIO.stopBGM(); AUDIO.stopAmbience();
    state.data = { gs: 0, ias: 0, tas: 0, alt: 0, ra: 14, hdg: 177, vs: 0, fpm: 0, oat: 15 };
    emit('stop');
    save();
  }

  function pause() { state.paused = !state.paused; emit('pause'); }
  function setPhase(idx, opts) { applyPhase(Math.max(0, Math.min(9, idx)), opts || { jump: true }); emit('flight'); }

  /* ---------- lights ---------- */
  function setLight(k, v) { state.lights[k] = v; emit('lights'); }
  function cycleLight(k) {
    const seq = ['OFF', 'ON', 'AUTO'];
    const cur = state.lights[k];
    state.lights[k] = cur === 'OFF' ? 'ON' : cur === 'ON' ? 'AUTO' : 'OFF';
    emit('lights');
  }

  /* ---------- ATC ---------- */
  function stamp() { return now().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }

  function seedRadio() {
    if (state.started) return;
    const f = flight, call = f.airline.call + ' ' + f.airline.flight;
    const t = (m) => new Date(Date.now() - m * 60000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    state.atcLog = [
      { role: 'atc', who: 'Hongqiao Ground', text: call + ', Hongqiao Ground, radar contact. Push and start approved, face south.', time: t(6) },
      { role: 'pilot', who: call, text: 'Push and start approved, facing south, ' + call + '.', time: t(5) },
      { role: 'atc', who: 'Hongqiao Ground', text: call + ', taxi to holding point runway ' + f.runway + ' via B3, hold short runway ' + f.runway + '.', time: t(4) },
      { role: 'pilot', who: call, text: 'Taxi to holding point ' + f.runway + ' via B3, hold short ' + f.runway + ', ' + call + '.', time: t(3) }
    ];
  }

  function atcAdd(role, who, text, auto) {
    state.atcLog.push({ role, who, text: fill(text), time: stamp(), auto: !!auto });
    if (state.atcLog.length > 120) state.atcLog.shift();
    emit('atc');
  }

  function atcRequest(kind) {
    const f = flight.airline.call + ' ' + flight.airline.flight;
    const replies = {
      readback: [['pilot', 'Readback', 'Readback correct, ' + f + '.'], ['atc', currentFacility(), 'Affirmative, ' + f + '.']],
      crossing: [['pilot', 'Request', f + ', request crossing runway 36R.'], ['atc', 'Ground', f + ', cross runway 36R approved, report vacated.']],
      ready: [['pilot', 'Departure', f + ', ready for departure.'], ['atc', 'Tower', f + ', line up and wait runway 36L.']],
      sayagain: [['pilot', 'Say again', f + ', say again for ' + f + '.'], ['atc', currentFacility(), 'I say again: ' + lastAtcText()]],
      push: [['pilot', 'Pushback', 'Ground, ' + f + ', request pushback and start-up.'], ['atc', 'Ground', f + ', push and start approved, tail west.']],
      taxi: [['pilot', 'Taxi', 'Ground, ' + f + ', ready to taxi.'], ['atc', 'Ground', f + ', taxi to holding point runway ' + flight.runway + ' via B3, hold short.']],
      fuel: [['pilot', 'Request', f + ', request fuel figures.'], ['atc', 'Operations', f + ', fuel 18.4 tonnes, 45 minutes reserve.']]
    };
    (replies[kind] || replies.sayagain).forEach((m, i) => {
      setTimeout(() => { atcAdd(m[0], m[1], m[2]); AUDIO.chime(i === 0 ? 'ding' : 'dong'); }, i * 1400);
    });
    if (kind === 'ready') state.pa.auto && queueAnnouncement(findAnn('before_takeoff_check'));
  }

  function currentFacility() {
    const p = phase().id;
    if (p === 'ready') return 'Clearance Delivery';
    if (p === 'taxi_out' || p === 'taxi_in' || p === 'parked') return 'Ground';
    if (p === 'takeoff' || p === 'landing') return 'Tower';
    if (p === 'climb') return 'Departure';
    if (p === 'approach') return 'Approach';
    return 'Control';
  }
  function lastAtcText() { const a = state.atcLog.filter(x => x.role === 'atc'); return a.length ? a[a.length - 1].text : 'Standby.'; }

  function cpdlc(text) {
    state.atcLog.push({ role: 'cpdlc', who: 'CPDLC', text: text, time: stamp() });
    emit('atc');
  }

  function flightBoard() { return D.board; }

  /* ---------- PA ---------- */
  const fillKeys = {};
  function fill(text, lang) {
    if (!text) return '';
    const arr = flight.arr, dep = flight.dep;
    const ctx = {
      airline: flight.airline.name, flight: flight.number, callsign: flight.airline.call + ' ' + flight.airline.flight,
      dest: arr.icao, destCity: arr.city, destName: arr.name, origin: dep.icao, originCity: dep.city,
      gate: flight.gate, stand: flight.stand, mins: Math.max(20, Math.round(state.progress >= 1 ? 0 : (1 - state.progress) * flight.blockMin)),
      alt: flight.cruiseAlt.toLocaleString(), currentAlt: Math.round(state.data.alt || 0).toLocaleString(),
      captain: flight.captain, purser: flight.purser, delay: 35, reason: 'air traffic flow restrictions',
      meal1: 'beef with rice', meal2: 'chicken with noodles', view: 'the Yangtze river and the city of Wuhan',
      localTime: now().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), temp: (D.metar(arr, now().getHours()).temp),
      carousel: 6, divert: 'ZSHC', facility: currentFacility()
    };
    if (lang === 'zh' && window.I18N) {
      ctx.airline = I18N.t(ctx.airline); ctx.destCity = I18N.t(ctx.destCity); ctx.destName = I18N.t(ctx.destName);
      ctx.originCity = I18N.t(ctx.originCity); ctx.reason = '空中交通流量限制';
      ctx.meal1 = '牛肉配米饭'; ctx.meal2 = '鸡肉配面条'; ctx.view = '长江与武汉城区';
    }
    return text.replace(/\{(\w+)\}/g, (m, k) => ctx[k] != null ? ctx[k] : m);
  }

  function annLang(a) {
    const l = state.pa.lang === 'auto' ? (flight.airline.langs[0] || 'en') : state.pa.lang;
    if (a[l]) return l;
    if (l !== 'en' && a.en) return 'en';
    return 'en';
  }

  function findAnn(id) { return D.announcements.find(a => a.id === id); }

  let queue = [], busy = false;
  function queueAnnouncement(a) {
    if (!a) return;
    if (queue.find(x => x.id === a.id) || (state.nowPlaying && state.nowPlaying.id === a.id)) return;
    queue.push(a);
    pump();
  }

  function pump() {
    if (busy || !queue.length) return;
    const a = queue.shift();
    play(a);
  }

  function play(a, opts) {
    opts = opts || {};
    if (a.source === 'none') { toast(a.name + ': no audio source (None)'); return; }
    busy = true;
    const lang = annLang(a);
    const text = fill(a[lang] || a.en, lang);
    const meta = D.langMeta[lang] || D.langMeta.en;
    state.nowPlaying = { id: a.id, name: a.name, lang, langLabel: meta.label, text, started: Date.now(), file: a.file };
    state.lastPA = a;
    if (!state.pa.history) state.pa.history = [];
    state.pa.history.unshift({ id: a.id, name: a.name, lang, time: stamp() });
    emit('pa', state.nowPlaying);
    if (a.chime !== 'none') AUDIO.chime(a.chime);
    if (a.bgm && state.pa.bgm) AUDIO.startBGM();
    else if (state.phaseIdx >= 1) AUDIO.stopBGM();
    const delay = a.chime !== 'none' ? 780 : 260;
    setTimeout(() => {
      AUDIO.speak(text, meta.tag, { rate: state.pa.sound === 'male' ? .94 : .99, pitch: state.pa.sound === 'male' ? .85 : 1.08 }, () => {
        busy = false;
        state.nowPlaying = null;
        emit('pa', null);
        setTimeout(pump, 700);
      });
    }, delay);
  }

  function playById(id, opts) {
    const a = findAnn(id);
    if (!a) return;
    queue = [];
    play(a, opts);
  }

  function stopPA() {
    queue = [];
    busy = false;
    state.nowPlaying = null;
    AUDIO.stopSpeaking();
    AUDIO.stopBGM();
    emit('pa', null);
  }

  /* ---------- first officer ---------- */
  function foCall(groupId, text) {
    const g = D.foGroups.find(x => x.id === groupId);
    if (!g || state.foOn[groupId] === false) return;
    if (state.nowPlaying || AUDIO.speaking) { state.foPending.push({ groupId, text }); setTimeout(flushFo, 12000); return; }
    AUDIO.speak(text, 'en-US', { rate: .99, pitch: state.pa.sound === 'male' ? .86 : 1.02 });
    emit('fo', { text });
  }
  function flushFo() {
    if (state.nowPlaying || AUDIO.speaking) return;
    const p = state.foPending.shift();
    if (p) foCall(p.groupId, p.text);
  }

  function toggleFO(id) {
    const g = D.foGroups.find(x => x.id === id);
    if (!g) return;
    state.foOn[id] = state.foOn[id] === false ? true : false;
    emit('fo-toggle');
  }

  /* ---------- aircraft ---------- */
  function toggleService(k) {
    state.services[k] = state.services[k] ? 0 : 1;
    emit('services');
    toast((state.services[k] ? 'Calling ' : 'Cancelling ') + k + ' service');
  }

  /* ---------- settings ---------- */
  function setSetting(k, v) { state.pa[k] = v; emit('settings'); save(); }

  /* ---------- persistence ---------- */
  function snapshot() {
    return {
      phaseIdx: state.phaseIdx, phaseT: state.phaseT, flightTime: state.flightTime, simTime: state.simTime,
      started: state.started, complete: state.complete, goArounds: state.goArounds,
      flight: { airline: flight.airline.code, number: flight.number, aircraft: flight.aircraft.id, dep: flight.dep.icao, arr: flight.arr.icao, gate: flight.gate, stand: flight.stand, runway: flight.runway, arrRunway: flight.arrRunway, cruiseAlt: flight.cruiseAlt, pax: flight.pax, captain: flight.captain, purser: flight.purser },
      lights: state.lights, pa: state.pa, progress: state.progress
    };
  }
  let saveTimer = 0;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem('ia_efb_flight', JSON.stringify(snapshot())); } catch (e) {}
    }, 400);
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem('ia_efb_flight') || 'null');
      if (!s) return false;
      state.persisted = s;
      return true;
    } catch (e) { return false; }
  }
  function continueFlight() {
    const s = state.persisted;
    if (!s) return false;
    const al = D.allAirlines.find(a => a.code === s.flight.airline);
    if (al) flight.airline = al;
    flight.number = s.flight.number;
    const ac = D.allAircraft.find(a => a.id === s.flight.aircraft); if (ac) flight.aircraft = ac;
    const dep = D.allAirports.find(a => a.icao === s.flight.dep), arr = D.allAirports.find(a => a.icao === s.flight.arr);
    if (dep) flight.dep = dep; if (arr) flight.arr = arr;
    Object.assign(flight, { gate: s.flight.gate, stand: s.flight.stand, runway: s.flight.runway, arrRunway: s.flight.arrRunway, cruiseAlt: s.flight.cruiseAlt, pax: s.flight.pax, captain: s.flight.captain, purser: s.flight.purser });
    if (!flight.arrRunway) flight.arrRunway = flight.arr.runways[0][0];
    refreshPlan();
    state.started = s.started; state.complete = s.complete; state.flightTime = s.flightTime; state.simTime = s.simTime;
    state.lights = Object.assign(state.lights, s.lights || {});
    state.pa = Object.assign(state.pa, s.pa || {});
    state.paused = false;
    applyPhase(s.phaseIdx, { jump: true });
    state.phaseT = s.phaseT || 0;
    lastTick = Date.now();
    emit('start');
    return true;
  }

  function fmtHours(sec) {
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    return h + ':' + String(m).padStart(2, '0');
  }

  /* ---------- derived ---------- */
  function remaining() {
    if (!flight.distance) return 0;
    return Math.max(0, Math.round(flight.distance * (1 - state.progress)));
  }
  function eta() {
    const rem = remaining();
    const gs = Math.max(140, state.data.gs || 450);
    return new Date(Date.now() + rem / gs * 3600 * 1000);
  }
  function localTime() { return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }
  function utcTime() { return new Date().toISOString().slice(11, 16); }

  function toast(msg) { emit('toast', msg); }

  /* ---------- boot ---------- */
  refreshPlan();
  D.foGroups.forEach(g => state.foOn[g.id] = true);
  load();

  return {
    state, flight, on, off,
    setAirline, setAirports, setAircraft, updateFlightPlan, start, stop, pause, setPhase, setLight, cycleLight,
    atcAdd, atcRequest, cpdlc, seedRadio, flightBoard, queueAnnouncement, playById, stopPA, findAnn, fill, annLang,
    toggleFO, foCall, toggleService, setSetting,
    position, remaining, eta, localTime, utcTime, progressFor, phase,
    save, load, continueFlight, snapshot, fmtHours,
    get phaseIdx() { return state.phaseIdx }, get data() { return state.data; },
    get progress() { return state.progress }, get nowPlaying() { return state.nowPlaying }
  };
})();
