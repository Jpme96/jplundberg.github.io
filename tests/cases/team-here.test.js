/* "Continue where you left off" on Team's Oversikt (JP 2026-11-29 15:46): after you name a file in a project, Oversikt – on any device –
   offers the project, the step and the file you were on; Continue opens the naming box on that file (or the next unfinished one); × hides it.
   Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 480, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'thr-'));

(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 900 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.setCookie({ name: 'who', value: 'owner%40x.no', domain: 'localhost', path: '/' });
  await pg.evaluateOnNewDocument(() => { localStorage.setItem('team.lang', 'en'); });
  await pg.goto(T); await pg.waitForSelector('form[data-form=setup]');
  await pg.type('input[name=name]', 'JP'); await pg.type('input[name=pass]', 'owner-pass-1'); await pg.type('input[name=pass2]', 'owner-pass-1');
  await pg.click('button[type=submit]'); await until(pg, () => !!document.querySelector('.t-tabs'), 20000);
  check(await pg.evaluate(() => !document.querySelector('.t-here')), 'no card before you have worked anywhere');
  const proj = path.join(tmp, 'p.json'); fs.writeFileSync(proj, JSON.stringify({ team: 'dctl', p: { name: 'Madeup school – a long project name for the ventilation and the heating', no: '7', lines: [] } }));
  await pg.goto(T + '#docs'); await pg.waitForSelector('[data-act=settings]'); await pg.evaluate(() => document.querySelector('[data-act=settings]').click());
  await pg.waitForSelector('[data-settab=team]'); await pg.evaluate(() => document.querySelector('[data-settab=team]').click()); await sl(500);
  await (await pg.$('input[data-dcimport]')).uploadFile(proj); await sl(2500);
  await pg.goto(T + '#docs'); await pg.reload(); await until(pg, () => !!document.querySelector('[data-dcopen]'));
  await pg.click('[data-dcopen]'); await sl(1000); await pg.evaluate(() => document.querySelector('.dc-fsteps [data-dctab="lev"]').click()); await sl(600);
  const NAMES = ['Madeup ventil datablad.pdf', 'Madeup pumpe FDV.pdf', 'Madeup vifte.pdf', 'Madeup spjeld.pdf'];
  await pg.evaluate(N => { const dt = new DataTransfer(); N.forEach(nm => dt.items.add(new File(['%PDF made up ' + nm], nm, { type: 'application/pdf' }))); const i = document.querySelector('input[data-dcfiles]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); }, NAMES);
  await until(pg, () => !!document.querySelector('.dc-fresh .dcn-row [data-dcnexp]'), 10000); await sl(1500);
  /* live audit 2026-11-29: only your own edits count – opening the box and a file card (real taps) keep nothing */
  let hereWrites = 0; pg.on('request', r => { if (/\/api\/rec$/.test(r.url()) && r.method() === 'PUT' && /"k":"here"/.test(r.postData() || '')) hereWrites++; });
  /* name the first file in the list: code + type, Use this name */
  const first = await pg.evaluate(() => [...document.querySelectorAll('.dc-fresh .dcn-row [data-dcnexp]')][0].dataset.dcnexp);
  await (await pg.$$('.dc-fresh .dcn-row [data-dcnexp]'))[0].click();
  await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcntype]'), 6000);
  await sl(3500);
  check(hereWrites === 0, 'opening the naming box and a file card keeps no place ' + hereWrites);
  for (let i = 0; i < 3; i++) {
    await pg.evaluate(() => { const s0 = document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcncode]'); if (!s0.value) { s0.value = '365'; s0.dispatchEvent(new Event('change', { bubbles: true })); } }); await sl(700);
    if (await pg.evaluate(() => document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcntype]').value !== 'DV')) await pg.select('.dcn-fpop:not(.ov-ghost) [data-dcntype]', 'DV');
    if (await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card.dcn-good'), 2500)) break;
  }
  await pg.click('.dcn-fpop:not(.ov-ghost) [data-dcnuse]'); await sl(2200);   /* the green moment, then the next file */
  const onNow = await pg.evaluate(() => (document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card') || {}).dataset ? document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card').dataset.dcnf : '');
  check(onNow && onNow !== first, 'the card moved on to the next file ' + onNow);
  await sl(3500);   /* the place is kept a few seconds after the change */
  /* another device: a new device id, the same person */
  await pg.evaluate(() => localStorage.setItem('team.dev', 'otherdev')); await pg.goto(T + '#overview'); await pg.reload();
  await until(pg, () => !!document.querySelector('.t-here'), 10000);
  const c = await pg.evaluate(() => { const x = document.querySelector('.t-here'); return x ? x.textContent : ''; });
  check(/Continue where you left off/.test(c) && /Madeup school/.test(c) && /Delivery · Give names · file 2 of 4/.test(c) && /3 left/.test(c) && /another device/.test(c), 'Oversikt offers the project, the step and the file you were on ' + JSON.stringify(c));
  const fits = await pg.evaluate(() => { const x = document.querySelector('.t-here'), r = x.getBoundingClientRect(); return [...x.querySelectorAll('*')].every(e => { const q = e.getBoundingClientRect(); return !q.width || (q.left >= r.left - 1 && q.right <= r.right + 1); }); });
  check(fits, 'nothing on the card reaches past its edge (PC)');
  await pg.setViewport({ width: 360, height: 780 }); await sl(800);
  const fits2 = await pg.evaluate(() => { const x = document.querySelector('.t-here'); if (!x) return false; const r = x.getBoundingClientRect(); return [...x.querySelectorAll('*')].every(e => { const q = e.getBoundingClientRect(); return !q.width || (q.left >= r.left - 1 && q.right <= r.right + 1); }); });
  check(fits2, 'nothing on the card reaches past its edge (360 px)');
  await pg.setViewport({ width: 1400, height: 900 }); await sl(500);
  /* Continue: the project's Delivery step, the naming box, the same file */
  await pg.evaluate(() => document.querySelector('[data-act=hereGo]').click());
  await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), 10000);
  const back = await pg.evaluate(() => ({ step: (document.querySelector('.dc-fsteps [aria-selected="true"]') || { dataset: {} }).dataset.dctab, box: !!document.querySelector('.dc-fresh'), f: (document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card') || { dataset: {} }).dataset.dcnf, pops: document.querySelectorAll('.dcn-fpop:not(.ov-ghost)').length }));
  check(back.step === 'lev' && back.box && back.f === onNow && back.pops === 1, 'Continue opens Delivery, the naming box and the file you were on ' + JSON.stringify(back));
  /* the banner counts only the files still to name (live audit 2026-11-29: "6 new files" with 3 already named) */
  await pg.keyboard.press('Escape'); await sl(600); await pg.keyboard.press('Escape'); await sl(600);
  if (await pg.evaluate(() => !!document.querySelector('.dc-freshov:not(.ov-ghost)'))) { await pg.evaluate(() => document.querySelector('.dc-freshov [data-dcfreshlater]').click()); await sl(800); }
  await until(pg, () => !!document.querySelector('.dc-freshline'), 5000);
  const ban = await pg.evaluate(() => (document.querySelector('.dc-freshline') || {}).textContent || '');
  check(/3 new files need their names/.test(ban), 'the banner counts the files still to name ' + JSON.stringify(ban));
  await pg.reload(); await until(pg, () => !!document.querySelector('.dc-fsteps'), 10000); await pg.evaluate(() => document.querySelector('.dc-fsteps [data-dctab="lev"]').click());
  await until(pg, () => /3 new files/.test((document.querySelector('.dc-freshline') || {}).textContent || ''), 8000);
  check(/3 new files need their names/.test(await pg.evaluate(() => (document.querySelector('.dc-freshline') || {}).textContent || '')), '… also right after opening the page ' + JSON.stringify(await pg.evaluate(() => [location.hash, (document.querySelector('.dc-freshline') || {}).textContent, !!window.DocNaming])));
  /* Esc cancels the pen rename */
  await (await pg.$$('[data-dcren]'))[0].click(); await until(pg, () => !!document.querySelector('form[data-dcren1]'), 3000);
  await pg.keyboard.press('Escape'); await sl(800);
  check(await pg.evaluate(() => !document.querySelector('form[data-dcren1]')), 'Esc cancels the pen rename');
  /* reads need Team's own header too */
  const st = await pg.evaluate(async () => [await fetch('/api/recs?since=0').then(r => r.status), await fetch('/api/recs?since=0', { headers: { 'x-team': '1' } }).then(r => r.status)]);
  check(st[0] === 400 && st[1] === 200, 'a read without Team\'s header is turned down ' + st);
  /* × hides it, also after a reload */
  await pg.goto(T + '#overview'); await until(pg, () => !!document.querySelector('.t-here'), 8000);
  await pg.evaluate(() => document.querySelector('[data-act=hereHide]').click()); await sl(1500);
  check(await pg.evaluate(() => !document.querySelector('.t-here')), '× hides the card');
  await pg.reload(); await until(pg, () => !!document.querySelector('.t-tabs'), 10000); await sl(1500);
  check(await pg.evaluate(() => !document.querySelector('.t-here')), '… and it stays hidden after a reload');
  /* search finds a delivered file by its own name, also one not on a plan line yet, and opens Levering with it on the card (JP 2026-11-30 06:07) */
  await pg.setViewport({ width: 1400, height: 900 }); await pg.goto(T + '#search=' + encodeURIComponent('madeup spjeld')); await pg.reload();
  await until(pg, () => !!document.querySelector('[data-act=srFile]'), 8000);
  const sr = await pg.evaluate(() => [...document.querySelectorAll('[data-act=srFile]')].map(a => a.textContent));
  check(sr.length === 1 && /Madeup spjeld\.pdf/.test(sr[0]) && /Delivered file/.test(sr[0]), 'search lists the delivered file by name ' + JSON.stringify(sr));
  const want = await pg.evaluate(() => document.querySelector('[data-act=srFile]').dataset.f);
  await pg.click('[data-act=srFile]');
  await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), 10000);
  const onCard = await pg.evaluate(() => { const c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'); return c ? c.dataset.dcnf : ''; });
  check(onCard === want, 'the hit opens the naming box with that file on the card ' + JSON.stringify({ onCard, want }));
  await pg.keyboard.press('Escape'); await sl(500); await pg.keyboard.press('Escape'); await sl(500);
  /* a step's line is never cut short on a laptop – it may take two lines (JP 2026-11-30: "Ikke komplett · 148 å re…") */
  await pg.setViewport({ width: 1070, height: 813 }); await sl(800);
  const cut = await pg.evaluate(() => [...document.querySelectorAll('.dc-fsteps button small')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent));
  const ws = await pg.evaluate(() => { const e = document.querySelector('.dc-fsteps button small'); return e ? getComputedStyle(e).whiteSpace : ''; });
  check(ws && ws !== 'nowrap' && !cut.length, 'step lines wrap instead of being cut ' + JSON.stringify({ ws, cut }));
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); done();
})().catch(e => { console.error(e); check(false, String(e)); done(); });
