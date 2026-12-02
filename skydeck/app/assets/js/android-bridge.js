/* Android WebView TTS bridge: presents a speechSynthesis-compatible API
   backed by the native Android TextToSpeech engine. No-op in browsers. */
(function () {
  if (!window.AndroidTTS) return;
  var seq = 0, pending = {}, cachedVoices = null;
  function done(id) { var cb = pending[id]; if (cb) { delete pending[id]; try { cb(); } catch (e) {} } }
  window.__ttsDone = done;
  function Utterance(text) {
    this.text = text || ''; this.lang = 'zh-CN'; this.rate = 1; this.pitch = 1; this.volume = 1; this.voice = null;
    this.onstart = null; this.onend = null; this.onerror = null;
  }
  function getVoices() {
    if (cachedVoices) return cachedVoices;
    var raw = 'zh-CN,en-US';
    try { raw = String(AndroidTTS.voices() || raw); } catch (e) {}
    cachedVoices = raw.split(',').filter(Boolean).map(function (tag) {
      return { name: 'Android ' + tag, lang: tag, voiceURI: tag, localService: true, default: tag === 'zh-CN' };
    });
    return cachedVoices;
  }
  var synth = {
    speaking: false, pending: false, paused: false, onvoiceschanged: null,
    getVoices: getVoices,
    speak: function (u) {
      if (!u || !u.text) { if (u && u.onend) u.onend({}); return; }
      var id = 'tts' + (++seq);
      pending[id] = function () { synth.speaking = false; try { if (u.onend) u.onend({ type: 'end', utterance: u }); } catch (e) {} };
      synth.speaking = true;
      try {
        if (u.onstart) u.onstart({ type: 'start', utterance: u });
        AndroidTTS.speak(id, u.text, u.lang || 'zh-CN', u.rate || 1, u.pitch || 1);
      } catch (e) {
        synth.speaking = false;
        if (u.onerror) u.onerror({ error: 'native' });
        done(id);
      }
    },
    cancel: function () { synth.speaking = false; pending = {}; try { AndroidTTS.cancel(); } catch (e) {} },
    pause: function () { synth.paused = true; try { AndroidTTS.pause(); } catch (e) {} },
    resume: function () { synth.paused = false; try { AndroidTTS.resume(); } catch (e) {} }
  };
  try { Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true, writable: false }); }
  catch (e) { window.speechSynthesis = synth; }
  window.SpeechSynthesisUtterance = Utterance;
  setTimeout(function () { if (typeof synth.onvoiceschanged === 'function') synth.onvoiceschanged(); }, 60);
})();
