/* آیه‌یار — موتور صدا v6
   ۱) کلیپ واقعی هر حرف با صدای قاری، داخل برنامه (letters/qari) و آفلاین
   ۲) تلاوت واقعی همان کلمه با صدای قاری
   ۳) برش WebAudio از تلاوت قاری، فقط جایگزین دوم
   هیچ صدای ماشینی، Google TTS یا صدای گوشی پخش نمی‌شود. */
(function () {
  'use strict';
  var WORDS = null, RES = {}, OBJ = {}, MARK = null;
  var LTAB = {"0628|0650":["002_022_013",0.37,0.36],"0644|0650":["003_065_004",0.02,0.36],"0631|064E":["001_002_003",0.34,0.36],"0645|064E":["002_008_003",0.38,0.36],"064A|064E":["005_064_003",0.02,0.36],"0625|0650":["002_023_018",0.38,0.36],"0646|064E":["074_043_003",0.02,0.36],"0648|064E":["002_109_001",0.13,0.36],"0635|0650":["003_117_011",0.02,0.36],"0623|064E":["002_006_007",0.49,0.36],"0639|064E":["002_048_006",0.02,0.36],"063A|064E":["003_161_011",0.09,0.36],"0644|064E":["002_006_008",0.44,0.36],"0641|0650":["002_249_054",0.21,0.36],"0647|064F":["002_004_011",0.29,0.36],"064A|064F":["002_247_023",0.02,0.36],"0623|064F":["003_007_010",0.11,0.36],"0645|0650":["002_004_008",0.46,0.36],"0642|064E":["002_060_017",0.11,0.36],"0643|064E":["002_211_004",0.02,0.36],"0633|064E":["002_211_001",0.02,0.36],"062A|064F":["003_008_003",0.12,0.36],"062E|064E":["022_031_011",0.08,0.36],"0642|064F":["002_080_009",0.18,0.36],"063A|0650":["007_043_006",0.02,0.36],"0641|064E":["022_027_013",1.09,0.36],"0642|0650":["002_177_007",0.02,0.36],"0645|064F":["002_102_006",0.02,0.36],"0634|064E":["002_216_021",0.11,0.36],"0637|064F":["020_130_009",0.09,0.36],"062A|0650":["002_111_012",0.16,0.36],"062D|064E":["002_121_005",0.59,0.36],"0630|064E":["002_017_010",0.39,0.36],"0638|064F":["002_210_008",0.08,0.36],"0635|064F":["002_018_001",0.42,0.36],"0628|064F":["002_018_002",0.37,0.36],"0639|064F":["002_018_003",0.42,0.36],"0643|064F":["002_117_011",0.02,0.36],"062A|064E":["002_243_003",0.02,0.36],"062C|064E":["006_076_002",0.02,0.36],"0631|0650":["030_039_004",0.02,0.36],"0634|064F":["059_009_028",0.13,0.36],"062F|064F":["003_075_021",0.02,0.36],"0635|064E":["004_055_007",0.02,0.36],"0631|064F":["003_183_019",0.02,0.36],"062B|064E":["026_064_002",0.02,0.36],"0628|064E":["002_088_005",0.13,0.36],"062B|064F":["002_028_008",0.44,0.36],"0646|064F":["006_075_002",0.02,0.36],"0633|064F":["075_036_005",1.04,0.36],"0639|0650":["002_032_004",0.24,0.36],"0634|0650":["007_155_014",0.14,0.36],"062D|0650":["003_097_015",0.21,0.36],"0646|0650":["004_012_003",0.02,0.36],"0638|064E":["003_154_021",0.02,0.36],"0637|064E":["069_011_003",0.36,0.36],"0647|064E":["002_210_001",0.1,0.36],"062E|064F":["007_199_001",0.02,0.36],"0647|0650":["002_068_008",0.02,0.36],"062C|0650":["002_071_020",0.09,0.36],"062D|064F":["003_014_003",0.02,0.36],"062F|0650":["016_005_006",0.13,0.36],"062E|0650":["002_085_037",0.19,0.36],"063A|064F":["002_088_003",0.17,0.36],"0643|0650":["004_085_016",0.1,0.36],"0630|064F":["044_049_001",0.22,0.36],"0636|064E":["002_108_017",0.16,0.36],"0648|064F":["003_096_004",0.14,0.36],"0648|0650":["006_164_021",0.02,0.36],"062C|064F":["009_109_016",0.02,0.36],"062F|064E":["003_038_002",0.02,0.36],"0641|064F":["034_054_007",0.02,0.36],"0630|0650":["005_091_014",0.02,0.36],"0632|064E":["013_017_022",0.11,0.36],"0632|064F":["018_096_002",0.02,0.36],"0636|0650":["007_038_040",0.02,0.36],"0633|0650":["002_235_022",0.12,0.36],"0636|064F":["010_012_020",0.02,0.36],"0637|0650":["004_004_007",0.02,0.36],"0638|0650":["077_030_003",0.16,0.36],"0644|064F":["005_078_001",0.02,0.36],"0632|0650":["073_004_002",0.02,0.36],"062B|0650":["007_057_014",0.08,0.36],"0645|0652":["002_004_011",0.72,0.3],"0646|0652":["002_004_008",0.77,0.3],"0629|064C":["002_118_010",0.44,0.42],"0628|064C":["057_013_020",0.78,0.42],"0645|064C":["002_283_031",1.16,0.42],"0636|064C":["035_027_018",1.28,0.42],"062A|0652":["018_033_003",0.62,0.3],"062A|064D":["006_134_004",0.7,0.42],"064A|064C":["002_018_003",1.25,0.42],"0648|0652":["002_019_001",0.67,0.3],"0628|064D":["012_067_007",1.02,0.42],"062A|064C":["003_007_007",1.07,0.42],"062F|064C":["011_059_002",1.04,0.42],"0642|064C":["005_003_031",0.62,0.42],"0637|064C":["026_161_005",0.57,0.42],"0631|064C":["002_266_027",0.94,0.42],"0629|064D":["002_106_005",0.05,0.42],"062C|064C":["007_002_008",0.78,0.42],"0629|064B":["002_259_052",0.91,0.42],"0630|0652":["002_131_001",0.27,0.3],"0644|064C":["026_088_004",0.62,0.42],"0644|0652":["002_080_009",0.11,0.3],"0636|064D":["020_072_015",1.28,0.42],"0639|064C":["002_254_014",0.62,0.42],"0646|064D":["055_044_005",1.38,0.42],"0641|064C":["002_038_014",1.09,0.42],"0631|064D":["007_012_015",1.2,0.42],"0633|064C":["002_048_005",0.73,0.42],"0633|064D":["002_048_007",0.86,0.42],"0631|0652":["071_026_005",0.44,0.3],"0628|0652":["003_038_008",0.61,0.3],"062F|0652":["002_060_017",0.82,0.3],"0645|064D":["002_259_021",0.96,0.42],"062F|064D":["009_029_027",0.39,0.42],"062C|0652":["007_018_002",0.8,0.3],"0646|064C":["037_048_004",0.83,0.42],"062E|0652":["002_106_003",0.19,0.3],"0642|0652":["044_049_001",0.57,0.3],"062B|0652":["002_246_015",0.75,0.3],"0639|064D":["026_128_003",0.57,0.42],"0635|064D":["002_182_004",0.49,0.42],"0647|064C":["002_216_005",0.59,0.42],"063A|064D":["002_173_017",0.44,0.42],"0635|064C":["002_194_006",0.86,0.42],"0643|064D":["002_196_036",0.39,0.42],"062D|064C":["010_022_020",1.19,0.42],"0632|064C":["011_012_015",1.07,0.42],"062B|064C":["002_223_002",0.73,0.42],"0643|064C":["006_008_005",0.47,0.42],"0641|064D":["003_124_010",1.1,0.42],"062C|064D":["012_042_005",0.86,0.42],"063A|0652":["003_008_003",0.7,0.3],"0647|0652":["101_010_004",0.56,0.3],"0633|0652":["010_088_019",0.63,0.3],"063A|064C":["003_007_019",1.54,0.42],"062D|0652":["007_089_039",1.01,0.3],"0647|064D":["003_062_009",0.55,0.42],"062D|064D":["003_117_009",0.55,0.42],"0641|0652":["011_070_014",1.42,0.3],"062E|064C":["004_012_065",0.39,0.42],"0639|0652":["006_116_002",0.51,0.3],"0643|0652":["028_032_001",0.74,0.3],"0636|0652":["038_042_001",0.85,0.3],"0623|064B":["004_092_008",0.73,0.42],"0623|0652":["004_133_002",0.33,0.3],"062B|064D":["016_066_013",0.65,0.42],"0624|064C":["004_176_009",0.49,0.42],"064A|0652":["020_033_001",0.3,0.3],"0648|064C":["029_064_006",0.76,0.42],"0625|064D":["006_067_002",0.78,0.42],"0638|064D":["011_058_014",1.91,0.42],"0637|0652":["018_068_006",0.63,0.3],"0634|064D":["055_054_003",0.71,0.42],"0638|0652":["009_073_007",0.95,0.3],"0623|064C":["009_120_024",0.52,0.42],"0630|064C":["011_056_013",1.85,0.42],"0632|064D":["031_033_016",0.22,0.42],"0635|0652":["073_003_003",1.48,0.3],"062E|064D":["012_059_006",0.83,0.42],"0626|0652":["015_049_002",0.97,0.3],"0632|0652":["017_064_001",1.5,0.3],"0626|064D":["024_011_019",0.16,0.42],"0634|064C":["027_023_010",0.73,0.42],"0623|0650":["002_006_007",0.49,0.36],"0623|064D":["002_006_007",0.49,0.36],"0624|064E":["002_109_001",0.13,0.36],"0624|064F":["003_096_004",0.14,0.36],"0624|0650":["006_164_021",0.02,0.36],"0624|0652":["002_019_001",0.67,0.3],"0624|064B":["002_109_001",0.13,0.36],"0624|064D":["002_109_001",0.13,0.36],"0626|064E":["005_064_003",0.02,0.36],"0626|064F":["002_247_023",0.02,0.36],"0626|0650":["005_064_003",0.02,0.36],"0626|064B":["005_064_003",0.02,0.36],"0626|064C":["002_018_003",1.25,0.42],"0628|064B":["002_088_005",0.13,0.36],"0629|064E":["002_210_001",0.1,0.36],"0629|064F":["002_004_011",0.29,0.36],"0629|0650":["002_068_008",0.02,0.36],"0629|0652":["101_010_004",0.56,0.3],"062A|064B":["002_243_003",0.02,0.36],"062B|064B":["026_064_002",0.02,0.36],"062C|064B":["006_076_002",0.02,0.36],"062D|064B":["002_121_005",0.59,0.36],"062E|064B":["022_031_011",0.08,0.36],"062F|064B":["003_038_002",0.02,0.36],"0630|064B":["002_017_010",0.39,0.36],"0630|064D":["002_017_010",0.39,0.36],"0631|064B":["001_002_003",0.34,0.36],"0632|064B":["013_017_022",0.11,0.36],"0633|064B":["002_211_001",0.02,0.36],"0634|0652":["002_216_021",0.11,0.36],"0634|064B":["002_216_021",0.11,0.36],"0635|064B":["004_055_007",0.02,0.36],"0636|064B":["002_108_017",0.16,0.36],"0637|064B":["069_011_003",0.36,0.36],"0637|064D":["069_011_003",0.36,0.36],"0638|064B":["003_154_021",0.02,0.36],"0638|064C":["003_154_021",0.02,0.36],"0639|064B":["002_048_006",0.02,0.36],"063A|064B":["003_161_011",0.09,0.36],"0641|064B":["022_027_013",1.09,0.36],"0642|064B":["002_060_017",0.11,0.36],"0642|064D":["002_060_017",0.11,0.36],"0643|064B":["002_211_004",0.02,0.36],"0644|064B":["002_006_008",0.44,0.36],"0644|064D":["002_006_008",0.44,0.36],"0645|064B":["002_008_003",0.38,0.36],"0646|064B":["074_043_003",0.02,0.36],"0647|064B":["002_210_001",0.1,0.36],"0648|064B":["002_109_001",0.13,0.36],"0648|064D":["002_109_001",0.13,0.36],"0649|064E":["005_064_003",0.02,0.36],"0649|064F":["002_247_023",0.02,0.36],"0649|0650":["005_064_003",0.02,0.36],"0649|0652":["020_033_001",0.3,0.3],"0649|064B":["005_064_003",0.02,0.36],"0649|064C":["002_018_003",1.25,0.42],"0649|064D":["005_064_003",0.02,0.36],"064A|0650":["005_064_003",0.02,0.36],"064A|064B":["005_064_003",0.02,0.36],"064A|064D":["005_064_003",0.02,0.36],"0627|064E":["002_006_007",0.49,0.36],"0627|064F":["003_007_010",0.11,0.36],"0627|0650":["002_006_007",0.49,0.36],"0627|0652":["004_133_002",0.33,0.3],"0627|064B":["004_092_008",0.73,0.42],"0627|064C":["009_120_024",0.52,0.42],"0627|064D":["002_006_007",0.49,0.36],"0622|064E":["002_006_007",0.49,0.36],"0622|064F":["003_007_010",0.11,0.36],"0622|0650":["002_006_007",0.49,0.36],"0622|0652":["004_133_002",0.33,0.3],"0622|064B":["004_092_008",0.73,0.42],"0622|064C":["009_120_024",0.52,0.42],"0622|064D":["002_006_007",0.49,0.36],"0671|064E":["002_006_007",0.49,0.36],"0671|064F":["003_007_010",0.11,0.36],"0671|0650":["002_006_007",0.49,0.36],"0671|0652":["004_133_002",0.33,0.3],"0671|064B":["004_092_008",0.73,0.42],"0671|064C":["009_120_024",0.52,0.42],"0671|064D":["002_006_007",0.49,0.36]};
  var CDN = 'https://audio.qurancdn.com/wbw/';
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
  }

  var LETTERS = '\u0627\u0628\u062A\u062B\u062C\u062D\u062E\u062F\u0630\u0631\u0632\u0633\u0634\u0635\u0636\u0637\u0638\u0639\u063A\u0641\u0642\u0643\u0644\u0645\u0646\u0647\u0648\u064A\u0623\u0625\u0622\u0629\u0649\u0624\u0626';

  function norm(t) {
    return (t || '').replace(/[\u0610-\u061A\u064B-\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/\u0671/g, '\u0627').replace(/[\u0623\u0625\u0622]/g, '\u0627')
      .replace(/[\u0649\u064A]/g, '\u06CC').replace(/\u0629/g, '\u0647')
      .replace(/\u0643/g, '\u06A9').replace(/\u200C/g, '').replace(/\s+/g, ' ').trim();
  }
  function hex4(c) { var h = c.charCodeAt(0).toString(16).toUpperCase(); while (h.length < 4) h = '0' + h; return h; }
  function ids(s) { var o = []; for (var i = 0; i < s.length; i++) o.push(hex4(s.charAt(i))); return o.join('-'); }
  function pad3(n) { return ('00' + n).slice(-3); }

  function loadWords() {
    if (WORDS) return WORDS;
    try { WORDS = JSON.parse(localStorage.getItem('ayp-words-v1') || 'null'); } catch (e) { WORDS = null; }
    if (!WORDS) WORDS = {};
    return WORDS;
  }
  function remember(key, url) {
    try { localStorage.setItem('ayw-' + key, url); } catch (e) {}
  }
  function known(key) {
    if (RES[key]) return RES[key];
    try {
      var c = localStorage.getItem('ayw-' + key);
      if (c) { RES[key] = c; return c; }
    } catch (e) {}
    return '';
  }

  function isArLetter(c) { return /[\u0621-\u064A\u0671]/.test(c); }
  function isMark(c) { return /[\u0610-\u061A\u064B-\u0652\u0670\u06D6-\u06ED]/.test(c); }

  function clusters(text) {
    var chars = String(text || '').replace(/[\u0640\u200C]/g, '').split('');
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

  /* ---------- صداى واقعى قاری با برش دقیق ---------- */
  var actx = null, bufs = {};
  function ctx() {
    if (actx) return actx;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { actx = new C(); } catch (e) { actx = null; }
    return actx;
  }
  function loadBuf(code) {
    if (bufs[code]) return bufs[code];
    var c = ctx();
    if (!c || !window.fetch) return null;
    bufs[code] = fetch(CDN + code + '.mp3')
      .then(function (r) { return r.ok ? r.arrayBuffer() : null; })
      .then(function (b) { return b ? c.decodeAudioData(b) : null; })
      .catch(function () { return null; });
    return bufs[code];
  }
  var live = [];

  function hexOf(m) { return hex4(m); }

  function sliceKeys(clu) {
    var L = hex4(clu.charAt(0)), ms = clu.slice(1), keys = [];
    if (L === '0671') L = '0627';
    var short = ms.match(/[\u064E\u064F\u0650]/);
    var tan = ms.indexOf('\u064B') > -1 ? '064B' : ms.indexOf('\u064C') > -1 ? '064C' : ms.indexOf('\u064D') > -1 ? '064D' : '';
    var shadda = ms.indexOf('\u0651') > -1;
    var sukun = ms.indexOf('\u0652') > -1;
    function add(k) { keys.push(LTAB[k] ? k : (LTAB[L + '|064E'] ? L + '|064E' : '')); }
    if (shadda) {
      add(L + '|0652');
      add(L + '|' + (short ? hexOf(short[0]) : '064E'));
      return keys;
    }
    if (tan && !short) { add(L + '|' + tan); return keys; }
    if (sukun) { add(L + '|0652'); return keys; }
    if (short) { add(L + '|' + hexOf(short[0])); return keys; }
    add(L + '|064E');
    return keys;
  }

  function playSlices(keys, my) {
    var c = ctx(), use = [];
    if (!c || !keys.length) return Promise.resolve(false);
    for (var i = 0; i < keys.length; i++) { if (keys[i]) use.push(keys[i]); }
    if (!use.length) return Promise.resolve(false);
    var waits = use.map(function (k) { var e = LTAB[k]; return e ? loadBuf(e[0]) : null; });
    return Promise.all(waits).then(function (loaded) {
      if (my !== token) return false;
      var interrupted = false;
      try { if (c.state === 'suspended') c.resume(); } catch (e) {}
      var t0 = c.currentTime + 0.06, at = 0, played = false;
      for (var j = 0; j < use.length; j++) {
        var e = LTAB[use[j]], b = loaded[j];
        if (!e || !b) continue;
        var src = c.createBufferSource(), g = c.createGain();
        src.buffer = b; g.gain.value = 1.15;
        src.connect(g); g.connect(c.destination);
        var st = Math.min(e[1], Math.max(0, b.duration - 0.05));
        var ln = Math.min(e[2], Math.max(0.05, b.duration - st));
        src.start(t0 + at, st, ln);
        at += Math.max(0.22, ln * 0.92);
        live.push(src);
        played = true;
      }
      if (!played) return false;
      var endAt = (t0 + at - c.currentTime) * 1000 + 60;
      return new Promise(function (res) { setTimeout(function () { res(true); }, Math.max(120, endAt)); });
    }).catch(function () { return false; });
  }

  function letterChunks(text) {
    var cl = clusters(text), words = [], cur = [];
    for (var i = 0; i < cl.length; i++) {
      if (cl[i] === ' ') { if (cur.length) { words.push(cur); cur = []; } continue; }
      var ks = sliceKeys(cl[i]);
      for (var k = 0; k < ks.length; k++) if (ks[k]) cur.push(ks[k]);
    }
    if (cur.length) words.push(cur);
    return words;
  }

  /* ---------- پخش فایل صوتی با جایگزین ---------- */
  var player = new Audio();
  player.preload = 'auto';
  try { player.referrerPolicy = 'no-referrer'; } catch (e) {}

  /* یک المنت صدا برای همهٔ کلیپ‌ها: بعد از اولین لمس، روی گوشی اجازهٔ پخش دارد */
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
  }
  function playFirst(urls, my) {
    var list = urls.slice();
    function step() {
      if (!list.length || (my && my !== token)) return Promise.resolve(false);
      return playFile(list.shift(), my).then(function (ok) { return ok ? true : step(); });
    }
    return step();
  }

  /* ---------- صداى کلمه از تلاوت قاری (جست‌وجو در کل قرآن) ---------- */
  function resolveWord(key, raw, my) {
    var have = known(key);
    if (have) return Promise.resolve(my && my !== token ? null : have);
    if (!window.fetch) return Promise.resolve(null);
    var q = raw.replace(/[\u0610-\u061A\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g, '');
    if (!q) return Promise.resolve(null);
    return fetch('https://api.quran.com/api/v4/search?q=' + encodeURIComponent(q) + '&size=3')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var res = (j && j.search && j.search.results) || [];
        for (var i = 0; i < res.length; i++) {
          var ws = res[i].words || [], pos = 0;
          for (var k = 0; k < ws.length; k++) { if (ws[k] && ws[k].highlight) { pos = k + 1; break; } }
          if (!pos) continue;
          var kk = String(res[i].verse_key || '').split(':');
          if (kk.length < 2) continue;
          var url = CDN + pad3(+kk[0]) + '_' + pad3(+kk[1]) + '_' + pad3(pos) + '.mp3';
          RES[key] = url;
          remember(key, url);
          return url;
        }
        return null;
      })
      .catch(function () { return null; });
  }

  function stopAll() {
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
  }

  /* sentence playback: each word from the real reciter clip */
  function phrase(text, rate, my) {
    var ws = String(text || '').normalize('NFC').replace(/\u200C/g, '').trim().split(/\s+/).filter(Boolean);
    var i = 0;
    function step() {
      if (i >= ws.length) return Promise.resolve(my === token);
      if (my !== token) return Promise.resolve(false);
      var w = ws[i++];
      var key = norm(w);
      var have = key ? (WORDS[key] || known(key)) : null;
      var p = have ? Promise.resolve(have) : resolveWord(key, w, my);
      return p.then(function (url) {
        if (my !== token) return false;
        if (url) return playFile(url, my).then(step);
        return speakText(w, my, rate).then(step);
      });
    }
    return ws.length ? step() : Promise.resolve(false);
  }

  function phraseStart(text, rate) {
    var t = String(text || '').normalize('NFC').replace(/\u200C/g, '').trim();
    if (!t) return Promise.resolve(false);
    token++;
    var my = token;
    stopAll();
    loadWords();
    return phrase(t, rate, my);
  }

  function say(text, rate) {
    var t = String(text || '').normalize('NFC').replace(/\u200C/g, '').trim();
    if (!t) return false;
    token++;
    var my = token;
    stopAll();
    loadWords();
    var bare = t.replace(/\s/g, '');
    var allAr = bare.length > 0 && /^[\u0621-\u064A\u0671\u064B-\u0652\u0670]+$/.test(bare);

    if (allAr && bare.length === 1) { speakText(t, my, rate); return true; }

    if (allAr) {
      var key = norm(t);
      if (key && key.indexOf(' ') === -1) {
        var known1 = WORDS[key] || known(key);
        if (known1) { playFirst([known1], my); return true; }
        resolveWord(key, t, my).then(function (url) {
          if (my !== token) return;
          if (url) playFirst([url], my);
          else speakText(t, my, rate);
        });
        return true;
      }
    }
    if (allAr && /\s/.test(t)) { phrase(t, rate, my); return true; }
    speakText(t, my, rate);
    return true;
  }

  function spell(word, gap) {
    var w = String(word || '').replace(/\u200C/g, '').trim();
    if (!w) return Promise.resolve(false);
    token++;
    var my = token;
    stopAll();
    return localLetters(w, my, gap || 140).then(function (ok) {
      if (!ok || my !== token) return ok;
      return new Promise(function (res) {
        setTimeout(function () {
          if (my !== token) { res(false); return; }
          var key = norm(w);
          var have = (key && WORDS[key]) || (key && known(key));
          if (have) { playFirst([have], my).then(res); return; }
          resolveWord(key, w, my).then(function (url) {
            if (my !== token) { res(false); return; }
            if (url) playFirst([url], my).then(res);
            else speakText(w, my, .7).then(res);
          });
        }, 220);
      });
    });
  }

  function stop() { token++; stopAll(); }

  window.AySay = { say: say, spell: spell, phrase: phraseStart, stop: stop, norm: norm, clusters: clusters, clipKeys: clipKeys, letterUrl: function (s) { var k = clipKeys(s); return k.length ? k[0] : ''; } };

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
        if (/\s/.test(String(t || '').trim()) && window.AySay.phrase) return window.AySay.phrase(t, rate);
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

  function tick() { var a = hookAudio(), b = wrapKids(); return a && b; }
  tick();
  var tries = 0;
  var timer = setInterval(function () { if (tick() || ++tries > 80) clearInterval(timer); }, 250);

  if (kidsPage()) {
    try { new MutationObserver(function () { tick(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }
  window.addEventListener('pagehide', stop);
})();
