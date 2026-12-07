/* The file card in Team (JP 2026-11-29 11:40): green as soon as the new name is right, a soft change from red, a moment of green after
   "Use this name" and then on to the next file – with one card on the page, never a second one behind it. Checked in a project
   (Delivery → the new files box) and in the one-off tool "Give files the right names"; cmd's tool is in doc-ren-field / doc-naming.
   Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 455, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tgr-'));
const card = pg => pg.evaluate(() => { const ps = [...document.querySelectorAll('.dcn-fpop:not(.ov-ghost)')], c = ps[0] && ps[0].querySelector('.dcn-card'); return { pops: ps.length, id: c && c.dataset.dcnf, cls: c ? c.className : '', name: c ? (c.querySelector('.dcn-hn b') || {}).textContent : '' }; });
async function flow(pg, label, rowSel, files) {
  /* open the file that only needs a type */
  await pg.evaluate(sel => { const r = [...document.querySelectorAll(sel)].filter(x => x.offsetParent).find(x => /vifte/.test(x.textContent)); r.querySelector('[data-dcnexp]').click(); }, rowSel);
  await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcntype]'), 6000);
  const c0 = await card(pg);
  check(/dcn-bad/.test(c0.cls), label + ': red while the type is missing ' + JSON.stringify(c0));
  if (await pg.evaluate(() => !document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcncode]').value)) { await pg.evaluate(() => { const s0 = document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcncode]'); s0.value = '365'; s0.dispatchEvent(new Event('change', { bubbles: true })); }); await sl(700); }
  await sl(1200);   /* the code suggestion may still be on its way on a slow machine */
  for (let i = 0; i < 3; i++) {
    if (await pg.evaluate(() => !document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcncode]').value)) { await pg.evaluate(() => { const s0 = document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcncode]'); s0.value = '365'; s0.dispatchEvent(new Event('change', { bubbles: true })); }); await sl(700); }
    if (await pg.evaluate(() => document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcntype]').value !== 'DV')) await pg.select('.dcn-fpop:not(.ov-ghost) [data-dcntype]', 'DV');
    if (await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card.dcn-good'), 2500)) break;
  }
  const c1 = await card(pg);
  check(/dcn-good/.test(c1.cls) && /vifte/.test(c1.name) && !/^365/.test(c1.name), label + ': green as soon as the new name is right – before Use this name ' + JSON.stringify(c1));
  check(c1.pops === 1, label + ': one card on the page, never a second one behind it ' + c1.pops);
  await pg.click('.dcn-fpop:not(.ov-ghost) [data-dcnuse]'); await sl(400);
  const c2 = await card(pg);
  check(c2.id === c1.id && /dcn-good/.test(c2.cls) && /^365 DV/.test(c2.name), label + ': after Use this name the card stays green for a moment ' + JSON.stringify(c2));
  await sl(1400);
  const c3 = await card(pg);
  check(c3.id && c3.id !== c1.id && c3.pops === 1, label + ': then the next file, still one card ' + JSON.stringify(c3));
}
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
  const proj = path.join(tmp, 'p.json'); fs.writeFileSync(proj, JSON.stringify({ team: 'dctl', p: { name: 'Madeup site', no: '7', lines: [] } }));
  await pg.goto(T + '#docs'); await pg.waitForSelector('[data-act=settings]'); await pg.evaluate(() => document.querySelector('[data-act=settings]').click());
  await pg.waitForSelector('[data-settab=team]'); await pg.evaluate(() => document.querySelector('[data-settab=team]').click()); await sl(500);
  await (await pg.$('input[data-dcimport]')).uploadFile(proj); await sl(2500);
  const NAMES = ['Madeup ventil datablad.pdf', 'Madeup pumpe FDV.pdf', 'Madeup vifte.pdf'];
  /* 1. in a project: Delivery → the new files box */
  await pg.goto(T + '#docs'); await pg.reload(); await until(pg, () => !!document.querySelector('[data-dcopen]'));
  await pg.click('[data-dcopen]'); await sl(1000); await pg.evaluate(() => document.querySelector('.dc-fsteps [data-dctab="lev"]').click()); await sl(600);
  await pg.evaluate(N => { const dt = new DataTransfer(); N.forEach(nm => dt.items.add(new File(['%PDF made up ' + nm], nm, { type: 'application/pdf' }))); const i = document.querySelector('input[data-dcfiles]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); }, NAMES);
  await until(pg, () => !!document.querySelector('.dc-fresh .dcn-row [data-dcnexp]'), 10000); await sl(800);
  await flow(pg, 'In a project', '.dc-fresh .dcn-row');
  /* ← / → move between the files (JP 2026-11-29 12:45) – not while typing in a field */
  await pg.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  const k0 = await card(pg); await pg.keyboard.press('ArrowRight'); await sl(700); const k1 = await card(pg);
  await pg.keyboard.press('ArrowLeft'); await sl(700); const k2 = await card(pg);
  check(k1.id && k1.id !== k0.id && k2.id === k0.id && k1.pops === 1, 'the arrow keys move to the next and back to the file before ' + JSON.stringify([k0.id, k1.id, k2.id]));
  await pg.focus('.dcn-fpop:not(.ov-ghost) input[data-dcnv$=":desc"]'); await pg.keyboard.press('ArrowRight'); await sl(500);
  check((await card(pg)).id === k0.id, 'while typing in a field the arrow keys stay in the text');
  /* 2. the one-off tool */
  await pg.goto(T + '#docs'); await pg.reload(); await until(pg, () => !!document.querySelector('[data-dxtool="ren"]'));
  await pg.evaluate(() => document.querySelector('[data-dxtool="ren"]').click()); await sl(700);
  await pg.evaluate(N => { const dt = new DataTransfer(); N.forEach(nm => dt.items.add(new File(['%PDF made up ' + nm], nm, { type: 'application/pdf' }))); const i = document.querySelector('input[data-dxrenf]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); }, NAMES);
  /* a new version never reloads Team while the naming tool holds files – they live only in memory, also while it is closed (JP 2026-12-07 15:59) */
  await until(pg, () => !!document.querySelector('.dx-tov .dcn-row'), 8000);
  const keep1 = await pg.evaluate(() => !!(window.__dcKeep && window.__dcKeep()));
  await pg.keyboard.press('Escape'); await sl(500);
  const keep2 = await pg.evaluate(() => !document.querySelector('.dx-tov:not(.ov-ghost)') && !!window.__dcKeep());
  await pg.evaluate(() => document.querySelector('[data-dxtool="ren"]').click()); await sl(700);
  check(keep1 && keep2, 'the closed naming tool still holds its files, so Team waits with a new version ' + JSON.stringify({ keep1, keep2 }));
  await until(pg, () => document.querySelectorAll('.dx-ren .dcn-row [data-dcnexp]').length >= 3, 10000); await sl(800);
  await flow(pg, 'In the naming tool', '.dx-ren .dcn-row');
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error('error', e); process.exit(1); });
