/* The one import (JP 2026-12-05 17:07, preview «Én import, lik overalt»): every Drift list has Importer beside Last ned, and the same four steps –
   File → Columns → Check → Done. Rows already there are skipped unless Oppdater is chosen, a building not in the register is asked for,
   rows that lack something are left out, Angre takes the whole import back, the list downloads in the columns the import reads, and Team
   remembers only the headings of the last file. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const http = require('http'); const fs = require('fs'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 880, U = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(U.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(120); } return false; }
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'timp-'));
function file(name, text) { const p = path.join(DIR, name); fs.writeFileSync(p, '﻿' + text); return p; }
const BLD = 'bdimport0aaaaaa1', BLD2 = 'bdimport0aaaaaa2';
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const errs = [];
  const ctx = await b.createBrowserContext(), own = await ctx.newPage();
  await own.setViewport({ width: 1440, height: 800 });
  await own.setCookie({ name: 'who', value: encodeURIComponent('owner@x.no'), domain: 'localhost', path: '/' });
  own.on('pageerror', e => errs.push(e.message));
  const dels = []; own.on('request', r => { if (/\/api\/rec$/.test(r.url()) && r.method() === 'PUT') { try { const j = JSON.parse(r.postData() || '{}'); if (j.del) dels.push(j); } catch (e) {} } });
  await own.evaluateOnNewDocument(() => { localStorage.setItem('team.lang', 'nb'); });
  await own.goto(U); await own.waitForSelector('form[data-form=setup]');
  await own.type('input[name=name]', 'Owner'); await own.type('input[name=pass]', 'owner-pass-1'); await own.type('input[name=pass2]', 'owner-pass-1');
  await own.click('button[type=submit]'); await until(own, () => !!document.querySelector('.t-tabs'), 20000);
  await own.evaluate(async (BLD, BLD2) => { const P = window.__teamPut;
    await P('bld', BLD, { eid: '95001', en: 'Importveien 1', bid: '8201', bn: 'Skolen', adr: 'Importveien 1', bta: 1200, st: 'ib' });
    await P('bld', BLD2, { eid: '95001', en: 'Importveien 1', bid: '8202', bn: 'Hallen', adr: 'Importveien 3', bta: 800, st: 'ib' });
    await P('anl', 'animport00000001', { b: BLD, c: '362', n: 'Aggregat 1', p: 'Gammel vifte', y: 2001, src: 'man' });
    await P('avt', 'avimport00000001', { n: 'Heisavtale', firm: 'Madeup Heis', b: '', to: '2028-12-31', opp: 0, kr: 12000 });
  }, BLD, BLD2);
  const n = k => own.evaluate(k => Object.values(window.__team.recs).filter(r => r.k === k && !r.del && r.d).length, k);
  const open = async (tab, to) => { await own.evaluate(tab => { location.hash = '#drift=' + tab; }, tab); await until(own, to => !!document.querySelector('#fdRoot [data-fd="imp"][data-to="' + to + '"]'), 15000, to); await own.evaluate(to => document.querySelector('#fdRoot [data-fd="imp"][data-to="' + to + '"]').click(), to); return until(own, () => !!document.querySelector('.t-sheet.im-sh [data-imfile]')); };
  const up = async p => { const inp = await own.$('.t-sheet.im-sh [data-imfile]'); await inp.uploadFile(p); };
  const step = () => own.evaluate(() => { const s = document.querySelector('.im-sh .im-steps .on'); return s ? s.textContent.replace(/^\d|✓/, '') : ''; });
  const tiles = () => own.evaluate(() => [...document.querySelectorAll('.im-sh .im-tiles b')].map(x => +x.textContent));
  const click = k => own.evaluate(k => document.querySelector('.im-sh [data-im="' + k + '"]').click(), k);

  /* ---- Anlegg: the button, the steps, the check ---- */
  await own.evaluate(() => { location.hash = '#drift=an'; });
  check(await until(own, () => { const h = document.querySelector('#fdRoot .fd-ch'); if (!h) return false; const t = [...h.querySelectorAll('button')].map(x => x.textContent.trim()); const i = t.indexOf('Importer'); return i > 0 && /^Last ned/.test(t[i - 1]) && /^\+/.test(t[i + 1]); }), 'Anlegg has Last ned, Importer and + Ny in that order');
  check(await open('an', 'an'), 'Importer opens the import sheet on its first step');
  check(await own.evaluate(() => document.querySelectorAll('.im-sh .im-steps span').length === 4 && !!document.querySelector('.im-sh .t-shx') && !!document.querySelector('.im-sh [data-im="tpl"]')), 'four steps, the ✕, and a template to download');
  const anl = file('anlegg.csv', ['Bygning;Anlegg nr;Beskrivelse;Produkt;Montert;Levetid;TG;Kommentar', '8201;362;Aggregat 1;Ny vifte NV-2;2019;25;1;', '8201;362;Aggregat 2;Testvifte TV-3;2011;25;2;"Filter; byttet"', 'Importveien 3 · Hallen;621;Heis hovedinngang;;14.03.2015;;;', 'Rådhuset;542;Brannsentral;;;;;', '8202;433;;Tavle;;;;', '8202;433;Hovedtavle;;nittenåtti;;;'].join('\r\n'));
  await up(anl);
  check(await until(own, () => /Kolonner/.test((document.querySelector('.im-sh .im-steps .on') || {}).textContent || '')), 'a file goes to Columns');
  check(await own.evaluate(() => { const s = [...document.querySelectorAll('.im-sh [data-immap]')].map(x => x.value); return s.join(',') === 'b,c,n,p,y,life,tg,note'; }), 'the columns are guessed from the headings');
  check(await own.evaluate(() => /Alle felt som må være med/.test(document.querySelector('.im-sh .im-note').textContent) && !document.querySelector('.im-sh [data-im="next"]').disabled), 'all required fields found – Next is open');
  await own.select('.im-sh [data-immap="2"]', '');
  check(await until(own, () => /Mangler: Navn/.test((document.querySelector('.im-sh .im-note.bad') || {}).textContent || '') && document.querySelector('.im-sh [data-im="next"]').disabled), 'taking out a required column says what is missing and stops Next');
  await own.select('.im-sh [data-immap="2"]', 'n'); await until(own, () => !document.querySelector('.im-sh [data-im="next"]').disabled);
  await click('next'); await until(own, () => !!document.querySelector('.im-sh .im-tiles'));
  check((await tiles()).join(',') === '2,1,3', 'Check: 2 new, 1 already there, 3 lack something – got ' + (await tiles()).join(','));
  check(await own.evaluate(() => { const t = document.querySelector('.im-sh .im-rows').textContent; return /Mangler navn/.test(t) && /er ikke et årstall/.test(t) && /Bygget finnes ikke/.test(t); }), 'each left-out row says why');
  check(await own.evaluate(() => /«Rådhuset» · 1 rad/.test((document.querySelector('.im-sh .im-nob') || {}).textContent || '')), 'a building not in the register is asked for once');
  await own.select('.im-sh [data-imfix]', BLD2); await until(own, () => !document.querySelector('.im-sh .im-nob'));
  check((await tiles()).join(',') === '3,1,2', 'choosing the building makes its row new – got ' + (await tiles()).join(','));
  check(await own.evaluate(() => /Importer 3 anlegg/.test(document.querySelector('.im-sh [data-im="run"]').textContent)), 'the button says how many');
  const before = await n('anl'); await click('run');
  check(await until(own, () => /3 anlegg lagt inn/.test((document.querySelector('.im-sh .im-fin') || {}).textContent || '')), 'Done: 3 components added');
  check(await n('anl') === before + 3, 'they are saved');
  check(await own.evaluate(() => /0 oppdatert · 1 hoppet over · 2 ble ikke med/.test(document.querySelector('.im-sh .im-fin').textContent)), 'and the rest is counted: skipped and left out');
  check(await own.evaluate(BLD2 => { const R = Object.values(window.__team.recs).filter(r => r.k === 'anl' && !r.del && r.d); const h = R.find(r => r.d.n === 'Heis hovedinngang'), a2 = R.find(r => r.d.n === 'Aggregat 2'), old = R.find(r => r.d.n === 'Aggregat 1'), br = R.find(r => r.d.n === 'Brannsentral');
    return h && h.d.b === BLD2 && h.d.y === 2015 && a2 && a2.d.tg === 2 && a2.d.life === 25 && a2.d.note === 'Filter; byttet' && old.d.p === 'Gammel vifte' && br && br.d.b === BLD2; }, BLD2), 'the values land in the right fields, a building is found by number or name, and the one already there is untouched');
  check(await own.evaluate(() => { const m = localStorage.getItem('team.imp.' + window.__team.tid + '.anl') || ''; return /bygning/.test(m) && !/Rådhuset|Aggregat|Importveien|8201/i.test(m); }), 'only the headings are remembered, never the content');
  dels.length = 0; await click('undo');
  check(await until(own, () => /Importen er angret/.test((document.querySelector('.im-sh .im-fin') || {}).textContent || '')) && await n('anl') === before, 'Angre takes the whole import back');
  check(dels.length >= 1 && dels.every(j => j.nq === 1), 'and as quietly as the import itself – no push to the others (' + dels.length + ')');
  await click('fin'); await until(own, () => !document.querySelector('.t-sheet.im-sh'));

  /* ---- the same file again: straight to Check, and Oppdater ---- */
  await open('an', 'an'); await up(anl);
  check(await until(own, () => /Kontroll/.test((document.querySelector('.im-sh .im-steps .on') || {}).textContent || '') && /Kolonnene er satt som sist/.test(document.querySelector('.im-sh .im-body').textContent)), 'a file with the same headings goes straight to Check');
  await own.evaluate(() => document.querySelector('.im-sh input[name="imdup"][value="upd"]').click());
  await until(own, () => /Importer 3 anlegg/.test(document.querySelector('.im-sh [data-im="run"]').textContent));
  await click('run'); await until(own, () => !!document.querySelector('.im-sh .im-fin'));
  check(await own.evaluate(() => /2 anlegg lagt inn/.test(document.querySelector('.im-sh .im-fin').textContent) && /1 oppdatert/.test(document.querySelector('.im-sh .im-fin').textContent)), 'Oppdater: 2 added, 1 updated');
  check(await own.evaluate(() => { const r = window.__team.recs.animport00000001; return r.d.p === 'Ny vifte NV-2' && r.d.y === 2019 && r.d.tg === 1 && r.d.src === 'man'; }), 'the one already there has the file’s values, and keeps what the file does not have');
  await click('fin');
  check(await until(own, () => { const t = document.getElementById('toast'); return t && t.classList.contains('undo') && /3 anlegg importert/.test(t.textContent); }), 'closing shows the usual Angre line');
  await own.evaluate(() => document.querySelector('#toast .t-undo').click());
  check(await until(own, () => window.__team.recs.animport00000001.d.p === 'Gammel vifte' && Object.values(window.__team.recs).filter(r => r.k === 'anl' && !r.del && r.d).length === 1), 'and that Angre puts the updated one back and removes the new ones');

  /* ---- the list out, and back in ---- */
  await own.evaluate(() => document.querySelector('#fdRoot [data-fd="dlm"][data-to="an"]').click());
  check(await until(own, () => { const p = document.querySelector('.fd-dlpop'); return p && p.querySelector('[data-k="list"]') && p.querySelector('[data-k="tpl"]'); }), 'Last ned has the list and the empty template');
  await own.evaluate(() => document.querySelector('.fd-dlpop [data-k="list"]').click());
  await until(own, () => !!window.TeamLcc && !!window.TeamLcc.xlsx, 20000); await sl(1200);   /* the first one loads the Excel writer and downloads for real */
  await own.evaluate(() => { const X = window.TeamLcc; window.__dl = []; const x0 = X.xlsx; X.xlsx = sh => { window.__dl.push({ rows: sh[0].rows }); return x0(sh); }; X.dl = name => { window.__dl[window.__dl.length - 1].name = name; }; });
  await own.evaluate(() => document.querySelector('#fdRoot [data-fd="dlm"][data-to="an"]').click()); await until(own, () => !!document.querySelector('.fd-dlpop [data-k="list"]')); await own.evaluate(() => document.querySelector('.fd-dlpop [data-k="list"]').click());
  check(await until(own, () => window.__dl.length === 1 && !!window.__dl[0].name), 'the list downloads');
  const out = await own.evaluate(() => window.__dl[0]);
  check(out.name === 'Anlegg.xlsx' && out.rows.length === 2 && out.rows[0].map(c => c.v).join('|') === 'Bygg|Anleggsnummer / NS 3451-kode|Navn|Produkt|Montert år|Levetid (år)|TG|Merknad', 'in the import’s own columns – ' + out.name);
  const back = file('anlegg-ut.csv', out.rows.map(r => r.map(c => '"' + String(c && c.v != null ? c.v : c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\n'));
  await open('an', 'an'); await up(back);
  await until(own, () => !!document.querySelector('.im-sh .im-tiles') || /Kolonner/.test((document.querySelector('.im-sh .im-steps .on') || {}).textContent || ''));
  if (await own.evaluate(() => !document.querySelector('.im-sh .im-tiles'))) { check(await own.evaluate(() => [...document.querySelectorAll('.im-sh [data-immap]')].every(x => x.value)), 'every column of the downloaded list is recognised'); await click('next'); await until(own, () => !!document.querySelector('.im-sh .im-tiles')); }
  check((await tiles()).join(',') === '0,1,0', 'the downloaded list comes back as “already there” – got ' + (await tiles()).join(','));
  await own.evaluate(() => document.querySelector('.im-sh .t-shx').click()); await until(own, () => !document.querySelector('.t-sheet.im-sh:not(.ov-ghost)'));
  await own.evaluate(() => document.querySelector('#fdRoot [data-fd="dlm"][data-to="an"]').click()); await until(own, () => !!document.querySelector('.fd-dlpop [data-k="tpl"]')); await own.evaluate(() => document.querySelector('.fd-dlpop [data-k="tpl"]').click());
  check(await until(own, () => window.__dl.length === 2 && /mal\.xlsx$/.test(window.__dl[1].name || '') && window.__dl[1].rows.length === 1), 'the template is the headings only');

  /* ---- Ettersyn ---- */
  await own.evaluate(async BLD => { await window.__teamPut('anl', 'animport00000002', { b: BLD, c: '621', n: 'Heis A', src: 'man' }); }, BLD);
  check(await open('et', 'et'), 'Ettersyn has Importer');
  await up(file('ettersyn.csv', ['Bygg,Kontroll,Anlegg,Intervall,Neste,Utføres av,Lovkrav', '8201,Heiskontroll,Heis A,årlig,14.03.2027,Madeup Heisservice,ja', '8201,Brannalarm – årlig service,,,2027-02-01,drift,', '8202,Filterbytte,,hver 6. måned,ikke en dato,,'].join('\n')));
  await until(own, () => /Kolonner/.test((document.querySelector('.im-sh .im-steps .on') || {}).textContent || '')); await click('next'); await until(own, () => !!document.querySelector('.im-sh .im-tiles'));
  check((await tiles()).join(',') === '2,0,1' && await own.evaluate(() => /er ikke en dato/.test(document.querySelector('.im-sh .im-rows').textContent)), 'a date that cannot be read leaves its row out – got ' + (await tiles()).join(','));
  await click('run'); await until(own, () => !!document.querySelector('.im-sh .im-fin'));
  check(await own.evaluate(() => { const E = Object.values(window.__team.recs).filter(r => r.k === 'ets' && !r.del && r.d), h = E.find(e => e.d.n === 'Heiskontroll'), f = E.find(e => /Brannalarm/.test(e.d.n));
    return h && h.d.iv === 12 && h.d.next === '2027-03-14' && h.d.a === 'animport00000002' && h.d.c === '621' && h.d.who === 'lev' && h.d.whoN === 'Madeup Heisservice' && h.d.law === 1 && f && f.d.typ === 'brann' && f.d.ck.length > 0 && f.d.who === 'drift' && f.d.next === '2027-02-01'; }), 'words like «årlig», a firm’s name, the component and a team type are understood');
  await click('fin'); await until(own, () => !document.querySelector('.t-sheet.im-sh'));
  check(await until(own, () => /Heiskontroll/.test(document.querySelector('#fdRoot').textContent)), 'the list shows them at once');

  /* ---- Avtaler ---- */
  check(await open('avt', 'avt'), 'Avtaler has Importer');
  await up(file('avtaler.csv', ['Avtale;Leverandør;Gjelder;Bygg;Fra dato;Til dato;Oppsigelse mnd;Pris per år', 'Heisavtale;Madeup Heis;Service;Alle;;;;', 'Service ventilasjon;Madeup Luft;4 besøk i året;8202;01.01.2026;31.12.2028;3;48 000'].join('\n')));
  await until(own, () => /Kolonner/.test((document.querySelector('.im-sh .im-steps .on') || {}).textContent || '')); await click('next'); await until(own, () => !!document.querySelector('.im-sh .im-tiles'));
  check((await tiles()).join(',') === '1,1,0', 'an agreement with the same name and company is already there – got ' + (await tiles()).join(','));
  await click('run'); await until(own, () => !!document.querySelector('.im-sh .im-fin'));
  check(await own.evaluate(BLD2 => { const x = Object.values(window.__team.recs).find(r => r.k === 'avt' && !r.del && r.d && r.d.n === 'Service ventilasjon'); return x && x.d.b === BLD2 && x.d.kr === 48000 && x.d.opp === 3 && x.d.from === '2026-01-01' && x.d.to === '2028-12-31'; }, BLD2), 'dates, months and kroner are read');
  await click('fin'); await until(own, () => !document.querySelector('.t-sheet.im-sh'));

  /* ---- live 2026-12-06: the same agreement on two buildings is two; an ettersyn finds «Heis hovedinngang» from «Heis» and the team's type from its words ---- */
  await open('avt', 'avt'); await up(file('avtaler2.csv', ['Avtale;Firma;Bygg', 'Renhold dag;Madeup Rent;8201', 'Renhold dag;Madeup Rent;8202'].join('\n')));
  await until(own, () => /Kolonner|Kontroll/.test((document.querySelector('.im-sh .im-steps .on') || {}).textContent || '')); if (await own.evaluate(() => /Kolonner/.test(document.querySelector('.im-sh .im-steps .on').textContent))) await click('next'); await until(own, () => !!document.querySelector('.im-sh .im-tiles'));
  check((await tiles()).join(',') === '2,0,0', 'the same agreement and firm on two buildings is two agreements – got ' + (await tiles()).join(','));
  await own.evaluate(() => { const x = document.querySelector('.t-sheet.im-sh .t-shx, .t-sheet.im-sh [data-im="back"]'); }); await own.keyboard.press('Escape'); await new Promise(r => setTimeout(r, 400)); await own.evaluate(() => { const s = document.querySelector('.t-sheetbg'); if (s && document.querySelector('.t-sheet.im-sh')) { const x = document.querySelector('.t-sheet.im-sh .t-shx'); if (x) x.click(); } }); await until(own, () => !document.querySelector('.t-sheet.im-sh'));
  await own.evaluate(BLD2 => window.__teamPut('anl', 'animport0heis001', { b: BLD2, c: '621.001', n: 'Heis hovedinngang', p: '', y: 2015, life: 30, tg: '', tgdt: '', src: 'man', note: '' }), BLD2); await until(own, () => !!window.__team.recs.animport0heis001);
  await open('et', 'et'); await up(file('ettersyn2.csv', ['Bygg;Ettersyn;Anlegg', '8202;Periodisk kontroll av heis;Heis'].join('\n')));
  await until(own, () => /Kolonner|Kontroll/.test((document.querySelector('.im-sh .im-steps .on') || {}).textContent || '')); if (await own.evaluate(() => /Kolonner/.test(document.querySelector('.im-sh .im-steps .on').textContent))) await click('next'); await until(own, () => !!document.querySelector('.im-sh [data-im="run"]')); await click('run'); await until(own, () => !!document.querySelector('.im-sh .im-fin'));
  check(await own.evaluate(() => { const e = Object.values(window.__team.recs).find(r => r && r.k === 'ets' && !r.del && r.d && r.d.n === 'Periodisk kontroll av heis'); return !!e && e.d.a === 'animport0heis001' && e.d.typ === 'heis'; }), 'the ettersyn is linked to the one anlegg whose name starts with «Heis», and gets the team\'s type «Heis – periodisk kontroll»');
  await click('fin'); await until(own, () => !document.querySelector('.t-sheet.im-sh'));

  check(await own.evaluate(BLD2 => { const P = window.TeamFd.regParts(BLD2) || [], h = P.find(p => p.c === '621.001'); return !!h && h.n === 'Heis hovedinngang' && h.an === '621.001' && P.every(p => p.c !== '621'); }, BLD2), 'a befaring started from the register keeps an anlegg\'s own number and name (621.001 Heis hovedinngang)');
  /* ---- Avvik: always new, as tasks ---- */
  check(await open('av', 'av'), 'Avvik has Importer');
  await up(file('avvik.csv', ['Avvik;Bygg;Alvorlighet;Hvor;Frist', 'Løs himlingsplate;8201;lav;Gang 2. etg;01.02.2027', 'Løs himlingsplate;8201;Høy;Gang 2. etg;'].join('\n')));
  await until(own, () => /Kolonner/.test((document.querySelector('.im-sh .im-steps .on') || {}).textContent || '')); await click('next'); await until(own, () => !!document.querySelector('.im-sh .im-tiles'));
  check((await tiles()).join(',') === '2,0,0', 'two rows alike are two deviations – got ' + (await tiles()).join(','));
  await click('run'); await until(own, () => !!document.querySelector('.im-sh .im-fin'));
  check(await own.evaluate(BLD => { const A = Object.values(window.__team.recs).filter(r => r.k === 'action' && !r.del && r.d && r.d.avv); return A.length === 2 && A.every(a => a.d.avv.b === BLD && a.d.owner === 'owner@x.no' && a.d.done === false) && A.some(a => a.d.avv.sev === 'hoy') && A.some(a => a.d.due === '2027-02-01'); }, BLD), 'each is a task with its building, severity and deadline');
  await click('fin'); await until(own, () => !document.querySelector('.t-sheet.im-sh'));

  /* ---- the register, the price list and the building types use the same import ---- */
  await own.evaluate(() => { location.hash = '#fo'; }); await until(own, () => !!document.querySelector('#fdRoot [data-fd="imp"][data-to="reg"]'));
  check(await own.evaluate(() => { const t = [...document.querySelector('#fdRoot .fd-ch').querySelectorAll('button')].map(x => x.textContent.trim()), i = t.indexOf('Importer'); return i > 0 && /^Last ned/.test(t[i - 1]) && /^\+/.test(t[i + 1]); }), 'the register has Last ned, Importer and + Nytt bygg');
  await own.evaluate(() => document.querySelector('#fdRoot [data-fd="imp"][data-to="reg"]').click()); await until(own, () => !!document.querySelector('.t-sheet.im-sh [data-imfile]'));
  await up(file('bygg.csv', ['Eiendomsnummer;Byggnummer;Byggnavn;Adresse;BTA;Byggeår;Bygningstype', '95001;8201;Skolen;Importveien 1;1200;1975;613', '95002;8301;Barnehagen;Lekeveien 4;420;2009;612', ';;;;300;;'].join('\n')));
  await until(own, () => /Kolonner/.test((document.querySelector('.im-sh .im-steps .on') || {}).textContent || '')); await click('next'); await until(own, () => !!document.querySelector('.im-sh .im-tiles'));
  check((await tiles()).join(',') === '1,1,1' && await own.evaluate(() => /Mangler byggnummer, navn eller adresse/.test(document.querySelector('.im-sh .im-rows').textContent)), 'buildings: a known building number is already there, a row with nothing to call it is left out – got ' + (await tiles()).join(','));
  await click('run'); await until(own, () => !!document.querySelector('.im-sh .im-fin'));
  check(await own.evaluate(() => { const b = Object.values(window.__team.recs).find(r => r.k === 'bld' && !r.del && r.d && r.d.bid === '8301'); return b && b.d.eid === '95002' && b.d.bta === 420 && b.d.year === '2009' && b.d.ns === '612' && !!b.d.type && b.d.st === 'ib' && b.d.en === 'Lekeveien 4'; }), 'the new building has its fields, with the type’s name from the code');
  await click('fin'); await until(own, () => !document.querySelector('.t-sheet.im-sh'));
  const fake = attr => own.evaluate(attr => { const b = document.createElement('button'); b.setAttribute(attr, ''); document.body.appendChild(b); b.click(); b.remove(); }, attr);
  await fake('data-lpimp'); await until(own, () => !!document.querySelector('.t-sheet.im-sh [data-imfile]'));
  await up(file('priser.csv', ['232;Yttervegg, ny kledning;m2;1 250,50;40;12', '362;Aggregat;stk;480000;25;', 'abc;Uten kode;stk;10;;', '263;Uten pris;m2;;;'].join('\n')));
  check(await until(own, () => /Fila har ingen overskrifter/.test((document.querySelector('.im-sh .im-body') || {}).textContent || '') && [...document.querySelectorAll('.im-sh [data-immap]')].map(x => x.value).join() === 'c,n,u,p,L,mt'), 'a price list without headings is read by the order of its columns');
  await click('next'); await until(own, () => !!document.querySelector('.im-sh .im-tiles'));
  check((await tiles()).join(',') === '2,0,2' && await own.evaluate(() => /tas med/.test(document.querySelector('.im-sh .im-tiles').textContent) && !document.querySelector('.im-sh .im-pick')), 'two prices are taken, two rows lack a code or a price – got ' + (await tiles()).join(','));
  await click('run'); await until(own, () => /2 priser lagt inn/.test((document.querySelector('.im-sh .im-fin') || {}).textContent || ''));
  check(await own.evaluate(() => { const r = window.__team.recs.cfglccpris; return r && r.d.r.length === 2 && r.d.r[0].c === '232' && r.d.r[0].p === 1250.5 && r.d.r[0].L === 40 && r.d.r[1].u === 'stk' && r.d.src === 'priser.csv'; }), 'the price list is saved as before');
  await click('undo'); check(await until(own, () => /Importen er angret/.test(document.querySelector('.im-sh .im-fin').textContent) && !(window.__team.recs.cfglccpris.d.r || []).length), 'Angre takes the price list back to what it was');
  await click('fin'); check(await until(own, () => !document.querySelector('.t-sheet.im-sh') && /Prisliste for LCC/.test((document.querySelector('.t-sheet h2') || {}).textContent || '')), 'Ferdig goes back to the price list’s own sheet');
  await own.evaluate(() => { const c = document.querySelector('.t-sheet [data-act=close]'); if (c) c.click(); }); await sl(300);
  await fake('data-btimp'); await until(own, () => !!document.querySelector('.t-sheet.im-sh [data-imfile]'));
  await up(file('typer.csv', ['kode;navn', '111;Enebolig', '112;Enebolig med hybel', '9;Feil kode'].join('\n')));
  await until(own, () => /Kolonner/.test((document.querySelector('.im-sh .im-steps .on') || {}).textContent || '')); await click('next'); await until(own, () => !!document.querySelector('.im-sh .im-tiles'));
  check(await own.evaluate(() => /Fant bare 2/.test(document.querySelector('.im-sh .im-body').textContent) && document.querySelector('.im-sh [data-im="run"]').disabled && /Koden må ha tre sifre/.test(document.querySelector('.im-sh .im-rows').textContent)), 'building types: too few codes stops the import, as before');
  await own.evaluate(() => document.querySelector('.im-sh .t-shx').click()); await until(own, () => !document.querySelector('.t-sheet.im-sh:not(.ov-ghost)')); await sl(300);

  /* ---- Møter and Oppgaver have Last ned and Importer too (JP 2026-12-05 18:46) ---- */
  await own.evaluate(() => { location.hash = '#actions'; });
  check(await until(own, () => { const b = [...document.querySelectorAll('.t-lbar button')].filter(x => !x.closest('.t-bgmenu')).map(x => x.textContent.trim()); const i = b.indexOf('Importer'); return i > 0 && /^Last ned/.test(b[i - 1]) && /Ny oppgave/.test(b[b.length - 1]); }), 'Oppgaver has Last ned, Importer and Ny oppgave in that order');
  /* one button size in every list head (JP 2026-12-05 22:16): 36 px on Oppgaver as on Drift */
  const hs = async sel => own.evaluate(sel => { const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1; return [...document.querySelectorAll(sel)].filter(b => b.offsetParent && !b.closest('.t-bgmenu, .fd-dlpop')).map(b => Math.round(b.getBoundingClientRect().height / z)); }, sel);
  const hA = await hs('.t-lbar .t-btn'); await own.evaluate(() => { location.hash = '#drift=an'; }); await until(own, () => !!document.querySelector('#fdRoot [data-fd="imp"]'));
  const hD = await hs('#fdRoot [data-fd="imp"], #fdRoot [data-fd="dlm"]'); await own.evaluate(() => { location.hash = '#actions'; }); await until(own, () => !!document.querySelector('.t-lbar [data-limp="act"]'));
  check(hA.length >= 3 && hD.length >= 1 && new Set(hA.concat(hD)).size === 1 && hA[0] === 36, 'list-head buttons are one size on Oppgaver and Drift – ' + JSON.stringify([hA, hD]));
  await own.evaluate(() => document.querySelector('.t-lbar [data-limp="act"][data-w="open"]').click()); await until(own, () => !!document.querySelector('.t-sheet.im-sh [data-imfile]'));
  await up(file('oppgaver.csv', ['Oppgave;Ansvarlig;Frist;Ferdig', 'Bestille filter;Owner;10.01.2027;', 'Sende tilbud;;15.01.2027;ja', ';Owner;;'].join('\n')));
  await until(own, () => /Kolonner/.test((document.querySelector('.im-sh .im-steps .on') || {}).textContent || '')); await click('next'); await until(own, () => !!document.querySelector('.im-sh .im-tiles'));
  check((await tiles()).join(',') === '2,0,1', 'two actions are new, one row lacks its text – got ' + (await tiles()).join(','));
  await click('run'); await until(own, () => !!document.querySelector('.im-sh .im-fin'));
  check(await own.evaluate(() => { const A = Object.values(window.__team.recs).filter(r => r.k === 'action' && !r.del && r.d && !r.d.avv); const a = A.find(x => x.d.text === 'Bestille filter'), b2 = A.find(x => x.d.text === 'Sende tilbud'); return a && a.d.owner === 'owner@x.no' && a.d.due === '2027-01-10' && a.d.done === false && b2 && b2.d.done === true && b2.d.owner === 'owner@x.no'; }), 'they are ordinary actions: who, deadline, done');
  await click('fin'); await until(own, () => !document.querySelector('.t-sheet.im-sh'));
  check(await until(own, () => /Bestille filter/.test(document.querySelector('#app').textContent)), 'and the list shows them');
  await own.evaluate(() => { window.__dl = []; });
  await own.evaluate(() => document.querySelector('.t-lbar [data-limp="act"][data-w="list"]').click());
  check(await until(own, () => window.__dl.length === 1 && window.__dl[0].name === 'Oppgaver.xlsx' && window.__dl[0].rows.length === 3 && !window.__dl[0].rows.some(r => /himlingsplate/.test(JSON.stringify(r)))), 'the list downloads – without Drift’s deviations');
  await own.evaluate(() => { location.hash = '#meetings'; }); await until(own, () => !!document.querySelector('.t-lbar [data-limp="meet"][data-w="open"]'));
  await own.evaluate(() => document.querySelector('.t-lbar [data-limp="meet"][data-w="open"]').click()); await until(own, () => !!document.querySelector('.t-sheet.im-sh [data-imfile]'));
  await up(file('moter.csv', ['Tittel,Dato,Fra,Til,Sted', 'Driftsmøte,12.01.2027,9.00,10:30,Rom 2', 'Feil tid,13.01.2027,kl ni,,'].join('\n')));
  await until(own, () => /Kolonner/.test((document.querySelector('.im-sh .im-steps .on') || {}).textContent || '')); await click('next'); await until(own, () => !!document.querySelector('.im-sh .im-tiles'));
  check((await tiles()).join(',') === '1,0,1' && await own.evaluate(() => /Klokkeslettet må være tt:mm/.test(document.querySelector('.im-sh .im-rows').textContent)), 'a meeting needs a proper time – got ' + (await tiles()).join(','));
  await click('run'); await until(own, () => !!document.querySelector('.im-sh .im-fin'));
  check(await own.evaluate(() => { const m = Object.values(window.__team.recs).find(r => r.k === 'meeting' && !r.del && r.d && r.d.title === 'Driftsmøte'); return m && m.d.date === '2027-01-12' && m.d.from === '09:00' && m.d.to === '10:30' && m.d.place === 'Rom 2' && Array.isArray(m.d.att); }), 'the meeting has its date, times and place');
  await click('fin'); await until(own, () => !document.querySelector('.t-sheet.im-sh'));
  /* the register's list and template (they did nothing: the Excel writer wasn't loaded for them) */
  await own.evaluate(() => { location.hash = '#fo'; }); await until(own, () => !!document.querySelector('#fdRoot [data-fd="dlm"][data-to="reg"]'));
  await own.evaluate(() => { window.__dl = []; document.querySelector('#fdRoot [data-fd="dlm"][data-to="reg"]').click(); }); await until(own, () => !!document.querySelector('.fd-dlpop [data-k="list"]')); await own.evaluate(() => document.querySelector('.fd-dlpop [data-k="list"]').click());
  check(await until(own, () => window.__dl.length === 1 && /^Bygg.*\.xlsx$/.test(window.__dl[0].name || '') && window.__dl[0].rows.length >= 3), 'the register’s list downloads');
  /* ---- sorting a list by a column ---- */
  await own.evaluate(() => { location.hash = '#drift=et'; }); await until(own, () => document.querySelectorAll('#fdRoot .fd-tbl .fd-tr.fd-click').length >= 2 && !!document.querySelector('#fdRoot [data-fdsort]'));
  const names = () => own.evaluate(() => [...document.querySelectorAll('#fdRoot .fd-tbl .fd-tr.fd-click b')].map(x => x.textContent));
  const n0 = await names(); await own.evaluate(() => document.querySelector('#fdRoot .fd-th [data-fdsort="0"]').click());
  const n1 = await names(); check(n1.join('|') === n0.slice().sort((a, b2) => a.toLowerCase().localeCompare(b2.toLowerCase(), 'nb')).join('|') && await own.evaluate(() => document.querySelector('#fdRoot .fd-th [data-fdsort="0"]').dataset.dir === 'up'), 'a click on a heading sorts the list by that column – ' + n1.join(', '));
  await own.evaluate(() => document.querySelector('#fdRoot .fd-th [data-fdsort="0"]').click());
  check((await names()).join('|') === n1.slice().reverse().join('|'), 'a second click turns it');
  await own.evaluate(() => document.querySelector('#fdRoot .fd-th [data-fdsort="2"]').click());
  check(await own.evaluate(() => { const d = [...document.querySelectorAll('#fdRoot .fd-tbl .fd-tr.fd-click')].map(r => { const m = /(\d{2})\.(\d{2})\.(\d{4})/.exec(r.children[2].textContent); return m ? m[3] + m[2] + m[1] : ''; }).filter(Boolean); return d.length >= 2 && d.join() === d.slice().sort().join(); }), 'dates sort as dates');

  /* ---- who sees what: whoever may add a row by hand may import: Kan lese only reads, Kan redigere has the register (Drift needs a work role), the price list and building types stay with admins ---- */
  const as = async role => { await own.evaluate(role => { window.__team.me.member.role = role; window.__team.lastHtml = ''; location.hash = '#overview'; }, role); await sl(250); };
  const btns = async (hash, sel) => { await own.evaluate(h => { location.hash = h; }, hash); await until(own, s => !!document.querySelector(s), 10000, sel); await sl(250); return own.evaluate(() => [...document.querySelectorAll('#fdRoot .fd-ch button, #fdRoot .t-start button')].map(x => x.textContent.trim()).join('|')); };
  await as('read');
  let t1 = await btns('#drift=et', '#fdRoot .fd-ch'), t2 = await btns('#drift=an', '#fdRoot .fd-ch'), t3 = await btns('#drift=avt', '#fdRoot .fd-ch'), t4 = await btns('#fo', '#fdRoot .fd-ch');
  check(![t1, t2, t3, t4].some(t => /Importer|\+ /.test(t)) && [t1, t2, t3, t4].every(t => /Last ned/.test(t)), 'Kan lese sees the lists and Last ned, but no Importer and no + Ny – ' + [t1, t2, t3, t4].join(' / '));
  check(await own.evaluate(() => { location.hash = '#drift=et'; return true; }) && await until(own, () => /Du kan lese Drift/.test((document.querySelector('#fdRoot .fd-ro') || {}).textContent || '')), 'and Drift says why');
  await as('edit');
  t1 = await btns('#drift=et', '#fdRoot .fd-ch'); t2 = await btns('#drift=an', '#fdRoot .fd-ch'); t3 = await btns('#drift=avt', '#fdRoot .fd-ch'); t4 = await btns('#fo', '#fdRoot .fd-ch');
  check(/Importer/.test(t4) && /\+ Nytt bygg/.test(t4) && ![t1, t2, t3].some(t => /Importer|\+ /.test(t)), 'Kan redigere imports buildings; in Drift only a work role gives more than reading (as for adding by hand) – ' + [t1, t2, t3, t4].join(' / '));
  await fake('data-lpimp'); await sl(500);
  check(await own.evaluate(() => !document.querySelector('.t-sheet.im-sh')), 'but not the import of the price list');
  await as('admin');

  /* ---- a phone: the sheet fits ---- */
  await own.setViewport({ width: 393, height: 800, isMobile: true, hasTouch: true }); await own.reload(); await until(own, () => !!document.querySelector('.t-tabs') || !!document.querySelector('form[data-form=unlock]'), 20000);
  if (await own.$('form[data-form=unlock]')) { await own.type('form[data-form=unlock] input[type=password]', 'owner-pass-1'); await own.click('form[data-form=unlock] button[type=submit]'); await until(own, () => !!document.querySelector('.t-tabs'), 20000); }
  check(await open('an', 'an'), 'on a phone Importer is there too');
  await up(anl); await until(own, () => !!document.querySelector('.im-sh .im-tiles') || !!document.querySelector('.im-sh .im-map'));
  if (await own.evaluate(() => !!document.querySelector('.im-sh .im-tiles'))) await click('back');
  await until(own, () => !!document.querySelector('.im-sh .im-map'));
  check(await own.evaluate(() => { const s = document.querySelector('.t-sheet.im-sh'), w = document.documentElement.clientWidth; return [...s.querySelectorAll('.im-map select, .im-col, .im-steps, .im-foot button')].every(e => { const r = e.getBoundingClientRect(); return r.left >= -1 && r.right <= w + 1; }); }), 'the columns step fits a phone');
  await click('next'); await until(own, () => !!document.querySelector('.im-sh .im-tiles'));
  check(await own.evaluate(() => { const s = document.querySelector('.t-sheet.im-sh'), w = document.documentElement.clientWidth; return [...s.querySelectorAll('.im-tiles > div, .im-rows li, .im-nob select, .im-foot button')].every(e => { const r = e.getBoundingClientRect(); return r.left >= -1 && r.right <= w + 1; }) && !/undefined|NaN|\bnull\b/.test(s.innerText); }), 'and so does Check – no undefined, NaN or null');
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error(e); check(false, 'crashed: ' + e.message); srv.kill(); done(); });
