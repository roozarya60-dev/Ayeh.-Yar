"""ساخت کلیپ واقعی هر حرف از تلاوت قاری برای letters/qari.

هر کلید جدول LTAB در ay-say.js یک برش دارد: [کد آیه-کلمه, شروع, طول].
این اسکریپت همان کلیپ‌ها را از https://audio.qurancdn.com/wbw/<code>.mp3 می‌سازد.
نام فایل: letters/qari/<حرف>_<حرکت>.mp3 ، مثل 0628_0650.mp3

اجرا: python3 tools/build-letter-clips.py
اگر ffmpeg/ffprobe در PATH نبود، مسیرشان را با FFMPEG و FFPROBE بدهید.
"""
import json
import os
import re
import subprocess
import sys
import time
import urllib.request
from array import array

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'letters', 'qari')
TMP = os.path.join('/tmp', 'wbw')
CDN = 'https://audio.qurancdn.com/wbw/'
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')
FFPROBE = os.environ.get('FFPROBE', 'ffprobe')
MIN_LEN = 0.12
QUIET = -34.0


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, **kw)


def duration(path):
    r = run([FFPROBE, '-v', 'error', '-show_entries', 'format=duration',
             '-of', 'csv=p=0', path])
    try:
        return float(r.stdout.decode().strip())
    except ValueError:
        return 0.0


def mean_volume(path):
    r = run([FFMPEG, '-v', 'info', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'])
    m = re.search(r'mean_volume: (-?[0-9.]+) dB', r.stderr.decode('utf-8', 'replace'))
    return float(m.group(1)) if m else -99.0


def load_ltab():
    src = open(os.path.join(ROOT, 'ay-say.js'), encoding='utf-8').read()
    m = re.search(r'var LTAB = (\{.*?\});', src, re.S)
    if not m:
        sys.exit('LTAB not found in ay-say.js')
    return json.loads(m.group(1))


def download(code, tries=4):
    path = os.path.join(TMP, code + '.mp3')
    if os.path.exists(path) and os.path.getsize(path) > 2000:
        return path
    for _ in range(tries):
        try:
            req = urllib.request.Request(CDN + code + '.mp3', headers={'User-Agent': 'Mozilla/5.0'})
            data = urllib.request.urlopen(req, timeout=40).read()
            if len(data) > 2000:
                with open(path, 'wb') as f:
                    f.write(data)
                return path
        except Exception:
            pass
        time.sleep(1)
    return None


def pcm(path):
    r = run([FFMPEG, '-v', 'error', '-i', path, '-f', 's16le', '-ac', '1', '-ar', '8000', '-'])
    d = array('h')
    d.frombytes(r.stdout[:len(r.stdout) // 2 * 2])
    return d, 8000


def loudest_start(path, length):
    """شروع پنجره‌ای که بلندترین صدا را دارد (برای برش‌هایی که در سکوت افتاده‌اند)."""
    d, sr = pcm(path)
    w = max(1, int(length * sr))
    if not d or w >= len(d):
        return 0.0
    best, bi, step = -1, 0, max(1, int(sr * 0.02))
    for i in range(0, len(d) - w, step):
        s = 0
        for j in range(i, i + w, 4):
            v = d[j]
            s += v * v
        if s > best:
            best, bi = s, i
    return bi / float(sr)


def cut(src, start, length, out):
    fade = max(0.0, length - 0.03)
    run([FFMPEG, '-y', '-v', 'error', '-ss', '%.3f' % start, '-t', '%.3f' % length,
         '-i', src, '-ac', '1', '-ar', '44100', '-b:a', '64k',
         '-af', 'afade=t=in:st=0:d=0.008,afade=t=out:st=%.3f:d=0.03' % fade, out])


def main():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(TMP, exist_ok=True)
    ltab = load_ltab()
    keys = list(ltab.keys())
    codes = sorted({ltab[k][0] for k in keys})
    print('keys %d, sources %d' % (len(keys), len(codes)))

    durs = {}
    missing = []
    for n, code in enumerate(codes, 1):
        f = download(code)
        if f:
            durs[code] = duration(f)
        else:
            missing.append(code)
        if n % 20 == 0:
            print('download %d/%d' % (n, len(codes)))
    if missing:
        print('missing sources: %s' % missing)

    made, bad, fixed = 0, [], 0
    for k in keys:
        code, st, ln = ltab[k]
        src = os.path.join(TMP, code + '.mp3')
        total = durs.get(code, 0)
        if not total:
            bad.append(k + ' NO_SRC')
            continue
        start = min(st, max(0.0, total - 0.15))
        length = min(ln, max(MIN_LEN, total - start))
        if start + length > total:
            length = max(MIN_LEN, total - start)
        out = os.path.join(OUT, k.replace('|', '_') + '.mp3')
        cut(src, start, length, out)
        if duration(out) <= MIN_LEN:
            bad.append(k + ' SHORT')
            continue
        if mean_volume(out) < QUIET:
            length = max(length, 0.3)
            cut(src, loudest_start(src, length), length, out)
            fixed += 1
            if duration(out) <= MIN_LEN or mean_volume(out) < QUIET:
                bad.append(k + ' QUIET')
                continue
        made += 1

    idx = [('./letters/qari/%s.mp3' % k.replace('|', '_')) for k in keys
           if os.path.exists(os.path.join(OUT, k.replace('|', '_') + '.mp3'))]
    with open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8') as f:
        json.dump(idx, f, separators=(',', ':'))

    print('clips %d, re-cut from loudest window %d, problems %d' % (made, fixed, len(bad)))
    if bad:
        print(bad[:20])
    if made < len(keys) * 0.95:
        sys.exit('too many clips missing')


if __name__ == '__main__':
    main()
