"""ساخت فایل‌های صوتی حرف با نام خوانا در audio/letters.

منبع: کلیپ‌های واقعی قاری در letters/qari با نام HEX (مثل 0628_064E.mp3 = بَ).
خروجی: audio/letters/ba_fatha.mp3 و مانند آن، تا kids.html با نام خوانا صدا پخش کند.

اجرا: python3 tools/name-letter-clips.py
"""
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'letters', 'qari')
OUT = os.path.join(ROOT, 'audio', 'letters')
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')

LETTERS = [
    ('alif', '\u0627'), ('hamza', '\u0621'), ('ba', '\u0628'), ('ta', '\u062A'),
    ('tha', '\u062B'), ('jim', '\u062C'), ('ha', '\u062D'), ('kha', '\u062E'),
    ('dal', '\u062F'), ('dhal', '\u0630'), ('ra', '\u0631'), ('zay', '\u0632'),
    ('sin', '\u0633'), ('shin', '\u0634'), ('sad', '\u0635'), ('dad', '\u0636'),
    ('ta2', '\u0637'), ('za', '\u0638'), ('ayn', '\u0639'), ('ghayn', '\u063A'),
    ('fa', '\u0641'), ('qaf', '\u0642'), ('kaf', '\u0643'), ('lam', '\u0644'),
    ('mim', '\u0645'), ('nun', '\u0646'), ('ha2', '\u0647'), ('waw', '\u0648'),
    ('ya', '\u064A'), ('ta_marbuta', '\u0629'),
]
HARAKAT = [
    ('fatha', '\u064E'), ('kasra', '\u0650'), ('damma', '\u064F'),
    ('sukun', '\u0652'), ('shadda', '\u0651'), ('fathatan', '\u064B'),
    ('dammatan', '\u064C'), ('kasratan', '\u064D'),
]
HX = lambda c: '%04X' % ord(c)
SHORT = ['fatha', 'kasra', 'damma', 'fathatan', 'dammatan', 'kasratan']


def src(hexlist):
    return os.path.join(SRC, '_'.join(hexlist) + '.mp3')


def concat(parts, dst):
    parts = [p for p in parts if p and os.path.exists(p)]
    if len(parts) < 2:
        return False
    if not shutil.which(FFMPEG):
        with open(dst, 'wb') as out:
            for p in parts:
                with open(p, 'rb') as f:
                    out.write(f.read())
        return os.path.getsize(dst) > 500
    listfile = dst + '.txt'
    with open(listfile, 'w', encoding='utf-8') as f:
        for p in parts:
            f.write("file '%s'\n" % p)
    r = subprocess.run([FFMPEG, '-y', '-v', 'error', '-f', 'concat', '-safe', '0',
                        '-i', listfile, '-ac', '1', '-ar', '44100', '-b:a', '64k', dst],
                       capture_output=True)
    os.remove(listfile)
    if r.returncode == 0 and os.path.exists(dst) and os.path.getsize(dst) > 500:
        return True
    with open(dst, 'wb') as out:
        for p in parts:
            with open(p, 'rb') as f:
                out.write(f.read())
    return os.path.getsize(dst) > 500


def main():
    if not os.path.isdir(SRC):
        sys.exit('letters/qari not found')
    os.makedirs(OUT, exist_ok=True)
    copied = joined = 0
    missing = []
    chars = dict(HARAKAT)

    jobs = []
    for lname, lch in LETTERS:
        jobs.append((lname, [HX(lch), HX(chars['fatha'])]))
        for hname, hch in HARAKAT:
            jobs.append(('%s_%s' % (lname, hname), [HX(lch), HX(hch)]))

    for name, hx in jobs:
        s = src(hx)
        if os.path.exists(s):
            shutil.copyfile(s, os.path.join(OUT, name + '.mp3'))
            copied += 1
        else:
            missing.append(name)

    hchars = chars
    for lname, lch in LETTERS:
        for hname in SHORT:
            dst = os.path.join(OUT, '%s_shadda_%s.mp3' % (lname, hname))
            if os.path.exists(dst):
                continue
            parts = [src([HX(lch), HX(hchars['shadda'])]), src([HX(lch), HX(hchars[hname])])]
            if concat(parts, dst):
                joined += 1
            else:
                missing.append('%s_shadda_%s' % (lname, hname))

    files = sorted(f for f in os.listdir(OUT) if f.endswith('.mp3'))
    import json
    with open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8') as f:
        json.dump(['./audio/letters/%s' % f for f in files], f, separators=(',', ':'))

    total = copied + joined
    print('audio/letters: %d files (%d from reciter clips, %d joined)' % (total, copied, joined))
    if missing:
        print('no source (%d): %s' % (len(missing), ', '.join(missing[:12])))
    if total < 100:
        sys.exit('too few letter clips')


if __name__ == '__main__':
    main()
