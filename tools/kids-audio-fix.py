#!/usr/bin/env python3
# qari-only pronunciation for kids page + remove syllable card + reload engine everywhere
import io, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent


def rd(p):
    return io.open(p, encoding='utf-8').read()


def wr(p, s):
    io.open(p, 'w', encoding='utf-8', newline='').write(s)


def cut(s, a, b, repl=''):
    i = s.index(a)
    j = s.index(b, i)
    return s[:i] + repl + s[j:]


NEW_SPEAK = """async function speak(t,rate=.8){if(!S.snd)return 0;const txt=String(t==null?'':t).trim();if(!txt)return 0;stopAll();
if(words(txt).length>1&&window.AySay&&window.AySay.phrase){await window.AySay.phrase(txt,rate);return 1200}
const u=letterUrl(txt)||AUDIO[txt];
if(u){const d=await playUrl(u,rate);if(d)return d}
if(window.AySay&&window.AySay.say(txt,rate)){await new Promise(r=>setTimeout(r,900));return 900}return 0}
"""

PHRASE = """  /* sentence playback: each word from the real reciter clip */
  function phrase(text, rate, my) {
    var ws = String(text || '').normalize('NFC').replace(/\\u200C/g, '').trim().split(/\\s+/).filter(Boolean);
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
    var t = String(text || '').normalize('NFC').replace(/\\u200C/g, '').trim();
    if (!t) return Promise.resolve(false);
    token++;
    var my = token;
    stopAll();
    loadWords();
    return phrase(t, rate, my);
  }

"""


def fix_kids():
    p = ROOT / 'kids.html'
    s = rd(p)
    o = s
    if 'function tts(t,rate){' in s:
        s = cut(s, 'function tts(t,rate){', 'function playUrl(u,rate){')
        s = cut(s, 'async function speak(t,rate=.8){', 'function cheer(){', NEW_SPEAK)
        s = cut(s, '// ===== \u062a\u0644\u0641\u0638 \u0632\u06cc\u0631 \u0622\u06cc\u0647', 'const tabs=', '// ===== tabs =====\n')
        n = s.count('${pron(v.t)}') + s.count('${pron(VS[i].t)}')
        s = s.replace('${pron(v.t)}', '').replace('${pron(VS[i].t)}', '')
        assert n == 2, 'pron cards: %d' % n
        s = s.replace('<option value="m">\u0635\u062f\u0627\u06cc \u0633\u06cc\u0633\u062a\u0645</option>',
                      '<option value="m">\u0642\u0627\u0631\u06cc (\u062a\u0644\u0627\u0648\u062a)</option>')
        s = s.replace('\u0635\u062f\u0627\u06cc \u0633\u06cc\u0633\u062a\u0645 \u0645\u0645\u06a9\u0646 \u0627\u0633\u062a \u062f\u0642\u06cc\u0642 \u0646\u0628\u0627\u0634\u062f\u061b \u0628\u0627 \u0635\u062f\u0627\u06cc \u0645\u0631\u0628\u06cc \u0647\u0645 \u062a\u0645\u0631\u06cc\u0646 \u06a9\u0646\u06cc\u062f.',
                      '\u0635\u062f\u0627 \u0628\u0627 \u062a\u0644\u0627\u0648\u062a \u0642\u0627\u0631\u06cc \u067e\u062e\u0634 \u0645\u06cc\u200c\u0634\u0648\u062f\u061b \u0628\u0627 \u0635\u062f\u0627\u06cc \u0645\u0631\u0628\u06cc \u0647\u0645 \u062a\u0645\u0631\u06cc\u0646 \u06a9\u0646\u06cc\u062f.')
        s = s.replace('| \u0622\u062e\u0631\u06cc\u0646 \u0631\u0627\u0647: \u0635\u062f\u0627\u06cc \u0633\u06cc\u0633\u062a\u0645',
                      '| \u0628\u062f\u0648\u0646 \u0647\u06cc\u0686 \u0635\u062f\u0627\u06cc \u0645\u0627\u0634\u06cc\u0646\u06cc')
        assert 'pron(' not in s and 'function tts(' not in s
    s = s.replace('./ay-say.js?v=8', './ay-say.js?v=9')
    if s != o:
        wr(p, s)
        print('kids.html patched')


def fix_say():
    p = ROOT / 'ay-say.js'
    a = rd(p)
    o = a
    if 'function phraseStart' not in a:
        a = a.replace('  function say(text, rate) {', PHRASE + '  function say(text, rate) {', 1)
        old_tail = "    speakText(t, my, rate);\n    return true;\n  }\n\n  function spell("
        new_tail = "    if (allAr && /\\s/.test(t)) { phrase(t, rate, my); return true; }\n    speakText(t, my, rate);\n    return true;\n  }\n\n  function spell("
        assert old_tail in a
        a = a.replace(old_tail, new_tail, 1)
    a = a.replace('window.AySay = { say: say, spell: spell, stop: stop,',
                  'window.AySay = { say: say, spell: spell, phrase: phraseStart, stop: stop,', 1)
    old_w = "        if (window.AySay.say(t, rate)) return;"
    new_w = "        if (/\\s/.test(String(t || '').trim()) && window.AySay.phrase) return window.AySay.phrase(t, rate);\n        if (window.AySay.say(t, rate)) return;"
    if old_w in a:
        a = a.replace(old_w, new_w, 1)
    assert 'phrase: phraseStart' in a and 'window.AySay.phrase(t, rate)' in a
    if a != o:
        wr(p, a)
        print('ay-say.js patched')


def bump():
    for name in ('index.html', 'learn.html', 'kids.html'):
        p = ROOT / name
        if not p.exists():
            continue
        t = rd(p)
        t2 = t.replace('ay-say.js?v=8', 'ay-say.js?v=9')
        if t2 != t:
            wr(p, t2)
            print(name + ' engine bump')
    p = ROOT / 'sw.js'
    t = rd(p)
    t2 = t.replace('ayehyar-shell-v20', 'ayehyar-shell-v21')
    if t2 != t:
        wr(p, t2)
        print('sw.js cache bumped')


fix_kids()
fix_say()
bump()
print('done')
