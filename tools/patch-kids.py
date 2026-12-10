import io

old = "const say=(t,rate=.8)=>new Promise(r=>{if(!S.snd)return r(0);speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';u.rate=rate;const t0=Date.now();u.onend=()=>r(Date.now()-t0);u.onerror=()=>r(0);speechSynthesis.speak(u)});"
new = "const say=(t,rate=.8)=>new Promise(r=>{if(!S.snd)return r(0);if(window.AySay&&window.AySay.say(t,rate)){setTimeout(()=>r(900),900);return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';u.rate=rate;const t0=Date.now();u.onend=()=>r(Date.now()-t0);u.onerror=()=>r(0);speechSynthesis.speak(u)});"

p = "kids.html"
s = io.open(p, encoding="utf-8").read()
if "window.AySay&&window.AySay.say" in s and "const say=" in s:
    print("kids.html already patched")
else:
    n = s.count(old)
    print("matches:", n)
    if n == 1:
        s = s.replace(old, new)
        io.open(p, "w", encoding="utf-8").write(s)
        print("kids.html patched")

q = "sw.js"
w = io.open(q, encoding="utf-8").read()
if "ayehyar-shell-v8" in w:
    w = w.replace("ayehyar-shell-v8", "ayehyar-shell-v9")
    io.open(q, "w", encoding="utf-8").write(w)
    print("sw bumped")
