/* Avaneshan - spell a word letter by letter, then say the whole word */
(function () {
  'use strict';
  var P = new Audio();
  P.preload = 'auto';

  /* کلیپ واقعی حرف با صدای قاری (letters/qari)، همان نگاشت ay-say.js */
  function clip(c) {
    if (window.AySay && window.AySay.clipKeys) {
      var k = window.AySay.clipKeys(c);
      return k.length ? k[0] : '';
    }
    return '';
  }
  function isMark(c) { return /[\u064B-\u0655\u0670]/.test(c); }

  function clusters(t) {
    var out = [], cur = '';
    for (var i = 0; i < t.length; i++) {
      var c = t.charAt(i);
      if (/\s/.test(c)) { if (cur) { out.push(cur); cur = ''; } }
      else if (isMark(c) && cur) cur += c;
      else { if (cur) out.push(cur); cur = c; }
    }
    if (cur) out.push(cur);
    return out;
  }

  function play(url, cb) {
    var done = false, timer = 0;
    function go() { if (done) return; done = true; clearTimeout(timer); P.onended = null; P.onerror = null; cb(); }
    P.onended = go;
    P.onerror = go;
    timer = setTimeout(go, 4000);
    try {
      P.src = url;
      var p = P.play();
      if (p && p.catch) p.catch(go);
    } catch (e) { go(); }
  }

  window.AySpell = function (word) {
    var w = String(word || '').replace(/\u200c/g, '').trim();
    if (!w) return false;
    if (window.AySay && window.AySay.spell) {
      try {
        window.AySay.spell(w, 150).then(function (ok) {
          if (ok) return;
          if (window.speak) window.speak(w, .7);
        });
        return true;
      } catch (e) {}
    }
    var cs = clusters(w), i = 0;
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
    return true;
  };

  /* keep the word buttons in one clear column under the tapped word */
  function tidy() {
    var box = document.getElementById('let');
    if (!box || !box.querySelector || !box.querySelector('button')) return;
    var btns = box.querySelectorAll('button.btn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].style.display = 'block';
      btns[i].style.width = '100%';
      btns[i].style.marginInlineStart = '0';
      btns[i].style.marginTop = '8px';
    }
    if (box.getAttribute('data-shown') === '1') return;
    box.setAttribute('data-shown', '1');
    try { box.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
  }

  try { new MutationObserver(tidy).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  setInterval(tidy, 700);
})();
