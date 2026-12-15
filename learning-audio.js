/* موتور صدای آموزشی آوانشان
   ترتیب انتخاب صدا: عربی → فارسی → هیچ (با زبان پیش‌فرض).
   برای استفاده تجاری فقط ضبط‌های مربی را اضافه کنید که حق انتشارشان را دارید. */
(() => {
  /* هیچ صدای ماشینی پخش نمی‌شود: موتور TTS مرورگر غیرفعال شده است.
     همهٔ صداها از کلیپ‌های واقعی قاری (letters/qari) و تلاوت واقعی می‌آیند. */
  const engine = { getVoices: function () { return []; }, speaking: false, pending: false, speak: function () {}, cancel: function () {} };
  const clips = window.LEARNING_CLIPS || {};
  let active, hide;

  const all = () => (engine?.getVoices?.() || []);
  const pickVoice = () => {
    const list = all();
    const score = (v) => {
      let s = 0;
      if (/^ar([-_]|$)/i.test(v.lang)) s += 100;
      else if (/^fa([-_]|$)/i.test(v.lang)) s += 80;
      else if (/^(ur|ps)([-_]|$)/i.test(v.lang)) s += 40;
      if (v.localService) s += 10;
      return s;
    };
    const sorted = list.slice().sort((a, b) => score(b) - score(a));
    return sorted[0] && score(sorted[0]) > 0 ? sorted[0] : null;
  };

  function notice(message, sticky = false) {
    let el = document.getElementById('learning-audio-status');
    if (!el) {
      el = Object.assign(document.createElement('div'), { id: 'learning-audio-status' });
      el.setAttribute('role', 'status');
      document.body.append(el);
    }
    clearTimeout(hide);
    el.hidden = !message;
    el.textContent = message || '';
    if (message && !sticky) hide = setTimeout(() => { el.hidden = true; }, 5900);
  }

  function stop() {
    if (active) active.cancel();
  }

  function speak(text, { rate = 0.8, kind = 'word', onStart } = {}) {
    stop();
    notice('');
    const clean = (text || '').normalize('NFC').trim();
    if (!clean) return Promise.resolve(0);
    return new Promise((resolve) => {
      let timer, cancelPlayback = () => {}, started = 0, done = false;

      const finish = (message, ok = false) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        active = null;
        cancelPlayback();
        if (message) notice(message);
        resolve(ok ? Math.max(1, performance.now() - started) : 0);
      };

      active = { cancel: () => finish() };

      const begin = () => {
        if (done || started) return;
        started = performance.now();
        onStart?.();
      };

      timer = setTimeout(() => finish('صدا دیر آماده شد. یک بار دیگر امتحان کنید.'), 24000);

      const path = clips[kind]?.[clean];
      if (path) {
        const player = new Audio(path);
        cancelPlayback = () => { player.pause(); };
        player.playbackRate = Math.min(1.35, Math.max(0.65, rate));
        player.onplaying = begin;
        player.onended = () => finish(null, !!started);
        player.onerror = () => finish(null, false);
        try {
          Promise.resolve(player.play()).catch(() => finish(null, false));
        } catch {
          finish(null, false);
        }
        return;
      }

      if (true) {
        finish('این بخش فقط با کلیپ واقعی قاری صدا دارد.', true);
        return;
      }

    });
  }

  window.LearningAudio = { speak, stop, notice, voices: all };
  window.addEventListener('pageshow', () => { all(); });
  if (engine?.addEventListener) engine.addEventListener('voiceschanged', () => {});
  window.addEventListener('pagehide', stop);
})();
