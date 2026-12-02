/* ============================================================
   Audio: cabin chimes, boarding music, cabin ambience, TTS PA
   ============================================================ */
window.AUDIO = (function () {
  let ctx = null, master = null;
  let bgmNodes = null, bgmGain = null, bgmTimers = [];
  let ambNode = null, ambGain = null;
  let speaking = false;
  let voicesReady = false;

  const S = {
    chimeVol: 0.55,
    bgmVol: 0.35,
    voiceVol: 1.0,
    ambience: 0.18,
    rate: 0.98,
    voiceName: '',
    enabled: true
  };

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 1;
    master.connect(ctx.destination);
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => { voicesReady = true; };
    }
  }

  function resume() {
    init();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  /* ---------- chime ---------- */
  function tone(freq, t0, dur, type, vol, toFreq) {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, ctx.currentTime + t0);
    if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, ctx.currentTime + t0 + dur);
    g.gain.setValueAtTime(0, ctx.currentTime + t0);
    g.gain.linearRampToValueAtTime(vol, ctx.currentTime + t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t0 + dur);
    o.connect(g); g.connect(master);
    o.start(ctx.currentTime + t0); o.stop(ctx.currentTime + t0 + dur + 0.02);
  }

  function chime(kind) {
    if (!S.enabled) return;
    resume();
    if (!ctx) return;
    const v = S.chimeVol;
    if (kind === 'ding') {
      tone(1174, 0, 0.55, 'sine', 0.5 * v, 990);
      tone(1760, 0, 0.32, 'sine', 0.22 * v);
    } else if (kind === 'dong') {
      tone(523, 0, 0.7, 'sine', 0.55 * v, 440);
      tone(784, 0, 0.4, 'sine', 0.2 * v);
    } else if (kind === 'dingdong') {
      tone(1046, 0, 0.45, 'sine', 0.5 * v, 880);
      tone(659, 0.42, 0.75, 'sine', 0.5 * v, 587);
    } else if (kind === 'chime') {
      tone(880, 0, 0.5, 'sine', 0.4 * v);
      tone(1108, 0.25, 0.5, 'sine', 0.35 * v);
    }
  }

  function alertTone(kind) {
    resume();
    if (!ctx) return;
    if (kind === 'raas') {
      tone(660, 0, 0.7, 'square', 0.12, 520);
      tone(660, 0.8, 0.7, 'square', 0.12, 520);
    } else if (kind === 'tcas') {
      tone(1250, 0, 0.18, 'square', 0.1);
      tone(900, 0.2, 0.18, 'square', 0.1);
    } else {
      chime('dingdong');
    }
  }

  /* ---------- boarding music ---------- */
  const PROG = [
    [261.6, 329.6, 392.0, 523.3],
    [220.0, 261.6, 329.6, 440.0],
    [174.6, 220.0, 261.6, 349.2],
    [196.0, 246.9, 293.7, 392.0]
  ];

  function startBGM() {
    if (bgmNodes || !S.enabled) return;
    resume();
    if (!ctx) return;
    bgmGain = ctx.createGain();
    bgmGain.gain.value = 0;
    bgmGain.connect(master);
    bgmGain.gain.setTargetAtTime(S.bgmVol * 0.22, ctx.currentTime, 1.2);
    bgmNodes = [];
    let step = 0;
    const playBar = () => {
      if (!bgmNodes) return;
      const chord = PROG[step % PROG.length];
      const t = ctx.currentTime + 0.05;
      chord.forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = f * (i === 3 ? 1 : 1);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.09, t + 0.6);
        g.gain.linearRampToValueAtTime(0.05, t + 2.4);
        g.gain.linearRampToValueAtTime(0, t + 3.4);
        o.connect(g); g.connect(bgmGain);
        o.start(t); o.stop(t + 3.5);
        bgmNodes.push(o);
      });
      step++;
    };
    playBar();
    bgmTimers.push(setInterval(playBar, 3600));
    /* soft arpeggio shimmer */
    let n = 0;
    bgmTimers.push(setInterval(() => {
      if (!bgmNodes) return;
      const chord = PROG[Math.floor(n / 4) % PROG.length];
      tone(chord[n % 4] * 2, 0, 1.4, 'sine', 0.03 * S.bgmVol, chord[n % 4] * 1.5);
      n++;
    }, 900));
  }

  function stopBGM() {
    bgmTimers.forEach(clearInterval);
    bgmTimers = [];
    if (bgmGain && ctx) bgmGain.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    const nodes = bgmNodes;
    bgmNodes = null;
    setTimeout(() => { if (nodes) nodes.forEach(o => { try { o.stop(); } catch (e) {} }); }, 600);
  }

  /* ---------- cabin ambience ---------- */
  function startAmbience() {
    resume();
    if (ambNode || !ctx) return;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.012 * white) / 1.012;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    ambGain = ctx.createGain(); ambGain.gain.value = 0;
    src.connect(lp); lp.connect(ambGain); ambGain.connect(master);
    src.start();
    ambGain.gain.setTargetAtTime(S.ambience * 0.12, ctx.currentTime, 1.5);
    ambNode = src;
  }

  function stopAmbience() {
    if (ambGain && ctx) ambGain.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
    const n = ambNode; ambNode = null;
    setTimeout(() => { try { n && n.stop(); } catch (e) {} }, 800);
  }

  /* ---------- speech ---------- */
  function pickVoice(langTag) {
    if (!window.speechSynthesis) return null;
    const list = window.speechSynthesis.getVoices();
    if (S.voiceName) {
      const v = list.find(v => v.name === S.voiceName);
      if (v) return v;
    }
    const base = (langTag || 'en-US').slice(0, 2).toLowerCase();
    const exact = list.find(v => v.lang.replace('_', '-').toLowerCase() === langTag.toLowerCase());
    if (exact) return exact;
    const any = list.find(v => v.lang.replace('_', '-').toLowerCase().startsWith(base));
    return any || null;
  }

  function speak(text, langTag, opts, done) {
    opts = opts || {};
    if (!window.speechSynthesis || !text) { done && done(); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = langTag || 'en-US';
    u.rate = opts.rate || S.rate;
    u.pitch = opts.pitch || 1.0;
    u.volume = (opts.volume != null ? opts.volume : S.voiceVol);
    const v = pickVoice(u.lang);
    if (v) u.voice = v;
    let finished = false;
    const end = () => { if (finished) return; finished = true; speaking = false; done && done(); };
    u.onend = end;
    u.onerror = end;
    speaking = true;
    window.speechSynthesis.speak(u);
    /* safety net: some engines never fire onend */
    const est = Math.max(3200, text.length * 62);
    setTimeout(() => { if (!finished) end(); }, est);
  }

  function stopSpeaking() {
    try { window.speechSynthesis.cancel(); } catch (e) {}
    speaking = false;
  }

  function pauseSpeaking() {
    try { window.speechSynthesis.pause(); } catch (e) {}
  }

  function resumeSpeaking() {
    try { window.speechSynthesis.resume(); } catch (e) {}
  }

  function voices() {
    if (!window.speechSynthesis) return [];
    return window.speechSynthesis.getVoices().filter(v => ['en', 'zh', 'ja', 'de', 'fr', 'nl'].includes(v.lang.slice(0, 2)));
  }

  function set(k, v) {
    S[k] = v;
    if (k === 'bgmVol' && bgmGain && ctx) bgmGain.gain.setTargetAtTime(v * 0.22, ctx.currentTime, .4);
    if (k === 'ambience' && ambGain && ctx) ambGain.gain.setTargetAtTime(v * 0.12, ctx.currentTime, .4);
  }

  return { init, resume, chime, alertTone, startBGM, stopBGM, startAmbience, stopAmbience,
    speak, stopSpeaking, pauseSpeaking, resumeSpeaking, voices, set, S, get speaking() { return speaking; } };
})();
