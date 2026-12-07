/* FDVU (JP 2026-12-04 22:40 "go build it", after the preview «hele Team etter FDVU»): the menu Forvaltning / Drift / Vedlikehold / Utvikling with
   Dokumentasjon on its own (nothing removed – old links still work), the component register filled from a befaring (offered, never by itself),
   an ettersyn from the team's list marked done with a report and an avvik from it, the avvik as a task in Oppgaver that asks what it cost when closed,
   the building's popup, Kjøp og salg (teknisk DD) in four steps, Utvikling, the next befaring started from the register, actual cost in the plan,
   the team's lists in Settings and the new areas on the Roles card. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const http = require('http'); const fs = require('fs'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 840, U = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(U.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(120); } return false; }
const shot = async (pg, n) => { if (process.env.SHOT) console.log('SHOT', n, await pg.evaluate(() => !!document.getElementById('vhRep') + ' ' + document.documentElement.className + ' toast=' + document.getElementById('toast').className)); if (process.env.SHOT) await pg.screenshot({ path: '/tmp/tfd-' + n + '.png' }); };
const BLD = 'bdfdvu0aaaaaaaa1', BLD2 = 'bdfdvu0aaaaaaaa2', Y0 = new Date().getFullYear();
const live = el => el && !el.closest('.ov-ghost');
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const errs = [];
  const ctx = await b.createBrowserContext(), own = await ctx.newPage();
  await own.setViewport({ width: 1440, height: 900 });
  await own.setCookie({ name: 'who', value: encodeURIComponent('owner@x.no'), domain: 'localhost', path: '/' });
  own.on('pageerror', e => errs.push(e.message));
  await own.evaluateOnNewDocument(() => { localStorage.setItem('team.lang', 'nb'); window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
  await own.goto(U); await own.waitForSelector('form[data-form=setup]');
  await own.type('input[name=name]', 'Owner'); await own.type('input[name=pass]', 'owner-pass-1'); await own.type('input[name=pass2]', 'owner-pass-1');
  await own.click('button[type=submit]'); await until(own, () => !!document.querySelector('.t-tabs'), 20000);
  await own.evaluate(async (BLD, BLD2, Y0) => {
    await window.__teamPut('bld', BLD, { eid: '93001', en: 'Planveien 2', bid: '7101', bn: 'Hall', adr: 'Planveien 2', bta: 1500, year: 1985, st: 'ib', type: 'Skole' });
    await window.__teamPut('bld', BLD2, { eid: '93002', en: 'Bakkegata 14', bid: '7102', bn: 'Kontor', adr: 'Bakkegata 14', bta: 2800, year: 1999, st: 'ib' });
    await window.__teamPut('insp', 'infdvu0000000001', { v: 2, name: 'Planveien 2 – ' + Y0, bld: BLD, bid: '7101', date: Y0 + '-11-20', st: 'done', by: 'owner@x.no', revs: [], parts: [{ c: '262' }, { c: '362' }] });
    await window.__teamPut('inf', 'iffdvu0000000001', { pi: 'infdvu0000000001', code: '262', tg: 2, kg: 2, text: 'Takpapp sliten', tt: [{ typ: 'rep', a: 'Ny taktekking', c: 900000, p: 'y3' }] });
    await window.__teamPut('inf', 'iffdvu0000000002', { pi: 'infdvu0000000001', code: '362', tg: 3, kg: 2, text: 'Aggregat gammelt', tt: [{ typ: 'rep', a: 'Nytt aggregat', c: 450000, p: 'now' }] });
  }, BLD, BLD2, Y0);
  await own.evaluate(() => { location.hash = '#overview'; });
  /* the menu */
  check(await until(own, () => { const t = [...document.querySelectorAll('.t-tabs > button span')].map(s => s.textContent).join('|'); return /Forvaltning/.test(t) && /Drift/.test(t) && /Vedlikehold/.test(t) && /Utvikling/.test(t) && /Dokumentasjon/.test(t) && !/^Befaringer$/m.test(t.replace(/\|/g, '\n')); }), 'the menu has Forvaltning, Drift, Vedlikehold, Utvikling and Dokumentasjon – Befaringer lives inside Vedlikehold');
  check(await own.evaluate(() => [...document.querySelectorAll('.t-tabs .t-tgrp')].map(s => s.textContent).join('|') === 'Eiendom (FDVU)|Felles' && getComputedStyle(document.querySelector('.t-tgrp')).display === 'block'), 'the computer’s side menu has the groups Eiendom (FDVU) and Felles');
  await own.evaluate(() => { location.hash = '#insp'; });
  check(await until(own, () => { const c = document.querySelector('.t-tabs > button[aria-current="true"]'); return c && /Vedlikehold/.test(c.textContent) && document.querySelectorAll('.t-ptabs a').length === 2 && /Befaringer/.test(document.querySelector('.t-ptabs [aria-selected="true"]').textContent); }), 'the old #insp link still opens Befaringer – under Vedlikehold, with its two tabs');
  /* Drift › Anlegg: suggestions from the befaring, only after a yes */
  await own.evaluate(BLD => { location.hash = '#drift=an&b=' + BLD; }, BLD);
  check(await until(own, () => !!document.querySelector('#fdRoot .fd-offer [data-fd="sug"]'), 20000), 'Drift › Anlegg offers the building parts of the latest befaring');
  check(await own.evaluate(() => !document.querySelector('#fdRoot [data-fdan2]')), 'nothing is in the register before you say yes');
  await own.evaluate(() => document.querySelector('#fdRoot .fd-offer [data-fd="sug"]').click());
  check(await until(own, () => document.querySelectorAll('form[data-fdform="sug"] .fd-sugr').length === 2), 'the suggestions list both parts');
  await own.evaluate(() => document.querySelector('form[data-fdform="sug"] [type=submit]').click());
  check(await until(own, () => document.querySelectorAll('#fdRoot [data-fdan2]').length === 2 && /TG3/.test(document.querySelector('#fdRoot .fd-an').textContent)), 'both components are in the register with their condition');
  await own.evaluate(() => [...document.querySelectorAll('#fdRoot [data-fdan2]')].find(r => /362/.test(r.textContent)).click());
  check(await until(own, () => !!document.querySelector('.t-sheet [data-fd="anedit"]')), 'a row opens the component');
  await own.evaluate(() => document.querySelector('.t-sheet [data-fd="anedit"]').click());
  await until(own, () => !!document.querySelector('form[data-fdform="an"]'));
  /* live walk 2026-12-05: a form that lacks something says what, and a save says it was saved */
  await own.evaluate(() => { const f = document.querySelector('form[data-fdform="an"]'); f.dataset.n0 = f.n.value; f.n.value = ''; f.querySelector('[type=submit]').click(); });
  check(await until(own, () => /Fyll ut|Fill in/.test(document.getElementById('toast').textContent) && document.querySelector('form[data-fdform="an"] [name=n]').classList.contains('t-inv'), 5000), 'an empty required field is named and marked');
  await own.evaluate(() => { const f = document.querySelector('form[data-fdform="an"]'); f.n.value = 'Aggregat 1'; f.p.value = 'Testvifte TV-09'; f.y.value = '2001'; f.querySelector('[type=submit]').click(); });
  check(await until(own, () => /Lagret|Saved/.test(document.getElementById('toast').textContent), 8000), 'saving says «Lagret»');
  check(await until(own, () => /Aggregat 1/.test(document.querySelector('#fdRoot .fd-an').textContent) && /over levetiden|år igjen/.test(document.querySelector('#fdRoot .fd-an').textContent)), 'the component keeps its product and year, and says the lifetime left');
  await shot(own, 'anlegg');
  /* live audit 2026-12-06: with no building chosen, Anlegg opens on one that has components (Bakkegata 14 comes first and has none) */
  await own.evaluate(() => { location.hash = '#drift=an&b=bdnone00000000'; });
  check(await until(own, () => { const s = document.querySelector('#fdRoot [data-fdan]'); return s && /Planveien/.test(s.options[s.selectedIndex].text) && document.querySelectorAll('#fdRoot [data-fdan2]').length === 2; }), 'Anlegg without a chosen building opens on one that has components');
  await own.evaluate(BLD => { location.hash = '#drift=an&b=' + BLD; }, BLD);
  await until(own, () => document.querySelectorAll('#fdRoot [data-fdan2]').length === 2);
  /* Ettersyn: from the team's list, mark done with a report and an avvik */
  await own.evaluate(() => { location.hash = '#drift'; });
  if (!(await until(own, () => !!document.querySelector('#fdRoot [data-fd="etnew"]')))) console.log('DBG', await own.evaluate(() => (document.querySelector('#fdRoot') || {}).innerHTML || 'no fdRoot ' + location.hash + ' ' + document.querySelector('#app').innerHTML.slice(0, 300)), errs);
  await own.evaluate(() => document.querySelector('#fdRoot [data-fd="etnew"]').click());
  await until(own, () => !!document.querySelector('form[data-fdform="et"]'));
  await own.evaluate(BLD => { const f = document.querySelector('form[data-fdform="et"]'); f.b.value = BLD; f.b.dispatchEvent(new Event('change', { bubbles: true })); f.typ.value = 'filter'; f.typ.dispatchEvent(new Event('change', { bubbles: true })); }, BLD);
  check(await own.evaluate(() => { const f = document.querySelector('form[data-fdform="et"]'); return /filterbytte/i.test(f.n.value) && f.iv.value === '6' && /Bytt filter/.test(f.ck.value); }), 'a type from the team’s list fills the name, how often and the checklist');
  /* the checklist is a list you write in (JP 2026-12-07): a row per point, Enter adds the next, pasting lines makes points, × removes with Angre */
  check(await own.evaluate(() => { const f = document.querySelector('form[data-fdform="et"]'); return f.querySelectorAll('.fd-ckl > li .fd-ckin').length === 4 && !f.querySelector('textarea[name=ck]') && !f.querySelector('[data-fdckex]').hidden; }), 'the type’s four example points come in as rows – said to be examples');
  const lastIn = () => own.evaluate(() => { const i = document.querySelector('form[data-fdform="et"] .fd-ckl > li:last-child .fd-ckin'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); });
  await lastIn(); await own.keyboard.press('Enter'); await own.keyboard.type('Sjekk lekkasje');
  check(await own.evaluate(() => { const f = document.querySelector('form[data-fdform="et"]'); return f.querySelectorAll('.fd-ckl > li').length === 5 && /Sjekk lekkasje$/.test(f.ck.value) && document.activeElement.value === 'Sjekk lekkasje'; }), 'Enter makes the next point, and the form holds it');
  await own.evaluate(() => { const i = document.querySelector('form[data-fdform="et"] .fd-ckl > li:last-child .fd-ckin'); const dt = new DataTransfer(); dt.setData('text/plain', '- Punkt A\n- Punkt B'); i.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); });
  check(await own.evaluate(() => { const v = document.querySelector('form[data-fdform="et"]').ck.value.split('\n'); return v.length === 7 && v[5] === 'Punkt A' && v[6] === 'Punkt B'; }), 'pasting two lines makes two points, without their bullets');
  await own.evaluate(() => [...document.querySelectorAll('form[data-fdform="et"] .fd-ckl > li')].slice(-2).forEach(li => li.querySelector('[data-fdckx]').click()));
  check(await own.evaluate(() => document.querySelector('form[data-fdform="et"]').ck.value.split('\n').length === 5), '× removes a point');
  await lastIn(); await own.keyboard.down('Alt'); await own.keyboard.press('ArrowUp'); await own.keyboard.up('Alt');
  check(await own.evaluate(() => { const v = document.querySelector('form[data-fdform="et"]').ck.value.split('\n'); return v[3] === 'Sjekk lekkasje' && v.length === 5; }), 'Alt+↑ moves a point up');
  await shot(own, 'etform');
  await own.evaluate(Y0 => { const f = document.querySelector('form[data-fdform="et"]'); f.next.value = (Y0 - 1) + '-06-01'; f.querySelector('[type=submit]').click(); }, Y0);
  check(await until(own, () => /Forfalt/.test((document.querySelector('#fdRoot .fd-et') || {}).textContent || '') && /1/.test(document.querySelector('#fdRoot .fd-tile.neg b').textContent)), 'the check shows as overdue, counted on the tile');
  await own.evaluate(() => document.querySelector('#fdRoot .fd-et [data-fd="done"]').click());
  await until(own, () => !!document.querySelector('form[data-fdform="done"]'));
  await own.evaluate(() => { const f = document.querySelector('form[data-fdform="done"]'); f.querySelector('[type=submit]').click(); });
  check(await until(own, () => /krever rapport/.test((document.querySelector('form[data-fdform="done"] .t-err') || {}).textContent || '')), 'a check that needs a report cannot be marked done without one');
  const tmp = path.join(os.tmpdir(), 'servicerapport-test.pdf'); fs.writeFileSync(tmp, '%PDF-1.4\n% test\n');
  const inp = await own.$('form[data-fdform="done"] input[data-fddone]'); await inp.uploadFile(tmp);
  check(await until(own, () => /servicerapport-test\.pdf/.test(document.querySelector('[data-fdfiles]').textContent)), 'the report file is chosen');
  await shot(own, 'doneform');
  /* every point is answered OK / Avvik / Ikke relevant – nothing ticked beforehand; an «Avvik» opens its line, and the result is suggested */
  check(await own.evaluate(() => { const f = document.querySelector('form[data-fdform="done"]'); return f.querySelectorAll('.fd-pt').length === 5 && !f.querySelector('.fd-pt input:checked') && !f.querySelector('input[name=res]:checked') && /0 av 5/.test(f.querySelector('[data-fdprog]').textContent); }), 'Mark done: five points, none answered and no result yet');
  await own.click('form[data-fdform="done"] .fd-pt[data-i="0"] .fd-a.ok'); await own.click('form[data-fdform="done"] .fd-pt[data-i="2"] .fd-a.na'); await own.click('form[data-fdform="done"] .fd-pt[data-i="1"] .fd-a.av');
  check(await own.evaluate(() => { const f = document.querySelector('form[data-fdform="done"]'), P = f.querySelectorAll('.fd-pt'); return !P[1].querySelector('.fd-ptav').hidden && P[0].querySelector('.fd-ptav').hidden && document.activeElement === f.cka1 && f.querySelector('input[name=res]:checked').value === 'avv' && /3 av 5/.test(f.querySelector('[data-fdprog]').textContent) && /2 punkter er ikke vurdert/.test(f.querySelector('[data-fdckwarn]').textContent); }), 'an «Avvik» opens its line, the result is suggested as Avvik, and what is left is said');
  await own.keyboard.type('Reim sprukket');
  await shot(own, 'doneans'); if (process.env.SHOT) { const vp = own.viewport(); await own.setViewport({ width: 393, height: 850 }); await new Promise(r => setTimeout(r, 600)); await own.evaluate(() => { const p = document.querySelector('.fd-pt[data-i="1"]'); if (p) p.scrollIntoView({ block: 'center' }); }); await shot(own, 'donephone'); await own.setViewport(vp); await new Promise(r => setTimeout(r, 400)); }
  await own.evaluate(() => document.querySelector('form[data-fdform="done"] [data-fd="avline"]').click());
  await own.evaluate(() => { const f = document.querySelector('form[data-fdform="done"]'); f.avt0.value = 'Reim slitt'; f.querySelector('[type=submit]').click(); });
  check(await until(own, () => /2 punkter er ikke vurdert/.test((document.querySelector('.ask-ov .ask-msg') || {}).textContent || '')), 'saving with points not answered asks first');
  await own.evaluate(() => document.querySelector('.ask-ov .ask-no').click());
  check(await until(own, () => !document.querySelector('.ask-ov') && !!document.querySelector('form[data-fdform="done"]') && document.activeElement && document.activeElement.name === 'ck3'), '«Tilbake til punktene» stays and goes to the first one not answered');
  await own.click('form[data-fdform="done"] .fd-pt[data-i="3"] .fd-a.ok');
  await own.evaluate(() => document.querySelector('form[data-fdform="done"] [type=submit]').click());
  await until(own, () => !!document.querySelector('.ask-ov'));
  await own.evaluate(() => document.querySelector('.ask-ov .ask-ok').click());
  check(await until(own, () => !document.querySelector('form[data-fdform="done"]') && !/Forfalt/.test(document.querySelector('#fdRoot .fd-et').textContent), 20000), 'marked done: the next date moves on');
  check(await own.evaluate(() => { const R = window.__team.recs, u = Object.values(R).find(r => r && r.k === 'etu' && !r.del); const a = Object.values(R).find(r => r && r.k === 'action' && r.d && r.d.avv); const as = Object.values(R).filter(r => r && r.k === 'action' && r.d && r.d.avv && r.d.avv.src === (u && u.id)); return u && u.d.f.length === 1 && u.d.avv.length === 2 && as.some(x => x.d.text === 'Reim slitt' && x.d.avv.ci == null) && as.some(x => x.d.text === 'Reim sprukket' && x.d.avv.ci === 1); }), 'the report is kept as file pieces, and both deviations – the point’s and the extra line – are tasks linked to it');
  check(await own.evaluate(() => { const u = Object.values(window.__team.recs).find(r => r && r.k === 'etu' && !r.del); return u.d.res === 'avv' && u.d.ck[0] === 'ok' && u.d.ck[1] === 'avv' && u.d.ck[2] === 'na' && u.d.ck[3] === 'ok' && !(4 in u.d.ck) && u.d.ckn.length === 5 && u.d.ckn[3] === 'Sjekk lekkasje'; }), 'the round keeps each answer and the points as they were – the one not answered stays «not assessed»');
  await own.evaluate(() => document.querySelector('#fdRoot [data-fdet]').click());
  check(await until(own, () => /2 OK · 1 avvik · 1 ikke relevant · 1 ikke vurdert/.test((document.querySelector('.t-sheet') || {}).textContent || '') && !!document.querySelector('.t-sheet [data-fd="etrep"]'), 8000), 'the history says the answers and offers the round as a PDF');
  await own.evaluate(() => { const x = document.querySelector('.t-sheet [data-act=close]'); if (x) x.click(); });
  /* the built-in types' points are examples until the team approves them */
  await own.evaluate(() => document.querySelector('#fdRoot [data-fd="types"]').click());
  check(await until(own, () => { const r = [...document.querySelectorAll('.t-sheet .fd-typ .fd-tr')].find(x => /filterbytte/i.test(x.textContent)); return r && /Eksempelpunkter/.test(r.textContent) && !!r.querySelector('[data-fd="typok"]'); }), 'the type list marks the ready-made points as examples, with «Godkjenn punktene»');
  await own.evaluate(() => [...document.querySelectorAll('.t-sheet .fd-typ .fd-tr')].find(x => /filterbytte/i.test(x.textContent)).querySelector('[data-fd="typok"]').click());
  check(await until(own, () => { const c = Object.values(window.__team.recs).find(r => r && r.id === 'cfgettyp' && !r.del), t = c && (c.d.r || []).find(x => x.id === 'filter'); const r = [...document.querySelectorAll('.t-sheet .fd-typ .fd-tr')].find(x => /filterbytte/i.test(x.textContent)); return t && t.ck.length === 4 && r && !/Eksempelpunkter/.test(r.textContent); }, 8000), 'approving makes them the team’s own – the example mark goes');
  await own.evaluate(() => { const x = document.querySelector('.t-sheet [data-act=close]'); if (x) x.click(); });
  await shot(own, 'ettersyn');
  /* the building's popup */
  await own.evaluate(() => document.querySelector('#fdRoot .fd-et .fd-blink').click());
  check(await until(own, () => { const p = document.querySelector('.fd-pop'); return p && /Planveien 2/.test(p.textContent) && /Avvik/.test(p.textContent) && /Anlegg/.test(p.textContent) && !!p.querySelector('[data-bkm]') && !!p.querySelector('a[href^="#bg="]'); }), 'a building name opens its popup with Drift, the befaring, ⋯ and «Åpne bygget»');
  await shot(own, 'popup');
  await own.evaluate(() => { location.hash = '#drift=av'; }); check(await until(own, () => !document.querySelector('.fd-pop')), 'the popup closes when the page changes');
  /* Avvik: in Drift and in Oppgaver; closing asks the cost */
  await own.evaluate(() => { location.hash = '#drift=av'; });
  check(await until(own, () => /Reim slitt/.test((document.querySelector('#fdRoot .fd-av') || {}).textContent || '')), 'the avvik is in Drift › Avvik');
  await own.evaluate(() => { location.hash = '#actions'; });
  check(await until(own, () => [...document.querySelectorAll('.t-actr')].some(r => /Reim slitt/.test(r.textContent) && /Avvik · Planveien 2/.test(r.textContent))), 'Oppgaver shows it as a task, from Avvik on the building');
  await own.evaluate(() => [...document.querySelectorAll('.t-actr')].find(r => /Reim slitt/.test(r.textContent)).querySelector('[data-tick]').click());
  check(await until(own, () => !!document.querySelector('form[data-fdform="cost"]')), 'ticking it done asks what it cost');
  await own.evaluate(() => { const f = document.querySelector('form[data-fdform="cost"]'); f.cost.value = '12 500'; f.querySelector('[type=submit]').click(); });
  await own.evaluate(() => { location.hash = '#drift=av'; });
  await until(own, () => !!document.querySelector('#fdRoot [data-fdaf="done"]'));
  await own.evaluate(() => document.querySelector('#fdRoot [data-fdaf="done"]').click());
  check(await until(own, () => /Lukket · 12[\s ]500 kr/.test((document.querySelector('#fdRoot .fd-av') || {}).textContent || '')), 'the closed avvik shows what it cost');
  /* downloads */
  await own.evaluate(() => { location.hash = '#drift'; });
  await until(own, () => !!document.querySelector('#fdRoot [data-fd="dlm"]'));
  await own.evaluate(() => document.querySelector('#fdRoot [data-fd="dlm"]').click());
  check(await until(own, () => [...document.querySelectorAll('.fd-dlpop [data-fd="dl"]')].map(x => x.dataset.k).join() === 'pdf,xlsx,zip,list,tpl'), 'Last ned offers PDF, Excel, the attached reports, and the list and template for import');
  await own.evaluate(() => document.querySelector('.fd-dlpop [data-k="pdf"]').click());
  check(await until(own, () => !!document.getElementById('ppView') && /\.pdf$/.test(document.querySelector('#ppView b').textContent) && document.querySelectorAll('#ppView figure img').length >= 1, 60000), 'the PDF is made as a file and shown with Save – no print dialog');
  await own.evaluate(() => document.querySelector('#ppView [data-ppclose]').click());
  check(await until(own, () => !document.getElementById('ppView') && !document.querySelector('.rp-pdfbox')), 'closing it leaves the page as it was');
  /* Forvaltning: the register and Kjøp og salg */
  await own.evaluate(() => { location.hash = '#fo'; });
  check(await until(own, () => document.querySelectorAll('#fdRoot .fd-reg [data-fdbg]').length === 2 && /avvik|I orden|forfalt/i.test(document.querySelector('#fdRoot .fd-reg').textContent)), 'Forvaltning lists the buildings with Drift’s state');
  await shot(own, 'fo');
  await own.evaluate(() => { location.hash = '#fo=ks'; });
  await until(own, () => !!document.querySelector('#fdRoot [data-fd="ddnew"][data-typ="kjop"]'));
  await own.evaluate(() => document.querySelector('#fdRoot [data-fd="ddnew"][data-typ="kjop"]').click());
  await until(own, () => !!document.querySelector('form[data-fdform="dd"]'));
  await own.evaluate(BLD => { const f = document.querySelector('form[data-fdform="dd"]'); f.b.value = BLD; f.to.value = 'Kjøpers rådgiver'; f.querySelector('[type=submit]').click(); }, BLD);
  check(await until(own, () => /^#dd=/.test(location.hash) && document.querySelectorAll('#fdRoot .fd-steps [data-fdstep]').length === 4), 'a new buying case opens with the four steps');
  await shot(own, 'ddg');
  await own.evaluate(() => document.querySelector('#fdRoot [data-fdstep="t"]').click());
  check(await until(own, () => /362/.test((document.querySelector('#fdRoot .fd-ddt') || {}).textContent || '') && /450[\s ]000/.test(document.querySelector('#fdRoot .fd-ddt').textContent)), 'Tilstand comes from the befaring, with the costs 0–5 years');
  await own.evaluate(() => document.querySelector('#fdRoot [data-fdstep="d"]').click());
  check(await until(own, () => /Filterbytte/i.test((document.querySelector('#fdRoot .fd-ddd') || {}).textContent || '') && /Drift › Ettersyn/.test(document.querySelector('#fdRoot .fd-ddd').textContent)), 'Dokumenter og kontroller reads the checks from Drift');
  await own.evaluate(() => [...document.querySelectorAll('#fdRoot [data-fd="ddown"]')].find(b => /Ferdigattest/.test(b.textContent)).click());
  check(await until(own, () => /Ferdigattest/.test(document.querySelector('#fdRoot .fd-ddd').textContent) && /Mangler/.test(document.querySelector('#fdRoot .fd-ddd').textContent)), 'a document that is not elsewhere can be added – missing until attached');
  await own.evaluate(() => document.querySelector('#fdRoot [data-fdstep="r"]').click());
  await until(own, () => !!document.querySelector('#fdRoot [data-fd="ddsug"]'));
  await own.evaluate(() => document.querySelector('#fdRoot [data-fd="ddsug"]').click());
  check(await until(own, () => /TG3/.test(document.querySelector('#fdRoot [data-fdsum]').value) && /Ferdigattest/.test(document.querySelector('#fdRoot [data-fdsum]').value)), 'the summary is suggested from the findings – only when asked');
  await shot(own, 'dd');
  /* Utvikling */
  await own.evaluate(() => { location.hash = '#ut'; });
  check(await until(own, () => document.querySelectorAll('#fdRoot .fd-ut a[href^="#ut="]').length === 2 && /Utvikling/.test(document.querySelector('.t-tabs [aria-current="true"]').textContent)), 'Utvikling lists each building’s LCC');
  await shot(own, 'ut');
  await own.evaluate(() => document.querySelector('#fdRoot [data-fdut="kal"]').click());
  check(await until(own, () => document.querySelectorAll('#fdRoot .fd-utk a[href$="&k"]').length === 2 && !/Utkast/.test(document.querySelector('#fdRoot .fd-utk').textContent)), 'the Kalkyle tab is its own list – its links go to the calculation');
  await own.evaluate(() => document.querySelector('#fdRoot .fd-utk a').click());
  check(await until(own, () => { const p = document.querySelector('#lccRoot [data-pane="proj"]'); return p && !p.classList.contains('hide') && !document.querySelector('#lccRoot').hidden; }, 25000), '«Åpne kalkylen» opens straight on Prosjektkostnad (NS 3453)');
  check(await own.evaluate(() => /^#ut=/.test(location.hash) && /Utvikling/.test(document.querySelector('.t-tabs [aria-current="true"]').textContent) && /Utvikling/.test(document.querySelector('.vh-back').textContent) && !document.querySelector('.vh-mode') && !document.querySelector('.vh-trow')), 'the LCC page belongs to Utvikling: its menu item, its back link, no Vedlikeholdsplan on it');
  await own.evaluate(() => document.querySelector('.vh-other [data-vhmode="vp"]').click());
  check(await until(own, () => /^#lcc=/.test(location.hash) && /Vedlikehold/.test(document.querySelector('.t-tabs [aria-current="true"]').textContent) && document.querySelector('#lccRoot').hidden && !!document.querySelector('.vh-other [data-vhmode="lcc"]')), 'the building’s Vedlikeholdsplan is its own page under Vedlikehold, with a link across');
  /* the next befaring from the register (E) */
  await own.evaluate(() => { location.hash = '#insp'; });
  await until(own, () => !!window.TeamInsp, 15000);
  await until(own, () => !!document.querySelector('[data-inew]'), 15000); await own.evaluate(() => document.querySelector('[data-inew]').click());
  if (await until(own, () => !!document.querySelector('form[data-iform=""] [name=freg]'), 8000)) {
    check(true, 'a new befaring offers «Start fra anleggsregisteret»');
    await own.evaluate((BLD, Y0) => { const f = document.querySelector('form[data-iform=""]'); f.name.value = 'Planveien 2 – ' + (Y0 + 1); f.bld.value = BLD; f.date.value = (Y0 + 1) + '-05-01'; f.querySelector('[type=submit]').click(); }, BLD, Y0);
    await until(own, () => !!document.querySelector('.ask-ok, .ask-yes'), 3000); await own.evaluate(() => { const y = document.querySelector('.ask-ok'); if (y) y.click(); });
    check(await until(own, Y0 => Object.values(window.__team.recs).some(r => r && r.k === 'insp' && r.d && r.d.name === 'Planveien 2 – ' + (Y0 + 1) && r.d.fromreg === 2 && (r.d.parts || []).some(p => p.c === '362' && p.last && p.last.tg === '3')), 15000, Y0), 'it starts with the components and last time’s condition');
  } else check(false, 'the new befaring form did not open');
  /* Settings: lists and roles */
  await own.evaluate(() => { location.hash = '#overview'; }); await sl(600); await own.evaluate(() => document.querySelector('[data-act="settings"]').click());
  await until(own, () => !!document.querySelector('.t-settabs'));
  await own.evaluate(() => document.querySelector('.t-settabs [data-settab="menu"]').click());
  check(await until(own, () => !!document.querySelector('.t-sheet [data-pgoff="dr.avt"]') && !!document.querySelector('.t-sheet [data-pgoff="ut"]') && !!document.querySelector('.t-sheet [data-pgoff="vh.plan"]') && !!document.querySelector('.t-sheet [data-pgoff="meet"]') && !!document.querySelector('.t-sheet [data-pgoff="dr"]') && !!document.querySelector('.t-sheet [data-pgoff="fo"]')), 'Settings → Menyen has the switches for Drift and Forvaltning – and the rest of the menu has its switches too');
  await own.evaluate(() => document.querySelector('.t-settabs [data-settab="drift"]').click());
  check(await until(own, () => document.querySelectorAll('.t-sheet [data-act="fdlist"]').length === 5), 'Settings → Drift has its five lists');
  await own.evaluate(() => document.querySelector('.t-sheet [data-act="fdlist"][data-k="types"]').click());
  check(await until(own, () => /Brannalarm/.test((document.querySelector('.t-sheet') || {}).textContent || '') && !!document.querySelector('.t-sheet [data-fd="typed"][data-t=""]')), 'the check types list has the ready-made ones and «+ Egen type»');
  await own.evaluate(() => document.querySelector('.t-sheet [data-act="close"]') && document.querySelector('.t-sheet [data-act="close"]').click());
  await own.evaluate(() => { document.querySelector('[data-act="settings"]').click(); });
  await until(own, () => !!document.querySelector('.t-settabs'));
  await own.evaluate(() => { const t = [...document.querySelectorAll('.t-settabs button')].find(x => /Roller/.test(x.textContent)); if (t) t.click(); });
  check(await until(own, () => /Drift/.test((document.querySelector('.t-sheet') || {}).textContent || '') && /Anlegg, ettersyn og kontroller/.test(document.querySelector('.t-sheet').textContent) && /Kjøp og salg/.test(document.querySelector('.t-sheet').textContent)), 'the Roles card has Drift and Forvaltning and the new actions');
  await own.evaluate(() => { const c = document.querySelector('.t-sheet [data-act="close"]'); if (c) c.click(); });
  /* a phone */
  await own.setViewport({ width: 393, height: 852, isMobile: true, hasTouch: true });
  await own.evaluate(() => { location.hash = '#drift'; });
  check(await until(own, () => { const vis = [...document.querySelectorAll('.t-tabs > button')].filter(x => getComputedStyle(x).display !== 'none').map(x => x.textContent); return vis.length === 4 && /Drift/.test(vis.join()) && /Dokumentasjon/.test(vis.join()) && !!document.querySelector('.t-tmore') && document.querySelectorAll('#fdRoot .fd-et .fd-tr').length >= 1 && document.documentElement.scrollWidth <= innerWidth + 1; }), 'a phone shows Oversikt, Drift, Vedlikehold, Dokumentasjon and Mer – and Drift fits');
  await shot(own, 'phone');
  check(await own.evaluate(() => !/undefined|NaN|\bnull\b/.test(document.querySelector('#app').innerText)), 'no undefined, NaN or null');
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error(e); check(false, 'crashed: ' + e.message); srv.kill(); done(); });
