import io

OLD = "S.onended=()=>{k(null),j(null)}"
NEW = ("S.onended=()=>{let _ayNext=Array.isArray(o)?o.findIndex(_ayItem=>_ayItem.numberInSurah===E.numberInSurah):-1;"
       "_ayNext>=0&&o[_ayNext+1]?zt(o[_ayNext+1]):(k(null),j(null))}")

css = io.open('.deploy/theme-v3.css', encoding='utf-8').read()
cur = io.open('refresh.css', encoding='utf-8').read()
if 'ay-aurora' not in cur:
    io.open('refresh.css', 'w', encoding='utf-8').write(cur.rstrip() + '\n\n' + css.lstrip())
    print('css appended')
else:
    print('css already there')

js = io.open('app.js', encoding='utf-8').read()
if '_ayNext' not in js:
    n = js.count(OLD)
    if n != 1:
        raise SystemExit('app.js pattern count: ' + str(n))
    io.open('app.js', 'w', encoding='utf-8').write(js.replace(OLD, NEW))
    print('js patched')
else:
    print('js already patched')
