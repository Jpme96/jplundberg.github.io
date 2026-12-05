/* The audit of 5 Dec 2026 (JP "FIX IT ALL", claude/audit-team-2026-12-05.md): a building has one name and one count on every page, search finds
   the FDVU records, small amounts read in kroner, every sheet has its ✕ and keeps Save in view, the avvik list has its heads and the team's own
   types, the Avtaler tab, the building's responsible person, reminders that carry only an id and a time, the rest of the menu switches, a
   befaring whose building is not in the register, and a phone on which LCC and the building's page fit. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const http = require('http');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 860, U = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(U.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(120); } return false; }
const BLD = 'bdaudit0aaaaaaa1', BLD2 = 'bdaudit0aaaaaaa2', BLD3 = 'bdaudit0aaaaaaa3', Y0 = new Date().getFullYear();
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const errs = [], reminds = [];
  const ctx = await b.createBrowserContext(), own = await ctx.newPage();
  await own.setViewport({ width: 1440, height: 760 });
  await own.setCookie({ name: 'who', value: encodeURIComponent('owner@x.no'), domain: 'localhost', path: '/' });
  own.on('pageerror', e => errs.push(e.message));
  own.on('request', r => { if (/\/api\/remind$/.test(r.url()) && r.method() === 'PUT') reminds.push(r.postData() || ''); });
  await own.evaluateOnNewDocument(() => { if (!sessionStorage.getItem('keepLang')) localStorage.setItem('team.lang', 'nb'); window.print = () => {}; });
  await own.goto(U); await own.waitForSelector('form[data-form=setup]');
  await own.type('input[name=name]', 'Owner'); await own.type('input[name=pass]', 'owner-pass-1'); await own.type('input[name=pass2]', 'owner-pass-1');
  await own.click('button[type=submit]'); await until(own, () => !!document.querySelector('.t-tabs'), 20000);
  await own.evaluate(async (BLD, BLD2, BLD3, Y0) => {
    const P = window.__teamPut, d = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    await P('bld', BLD, { eid: '94001', en: 'Prøveveien 2', bid: '8101', bn: 'Hall A', adr: 'Prøveveien 2', bta: 1500, year: 1985, st: 'ib' });
    await P('bld', BLD2, { eid: '94001', en: 'Prøveveien 2', bid: '8102', bn: 'Hall B', adr: 'Prøveveien 2', bta: 900, st: 'ib', ns: '653', type: 'Svømmehall' });
    await P('bld', BLD3, { eid: '', en: '', bid: '8103', bn: 'Lagerbua', adr: 'Lagerbua', bta: 100, st: 'ib' });   /* no property number, and the name is the address */
    await P('insp', 'inaudit000000001', { v: 2, name: 'Prøveveien 2 – ' + Y0, bld: BLD, bid: '8101', date: d(-10), st: 'go', by: 'owner@x.no', revs: [], parts: [{ c: '262' }, { c: '362' }] });
    await P('inf', 'ifaudit000000001', { pi: 'inaudit000000001', code: '362', tg: 3, kg: 2, text: 'Viftemotor bråker', tt: [{ typ: 'rep', a: 'Ny viftemotor', c: 38000, p: 'now' }] });
    await P('insp', 'inaudit000000002', { v: 2, name: 'Utenforveien 9', bid: '9999', bname: 'Utenfor', address: 'Utenforveien 9', date: d(-3), st: 'go', by: 'owner@x.no', revs: [], parts: [] });
    await P('anl', 'anaudit000000001', { b: BLD, c: '362', n: 'Viftemotor teknisk rom', p: 'Testvifte TV-09', y: 2001, tg: 3, tgdt: d(-10), src: 'insp' });
    await P('ets', 'etaudit000000001', { b: BLD, a: 'anaudit000000001', c: '362', n: 'Service viftemotor', typ: '', iv: 12, next: d(40), who: 'drift', rem: 14, rep: 0, ck: [] });
    await P('avt', 'avaudit000000001', { n: 'Heisavtale', firm: 'Madeup Heis', b: '', to: d(400), opp: 0, kr: 12000 });
    await P('dds', 'ddaudit000000001', { typ: 'salg', b: BLD2, n: 'Salg av viftehallen', client: 'Madeup AS', st: 'go', ck: {}, own: [], sum: '' });
  }, BLD, BLD2, BLD3, Y0);
  /* one name, one count */
  await own.evaluate(() => { location.hash = '#fo'; });
  check(await until(own, () => /3 bygg på 1 eiendom · 1 uten eiendomsnummer/.test((document.querySelector('#fdRoot .fd-live') || {}).textContent || '')), 'Forvaltning counts 3 buildings on 1 property and says the one without a number');
  check(await own.evaluate(() => { const t = [...document.querySelectorAll('#fdRoot .fd-reg .fd-tr b')].map(x => x.textContent); return t.includes('Prøveveien 2 · Hall A') && t.includes('Lagerbua') && !t.some(x => /Lagerbua · Lagerbua/.test(x)); }), 'a building reads «address · name» – and never the same words twice');
  await own.evaluate(() => { location.hash = '#lcc'; });
  check(await until(own, () => /3 bygg på 1 eiendom · 1 uten eiendomsnummer/.test((document.querySelector('#vhRoot .vh-live') || {}).textContent || '') && /^Vedlikehold$/.test(document.querySelector('#vhRoot .vh-h1').textContent) && /FDVU/.test(document.querySelector('#vhRoot .t-kick').textContent), 20000), 'Vedlikehold counts the same, under the head the other FDVU pages have');
  check(await own.evaluate(() => [...document.querySelectorAll('#vhRoot .vh-row .vh-rn > b')].some(x => x.textContent === 'Prøveveien 2 · Hall A')), 'the portfolio uses the same name');
  check(await until(own, () => { const t = [...document.querySelectorAll('#vhRoot .vh-tile')].find(x => /Må gjøres nå/.test(x.textContent)); return t && /38\s000\s*kr/.test(t.querySelector('b').textContent) && !/mill/.test(t.querySelector('b').textContent); }), 'an amount under a million reads in kroner, not «0,04 mill.»');
  check(await own.evaluate(() => { const r = [...document.querySelectorAll('#vhRoot .vh-row')].find(x => /Hall B/.test(x.textContent)); return r && /Ingen tall/.test(r.textContent) && !r.querySelector('.stt') && parseFloat(r.querySelector('.vh-bar i').style.width) === 0; }), 'a building with no numbers has no «anslag» tag and no bar');
  await own.evaluate(BLD => { location.hash = '#bg=' + BLD; }, BLD);
  check(await until(own, () => (document.querySelector('.t-bghead h1') || {}).textContent === 'Prøveveien 2 · Hall A' && /bygg 8101/.test(document.querySelector('.t-bglive').textContent)), 'and so does the building’s own page, with the number in the line under');
  await own.evaluate(() => { location.hash = '#insp'; });
  check(await until(own, () => /Vedlikehold/.test((document.querySelector('.t-titlek h1') || {}).textContent || '') && /FDVU/.test(document.querySelector('.t-titlek .t-kick').textContent)), 'Befaringer has the same head');
  /* search */
  await own.evaluate(() => { location.hash = '#search=viftemotor'; });
  check(await until(own, () => { const t = document.querySelector('#app').textContent; return /Anlegg/.test(t) && /362 Viftemotor teknisk rom/.test(t) && /Service viftemotor/.test(t) && /362 Viftemotor bråker/.test(t); }), 'search finds the component, the check and the finding');
  await own.evaluate(() => { location.hash = '#search=viftehallen'; });
  check(await until(own, () => !!document.querySelector('#app a[href="#dd=ddaudit000000001"]')), 'and a buying/selling case');
  await own.evaluate(() => { location.hash = '#search=hall a'; });
  check(await until(own, () => !!document.querySelector('#app a[href="#bg=bdaudit0aaaaaaa1"]')), 'and a building');
  await own.evaluate(() => document.querySelector('#app a[href^="#drift=et&e="]') || (location.hash = '#search=service viftemotor'));
  await until(own, () => !!document.querySelector('#app a[href^="#drift=et&e="]'));
  await own.evaluate(() => document.querySelector('#app a[href^="#drift=et&e="]').click());
  check(await until(own, () => /Service viftemotor/.test((document.querySelector('.t-sheet h2') || {}).textContent || '') && location.hash === '#drift=et'), 'a check found in search opens on that check');
  /* sheets: the ✕, and Save in view on a low window */
  check(await own.evaluate(() => !!document.querySelector('.t-sheet > .t-shx')), 'the sheet has its ✕');
  await own.keyboard.press('Escape'); await sl(500);
  await own.evaluate(() => document.querySelector('#fdRoot [data-fd="etnew"]').click());
  await until(own, () => !!document.querySelector('form[data-fdform="et"]'));
  check(await own.evaluate(() => { const s = document.querySelector('.t-sheet'), bt = s.querySelector('form [type=submit]').getBoundingClientRect(), sr = s.getBoundingClientRect(); return s.scrollHeight > s.clientHeight + 20 && bt.bottom <= sr.bottom + 1 && bt.top >= sr.top; }), 'in a form taller than the window, Save stays in view');
  await own.keyboard.press('Escape'); await sl(500);
  /* avvik: heads, own types, the building's responsible person */
  await own.evaluate(() => { location.hash = '#overview'; }); await sl(500);
  await own.evaluate(() => document.querySelector('[data-act="settings"]').click()); await until(own, () => !!document.querySelector('.t-settabs'));
  await own.evaluate(() => [...document.querySelectorAll('.t-settabs button')].find(x => /Teamet/.test(x.textContent)).click());
  await until(own, () => !!document.querySelector('.t-sheet [data-act="fdlist"][data-k="avtyp"]'));
  await own.evaluate(() => document.querySelector('.t-sheet [data-act="fdlist"][data-k="avtyp"]').click());
  await until(own, () => !!document.querySelector('form[data-fdform="avtyp"]'));
  await own.evaluate(() => { const f = document.querySelector('form[data-fdform="avtyp"]'); f.r.value = 'Brann\nLeietaker\nbrann'; f.querySelector('[type=submit]').click(); });
  check(await until(own, () => { const r = window.__team.recs.cfgavtyp; return r && r.d && r.d.r.join('|') === 'Brann|Leietaker'; }), 'the team’s own avvik types are kept – the same one twice only once');
  await own.evaluate(async BLD => { const r = window.__team.recs[BLD]; await window.__teamPut('bld', BLD, Object.assign({}, r.d, { resp: 'owner@x.no' })); }, BLD);
  await own.evaluate(BLD => { location.hash = '#drift=av'; }, BLD);
  await until(own, () => !!document.querySelector('#fdRoot [data-fd="avnew"]'));
  await own.evaluate(() => document.querySelector('#fdRoot [data-fd="avnew"]').click());
  await until(own, () => !!document.querySelector('form[data-fdform="av"]'));
  check(await own.evaluate(() => { const f = document.querySelector('form[data-fdform="av"]'); return !!f.typ && [...f.typ.options].map(o => o.textContent).join('|') === '– ingen –|Brann|Leietaker'; }), 'a deviation can get one of the team’s types');
  await own.evaluate(BLD => { const f = document.querySelector('form[data-fdform="av"]'); f.text.value = 'Rømningsskilt mangler'; f.b.value = BLD; f.typ.value = 'Brann'; f.querySelector('[type=submit]').click(); }, BLD);
  check(await until(own, () => { const t = document.querySelector('#fdRoot .fd-av'); return t && !!t.querySelector('.fd-th') && /Ansvarlig/.test(t.querySelector('.fd-th').textContent) && /Rømningsskilt mangler/.test(t.textContent) && /Brann/.test(t.textContent) && !!document.querySelector('#fdRoot [data-fdaty]'); }), 'the list has its column heads, shows the type and can be filtered on it');
  await own.evaluate(BLD => { location.hash = '#bg=' + BLD; }, BLD);
  check(await until(own, () => /ansvarlig: /.test((document.querySelector('.t-bglive') || {}).textContent || '')), 'the building’s page names who is responsible');
  /* Avtaler */
  await own.evaluate(() => { location.hash = '#drift=avt'; });
  check(await until(own, () => /Avtaler/.test((document.querySelector('#fdRoot .t-ptabs [aria-selected="true"]') || {}).textContent || '') && !!document.querySelector('#fdRoot [data-fd="avtnew"]')), 'Drift has an Avtaler tab');
  await own.evaluate(() => document.querySelector('#fdRoot [data-fd="avtnew"]').click());
  await until(own, () => !!document.querySelector('form[data-fdform="avt"]'));
  await own.evaluate(BLD => { const f = document.querySelector('form[data-fdform="avt"]'), d = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); f.n.value = 'Serviceavtale ventilasjon'; f.firm.value = 'Madeup Ventilasjon AS'; f.b.value = BLD; f.from.value = d(-300); f.to.value = d(150); f.opp.value = '3'; f.kr.value = '48 000'; f.querySelector('[type=submit]').click(); }, BLD);
  check(await until(own, () => { const t = document.querySelector('#fdRoot .fd-avt'); return t && /Serviceavtale ventilasjon/.test(t.textContent) && /Madeup Ventilasjon AS/.test(t.textContent) && /48\s000 kr/.test(t.textContent) && /Si opp innen/.test(t.textContent); }), 'an agreement shows with its company, its yearly cost and the last day to give notice');
  check(await own.evaluate(() => /60\s000 kr/.test([...document.querySelectorAll('#fdRoot .fd-tile')].find(x => /Per år/.test(x.textContent)).textContent)), 'the tile sums what the running agreements cost a year');
  await own.evaluate(() => { location.hash = '#drift'; }); await until(own, () => !!document.querySelector('#fdRoot .fd-et [data-fdet]'));
  await own.evaluate(() => document.querySelector('#fdRoot .fd-et [data-fdet] b').click());
  await until(own, () => !!document.querySelector('.t-sheet [data-fd="etedit"]'));
  await own.evaluate(() => document.querySelector('.t-sheet [data-fd="etedit"]').click());
  await until(own, () => !!document.querySelector('form[data-fdform="et"] select[name=av]'));
  await own.evaluate(() => { const f = document.querySelector('form[data-fdform="et"]'); f.av.selectedIndex = 1; f.querySelector('[type=submit]').click(); });
  check(await until(own, () => /Madeup Ventilasjon AS/.test((document.querySelector('#fdRoot .fd-et') || {}).textContent || '')), 'a check done under the agreement shows the agreement’s company');
  /* reminders: only ids and times leave the device */
  check(await (async () => { for (let i = 0; i < 60 && !reminds.some(x => /etaudit000000001/.test(x) && /avaudit000000001/.test(x)); i++) await sl(200); const last = reminds[reminds.length - 1] || ''; let o = null; try { o = JSON.parse(last); } catch (e) {} return !!o && Array.isArray(o.r) && o.r.length === 2 && o.r.every(x => Object.keys(x).sort().join() === 'id,t' && x.t > Date.now()) && !/vifte|Service|Madeup|Heis/i.test(last); })(), 'the reminders for the check and the agreement are sent as an id and a time – nothing else');
  check((await own.evaluate(async () => { const r = await fetch('/api/remind', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-team': '1' }, body: JSON.stringify({ r: [{ id: 'etaudit000000001', t: Date.now() + 5 * 864e5, n: 'secret name' }, { id: 'bad id!', t: Date.now() + 864e5 }, { id: 'etaudit000000009', t: 5 }] }) }); return r.status + ' ' + JSON.stringify(await r.json()); })).startsWith('200 {"ok":true,"n":1,"next":'), 'the server keeps only valid reminders ahead in time');
  /* live check 15:45: no LCC label under 12 px, and the building page's LCC card has the whole row */
  await own.evaluate(BLD => { location.hash = '#ut=' + BLD; }, BLD);
  check(await until(own, () => { const t = [...document.querySelectorAll('#lccRoot .tile small, #lccRoot .pill, #lccRoot .src')].filter(e => e.offsetParent); return t.length > 3 && t.every(e => parseFloat(getComputedStyle(e).fontSize) >= 12); }, 25000), 'no label in the LCC is under 12 px');
  await own.evaluate(BLD => { location.hash = '#bg=' + BLD; }, BLD);
  check(await until(own, () => { const c = document.querySelector('.t-bggrid > .t-bglcc'), g = document.querySelector('.t-bggrid'); return c && g && c.getBoundingClientRect().width > g.getBoundingClientRect().width - 4; }), 'the building page’s LCC card has the whole row');
  /* the menu switches for the rest */
  await own.evaluate(() => { location.hash = '#overview'; }); await sl(400);
  await own.evaluate(() => document.querySelector('[data-act="settings"]').click()); await until(own, () => !!document.querySelector('.t-settabs'));
  await own.evaluate(() => [...document.querySelectorAll('.t-settabs button')].find(x => /Teamet/.test(x.textContent)).click());
  await until(own, () => !!document.querySelector('.t-sheet [data-pgoff="ut"]'));
  await own.evaluate(() => document.querySelector('.t-sheet [data-pgoff="ut"]').click());
  check(await until(own, () => ![...document.querySelectorAll('.t-tabs > button span')].some(s => s.textContent === 'Utvikling')), 'switching Utvikling off takes it out of the menu');
  await own.evaluate(() => document.querySelector('.t-sheet [data-pgoff="ut"]').click());
  check(await until(own, () => [...document.querySelectorAll('.t-tabs > button span')].some(s => s.textContent === 'Utvikling')), 'and on brings it back');
  await own.keyboard.press('Escape'); await sl(400); await own.evaluate(() => { const x = document.querySelector('.t-sheet [data-act="close"]'); if (x) x.click(); }); await sl(400);
  /* a befaring whose building is not in the register */
  await own.evaluate(() => { location.hash = '#in=inaudit000000002'; });
  check(await until(own, () => !!document.querySelector('[data-iregadd="inaudit000000002"]'), 20000), 'a befaring on a building outside the register offers to add it');
  await own.evaluate(() => document.querySelector('[data-iregadd]').click());
  check(await until(own, () => { const R = window.__team.recs, bl = Object.values(R).find(r => r && r.k === 'bld' && !r.del && r.d && r.d.bid === '9999'); return bl && R.inaudit000000002.d.bld === bl.id && !document.querySelector('[data-iregadd]'); }), 'one tap puts the building in the register and links the befaring to it');
  await own.evaluate(() => { location.hash = '#in=inaudit000000001'; });
  check(await until(own, () => /Prøveveien/.test(document.querySelector('#app').textContent) && !document.querySelector('[data-iregadd]'), 15000), 'a befaring on a known building is not asked');
  /* a phone: LCC's tiles two and two, and the building's page never wider than the screen – also after Vedlikehold was open */
  await own.setViewport({ width: 393, height: 852, isMobile: true, hasTouch: true }); await own.reload(); await sl(1200);
  if (await own.$('input[name=pass]')) { await own.type('input[name=pass]', 'owner-pass-1'); await own.click('button[type=submit]'); }
  await until(own, () => !!document.querySelector('.t-tabs'), 20000);
  await own.evaluate(BLD => { location.hash = '#ut=' + BLD; }, BLD);
  check(await until(own, () => { const g = document.querySelector('#lccRoot .tiles'); return g && getComputedStyle(g).gridTemplateColumns.trim().split(/\s+(?![^(]*\))/).length === 2; }, 30000), 'on a phone the LCC’s four numbers stand two and two');
  await own.evaluate(BLD => { location.hash = '#lcc=' + BLD; }, BLD); await until(own, () => !!document.querySelector('#vhRoot .vh-trow'), 20000);
  await own.evaluate(BLD => { location.hash = '#bg=' + BLD; }, BLD); await until(own, () => !!document.querySelector('.t-bgdoc') || !!document.querySelector('.t-bggrid')); await sl(800);
  check(await own.evaluate(() => innerWidth <= 394 && document.documentElement.scrollWidth <= 394 && [...document.querySelectorAll('.t-bggrid > *')].every(c => c.getBoundingClientRect().right <= 394)), 'the building’s page is never wider than the phone');
  await own.evaluate(() => { location.hash = '#fo'; });
  check(await until(own, () => { const t = document.querySelector('#fdRoot .t-ptabs'); return t && /gradient/.test(getComputedStyle(t).backgroundImage); }), 'a row of tabs that can scroll shows it');
  /* the rest (JP 2026-12-05 11:25): Vedlikehold's buttons after the tabs on a phone, the chart's amounts, the four on the phone's menu, the meeting editor's ✕, building types in English */
  await own.evaluate(() => { location.hash = '#lcc'; });
  check(await until(own, () => { const a = document.querySelector('#vhRoot .vh-acts'), t = document.querySelector('#vhRoot .t-ptabs'); return a && t && (t.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING) && !document.querySelector('#vhRoot .vh-top .vh-acts'); }, 20000), 'on a phone Vedlikehold’s buttons come after the tabs');
  await own.evaluate(BLD => { location.hash = '#lcc=' + BLD; }, BLD);
  check(await until(own, () => { const v = [...document.querySelectorAll('#vhRoot .vh-chart .vh-cv')].map(x => x.textContent); return v.length === 1 && /38\s000/.test(v[0]); }, 20000), 'with one year to pay in, the chart’s bar says its amount');
  await own.evaluate(() => { location.hash = '#overview'; }); await sl(600);
  check(await own.evaluate(() => { const n = document.querySelector('nav.t-tabs'); return !!n.querySelector('button.t-tov[data-go="fo"]') && !n.querySelector(':scope > button.t-tov[data-go="docs"]'); }), 'by default Forvaltning is under Mer on a phone');
  await own.evaluate(() => document.querySelector('[data-act="settings"]').click()); await until(own, () => !!document.querySelector('.t-sheet [data-phm]'));
  await own.evaluate(() => document.querySelector('.t-sheet [data-phm="fo"]').click()); await sl(300);
  check(await own.evaluate(() => document.querySelector('.t-sheet [data-phm="fo"]').getAttribute('aria-pressed') === 'false' && /Fire får plass/.test(document.getElementById('toast').textContent)), 'a fifth on the phone’s menu is refused – four fit');
  await own.evaluate(() => { document.querySelector('.t-sheet [data-phm="docs"]').click(); document.querySelector('.t-sheet [data-phm="fo"]').click(); }); await sl(400);
  check(await own.evaluate(() => { const n = document.querySelector('nav.t-tabs'); return !n.querySelector(':scope > button.t-tov[data-go="fo"]') && !!n.querySelector(':scope > button[data-go="fo"]') && !!n.querySelector('button.t-tov[data-go="docs"]') && JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /^team\.phm\./.test(k)))).includes('fo'); }), 'the four on the phone’s menu are yours to choose – Forvaltning in, Dokumentasjon under Mer, kept on this device');
  await own.evaluate(() => { const x = document.querySelector('.t-sheet .t-shx, .t-sheet [data-act="close"]'); if (x) x.click(); }); await sl(500);
  await own.setViewport({ width: 1440, height: 800 }); await own.evaluate(() => { sessionStorage.setItem('keepLang', '1'); localStorage.setItem('team.lang', 'en'); }); await own.reload(); await sl(1200);
  if (await own.$('input[name=pass]')) { await own.type('input[name=pass]', 'owner-pass-1'); await own.click('button[type=submit]'); }
  await until(own, () => !!document.querySelector('.t-tabs'), 20000);
  await own.evaluate(() => { location.hash = '#fo'; });
  check(await until(own, () => /Swimming pool building/.test((document.querySelector('#fdRoot .fd-reg') || {}).textContent || '') && !/Svømmehall/.test(document.querySelector('#fdRoot .fd-reg').textContent)), 'in English a building’s type reads in English');
  await own.evaluate(() => { location.hash = '#meetings'; }); await until(own, () => !!document.querySelector('[data-act="newMeeting"]'));
  await own.evaluate(() => document.querySelector('[data-act="newMeeting"]').click());
  check(await until(own, () => { const x = document.querySelector('.t-edsheet .t-shx[data-act="cancelEdit"]'); return x && x.getBoundingClientRect().width > 20; }), 'the meeting editor has the same ✕ as every other popup');
  await own.evaluate(() => document.querySelector('.t-edsheet .t-shx').click());
  check(await until(own, () => !document.querySelector('.t-edov:not(.ov-ghost)')), 'and it closes an untouched one without asking');
  check(await own.evaluate(() => !/undefined|NaN|\bnull\b/.test(document.querySelector('#app').innerText)), 'no undefined, NaN or null');
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error(e); check(false, 'crashed: ' + e.message); srv.kill(); done(); });
