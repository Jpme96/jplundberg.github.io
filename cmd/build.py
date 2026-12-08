#!/usr/bin/env python3
"""Bundles the dashboard's scripts so each page loads 3 files instead of ~30.

    python3 cmd/build.py          build cmd/dist/*.js and point the pages at them
    python3 cmd/build.py --check  exit 1 if a bundle is out of date (run before committing)
    python3 cmd/build.py --report how many kB each file adds to head.js and tail.js (minified)

The source files stay where they are – edit those, never cmd/dist/.
Which files each page uses, and in which order, is in cmd/scripts.json:
  head  – loaded first on every page (language, lock, features)
  nb    – the Norwegian words, loaded by i18n.js only when the language is Norwegian (dist/nb.js)
  tail  – loaded last on every page (search, quick add, notifications, menu …)
  pages – what each page loads in between
  late  – per page: the page parts of split modules (cmd/split-page.js), run after tail.js
Each file is wrapped so an error in one can't stop the others, like separate files. """
import hashlib, io, json, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
M = json.load(io.open(os.path.join(HERE, 'scripts.json'), encoding='utf-8'))
DIST = os.path.join(HERE, 'dist')
check = '--check' in sys.argv


ESBUILD = None if os.environ.get('NOMINIFY') else next((x for x in [os.environ.get('ESBUILD'), '/opt/npm-tools/node_modules/esbuild/bin/esbuild', shutil.which('esbuild')] if x and os.path.exists(x)), None)


def minify(text):
    """Smaller files load and start faster on a phone. Uses esbuild when it's installed;
    without it the bundles stay readable (and work the same)."""
    if not ESBUILD:
        return text
    r = subprocess.run([ESBUILD, '--minify', '--loader=js', '--charset=utf8', '--legal-comments=none', '--target=es2018'],
                       input=text.encode('utf-8'), capture_output=True)
    if r.returncode:
        sys.stderr.write(r.stderr.decode('utf-8', 'replace')); sys.exit('minify failed')
    return '/* Built by cmd/build.py – edit the source files listed in cmd/scripts.json, not this one. */\n' + r.stdout.decode('utf-8')


# the PDF reading runs in a worker (JP 2026-12-08): cmd/doc-read-worker.js is pdf.js + the DCR part of doc-naming.js (one copy of the
# reading code), and doc-naming.js loads it with its hash as the version (DCRW_V)
_dnp = os.path.join(HERE, 'doc-naming.js'); _dnt = io.open(_dnp, encoding='utf-8').read()
_m = re.search(r'/\* DCR-START.*?\*/\n(.*?)/\* DCR-END \*/', _dnt, re.S)
if not _m: sys.exit('no DCR-START … DCR-END part in cmd/doc-naming.js')
_rw = ('/* Built by cmd/build.py from the DCR part of cmd/doc-naming.js – edit it there, not here. Reads a PDF\'s text and works out the\n'
       '   content check off the page; pdf.js runs in here too (its own worker code is loaded first, so it needs no second worker). */\n'
       "importScripts('vendor/pdf.worker.min.js?v=3.11.174', 'vendor/pdf.min.js?v=3.11.174');\n" + _m.group(1) +
       'var NSK = null;\n'
       'self.onmessage = function (e) {\n'
       '  var m = e.data || {}, buf = m.buf; if (m.nsk) NSK = m.nsk;\n'
       '  var src = function () { return Promise.resolve(new Uint8Array(buf.slice(0))); };\n'
       "  (m.op === 'ocr' ? DocReadCore.ocrPics(self.pdfjsLib, src) : DocReadCore.read(self.pdfjsLib, src, { pn: m.pn, nsk: NSK }))\n"
       '    .then(function (r) { self.postMessage({ id: m.id, r: r }); }, function (er) { self.postMessage({ id: m.id, e: { name: er && er.name, message: er && er.message } }); });\n'
       '};\n')
_rwp = os.path.join(HERE, 'doc-read-worker.js')
_rwo = io.open(_rwp, encoding='utf-8').read() if os.path.exists(_rwp) else None
if _rwo != _rw:
    if check: print('out of date: cmd/doc-read-worker.js')
    else: io.open(_rwp, 'w', encoding='utf-8').write(_rw)
_dnn = re.sub(r"var DCRW_V = '[0-9a-f]*';", "var DCRW_V = '%s';" % hashlib.sha1(_rw.encode('utf-8')).hexdigest()[:10], _dnt)
_rw_stale = check and (_rwo != _rw or _dnn != _dnt)
if _dnn != _dnt:
    if check: print('out of date (version): cmd/doc-naming.js (DCRW_V)')
    else: io.open(_dnp, 'w', encoding='utf-8').write(_dnn)

# doc-control.page.js loads doc-naming.js only where file naming is switched on: its version is that file's hash
_dcp = os.path.join(HERE, 'doc-control.page.js'); _dct = io.open(_dcp, encoding='utf-8').read()
_dcn = re.sub(r"var DCN_V = '[0-9a-f]*';", "var DCN_V = '%s';" % hashlib.sha1(open(os.path.join(HERE, 'doc-naming.js'), 'rb').read()).hexdigest()[:10], _dct)
_dcn_stale = _dcn != _dct and check
if _dcn != _dct:
    if check: print('out of date (version): cmd/doc-control.page.js (DCN_V)')
    else: io.open(_dcp, 'w', encoding='utf-8').write(_dcn)


def bundle(files, late=()):
    out = ['/* Built by cmd/build.py from: ' + ', '.join(list(files) + list(late)) + ' – edit those files, not this one. */']
    for f in files:
        src = io.open(os.path.join(HERE, f), encoding='utf-8').read()
        out.append('/* ===== %s ===== */\ntry {\n%s\n} catch (e) { console.error(%s, e); if (window.__dlog) window.__dlog(e, %s); }' % (f, src.rstrip(), json.dumps(f), json.dumps(f)))
    # a page's own part of a module that is split (cmd/split-page.js): it runs after tail.js (late.js, the last tail file),
    # when the everywhere part it builds on is there
    for f in late:
        src = io.open(os.path.join(HERE, f), encoding='utf-8').read()
        out.append('/* ===== %s (after tail.js) ===== */\n(window.__late = window.__late || []).push(function () {\ntry {\n%s\n} catch (e) { console.error(%s, e); if (window.__dlog) window.__dlog(e, %s); }\n});' % (f, src.rstrip(), json.dumps(f), json.dumps(f)))
    return minify('\n'.join(out) + '\n')


def write(name, text):
    path = os.path.join(DIST, name)
    old = io.open(path, encoding='utf-8').read() if os.path.exists(path) else None
    if old != text:
        if check:
            print('out of date:', name); return None
        os.makedirs(DIST, exist_ok=True)
        io.open(path, 'w', encoding='utf-8').write(text)
    return hashlib.sha1(text.encode('utf-8')).hexdigest()[:10]


# Settings everywhere: the panel's markup is written once in index.html and copied into every other
# page (links made absolute), and its scripts go into every page's bundle – so the avatar opens
# Settings right where you are instead of going to the dashboard first.
HOME = io.open(os.path.join(HERE, 'index.html'), encoding='utf-8').read()
_m = re.search(r'  <!-- Settings -->\n(.*?)\n\n  <!-- scripts: built', HOME, re.S)
if not _m: sys.exit('no <!-- Settings --> block in index.html')
def _abs(m):
    u = m.group(2)
    if re.match(r'(/|#|[a-z]+:|\.\./)', u): return m.group(0)
    return '%s="/cmd/%s"' % (m.group(1), u)
SETTINGS = ('  <!-- settings: copied from index.html by cmd/build.py – edit it there -->\n' +
            re.sub(r'(href|src)="([^"]*)"', _abs, _m.group(1)) + '\n  <!-- /settings -->\n\n')
SET_JS = M.get('settings', [])

if '--report' in sys.argv:
    # how big each file in the shared bundles is once minified (2026-11-19, plan Part 1) – no files are written
    for part in ('head', 'tail'):
        rows = sorted(((len(minify(open(os.path.join(HERE, f), encoding='utf-8').read()).encode('utf-8')) // 1024, f) for f in M[part] if os.path.exists(os.path.join(HERE, f))), reverse=True)
        print('%s.js: %d kB from %d files' % (part, sum(r[0] for r in rows), len(rows)))
        for kb, f in rows: print('  %4d kB  %s' % (kb, f))
    sys.exit(0)

stale = _dcn_stale or _rw_stale
# the avatar maker loads on demand (avatar.js withPage) – its version goes into avatar.js before the bundles (2026-11-20)
_AV = os.path.join(HERE, 'avatar.js'); _av = io.open(_AV, encoding='utf-8').read()
_av2 = re.sub(r"var AVPAGE_V = '[^']*';", "var AVPAGE_V = '%s';" % hashlib.sha1(open(os.path.join(HERE, 'avatar-page.js'), 'rb').read()).hexdigest()[:10], _av)
if _av2 != _av:
    if check: print('out of date (version): cmd/avatar.js'); stale = True
    else: io.open(_AV, 'w', encoding='utf-8').write(_av2)
# the chat loads when it starts (share.js chatInit, 1.2 s after unlock) – built on its own, its version into share.js (2026-11-21)
chat_v = write('chat.js', bundle(['chat.js']))
stale |= chat_v is None
_SH = os.path.join(HERE, 'share.js'); _sh = io.open(_SH, encoding='utf-8').read()
_sh2 = re.sub(r"var CHAT_V = '[^']*'", "var CHAT_V = '%s'" % (chat_v or 'x'), _sh)
if _sh2 != _sh:
    if check: print('out of date (version): cmd/share.js'); stale = True
    else: io.open(_SH, 'w', encoding='utf-8').write(_sh2)
# the life sections' cards load only when one of them is switched on and its page has a slot (life-plus.js) – 2026-11-21
lpp_v = write('life-plus.page.js', bundle(['life-plus.page.js']))
stale |= lpp_v is None
_LP = os.path.join(HERE, 'life-plus.js'); _lp = io.open(_LP, encoding='utf-8').read()
_lp2 = re.sub(r"var LPP_V = '[^']*'", "var LPP_V = '%s'" % (lpp_v or 'x'), _lp)
if _lp2 != _lp:
    if check: print('out of date (version): cmd/life-plus.js'); stale = True
    else: io.open(_LP, 'w', encoding='utf-8').write(_lp2)
# Travel's passport reader and confirmation import load the first time one of their forms opens (trips.js) – 2026-11-22
tiv_v = write('travel-import.js', bundle(['travel/travel-import.js']))
stale |= tiv_v is None
_TR = os.path.join(HERE, 'travel', 'trips.js'); _tr = io.open(_TR, encoding='utf-8').read()
_tr2 = re.sub(r"var TIV_V = '[^']*'", "var TIV_V = '%s'" % (tiv_v or 'x'), _tr)
if _tr2 != _tr:
    if check: print('out of date (version): cmd/travel/trips.js'); stale = True
    else: io.open(_TR, 'w', encoding='utf-8').write(_tr2)
# quick add's extra kinds load the first time the sheet opens (quick.js) – 2026-11-22
qmv_v = write('quick-more.js', bundle(['quick-more.js']))
stale |= qmv_v is None
_QK = os.path.join(HERE, 'quick.js'); _qk = io.open(_QK, encoding='utf-8').read()
_qk2 = re.sub(r"var QMV_V = '[^']*'", "var QMV_V = '%s'" % (qmv_v or 'x'), _qk)
if _qk2 != _qk:
    if check: print('out of date (version): cmd/quick.js'); stale = True
    else: io.open(_QK, 'w', encoding='utf-8').write(_qk2)
nb_v = write('nb.js', bundle(M['nb']))
head_v = write('head.js', bundle(M['head']).replace('__NBV__', nb_v or 'x'))
stale |= nb_v is None
tail_v = write('tail.js', bundle(M['tail']))
stale |= head_v is None or tail_v is None
# ---------- Content-Security-Policy (2026-11-19, plan Part 4) ----------
# GitHub Pages can't send headers, so each page carries the policy as a <meta> tag: only cmd's own scripts (plus the
# hash of each page's inline start-up script and Leaflet for the travel map) may run, and fetches go only to the
# services cmd uses. A new outside service goes into CSP_CONNECT; the csp test opens every page and fails on a block.
CSP_CONNECT = ['https://api.entur.io', 'https://api.open-meteo.com', 'https://geocoding-api.open-meteo.com', 'https://archive-api.open-meteo.com',
               'https://api.frankfurter.app', 'https://nominatim.openstreetmap.org', 'https://api.github.com', 'https://raw.githubusercontent.com',
               'https://www.hvakosterstrommen.no', 'https://data.norges-bank.no', 'https://cdn.jsdelivr.net', 'https://work.jplundberg.com']
def csp(html):
    import base64
    hashes = ["'sha256-%s'" % base64.b64encode(hashlib.sha256(m.encode('utf-8')).digest()).decode() for m in re.findall(r'<script>(.*?)</script>', html, re.S)]
    pol = ("default-src 'self'; script-src 'self' %s https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; "
           "img-src 'self' data: blob: https://server.arcgisonline.com https://cdnjs.cloudflare.com; font-src 'self' data:; connect-src 'self' blob: data: %s; worker-src 'self' blob:; "
           "frame-src 'self' blob:; media-src 'self' blob: data:; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'") % (' '.join(hashes), ' '.join(CSP_CONNECT))
    tag = '<meta http-equiv="Content-Security-Policy" content="%s">' % pol
    if '<meta http-equiv="Content-Security-Policy"' in html:
        return re.sub(r'<meta http-equiv="Content-Security-Policy" content="[^"]*">', lambda m: tag, html, count=1)
    return html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n  ' + tag, 1)

# Documentation is built on its own and loaded by doc-loader.js when it's needed (2026-11-20): its version goes into
# doc-loader.js before the page bundles take it
dcp_v = write('doc-control.js', bundle(['doc-control.page.js']))
stale |= dcp_v is None
_DL = os.path.join(HERE, 'doc-loader.js'); _dl = io.open(_DL, encoding='utf-8').read()
_dl2 = re.sub(r"var DCP_V = '[^']*';", "var DCP_V = '%s';" % (dcp_v or 'x'), _dl)
if _dl2 != _dl:
    if check: print('out of date (version): cmd/doc-loader.js'); stale = True
    else: io.open(_DL, 'w', encoding='utf-8').write(_dl2)
for page, files in M['pages'].items():
    name = 'page-' + (os.path.dirname(page) or 'home') + '.js'
    if os.path.dirname(page): files = files + [f for f in SET_JS if f not in files]
    v = write(name, bundle(files, M.get('late', {}).get(page, [])))
    if v is None: stale = True; continue
    html_path = os.path.join(HERE, page)
    html = io.open(html_path, encoding='utf-8').read()
    pre = '../' if os.path.dirname(page) else ''
    block = ('  <!-- scripts: built by cmd/build.py from cmd/scripts.json -->\n'
             '  <script src="%sdist/head.js?v=%s"></script>\n'
             '  <script src="%sdist/%s?v=%s"></script>\n'
             '  <script src="%sdist/tail.js?v=%s"></script>\n'
             '  <!-- /scripts -->\n') % (pre, head_v, pre, name, v, pre, tail_v)
    new = re.sub(r'  <!-- scripts: built by cmd/build\.py[^\n]*-->\n(?:.*\n)*?  <!-- /scripts -->\n', lambda m: block, html)
    if os.path.dirname(page):
        new = re.sub(r'  <!-- settings: copied.*?<!-- /settings -->\n\n', '', new, flags=re.S)
        new = new.replace('  <!-- scripts: built by cmd/build.py', SETTINGS + '  <!-- scripts: built by cmd/build.py', 1)
    new = csp(new)
    if new == html and '<!-- scripts:' not in html:
        print('no script block in', page); stale = True; continue
    if new != html:
        if check: print('out of date:', page); stale = True
        else: io.open(html_path, 'w', encoding='utf-8').write(new)

# ---------- version numbers, stamped from the file contents (no hand bumps) ----------
# Every local file a page loads with "?v=" gets the first 10 characters of its content's hash, the service worker's
# CACHE name is the hash of everything under cmd/, and the shared app's APPV counts up by one whenever its files change.
ROOT = os.path.dirname(HERE)
def _h(data): return hashlib.sha1(data).hexdigest()[:10]
def _local(html_path, url):
    u = url.split('#')[0]
    if re.match(r'[a-z]+:', u) or u.startswith('//'): return None
    p = os.path.join(ROOT, u.lstrip('/')) if u.startswith('/') else os.path.normpath(os.path.join(os.path.dirname(html_path), u))
    return p if os.path.isfile(p) else None
def _save(path, old, new):
    global stale
    if new == old: return
    if check: print('out of date (version):', os.path.relpath(path, ROOT)); stale = True
    else: io.open(path, 'w', encoding='utf-8').write(new)
HTML = []
for d, _, fs in os.walk(HERE):
    if os.sep + 'dist' in d or os.sep + 'node_modules' in d: continue
    HTML += [os.path.join(d, f) for f in fs if f.endswith('.html')]
HTML.append(os.path.join(ROOT, 'upload', 'index.html'))   # the contractors' upload page (2026-11-15: a cached old page sent files at once)
for hp in sorted(HTML):
    html = io.open(hp, encoding='utf-8').read()
    def _stamp(m):
        if m.group(2).endswith('home/app.js'): return m.group(0)     # the shared app keeps its counting number (below)
        f = _local(hp, m.group(2))
        return m.group(0) if not f else '%s="%s?v=%s"' % (m.group(1), m.group(2), _h(open(f, 'rb').read()))
    new = re.sub(r'(src|href)="([^"?]+)\?v=[^"]*"', _stamp, html)
    if hp.endswith(os.path.join('upload', 'index.html')) or hp.endswith(os.path.join('cmd', 'home', 'index.html')): new = csp(new)   # the upload page and the shared app carry the policy too (2026-11-20)
    _save(hp, html, new)
# the shared app: its version goes up by one when any of its files change (it compares numbers to know "newer")
HV = os.path.join(HERE, 'home', 'version.json'); APPJS = os.path.join(HERE, 'home', 'app.js'); HIDX = os.path.join(HERE, 'home', 'index.html')
hv = json.load(io.open(HV)) if os.path.exists(HV) else None
appjs = io.open(APPJS, encoding='utf-8').read(); hidx = io.open(HIDX, encoding='utf-8').read()
cur = int(re.search(r'var APPV = (\d+);', appjs).group(1))
parts = [re.sub(r'var APPV = \d+;', '', appjs), re.sub(r'home/app\.js\?v=\d+', '', hidx)]
for f in ['home/app.css', 'avatar.js', 'avatar-25d.js', 'scene25.js', 'scene-couple.js', 'avatar-page.js', 'share-core.js', 'together.js', 'chat.js']: parts.append(io.open(os.path.join(HERE, f), encoding='utf-8').read())
hh = _h('\n'.join(parts).encode('utf-8'))
if not hv: hv = {'n': cur, 'hash': hh}
n = hv['n'] + (1 if hv['hash'] != hh else 0)
_save(APPJS, appjs, re.sub(r'var APPV = \d+;', 'var APPV = %d;' % n, appjs))
_save(HIDX, hidx, re.sub(r'home/app\.js\?v=\d+', 'home/app.js?v=%d' % n, hidx))
newhv = json.dumps({'n': n, 'hash': hh}) + '\n'
_save(HV, io.open(HV, encoding='utf-8').read() if os.path.exists(HV) else '', newhv)
# the service worker's cache name: changes whenever anything under cmd/ changes, so every device picks up the new version
SW = os.path.join(HERE, 'sw.js'); sw = io.open(SW, encoding='utf-8').read(); acc = hashlib.sha1()
for d, ds, fs in os.walk(HERE):
    ds.sort()                                   # the same order on every machine (GitHub's disk lists folders differently)
    if os.sep + 'node_modules' in d: continue
    for f in sorted(fs):
        fp = os.path.join(d, f)
        if fp == SW or f.endswith(('.md', '.py')): continue
        acc.update(os.path.relpath(fp, HERE).replace(os.sep, '/').encode()); acc.update(open(fp, 'rb').read())
_save(SW, sw, re.sub(r"var CACHE = '[^']*';", "var CACHE = 'cmd-v%s';" % acc.hexdigest()[:10], sw))

# Team (work.jplundberg.com) runs the same Document control: its copies are made from these files (_team/build.py)
_tb = subprocess.run([sys.executable, os.path.join(HERE, '..', '_team', 'build.py')] + (['--check'] if check else []), capture_output=True, text=True)
if _tb.returncode:
    print(_tb.stdout.strip() or _tb.stderr.strip()); stale = True
    if not check: sys.exit('the Team copy failed')

if check:
    print('bundles or versions are out of date – run python3 cmd/build.py' if stale else 'bundles and versions are up to date')
    sys.exit(1 if stale else 0)
print('built', 2 + len(M['pages']), 'bundles, stamped versions')
