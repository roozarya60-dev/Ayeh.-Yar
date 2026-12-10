/* Avaneshan - safe sound engine (Ayeh-Yar)
   Layers: 1) real word recitation 2) Arabic voice from the net 3) device voice.
   So letters and words have sound even on a phone with no Arabic voice. */
(function () {
  'use strict';
  var WORDS = null;
  var player = new Audio();
  player.preload = 'auto';
  var token = 0;

  function norm(t) {
    return (t || '').replace(/[\u0610-\u061A\u064B-\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/\u0671/g, '\u0627').replace(/[\u0623\u0625\u0622]/g, '\u0627')
      .replace(/[\u0649\u064A]/g, '\u06CC').replace(/\u0629/g, '\u0647')
      .replace(/\u0643/g, '\u06A9').replace(/\u200c/g, '').replace(/\s+/g, ' ').trim();
  }

  function loadWords() {
    if (WORDS) return;
    try { WORDS = JSON.parse(localStorage.getItem('ayp-words-v1') || 'null'); } catch (e) {}
    if (!WORDS) WORDS = {};
  }

  function isLetter(t) {
    var bare = t.replace(/[\u0610-\u061A\u064B-\u0655\u0670\u06D6-\u06ED]/g, '').trim();
    return bare.length === 1 && /[\u0621-\u064A\u0671]/.test(bare);
  }
  function hasHarek(t) { return /[\u064B-\u0650]/.test(t); }

  function deviceSpeak(t, rate) {
    var engine = window.speechSynthesis;
    if (!engine || !window.SpeechSynthesisUtterance) return false;
    try { engine.cancel(); } catch (e) {}
    var u = new SpeechSynthesisUtterance(t);
    var voices = (engine.getVoices && engine.getVoices()) || [];
    var pick = null, i;
    for (i = 0; i < voices.length; i++) if (/^ar([-_]|$)/i.test(voices[i].lang)) { pick = voices[i]; break; }
    if (!pick) for (i = 0; i < voices.length; i++) if (/^fa([-_]|$)/i.test(voices[i].lang)) { pick = voices[i]; break; }
    if (pick) { u.voice = pick; u.lang = pick.lang; } else { u.lang = 'ar-SA'; }
    u.rate = Math.min(1.2, Math.max(0.5, rate || 0.8));
    try { engine.speak(u); return true; } catch (e) { return false; }
  }

  function playUrl(url, text, rate) {
    var my = ++token;
    try { player.pause(); } catch (e) {}
    player.src = url;
    var done = false;
    var fail = function () {
      if (done || my !== token) return;
      done = true;
      deviceSpeak(text, rate);
    };
    player.onerror = fail;
    try {
      var p = player.play();
      if (p && p.catch) p.catch(fail);
    } catch (e) { fail(); }
  }

  function ttsUrl(text) {
    var q = text;
    if (isLetter(q) && !hasHarek(q)) q = q + '\u064E';
    return 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ar&ttsspeed=0.85&q=' + encodeURIComponent(q);
  }

  function say(text, rate) {
    var t = String(text || '').normalize('NFC').trim();
    if (!t) return false;
    loadWords();
    var n = norm(t);
    if (n && n.indexOf(' ') === -1 && WORDS[n]) { playUrl(WORDS[n], t, rate); return true; }
    playUrl(ttsUrl(t), t, rate);
    return true;
  }

  function stop() {
    token++;
    try { player.pause(); } catch (e) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  }

  window.AySay = { say: say, stop: stop, norm: norm };

  function hookAudio() {
    var LA = window.LearningAudio;
    if (!LA || LA.__aySay) return;
    var orig = LA.speak;
    LA.speak = function (text) {
      if (window.AySay.say(text)) return Promise.resolve(600);
      return orig.apply(LA, arguments);
    };
    LA.__aySay = true;
  }
  hookAudio();
  var tries = 0;
  var timer = setInterval(function () {
    hookAudio();
    if (window.LearningAudio && window.LearningAudio.__aySay) clearInterval(timer);
    if (++tries > 60) clearInterval(timer);
  }, 300);

  function kidsPage() { return /kids\.html$/.test(location.pathname); }

  function wrapKids() {
    if (!kidsPage()) return;
    if (typeof window.speak === 'function' && !window.speak.__aySay) {
      var origSpeak = window.speak;
      var wrapped = function (t, rate) {
        var on = 1;
        try { if (typeof S !== 'undefined' && S && 'snd' in S) on = S.snd; } catch (e) {}
        if (!on) {
          try { if (window.toast) window.toast('\u0635\u062F\u0627 \u062E\u0627\u0645\u0648\u0634 \u0627\u0633\u062A\u061B \u062F\u06A9\u0645\u0647\u0654 \uD83D\uDD0A \u0631\u0627 \u0628\u0632\u0646'); } catch (e) {}
          return;
        }
        if (window.AySay.say(t, rate)) return;
        return origSpeak.apply(window, arguments);
      };
      wrapped.__aySay = true;
      window.speak = wrapped;
    }
    if (typeof window.go === 'function' && !window.go.__aySay) {
      var origGo = window.go;
      var goWrapped = function () {
        try { window.AySay.stop(); } catch (e) {}
        return origGo.apply(window, arguments);
      };
      goWrapped.__aySay = true;
      window.go = goWrapped;
    }
    var tops = document.querySelectorAll('.top');
    for (var i = 0; i < tops.length; i++) {
      if (tops[i].querySelector('.ay-homechip')) continue;
      var a = document.createElement('a');
      a.className = 'chip ay-homechip';
      a.href = './index.html';
      a.style.textDecoration = 'none';
      a.style.color = 'inherit';
      a.setAttribute('aria-label', '\u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u0635\u0641\u062D\u0647\u0654 \u0627\u0635\u0644\u06CC');
      a.textContent = '\uD83C\uDFE0 \u062E\u0627\u0646\u0647\u0654 \u0622\u06CC\u0647\u200C\u06CC\u0627\u0631';
      tops[i].insertBefore(a, tops[i].firstChild);
    }
  }

  if (kidsPage()) {
    wrapKids();
    try { new MutationObserver(wrapKids).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }
  window.addEventListener('pagehide', stop);
})();
