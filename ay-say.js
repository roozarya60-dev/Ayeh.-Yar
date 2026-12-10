/* Avaneshan - safe sound engine (Ayeh-Yar) v4
   1) word file  2) real recitation  3) letter-by-letter (syllables)  4) net voice  5) device voice
   Nothing stays silent: a missing syllable falls back to the bare letter. */
(function () {
  'use strict';
  var WORDS = null;
  var player = new Audio();
  player.preload = 'auto';
  try { player.referrerPolicy = 'no-referrer'; } catch (e) {}
  var token = 0;

  var LETTERS = '\u0627\u0628\u062A\u062B\u062C\u062D\u062E\u062F\u0630\u0631\u0632\u0633\u0634\u0635\u0636\u0637\u0638\u0639\u063A\u0641\u0642\u0643\u0644\u0645\u0646\u0647\u0648\u064A\u0623\u0625\u0622\u0629\u0649\u0624\u0626';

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
  function isMark(c) { return /[\u0610-\u061A\u064B-\u0652\u0670\u06D6-\u06ED]/.test(c); }
  function isArLetter(c) { return /[\u0621-\u064A\u0671]/.test(c); }

  function hex4(c) {
    var h = c.charCodeAt(0).toString(16).toUpperCase();
    while (h.length < 4) h = '0' + h;
    return h;
  }
  function ids(s) {
    var out = [];
    for (var i = 0; i < s.length; i++) out.push(hex4(s.charAt(i)));
    return out.join('-');
  }
  function letterUrl(s) { return './letters/' + ids(s) + '.mp3'; }
  function wordUrl(s) { return './words/' + ids(s) + '.mp3'; }

  /* split arabic text into clusters: a letter plus its marks */
  function clusters(text) {
    var chars = String(text || '').replace(/[\u0640\u200c]/g, '').split('');
    var out = [], cur = '';
    for (var i = 0; i < chars.length; i++) {
      var c = chars[i];
      if (isArLetter(c)) { if (cur) out.push(cur); cur = c; }
      else if (isMark(c) && cur) { cur += c; }
      else if (/\s/.test(c)) { if (cur) { out.push(cur); cur = ''; } out.push(' '); }
      else { if (cur) { out.push(cur); cur = ''; } }
      if (cur.length > 6) { out.push(cur); cur = ''; }
    }
    if (cur) out.push(cur);
    return out;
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

  function playOne(url, my, onEnd, onSkip) {
    var settled = false, started = false, timer = null;
    function cleanup() {
      player.onerror = null; player.onended = null; player.onplaying = null;
      if (timer) clearTimeout(timer);
    }
    function skip() { if (settled) return; settled = true; cleanup(); onSkip(); }
    function end() { if (settled) return; settled = true; cleanup(); onEnd(); }
    if (my !== token) return;
    try { player.pause(); } catch (e) {}
    player.src = url;
    player.onerror = skip;
    player.onplaying = function () { started = true; };
    player.onended = end;
    timer = setTimeout(function () { if (!started) skip(); }, 4500);
    try {
      var p = player.play();
      if (p && p.catch) p.catch(skip);
    } catch (e) { skip(); }
  }

  function runSteps(steps, idx, my, onFail) {
    if (my !== token) return;
    if (idx >= steps.length) return;
    var alts = steps[idx], k = 0;
    function tryNext() {
      if (my !== token) return;
      if (k >= alts.length) {
        if (idx === 0) onFail();
        else runSteps(steps, idx + 1, my, onFail);
        return;
      }
      var url = alts[k++];
      playOne(url, my, function () { runSteps(steps, idx + 1, my, onFail); }, tryNext);
    }
    tryNext();
  }

  function runCandidates(cands, text, rate) {
    var my = token, i = 0;
    function next() {
      if (my !== token) return;
      if (i >= cands.length) { deviceSpeak(text, rate); return; }
      var steps = cands[i++];
      runSteps(steps, 0, my, next);
    }
    next();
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
    token++;
    try { player.pause(); } catch (e) {}
    var cands = [];
    var bare = t.replace(/\s/g, '');
    var allAr = bare.length > 0 && /^[\u0621-\u064A\u0671\u064B-\u0652\u0670]+$/.test(bare);

    if (allAr && bare.length > 1) cands.push([[wordUrl(bare)]]);

    var n = norm(t);
    if (n && n.indexOf(' ') === -1 && WORDS[n]) cands.push([[WORDS[n]]]);

    if (allAr) {
      var cl = clusters(t), steps = [];
      for (var i = 0; i < cl.length; i++) {
        var c = cl[i];
        if (c === ' ') continue;
        var first = c.charAt(0);
        if (LETTERS.indexOf(first) === -1) continue;
        steps.push(c.length > 1 ? [letterUrl(c), letterUrl(first)] : [letterUrl(c)]);
      }
      if (steps.length) cands.push(steps);
    }

    cands.push([[ttsUrl(t)]]);
    runCandidates(cands, t, rate);
    return true;
  }

  function stop() {
    token++;
    try { player.pause(); } catch (e) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  }

  window.AySay = { say: say, stop: stop, norm: norm, clusters: clusters, letterUrl: letterUrl };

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
