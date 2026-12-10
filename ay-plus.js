/* آوانشان — افزونهٔ ۱۱۴ سوره و پخش ممتد (Ayeyar Plus) */
(function () {
  'use strict';
  var API = 'https://api.alquran.cloud/v1';
  var AY = 'https://everyayah.com/data/';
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

  function verseUrl(surah, ayah) { return AY + QARIS[qariIdx].dir + '/' + pad3(surah) + pad3(ayah) + '.mp3'; }
  var FA = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
  var ALIAS = {'توحید':112,'اخلاص':112,'حمد':1,'فاتحه':1,'یاسین':36,'یس':36,'رحمن':55,'دهر':76,'ملک':67};
  var SURAHS = null;

  function fa(n){ return String(n).replace(/\d/g, function(d){ return FA[+d]; }); }
  function norm(t){
    return (t||'').replace(/[\u0610-\u061A\u064B-\u0670\u06D6-\u06ED\u0640]/g,'')
      .replace(/\u0671/g,'\u0627').replace(/[\u0623\u0625\u0622]/g,'\u0627')
      .replace(/[\u0649\u064A]/g,'\u06CC').replace(/\u0629/g,'\u0647')
      .replace(/\u0643/g,'\u06A9').replace(/\u200c/g,'').replace(/\s+/g,' ').trim();
  }
  function el(tag, cls, html){
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  var audio = new Audio();
  audio.preload = 'auto';
  var P = { surah: 0, verses: [], i: -1, playing: false };

  function stopAudio(){ try{ audio.pause(); }catch(e){} P.playing = false; }
  function playVerse(idx){
    if (!P.verses.length) return;
    idx = Math.max(0, Math.min(idx, P.verses.length - 1));
    P.i = idx;
    audio.src = verseUrl(P.surah, P.verses[idx].n);
    audio.play().then(function(){ P.playing = true; paint(); }).catch(function(){ P.playing = false; paint(); toast('صدا پخش نشد؛ اتصال اینترنت را بررسی کن.'); });
    highlight(idx); paint();
  }
  audio.addEventListener('ended', function(){
    if (P.i < P.verses.length - 1) { playVerse(P.i + 1); return; }
    if (P.surah && P.surah < 114) { openSurah(P.surah + 1, true); return; }
    P.playing = false; paint();
  });
  audio.addEventListener('pause', function(){ P.playing = false; paint(); });
  audio.addEventListener('play', function(){ P.playing = true; paint(); });

  function toast(msg){
    var t = document.getElementById('aypToast');
    if (!t) { t = el('div','ayp-toast'); t.id = 'aypToast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(function(){ t.classList.remove('on'); }, 3200);
  }

  var panel, list, view, viewTitle, versesBox, search, playBtn, progress, curSurah = null, listReady = false;

  function build(){
    if (panel) return;
    panel = el('div','ayp');
    panel.innerHTML =
      '<div class="ayp-bg"></div>' +
      '<div class="ayp-sheet" role="dialog" aria-modal="true" aria-label="فهرست سوره‌های قرآن">' +
      '<div class="ayp-head"><button class="ayp-close" aria-label="بستن">✕</button>' +
      '<button class="ayp-home" aria-label="بازگشت به صفحهٔ اصلی">⌂ خانه</button>' +
      '<div class="ayp-head-t"><span class="ayp-kicker">قرآن کریم · ۱۱۴ سوره</span><h2>کدام سوره را می‌خوانی؟</h2></div></div>' +
      '<div class="ayp-searchwrap"><input id="aypSearch" type="search" placeholder="جستجو: بقره، یس، کوثر…" autocomplete="off" /></div>' +
      '<div class="ayp-list" id="aypList"></div>' +
      '<div class="ayp-view" id="aypView" hidden>' +
      '<div class="ayp-bar"><button class="ayp-back">→ فهرست</button><div class="ayp-bar-t" id="aypViewTitle"></div><button class="ayp-home2">⌂ خانه</button></div>' +
      '<div class="ayp-qari"><span>🎙️ قاری این سوره<small>برای همین سوره ذخیره می‌شود</small></span><select id="aypQari" aria-label="انتخاب قاری این سوره"></select></div>' +
      '<div class="ayp-tools"><button class="ayp-play" id="aypPlay"><span class="ayp-ic">▶</span><span class="ayp-pt">پخش کامل سوره</span></button>' +
      '<button class="ayp-next" id="aypNext">سورهٔ بعد ←</button></div>' +
      '<div class="ayp-progress" id="aypProgress"><i></i></div>' +
      '<div class="ayp-verses" id="aypVerses"></div></div></div>';
    document.body.appendChild(panel);
    list = panel.querySelector('#aypList');
    view = panel.querySelector('#aypView');
    viewTitle = panel.querySelector('#aypViewTitle');
    versesBox = panel.querySelector('#aypVerses');
    search = panel.querySelector('#aypSearch');
    playBtn = panel.querySelector('#aypPlay');
    progress = panel.querySelector('#aypProgress i');
    panel.querySelector('.ayp-close').onclick = close;
    panel.querySelector('.ayp-bg').onclick = close;
    panel.querySelector('.ayp-back').onclick = function(){ stopAudio(); showList(); };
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
      if (curSurah) { try { localStorage.setItem(qKey(curSurah), QARIS[qariIdx].id); } catch(e){} }
      setMeta();
      /* وسط پخش صفحه به هم نمی‌خورد؛ آیهٔ بعدی با قاری تازه پخش می‌شود */
      toast('قاری این سوره: ' + QARIS[qariIdx].name);
    };
    setMeta();
    panel.querySelector('#aypNext').onclick = function(){ if (curSurah && curSurah < 114) openSurah(curSurah + 1, false); };
    playBtn.onclick = function(){ if (P.playing) { stopAudio(); return; } playVerse(0); };
    search.addEventListener('input', function(){ renderList(search.value); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && panel.classList.contains('open')) close(); });
  }

  function open(){
    build();
    panel.classList.add('open');
    document.documentElement.classList.add('ayp-lock');
    showList();
    loadSurahs();
    setTimeout(function(){ try{ search.focus({preventScroll:true}); }catch(e){} }, 250);
  }
  function close(){
    stopAudio();
    panel.classList.remove('open');
    document.documentElement.classList.remove('ayp-lock');
  }
  function goHome(){
    close();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch(e) { window.scrollTo(0, 0); }
    try { if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch(e) {}
  }
  function setMeta(){
    var meta = (SURAHS && curSurah && SURAHS[curSurah - 1]) || (curSurah ? [curSurah, 'سوره', 0, 1] : null);
    if (!meta || !('mediaSession' in navigator)) return;
    try { navigator.mediaSession.metadata = new window.MediaMetadata({ title: 'سورهٔ ' + meta[1], artist: QARIS[qariIdx].name, album: 'آیه‌یار' }); } catch(e){}
  }

  function showList(){
    view.hidden = true; list.hidden = false;
    panel.querySelector('.ayp-searchwrap').hidden = false;
    panel.querySelector('.ayp-head-t h2').textContent = 'کدام سوره را می‌خوانی؟';
    renderList(search.value);
  }

  function loadSurahs(){
    if (listReady) return;
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem('ayp-surahs') || 'null'); } catch(e){}
    if (cached && cached.length === 114) { SURAHS = cached; listReady = true; renderList(search.value); return; }
    list.innerHTML = '<div class="ayp-load"><span></span><span></span><span></span></div>';
    fetch(API + '/surah')
      .then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function(j){
        SURAHS = j.data.map(function(s){
          return [s.number, String(s.name).replace('سُورَةُ ', ''), s.numberOfAyahs, s.revelationType === 'Meccan' ? 1 : 0];
        });
        listReady = true;
        try { localStorage.setItem('ayp-surahs', JSON.stringify(SURAHS)); } catch(e){}
        renderList(search.value);
      })
      .catch(function(){
        list.innerHTML = '<p class="ayp-empty">فهرست سوره‌ها بارگذاری نشد. اتصال اینترنت را بررسی کن و دوباره پنل را باز کن.</p>';
      });
  }

  function renderList(q){
    if (!SURAHS) return;
    var n = norm(q);
    var hits = SURAHS.filter(function(s){
      if (!n) return true;
      var extra = '';
      for (var k in ALIAS) { if (ALIAS.hasOwnProperty(k) && ALIAS[k] === s[0]) extra += k + ' '; }
      return norm(s[1]).indexOf(n) > -1 || extra.indexOf(n) > -1 || String(s[0]) === n;
    });
    if (!hits.length) { list.innerHTML = '<p class="ayp-empty">سوره‌ای با این نام پیدا نشد.</p>'; return; }
    var frag = document.createDocumentFragment();
    hits.forEach(function(s){
      var b = el('button','ayp-row');
      b.innerHTML = '<span class="ayp-num">' + fa(s[0]) + '</span><span class="ayp-name">' + s[1] +
        '<small>' + (s[3] ? 'مکی' : 'مدنی') + ' · ' + fa(s[2]) + ' آیه</small></span><span class="ayp-go">›</span>';
      b.onclick = function(){ openSurah(s[0], false); };
      frag.appendChild(b);
    });
    list.innerHTML = '';
    list.appendChild(frag);
  }

  function openSurah(n, autoplay){
    build();
    panel.classList.add('open');
    document.documentElement.classList.add('ayp-lock');
    curSurah = n;
    qariIdx = qariIdxFor(n);
    var qsel = panel.querySelector('#aypQari');
    if (qsel) qsel.value = String(qariIdx);
    var meta = (SURAHS && SURAHS[n - 1]) || [n, 'سوره', 0, 1];
    list.hidden = true;
    panel.querySelector('.ayp-searchwrap').hidden = true;
    view.hidden = false;
    panel.querySelector('.ayp-head-t h2').textContent = 'سورهٔ ' + meta[1];
    viewTitle.textContent = 'سورهٔ ' + meta[1] + ' · ' + fa(meta[2]) + ' آیه';
    versesBox.innerHTML = '<div class="ayp-load"><span></span><span></span><span></span></div>';
    progress.style.width = '0%';
    stopAudio();
    setMeta();
    fetch(API + '/surah/' + n + '/editions/quran-uthmani,fa.ansarian')
      .then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function(j){
        var ar = j.data[0].ayahs, tr = j.data[1].ayahs;
        P.verses = ar.map(function(a, k){
          return { n: a.numberInSurah, text: a.text, tr: (tr[k] && tr[k].text) || '' };
        });
        P.surah = n; P.i = -1;
        versesBox.innerHTML = '';
        var frag = document.createDocumentFragment();
        P.verses.forEach(function(v, k){
          var row = el('div','ayp-v');
          row.dataset.i = k;
          row.innerHTML = '<span class="ayp-vn">' + fa(v.n) + '</span><div class="ayp-vt"><p class="ayp-ar">' + v.text + '</p>' +
            (v.tr ? '<p class="ayp-fa">' + v.tr + '</p>' : '') + '</div><button class="ayp-vplay" aria-label="پخش آیه">▶</button>';
          frag.appendChild(row);
        });
        versesBox.appendChild(frag);
        versesBox.onclick = function(e){
          var row = e.target.closest ? e.target.closest('.ayp-v') : null;
          if (!row) return;
          playVerse(+row.dataset.i);
        };
        paint();
        if (autoplay) playVerse(0);
      })
      .catch(function(){
        versesBox.innerHTML = '<p class="ayp-empty">سوره بارگذاری نشد. اتصال اینترنت را بررسی کن و دوباره بزن.</p>';
      });
  }

  function highlight(idx){
    if (!versesBox) return;
    var rows = versesBox.querySelectorAll('.ayp-v');
    for (var i = 0; i < rows.length; i++) rows[i].classList.toggle('on', i === idx);
    if (rows[idx]) {
      try { rows[idx].scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch(e) {}
      progress.style.width = (((idx + 1) / rows.length) * 100).toFixed(1) + '%';
    }
  }

  function paint(){
    if (!playBtn) return;
    playBtn.classList.toggle('on', P.playing);
    playBtn.querySelector('.ayp-ic').textContent = P.playing ? '❚❚' : '▶';
    playBtn.querySelector('.ayp-pt').textContent = P.playing ? 'توقف پخش' : 'پخش کامل سوره';
    audio.muted = false;
  }

  function fab(){
    if (document.getElementById('aypFab')) return;
    var b = el('button','ayp-fab');
    b.id = 'aypFab';
    b.innerHTML = '<span class="ayp-fab-ic">☰</span><span>۱۱۴ سوره</span>';
    b.onclick = open;
    document.body.appendChild(b);
  }

  function patchKidsSoundButton(){
    var btns = document.querySelectorAll('.city-sound-button');
    for (var i = 0; i < btns.length; i++) {
      var st = /روشن/.test(btns[i].textContent) ? 'on' : 'off';
      if (btns[i].dataset.ayp !== st) btns[i].dataset.ayp = st;
    }
  }

  function decorate(){
    var hero = document.querySelector('.hero-panel');
    if (hero && !hero.querySelector('.ayp-deco')) {
      var d = el('div','ayp-deco');
      d.innerHTML = '<i class="ayp-b b1"></i><i class="ayp-b b2"></i><i class="ayp-b b3"></i>' +
        '<span class="ayp-sp s1">✦</span><span class="ayp-sp s2">✦</span><span class="ayp-sp s3">✦</span>';
      hero.appendChild(d);
    }
    var main = document.querySelector('main');
    if (main && !document.querySelector('.ayp-ticker')) {
      var tk = el('div','ayp-ticker');
      tk.innerHTML = '<div class="ayp-track">' +
        '<span>📖 قرائت آیه‌به‌آیه</span><span>🔍 جستجوی فارسی</span><span>🎈 دنیای کودکان</span>' +
        '<span>🏆 مسابقه و امتیاز</span><span>🎬 قصه‌های مصور</span><span>🌳 شهر بازی قرآن</span>' +
        '<span>📖 قرائت آیه‌به‌آیه</span><span>🔍 جستجوی فارسی</span><span>🎈 دنیای کودکان</span>' +
        '<span>🏆 مسابقه و امتیاز</span><span>🎬 قصه‌های مصور</span><span>🌳 شهر بازی قرآن</span></div>';
      main.insertBefore(tk, main.firstChild);
    }
    var cards = document.querySelectorAll('.feature-card');
    for (var i = 0; i < cards.length; i++) {
      if (!cards[i].classList.contains('ayp-in')) {
        cards[i].style.setProperty('--ayp-d', (i * 90) + 'ms');
        cards[i].classList.add('ayp-in');
      }
    }
  }

  document.addEventListener('click', function(e){
    var t = e.target;
    if (!t || !t.closest) return;
    var card = t.closest('.stat-card');
    if (!card) return;
    var txt = (card.textContent || '').replace(/\s+/g,' ');
    if (/(۱۱۴|114)/.test(txt) && /سوره/.test(txt)) { e.preventDefault(); e.stopPropagation(); open(); }
  }, true);

  function homeFab(){
    if (document.getElementById('aypHomeFab')) return;
    var b = el('button','ayp-homefab');
    b.id = 'aypHomeFab';
    b.setAttribute('aria-label','بازگشت به صفحهٔ اصلی');
    b.innerHTML = '<span>⌂</span>خانه';
    b.onclick = goHome;
    document.body.appendChild(b);
  }
  function loop(){ fab(); homeFab(); patchKidsSoundButton(); decorate(); }
  window.addEventListener('scroll', function(){
    var b = document.getElementById('aypHomeFab');
    if (b) b.classList.toggle('show', window.scrollY > 380);
  }, { passive: true });

  function start(){
    loop();
    setInterval(loop, 1200);
    try { new MutationObserver(loop).observe(document.body, { childList: true, subtree: true }); } catch(e){}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.AyPlus = { open: open, playSurah: function(n){ openSurah(n, true); }, qariDir: qariDirFor, qariIndex: qariIdxFor };
})();
