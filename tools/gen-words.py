import io, os, re, subprocess, time, urllib.parse

s = io.open("kids.html", encoding="utf-8").read()
words = []

i = s.find("const VS=")
j = s.find("];", i)
for t in re.findall(r"t:'([^']+)'", s[i:j + 2]):
    words += t.split()

i = s.find("const GOLD=")
j = s.find("];", i)
for g in re.findall(r"\['([^']+)'", s[i:j + 2]):
    words.append(g)

seen = []
for w in words:
    w = w.replace("\u200c", "").replace("\u0640", "").strip()
    if w and w not in seen:
        seen.append(w)

os.makedirs("words", exist_ok=True)
base = "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ar&ttsspeed=0.85&q="
bad = []
for w in seen:
    hexid = "-".join("%04X" % ord(c) for c in w)
    out = "words/%s.mp3" % hexid
    if os.path.exists(out) and os.path.getsize(out) > 1200:
        continue
    ok = False
    for attempt in range(3):
        subprocess.run(["curl", "-s", "--max-time", "40", "-A", "Mozilla/5.0", "-o", out, base + urllib.parse.quote(w)], capture_output=True)
        if os.path.exists(out) and os.path.getsize(out) > 1200:
            ok = True
            break
        time.sleep(1)
    if not ok:
        bad.append(w)
    time.sleep(0.1)

print("words:", len(seen), "missing:", bad)
