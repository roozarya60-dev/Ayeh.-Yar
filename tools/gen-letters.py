import os, subprocess, time, urllib.parse

# run 2 - letters for kids section
letters = "ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي أ إ آ ة ى ؤ ئ".split()
harakat = ["", "\u064E", "\u0650", "\u064F", "\u0652"]
base = "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ar&ttsspeed=0.85&q="
os.makedirs("letters", exist_ok=True)
bad = []
for L in letters:
    for h in harakat:
        s = L + h
        hexid = "-".join("%04X" % ord(c) for c in s)
        out = "letters/%s.mp3" % hexid
        if os.path.exists(out) and os.path.getsize(out) > 1200:
            continue
        ok = False
        for attempt in range(3):
            subprocess.run(["curl", "-s", "--max-time", "40", "-A", "Mozilla/5.0", "-o", out, base + urllib.parse.quote(s)], capture_output=True)
            if os.path.exists(out) and os.path.getsize(out) > 1200:
                ok = True
                break
            time.sleep(1)
        if not ok:
            bad.append(s)
        time.sleep(0.1)
print("missing:", bad)
print("files:", len(os.listdir("letters")))
