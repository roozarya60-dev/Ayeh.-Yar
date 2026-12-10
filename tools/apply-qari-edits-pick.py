"""بخش دوم تغییرات: انتخاب قاری هر سوره و ظاهر آن.

هر جفت (old, new) باید دقیقاً یک بار در فایل پیدا شود؛ اگر پیدا نشد، خطا می‌دهد
تا هیچ تغییری نیمه‌کاره اعمال نشود. اجرا از ریشهٔ مخزن:
    python3 tools/apply-qari-edits-pick.py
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


# --------------------------------------------------------------- ay-plus.js
edit('ay-plus.js', r'''  var qariIdx = 0;
  try { var qs = localStorage.getItem('ayp-qari'); if (qs) { for (var qi = 0; qi < QARIS.length; qi++) if (QARIS[qi].id === qs) qariIdx = qi; } } catch (e) {}
  function pad3(n) { return ('00' + n).slice(-3); }
  function verseUrl(surah, ayah) { return AY + QARIS[qariIdx].dir + '/' + pad3(surah) + pad3(ayah) + '.mp3'; }''',
     r'''  var qariIdx = 0;
  try { var qs = localStorage.getItem('ayp-qari'); if (qs) { for (var qi = 0; qi < QARIS.length; qi++) if (QARIS[qi].id === qs) qariIdx = qi; } } catch (e) {}
  function pad3(n) { return ('00' + n).slice(-3); }

  /* قاری هر سوره جدا در حافظه می‌ماند: کلید ay.reciter.<شمارهٔ سوره> */
  function qKey(s) { return 'ay.reciter.' + s; }
  function qariIdxFor(s) {
    var id = null;
    try { id = s ? localStorage.getItem(qKey(s)) : null; } catch (e) {}
    if (!id) { try { id = localStorage.getItem('ayp-qari'); } catch (e) {} }
    for (var i = 0; i < QARIS.length; i++) if (QARIS[i].id === id) return i;
    return 0;
  }
  function qariDirFor(s) { return QARIS[s ? qariIdxFor(s) : qariIdx].dir; }

  function verseUrl(surah, ayah) { return AY + QARIS[qariIdx].dir + '/' + pad3(surah) + pad3(ayah) + '.mp3'; }''')

edit('ay-plus.js', r'''      '<div class="ayp-qari"><span>🎙️ قاری</span><select id="aypQari" aria-label="انتخاب قاری"></select></div>' +''',
     r'''      '<div class="ayp-qari"><span>🎙️ قاری این سوره<small>برای همین سوره ذخیره می‌شود</small></span><select id="aypQari" aria-label="انتخاب قاری این سوره"></select></div>' +''')

edit('ay-plus.js', r'''    sel.value = String(qariIdx);
    sel.onchange = function(){
      qariIdx = Math.max(0, Math.min(QARIS.length - 1, +sel.value || 0));
      try { localStorage.setItem('ayp-qari', QARIS[qariIdx].id); } catch(e){}
      setMeta();
      if (P.i >= 0) playVerse(P.i);
      toast('قاری: ' + QARIS[qariIdx].name);
    };''',
     r'''    sel.value = String(qariIdx);
    sel.onchange = function(){
      qariIdx = Math.max(0, Math.min(QARIS.length - 1, +sel.value || 0));
      try { localStorage.setItem('ayp-qari', QARIS[qariIdx].id); } catch(e){}
      if (curSurah) { try { localStorage.setItem(qKey(curSurah), QARIS[qariIdx].id); } catch(e){} }
      setMeta();
      /* وسط پخش صفحه به هم نمی‌خورد؛ آیهٔ بعدی با قاری تازه پخش می‌شود */
      toast('قاری این سوره: ' + QARIS[qariIdx].name);
    };''')

edit('ay-plus.js', r'''    curSurah = n;
    var meta = (SURAHS && SURAHS[n - 1]) || [n, 'سوره', 0, 1];''',
     r'''    curSurah = n;
    qariIdx = qariIdxFor(n);
    var qsel = panel.querySelector('#aypQari');
    if (qsel) qsel.value = String(qariIdx);
    var meta = (SURAHS && SURAHS[n - 1]) || [n, 'سوره', 0, 1];''')

edit('ay-plus.js', r'''  window.AyPlus = { open: open, playSurah: function(n){ openSurah(n, true); } };''',
     r'''  window.AyPlus = { open: open, playSurah: function(n){ openSurah(n, true); }, qariDir: qariDirFor, qariIndex: qariIdxFor };''')

# --------------------------------------------------------------- ay-more.js
edit('ay-more.js', r'''  function qariDir() {
    var sel = document.getElementById('aypQari');
    var i = sel ? parseInt(sel.value, 10) : 0;
    if (!(i >= 0 && i < QD.length)) i = 0;
    return QD[i];
  }''',
     r'''  function qariDir() {
    if (window.AyPlus && window.AyPlus.qariDir) {
      var d = window.AyPlus.qariDir(S.surah || 0);
      if (d) return d;
    }
    var sel = document.getElementById('aypQari');
    var i = sel ? parseInt(sel.value, 10) : 0;
    if (!(i >= 0 && i < QD.length)) i = 0;
    return QD[i];
  }''')

edit('ay-more.js', r'''        var src = w.a ? 'https://audio.qurancdn.com/' + w.a : '';
        if (!src) { speakFa(w.t || '', 'ar-SA'); return; }
        try { var a = new Audio(src); a.play().catch(function () { speakFa(w.t || '', 'ar-SA'); }); } catch (e) {}''',
     r'''        var src = w.a ? 'https://audio.qurancdn.com/' + w.a : '';
        function fallback() {
          if (window.AySay) window.AySay.say(w.t || '');
        }
        if (!src) { fallback(); return; }
        try { var a = new Audio(src); a.play().catch(fallback); } catch (e) { fallback(); }''')

# ------------------------------------------------------------------- sw.js
edit('sw.js', r'''const CACHE_NAME = 'ayehyar-shell-v18';''',
     r'''const CACHE_NAME = 'ayehyar-shell-v19';
const CLIP_CACHE = 'ayehyar-clips-v1';''')

edit('sw.js', r'''self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});''',
     r'''/* کلیپ‌های واقعی حروف با صدای قاری برای پخش آفلاین */
async function cacheClips() {
  const cache = await caches.open(CLIP_CACHE);
  try {
    const listUrl = './letters/qari/index.json';
    const res = await fetch(listUrl, { cache: 'no-cache' });
    if (!res.ok) return;
    const list = await res.json();
    if (!Array.isArray(list) || !list.length) return;
    await Promise.all(list.map((u) => cache.add(u).catch(() => {})));
    await cache.put(listUrl, res.clone()).catch(() => {});
  } catch {}
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
      .then(cacheClips)
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});''')

edit('sw.js', r'''const OFFLINE_CACHE = 'ayehyar-offline-v1';''',
     r'''/* پخش آفلاین کلیپ حروف: اول کش، بعد شبکه */
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!/\/letters\/qari\/[0-9A-F]{4}_[0-9A-F]{4}\.mp3$/.test(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CLIP_CACHE);
    const hit = await cache.match(request, { ignoreVary: true });
    if (hit) return hit;
    try {
      const res = await fetch(request);
      if (res && res.ok) await cache.put(request, res.clone()).catch(() => {});
      return res;
    } catch {
      return hit || Response.error();
    }
  })());
});

const OFFLINE_CACHE = 'ayehyar-offline-v1';''')

# --------------------------------------------------------------- ay-plus.css
CSS_ADD = r'''
/* ---- قاری هر سوره (v6) ---- */
.ayp-qari{padding:6px 14px 10px;background:linear-gradient(180deg,#f0fdf8,#fff);border-bottom:1px solid #d9f2ea}
.ayp-qari span{display:flex;flex-direction:column;gap:2px}
.ayp-qari span small{font-weight:600;color:#5b8c85;font-size:10px;letter-spacing:0}
.ayp-qari select{min-height:46px;font-size:14px}
'''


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

    css = read('ay-plus.css')
    if '.ayp-qari span small' not in css:
        write('ay-plus.css', css + CSS_ADD)
        print('ay-plus.css: appended qari styles')
    else:
        print('ay-plus.css: already has qari styles')

    if failures:
        print('\n'.join('FAIL ' + f for f in failures))
        sys.exit(1)
    print('all picker edits applied')


if __name__ == '__main__':
    main()
