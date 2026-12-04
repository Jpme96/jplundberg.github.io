/* Dokumentasjon i ringen (JP 2026-12-04 10:56, preview approved): befaring, Vedlikehold, LCC and the building's page read what Documentation
   delivered for the same building and NS code – a part's FDV box in the befaring, documents picked from Documentation, ticked tiltak made into a
   requirements project (and done when its documents are approved), LCC's «år igjen» and product offered, and the building's documentation card.
   Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const http = require('http');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 800, U = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(U.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(120); } return false; }
const shot = async (pg, n) => { if (process.env.SHOT) await pg.screenshot({ path: '/tmp/tdoc-' + n + '.png', fullPage: true }); };
const BLD = 'bdring0aaaaaaaa1', INS = 'inring0000000001';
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
  /* a building, a delivered Documentation project for it (255 approved, the declaration missing) and a befaring with two findings with tiltak */
  await own.evaluate(async (BLD, INS) => {
    await window.__teamPut('bld', BLD, { eid: '92001', en: 'Prøveveien 1', bid: '7001', bn: 'Hall', adr: 'Prøveveien 1', bta: 2000, year: 1990, st: 'ib' });
    await window.__teamDoc('dctl', { id: 'pjring0001', name: 'Rehabilitering garderober', bid: '7001', made: '2019-05-02T10:00:00.000Z',
      files: [{ id: 'fr1', name: '255_FDV_Gulvbelegg.pdf', lm: '2019-06-10', cc: { mp: 'Eksempelgulv Pro 2 mm Gulvleverandør AS' } }],
      lines: [{ id: 'lr1', code: '255', sys: 'Gulvoverflate', type: 'FDV-dokumentasjon', t: 'F', st: 'ok', sa: '2019-06-14', files: ['fr1'] }, { id: 'lr2', code: '255', sys: 'Gulvoverflate', type: 'Samsvarserklæring', t: 'S', st: 'missing', files: [] }] });
    await window.__teamPut('insp', INS, { v: 2, name: 'Prøveveien 1', bld: BLD, bid: '7001', eid: '92001', date: '2026-11-20', st: 'go', by: 'owner@x.no', revs: [], parts: [{ c: '255' }, { c: '362' }] });
    await window.__teamPut('inf', 'ifring000000001', { pi: INS, code: '255', tg: 2, kg: 2, text: 'Slitt belegg', tt: [{ typ: 'rep', a: 'Nytt gulvbelegg', c: 150000, p: 'y3' }] });
    await window.__teamPut('inf', 'ifring000000002', { pi: INS, code: '362', tg: 3, kg: 2, text: 'Vifter slitt', tt: [{ typ: 'rep', a: 'Skifte vifter', c: 240000, p: 'now' }] });
  }, BLD, INS);
  /* 1 the befaring: the part shows what was delivered for 255 on this building */
  await own.evaluate(INS => { location.hash = '#in=' + INS; }, INS);
  await until(own, () => !!document.querySelector('[data-istep="p"]'), 20000);
  await own.evaluate(() => document.querySelector('[data-istep="p"]').click()); await until(own, () => !!document.querySelector('[data-ipart$=":255"]'));
  await own.evaluate(() => document.querySelector('[data-ipart$=":255"]').click());
  check(await until(own, () => { const x = document.querySelector('.t-ipartv .t-idcbox'); return x && /Eksempelgulv Pro/.test(x.textContent) && /levert 2019/.test(x.textContent) && /Godkjent/.test(x.textContent) && /Ikke levert/.test(x.textContent) && !!x.querySelector('a[href="#dc=pjring0001&l=lr1"]'); }), 'the befaring part shows the FDV from Documentation – product, year, the documents and their status');
  await shot(own, 'part');
  await own.evaluate(() => document.querySelector('[data-ipart$=":"]').click()); await until(own, () => !!document.querySelector('[data-ipart$=":362"]'));
  await own.evaluate(() => document.querySelector('[data-ipart$=":362"]').click());
  check(await until(own, () => /Ingen FDV i Dokumentasjon for 362/.test((document.querySelector('.t-ipartv') || {}).textContent || '')), 'a part with nothing delivered says so');
  /* step 1: documents the befaring rests on, picked from Documentation */
  await own.evaluate(() => { const s = document.querySelector('[data-istep="b"]') || document.querySelector('.dc-fsteps [data-istep]'); s.click(); });
  check(await until(own, () => !!document.querySelector('[data-idcopen]')), 'step 1 offers «Fra Dokumentasjon»');
  await own.evaluate(() => document.querySelector('[data-idcopen]').click()); await until(own, () => !!document.querySelector('form[data-idcpick] input[value="pjring0001"]'));
  await own.evaluate(() => { document.querySelector('form[data-idcpick] input[value="pjring0001"]').click(); document.querySelector('form[data-idcpick] [type=submit]').click(); });
  check(await until(own, () => !!document.querySelector('.t-idocs a[href="#dc=pjring0001"]') && /FDV – Rehabilitering garderober/.test(document.querySelector('.t-idocs').textContent)), 'the ticked project is listed as a document, linked to Documentation');
  /* 2 Vedlikehold: tick the 255 tiltak, make a requirements project */
  await own.evaluate(BLD => { location.hash = '#lcc=' + BLD; }, BLD);
  check(await until(own, () => document.querySelectorAll('[data-vhtk]').length === 2, 20000), 'each tiltak has a tick');
  await own.evaluate(() => { const r = [...document.querySelectorAll('.vh-trow')].find(x => /255/.test(x.querySelector('.vh-code').textContent)); r.querySelector('[data-vhtk]').click(); });
  check(await until(own, () => { const bar = document.querySelector('[data-vhselbar]'); return bar && !bar.classList.contains('hide') && /1 tiltak valgt/.test(bar.textContent); }), 'the bar shows what is chosen');
  await own.evaluate(() => document.querySelector('[data-vh="mkpj"]').click());
  check(await until(own, () => { const f = document.querySelector('form[data-vhpjf]'); return f && /Tiltak 20\d\d – Prøveveien 1/.test(f.n.value) && f.querySelectorAll('input[name=l]').length >= 1 && /255/.test(f.textContent); }, 20000), 'the sheet has the name, the building and lines from the code');
  await shot(own, 'pjsheet');
  await own.evaluate(() => document.querySelector('form[data-vhpjf] [type=submit]').click());
  check(await until(own, () => { const r = [...document.querySelectorAll('.vh-trow')].find(x => /255/.test(x.querySelector('.vh-code').textContent)); return r && /Prosjekt: krav/.test(r.textContent) && !!r.querySelector('a.vh-pj[href^="#dr="]') && !r.querySelector('[data-vhtk]'); }, 20000), 'the tiltak shows «Prosjekt: krav» with a link, and no tick');
  const krav = await own.evaluate(() => document.querySelector('a.vh-pj').getAttribute('href').slice(4));
  /* «Legg til i …»: a tiltak ticked later goes into the same project (JP 2026-12-04 12:19) */
  await own.evaluate(() => { const r = [...document.querySelectorAll('.vh-trow')].find(x => /362/.test(x.querySelector('.vh-code').textContent)); r.querySelector('[data-vhtk]').click(); });
  await own.evaluate(() => document.querySelector('[data-vh="mkpj"]').click());
  check(await until(own, () => !!document.querySelector('form[data-vhpjf] [name=to][value=add]') && document.querySelectorAll('form[data-vhpjf] select[name=pj] option').length === 1, 20000), 'the sheet offers «Legg til i» the project made from tiltak');
  await own.evaluate(() => { const r = document.querySelector('form[data-vhpjf] [name=to][value=add]'); r.click(); r.dispatchEvent(new Event('change', { bubbles: true })); });
  check(await until(own, () => document.querySelector('.vh-pjnm').hidden && /Legg til/.test(document.querySelector('[data-vhpjgo]').textContent)), 'adding hides the name and the button says «Legg til»');
  await own.evaluate(() => document.querySelector('form[data-vhpjf] [type=submit]').click());
  check(await until(own, k => { const r = [...document.querySelectorAll('.vh-trow')].find(x => /362/.test(x.querySelector('.vh-code').textContent)); return r && !!r.querySelector('a.vh-pj[href="#dr=' + k + '"]'); }, 20000, krav), 'the later tiltak links to the same project');
  /* the project is started and its documents approved → the tiltak is done and leaves the plan's numbers */
  await own.evaluate(async (krav) => { await window.__teamDoc('dctl', { id: 'pjring0002', name: 'Tiltak – gulv', bid: '7001', krav, made: new Date().toISOString(), files: [{ id: 'fr9', name: '255_FDV_Nytt_gulv.pdf', lm: '2027-02-20', cc: { mp: 'Nytt Eksempelgulv 3 mm Gulvleverandør AS' } }], lines: [{ id: 'lr9', code: '255', type: 'FDV-dokumentasjon', st: 'ok', sa: '2027-03-01', files: ['fr9'] }] }); }, krav);
  await own.evaluate(BLD => { location.hash = '#lcc'; setTimeout(() => { location.hash = '#lcc=' + BLD; }, 300); }, BLD);
  check(await until(own, () => !![...document.querySelectorAll('.vh-trow .vh-code')].length && ![...document.querySelectorAll('.vh-trow .vh-code')].some(c => /^255/.test(c.textContent)) && /1 tiltak utført/.test((document.querySelector('.vh-done') || {}).textContent || ''), 20000), 'approved documentation: the tiltak is done and out of the plan');
  /* 3 LCC: «år igjen» and the product are offered from Documentation */
  await own.evaluate(BLD => { location.hash = '#lcc=' + BLD + '&a'; }, BLD);
  await until(own, () => !!document.querySelector('#lccRoot [data-step="1"]'), 20000);
  await own.evaluate(() => { document.querySelector('#lccRoot [data-step="1"]').click(); document.querySelector('#lccRoot [data-tab="alt"]').click(); });
  await until(own, () => [...document.querySelectorAll('#partList [data-sel]')].some(x => /255/.test(x.textContent)), 20000);
  await own.evaluate(() => [...document.querySelectorAll('#partList [data-sel]')].find(x => /255/.test(x.textContent)).click());
  check(await until(own, () => /levert 2027/.test((document.querySelector('#partRest .lcsug') || {}).textContent || '')), 'LCC suggests the years left from the newest delivery year');
  await own.evaluate(() => document.querySelector('[data-prestuse]').click());
  check(await until(own, () => { const i = document.querySelector('[data-prest]'); return i && i.value !== '' && /Fra Dokumentasjon/.test(document.querySelector('#partRest').textContent); }), '«Bruk» puts it in');
  check(await until(own, () => /Nytt Eksempelgulv/.test((document.querySelector('#opts .opt.chosen .oprod') || {}).textContent || '')), 'the chosen alternative is offered the product from the newest FDV');
  await own.evaluate(() => document.querySelector('[data-oprod]').click());
  check(await until(own, () => /Nytt Eksempelgulv/.test((document.querySelector('#opts .opt.chosen .onm') || {}).textContent || '') && !document.querySelector('#opts .opt.chosen .oprod')), '«Bruk som navn» names the alternative');
  /* 4 the building's page: documentation per part, gaps */
  await own.evaluate(BLD => { location.hash = '#bg=' + BLD; }, BLD);
  check(await until(own, () => { const c = document.querySelector('.t-bgdoc'); if (!c) return false; const rows = [...c.querySelectorAll('tbody tr')]; const r255 = rows.find(r => /^255/.test(r.cells[0].textContent)), r362 = rows.find(r => /^362/.test(r.cells[0].textContent)); return r255 && /Godkjent/.test(r255.textContent) && /Gulvoverflate/.test(r255.textContent) && !/Dekker/.test(r255.textContent) && r362 && r362.classList.contains('t-bggap') && /TG3/.test(r362.textContent); }, 20000), 'the building’s page lists FDV per part and marks findings without FDV');
  await own.evaluate(() => document.querySelector('[data-bgdf="gap"]').click());
  check(await until(own, () => { const rows = [...document.querySelectorAll('.t-bgdoc tbody tr')]; return rows.length >= 1 && rows.every(r => r.classList.contains('t-bggap')); }), '«Mangler» shows only the gaps');
  check(await own.evaluate(() => !/undefined|NaN|null/.test(document.querySelector('#app').innerText)), 'no undefined, NaN or null');
  await shot(own, 'bg');
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error(e); check(false, 'crashed: ' + e.message); srv.kill(); done(); });
