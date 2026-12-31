"""Puts src/, fonts/ and net.json together.
python3 build.py              -> index.html, the copy that runs from this site
python3 build.py claude OUT   -> OUT, the copy for the claude.ai artifact"""
import base64, os, re, sys
R = os.path.dirname(os.path.abspath(__file__)) + '/'
rd = lambda p: open(R + p, encoding='utf-8').read()
web = len(sys.argv) < 2
h = rd('src/shell.html')
f = ''
for n, fam, w in (('vollkorn-sc-latin-900', 'Vollkorn SC', '900'), ('barlow-semi-condensed-latin-500', 'Barlow Semi Condensed', '500'), ('barlow-semi-condensed-latin-700', 'Barlow Semi Condensed', '600 700')):
    d = base64.b64encode(open(R + 'fonts/%s-normal.woff2' % n, 'rb').read()).decode()
    f += "@font-face{font-family:'%s';font-weight:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2')}\n" % (fam, w, d)
h = h.replace('/*FONTS*/', f).replace('/*CSS*/', rd('src/style.css')).replace('/*NET*/', rd('net.json'))
for k in ('engine', 'units', 'ai', 'campaign', 'art', 'ui'):
    h = h.replace('/*%s*/' % k, rd('src/%s.js' % k).replace('</script', '<\\/script'))
if web:
    h = re.sub(r'<meta name="claude:search"[^>]*>\n', '', h)
    h = h.replace('</title>', '</title>\n<link rel="manifest" href="../manifest.webmanifest">\n<link rel="icon" href="../icon-192.png">\n<link rel="apple-touch-icon" href="../icon-180.png">', 1)
    h = h.replace('<body>', """<body>
<script>window.ANTE_HOME = ['Brickfall', '../'];
if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});</script>""", 1)
open(R + 'index.html' if web else sys.argv[2], 'w', encoding='utf-8').write(h)
