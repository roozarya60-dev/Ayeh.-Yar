import io, re

old_say = "const say=(t,rate=.8)=>new Promise(r=>{if(!S.snd)return r(0);speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';u.rate=rate;const t0=Date.now();u.onend=()=>r(Date.now()-t0);u.onerror=()=>r(0);speechSynthesis.speak(u)});"
new_say = "const say=(t,rate=.8)=>new Promise(r=>{if(!S.snd)return r(0);if(window.AySay&&window.AySay.say(t,rate)){setTimeout(()=>r(900),900);return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';u.rate=rate;const t0=Date.now();u.onend=()=>r(Date.now()-t0);u.onerror=()=>r(0);speechSynthesis.speak(u)});"

old_letters = "$('#let').innerHTML=`<div class=\"ar\" style=\"direction:rtl\">${clus(w).map(c=>`<button class=\"letter\" onclick=\"speak('${c}',.6)\">${c}</button>`).join('')}</div><button class=\"btn y\" style=\"margin-top:8px\" onclick=\"speak('${w}')\">🧲 بچسبان</button>`"

spell_btn = "<button class=\"btn\" style=\"margin-top:8px;margin-inline-start:8px;background:#c9f3d8\" onclick=\"AySpell('${w}')\">📢 هجی کن و کلمه را بخوان</button>"

new_letters = ("$('#let').innerHTML=`<div class=\"ar\" style=\"direction:rtl\">"
               "${clus(w).map(c=>`<span class=\"aypair\"><button class=\"letter\" onclick=\"speak('${c}',.6)\">${c}</button>"
               "<button class=\"aysnd\" onclick=\"event.stopPropagation();speak('${c}',.6)\">🔊</button></span>`).join('')}</div>"
               "<button class=\"btn y\" style=\"margin-top:8px\" onclick=\"speak('${w}')\">🧲 بچسبان</button>"
               "<button class=\"btn g\" style=\"margin-top:8px;margin-inline-start:8px\" onclick=\"speak('${w}',.7)\">🗣️ کلمه را بشنو</button>"
               + spell_btn + "`")

css = '<style>.aypair{display:inline-flex;align-items:center;gap:3px;margin:4px}.aysnd{border:0;background:#ffe9b8;border-radius:10px;padding:4px 6px;font-size:.95rem;cursor:pointer}</style>'
css2 = '<style id="ay-spell-css">#let .btn{display:block;width:100%;margin-inline-start:0!important;margin-top:8px}#let{scroll-margin-top:16px}</style>'

p = "kids.html"
s = io.open(p, encoding="utf-8").read()

if "window.AySay&&window.AySay.say" in s:
    print("say already patched")
else:
    n = s.count(old_say)
    print("say matches:", n)
    if n == 1:
        s = s.replace(old_say, new_say)

if "aysnd" in s:
    print("letters already patched")
else:
    n = s.count(old_letters)
    print("letters matches:", n)
    if n == 1:
        s = s.replace(old_letters, new_letters)

# add the spell button to an already patched letters block
if "aysnd" in s and "AySpell" not in s:
    anchor = '🗣️ کلمه را بشنو</button>`'
    if anchor in s:
        s = s.replace(anchor, '🗣️ کلمه را بشنو</button>' + spell_btn + '`', 1)
        print("spell button added")
    else:
        print("spell anchor not found")

if ".aysnd{" not in s and "</head>" in s:
    s = s.replace("</head>", css + "</head>", 1)
    print("css added")

if "ay-spell-css" not in s and "</head>" in s:
    s = s.replace("</head>", css2 + "</head>", 1)
    print("button layout css added")

# load the spell helper on the kids page
if "ay-spell.js" not in s:
    tag = '<script src="ay-spell.js?v=2"></script>'
    if "</body>" in s:
        s = s.replace("</body>", tag + "</body>", 1)
    else:
        s = s + tag
    print("spell script added")
else:
    s = re.sub(r"ay-spell\.js\?v=\d+", "ay-spell.js?v=2", s)

# praise words: آفرین و تبارک الله به جای «دمت گرم»
if "دمت گرم" in s:
    s = re.sub(r"const ENC=\[[^\]]*\];", "const ENC=['آفرین! 🎉','تبارک الله! 🌟','احسنت! ⭐','بارک الله! 👏'];", s, count=1)
    print("praise words changed")

io.open(p, "w", encoding="utf-8").write(s)

for f in ["kids.html", "index.html"]:
    t = io.open(f, encoding="utf-8").read()
    t2 = re.sub(r"ay-say\.js\?v=\d+", "ay-say.js?v=6", t)
    if t2 == t:
        t2 = t.replace('ay-say.js"', 'ay-say.js?v=6"')
    if t2 != t:
        io.open(f, "w", encoding="utf-8").write(t2)
        print("versioned script in", f)

q = "sw.js"
w = io.open(q, encoding="utf-8").read()
w = re.sub(r"ayehyar-shell-v\d+", "ayehyar-shell-v14", w)
io.open(q, "w", encoding="utf-8").write(w)
print("done")
