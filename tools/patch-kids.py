import io

old_say = "const say=(t,rate=.8)=>new Promise(r=>{if(!S.snd)return r(0);speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';u.rate=rate;const t0=Date.now();u.onend=()=>r(Date.now()-t0);u.onerror=()=>r(0);speechSynthesis.speak(u)});"
new_say = "const say=(t,rate=.8)=>new Promise(r=>{if(!S.snd)return r(0);if(window.AySay&&window.AySay.say(t,rate)){setTimeout(()=>r(900),900);return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';u.rate=rate;const t0=Date.now();u.onend=()=>r(Date.now()-t0);u.onerror=()=>r(0);speechSynthesis.speak(u)});"

old_letters = "$('#let').innerHTML=`<div class=\"ar\" style=\"direction:rtl\">${clus(w).map(c=>`<button class=\"letter\" onclick=\"speak('${c}',.6)\">${c}</button>`).join('')}</div><button class=\"btn y\" style=\"margin-top:8px\" onclick=\"speak('${w}')\">🧲 بچسبان</button>`"

new_letters = ("$('#let').innerHTML=`<div class=\"ar\" style=\"direction:rtl\">"
               "${clus(w).map(c=>`<span class=\"aypair\"><button class=\"letter\" onclick=\"speak('${c}',.6)\">${c}</button>"
               "<button class=\"aysnd\" onclick=\"event.stopPropagation();speak('${c}',.6)\">🔊</button></span>`).join('')}</div>"
               "<button class=\"btn y\" style=\"margin-top:8px\" onclick=\"speak('${w}')\">🧲 بچسبان</button>"
               "<button class=\"btn g\" style=\"margin-top:8px;margin-inline-start:8px\" onclick=\"speak('${w}',.7)\">🗣️ کلمه را بشنو</button>`")

css = '<style>.aypair{display:inline-flex;align-items:center;gap:3px;margin:4px}.aysnd{border:0;background:#ffe9b8;border-radius:10px;padding:4px 6px;font-size:.95rem;cursor:pointer}</style>'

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

if ".aysnd{" not in s and "</head>" in s:
    s = s.replace("</head>", css + "</head>", 1)
    print("css added")

io.open(p, "w", encoding="utf-8").write(s)

q = "sw.js"
w = io.open(q, encoding="utf-8").read()
w = w.replace("ayehyar-shell-v9", "ayehyar-shell-v10").replace("ayehyar-shell-v8", "ayehyar-shell-v10")
io.open(q, "w", encoding="utf-8").write(w)
print("done")
