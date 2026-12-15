/* آیه‌یار — بستهٔ امکانات تازه: معنی کلمه، تفسیر صوتی، دانلود آفلاین، نشان و ادامه، جست‌وجوی کل قرآن */
(function () {
  'use strict';
  var LS = window.localStorage;
  function get(k, d) { try { var v = LS.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function set(k, v) { try { LS.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var FD = '۰۱۲۳۴۵۶۷۸۹';
  function fa(n) { return String(n).replace(/\d/g, function (d) { return FD[+d]; }); }
  function unFa(t) { return String(t || '').replace(/[۰-۹]/g, function (c) { return String(FD.indexOf(c)); }); }
  function pad3(n) { return ('00' + n).slice(-3); }

  var toastEl = null;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'aymw-toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastEl._h); toastEl._h = setTimeout(function () { toastEl.classList.remove('on'); }, 3400);
  }

  var QD = ['Alafasy_128kbps', 'Abdurrahmaan_As-Sudais_192kbps', 'Abu%20Bakr%20Ash-Shaatree_128kbps', 'Husary_128kbps',
    'Minshawy_Murattal_128kbps', 'Abdul_Basit_Murattal_192kbps', 'MaherAlMuaiqly128kbps', 'Ghamadi_40kbps'];
  var SURAH_FA = [];
  function qariDir() {
    if (window.AyPlus && window.AyPlus.qariDir) {
      var d = window.AyPlus.qariDir(S.surah || 0);
      if (d) return d;
    }
    var sel = document.getElementById('aypQari');
    var i = sel ? parseInt(sel.value, 10) : 0;
    if (!(i >= 0 && i < QD.length)) i = 0;
    return QD[i];
  }
  function surahMeta(n) {
    var list = get('ayp-surahs', null) || SURAH_FA;
    if (list && list[n - 1] && list[n - 1][0] === n) return list[n - 1];
    return null;
  }

  /* --- کش متن سوره‌ها برای خواندن آفلاین --- */
  var origFetch = window.fetch ? window.fetch.bind(window) : null;
  var TXT_KEY = 'aymw-texts';
  if (origFetch) {
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url);
      var isTxt = url && /api\.alquran\.cloud\/v1\/surah\/\d+\/editions/.test(url) && (!init || !init.method || init.method === 'GET');
      if (isTxt) {
        var store = get(TXT_KEY, {});
        if (store[url]) return Promise.resolve(new Response(store[url], { status: 200, headers: { 'Content-Type': 'application/json' } }));
      }
      return origFetch(input, init).then(function (r) {
        if (isTxt && r.ok) {
          r.clone().text().then(function (t) {
            var s = get(TXT_KEY, {});
            var keys = Object.keys(s);
            if (keys.length > 24) { delete s[keys[0]]; }
            s[url] = t;
            try { LS.setItem(TXT_KEY, JSON.stringify(s)); } catch (e) {}
          }).catch(function () {});
        }
        return r;
      }).catch(function (e) {
        if (isTxt) {
          var s2 = get(TXT_KEY, {});
          if (s2[url]) return new Response(s2[url], { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        throw e;
      });
    };
  }

  var S = { surah: 1 };

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var row = t.closest('#aypList .ayp-row');
    if (row) {
      var n = +unFa((row.querySelector('.ayp-num') || {}).textContent || '') || 0;
      if (n >= 1 && n <= 114) S.surah = n;
    }
    var v = t.closest('#aypVerses .ayp-v');
    if (v && S.surah) set('aymw-last', { s: S.surah, a: (+v.dataset.i || 0) + 1, t: Date.now() });
  }, true);

  /* --- معنی کلمه با لمس هر کلمه --- */
  var pop = null;
  function closePop() { if (pop) { pop.remove(); pop = null; } }
  function closeBtn(box) {
    var x = document.createElement('button');
    x.type = 'button'; x.className = 'aymw-pop-x'; x.textContent = '✕';
    x.onclick = function (ev) { ev.stopPropagation(); closePop(); };
    box.appendChild(x);
  }
  function openPop(wordEl) {
    closePop();
    var ay = wordEl.closest('.ayp-v');
    if (!ay) return;
    var ayah = (+ay.dataset.i || 0) + 1;
    var s = S.surah;
    var pos = +wordEl.dataset.p || 1;
    var rect = wordEl.getBoundingClientRect();
    pop = document.createElement('div');
    pop.className = 'aymw-pop';
    pop.innerHTML = '<div class="aymw-pop-w">' + (wordEl.textContent || '').trim() + '</div><div class="aymw-pop-m">در حال آمدن…</div>';
    document.body.appendChild(pop);
    var top = rect.bottom + window.scrollY + 8;
    var left = Math.min(Math.max(8, rect.left + window.scrollX - 20), window.innerWidth - 260);
    pop.style.top = top + 'px'; pop.style.left = left + 'px';
    closeBtn(pop);
    wordsFor(s, ayah).then(function (ws) {
      if (!pop) return;
      var w = ws[pos - 1];
      var mEl = pop.querySelector('.aymw-pop-m');
      if (!w) { mEl.textContent = 'معنی این کلمه پیدا نشد.'; return; }
      mEl.textContent = w.m || '—';
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'aymw-pop-play'; b.textContent = '🔊 بخوان';
      b.onclick = function (ev) {
        ev.stopPropagation();
        var src = w.a ? 'https://audio.qurancdn.com/' + w.a : '';
        function fallback() {
          if (window.AySay) window.AySay.say(w.t || '');
        }
        if (!src) { fallback(); return; }
        try { var a = new Audio(src); a.play().catch(fallback); } catch (e) { fallback(); }
      };
      pop.appendChild(b);
    }).catch(function () {
      if (pop) pop.querySelector('.aymw-pop-m').textContent = 'معنی نیامد؛ اینترنت را چک کن.';
    });
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('.aymw-pop')) return;
    var w = t.closest('.aymw');
    if (w) { e.stopPropagation(); openPop(w); return; }
    closePop();
  }, true);

  var WKEY = 'aymw-w-';
  function wordsFor(s, a) {
    var k = WKEY + s + '_' + a;
    var c = get(k, null);
    if (c) return Promise.resolve(c);
    var url = 'https://api.quran.com/api/v4/verses/by_key/' + s + ':' + a + '?words=true&language=fa&word_fields=text_uthmani';
    return origFetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
      var ws = ((j.verse || {}).words || []).filter(function (w) { return w.char_type_name === 'word'; });
      var out = ws.map(function (w) {
        return { t: w.text_uthmani || w.text || '', m: ((w.translation || {}).text || ''), a: w.audio_url || '' };
      });
      set(k, out);
      return out;
    });
  }

  /* --- نشان‌کردن آیه --- */
  function marks() { return get('aymw-marks', []); }
  function isMarked(s, a) { return marks().indexOf(s + ':' + a) > -1; }
  function paintStars() {
    var rows = document.querySelectorAll('#aypVerses .ayp-v');
    for (var i = 0; i < rows.length; i++) {
      var st = rows[i].querySelector('.aymw-star');
      if (!st) continue;
      var on = isMarked(S.surah, (+rows[i].dataset.i || 0) + 1);
      var want = on ? '★' : '☆';
      if (st.textContent !== want) st.textContent = want;
      if (st.classList.contains('on') !== on) st.classList.toggle('on', on);
    }
  }
  function toggleMark(s, a, btn) {
    var arr = marks(), k = s + ':' + a, i = arr.indexOf(k);
    if (i > -1) { arr.splice(i, 1); toast('نشان برداشته شد.'); } else { arr.push(k); toast('آیه نشان شد ★'); }
    set('aymw-marks', arr);
    paintStars();
    renderMarks();
    if (btn) btn.classList.toggle('on', i === -1);
  }

  /* --- آماده‌سازی ردیف آیه‌ها --- */
  function splitWords(arEl) {
    var parts = (arEl.textContent || '').split(/\s+/).filter(Boolean);
    if (!parts.length) return;
    arEl.textContent = '';
    for (var i = 0; i < parts.length; i++) {
      var sp = document.createElement('span');
      sp.className = 'aymw'; sp.dataset.p = String(i + 1);
      sp.textContent = parts[i] + ' ';
      arEl.appendChild(sp);
    }
  }
  function decorateRows() {
    var rows = document.querySelectorAll('#aypVerses .ayp-v');
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (r.dataset.aymw) continue;
      r.dataset.aymw = '1';
      var ar = r.querySelector('.ayp-ar');
      if (ar) splitWords(ar);
      var st = document.createElement('button');
      st.type = 'button'; st.className = 'aymw-star'; st.title = 'نشان‌کردن این آیه';
      st.setAttribute('aria-label', 'نشان‌کردن این آیه');
      st.textContent = '☆';
      st.onclick = function (ev) {
        ev.stopPropagation();
        toggleMark(S.surah, (+this.closest('.ayp-v').dataset.i || 0) + 1, this);
      };
      r.appendChild(st);
    }
    paintStars();
  }

  /* --- پخش صدا: فقط تلاوت واقعی قاری؛ هیچ صدای ماشینی (TTS) پخش نمی‌شود --- */
  var AYC = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
  var tafAudio = new Audio();
  tafAudio.preload = 'auto';
  function stopTaf() { try { tafAudio.pause(); } catch (e) {} }
  function globalAyah(sn, an) { var n = 0; for (var i = 0; i < sn - 1; i++) n += AYC[i] || 0; return n + an; }
  function tafUrls(sn, an) {
    var out = [], pad = pad3(sn) + pad3(an);
    function add(u) { if (u && out.indexOf(u) < 0) out.push(u); }
    try { add('https://everyayah.com/data/' + qariDir() + '/' + pad + '.mp3'); } catch (e) {}
    add('https://everyayah.com/data/Alafasy_128kbps/' + pad + '.mp3');
    add('https://everyayah.com/data/Husary_128kbps/' + pad + '.mp3');
    add('https://everyayah.com/data/Husary_Muallim_128kbps/' + pad + '.mp3');
    add('https://cdn.islamic.network/quran/audio/128/ar.alafasy/' + globalAyah(sn, an) + '.mp3');
    add('https://cdn.islamic.network/quran/audio/128/ar.husary/' + globalAyah(sn, an) + '.mp3');
    return out;
  }
  function playTaf(urls, onDone) {
    stopTaf();
    var list = (urls || []).slice(), i = 0, stopped = false;
    function done() { if (!stopped) { stopped = true; if (onDone) onDone(); } }
    function step() {
      if (stopped) return;
      if (i >= list.length) { done(); return; }
      var u = list[i++], started = false, wd = 0;
      tafAudio.onplaying = function () { started = true; clearTimeout(wd); };
      tafAudio.onended = function () { done(); };
      tafAudio.onerror = function () { step(); };
      clearTimeout(wd);
      wd = setTimeout(function () { if (!started) step(); }, 9000);
      try { tafAudio.src = u; } catch (e) { step(); return; }
      var p = tafAudio.play();
      if (p && p.catch) p.catch(function () { step(); });
    }
    if (!list.length) { done(); return; }
    step();
  }
  /* متن فارسی با صدای ماشینی خوانده نمی‌شود؛ به‌جای آن تلاوت واقعی همان آیه پخش می‌شود */
  function speakFa() {
    toast('خواندن ماشینی متن حذف شد؛ برای شنیدن، تلاوت واقعی آیه پخش می‌شود.');
    if (window.AyPlus && window.AyPlus.playSurah && S.surah) window.AyPlus.playSurah(S.surah);
  }

  /* --- رفتن به یک آیه --- */
  function gotoVerse(s, a) {
    S.surah = s;
    var inp = document.getElementById('aypSearch');
    if (inp && inp.value) { inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); }
    if (window.AyPlus && window.AyPlus.playSurah) window.AyPlus.playSurah(s);
    var tries = 0;
    (function wait() {
      var row = document.querySelector('#aypVerses .ayp-v[data-i="' + (a - 1) + '"]');
      if (row) {
        var p = row.querySelector('.ayp-vplay');
        if (p) p.click();
        return;
      }
      if (tries++ > 80) { toast('آیه پیدا نشد؛ دوباره بزن.'); return; }
      setTimeout(wait, 250);
    })();
  }

  /* --- پنل نشان‌ها --- */
  function renderMarks() {
    var box = document.getElementById('aymwMarks');
    if (!box) return;
    var arr = marks();
    if (!arr.length) { box.innerHTML = '<div class="aymw-empty">هنوز آیه‌ای نشان نکرده‌ای. کنار هر آیه ستاره را بزن.</div>'; return; }
    var html = '';
    for (var i = arr.length - 1; i >= 0; i--) {
      var p = arr[i].split(':'), s = +p[0], a = +p[1], m = surahMeta(s);
      html += '<button type="button" class="aymw-mrow" data-s="' + s + '" data-a="' + a + '"><span>★</span>' +
        'سورهٔ ' + (m ? m[1] : fa(s)) + ' · آیهٔ ' + fa(a) + '</button>';
    }
    box.innerHTML = html;
  }
  function openMarks() {
    var box = document.getElementById('aymwMarks');
    if (!box) {
      box = document.createElement('div');
      box.id = 'aymwMarks'; box.className = 'aymw-marks';
      box.innerHTML = '<div class="aymw-mhead"><b>🔖 نشان‌های من</b><button type="button" class="aymw-mclose">✕</button></div><div class="aymw-mbody" id="aymwMbody"></div>';
      document.body.appendChild(box);
      box.querySelector('.aymw-mclose').onclick = function () { box.classList.remove('on'); };
      var body = box.querySelector('#aymwMbody');
      body.onclick = function (ev) {
        var b = ev.target.closest ? ev.target.closest('.aymw-mrow') : null;
        if (!b) return;
        box.classList.remove('on');
        gotoVerse(+b.dataset.s, +b.dataset.a);
      };
      box._inner = body;
    }
    var body = box._inner;
    var arr = marks();
    body.innerHTML = arr.length ? arr.slice().reverse().map(function (k) {
      var p = k.split(':'), s = +p[0], a = +p[1], m = surahMeta(s);
      return '<button type="button" class="aymw-mrow" data-s="' + s + '" data-a="' + a + '"><span>★</span>سورهٔ ' +
        (m ? m[1] : fa(s)) + ' · آیهٔ ' + fa(a) + '</button>';
    }).join('') : '<div class="aymw-empty">هنوز آیه‌ای نشان نکرده‌ای. کنار هر آیه ستاره را بزن.</div>';
    box.classList.add('on');
  }

  /* --- دانلود آفلاین سوره --- */
  function surahCount(s) {
    var rows = document.querySelectorAll('#aypVerses .ayp-v');
    if (rows.length && S.surah === s) return rows.length;
    var m = surahMeta(s);
    return m ? m[2] : 0;
  }
  function downloadSurah(btn) {
    if (!('caches' in window)) { toast('این مرورگر دانلود آفلاین ندارد.'); return; }
    var s = S.surah, dir = qariDir(), count = surahCount(s);
    if (!count) { toast('اول سوره را باز کن، بعد دانلود بزن.'); return; }
    btn.disabled = true;
    caches.open('ayehyar-offline-v1').then(function (cache) {
      var i = 1;
      (function step() {
        if (i > count) {
          btn.disabled = false;
          btn.textContent = '✅ سوره ذخیره شد';
          toast('سورهٔ ' + (surahMeta(s) ? surahMeta(s)[1] : fa(s)) + ' برای آفلاین ذخیره شد.');
          return;
        }
        var u = 'https://everyayah.com/data/' + dir + '/' + pad3(s) + pad3(i) + '.mp3';
        cache.match(u).then(function (hit) {
          if (hit) return;
          return origFetch(u, { mode: 'no-cors' }).then(function (r) { return cache.put(u, r); }).catch(function () {});
        }).catch(function () {}).then(function () {
          btn.textContent = '⬇️ ' + fa(Math.round((i / count) * 100)) + '٪';
          i++;
          setTimeout(step, 60);
        });
      })();
    });
  }

  function decorateTools() {
    var tools = document.querySelector('.ayp-tools');
    if (!tools || tools.dataset.aymw) return;
    tools.dataset.aymw = '1';
    var dl = document.createElement('button');
    dl.type = 'button'; dl.className = 'aymw-tool'; dl.textContent = '⬇️ دانلود آفلاین';
    dl.onclick = function () { downloadSurah(dl); };
    var mk = document.createElement('button');
    mk.type = 'button'; mk.className = 'aymw-tool'; mk.textContent = '🔖 نشان‌ها';
    mk.onclick = function () { openMarks(); };
    var go = document.createElement('button');
    go.type = 'button'; go.className = 'aymw-tool'; go.textContent = '⏵ ادامهٔ خواندن';
    go.onclick = function () {
      var last = get('aymw-last', null);
      if (!last) { toast('هنوز آیه‌ای نخوانده‌ای.'); return; }
      gotoVerse(last.s, last.a);
    };
    tools.appendChild(dl); tools.appendChild(mk); tools.appendChild(go);
  }

  /* --- جست‌وجو در کل قرآن --- */
  var reqId = 0;
  function hitRow(o, m) {
    return '<button type="button" class="aymw-hit" data-s="' + o.s + '" data-a="' + o.a + '">' +
      '<span class="aymw-hitn">' + (m ? m[1] : fa(o.s)) + ' · آیهٔ ' + fa(o.a) + '</span>' +
      (o.ar ? '<span class="aymw-hita">' + o.ar + '</span>' : '') +
      '<span class="aymw-hitf">' + (o.fa || '') + '</span></button>';
  }
  function hitsBox() {
    var box = document.getElementById('aymwHits');
    if (box) return box;
    var list = document.querySelector('.ayp-list');
    if (!list || !list.parentNode) return null;
    box = document.createElement('div');
    box.id = 'aymwHits'; box.className = 'aymw-hits';
    list.parentNode.insertBefore(box, list.nextSibling);
    box.onclick = function (ev) {
      var b = ev.target.closest ? ev.target.closest('.aymw-hit') : null;
      if (!b) return;
      gotoVerse(+b.dataset.s, +b.dataset.a);
    };
    return box;
  }
  function searchHits() {
    var box = hitsBox();
    if (!box) return;
    var inp = document.getElementById('aypSearch');
    var raw = (inp ? inp.value : '').replace(/^\s+|\s+$/g, '');
    if (raw.length < 2) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    var mine = ++reqId;
    box.innerHTML = '<div class="aymw-hit-t">جست‌وجو در کل قرآن…</div>';
    var base = 'https://api.alquran.cloud/v1/search/' + encodeURIComponent(raw) + '/all/';
    Promise.all([
      origFetch(base + 'fa.ansarian').then(function (r) { return r.json(); }).catch(function () { return null; }),
      origFetch(base + 'quran-simple').then(function (r) { return r.json(); }).catch(function () { return null; })
    ]).then(function (res) {
      if (mine !== reqId) return;
      var map = {}, order = [], faCount = 0;
      var faRes = res[0], arRes = res[1];
      if (faRes && faRes.data && faRes.data.matches) {
        faCount = faRes.data.count;
        faRes.data.matches.forEach(function (m) {
          var k = m.surah.number + ':' + m.numberInSurah;
          if (!map[k]) { map[k] = { s: m.surah.number, a: m.numberInSurah, fa: m.text, ar: '' }; order.push(k); }
        });
      }
      if (arRes && arRes.data && arRes.data.matches) {
        arRes.data.matches.forEach(function (m) {
          var k = m.surah.number + ':' + m.numberInSurah;
          if (map[k]) { map[k].ar = m.text; return; }
          map[k] = { s: m.surah.number, a: m.numberInSurah, fa: '', ar: m.text };
          order.push(k);
        });
      }
      if (!order.length) {
        box.innerHTML = '<div class="aymw-hit-t">آیه‌ای با «' + raw + '» پیدا نشد.</div>';
        return;
      }
      var total = Math.max(order.length, faCount);
      var html = '<div class="aymw-hit-t">' + fa(total) + ' آیه پیدا شد' + (order.length > 40 ? ' · ۴۰ آیهٔ اول' : '') + '</div>';
      for (var i = 0; i < order.length && i < 40; i++) {
        var o = map[order[i]];
        html += hitRow(o, surahMeta(o.s));
      }
      box.innerHTML = html;
    }).catch(function () {
      if (mine !== reqId) return;
      box.innerHTML = '<div class="aymw-hit-t">جست‌وجو نیامد؛ اینترنت را چک کن.</div>';
    });
  }
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t && t.id === 'aypSearch') searchHits();
  }, true);

  /* --- تفسیر صوتی در صفحهٔ تجوید و تفسیر ---
     دکمهٔ صوتی هر آیه، تلاوت واقعی قاری را پخش می‌کند (بدون هیچ صدای ماشینی). */
  function learnAudio() {
    if (!/learn(\.html)?$/.test(location.pathname)) return;
    var acts = document.querySelectorAll('#alist .ayah .acts');
    for (var i = 0; i < acts.length; i++) {
      var a = acts[i];
      if (a.dataset.aymw) continue;
      a.dataset.aymw = '1';
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn2 aymw-listen'; b.textContent = '🔊 تلاوت آیه';
      b.onclick = function () {
        var ay = this.closest('.ayah');
        if (!ay) return;
        var sn = +ay.dataset.s || 0, an = +ay.dataset.a || 0;
        if (!sn || !an) return;
        var self = this;
        if (this.dataset.playing) { stopTaf(); delete this.dataset.playing; this.textContent = '🔊 تلاوت آیه'; return; }
        this.dataset.playing = '1';
        this.textContent = '⏹ توقف';
        playTaf(tafUrls(sn, an), function () { delete self.dataset.playing; self.textContent = '🔊 تلاوت آیه'; });
      };
      a.appendChild(b);
    }
  }

  /* --- راه‌اندازی --- */
  function loop() {
    decorateTools();
    decorateRows();
    learnAudio();
  }
  var pending = false;
  function loopSoon() {
    if (pending) return;
    pending = true;
    setTimeout(function () { pending = false; try { loop(); } catch (e) {} }, 300);
  }
  function start() {
    loop();
    setInterval(loopSoon, 2000);
    try { new MutationObserver(loopSoon).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.AyMore = { gotoVerse: gotoVerse, marks: marks, openMarks: openMarks };
})();
