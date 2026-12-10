import asyncio, io, os, re, sys

try:
    import edge_tts
except Exception:
    print("edge-tts is not available, keeping the current voices")
    sys.exit(0)

VOICE = "ar-SA-HamedNeural"
RATE = "-15%"

letters = "ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي أ إ آ ة ى ؤ ئ".split()
fatha, kasra, damma, sukun = "\u064E", "\u0650", "\u064F", "\u0652"
shadda = "\u0651"
t1, t2, t3 = "\u064B", "\u064C", "\u064D"
marks = ["", fatha, kasra, damma, sukun, t1, t2, t3,
         shadda, shadda + fatha, shadda + kasra, shadda + damma,
         shadda + t1, shadda + t2, shadda + t3]


def hid(s):
    return "-".join("%04X" % ord(c) for c in s)


def targets():
    out = []
    for L in letters:
        for h in marks:
            out.append(("letters/%s.mp3" % hid(L + h), L + h))
    p = "kids.html"
    if os.path.exists(p):
        s = io.open(p, encoding="utf-8").read()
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
        for w in seen:
            out.append(("words/%s.mp3" % hid(w), w))
    return out


async def probe():
    try:
        c = edge_tts.Communicate("بَ", VOICE, rate=RATE)
        data = b""
        async for chunk in c.stream():
            if chunk["type"] == "audio":
                data += chunk["data"]
        return len(data) > 1200
    except Exception as e:
        print("probe failed:", e)
        return False


async def make(path, text):
    try:
        c = edge_tts.Communicate(text, VOICE, rate=RATE)
        await c.save(path)
        return os.path.exists(path) and os.path.getsize(path) > 1200
    except Exception:
        return False


async def main():
    if not await probe():
        print("male voice not reachable, keeping the current voices")
        return
    items = targets()
    os.makedirs("letters", exist_ok=True)
    os.makedirs("words", exist_ok=True)
    bad = 0
    sem = asyncio.Semaphore(6)

    async def job(path, text):
        nonlocal bad
        async with sem:
            ok = await make(path, text)
            if not ok:
                bad += 1

    await asyncio.gather(*[job(p, t) for p, t in items])
    print("done:", len(items), "files, failed:", bad)


asyncio.run(main())
