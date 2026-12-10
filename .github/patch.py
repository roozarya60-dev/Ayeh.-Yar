#!/usr/bin/env python3
# Ayeh-Yar version 5: home button, qari choice, letter sound
import io

NEW_SAY = r'''/* Avaneshan - safe sound engine (Ayeh-Yar)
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
'''

CSS_ADD = '''
/* ---- home button and qari choice (v5) ---- */
.ayp-head .ayp-close{order:1}
.ayp-head .ayp-head-t{order:2;flex:1;min-width:0}
.ayp-head .ayp-home{order:3}
.ayp-home,.ayp-home2{flex:none;border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.2);color:#fff;border-radius:12px;padding:8px 11px;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap}
.ayp-home2{border:1px solid #ccece3;background:#fff;color:#0f766e;padding:7px 10px}
.ayp-qari{display:flex;align-items:center;gap:8px;padding:0 14px 8px}
.ayp-qari span{font-size:12px;font-weight:800;color:#0f766e;flex:none}
.ayp-qari select{flex:1;min-height:42px;border-radius:14px;border:1px solid #ccece3;background:#fff;color:#0f2b28;font-family:inherit;font-size:13px;font-weight:700;padding:0 10px;outline:none}
.ayp-qari select:focus{border-color:#34d399;box-shadow:0 0 0 4px rgba(52,211,153,.18)}
.ayp-homefab{position:fixed;z-index:56;bottom:16px;left:12px;display:none;align-items:center;gap:6px;border:0;border-radius:99px;padding:10px 15px;font-family:inherit;font-size:12px;font-weight:800;color:#fff;cursor:pointer;background:linear-gradient(135deg,#0f766e,#16a34a);box-shadow:0 14px 26px -14px rgba(15,118,110,.95)}
.ayp-homefab span{font-size:15px}
.ayp-homefab.show{display:inline-flex}
@media (max-width:420px){.ayp-home,.ayp-home2{padding:7px 9px;font-size:11px}}
'''


def rep(s, old, new, tag):
    if old not in s:
        raise SystemExit('MISS[' + tag + ']')
    return s.replace(old, new, 1)


def read(p):
    return io.open(p, encoding='utf-8').read()


def write(p, s):
    io.open(p, 'w', encoding='utf-8').write(s)


write('ay-say.js', NEW_SAY)

p = 'index.html'
s = read(p)
if 'ay-say.js' not in s:
    s = rep(s, '      <script src="./learning-clips.js"></script>',
            '      <script src="./ay-say.js"></script>\n      <script src="./learning-clips.js"></script>', 'index')
    write(p, s)

p = 'kids.html'
s = read(p)
if 'ay-say.js' not in s:
    s = rep(s, '<script>', '<script src="./ay-say.js"></script>\n<script>', 'kids')
    write(p, s)

p = 'sw.js'
s = read(p)
s = s.replace('ayehyar-shell-v7', 'ayehyar-shell-v8')
if "'./ay-say.js'" not in s:
    s = rep(s, "'./ay-kids-sound.js'", "'./ay-say.js', './ay-kids-sound.js', './ay-entry.js', './ay-colors.css'", 'sw')
write(p, s)

p = 'ay-plus.css'
s = read(p)
if 'ayp-homefab' not in s:
    write(p, s + CSS_ADD)

p = 'ay-plus.js'
s = read(p)
s = rep(s, "  var CDN = 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/';",
'''  var AY = 'https://everyayah.com/data/';
  var QARIS = [
    { id: 'alafasy',  name: '\u0645\u0634\u0627\u0631\u06CC \u0627\u0644\u0639\u0641\u0627\u0633\u06CC',        dir: 'Alafasy_128kbps' },
    { id: 'sudais',   name: '\u0639\u0628\u062F\u0627\u0644\u0631\u062D\u0645\u0646 \u0627\u0644\u0633\u062F\u06CC\u0633',      dir: 'Abdurrahmaan_As-Sudais_192kbps' },
    { id: 'shatri',   name: '\u0623\u0628\u0648\u0628\u06A9\u0631 \u0627\u0644\u0634\u0627\u0637\u0631\u06CC',        dir: 'Abu Bakr Ash-Shaatree_128kbps' },
    { id: 'husary',   name: '\u0645\u062D\u0645\u0648\u062F \u062E\u0644\u06CC\u0644 \u0627\u0644\u062D\u0635\u0631\u06CC',    dir: 'Husary_128kbps' },
    { id: 'minshawi', name: '\u0645\u062D\u0645\u062F \u0635\u062F\u06CC\u0642 \u0627\u0644\u0645\u0646\u0634\u0627\u0648\u06CC',   dir: 'Minshawy_Murattal_128kbps' },
    { id: 'basit',    name: '\u0639\u0628\u062F\u0627\u0644\u0628\u0627\u0633\u0637 \u0639\u0628\u062F\u0627\u0644\u0635\u0645\u062F',   dir: 'AbdulSamad_64kbps_QuranExplorer.Com' },
    { id: 'maher',    name: '\u0645\u0627\u0647\u0631 \u0627\u0644\u0645\u0639\u06CC\u0642\u0644\u06CC',        dir: 'MaherAlMuaiqly128kbps' },
    { id: 'ghamadi',  name: '\u0633\u0639\u062F \u0627\u0644\u063A\u0627\u0645\u062F\u06CC',          dir: 'Ghamadi_40kbps' }
  ];
  var qariIdx = 0;
  try { var qs = localStorage.getItem('ayp-qari'); if (qs) { for (var qi = 0; qi < QARIS.length; qi++) if (QARIS[qi].id === qs) qariIdx = qi; } } catch (e) {}
  function pad3(n) { return ('00' + n).slice(-3); }
  function verseUrl(surah, ayah) { return AY + QARIS[qariIdx].dir + '/' + pad3(surah) + pad3(ayah) + '.mp3'; }''', 'qaris')

s = rep(s, '    audio.src = P.verses[idx].audio;', '    audio.src = verseUrl(P.surah, P.verses[idx].n);', 'src')

s = rep(s, '''      '<div class="ayp-head"><button class="ayp-close" aria-label="\u0628\u0633\u062A\u0646">\u2715</button>' +''',
'''      '<div class="ayp-head"><button class="ayp-close" aria-label="\u0628\u0633\u062A\u0646">\u2715</button>' +
      '<button class="ayp-home" aria-label="\u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u0635\u0641\u062D\u0647\u0654 \u0627\u0635\u0644\u06CC">\u2302 \u062E\u0627\u0646\u0647</button>' +''', 'head')

s = rep(s, '''      '<div class="ayp-bar"><button class="ayp-back">\u2192 \u0641\u0647\u0631\u0633\u062A</button><div class="ayp-bar-t" id="aypViewTitle"></div></div>' +
      '<div class="ayp-tools">''',
'''      '<div class="ayp-bar"><button class="ayp-back">\u2192 \u0641\u0647\u0631\u0633\u062A</button><div class="ayp-bar-t" id="aypViewTitle"></div><button class="ayp-home2">\u2302 \u062E\u0627\u0646\u0647</button></div>' +
      '<div class="ayp-qari"><span>🎙️ \u0642\u0627\u0631\u06CC</span><select id="aypQari" aria-label="\u0627\u0646\u062A\u062E\u0627\u0628 \u0642\u0627\u0631\u06CC"></select></div>' +
      '<div class="ayp-tools">''', 'bar')

s = rep(s, "    panel.querySelector('.ayp-back').onclick = function(){ stopAudio(); showList(); };",
'''    panel.querySelector('.ayp-back').onclick = function(){ stopAudio(); showList(); };
    panel.querySelector('.ayp-home').onclick = goHome;
    panel.querySelector('.ayp-home2').onclick = goHome;
    var sel = panel.querySelector('#aypQari');
    QARIS.forEach(function(q, k){
      var o = document.createElement('option');
      o.value = String(k); o.textContent = q.name; sel.appendChild(o);
    });
    sel.value = String(qariIdx);
    sel.onchange = function(){
      qariIdx = Math.max(0, Math.min(QARIS.length - 1, +sel.value || 0));
      try { localStorage.setItem('ayp-qari', QARIS[qariIdx].id); } catch(e){}
      setMeta();
      if (P.i >= 0) playVerse(P.i);
      toast('\u0642\u0627\u0631\u06CC: ' + QARIS[qariIdx].name);
    };
    setMeta();''', 'wire')

s = rep(s, '''    if ('mediaSession' in navigator) {
      try { navigator.mediaSession.metadata = new window.MediaMetadata({ title: '\u0633\u0648\u0631\u0647\u0654 ' + meta[1], artist: '\u0622\u0648\u0627\u0646\u0634\u0627\u0646', album: '\u062A\u0644\u0627\u0648\u062A \u0645\u0634\u0627\u0631\u06CC \u0627\u0644\u0639\u0641\u0627\u0633\u06CC' }); } catch(e){}
    }''', '    setMeta();', 'meta')

s = rep(s, "          return { n: a.numberInSurah, text: a.text, tr: (tr[k] && tr[k].text) || '', audio: CDN + a.number + '.mp3' };",
        "          return { n: a.numberInSurah, text: a.text, tr: (tr[k] && tr[k].text) || '' };", 'verse')

s = rep(s, '  function showList(){',
'''  function goHome(){
    close();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch(e) { window.scrollTo(0, 0); }
    try { if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch(e) {}
  }
  function setMeta(){
    var meta = (SURAHS && curSurah && SURAHS[curSurah - 1]) || (curSurah ? [curSurah, '\u0633\u0648\u0631\u0647', 0, 1] : null);
    if (!meta || !('mediaSession' in navigator)) return;
    try { navigator.mediaSession.metadata = new window.MediaMetadata({ title: '\u0633\u0648\u0631\u0647\u0654 ' + meta[1], artist: QARIS[qariIdx].name, album: '\u0622\u06CC\u0647\u200C\u06CC\u0627\u0631' }); } catch(e){}
  }

  function showList(){''', 'home')

s = rep(s, '  function loop(){ fab(); patchKidsSoundButton(); decorate(); }',
'''  function homeFab(){
    if (document.getElementById('aypHomeFab')) return;
    var b = el('button','ayp-homefab');
    b.id = 'aypHomeFab';
    b.setAttribute('aria-label','\u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u0635\u0641\u062D\u0647\u0654 \u0627\u0635\u0644\u06CC');
    b.innerHTML = '<span>\u2302</span>\u062E\u0627\u0646\u0647';
    b.onclick = goHome;
    document.body.appendChild(b);
  }
  function loop(){ fab(); homeFab(); patchKidsSoundButton(); decorate(); }''', 'fab')

s = rep(s, '''  function start(){
    loop();''',
'''  window.addEventListener('scroll', function(){
    var b = document.getElementById('aypHomeFab');
    if (b) b.classList.toggle('show', window.scrollY > 380);
  }, { passive: true });

  function start(){
    loop();''', 'scroll')
write(p, s)

print('patched ok')
