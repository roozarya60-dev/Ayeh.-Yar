import os, subprocess, time, urllib.parse

letters = "ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي أ إ آ ة ى ؤ ئ".split()
fatha = "\u064E"
kasra = "\u0650"
damma = "\u064F"
sukun = "\u0652"
shadda = "\u0651"
t1 = "\u064B"
t2 = "\u064C"
t3 = "\u064D"

marks = ["", fatha, kasra, damma, sukun, t1, t2, t3,
         shadda, shadda + fatha, shadda + kasra, shadda + damma,
         shadda + t1, shadda + t2, shadda + t3]

# a lone letter is read as its sound (b + fatha = "ba"), not as its name like "lam"
spoken = {"ا": "آ", "أ": "أَ", "إ": "إِ", "آ": "آ", "ء": "أَ", "ة": "ةَ", "ى": "ىَ", "ؤ": "ؤَ", "ئ": "ئَ"}

def text_for(L, h):
    if h:
        return L + h
    return spoken.get(L, L + fatha)

base = "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ar&ttsspeed=0.85&q="
os.makedirs("letters", exist_ok=True)
bad = []
for L in letters:
    for h in marks:
        s = text_for(L, h)
        hexid = "-".join("%04X" % ord(c) for c in (L + h))
        out = "letters/%s.mp3" % hexid
        ok = False
        for attempt in range(4):
            subprocess.run(["curl", "-s", "--max-time", "40", "-A", "Mozilla/5.0", "-o", out, base + urllib.parse.quote(s)], capture_output=True)
            if os.path.exists(out) and os.path.getsize(out) > 1200:
                ok = True
                break
            time.sleep(1)
        if not ok:
            bad.append(s)
        time.sleep(0.08)
print("missing:", bad)
print("files:", len(os.listdir("letters")))
