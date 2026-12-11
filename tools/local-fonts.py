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
    with open(os.path.join(OUT, 'fonts.css'), 'w', encoding='utf-8') as f:
        f.write(css)
    print('fonts: %d files' % len([f for f in os.listdir(OUT) if f.endswith('.woff2')]))


if __name__ == '__main__':
    main()
