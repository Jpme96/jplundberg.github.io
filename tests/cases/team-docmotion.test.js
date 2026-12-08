/* Motion in Dokumentasjon (JP 2026-12-08 «build all of it»): a project and a later step come in from the right, back to the list from the left –
   as Team's own pages; Prosjekter ⇄ Opplastinger slides in from its side; rows carry their record id so they keep their place when the same view
   is drawn again; the naming tool's popup is never moved. Also the list heads' «+ Ny» buttons are one size. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 1020, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn).catch(() => false)) return true; await sl(120); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tdm-'));
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 900 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.setCookie({ name: 'who', value: 'owner%40x.no', domain: 'localhost', path: '/' });
  await pg.evaluateOnNewDocument(() => { localStorage.setItem('team.lang', 'nb'); window.__moTest = true; window.__ovAnim = true;
    window.__dirs = []; new MutationObserver(ms => ms.forEach(m => { const t = m.target; if (t.id === 'wkDocCtl') ['dc-dir-f', 'dc-dir-b'].forEach(c => { if (t.classList.contains(c) && window.__dirs[window.__dirs.length - 1] !== c) window.__dirs.push(c); }); }))
      .observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] }); });
  await pg.goto(T); await pg.waitForSelector('form[data-form=setup]');
  await pg.type('input[name=name]', 'JP'); await pg.type('input[name=pass]', 'owner-pass-1'); await pg.type('input[name=pass2]', 'owner-pass-1');
  await pg.click('button[type=submit]'); await until(pg, () => !!document.querySelector('.t-tabs'), 20000);
  const proj = path.join(tmp, 'p.json'); fs.writeFileSync(proj, JSON.stringify({ team: 'dctl', p: { name: 'Madeup motion school', no: '7', lines: [{ id: 'a1', code: '320', name: 'Pipes', st: 'missing' }, { id: 'a2', code: '360', name: 'Air', st: 'missing', t: 'DV' }] } }));
  await pg.goto(T + '#docs'); await pg.waitForSelector('[data-act=settings]'); await pg.evaluate(() => document.querySelector('[data-act=settings]').click());
  await pg.waitForSelector('[data-settab=team]'); await pg.evaluate(() => document.querySelector('[data-settab=team]').click()); await sl(500);
  await (await pg.$('input[data-dcimport]')).uploadFile(proj); await sl(2500);
  await pg.goto(T + '#docs'); await pg.reload(); await until(pg, () => !!document.querySelector('[data-dcopen]'));
  check(await pg.evaluate(() => { const li = document.querySelector('[data-dcopen]').closest('li'); return !!(li && li.dataset.id && li.dataset.id === document.querySelector('[data-dcopen]').dataset.dcopen); }), 'a project row carries its id, so it keeps its place when the list is drawn again');
  check(await pg.evaluate(() => { const nb = document.querySelector('#wkDocCtl .head-actions .pill-btn'); if (!nb) return true; const h = nb.getBoundingClientRect().height / (parseFloat(getComputedStyle(document.documentElement).zoom) || 1); return nb.classList.contains('sm') && h >= 33 && h <= 40; }), '«Nytt prosjekt» is the list-head size, like «+ Nytt …» on every other page');
  await sl(600); await pg.evaluate(() => { window.__dirs = []; document.querySelector('[data-dcopen]').click(); });
  check(await until(pg, () => window.__dirs.includes('dc-dir-f'), 3000), 'opening a project slides it in from the right');
  await until(pg, () => !document.getElementById('wkDocCtl').classList.contains('dc-enter'), 2000); await sl(200);
  const step = await pg.evaluate(() => { const s = document.querySelector('.dx-steps .dx-step:not([aria-current])[data-dxmot], .dc-fsteps [data-dctab="lev"]'); if (!s) return false; window.__dirs = []; s.click(); return true; });
  if (step) check(await until(pg, () => window.__dirs.includes('dc-dir-f'), 3000), 'a later step comes from the right too');
  await until(pg, () => !document.getElementById('wkDocCtl').classList.contains('dc-enter'), 2000); await sl(200);
  await pg.evaluate(() => { window.__dirs = []; document.querySelector('[data-dcback]').click(); });
  check(await until(pg, () => window.__dirs.includes('dc-dir-b'), 3000), 'back to the list slides in from the left');
  check(await until(pg, () => !document.getElementById('wkDocCtl').classList.contains('dc-enter'), 2000), 'and nothing is left on the page afterwards');
  await sl(500);
  await pg.evaluate(() => document.querySelector('[data-dtab=files]').click());
  check(await until(pg, () => { const f = document.getElementById('tFiles'); return f && !f.hidden && f.getAnimations().length > 0; }, 2000), 'Opplastinger slides in from its side');
  check(await pg.evaluate(() => { const u = document.querySelector('[data-act=uplink]'); return !u || u.classList.contains('sm'); }), '«Ny opplastingslenke» is the list-head size too');
  check(await pg.evaluate(() => { const h = document.querySelector('#app [data-uphead]'); return !h || h.offsetParent === null || !!document.querySelector('#app .t-upl:not([hidden])'); }), 'no «Opplastingslenker» heading without a link under it (live 2026-12-08)');
  await sl(500); await pg.evaluate(() => document.querySelector('[data-dtab=doc]').click());
  check(await until(pg, () => { const f = document.getElementById('wkDocCtl'); return f && !f.hidden && f.getAnimations().length > 0; }, 2000), 'and Prosjekter comes back from the other side');
  /* reduced motion: none of it */
  await pg.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await sl(400); await pg.evaluate(() => { document.querySelector('[data-dcopen]').click(); });
  await until(pg, () => !!document.querySelector('[data-dcback]'), 3000); await sl(100);
  check(await pg.evaluate(() => [...document.querySelectorAll('#wkDocCtl > *')].every(x => !x.getAnimations().some(a => a.playState === 'running'))), 'with reduced motion nothing slides');
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); done();
})().catch(e => { console.error(e); process.exit(1); });
