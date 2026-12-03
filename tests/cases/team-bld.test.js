/* Buildings everywhere in Team (JP 2026-12-03 12:53, preview approved 13:31): the register with many buildings (search, status filter,
   folding properties, ⋯ per row), the building's own page with its projects and inspections, and picking a building from the register in a
   new befaring (fields filled in, the link kept, a new building added on save) and in a new Documentation project (one or more buildings).
   Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const http = require('http');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 760, U = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(U.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(120); } return false; }
const shot = async (pg, n) => { if (process.env.SHOT) await pg.screenshot({ path: '/tmp/tbld-' + n + '.png', fullPage: true }); };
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
  /* 14 made-up buildings on 5 properties, one sold */
  const ok = await own.evaluate(async () => { const P = [['91001', 'Testveien 1'], ['91002', 'Prøvegata 2'], ['91003', 'Eksempelvei 3'], ['91004', 'Fiktivgata 4'], ['91005', 'Oppdiktet allé 5']]; let n = 0, ids = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < [4, 3, 3, 2, 2][i]; j++) { const id = 'bdt' + i + j + 'aaaaaaaa'; ids.push(id); if (await window.__teamPut('bld', id, { eid: P[i][0], en: P[i][1], bid: String(5000 + i * 10 + j), bn: ['Hovedbygg', 'Garasje', 'Fløy A', 'Fløy B'][j], adr: P[i][1].replace(/\d+$/, m => +m + j), gb: (10 + i) + '/' + j, bta: 1000 + j * 100, bra: 900, type: 'Skole', year: '1980', st: i === 3 && j === 1 ? 'so' : 'ib' })) n++; }
    return n; });
  check(ok === 14, 'fourteen buildings are in the register (' + ok + ')');
  /* Settings → Bygg: folded properties, search, filter, ⋯ */
  await own.evaluate(() => document.querySelector('[data-act=settings]').click()); await until(own, () => !!document.querySelector('[data-settab="bygg"]'));
  await own.evaluate(() => document.querySelector('[data-settab="bygg"]').click()); await until(own, () => !!document.querySelector('.t-bglist'));
  check(await until(own, () => document.querySelectorAll('.t-bgprop').length === 5 && document.querySelectorAll('.t-bgprop.shut').length === 5 && /14 bygg på 5 eiendommer/.test(document.querySelector('[data-bgcount]').textContent)), 'five properties, folded, and a count');
  await own.type('[data-bgq]', '5021');
  check(await until(own, () => [...document.querySelectorAll('[data-bgrow]')].filter(r => !r.hidden).length === 1 && !document.querySelector('[data-bgprop="91003"]').classList.contains('shut') && document.querySelector('[data-bgprop="91001"]').hidden), 'the search finds one building and opens its property');
  await own.evaluate(() => { const i = document.querySelector('[data-bgq]'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); const sel = document.querySelector('[data-bgstsel]'); sel.value = 'so'; sel.dispatchEvent(new Event('change', { bubbles: true })); });
  check(await until(own, () => /1 bygg på 1 eiendommer/.test(document.querySelector('[data-bgcount]').textContent)), 'the Sold filter shows the one sold building');
  await own.evaluate(() => { const sel = document.querySelector('[data-bgstsel]'); sel.value = 'all'; sel.dispatchEvent(new Event('change', { bubbles: true })); }); await shot(own, 'register');
  /* a befaring of building 5001 and a requirements project for 5000 + 5001 */
  await own.evaluate(() => window.__teamPut('insp', 'intest0000000001', { v: 2, name: 'Testveien 2', bid: '5001', date: '2026-11-20', st: 'done', by: 'owner@x.no', revs: [] }));
  /* the building's page */
  await own.evaluate(() => { document.querySelector('[data-act=close]') && document.querySelector('[data-act=close]').click(); location.hash = '#bg=bdt01aaaaaaaa'; });
  check(await until(own, () => /Garasje · 5001/.test((document.querySelector('.t-bghead h1') || {}).textContent || '') && /1 befaring/.test(document.querySelector('.t-bglive').textContent) && !!document.querySelector('a[href="#in=intest0000000001"]')), 'the building’s page lists its inspection');
  check(await own.evaluate(() => !/undefined|NaN|null/.test(document.querySelector('#app').innerText)), 'no undefined, NaN or null on the building’s page'); await shot(own, 'page');
  /* a new befaring: the Building field searches the register, a pick fills the fields and keeps the link */
  await own.evaluate(() => document.querySelector('[data-act=bldnewi]').click()); await until(own, () => !!document.querySelector('form[data-iform] input[data-ibk]'), 20000);
  check(await own.evaluate(() => /Byggets|Velg det fra registeret/.test(document.querySelector('[data-ibknote]').textContent) || /Fra byggregisteret/.test(document.querySelector('[data-ibknote]').textContent)), 'the form says where the building comes from');
  check(await own.evaluate(() => { const f = document.querySelector('form[data-iform]'); return f.bid.value === '5001' && f.eid.value === '91001' && f.bld.value === 'bdt01aaaaaaaa' && f.bname.value === 'Garasje'; }), 'opened from the building, the befaring has it filled in');
  await own.evaluate(() => { const c = document.querySelector('.t-sheet [data-act=close]'); c && c.click(); }); await sl(300);
  await own.evaluate(() => { location.hash = '#insp'; }); await until(own, () => !!document.querySelector('.t-insp2 [data-inew]'), 20000); await own.evaluate(() => document.querySelector('.t-insp2 [data-inew]').click());
  await until(own, () => !!document.querySelector('form[data-iform] input[data-ibk]')); await own.focus('form[data-iform] input[data-ibk]'); await own.type('form[data-iform] input[data-ibk]', 'Eksempel');
  check(await until(own, () => document.querySelectorAll('.t-bkpop [data-bkpick]').length === 3), 'typing in Building searches the register');
  await own.evaluate(() => document.querySelector('.t-bkpop [data-bkpick]').click());
  check(await until(own, () => { const f = document.querySelector('form[data-iform]'); return f.bid.value === '5020' && f.eid.value === '91003' && f.address.value === 'Eksempelvei 3' && f.bta.value === '1000' && f.bld.value && f.bid.classList.contains('t-bkfill'); }), 'a pick fills the building’s fields (green) and keeps the link'); await shot(own, 'insp');
  await own.evaluate(() => { const c = document.querySelector('.t-sheet [data-act=close]'); c && c.click(); }); await sl(300);
  /* a name that isn't in the register: added to it on save */
  await own.evaluate(() => document.querySelector('.t-insp2 [data-inew]').click()); await until(own, () => !!document.querySelector('form[data-iform] input[data-ibk]'));
  await own.focus('form[data-iform] input[data-ibk]'); await own.type('form[data-iform] input[data-ibk]', 'Nyveien 99'); await until(own, () => !!document.querySelector('.t-bkpop [data-bknew]'));
  await own.evaluate(() => document.querySelector('.t-bkpop [data-bknew]').click());
  await own.evaluate(() => { const f = document.querySelector('form[data-iform]'); f.bid.value = '7777'; f.querySelector('button[type=submit]').click(); });
  await sl(400); await own.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /Lag en ny|Make a new one/.test(x.textContent)); b && b.click(); });
  check(await until(own, () => Object.values(window.__team.recs).some(r => r && r.k === 'bld' && !r.del && r.d && r.d.bid === '7777' && r.d.adr === 'Nyveien 99') && Object.values(window.__team.recs).some(r => r && r.k === 'insp' && r.d && r.d.bid === '7777' && r.d.bld), 20000), 'a new building from the befaring goes into the register, linked');
  /* Documentation: a new project picks buildings */
  await own.evaluate(() => { location.hash = '#docs'; }); await until(own, () => !!document.querySelector('[data-dcnew]'), 30000); await own.evaluate(() => document.querySelector('[data-dcnew]').click());
  check(await until(own, () => !!document.querySelector('[data-dcbld] [data-dcbkq]'), 15000), 'the new project has the building field');
  await own.focus('[data-dcbkq]'); await own.type('[data-dcbkq]', '5000'); await until(own, () => document.querySelectorAll('.t-bkpop [data-bkpick]').length === 1); await own.evaluate(() => document.querySelector('.t-bkpop [data-bkpick]').click());
  await own.focus('[data-dcbkq]'); await own.type('[data-dcbkq]', '5001'); await until(own, () => document.querySelectorAll('.t-bkpop [data-bkpick]').length === 1); await own.evaluate(() => document.querySelector('.t-bkpop [data-bkpick]').click());
  check(await until(own, () => { const f = document.querySelector('[data-dcbld]').closest('form'); return document.querySelectorAll('.t-bkchip').length === 2 && f.bid.value === '5000' && f.pid.value === '91001' && f.bx.value === '5001'; }), 'two buildings: the first fills the project’s fields, the other is kept with it'); await shot(own, 'doc');
  await own.evaluate(() => { const f = document.querySelector('[data-dcbld]').closest('form'); f.name.value = 'Testprosjekt'; f.querySelector('button[type=submit]').click(); });
  await own.evaluate(() => { location.hash = '#bg=bdt01aaaaaaaa'; });
  check(await until(own, () => /Testprosjekt/.test((document.querySelector('.t-bggrid') || {}).textContent || ''), 20000), 'the project shows on the page of its second building too');
  await own.setViewport({ width: 400, height: 860 }); await sl(500);
  check(await own.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && !!document.querySelector('.t-bghead')), 'on a phone the building’s page fits the width'); await shot(own, 'phone');
  await own.setViewport({ width: 1400, height: 900 }); await own.evaluate(() => document.querySelector('button.t-bgtilego[data-act=bldlcc]').click());
  check(await until(own, () => location.hash === '#lcc' && /5001/.test((document.querySelector('#byPickN') || {}).textContent || ''), 20000), 'the LCC tile on a building’s page opens that building’s LCC');
  check(await until(own, () => [...document.querySelectorAll('#lccRoot .uw .un')].some(u => u.textContent === 'kr/kWh')), 'number fields in LCC carry their unit');
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); done();
})().catch(e => { check(false, 'crashed: ' + (e && e.stack || e)); done(); });
