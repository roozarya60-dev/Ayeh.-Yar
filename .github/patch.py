#!/usr/bin/env python3
# آیه‌یار نسخهٔ ۵ — دکمهٔ خانه، چند قاری، صدای حروف
import io

NEW_SAY = r"""/* آوانشان — موتور صدای مطمئن (آیه‌یار)
   سه لایه: ۱) تلاوت واقعی کلمه  ۲) صدای عربی از اینترنت  ۳) صدای خود گوشی.
   یعنی حتی اگر گوشی صدای عربی نداشته باشد، حرف و کلمه صدا دارد. */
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
  window.addEventListener('pagehide', stop);
})();
"""

NEW_KIDS_SOUND = r"""/* آوانشان — صدای کلمه‌های قرآنی در بخش کودکان (نسخهٔ ۵)
   فهرست کلمه‌ها را یک بار می‌گیرد و در AySay می‌گذارد تا با تلاوت واقعی
   پخش شود. هر چیز دیگری (حرف، هجا، کلمهٔ ناشناس) هم صدا دارد. */
(function () {
  'use strict';
  var QAPI = 'https://api.quran.com/api/v4/verses/by_chapter/';
  var WCDN = 'https://audio.qurancdn.com/';
  var CHAPTERS = [1, 112, 113, 114, 67, 94, 108, 103];
  var WORDS = null;

  function norm(t) {
    return (t || '').replace(/[\u0610-\u061A\u064B-\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/\u0671/g, '\u0627').replace(/[\u0623\u0625\u0622]/g, '\u0627')
      .replace(/[\u0649\u064A]/g, '\u06CC').replace(/\u0629/g, '\u0647')
      .replace(/\u0643/g, '\u06A9').replace(/\u200c/g, '').replace(/\s+/g, ' ').trim();
  }
  function save(map) { try { localStorage.setItem('ayp-words-v1', JSON.stringify(map)); } catch (e) {} }

  function load() {
    if (WORDS) return;
    try { WORDS = JSON.parse(localStorage.getItem('ayp-words-v1') || 'null'); } catch (e) {}
    if (WORDS && Object.keys(WORDS).length > 20) return;
    WORDS = WORDS || {};
    CHAPTERS.forEach(function (c) {
      fetch(QAPI + c + '?words=true&per_page=50&word_fields=text_uthmani')
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (!j || !j.verses) return;
          j.verses.forEach(function (v) {
            (v.words || []).forEach(function (w) {
              var a = w.audio_url, t = norm(w.text_uthmani || '');
              if (a && t && !WORDS[t]) WORDS[t] = WCDN + a;
            });
          });
          save(WORDS);
        })
        .catch(function () {});
    });
  }

  function hook() {
    var LA = window.LearningAudio;
    if (!LA || LA.__aypWords) return;
    var orig = LA.speak;
    LA.speak = function (text) {
      if (window.AySay && window.AySay.say(text)) return Promise.resolve(600);
      return orig.apply(LA, arguments);
    };
    LA.__aypWords = true;
    load();
  }

  hook();
  var tries = 0;
  var t = setInterval(function () {
    hook();
    if (window.LearningAudio && window.LearningAudio.__aypWords) clearInterval(t);
    if (++tries > 60) clearInterval(t);
  }, 300);
})();
"""

CSS_ADD = """
/* ---- دکمهٔ خانه و انتخاب قاری (نسخهٔ ۵) ---- */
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
"""


def rep(s, old, new, tag):
    if old not in s:
        raise SystemExit('MISS[' + tag + ']')
    return s.replace(old, new, 1)


def read(p):
    return io.open(p, encoding='utf-8').read()


def write(p, s):
    io.open(p, 'w', encoding='utf-8').write(s)


write('ay-say.js', NEW_SAY)
write('ay-kids-sound.js', NEW_KIDS_SOUND)

p = 'index.html'
s = read(p)
s = rep(s, '      <script src="./learning-clips.js"></script>',
        '      <script src="./ay-say.js"></script>\n      <script src="./learning-clips.js"></script>', 'index')
write(p, s)

p = 'sw.js'
s = read(p)
s = s.replace('ayehyar-shell-v7', 'ayehyar-shell-v8')
s = rep(s, "'./ay-kids-sound.js'", "'./ay-say.js', './ay-kids-sound.js', './ay-entry.js', './ay-colors.css'", 'sw')
write(p, s)

p = 'ay-plus.css'
s = read(p)
if 'ayp-homefab' not in s:
    write(p, s + CSS_ADD)

p = 'ay-plus.js'
s = read(p)
s = rep(s, "  var CDN = 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/';",
        u"  var AY = 'https://everyayah.com/data/';
  var QARIS = [
    { id: 'alafasy',  name: 'مشاری العفاسی',        dir: 'Alafasy_128kbps' },
    { id: 'sudais',   name: 'عبدالرحمن السدیس',      dir: 'Abdurrahmaan_As-Sudais_192kbps' },
    { id: 'shatri',   name: 'أبوبکر الشاطری',        dir: 'Abu Bakr Ash-Shaatree_128kbps' },
    { id: 'husary',   name: 'محمود خلیل الحصری',    dir: 'Husary_128kbps' },
    { id: 'minshawi', name: 'محمد صدیق المنشاوی',   dir: 'Minshawy_Murattal_128kbps' },
    { id: 'basit',    name: 'عبدالباسط عبدالصمد',   dir: 'AbdulSamad_64kbps_QuranExplorer.Com' },
    { id: 'maher',    name: 'ماهر المعیقلی',        dir: 'MaherAlMuaiqly128kbps' },
    { id: 'ghamadi',  name: 'سعد الغامدی',          dir: 'Ghamadi_40kbps' }
  ];
  var qariIdx = 0;
  try { var qs = localStorage.getItem('ayp-qari'); if (qs) { for (var qi = 0; qi < QARIS.length; qi++) if (QARIS[qi].id === qs) qariIdx = qi; } } catch (e) {}
  function pad3(n) { return ('00' + n).slice(-3); }
  function verseUrl(surah, ayah) { return AY + QARIS[qariIdx].dir + '/' + pad3(surah) + pad3(ayah) + '.mp3'; }", 'qaris')

s = rep(s, "    audio.src = P.verses[idx].audio;", "    audio.src = verseUrl(P.surah, P.verses[idx].n);", 'src')

s = rep(s, u"      '<div class=\"ayp-head\"><button class=\"ayp-close\" aria-label=\"بستن\">✕</button>' +",
        u"      '<div class=\"ayp-head\"><button class=\"ayp-close\" aria-label=\"بستن\">✕</button>' +
      '<button class=\"ayp-home\" aria-label=\"بازگشت به صفحهٔ اصلی\">⌂ خانه</button>' +", 'head')

s = rep(s, u"      '<div class=\"ayp-bar\"><button class=\"ayp-back\">→ فهرست</button><div class=\"ayp-bar-t\" id=\"aypViewTitle\"></div></div>' +
      '<div class=\"ayp-tools\">",
        u"      '<div class=\"ayp-bar\"><button class=\"ayp-back\">→ فهرست</button><div class=\"ayp-bar-t\" id=\"aypViewTitle\"></div><button class=\"ayp-home2\">⌂ خانه</button></div>' +
      '<div class=\"ayp-qari\"><span>🎙️ قاری</span><select id=\"aypQari\" aria-label=\"انتخاب قاری\"></select></div>' +
      '<div class=\"ayp-tools\">", 'bar')

s = rep(s, "    panel.querySelector('.ayp-back').onclick = function(){ stopAudio(); showList(); };",
        u"    panel.querySelector('.ayp-back').onclick = function(){ stopAudio(); showList(); };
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
      toast('قاری: ' + QARIS[qariIdx].name);
    };
    setMeta();", 'wire')

s = rep(s, u"    if ('mediaSession' in navigator) {
      try { navigator.mediaSession.metadata = new window.MediaMetadata({ title: 'سورهٔ ' + meta[1], artist: 'آوانشان', album: 'تلاوت مشاری العفاسی' }); } catch(e){}
    }", "    setMeta();", 'meta')

s = rep(s, "          return { n: a.numberInSurah, text: a.text, tr: (tr[k] && tr[k].text) || '', audio: CDN + a.number + '.mp3' };",
        "          return { n: a.numberInSurah, text: a.text, tr: (tr[k] && tr[k].text) || '' };", 'verse')

s = rep(s, "  function showList(){",
        u"  function goHome(){
    close();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch(e) { window.scrollTo(0, 0); }
    try { if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch(e) {}
  }
  function setMeta(){
    var meta = (SURAHS && curSurah && SURAHS[curSurah - 1]) || (curSurah ? [curSurah, 'سوره', 0, 1] : null);
    if (!meta || !('mediaSession' in navigator)) return;
    try { navigator.mediaSession.metadata = new window.MediaMetadata({ title: 'سورهٔ ' + meta[1], artist: QARIS[qariIdx].name, album: 'آیه‌یار' }); } catch(e){}
  }

  function showList(){", 'home')

s = rep(s, "  function loop(){ fab(); patchKidsSoundButton(); decorate(); }",
        u"  function homeFab(){
    if (document.getElementById('aypHomeFab')) return;
    var b = el('button','ayp-homefab');
    b.id = 'aypHomeFab';
    b.setAttribute('aria-label','بازگشت به صفحهٔ اصلی');
    b.innerHTML = '<span>⌂</span>خانه';
    b.onclick = goHome;
    document.body.appendChild(b);
  }
  function loop(){ fab(); homeFab(); patchKidsSoundButton(); decorate(); }", 'fab')

s = rep(s, u"  function start(){
    loop();",
        u"  window.addEventListener('scroll', function(){
    var b = document.getElementById('aypHomeFab');
    if (b) b.classList.toggle('show', window.scrollY > 380);
  }, { passive: true });

  function start(){
    loop();", 'scroll')
write(p, s)

p = 'kids.html'
s = read(p)
s = rep(s, '<script>', '<script src="./ay-say.js"></script>\n<script>', 'kidsscript')

s = rep(s, u"""const AUDIO={};let ac;
function speak(t,rate=.8){if(!S.snd)return;speechSynthesis.cancel();if(AUDIO[t]){new Audio(AUDIO[t]).play();return}
const u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';u.rate=rate;speechSynthesis.speak(u)}""",
        u"""const AUDIO={};let ac;
function speak(t,rate=.8){if(!S.snd){toast('صدا خاموش است؛ دکمهٔ 🔊 بالای صفحه را بزن');return}
if(AUDIO[t]){try{speechSynthesis.cancel()}catch(e){}new Audio(AUDIO[t]).play();return}
if(window.AySay&&window.AySay.say(t,rate))return;
try{speechSynthesis.cancel()}catch(e){}
const u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';u.rate=rate;speechSynthesis.speak(u)}""", 'kidsspeak')

s = rep(s, "function go(v,a,b){cur=v;",
        "function go(v,a,b){cur=v;try{speechSynthesis.cancel();if(window.AySay)window.AySay.stop()}catch(e){}", 'kidsgo')

s = rep(s, u"""const head=()=>`<div class="top"><span class="chip">🪙 ${S.coins}</span>""",
        u"""const head=()=>`<div class="top"><a class="chip" href="./index.html" style="text-decoration:none;color:inherit">🏠 خانهٔ آیه‌یار</a><span class="chip">🪙 ${S.coins}</span>""", 'kidshead')

s = rep(s, "const say=(t,rate=.8)=>new Promise(r=>{if(!S.snd)return r(0);speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';u.rate=rate;const t0=Date.now();u.onend=()=>r(Date.now()-t0);u.onerror=()=>r(0);speechSynthesis.speak(u)});",
        "const say=(t,rate=.8)=>new Promise(r=>{if(!S.snd)return r(0);const t0=Date.now();if(window.AySay&&window.AySay.say(t,rate)){setTimeout(()=>r(Date.now()-t0),1200);return}r(0)});", 'kidssay')
write(p, s)

print('patched ok')
