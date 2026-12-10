"""اعمال تغییرات نسخهٔ «قاری واقعی برای حرف‌ها» روی فایل‌های مخزن.

هر جفت (old, new) باید دقیقاً یک بار در فایل پیدا شود؛ اگر پیدا نشد، خطا می‌دهد
تا هیچ تغییری نیمه‌کاره اعمال نشود. اجرا از ریشهٔ مخزن:
    python3 tools/apply-qari-edits.py
"""
import io
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EDITS = {}


def edit(path, old, new):
    EDITS.setdefault(path, []).append((old, new))


def read(p):
    with io.open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return f.read()


def write(p, s):
    with io.open(os.path.join(ROOT, p), 'w', encoding='utf-8', newline='') as f:
        f.write(s)


# ---------------------------------------------------------------- ay-say.js
edit('ay-say.js', r'''/* آیه‌یار — موتور صدا v5
   ۱) تلاوت واقعی همان کلمه با صدای قاری
   ۲) صدای هر حرف از تلاوت واقعی قاری بریده می‌شود (بدون صدای هوش مصنوعی)
   ۳) فایل حرف‌های آماده داخل برنامه، بعد صداهای اینترنتی و صداى گوشی (فقط موقع خرابی) */''',
     r'''/* آیه‌یار — موتور صدا v6
   ۱) کلیپ واقعی هر حرف با صدای قاری، داخل برنامه (letters/qari) و آفلاین
   ۲) تلاوت واقعی همان کلمه با صدای قاری
   ۳) برش WebAudio از تلاوت قاری، فقط جایگزین دوم
   هیچ صدای ماشینی، Google TTS یا صدای گوشی پخش نمی‌شود. */''')

edit('ay-say.js', r'''  var CDN = 'https://audio.qurancdn.com/wbw/';
  var token = 0;''',
     r'''  var CDN = 'https://audio.qurancdn.com/wbw/';
  var CLIP = './letters/qari/';
  var token = 0;

  /* نام فایل هر برش: «حرف|حرکت» با خط تیره زیر، مثل letters/qari/0628_0650.mp3 */
  function clipUrl(k) { return k ? CLIP + k.replace('|', '_') + '.mp3' : ''; }
  function clipKeys(text) {
    var cl = clusters(text), out = [];
    for (var i = 0; i < cl.length; i++) {
      var c = cl[i];
      if (c === ' ') continue;
      var ks = sliceKeys(c);
      for (var j = 0; j < ks.length; j++) { if (ks[j]) out.push(clipUrl(ks[j])); }
    }
    return out;
  }''')

edit('ay-say.js', r'''  /* ---------- صداى اینترنتی و گوشی (آخرین راه) ---------- */
  function isLetter(t) {
    var bare = t.replace(/[\u0610-\u061A\u064B-\u0655\u0670\u06D6-\u06ED]/g, '').trim();
    return bare.length === 1 && /[\u0621-\u064A\u0671]/.test(bare);
  }
  function hasHarek(t) { return /[\u064B-\u0650]/.test(t); }
  function ttsUrl(text) {
    var q = text;
    if (isLetter(q) && !hasHarek(q)) q = q + '\u064E';
    return 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ar&ttsspeed=0.85&q=' + encodeURIComponent(q);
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

  function stopAll() {
    try { player.pause(); } catch (e) {}
    for (var i = 0; i < live.length; i++) { try { live[i].stop(); } catch (e) {} }
    live = [];
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  }

  function localLetters(text, my) {
    var out = [], cl = clusters(text);
    for (var i = 0; i < cl.length; i++) {
      var c = cl[i];
      if (c === ' ') continue;
      if (LETTERS.indexOf(c.charAt(0)) === -1) continue;
      out.push('./letters/' + ids(c) + '.mp3');
      if (c.length > 1) out.push('./letters/' + ids(c.charAt(0)) + '.mp3');
    }
    return out.length ? playFirst(out, my) : Promise.resolve(false);
  }

  function speakText(text, my, rate) {
    if (my !== token) return Promise.resolve(false);
    var chunks = letterChunks(text);
    function step(i) {
      if (i >= chunks.length) return Promise.resolve(false);
      return playSlices(chunks[i], my).then(function (ok) {
        if (ok) return true;
        return step(i + 1);
      });
    }
    return step(0).then(function (ok) {
      if (ok || my !== token) return ok;
      return localLetters(text, my).then(function (ok2) {
        if (ok2 || my !== token) return ok2;
        return playFirst([ttsUrl(text)], my).then(function (ok3) {
          if (!ok3) deviceSpeak(text, rate);
          return true;
        });
      });
    });
  }''',
     r'''  function stopAll() {
    try { player.pause(); } catch (e) {}
    for (var i = 0; i < live.length; i++) { try { live[i].stop(); } catch (e) {} }
    live = [];
  }

  /* پخش پشت‌سرهم کلیپ‌های واقعی حروف (آفلاین، بدون WebAudio) */
  function playSeq(urls, my, gap) {
    var i = 0;
    function step() {
      if (i >= urls.length) return Promise.resolve(true);
      if (my && my !== token) return Promise.resolve(false);
      var u = urls[i++];
      return playFile(u, my).then(function (ok) {
        if (!ok) return step();
        return new Promise(function (res) { setTimeout(res, gap || 45); }).then(step);
      });
    }
    return urls.length ? step() : Promise.resolve(false);
  }

  function localLetters(text, my, gap) {
    var urls = clipKeys(text);
    return urls.length ? playSeq(urls, my, gap) : Promise.resolve(false);
  }

  /* ترتیب: کلیپ‌های واقعی محلی، بعد برش WebAudio از تلاوت قاری. اگر هیچ‌کدام نبود، سکوت. */
  function speakText(text, my, rate) {
    if (my !== token) return Promise.resolve(false);
    return localLetters(text, my, 45).then(function (ok) {
      if (ok || my !== token) return ok;
      var chunks = letterChunks(text);
      function step(i) {
        if (i >= chunks.length) return Promise.resolve(false);
        return playSlices(chunks[i], my).then(function (ok2) {
          if (ok2) return true;
          return step(i + 1);
        });
      }
      return step(0);
    });
  }''')

edit('ay-say.js', r'''    var chunks = letterChunks(w);
    var i = 0;
    function step() {
      if (i >= chunks.length || my !== token) return Promise.resolve(true);
      var c = chunks[i++];
      return playSlices(c, my).then(function (ok) {
        if (!ok) return false;
        return new Promise(function (res) { setTimeout(res, gap || 140); }).then(step);
      });
    }
    return step().then(function (ok) {''',
     r'''    return localLetters(w, my, gap || 140).then(function (ok) {''')

edit('ay-say.js', r'''  window.AySay = { say: say, spell: spell, stop: stop, norm: norm, clusters: clusters, letterUrl: function (s) { return './letters/' + ids(s) + '.mp3'; } };''',
     r'''  window.AySay = { say: say, spell: spell, stop: stop, norm: norm, clusters: clusters, clipKeys: clipKeys, letterUrl: function (s) { var k = clipKeys(s); return k.length ? k[0] : ''; } };''')

edit('ay-say.js', r'''  function playFile(url, my) {
    return new Promise(function (res) {
      if (!url) { res(false); return; }
      var a = new Audio(url), done = false, started = false, tmr = 0;
      a.preload = 'auto';
      try { a.referrerPolicy = 'no-referrer'; } catch (e) {}
      function fin(ok) {
        if (done) return;
        done = true; clearTimeout(tmr);
        a.onplaying = a.onended = a.onerror = null;
        if (!ok) { try { a.pause(); } catch (e) {} }
        res(ok);
      }
      a.onplaying = function () { started = true; clearTimeout(tmr); };
      a.onended = function () { fin(true); };
      a.onerror = function () { fin(false); };
      player = a;
      tmr = setTimeout(function () { if (!started) fin(false); }, 7000);
      if (my && my !== token) { fin(false); return; }
      var p = a.play();
      if (p && p.catch) p.catch(function () { fin(false); });
    });
  }''',
     r'''  /* یک المنت صدا برای همهٔ کلیپ‌ها: بعد از اولین لمس، روی گوشی اجازهٔ پخش دارد */
  function playFile(url, my) {
    return new Promise(function (res) {
      if (!url) { res(false); return; }
      var a = player, done = false, started = false, tmr = 0;
      function fin(ok) {
        if (done) return;
        done = true; clearTimeout(tmr);
        a.onplaying = a.onended = a.onerror = null;
        if (!ok) { try { a.pause(); } catch (e) {} }
        res(ok);
      }
      a.onplaying = function () { started = true; clearTimeout(tmr); };
      a.onended = function () { fin(true); };
      a.onerror = function () { fin(false); };
      if (my && my !== token) { fin(false); return; }
      tmr = setTimeout(function () { if (!started) fin(false); }, 7000);
      try { a.src = url; } catch (e) { fin(false); return; }
      var p;
      try { p = a.play(); } catch (e) { fin(false); return; }
      if (p && p.catch) p.catch(function () { fin(false); });
    });
  }''')

# -------------------------------------------------------------- ay-spell.js
edit('ay-spell.js', r'''  function hex(c) {
    var h = c.charCodeAt(0).toString(16).toUpperCase();
    while (h.length < 4) h = '0' + h;
    return h;
  }
  function ids(s) {
    var o = [];
    for (var i = 0; i < s.length; i++) o.push(hex(s.charAt(i)));
    return o.join('-');
  }
  function isMark(c) { return /[\u064B-\u0655\u0670]/.test(c); }''',
     r'''  /* کلیپ واقعی حرف با صدای قاری (letters/qari)، همان نگاشت ay-say.js */
  function clip(c) {
    if (window.AySay && window.AySay.clipKeys) {
      var k = window.AySay.clipKeys(c);
      return k.length ? k[0] : '';
    }
    return '';
  }
  function isMark(c) { return /[\u064B-\u0655\u0670]/.test(c); }''')

edit('ay-spell.js', r'''    var cs = clusters(w), i = 0;
    function next() {
      if (i >= cs.length) {
        setTimeout(function () { try { if (window.speak) window.speak(w, .7); } catch (e) {} }, 180);
        return;
      }
      var c = cs[i++];
      play('./letters/' + ids(c) + '.mp3', function () { setTimeout(next, 130); });
    }
    next();
    return true;''',
     r'''    var cs = clusters(w), i = 0;
    function next() {
      if (i >= cs.length) {
        setTimeout(function () { try { if (window.AySay) window.AySay.say(w, .7); } catch (e) {} }, 180);
        return;
      }
      var c = cs[i++];
      var u = clip(c);
      if (!u) { next(); return; }
      play(u, function () { setTimeout(next, 130); });
    }
    next();
    return true;''')

# ---------------------------------------------------------------- index.html
edit('index.html', r'''      <link rel="stylesheet" href="./ay-plus.css" />''',
     r'''      <link rel="stylesheet" href="./ay-plus.css?v=6" />''')
edit('index.html', r'''      <script src="./ay-say.js?v=7"></script>''',
     r'''      <script src="./ay-say.js?v=8"></script>''')
edit('index.html', r'''    <script defer src="./ay-more.js?v=4"></script>''',
     r'''    <script defer src="./ay-more.js?v=5"></script>''')
edit('index.html', r'''    <script defer src="./ay-plus.js"></script>''',
     r'''    <script defer src="./ay-plus.js?v=6"></script>''')

# ----------------------------------------------------------------- kids.html
edit('kids.html', r'''<script src="./ay-say.js?v=7"></script>''',
     r'''<script src="./ay-say.js?v=8"></script>''')
edit('kids.html', r'''<script src="ay-spell.js?v=3"></script>''',
     r'''<script src="ay-spell.js?v=4"></script>''')

# ---------------------------------------------------------------- learn.html
edit('learn.html', r'''<script src="./ay-say.js?v=7"></script>''',
     r'''<script src="./ay-say.js?v=8"></script>''')
edit('learn.html', r'''<script src="./ay-more.js?v=4"></script>''',
     r'''<script src="./ay-more.js?v=5"></script>''')

def main():
    failures = []
    for path, pairs in EDITS.items():
        try:
            s = read(path)
        except IOError:
            failures.append('%s: file missing' % path)
            continue
        for n, (old, new) in enumerate(pairs, 1):
            c = s.count(old)
            if c != 1:
                failures.append('%s: edit %d matched %d times' % (path, n, c))
                continue
            s = s.replace(old, new)
        write(path, s)
        print('%s: %d edits' % (path, len(pairs)))
    if failures:
        print('\n'.join('FAIL ' + f for f in failures))
        sys.exit(1)
    print('all sound edits applied')


if __name__ == '__main__':
    main()
