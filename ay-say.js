/* Avaneshan - safe sound engine (Ayeh-Yar) v2
   Order: 1) local mp3 (letters, kids words) 2) recitation 3) net voice 4) device voice */
(function () {
  'use strict';
  var WORDS = null;
  var player = new Audio();
  player.preload = 'auto';
  try { player.referrerPolicy = 'no-referrer'; } catch (e) {}
  var token = 0;

  var LETTERS = '\u0627\u0628\u062A\u062B\u062C\u062D\u062E\u062F\u0630\u0631\u0632\u0633\u0634\u0635\u0636\u0637\u0638\u0639\u063A\u0641\u0642\u0643\u0644\u0645\u0646\u0647\u0648\u064A\u0623\u0625\u0622\u0629\u0649\u0624\u0626';
  var HARAKAT = '\u064E\u0650\u064F\u0652';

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

  function hex4(c) {
    var h = c.charCodeAt(0).toString(16).toUpperCase();
    while (h.length < 4) h = '0' + h;
    return h;
  }

  /* letter, syllable or word we ship as a file: ./letters/ and ./words/ */
  function localUrl(t) {
    var chars = String(t || '').replace(/[\u0640\s]/g, '').split('');
    if (chars.length < 1 || chars.length > 14) return null;
    for (var j = 0; j < chars.length; j++) {
      var c = chars[j];
      if (!/[\u0621-\u064A\u0671]/.test(c) && !/[\u064B-\u0652\u0670]/.test(c)) return null;
    }
    var out = [];
    for (var i = 0; i < chars.length; i++) out.push(hex4(chars[i]));
    var id = out.join('-');
    if (chars.length === 1) return LETTERS.indexOf(chars[0]) > -1 ? './letters/' + id + '.mp3' : './words/' + id + '.mp3';
    if (chars.length === 2 && HARAKAT.indexOf(chars[1]) > -1 && LETTERS.indexOf(chars[0]) > -1) return './letters/' + id + '.mp3';
    return './words/' + id + '.mp3';
  }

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

  function toast(msg) {
    try {
      var d = document.createElement('div');
      d.textContent = msg;
      d.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#1b3b2f;color:#fff;' +
        'padding:10px 16px;border-radius:12px;font-family:Vazirmatn,sans-serif;font-size:14px;z-index:99999;direction:rtl';
      document.body.appendChild(d);
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2600);
    } catch (e) {}
  }

  function playChain(urls, text, rate) {
    var my = ++token;
    var i = 0;

    function fallback() {
      if (my !== token) return;
      token++;
      if (!deviceSpeak(text, rate)) toast('\u0635\u062F\u0627 \u067E\u062E\u0634 \u0646\u0634\u062F\u061B \u0627\u06CC\u0646\u062A\u0631\u0646\u062A \u0631\u0627 \u0686\u06A9 \u06A9\u0646');
    }

    function step() {
      if (my !== token) return;
      if (i >= urls.length) { fallback(); return; }
      var url = urls[i++];
      var settled = false;
      var timer = null;
      function go() {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        player.onerror = null;
        player.onplaying = null;
        try { player.pause(); } catch (e) {}
        step();
      }
      try { player.pause(); } catch (e) {}
      player.src = url;
      player.onerror = go;
      player.onplaying = function () { settled = true; if (timer) clearTimeout(timer); };
      timer = setTimeout(function () { if (!settled && player.readyState < 3) go(); }, 3500);
      try {
        var p = player.play();
        if (p && p.catch) p.catch(function () { go(); });
      } catch (e) { go(); }
    }
    step();
  }

  function ttsUrl(text) {
    var q = text;
    if (isLetter(q) && !hasHarek(q)) q = q + '\u064E';
    return 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ar&ttsspeed=0.85&q=' + encodeURIComponent(q);
  }

  function say(text, rate) {
    var t = String(text || '').normalize('NFC').replace(/\u200c/g, '').trim();
    if (!t) return false;
    loadWords();
    var urls = [];
    var local = localUrl(t);
    if (local) urls.push(local);
    var n = norm(t);
    if (n && n.indexOf(' ') === -1 && WORDS[n]) urls.push(WORDS[n]);
    urls.push(ttsUrl(t));
    playChain(urls, t, rate);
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
    if (!LA || LA.__aySay) return true;
    var orig = LA.speak;
    LA.speak = function (text) {
      if (window.AySay.say(text)) return Promise.resolve(600);
      return orig.apply(LA, arguments);
    };
    LA.__aySay = true;
    return true;
  }

  function kidsPage() { return /kids\.html$/.test(location.pathname); }

  function wrapKids() {
    if (!kidsPage()) return true;
    var ok = true;
    if (typeof window.speak === 'function' && !window.speak.__aySay) {
      var origSpeak = window.speak;
      var wrapped = function (t, rate) {
        var on = 1;
        try { if (typeof S !== 'undefined' && S && 'snd' in S) on = S.snd; } catch (e) {}
        if (!on) {
          try { if (window.toast) window.toast('\u0635\u062F\u0627 \u062E\u0627\u0645\u0648\u0634 \u0627\u0633\u062A\u061B \u062F\u06A9\u0645\u0647\u0654 \u0635\u062F\u0627 \u0631\u0627 \u0628\u0632\u0646'); } catch (e) {}
          return;
        }
        if (window.AySay.say(t, rate)) return;
        return origSpeak.apply(window, arguments);
      };
      wrapped.__aySay = true;
      window.speak = wrapped;
    } else if (typeof window.speak !== 'function' || !window.speak.__aySay) ok = false;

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
    return ok;
  }

  function tick() {
    var a = hookAudio();
    var b = wrapKids();
    return a && b;
  }
  tick();
  var tries = 0;
  var timer = setInterval(function () {
    if (tick() || ++tries > 80) clearInterval(timer);
  }, 250);

  if (kidsPage()) {
    try { new MutationObserver(function () { tick(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }
  window.addEventListener('pagehide', stop);
})();
