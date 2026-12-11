"""ذخیره‌ی فونت‌های Vazirmatn و Amiri در پوشه fonts تا صفحه آفلاین هم درست دیده شود.

اجرا: python3 tools/local-fonts.py
"""
import os
import re
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'fonts')
CSS_URL = ('https://fonts.googleapis.com/css2?'
           'family=Vazirmatn:wght@500;800&family=Amiri:wght@400;700&display=swap')
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
                    '(KHTML, like Gecko) Chrome/120.0 Safari/537.36'}


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read()


FALLBACK = {
    'vazirmatn-arabic.woff2': 'https://cdn.jsdelivr.net/npm/@fontsource/vazirmatn@5.2.5/files/vazirmatn-arabic-500-normal.woff2',
    'vazirmatn-arabic-800.woff2': 'https://cdn.jsdelivr.net/npm/@fontsource/vazirmatn@5.2.5/files/vazirmatn-arabic-800-normal.woff2',
    'vazirmatn-latin.woff2': 'https://cdn.jsdelivr.net/npm/@fontsource/vazirmatn@5.2.5/files/vazirmatn-latin-500-normal.woff2',
    'vazirmatn-latin-800.woff2': 'https://cdn.jsdelivr.net/npm/@fontsource/vazirmatn@5.2.5/files/vazirmatn-latin-800-normal.woff2',
}
AR = 'U+0600-06FF, U+0750-077F, U+FB50-FDFF, U+FE70-FEFC, U+200C-200E'
LAT = 'U+0000-00FF, U+2000-206F, U+20AC'


def vazirmatn():
    """اگر گوگل فونت وزیرمتن را نداد، نسخه‌ی ثابت را از jsdelivr می‌گیریم."""
    faces = []
    for name, url in FALLBACK.items():
        path = os.path.join(OUT, name)
        if not (os.path.exists(path) and os.path.getsize(path) > 1000):
            with open(path, 'wb') as f:
                f.write(get(url))
        weight = '800' if name.endswith('-800.woff2') else '500'
        ur = AR if 'arabic' in name else LAT
        faces.append("@font-face {\n  font-family: 'Vazirmatn';\n  font-style: normal;\n"
                     "  font-weight: %s;\n  font-display: swap;\n"
                     "  src: url(./%s) format('woff2');\n  unicode-range: %s;\n}\n" % (weight, name, ur))
    return "\n".join(faces)


def main():
    os.makedirs(OUT, exist_ok=True)
    css = get(CSS_URL).decode()
    urls = sorted(set(re.findall(r'https://fonts\.gstatic\.com/[^)]*\.woff2', css)))
    if not urls:
        raise SystemExit('no woff2 url in google css')
    parts = re.split(r'/\*\s*([a-z-]+)\s*\*/', css)
    renamed = {}
    seen = {}
    for i in range(1, len(parts), 2):
        u0 = re.search(r'https://fonts\.gstatic\.com/[^)]*\.woff2', parts[i + 1])
        if u0:
            seen[u0.group(0)] = seen.get(u0.group(0), 0) + 1
    for i in range(1, len(parts), 2):
        subset, body = parts[i], parts[i + 1]
        fam = re.search(r"font-family:\s*'([^']+)'", body).group(1).lower()
        w = re.search(r'font-weight:\s*(\d+)', body).group(1)
        u = re.search(r'https://fonts\.gstatic\.com/[^)]*\.woff2', body)
        if u:
            shared = seen.get(u.group(0), 1) > 1
            renamed[u.group(0)] = ('%s-%s.woff2' % (fam, subset)) if shared else ('%s-%s-%s.woff2' % (fam, w, subset))
    for u in urls:
        name = renamed.get(u) or re.sub(r'[^a-z0-9.-]', '', u.rsplit('/', 2)[-2] + '-' + u.rsplit('/', 1)[-1]).lower()
        path = os.path.join(OUT, name)
        if os.path.exists(path) and os.path.getsize(path) > 1000:
            css = css.replace(u, './' + name)
            continue
        with open(path, 'wb') as f:
            f.write(get(u))
        css = css.replace(u, './' + name)
    if 'vazirmatn' not in css.lower():
        css = css.rstrip() + '\n\n' + vazirmatn()
    with open(os.path.join(OUT, 'fonts.css'), 'w', encoding='utf-8') as f:
        f.write(css)
    print('fonts: %d files' % len([f for f in os.listdir(OUT) if f.endswith('.woff2')]))


if __name__ == '__main__':
    main()
