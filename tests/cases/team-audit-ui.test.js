/* Team fixes from the full audit (JP 2026-11-29 "fix all the points"): a start asks only for what changed, the project page on a phone
   (the name over the whole width, buttons a finger can hit), "Approve" says what it does, the top bar inside a project on a PC, opening a
   project with the New project form open, no stray "·", lined-up buttons in Delivery. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 450, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tau-'));
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const pg = await b.newPage(); await pg.setViewport({ width: 1280, height: 800 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  const asks = []; pg.on('request', r => { const u = r.url(); if (/\/api\/recs\?since=/.test(u)) asks.push(u.split('since=')[1]); });
  await pg.setCookie({ name: 'who', value: 'owner%40x.no', domain: 'localhost', path: '/' });
  await pg.evaluateOnNewDocument(() => { localStorage.setItem('team.lang', 'en'); });
  await pg.goto(T); await pg.waitForSelector('form[data-form=setup]');
  await pg.type('input[name=name]', 'JP'); await pg.type('input[name=pass]', 'owner-pass-1'); await pg.type('input[name=pass2]', 'owner-pass-1');
  await pg.click('button[type=submit]'); await until(pg, () => !!document.querySelector('.t-tabs'), 20000);
  const proj = path.join(tmp, 'p.json'); fs.writeFileSync(proj, JSON.stringify({ team: 'dctl', p: { name: 'Madeup school renovation with a long name', no: '7', lines: [{ id: 'a1', code: '320', name: 'Pipes', st: 'missing' }, { id: 'a2', code: '360', name: 'Air', st: 'missing', t: 'DV' }] } }));
  await pg.goto(T + '#docs'); await pg.waitForSelector('[data-act=settings]'); await pg.evaluate(() => document.querySelector('[data-act=settings]').click());
  await pg.waitForSelector('[data-settab=team]'); await pg.evaluate(() => document.querySelector('[data-settab=team]').click()); await sl(500);
  await (await pg.$('input[data-dcimport]')).uploadFile(proj); await sl(2500);

  /* a start asks only for what changed since the saved copy */
  await sl(16500);   /* the next sync (every 15 s) saves the copy with the import in it */
  asks.length = 0; await pg.goto(T + '#docs'); await pg.reload(); await until(pg, () => !!document.querySelector('[data-dcopen]'), 15000); await sl(1200);
  check(asks.length && !asks.includes('0'), 'a start with a saved copy asks only for what changed ' + JSON.stringify(asks));
  check(await pg.evaluate(() => /Madeup school/.test(document.body.innerText)), '… and still shows everything');

  /* New project form open, then a project: it opens – also with a click that never moves the focus */
  await pg.evaluate(() => document.querySelector('[data-dcnew]').click()); await sl(600);
  await pg.evaluate(() => { const i = document.querySelector('.dc-pform input'); if (i) i.focus(); document.querySelector('[data-dcopen]').click(); }); await sl(1200);
  check(await pg.evaluate(() => document.querySelectorAll('.dc-fsteps [data-dctab]').length === 5), 'a project opens even with the New project form open');

  /* Team's own files carry the release, so the first load after a release never runs yesterday's Documentation from a cache (2026-11-29) */
  check(await pg.evaluate(() => [...document.scripts].some(x => /\/dc\/doc-control\.js\?v=[0-9a-f]{6,}/.test(x.src)) && [...document.querySelectorAll('link[rel=stylesheet]')].some(x => /\/dc\/dc\.css\?v=/.test(x.href))), 'Documentation\'s files are loaded with this release\'s version');
  /* PC: the top bar stays inside a project */
  check(await pg.evaluate(() => { const s = document.querySelector('[data-act=settings]'); return !!s && s.getBoundingClientRect().width > 0; }), 'on a PC, Settings and Search are there inside a project');

  /* deliver files: one linked to a line without a type, one loose */
  await pg.evaluate(() => document.querySelector('.dc-fsteps [data-dctab="lev"]').click()); await sl(600);
  await pg.evaluate(() => { const dt = new DataTransfer(); ['320 Madeup pipe sheet.pdf', 'Madeup loose thing.pdf'].forEach(nm => dt.items.add(new File(['%PDF made up ' + nm], nm, { type: 'application/pdf' }))); const i = document.querySelector('input[data-dcfiles]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); });
  await sl(3500); await pg.keyboard.press('Escape'); await sl(500);
  await pg.evaluate(() => { const x = document.querySelector('.dx-tov [data-dxx], .dcn-ov [data-dcnclose], .dcn-ov .icon-btn'); if (x) x.click(); }); await sl(500);
  const to = await pg.evaluate(() => [...document.querySelectorAll('.dc-to')].map(e => e.textContent.trim()));
  check(to.length && to.every(t => !/·\s*$/.test(t)), 'no stray "·" when a line has no type ' + JSON.stringify(to));
  const cols = await pg.evaluate(() => [...document.querySelectorAll('.dc-frow [data-dcfdel]')].map(e => Math.round(e.getBoundingClientRect().left)));
  check(cols.length >= 2 && new Set(cols).size === 1, 'the buttons in Delivery line up from row to row ' + JSON.stringify(cols));
  await pg.evaluate(() => document.querySelector('.dc-fsteps [data-dctab="cmp"]').click()); await sl(800);
  const qb = await pg.evaluate(() => [...document.querySelectorAll('[data-dcst$=":ok"]')].map(e => e.textContent.trim()));
  check(qb.length && qb.every(t => t === 'Approve'), 'the button beside "Received – to check" says what it does: Approve ' + JSON.stringify(qb));

  /* phone: the name over the whole width, every button in the steps at least 44 px */
  await pg.setViewport({ width: 393, height: 852, isMobile: true, hasTouch: true }); await sl(800);
  await pg.evaluate(() => document.querySelector('.dc-fsteps [data-dctab="krav"]').click()); await sl(800);
  const ph = await pg.evaluate(() => { const h = document.querySelector('.fdv-title h2'), z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
    const reach = e => { const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'); return (r.height + (a.content !== 'none' && a.position === 'absolute' ? -2 * parseFloat(a.top) : 0)) * z; };   /* a chip reaches past its edge with ::after */
    const small = [...document.querySelectorAll('.dc-flow button, .dc-flow .text-btn')].filter(e => e.offsetParent && !e.closest('.dc-fsteps') && !e.matches('.icon-btn, [role=tab]')).map(e => [e.textContent.trim().slice(0, 20), Math.round(reach(e))]).filter(x => x[1] < 44);
    return { w: Math.round(h.getBoundingClientRect().width * z), vw: innerWidth, small }; });
  check(ph.w > ph.vw * 0.7, 'on a phone the project name gets the whole width ' + JSON.stringify(ph.w));
  check(!ph.small.length, 'on a phone every button in the step is at least 44 px tall ' + JSON.stringify(ph.small));
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error('error', e); process.exit(1); });
