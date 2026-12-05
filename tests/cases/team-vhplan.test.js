/* The plan you plan in (JP 2026-12-04 16:06, preview approved): change a tiltak's year and cost in the plan (the befaring stays), a status per tiltak
   (Bestilt, Utført, Ikke aktuelt with a reason – closed ones leave the numbers), split a tiltak, a tiltak from an older befaring is kept until someone decides,
   the LCC's chosen solution can replace the befaring's tiltak, a budget per year (a line in the chart, years over it said), and the portfolio per year.
   Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const http = require('http');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 820, U = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(U.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(120); } return false; }
const shot = async (pg, n) => { if (process.env.SHOT) await pg.screenshot({ path: '/tmp/tvp-' + n + '.png', fullPage: true }); };
const BLD = 'bdplan0aaaaaaaa1', Y0 = new Date().getFullYear();
const rowOf = c => [...document.querySelectorAll('.vh-trow')].find(r => (r.querySelector('.vh-code') || {}).textContent === c);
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
  await own.evaluate(async (BLD, Y0) => {
    await window.__teamPut('bld', BLD, { eid: '93001', en: 'Planveien 2', bid: '7101', bn: 'Hall', adr: 'Planveien 2', bta: 1500, year: 1985, st: 'ib' });
    await window.__teamPut('insp', 'inplan000000old1', { v: 2, name: 'Planveien 2 – 2024', bld: BLD, bid: '7101', date: (Y0 - 2) + '-05-10', st: 'done', by: 'owner@x.no', revs: [], parts: [{ c: '244' }] });
    await window.__teamPut('inf', 'ifplan0000000o01', { pi: 'inplan000000old1', code: '244', tg: 2, kg: 1, text: 'Pakninger', tt: [{ typ: 'rep', a: 'Skifte pakninger', c: 30000, p: 'y1' }] });
    await window.__teamPut('insp', 'inplan000000new1', { v: 2, name: 'Planveien 2', bld: BLD, bid: '7101', date: Y0 + '-11-20', st: 'go', by: 'owner@x.no', revs: [], parts: [{ c: '255' }, { c: '362' }] });
    await window.__teamPut('inf', 'ifplan0000000n01', { pi: 'inplan000000new1', code: '255', tg: 2, kg: 2, text: 'Slitt belegg', tt: [{ typ: 'rep', a: 'Nytt gulvbelegg', c: 150000, p: 'y3' }] });
    await window.__teamPut('inf', 'ifplan0000000n02', { pi: 'inplan000000new1', code: '362', tg: 3, kg: 2, text: 'Vifter slitt', tt: [{ typ: 'rep', a: 'Skifte vifter', c: 240000, p: 'now' }] });
  }, BLD, Y0);
  await own.evaluate(BLD => { location.hash = '#lcc=' + BLD; }, BLD);
  check(await until(own, () => document.querySelectorAll('.vh-trow').length === 3, 20000), 'the plan has the two new tiltak and the one from the older befaring');
  check(await own.evaluate(() => { const r = [...document.querySelectorAll('.vh-trow')].find(x => x.querySelector('.vh-code').textContent === '244'); return r && /Fra befaring 20\d\d/.test(r.textContent) && !!r.querySelector('[data-vhkeep]') && !!r.querySelector('[data-vhstset][data-v="na"]'); }), 'the older befaring’s tiltak is marked and offers Behold / Ikke aktuelt');
  /* change in the plan */
  await own.evaluate(new Function('return (' + rowOf + ')("255").querySelector("[data-vhed]").click()'));
  check(await until(own, () => !!document.querySelector('form[data-vhedf]')), 'the pen opens the plan’s own year and cost');
  await own.evaluate(Y0 => { const f = document.querySelector('form[data-vhedf]'); f.y.value = Y0 + 2; f.k.value = 200000; f.n.value = 'Tilbud fra entreprenør'; f.querySelector('[type=submit]').click(); }, Y0);
  check(await until(own, Y0 => { const r = [...document.querySelectorAll('.vh-trow')].find(x => x.querySelector('.vh-code').textContent === '255'); return r && /Endret i planen/.test(r.textContent) && /200[\s ]000 kr/.test(r.querySelector('.vh-kr').textContent) && /150[\s ]000 kr · \d{4}/.test((r.querySelector('.vh-kr s') || {}).textContent || '') && r.querySelector('.vh-kr small').textContent.includes(String(Y0 + 2)); }, 15000, Y0), 'the row shows the new year and cost, the befaring’s crossed out beside');
  await shot(own, 'edit');
  /* status */
  await own.evaluate(new Function('return (' + rowOf + ')("362").querySelector("[data-vhstm]").click()'));
  check(await until(own, () => document.querySelectorAll('.vh-stpop [data-vhstset]').length === 5 && document.querySelectorAll('.vh-stpop [data-vhstset][data-task]').length === 1), 'the status menu has four choices, and Bestilt with a task');
  await own.evaluate(() => document.querySelector('.vh-stpop [data-vhstset][data-v="ord"]').click());
  check(await until(own, () => { const r = [...document.querySelectorAll('.vh-trow')].find(x => x.querySelector('.vh-code').textContent === '362'); return r && /Bestilt/.test(r.querySelector('.vh-acts').textContent); }), 'Bestilt shows on the row');
  await own.evaluate(new Function('return (' + rowOf + ')("362").querySelector("[data-vhstm]").click()')); await until(own, () => !!document.querySelector('.vh-stpop [data-vhstset][data-task]'));
  await own.evaluate(() => document.querySelector('.vh-stpop [data-vhstset][data-task]').click());
  check(await until(own, () => Object.values(window.__team.recs).some(r => r.k === 'action' && !r.del && r.d && /362/.test(r.d.text || '') && r.d.done === false && !r.d.avv && !!r.d.owner)), 'Bestilt with a task puts one of your own in Oppgaver');
  await own.evaluate(new Function('return (' + rowOf + ')("362").querySelector("[data-vhstm]").click()'));
  await until(own, () => !!document.querySelector('.vh-stpop'));
  await own.evaluate(() => document.querySelector('.vh-stpop [data-vhstset][data-v="done"]').click());
  check(await until(own, () => ![...document.querySelectorAll('.vh-trow .vh-code')].some(c => c.textContent === '362') && /1 tiltak utført/.test((document.querySelector('.vh-done') || {}).textContent || '')), 'Utført leaves the open list and the numbers');
  /* Angre */
  await own.evaluate(() => { const u = document.querySelector('#toast .t-undo'); if (u) u.click(); });
  check(await until(own, () => [...document.querySelectorAll('.vh-trow .vh-code')].some(c => c.textContent === '362')), 'Angre brings it back');
  /* Ikke aktuelt with a reason, for the old one */
  await own.evaluate(new Function('return (' + rowOf + ')("244").querySelector("[data-vhstset][data-v=na]").click()'));
  check(await until(own, () => !!document.querySelector('form[data-vhnaf] select[name=w]')), 'Ikke aktuelt asks for a reason');
  await own.evaluate(() => { const f = document.querySelector('form[data-vhnaf]'); f.w.value = 'Ikke lenger nødvendig'; f.querySelector('[type=submit]').click(); });
  check(await until(own, () => ![...document.querySelectorAll('.vh-trow .vh-code')].some(c => c.textContent === '244')), 'the old tiltak leaves the plan');
  await own.evaluate(() => document.querySelector('[data-vhseg="tf"] [data-v="closed"]').click());
  check(await until(own, () => { const r = [...document.querySelectorAll('.vh-trow')].find(x => x.querySelector('.vh-code').textContent === '244'); return r && r.classList.contains('vh-closed') && /Ikke lenger nødvendig/.test(r.textContent); }), 'the closed filter shows it with its reason');
  await own.evaluate(() => document.querySelector('[data-vhseg="tf"] [data-v="open"]').click());
  /* split */
  await own.evaluate(new Function('return (' + rowOf + ')("362").querySelector("[data-vhed]").click()'));
  await until(own, () => !!document.querySelector('[data-vhsplit]'));
  if (process.env.DBG) console.log(await own.evaluate(() => [...document.querySelectorAll('[data-vhsplit]')].map(b => b.dataset.vhsplit + ':' + (b.closest('.ov-ghost') ? 'ghost' : 'live')).join(',')));
  await own.evaluate(() => [...document.querySelectorAll('[data-vhsplit]')].filter(b => !b.closest('.ov-ghost')).pop().click());
  const spOk = await until(own, () => [...document.querySelectorAll('.vh-trow .vh-code')].filter(c => c.textContent === '362').length === 2 && [...document.querySelectorAll('.vh-trow')].some(r => /Delt/.test(r.textContent)), 30000); check(spOk, 'a split gives two rows for the part');
  if (!spOk) console.log('     DBG2 ' + await own.evaluate(() => JSON.stringify({ toast: (document.getElementById('toast') || {}).textContent, sheet: (document.querySelector('.t-sheet') || {}).className, sp: Object.values(window.__team.recs).filter(r => r.k === 'lcc' && r.d && r.d.vp).map(r => [r.id, r.v, r.d.vp.sp, r.d.vp.ed]), rows: [...document.querySelectorAll('.vh-trow')].map(c => c.querySelector('.vh-code').textContent + (/Delt/.test(c.textContent) ? 'D' : '')).join(), hash: location.hash, tf: (document.querySelector('[data-vhseg="tf"] .on') || {}).textContent, splitBtns: document.querySelectorAll('[data-vhsplit]').length })));
  if (process.env.DBG) console.log('SPLIT', await own.evaluate(BLD => JSON.stringify({ rows: [...document.querySelectorAll('.vh-trow')].map(r => r.querySelector('.vh-code').textContent + ':' + r.textContent.slice(0, 60)), vp: (Object.values(window.__team.recs).find(r => r && r.k === 'lcc' && r.d && r.d.bid === BLD) || {}).d, sheet: !!document.querySelector('.t-sheet') }), BLD));
  /* budget */
  await own.evaluate(() => document.querySelector('[data-vhbud]').click());
  await until(own, () => !!document.querySelector('form[data-vhbudf]'));
  await own.evaluate(() => { const f = document.querySelector('form[data-vhbudf]'); f.v.value = 100000; f.querySelector('[type=submit]').click(); });
  check(await until(own, () => !!document.querySelector('.vh-chart .vh-budl') && /over budsjettet/.test(document.querySelector('.vh-over').textContent) && /Budsjett 100/.test(document.querySelector('[data-vhbud]').textContent)), 'the budget is a line in the chart and the years over it are said');
  /* «Tilpass til budsjettet» (JP 2026-12-05 19:46): a suggestion you tick, nothing saved before the button, Angre after */
  check(await until(own, () => !!document.querySelector('.vh-over [data-vhfit]')), 'a year over the budget offers «Tilpass til budsjettet»');
  const before = await own.evaluate(() => JSON.stringify(Object.values(window.__team.recs).filter(r => r.k === 'lcc' && !r.del).map(r => (r.d.vp || {}).ed || {})));
  await own.evaluate(() => document.querySelector('[data-vhfit]').click());
  check(await until(own, () => !!document.querySelector('.vh-fit [data-vhfitgo]')), 'it opens a sheet with the suggestion');
  check(await own.evaluate(b4 => /Ingenting kan flyttes/.test(document.querySelector('.vh-fit').textContent) && document.querySelector('[data-vhfitgo]').disabled && JSON.stringify(Object.values(window.__team.recs).filter(r => r.k === 'lcc' && !r.del).map(r => (r.d.vp || {}).ed || {})) === b4, before), 'a tiltak bigger than the budget is not pushed on – nothing can be moved, nothing saved');
  await own.evaluate(() => document.querySelector('.t-sheet [data-act="close"]').click()); await until(own, () => !document.querySelector('.vh-fit'));
  /* two real rows in one year, a third that is ordered, one TG 3: the least urgent that fits moves to the first year with room */
  const keys = await own.evaluate(() => [...document.querySelectorAll('.vh-trow [data-vhed]')].map(b => b.dataset.vhed));
  await own.evaluate(k => { const m = (key, o) => Object.assign({ key, code: '2' + o.n, part: 'Del ' + o.n, a: 'Tiltak ' + o.n, yy: 2, y: 2, w: 0, kr: 60000, tg: 1, st: 'plan' }, o);
    window.__vhFit = [m(k[0], { n: 1, kr: 70000, tg: 2 }), m(k[1] || 'x|1', { n: 2, kr: 60000, tg: 1 }), m('x|2', { n: 3, st: 'ord', tg: 0 }), m('x|3', { n: 4, tg: '3', kr: 10000 }), m('x|4', { n: 5, yy: 3, y: 3, kr: 90000 })]; }, keys);
  await own.evaluate(() => document.querySelector('[data-vhfit]').click()); await until(own, () => !!document.querySelector('.vh-fit [data-vhfitmv]'));
  const fit = await own.evaluate(() => ({ rows: [...document.querySelectorAll('.vh-fit .vh-fitr')].map(r => r.textContent.replace(/\s+/g, ' ')), btn: document.querySelector('[data-vhfitgo]').textContent, stay: document.querySelector('.vh-fit').textContent }));
  check(fit.rows.length === 2 && /Del 2/.test(fit.rows[0] + fit.rows[1]) && /Del 1/.test(fit.rows[0] + fit.rows[1]) && /Flytt 2 tiltak/.test(fit.btn), 'the two movable ones are offered, least urgent first to fit – ' + JSON.stringify(fit.rows));
  check(fit.rows.some(r => new RegExp((Y0 + 2) + ' → ' + (Y0 + 4)).test(r)) && fit.rows.some(r => new RegExp((Y0 + 2) + ' → ' + (Y0 + 5)).test(r)), 'each goes to the first year with room (the year after is full)');
  check(/Flyttes ikke:[^.]*bestilt/.test(fit.stay) && /TG 3/.test(fit.stay) && !fit.rows.some(r => /Del 3|Del 4/.test(r)), 'ordered and TG 3 are never offered, and it says so');
  await own.evaluate(() => document.querySelectorAll('.vh-fit [data-vhfitmv]')[1].click());
  check(await until(own, () => /Flytt 1 tiltak/.test(document.querySelector('[data-vhfitgo]').textContent)), 'unticking one takes it out of the move');
  const moved = await own.evaluate(() => document.querySelector('.vh-fit [data-vhfitmv]:checked').dataset.vhfitmv);
  await own.evaluate(() => { document.querySelector('[data-vhfitgo]').click(); window.__vhFit = null; });
  check(await until(own, a => { const eds = Object.values(window.__team.recs).filter(r => r.k === 'lcc' && !r.del).map(r => (r.d.vp || {}).ed || {}); return eds.some(e => e[a[0]] && e[a[0]].y >= a[1] + 4) && !document.querySelector('.vh-fit'); }, 10000, [moved, Y0]), '«Flytt» sets the plan’s own year on the ticked tiltak only');
  /* as few moves as it takes (live walk 2026-12-05): 150 000 in a year with 100 000 to spend – the 50 000 one alone, not two */
  await own.evaluate(k => { const m = (key, o) => Object.assign({ key, code: '3' + o.n, part: 'Post ' + o.n, a: 'Tiltak ' + o.n, yy: 2, y: 2, w: 0, tg: 1, st: 'plan' }, o);
    window.__vhFit = [m(k[0], { n: 1, kr: 40000 }), m(k[1] || 'y|1', { n: 2, kr: 50000 }), m('y|2', { n: 3, kr: 60000, st: 'ord' })]; }, keys);
  await own.evaluate(() => document.querySelector('[data-vhfit]').click()); await until(own, () => !!document.querySelector('.vh-fit [data-vhfitmv]'));
  const one = await own.evaluate(() => [...document.querySelectorAll('.vh-fit .vh-fitr')].map(r => r.textContent.replace(/\s+/g, ' ')));
  check(one.length === 1 && /Post 2/.test(one[0]), 'one move when one is enough – ' + JSON.stringify(one));
  await own.evaluate(() => { window.__vhFit = null; document.querySelector('.t-sheet [data-act="close"]').click(); }); await until(own, () => !document.querySelector('.vh-fit'));
  check(await own.evaluate(() => { const r = [...document.querySelectorAll('.vh-trow')].find(x => /TG ?3/.test(x.textContent)); return !r || !r.querySelector('[data-vhwait]'); }), 'a TG 3 tiltak is never offered «Vent 3 år»');
  check(await own.evaluate(() => /Dagens kroner, ekskl\. mva/.test(document.querySelector('.vh-kr0').textContent)), 'today’s kroner is said under the chart');
  await shot(own, 'plan');
  if (process.env.DBG) console.log(await own.evaluate(() => { const g = (q, p) => { const e = document.querySelector(q); if (!e) return q + ' none'; const c = getComputedStyle(e); return q + ' ' + p.map(x => x + '=' + c[x]).join(' ') + ' rect=' + JSON.stringify(e.getBoundingClientRect()); }; return [g('.vh-pen', ['borderTopWidth', 'borderTopStyle', 'backgroundColor']), g('.vh-budl', ['borderTopWidth', 'borderTopStyle', 'position', 'bottom']), g('.vh-lnk', ['borderTopWidth']), [...document.styleSheets].map(x => x.href).join(',')].join('\n'); }));
  /* the LCC's choice */
  await own.evaluate(BLD => { location.hash = '#lcc=' + BLD + '&a'; }, BLD);
  await until(own, () => !!document.querySelector('#lccRoot [data-step="1"]') && !!document.querySelector('#lccRoot [data-tab="alt"]'), 20000);
  await own.evaluate(() => { document.querySelector('#lccRoot [data-step="1"]').click(); document.querySelector('#lccRoot [data-tab="alt"]').click(); });
  await until(own, () => [...document.querySelectorAll('#partList [data-sel]')].some(x => /255/.test(x.textContent)), 20000);
  await own.evaluate(() => [...document.querySelectorAll('#partList [data-sel]')].find(x => /255/.test(x.textContent)).click());
  await until(own, () => document.querySelectorAll('#opts [data-use]').length >= 2);
  await own.evaluate(() => { const u = [...document.querySelectorAll('#opts [data-use]')]; u[u.length - 1].click(); });
  /* LCC: Avansert (Pakker, Prosjektkostnad, Hva om, Klima behind a fold), the team's price list, the example figures on the report */
  check(await own.evaluate(() => { const pak = document.querySelector('#lccRoot .tabs [data-tab="pak"]'), adv = document.querySelector('#lccRoot .tabs [data-lcadv]'); return pak.classList.contains('off') && adv && !adv.classList.contains('off') && /Avansert \(1\)/.test(adv.textContent); }), 'Pakker sits behind «Avansert (1)» in its step');
  await own.evaluate(() => document.querySelector('#lccRoot .tabs [data-lcadv]').click());
  check(await own.evaluate(() => !document.querySelector('#lccRoot .tabs [data-tab="pak"]').classList.contains('off') && /Skjul avansert/.test(document.querySelector('#lccRoot [data-lcadv]').textContent)), '«Avansert» shows Pakker, and the choice can be taken back');
  await own.evaluate(() => document.querySelector('#lccRoot .tabs [data-lcadv]').click());
  await own.evaluate(() => window.__teamPut('cfg', 'cfglccpris', { r: [{ c: '255', n: 'Vinylbelegg komplett', u: 'm²', p: 650, L: 25, mt: 0 }, { c: '36', n: 'Ventilasjon generelt', u: 'stk', p: 1000, L: 0, mt: 0 }], src: 'priser.csv', at: '2026-12-04' }));
  await own.evaluate(() => { window.TeamLcc.refresh(); const b = document.querySelector('#lccRoot .tabs [data-tab="alt"]'); b.click(); });
  check(await until(own, () => !!document.querySelector('#optBtns [data-lpmenu]') && document.querySelectorAll('#optBtns [data-lprow]').length === 1), 'the building part offers its price from the team’s price list');
  const nOpt = await own.evaluate(() => document.querySelectorAll('#opts .opt').length);
  await own.evaluate(() => { document.querySelector('#optBtns [data-lpmenu]').click(); document.querySelector('#optBtns [data-lprow]').click(); });
  check(await until(own, () => !!document.querySelector('.ask-in')), 'it asks for the quantity');
  await own.evaluate(() => { const i = document.querySelector('.ask-in'); i.value = '200'; document.querySelector('.ask-ok').click(); });
  check(await until(own, n => document.querySelectorAll('#opts .opt').length === n + 1 && /prisliste: 200 m² à 650 kr/.test(document.querySelector('#opts .opt:last-child').textContent) && /130[\s ]000/.test(document.querySelector('#opts .opt:last-child').textContent), 15000, nOpt), 'a new alternative with 200 m² × 650 kr from the price list');
  await own.evaluate(() => document.querySelector('#lccRoot [data-step="3"]').click());
  await own.evaluate(() => { const b = document.querySelector('#lccRoot .tabs [data-tab="rap"]'); if (b) b.click(); });
  check(await until(own, () => /av \d+ valgte priser er eksempeltall/.test((document.querySelector('#repEx') || {}).textContent || '') && /eksempeltall/.test((document.querySelector('#lccRoot .cvex') || {}).textContent || '')), 'the report says how many chosen prices are example figures');
  await own.evaluate(() => document.querySelector('#repXls').click());
  check(await until(own, () => /fortsatt eksempeltall/.test(document.body.textContent) && !!document.querySelector('.ask-no')), 'a download asks first while example figures are in');
  await own.evaluate(() => { document.querySelector('.ask-no').click(); });
  check(await until(own, () => !document.querySelector('#lccRoot [data-pane="alt"]').classList.contains('hide')), '«Sett inn egne priser først» goes to the alternatives');
  await own.evaluate(() => [...document.querySelectorAll('#partList [data-sel]')].find(x => /255/.test(x.textContent)).click());
  await until(own, () => document.querySelectorAll('#opts [data-use]').length >= 2);
  await own.evaluate(() => { const u = [...document.querySelectorAll('#opts [data-use]')]; u[u.length - 2].click(); });
  /* NS 3453 (JP 2026-12-04 20:04): quantity × unit price per part (1 RS for a total), the ladder 1–13, mva inside or outside, the Excel */
  await own.evaluate(() => { document.querySelector('#lccRoot [data-step="2"]').click(); });
  await own.evaluate(() => { const a = document.querySelector('#lccRoot .tabs [data-lcadv]'); if (!/Skjul/.test(a.textContent)) a.click(); document.querySelector('#lccRoot .tabs [data-tab="proj"]').click(); });
  check(await until(own, () => document.querySelectorAll('#pjQty [data-pq]').length >= 1 && /RS/.test([...document.querySelectorAll('#pjQty [data-pu]')].map(i => i.value).join(' '))), 'Prosjektkostnad lists the chosen parts with quantity and unit – a total is 1 RS');
  const rsRow = await own.evaluate(() => { const i = [...document.querySelectorAll('#pjQty [data-pu]')].find(x => x.value === 'RS'); const tr = i.closest('tr'); return { k: i.dataset.pu, sum: tr.querySelector('.pjs').textContent }; });
  await own.evaluate(k => { const i = document.querySelector('#pjQty [data-pq="' + k + '"]'); i.value = '4'; i.dispatchEvent(new Event('change', { bubbles: true })); }, rsRow.k);
  check(await until(own, r => { const u = document.querySelector('#pjQty [data-pu="' + r.k + '"]'); return u && u.value === 'm²' && u.closest('tr').querySelector('.pjs').textContent === r.sum; }, 15000, rsRow), 'a quantity on a rund sum keeps the total and works out the unit price');
  await own.evaluate(k => { const i = document.querySelector('#pjQty [data-pup="' + k + '"]'); i.value = '1000'; i.dispatchEvent(new Event('change', { bubbles: true })); }, rsRow.k);
  check(await until(own, r => { const tr = document.querySelector('#pjQty [data-pu="' + r.k + '"]').closest('tr'); return /4[\s ]000 kr/.test(tr.querySelector('.pjs').textContent) && /Egen pris/.test(tr.textContent); }, 15000, rsRow), 'a unit price makes the sum quantity × price, marked as an own price');
  const tile = () => own.evaluate(() => document.querySelectorAll('#pjTiles .tile b')[1].textContent);
  await own.evaluate(() => document.querySelector('#pjMi [data-pjmi="0"]').click()); const pk0 = await tile();
  await own.evaluate(() => document.querySelector('#pjMi [data-pjmi="1"]').click()); const pk1 = await tile();
  check(pk0 !== pk1, 'Med mva changes the project cost (' + pk0 + ' → ' + pk1 + ')');
  check(await own.evaluate(() => document.querySelectorAll('#pjRows tr.sum, #pjRows tr.tot').length >= 5 && !/^10 Merverdiavgift/m.test(document.querySelector('#pjRows').innerText)), 'the ladder starts short – only the levels');
  await own.evaluate(() => document.querySelector('#pjRows [data-pjall]').click());
  check(await until(own, () => { const t = document.querySelector('#pjRows').innerText; return /10 Merverdiavgift/.test(t) && /11 Forventet tillegg/.test(t) && /Basiskostnad/.test(t) && /13 Prisregulering/.test(t) && /Huskostnad/.test(t); }), '«Vis alle kontoer» shows accounts 01–13 with Huskostnad and Basiskostnad');
  await shot(own, 'proj');
  check(await own.evaluate(async () => { const b = window.TeamLcc._ns3453(); const t = await b.text(); return b.size > 1000 && /KOSTNADSRAMME INKLUSIVE PRISREGULERING/.test(t) && /BASISKOSTNAD/.test(t) && /<f>/.test(t) && /RS|m²/.test(t); }), 'the NS 3453 Excel has the ladder with formulas');
  await own.evaluate(() => document.querySelector('#pjMi [data-pjmi="0"]').click());
  await sl(1500); await own.evaluate(() => window.TeamLcc && window.TeamLcc.save && window.TeamLcc.save());
  await sl(800);
  await own.evaluate(() => { const b = document.querySelector('[data-vhmode="vp"]'); if (b) b.click(); });
  check(await until(own, () => { const r = [...document.querySelectorAll('.vh-trow')].find(x => x.querySelector('.vh-code').textContent === '255'); return r && !!r.querySelector('.vh-lccl [data-vhuse][data-v="1"]'); }, 20000), 'the plan offers the LCC’s chosen solution');
  await own.evaluate(new Function('return (' + rowOf + ')("255").querySelector(".vh-lccl [data-vhuse]").click()'));
  check(await until(own, () => { const r = [...document.querySelectorAll('.vh-trow')].find(x => x.querySelector('.vh-code').textContent === '255'); return r && /Fra LCC/.test(r.textContent) && /valgt i LCC/.test(r.textContent) && !!r.querySelector('.vh-lccl [data-vhuse][data-v="0"]'); }), '«Bruk LCC-valget» puts the chosen solution in the plan, with the way back');
  /* the portfolio per year */
  await own.evaluate(() => { location.hash = '#lcc'; });
  await until(own, () => !!document.querySelector('[data-vhseg="pv"] [data-v="year"]'), 20000);
  await own.evaluate(() => document.querySelector('[data-vhseg="pv"] [data-v="year"]').click());
  check(await until(own, () => document.querySelectorAll('.vh-yr').length === 10 && !!document.querySelector('.vh-yr [data-vhb]') && /budsjett/i.test(document.querySelector('.vh-yhint').textContent)), 'Per år lists ten years with the buildings and the budget');
  await shot(own, 'year');
  check(await own.evaluate(() => !/undefined|NaN|\bnull\b/.test(document.querySelector('#app').innerText)), 'no undefined, NaN or null');
  /* a phone */
  await own.setViewport({ width: 393, height: 852, isMobile: true, hasTouch: true });
  await own.evaluate(BLD => { location.hash = '#lcc=' + BLD + '&a'; }, BLD);
  await until(own, () => !!document.querySelector('#lccRoot [data-step="1"]'), 20000);
  await own.evaluate(() => { document.querySelector('#lccRoot [data-step="1"]').click(); document.querySelector('#lccRoot [data-tab="alt"]').click(); });
  await until(own, () => [...document.querySelectorAll('#partList [data-sel]')].some(x => /255/.test(x.textContent)), 15000);
  if (process.env.DBG) await own.evaluate(() => { const o = document.querySelector('#opts'); window.__lg = []; new MutationObserver(() => window.__lg.push('mut sl=' + o.scrollLeft + ' k=' + o.__k)).observe(o, { childList: true }); o.addEventListener('scroll', () => window.__lg.push('scr ' + o.scrollLeft)); new MutationObserver(m => window.__lg.push('attr ' + m.map(x => x.target.id || x.target.className).join('|') + ' cw=' + o.clientWidth)).observe(document.querySelector('#lccRoot'), { attributes: true, subtree: true, attributeFilter: ['class', 'hidden'] }); });
  await own.evaluate(() => [...document.querySelectorAll('#partList [data-sel]')].find(x => /255/.test(x.textContent)).click());
  check(await until(own, () => { const o = document.querySelector('#opts'), d = document.querySelector('#optDots'); return o && getComputedStyle(o).display === 'flex' && getComputedStyle(o).overflowX === 'auto' && d && !d.classList.contains('hide') && /av \d+/.test(d.textContent) && document.documentElement.scrollWidth <= innerWidth + 1; }), 'on a phone the alternatives are one card at a time with «n av m»');
  check(await until(own, () => { const o = document.querySelector('#opts'), r = o.getBoundingClientRect(), c = [...o.children].find(x => { const b = x.getBoundingClientRect(); return b.left >= r.left - 2 && b.left < r.left + r.width / 2; }); return !!c && c.classList.contains('chosen'); }), 'the chosen alternative is the card in view');
  if (process.env.DBG) console.log(await own.evaluate(() => { const o = document.querySelector('#opts'); return JSON.stringify({ sl: o.scrollLeft, sw: o.scrollWidth, cw: o.clientWidth, k: o.__k, ch: [...o.children].map(c => [c.offsetLeft, c.getBoundingClientRect().left | 0, c.classList.contains('chosen')]), ol: o.getBoundingClientRect().left | 0, dots: document.querySelector('#optDots').textContent, lg: (window.__lg || []).slice(-40) }); }));
  await shot(own, 'lccphone');
  await own.evaluate(() => { document.querySelector('#lccRoot [data-step="2"]').click(); document.querySelector('#lccRoot .tabs [data-tab="proj"]').click(); });
  check(await until(own, () => document.querySelectorAll('#pjQty [data-pq]').length >= 1 && document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('#pjQty input, #pjRows input, #pjRows td.n, #pjTiles .tile')].every(i => i.getBoundingClientRect().right <= innerWidth + 1)), 'Prosjektkostnad fits a phone');
  await shot(own, 'projphone');
  await own.evaluate(BLD => { location.hash = '#lcc=' + BLD; }, BLD);
  await until(own, () => !!document.querySelector('.vh-other'), 15000); await own.evaluate(() => (document.querySelector('[data-vhmode="vp"]') || { click() {} }).click());
  check(await until(own, () => document.querySelectorAll('.vh-trow').length >= 2 && document.documentElement.scrollWidth <= innerWidth + 1, 15000), 'the plan fits a phone');
  await shot(own, 'phone');
  if (process.env.DBG) console.log(await own.evaluate(BLD => JSON.stringify({ ti: !!window.TeamInsp, po: window.TeamInsp && window.TeamInsp.planOf ? window.TeamInsp.planOf('inplan000000new1') : 'none', rows: [...document.querySelectorAll('.vh-trow')].length }), BLD));
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error(e); check(false, 'crashed: ' + e.message); srv.kill(); done(); });
