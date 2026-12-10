/* آوانشان — صدای کلمه‌های قرآنی در بخش کودکان
   به جای تلفظ خودکار (که روی بعضی گوشی‌ها صدای عربی ندارد)، همان کلمه را
   با تلاوت واقعی قاری پخش می‌کند. فهرست کلمه‌ها یک بار گرفته و ذخیره می‌شود. */
(function () {
  'use strict';
  var QAPI = 'https://api.quran.com/api/v4/verses/by_chapter/';
  var WCDN = 'https://audio.qurancdn.com/';
  var CHAPTERS = [1, 112, 113, 114, 67, 94];
  var WORDS = null;
  var player = new Audio();
  player.preload = 'auto';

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
    if (WORDS && Object.keys(WORDS).length) return;
    WORDS = {};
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

  function playWord(text) {
    var n = norm(text);
    if (!n || n.indexOf(' ') > -1) return null;
    var url = WORDS && WORDS[n];
    if (!url) return null;
    try {
      player.pause();
      player.src = url;
      player.play().catch(function () {});
      return true;
    } catch (e) { return null; }
  }

  function hook() {
    var LA = window.LearningAudio;
    if (!LA || LA.__aypWords) return;
    var orig = LA.speak;
    LA.speak = function (text) {
      if (playWord(text)) return Promise.resolve(600);
      return orig.apply(LA, arguments);
    };
    LA.__aypWords = true;
    load();
  }

  hook();
  var tries = 0;
  var t = setInterval(function () { hook(); if (window.LearningAudio && window.LearningAudio.__aypWords) { clearInterval(t); } if (++tries > 60) clearInterval(t); }, 300);
})();
