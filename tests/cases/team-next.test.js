/* «Neste steg» (JP 2026-12-05 17:07 – flow): a building's page says what is waiting, most urgent first, read from the befaring, the plan and Drift,
   and each line takes you to where it is fixed; Oversikt lists the buildings where something is overdue or about to be – yours first when you
   are responsible for any. Nothing is done by itself. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const http = require('http');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 900, U = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(U.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(120); } return false; }
const B1 = 'bdnext00aaaaaaa1', B2 = 'bdnext00aaaaaaa2', B3 = 'bdnext00aaaaaaa3';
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
  /* ---- a new team: the admin's first steps ---- */
  await own.evaluate(() => { window.__setupTest = true; location.hash = '#overview'; window.__team.lastHtml = ''; }); await own.evaluate(() => { location.hash = '#act'; }); await sl(300); await own.evaluate(() => { location.hash = '#overview'; });
  check(await until(own, () => { const c = document.querySelector('.t-setup'); return c && /Kom i gang/.test(c.textContent) && /0 av 4 gjort/.test(c.textContent) && c.querySelectorAll('.t-setupl li').length === 4; }), 'a new team’s admin sees «Kom i gang» with four steps');
  check(await own.evaluate(() => { const li = document.querySelector('.t-setupl li.now'); return li && /Legg inn byggene/.test(li.textContent) && !!li.querySelector('[data-bgimp="open"]') && document.querySelectorAll('.t-setupl .t-setupb').length === 1; }), 'the first step is the one to do now, with Importer and + Nytt bygg');
  await own.evaluate(() => document.querySelector('.t-setupl [data-bgimp="open"]').click());
  check(await until(own, () => /Importer bygg/.test((document.querySelector('.t-sheet.im-sh h2') || {}).textContent || '')), 'Importer opens the import of buildings');
  await own.evaluate(() => document.querySelector('.im-sh .t-shx').click()); await until(own, () => !document.querySelector('.t-sheet.im-sh:not(.ov-ghost)'));
  await own.evaluate(async (B1, B2, B3) => { const P = window.__teamPut, d = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    await P('bld', B1, { eid: '96001', en: 'Nesteveien 1', bid: '8401', bn: 'Skolen', adr: 'Nesteveien 1', bta: 1000, st: 'ib' });
    await P('bld', B2, { eid: '96001', en: 'Nesteveien 1', bid: '8402', bn: 'Hallen', adr: 'Nesteveien 3', bta: 600, st: 'ib' });
    await P('bld', B3, { eid: '96002', en: 'Roligveien 2', bid: '8403', bn: 'Lageret', adr: 'Roligveien 2', bta: 200, st: 'ib' });
    await P('insp', 'innext0000000001', { v: 2, name: 'Nesteveien 1 – ferdig', bld: B1, bid: '8401', date: d(-30), st: 'done', by: 'owner@x.no', revs: [], parts: [{ c: '362' }] });
    await P('inf', 'ifnext0000000001', { pi: 'innext0000000001', code: '362', tg: 3, kg: 3, text: 'Aggregat lekker', tt: [{ typ: 'rep', a: 'Bytte aggregat', c: 250000, p: 'now' }] });
    await P('ets', 'etnext0000000001', { b: B1, a: '', c: '54', n: 'Brannalarm', typ: '', iv: 12, next: d(-5), who: 'drift', rem: 14, rep: 0, ck: [] });
    await P('ets', 'etnext0000000002', { b: B1, a: '', c: '62', n: 'Heis', typ: '', iv: 12, next: d(10), who: 'drift', rem: 14, rep: 0, ck: [] });
    await P('action', 'anext00000000001', { text: 'Rømningsvei sperret', owner: 'owner@x.no', due: d(20), done: false, meeting: '', doc: '', insp: '', avv: { b: B1, a: '', c: '', sev: 'pal', where: 'Kjeller' } });
    await P('insp', 'innext0000000002', { v: 2, name: 'Nesteveien 3 – pågår', bld: B2, bid: '8402', date: d(-1), st: 'go', by: 'owner@x.no', revs: [], parts: [{ c: '231' }, { c: '262' }], ps: { 231: { st: 'ok' } } });
    await P('ets', 'etnext0000000003', { b: B3, a: '', c: '54', n: 'Slokkeutstyr', typ: '', iv: 12, next: d(200), who: 'drift', rem: 14, rep: 0, ck: [] });
    await P('insp', 'innext0000000003', { v: 2, name: 'Roligveien 2', bld: B3, bid: '8403', date: d(-60), st: 'done', by: 'owner@x.no', revs: [], parts: [] });
  }, B1, B2, B3);

  await own.evaluate(() => { location.hash = '#act'; }); await sl(300); await own.evaluate(() => { location.hash = '#overview'; });
  check(await until(own, () => { const c = document.querySelector('.t-setup'); return c && /3 av 4 gjort/.test(c.textContent) && document.querySelectorAll('.t-setupl li.done').length === 3 && /Inviter de andre/.test(document.querySelector('.t-setupl li.now').textContent); }), 'the steps tick themselves from what is there – only inviting is left');
  await own.evaluate(() => document.querySelector('[data-act="setupOk"]').click());
  check(await until(own, () => !document.querySelector('.t-setup')), '«Skjul» takes the card away');
  /* ---- Drift: search on the rows, and an empty list that offers the way in ---- */
  await own.evaluate(() => { location.hash = '#drift=et'; }); await until(own, () => !!document.querySelector('#fdRoot [data-fdq]') && document.querySelectorAll('#fdRoot .fd-tr.fd-click').length === 3);
  await own.type('#fdRoot [data-fdq]', 'heis');
  check(await until(own, () => { const v = [...document.querySelectorAll('#fdRoot .fd-tr.fd-click')].filter(r => !r.hidden); return v.length === 1 && /Heis/.test(v[0].textContent) && document.activeElement.matches('[data-fdq]'); }), 'typing in the search leaves the rows that match – and the cursor stays');
  await own.type('#fdRoot [data-fdq]', 'xx'); check(await until(own, () => /Ingenting passer med søket/.test(document.querySelector('#fdRoot').textContent)), 'no match says so');
  await own.evaluate(() => { const i = document.querySelector('#fdRoot [data-fdq]'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); i.blur(); });
  await own.evaluate(() => { location.hash = '#drift=avt'; });
  check(await until(own, () => { const s = document.querySelector('#fdRoot .t-start'); return s && /Ingen avtaler ennå/.test(s.textContent) && [...s.querySelectorAll('button')].map(b => b.textContent.trim()).join('|') === '+ Ny avtale|Importer'; }), 'an empty list says what it is for and offers + Ny and Importer');
  check(await own.evaluate(() => { location.hash = '#drift=av'; return true; }) && await until(own, () => { const c = document.querySelector('#fdRoot .fd-chip[aria-pressed="true"]'); if (!c) return false; const cs = getComputedStyle(c), p = document.createElement('div'); p.className = 't-pick'; p.innerHTML = '<label><input type="radio" checked>x</label>'; document.body.appendChild(p); const ps = getComputedStyle(p.firstChild), same = cs.backgroundColor === ps.backgroundColor && cs.borderTopColor === ps.borderTopColor && cs.minHeight === ps.minHeight; p.remove(); return same; }), 'a chosen filter looks the same in Drift as in Oppgaver');
  /* ---- the building's page ---- */
  await own.evaluate(B1 => { location.hash = '#bg=' + B1; }, B1);
  check(await until(own, () => document.querySelectorAll('.t-next .t-nextr').length >= 4 && /tiltak må gjøres nå/.test(document.querySelector('.t-next').textContent), 25000), 'the building has «Neste steg» with what is waiting');
  const rows = await own.evaluate(() => [...document.querySelectorAll('.t-next .t-nextr')].map(r => r.textContent.replace(/›/, '').trim()));
  check(/1 pålegg er åpent/.test(rows[0]) && /1 ettersyn er forfalt/.test(rows[1]) && /1 tiltak må gjøres nå · 250\s000 kr/.test(rows[2]) && /1 ettersyn innen 30 dager/.test(rows[3]), 'most urgent first: order, overdue check, tiltak now, check soon – ' + JSON.stringify(rows));
  check(await own.evaluate(() => { const n = document.querySelector('.t-next'), g = document.querySelector('.t-bggrid'), t = document.querySelector('.t-bgtiles'); return n.getBoundingClientRect().top >= t.getBoundingClientRect().bottom - 1 && n.getBoundingClientRect().bottom <= g.getBoundingClientRect().top + 1; }), 'it sits between the tiles and the cards');
  check(await own.evaluate(() => [...document.querySelectorAll('.t-next .t-dot')].slice(0, 4).map(d => d.className.replace('t-dot', '').trim()).join() === 'bad,bad,bad,soon'), 'red for what is overdue, yellow for what is near');
  await own.evaluate(() => document.querySelectorAll('.t-next a.t-nextr')[1].click());
  check(await until(own, B1 => /^#drift=et/.test(location.hash) && (document.querySelector('#fdRoot [data-fdbf]') || {}).value === B1 && /Brannalarm/.test(document.querySelector('#fdRoot').textContent) && !/Slokkeutstyr/.test(document.querySelector('#fdRoot').textContent), 15000, B1), 'the overdue line opens Ettersyn for that building');
  await own.evaluate(B1 => { location.hash = '#bg=' + B1; }, B1); await until(own, () => document.querySelectorAll('.t-next .t-nextr').length >= 4 && /tiltak må gjøres nå/.test(document.querySelector('.t-next').textContent));
  await own.evaluate(() => document.querySelectorAll('.t-next a.t-nextr')[2].click());
  check(await until(own, B1 => location.hash === '#lcc=' + B1 && !!document.querySelector('.vh-trow'), 20000, B1), 'the tiltak line opens the building’s Vedlikeholdsplan');
  await own.evaluate(B2 => { location.hash = '#bg=' + B2; }, B2);
  check(await until(own, () => /En befaring er under arbeid – 1 av 2 deler sjekket/.test((document.querySelector('.t-next') || {}).textContent || '')), 'a befaring in progress says how far it is');
  await own.evaluate(() => window.__teamPut('inf', 'ifnext0000000009', { pi: 'innext0000000002', code: '262', tg: 1, kg: 1, text: 'Liten sprekk' }));
  check(await until(own, () => /En befaring er under arbeid – 2 av 2 deler sjekket/.test((document.querySelector('.t-next') || {}).textContent || '')), 'a part with a finding counts as checked – as the befaring itself counts it');
  check(await own.evaluate(() => /Ingen ettersyn er satt opp/.test(document.querySelector('.t-next').textContent)), 'and a building with no checks says so');
  await own.evaluate(B3 => { location.hash = '#bg=' + B3; }, B3);
  check(await until(own, () => /Ingenting venter på dette bygget/.test((document.querySelector('.t-next') || {}).textContent || '')), 'a building with nothing waiting says that');

  /* ---- Oversikt ---- */
  await own.evaluate(() => { location.hash = '#overview'; });
  check(await until(own, () => document.querySelectorAll('.t-need .t-nextr').length === 2, 20000), 'Oversikt lists the two buildings that need something');
  const need = await own.evaluate(() => [...document.querySelectorAll('.t-need .t-nextr')].map(r => r.textContent.replace(/›/, '').trim()));
  check(/Nesteveien 1 · Skolen/.test(need[0]) && /1 pålegg er åpent · \+ 3 til/.test(need[0]) && /Nesteveien 3 · Hallen/.test(need[1]) && /befaring er under arbeid/.test(need[1]), 'the most urgent building first, with its first line and how many more – ' + JSON.stringify(need));
  check(await own.evaluate(() => /Bygg som trenger noe/.test(document.querySelector('#app').textContent) && !/Roligveien/.test((document.querySelector('.t-need') || {}).textContent)), 'a building with nothing urgent is not listed');
  await own.evaluate(() => document.querySelector('.t-need a.t-nextr').click());
  check(await until(own, B1 => location.hash === '#bg=' + B1, 10000, B1), 'a row opens the building');
  await own.evaluate(async (B2) => { const r = window.__team.recs[B2]; await window.__teamPut('bld', B2, Object.assign({}, r.d, { resp: 'owner@x.no' })); location.hash = '#overview'; }, B2);
  check(await until(own, () => /Byggene dine som trenger noe/.test(document.querySelector('#app').textContent) && document.querySelectorAll('.t-need .t-nextr').length === 1 && /Hallen/.test(document.querySelector('.t-need').textContent)), 'when you are responsible for a building, Oversikt shows yours');

  /* ---- «Vis alle …» is a button, never dead text (2026-12-06 test-data walk) ---- */
  await own.evaluate(async (B1, B2) => { const P = window.__teamPut, d = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    const r = window.__team.recs[B2]; await P('bld', B2, Object.assign({}, r.d, { resp: '' }));
    for (let i = 4; i <= 9; i++) { const id = 'bdnext00aaaaaaa' + i; await P('bld', id, { eid: '96003', en: 'Mangeveien', bid: '84' + (10 + i), bn: 'Bygg ' + i, adr: 'Mangeveien ' + i, bta: 300, st: 'ib' });
      await P('action', 'anext0000000001' + i, { text: 'Pålegg ' + i, owner: 'owner@x.no', due: d(20), done: false, meeting: '', doc: '', insp: '', avv: { b: id, a: '', c: '', sev: 'pal', where: '' } }); }
    await P('action', 'anext00000000020', { text: 'Avvik over fristen', owner: 'owner@x.no', due: d(-4), done: false, meeting: '', doc: '', insp: '', avv: { b: B1, a: '', c: '', sev: 'mid', where: '' } });
    await P('action', 'anext00000000021', { text: 'Avvik som kan vente', owner: 'owner@x.no', due: d(40), done: false, meeting: '', doc: '', insp: '', avv: { b: B1, a: '', c: '', sev: 'lav', where: '' } });
    await P('avt', 'avnext0000000001', { n: 'Renhold', firm: 'Made-up AS', what: '', b: B1, from: d(-700), to: d(30), opp: 3, kr: 1000, kont: '', note: '' });
    location.hash = '#overview'; }, B1, B2);
  check(await until(own, () => document.querySelectorAll('.t-need .t-nextr').length === 6 && /Vis alle 8 bygg/.test((document.querySelector('.t-need [data-nxall]') || {}).textContent || ''), 20000), 'more than six buildings: six shown and a «Vis alle 8 bygg» button');
  await own.evaluate(() => document.querySelector('.t-need [data-nxall]').click());
  check(await until(own, () => document.querySelectorAll('.t-need .t-nextr').length === 8 && /Vis færre/.test(document.querySelector('.t-need [data-nxall]').textContent)), 'the button shows all eight, then offers «Vis færre»');
  await own.evaluate(() => document.querySelector('.t-need [data-nxall]').click());
  check(await until(own, () => document.querySelectorAll('.t-need .t-nextr').length === 6), '«Vis færre» goes back to six');
  /* Oversikt's «Mine åpne oppgaver»: the task text keeps room, never one letter a line (JP 2026-12-07) */
  for (const w of [1440, 1100, 1000]) {
    await own.setViewport({ width: w, height: 900 }); await new Promise(r => setTimeout(r, 400));
    const tw = await own.evaluate(() => [...document.querySelectorAll('#app .t-alist .t-atext')].map(e => e.getBoundingClientRect().width / (parseFloat(getComputedStyle(document.documentElement).zoom) || 1)));
    check(tw.length > 0 && tw.every(x => x >= 140), 'at ' + w + ' px the open tasks on Oversikt have room for their text ' + JSON.stringify(tw.slice(0, 3).map(Math.round)));
  }
  await own.setViewport({ width: 1440, height: 900 });
  await own.evaluate(B1 => { location.hash = '#bg=' + B1; }, B1);
  check(await until(own, () => document.querySelectorAll('.t-next .t-nextr').length === 6 && /^Vis alle \d+$/.test(((document.querySelector('.t-next [data-nxall]') || {}).textContent || '').trim()), 20000), 'a building with more than six lines shows six and «Vis alle n»');
  const nAll = await own.evaluate(() => +document.querySelector('.t-next [data-nxall]').textContent.replace(/\D/g, ''));
  await own.evaluate(() => document.querySelector('.t-next [data-nxall]').click());
  check(await until(own, n => document.querySelectorAll('.t-next .t-nextr').length === n, 10000, nAll), '…and the button shows all ' + nAll);

  /* ---- a phone ---- */
  await own.setViewport({ width: 393, height: 800, isMobile: true, hasTouch: true }); await own.evaluate(B1 => { location.hash = '#bg=' + B1; }, B1); await until(own, () => document.querySelectorAll('.t-next .t-nextr').length >= 4 && /tiltak må gjøres nå/.test(document.querySelector('.t-next').textContent));
  check(await own.evaluate(() => { const w = document.documentElement.clientWidth; return [...document.querySelectorAll('.t-next, .t-next .t-nextr')].every(e => { const r = e.getBoundingClientRect(); return r.left >= -1 && r.right <= w + 1; }) && document.documentElement.scrollWidth <= w + 1 && !/undefined|NaN|\bnull\b/.test(document.querySelector('#app').innerText); }), 'it fits a phone – no undefined, NaN or null');
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error(e); check(false, 'crashed: ' + e.message); srv.kill(); done(); });
