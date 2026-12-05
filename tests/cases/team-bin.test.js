/* Papirkurv (JP 2026-12-03 "yeah", preview approved 2026-12-05 19:46): Settings → Papirkurv, admins only. A deleted befaring (with its findings and
   photos), meeting, task or building stays 30 days and can be restored; «Slett for godt» and «Tøm papirkurven» ask first. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const http = require('http');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 920, U = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(U.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(120); } return false; }
const I1 = 'inbin00000000001', F1 = 'ifbin00000000001', F2 = 'ifbin00000000002', P1 = 'iphbin0000000001', M1 = 'mbin000000000001', A1 = 'abin000000000001';
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const errs = [];
  const ctx = await b.createBrowserContext(), own = await ctx.newPage();
  await own.setViewport({ width: 1440, height: 900 });
  await own.setCookie({ name: 'who', value: encodeURIComponent('owner@x.no'), domain: 'localhost', path: '/' });
  own.on('pageerror', e => errs.push(e.message));
  await own.evaluateOnNewDocument(() => { localStorage.setItem('team.lang', 'nb'); });
  await own.goto(U); await own.waitForSelector('form[data-form=setup]');
  await own.type('input[name=name]', 'Owner'); await own.type('input[name=pass]', 'owner-pass-1'); await own.type('input[name=pass2]', 'owner-pass-1');
  await own.click('button[type=submit]'); await until(own, () => !!document.querySelector('.t-tabs'), 20000);
  await own.evaluate(async (I1, F1, F2, P1, M1, A1) => { const P = window.__teamPut;
    await P('insp', I1, { v: 2, name: 'Kurvveien 4 – årlig befaring', date: '2026-11-20', st: 'go', by: 'owner@x.no', revs: [], parts: [{ c: '262' }] });
    await P('inf', F1, { pi: I1, code: '262', tg: 2, kg: 2, text: 'Slitt takbelegg' }); await P('inf', F2, { pi: I1, code: '234', tg: 1, kg: 1, text: 'Maling flasser' });
    await P('iph', P1, { pi: I1, to: '', dt: '2026-11-20T10:00:00' });
    await P('meeting', M1, { title: 'Driftsmøte uke 47', date: '2026-11-18', from: '09:00', to: '10:00', att: [], agenda: [] });
    await P('action', A1, { text: 'Bestille nye filtre', owner: 'owner@x.no', due: '', done: false, meeting: '', doc: '', insp: '' }); }, I1, F1, F2, P1, M1, A1);
  const tab = async () => { await own.evaluate(() => { const g = document.querySelector('[data-act="settings"]'); if (!document.querySelector('.t-settabs')) g.click(); }); await until(own, () => !!document.querySelector('.t-settabs [data-settab="bin"]')); await own.evaluate(() => document.querySelector('.t-settabs [data-settab="bin"]').click()); await until(own, () => !!document.querySelector('.t-settab.on[data-settab="bin"]') && !document.querySelector('#binWait')); };
  await tab();
  check(await until(own, () => /Papirkurven er tom/.test(document.querySelector('.t-setbody').textContent)), 'Settings has a Papirkurv tab for the admin, empty at first');
  await own.evaluate(() => document.querySelector('.t-sheet [data-act="close"], .t-sheet .t-shx, .t-sheetbg').click()).catch(() => {}); await own.keyboard.press('Escape'); await sl(300);
  /* delete the befaring the app's way (insp.js: the findings and photos go with it), the meeting and the task */
  await own.evaluate(I1 => { location.hash = '#in=' + I1; }, I1); await until(own, () => !!document.querySelector('[data-imenu]'), 20000);
  await own.evaluate(() => document.querySelector('[data-imenu]').click()); await until(own, () => !!document.querySelector('[data-idel]'));
  const ok = async () => { await until(own, () => !!document.querySelector('.ask-ok'), 5000); await own.evaluate(() => { const b = document.querySelector('.ask-ok'); if (b) b.click(); }); };
  await own.evaluate(() => document.querySelector('[data-idel]').click()); await ok();
  if (process.env.DBG) { await sl(2500); console.log('DBG', JSON.stringify(errs), await own.evaluate(() => [location.hash, !!document.querySelector('.t-sheet'), (document.querySelector('.t-sheet') || {}).className, !!document.querySelector('[data-idel]'), !!document.querySelector('.t-insp2'), (document.getElementById('toast') || {}).textContent])); }
  check(await until(own, (I1) => { const R = window.__team.recs; return R[I1].del && Object.values(R).filter(r => (r.k === 'inf' || r.k === 'iph') && !r.del).length === 0; }, 15000, I1), 'deleting the befaring takes its findings and photos');
  await own.evaluate(async (M1, A1) => { await window.__teamDel(M1); await window.__teamDel(A1); }, M1, A1);
  await sl(400); await own.evaluate(() => { const t = document.getElementById('toast'); if (t) t.innerHTML = ''; });
  await tab(); await until(own, () => document.querySelectorAll('.t-binrow').length === 3, 20000);
  const rows = await own.evaluate(() => [...document.querySelectorAll('.t-binrow')].map(r => r.textContent.replace(/\s+/g, ' ')));
  check(rows.length === 3 && rows.some(r => /Kurvveien 4 – årlig befaring/.test(r) && /Befaring/.test(r) && /2 funn · 1 bilde/.test(r) && /slettet av Deg i dag/.test(r) && /30 dager igjen/.test(r)) && rows.some(r => /Driftsmøte uke 47/.test(r)) && rows.some(r => /Bestille nye filtre/.test(r)), 'the bin lists the three whole things with what came with them – ' + JSON.stringify(rows));
  check(await own.evaluate(() => /3 ting i papirkurven/.test(document.querySelector('.t-binsum').textContent) && !!document.querySelector('[data-act="binempty"]')), 'it says how many, and offers «Tøm papirkurven»');
  /* search and the kind filter work on the drawn rows */
  await own.type('[data-binq]', 'drifts');
  check(await until(own, () => [...document.querySelectorAll('.t-binrow')].filter(r => !r.hidden).length === 1), 'the search narrows the list');
  await own.evaluate(() => { const i = document.querySelector('[data-binq]'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); const s = document.querySelector('[data-bink]'); s.value = 'insp'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  check(await own.evaluate(() => [...document.querySelectorAll('.t-binrow')].filter(r => !r.hidden).length === 1 && document.querySelector('[data-bink]').options.length === 4), 'the kind filter has only the kinds that are there');
  /* restore the befaring: it and everything with it comes back */
  await own.evaluate(I1 => document.querySelector('.t-binrow[data-bin="' + I1 + '"] [data-act="binres"]').click(), I1);
  check(await until(own, (a) => { const R = window.__team.recs; return !R[a[0]].del && R[a[0]].d.name === 'Kurvveien 4 – årlig befaring' && !R[a[1]].del && !R[a[2]].del && !R[a[3]].del && R[a[1]].d.text === 'Slitt takbelegg'; }, 20000, [I1, F1, F2, P1]), '«Gjenopprett» brings the befaring back with its findings and photo');
  check(await until(own, () => document.querySelectorAll('.t-binrow').length === 2 && /hentet tilbake/.test(document.getElementById('toast').textContent)), 'it leaves the bin, and says so with Angre');
  /* «Slett for godt» asks, then it is gone */
  await own.evaluate(M1 => document.querySelector('.t-binrow[data-bin="' + M1 + '"] [data-act="binpurge"]').click(), M1);
  check(await until(own, () => /Slette «Driftsmøte uke 47» for godt/.test((document.querySelector('.ask-ok') || document.body).closest('div').parentNode.textContent + document.body.textContent), 5000), 'it asks first, naming it'); await ok();
  check(await until(own, () => document.querySelectorAll('.t-binrow').length === 1, 15000), '«Slett for godt» removes the meeting from the bin');
  check(await own.evaluate(M1 => fetch('/api/bin', { headers: { 'x-team': '1' } }).then(r => r.json()).then(j => !j.bin.some(x => x.id === M1)), M1), '… on the server too');
  await own.evaluate(() => document.querySelector('[data-act="binempty"]').click()); await ok();
  check(await until(own, () => /Papirkurven er tom/.test(document.querySelector('.t-setbody').textContent), 15000), '«Tøm papirkurven» empties it');
  check(await own.evaluate(A1 => window.__team.recs[A1].del === 1, A1), 'what was emptied stays deleted');
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); done();
})().catch(e => { check(false, 'crashed: ' + (e && e.stack || e)); done(); });
