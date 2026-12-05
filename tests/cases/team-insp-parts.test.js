/* Befaring step 2 – the building parts (JP 2026-11-30 16:26–18:09, plan claude/plan-befaring-forhandsliste-2026-11-30.md): the list from the
   last condition survey (one line per NS code, rows about the flats left out) or from the NS picker 2–7 with the team's own parts; each
   part unchanged / changed / not examined; findings numbered per code; a finding names its cause, the cause gets a finding, is lifted to
   the priority of what it causes and lists what it leads to; "Leads to …" from the cause's side; several photos; new places for the team.
   Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const zlib = require('zlib');
function unzip(buf, namesOnly) { const out = {}; let e = buf.length - 22; while (e > 0 && buf.readUInt32LE(e) !== 0x06054b50) e--; let p = buf.readUInt32LE(e + 16); const n = buf.readUInt16LE(e + 10);
  for (let i = 0; i < n; i++) { const m = buf.readUInt16LE(p + 10), cs = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42), name = buf.slice(p + 46, p + 46 + nl).toString();
    if (!namesOnly) { const ds = lo + 30 + buf.readUInt16LE(lo + 26) + buf.readUInt16LE(lo + 28), raw = buf.slice(ds, ds + cs), d = m === 8 ? zlib.inflateRawSync(raw) : raw; out[name] = /\.(xml|rels)$/.test(name) ? d.toString('utf8') : d; } else out[name] = 1; p += 46 + nl + xl + cl; }
  return out; }
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 660, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tip-'));
const CSV = ['Anlegg nr;Anleggsnavn;Tilstandsgrad;KG;KT;Tilstandsdato;Tilstandsbeskrivelse;Bygg nr.;Byggnavn;Tiltaksbeskr.',
  '200.000;Bygning generelt;3;3;Ø - Økonomi;2021-02-15;Baderommene i leilighetene lekker – made-up.;10001;Madeup blokk;Våtromsrehab',
  '217.000;Drenering;2;2;Ø - Økonomi;2021-02-23;Drenering fra byggeår – made-up.;10001;Madeup blokk;Kontroll',
  '231.000;Bærende yttervegger;2;2;Ø - Økonomi;2021-02-23;Fukt nederst på kjellervegg – made-up.;10001;Madeup blokk;Utbedring',
  '235.000;Utvendig kledning og overflate;2;1;E - Estetikk;2021-02-23;Malingsflass – made-up.;10001;Madeup blokk;Maling',
  '235.000;Utvendig kledning og overflate;1;1;E - Estetikk;2021-02-24;Sålebenk med avskalling – made-up.;10001;Madeup blokk;Reparasjon',
  '2341.000;Utvendige vinduer;2;2;S - Sikkerhet;2021-02-23;Råte i karm – made-up.;10001;Madeup blokk;Importert fra Excel',
  '412.000;Jording for elkraftinstallasjoner;IU;2;S - Sikkerhet;2020-10-01;Bod låst – made-up.;10001;Madeup blokk;Importert fra Excel'].join('\n');
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const pg = await b.newPage(); await pg.setViewport({ width: 400, height: 860, isMobile: true, hasTouch: true });
  const errs = []; pg.on('pageerror', e => { errs.push(e.message); if (process.env.DBG) console.log('PAGEERR', e.stack); });
  const ck = sel => pg.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('no ' + s); e.click(); }, sel);
  const setSel = (sel, v) => pg.evaluate((s, v) => { const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, sel, v);
  const recs = () => pg.evaluate(() => Object.values(window.__team.recs).filter(r => !r.del && r.d).map(r => ({ id: r.id, k: r.k, d: r.d })));
  await pg.setCookie({ name: 'who', value: 'owner%40x.no', domain: 'localhost', path: '/' });
  await pg.evaluateOnNewDocument(() => { if (!localStorage.getItem('team.lang')) localStorage.setItem('team.lang', 'en'); });
  await pg.goto(T); await pg.waitForSelector('form[data-form=setup]');
  await pg.type('input[name=name]', 'Kari'); await pg.type('input[name=pass]', 'owner-pass-1'); await pg.type('input[name=pass2]', 'owner-pass-1');
  await pg.click('button[type=submit]'); await until(pg, () => !!document.querySelector('.t-tabs'), 20000);
  await pg.goto(T + '#insp'); await until(pg, () => !!document.querySelector('.t-insp2 [data-inew]'), 15000);
  await pg.evaluate(() => { window.__puts = []; const f0 = window.fetch; window.fetch = function (u, o) { if (/\/api\/rec$/.test(String(u)) && o && o.method === 'PUT') { try { const j = JSON.parse(o.body); window.__puts.push({ k: j.k, nq: !!j.nq }); } catch (e) {} } return f0.apply(this, arguments); }; });
  await ck('.t-insp2 [data-inew]'); await until(pg, () => !!document.querySelector('form[data-iform]'));
  await pg.type('form[data-iform] input[name=name]', 'Madeup blokk');
  await ck('form[data-iform] button[type=submit]'); await until(pg, () => !!document.querySelector('.t-insp2 .fdv-title h2'));
  const pi = await pg.evaluate(() => location.hash.slice(4));
  check(await pg.evaluate(() => window.__puts.some(x => x.k === 'insp') && window.__puts.filter(x => x.k === 'insp').every(x => x.nq)), 'a new befaring with nothing in it tells nobody (no push) ' + JSON.stringify(await pg.evaluate(() => window.__puts)));
  check(await pg.evaluate(p => (window.__team.recs[p].d.st || '') === '', pi), 'it starts as Not started');
  await ck('[data-istep="p"]');
  check(await until(pg, () => !!document.querySelector('.t-ichoose [data-iximp]') && !!document.querySelector('.t-ichoose [data-ipick]')), 'step 2 starts with a choice: the last condition survey or NS 3451');
  /* the last condition survey */
  const csv = path.join(tmp, 'survey.csv'); fs.writeFileSync(csv, CSV);
  await (await pg.$('.t-ichoose input[data-iximp]')).uploadFile(csv);
  /* the file goes through the same import as every list: Fil → Kolonner, then its own check (JP 2026-12-05 18:46) */
  check(await until(pg, () => /Columns/.test((document.querySelector('.im-sh .im-steps .on') || {}).textContent || '') && !document.querySelector('.im-sh [data-im="next"]').disabled), 'the survey file comes into the one import, its columns guessed');
  await pg.evaluate(() => document.querySelector('.im-sh [data-im="next"]').click());
  check(await until(pg, () => !!document.querySelector('[data-ixgo=""]')), 'the file is read and shown before anything is made');
  const pv = await pg.evaluate(() => document.querySelector('.t-sheet').innerText);
  check(/Check/.test((await pg.evaluate(() => (document.querySelector('.t-sheet .im-steps .on') || {}).textContent)) || ''), 'its own check is step 3 of the same four');
  check(/Rows in the file\s*7/.test(pv) && /first row per code\)\s*5/.test(pv) && /2021/.test(pv), 'it says 7 rows → 5 building parts, last assessed 2021 ' + JSON.stringify(pv.slice(0, 200)));
  check(await pg.evaluate(() => document.querySelectorAll('[data-ixkeep]').length === 1 && /200/.test(document.querySelector('.t-ixflat').textContent)), 'the row about the flats is left out (the common areas only)');
  await ck('[data-ixkeep]'); check(await until(pg, () => /\(6 building parts\)/.test(document.querySelector('[data-ixgo=""]').textContent)), '… ticking it takes it in'); await ck('[data-ixkeep]');
  await until(pg, () => /\(5 building parts\)/.test(document.querySelector('[data-ixgo=""]').textContent));
  await ck('[data-ixgo=""]');
  check(await until(pg, () => document.querySelectorAll('.t-iparts .kit-main').length === 5), 'the list has the five building parts');
  const L1 = await pg.evaluate(() => [...document.querySelectorAll('.t-iparts .kit-main')].map(x => x.dataset.ipart.split(':')[1] + '|' + x.innerText.replace(/\s+/g, ' ')));
  check(/^217\|.*Drenering.*Not checked.*TG 2/.test(L1[0]) && /^2341/.test(L1[2]) && /^412\|.*TG IU/.test(L1[4]) && await pg.evaluate(() => [...document.querySelectorAll('.fdv-body .t-ipfold .fdv-h')].map(h => h.textContent.charAt(0)).join('') === '24'), 'in NS order, grouped 2 and 4, each with last time’s TG ' + JSON.stringify(L1));
  let st = await recs(); let ins = st.find(r => r.id === pi);
  check(ins.d.bid === '10001' && ins.d.bname === 'Madeup blokk' && ins.d.src && ins.d.src.rows === 7 && ins.d.parts.find(p => p.c === '235').last.more.length === 1, 'the building number and name come from the file; the second 235 row is kept under “Last time”');
  /* a part: last time, today, a finding with its cause */
  await ck('[data-ipart$=":231"]');
  check(await until(pg, () => /Last time \(2021\)/.test(document.querySelector('.t-ilastbox').textContent) && !!document.querySelector('.t-ilastd')), 'the part shows last time with the old text folded away');
  /* the state is one line with a small menu (JP 2026-12-02 "number 4"); choosing only sets it and keeps the day and who */
  check(await pg.evaluate(() => /Condition today: Not checked/.test(document.querySelector('.t-ipsl').textContent) && !document.querySelector('.t-ips button') && document.querySelector('.t-ipsm .dc-addlist').hidden), 'the part says “Condition today: Not checked” with its menu closed – no boxed buttons');
  await pg.click('[data-ipsm]'); check(await until(pg, () => !document.querySelector('.t-ipsm .dc-addlist').hidden && document.querySelectorAll('.t-ipsm [data-ips]').length === 3), 'tapping it opens the menu with the three states');
  await pg.click('[data-ips$=":231:chg"]');
  check(await until(pg, p => window.__team.recs[p].d.st === 'go', 8000, pi), 'the first checked part sets it In progress');
  const today = await pg.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); });
  check(await until(pg, () => /Condition today: Changed/.test(document.querySelector('.t-ipsl').textContent) && /checked .* by Kari/.test(document.querySelector('.t-ipsdt').textContent)), 'choosing Changed sets it, with the day it was checked and who');
  await sl(500); check(!(await pg.$('form[data-ifform]')), '… and opens nothing by itself (JP 2026-12-02)');
  check((await recs()).find(r => r.id === pi).d.ps['231'].dt === today, 'the state keeps today\'s date');
  await ck('[data-ifind][data-icode="231"]');
  check(await until(pg, () => !!document.querySelector('form[data-ifform]')), '“New finding” opens a new finding');
  check(await pg.evaluate(t => document.querySelector('form[data-ifform] input[name=dt]').value === t, today), 'the finding has a date seen, today by default');
  check(await pg.evaluate(() => { const f = document.querySelector('form[data-ifform]'); return f.tg.value === '2' && f.kg.value === '2' && f.kt.value === 'cost' && /231\.000/.test(document.querySelector('.t-sheet h2').textContent); }), 'it starts from last time’s grades and is numbered 231.000');
  check(await pg.evaluate(() => { const o = [...document.querySelectorAll('form[data-ifform] select[name=cz] optgroup')]; return o[0] && /Usual/.test(o[0].label) && o[0].querySelector('option').value === '217'; }), 'the usual causes come first (217 Drainage for an outer wall)');
  await pg.select('form[data-ifform] select[name=tg]', '3');
  await pg.type('form[data-ifform] textarea[name=text]', 'Avskalling og saltutslag – made-up.');
  await pg.select('form[data-ifform] select[name=cz]', '217'); await pg.select('form[data-ifform] select[name=pl]', 'Kjeller');
  await pg.type('form[data-ifform] input[name=cost]', '35000'); await ck('form[data-ifform] [data-ilife="1"]'); await ck('form[data-ifform] [data-ilife="1"]');
  const png = path.join(tmp, 'a.png'), png2 = path.join(tmp, 'b.png');
  const mk = c => pg.evaluate(c => { const v = document.createElement('canvas'); v.width = 600; v.height = 800; const x = v.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 600, 800); return v.toDataURL('image/png').split(',')[1]; }, c);
  fs.writeFileSync(png, Buffer.from(await mk('#3a7'), 'base64')); fs.writeFileSync(png2, Buffer.from(await mk('#a37'), 'base64'));
  await (await pg.$('form[data-ifform] input[name=photo2]')).uploadFile(png, png2);
  await pg.evaluate(() => { window.__puts = []; });
  await ck('form[data-ifform] button[type=submit]');
  await sl(1500); check(await pg.evaluate(() => window.__puts.filter(x => x.k === 'inf').every(x => !x.nq) && window.__puts.filter(x => x.k === 'insp').every(x => !x.nq)), 'once it has a finding, changes are news again ' + JSON.stringify(await pg.evaluate(() => window.__puts)));
  check(await until(pg, () => !document.querySelector('form[data-ifform]') && document.querySelectorAll('.t-if').length === 1, 20000), 'the finding is saved on the part');
  st = await recs(); const f231 = st.find(r => r.k === 'inf' && r.d.pi === pi && r.d.code === '231'), f217 = st.find(r => r.k === 'inf' && r.d.pi === pi && r.d.code === '217');
  check(f231 && f231.d.dt === today, 'the finding keeps the day it was seen');
  check(f231 && f231.d.seq === 0 && f231.d.cz === '217' && f231.d.pl === 'Kjeller' && f231.d.cost === 35000 && f231.d.life === 2 && f231.d.photos.length === 2 && f231.d.photos.every(p => p.pf && p.pf.fid), 'the finding keeps its number, cause, place, cost, remaining life and two photos ' + JSON.stringify(f231 && Object.assign({}, f231.d, { photos: (f231.d.photos || []).length })));
  check(f217 && f217.d.atp === 'exam' && /231\.000/.test(f217.d.text), 'the cause gets a finding of its own (closer examination)');
  check(await until(pg, () => /\+1/.test((document.querySelector('.t-ifpn') || {}).textContent || '')), 'the row shows the first photo and “+1”');
  check(await pg.evaluate(() => /Immediate action/.test(document.querySelector('.t-if').textContent) && /Caused by 217/.test(document.querySelector('.t-if').textContent)), 'TG3 × KG2 is suggested Immediate action; the row says it is damage from 217');
  st = await recs(); ins = st.find(r => r.id === pi);
  check(ins.d.ps['231'].st === 'chg' && ins.d.st === 'go', 'the part is marked changed and the inspection in progress');
  /* a part from the survey file is an anlegg as in the FDV system: everything found on it keeps 231.000, and a condition has several tiltak (JP 2026-12-02) */
  check(await pg.evaluate(() => /Anlegg from import/.test(document.querySelector('.t-iptags').textContent) && /New condition on 231\.000/.test(document.querySelector('[data-ifind][data-icode="231"]').textContent)), 'the part says it is an anlegg from the FDV system, and the button adds a new condition on 231.000');
  /* a part's name can be changed – a typo from the survey file (JP 2026-12-02 23:19); empty goes back to the standard's name */
  await ck('[data-ipren="' + pi + ':231"]'); await until(pg, () => !!document.querySelector('form[data-iprenf] input[name=n]'));
  await pg.evaluate(() => { const i = document.querySelector('form[data-iprenf] input[name=n]'); i.value = 'Yttervegger, made-up'; document.querySelector('form[data-iprenf]').requestSubmit(); });
  check(await until(pg, async () => !document.querySelector('form[data-iprenf]') && /Yttervegger, made-up/.test(document.querySelector('.t-iph').textContent)), 'the part gets its new name');
  st = await recs(); ins = st.find(r => r.id === pi); check((ins.d.parts.find(x => x.c === '231') || {}).n === 'Yttervegger, made-up', 'the new name is saved on the part');
  await ck('[data-ipren="' + pi + ':231"]'); await until(pg, () => !!document.querySelector('form[data-iprenf] input[name=n]'));
  await pg.evaluate(() => { document.querySelector('form[data-iprenf] input[name=n]').value = ''; document.querySelector('form[data-iprenf]').requestSubmit(); });
  check(await until(pg, () => !document.querySelector('form[data-iprenf]') && !/made-up/.test(document.querySelector('.t-iph').textContent)), 'an empty name goes back to the name it had');
  await ck('[data-ifind][data-icode="231"]'); await until(pg, () => !!document.querySelector('form[data-ifform] .t-itr'));
  check(await pg.evaluate(() => document.querySelectorAll('form[data-ifform] .t-itr').length === 1), 'the sheet starts with one tiltak row');
  await pg.type('form[data-ifform] textarea[name=text]', 'Riss i pussen – made-up.');
  await pg.type('form[data-ifform] .t-itr:nth-child(1) input[name=action]', 'Pusse om'); await pg.type('form[data-ifform] .t-itr:nth-child(1) input[name=cost]', '8000');
  await ck('form[data-ifform] [data-itadd]'); check(await until(pg, () => document.querySelectorAll('form[data-ifform] .t-itr').length === 2), '+ Add tiltak adds a row');
  await pg.type('form[data-ifform] .t-itr:nth-child(2) input[name=action]', 'Male fasaden'); await pg.type('form[data-ifform] .t-itr:nth-child(2) input[name=cost]', '12000');
  await pg.select('form[data-ifform] .t-itr:nth-child(2) select[name=pri]', 'y3');
  if (process.env.SHOT) { await pg.evaluate(() => document.querySelector('.t-itbox').scrollIntoView({ block: 'center' })); await sl(300); await pg.screenshot({ path: '/tmp/ti-tt-sheet.png' }); }
  await ck('form[data-ifform] button[type=submit]');
  check(await until(pg, () => !document.querySelector('form[data-ifform]') && document.querySelectorAll('.t-if').length === 2, 20000), 'the second condition is saved on the anlegg');
  check(await pg.evaluate(() => { const n = [...document.querySelectorAll('.t-if .t-ifn')].map(e => e.textContent); return n.length === 2 && n.every(t => /^231\.000/.test(t)) && /condition 2 of 2/.test(document.querySelectorAll(".t-if")[1].textContent); }), 'both are numbered 231.000 – “condition 1 of 2”, “condition 2 of 2” – no 231.001');
  if (process.env.SHOT) { await pg.evaluate(() => document.querySelectorAll('.t-if')[1].scrollIntoView({ block: 'center' })); await sl(300); await pg.screenshot({ path: '/tmp/ti-tt-row.png' }); }
  st = await recs(); const f2 = st.find(r => r.k === 'inf' && r.d.pi === pi && /Riss i pussen/.test(r.d.text));
  check(f2 && f2.d.tt.length === 2 && f2.d.cost === 20000 && f2.d.tt[1].p === 'y3' && /Pusse om; Male fasaden/.test(f2.d.action), 'its two tiltak are kept, the cost is their sum ' + JSON.stringify(f2 && f2.d.tt));
  check(await pg.evaluate(() => /Pusse om.*8,000 kr.*Male fasaden.*12,000 kr.*Sum excl\. VAT.*20,000 kr/s.test(document.querySelectorAll('.t-if')[1].innerText)), 'the row lists the tiltak with their cost and the sum');
  /* the next condition on the same anlegg is still 231.000 */
  await ck('[data-ifind][data-icode="231"]'); await until(pg, () => !!document.querySelector('form[data-ifform]'));
  check(await pg.evaluate(() => /231\.000/.test(document.querySelector('.t-sheet h2').textContent) && !/231\.00[12]/.test(document.querySelector('.t-sheet h2').textContent)), 'the next condition on 231 is also 231.000');
  await pg.type('form[data-ifform] textarea[name=text]', 'Riss i murpuss – made-up.');
  await setSel('form[data-ifform] select[name=pl]', '__new'); await pg.type('form[data-ifform] input[name=plnew]', 'Oppgang C');
  await ck('form[data-ifform] button[type=submit]'); await until(pg, () => !document.querySelector('form[data-ifform]') && document.querySelectorAll('.t-if').length === 3, 15000);
  check(await until(pg, () => { const r = window.__team.recs.cfginspplaces; return r && r.d && r.d.l.indexOf('Oppgang C') >= 0; }, 8000), 'a new place is added to the team’s list of places');
  /* the cause's side */
  await ck('.t-ifz');
  check(await until(pg, () => /217/.test(document.querySelector('.t-iph').textContent) && /Leads to – fixed after 217/.test(document.querySelector('.t-idrives').textContent) && /231\.000/.test(document.querySelector('.t-idrives').textContent)), 'the cause lists what it leads to');
  check(await pg.evaluate(() => /Lifted – the cause of TG3 on 231/.test(document.querySelector('.t-if').textContent) && /Immediate action/.test(document.querySelector('.t-if').textContent)), 'the cause is lifted to the priority of what it causes');
  await setSel('[data-ilead]', '235');
  check(await until(pg, () => document.querySelectorAll('.t-idrv').length === 2, 10000), '“Leads to …” links 235 from the cause’s side');
  st = await recs(); const f235 = st.find(r => r.k === 'inf' && r.d.pi === pi && r.d.code === '235');
  check(f235 && f235.d.cz === '217', '… 235 gets a finding caused by 217');
  const unl = await pg.evaluate(() => [...document.querySelectorAll('.t-idrv')].find(x => /235/.test(x.textContent)).querySelector('[data-iunlink]').dataset.iunlink);
  await ck('[data-iunlink="' + unl + '"]');
  check(await until(pg, () => !!document.querySelector('.ask-ok'), 5000), 'removing a link asks first');
  await pg.evaluate(() => document.querySelector('.ask-ok').click());
  check(await until(pg, () => document.querySelectorAll('.t-idrv').length === 1, 8000), 'a link can be removed again');
  /* not examined, with why */
  await ck('[data-ipart$=":"]'); await until(pg, () => !!document.querySelector('.t-iparts'));
  await ck('[data-ipart$=":412"]'); await until(pg, () => !!document.querySelector('[data-ips$=":412:iu"]'));
  await ck('[data-ips$=":412:iu"]'); await until(pg, () => !!document.querySelector('[data-iwhy]'));
  await setSel('[data-iwhy]', 'locked');
  await until(pg, () => { const r = Object.values(window.__team.recs).find(x => x.k === 'insp' && x.d && x.d.ps && x.d.ps['412']); return r && r.d.ps['412'].why === 'locked'; }, 8000);
  /* the day can be changed – written up at the office the day after */
  await until(pg, () => !!document.querySelector('[data-ipsdt]')); if (process.env.SHOT) await pg.screenshot({ path: '/tmp/ti-psline.png' });
  await ck('[data-ipsdt]'); check(await until(pg, () => !!document.querySelector('form[data-ipsdtf] input[name=dt]')), 'Change date opens a sheet with the date');
  await pg.evaluate(() => { const i = document.querySelector('form[data-ipsdtf] input[name=dt]'); i.value = '2026-11-03'; });
  await ck('form[data-ipsdtf] button[type=submit]');
  check(await until(pg, () => { const r = Object.values(window.__team.recs).find(x => x.k === 'insp' && x.d && x.d.ps && x.d.ps['412']); return r && r.d.ps['412'].dt === '2026-11-03' && r.d.ps['412'].why === 'locked' && /3 Nov 2026/.test(document.querySelector('.t-ipsdt').textContent); }, 8000), 'the new date is kept and shown');
  await ck('[data-ipart$=":"]'); await until(pg, () => !!document.querySelector('.t-iparts'));
  check(await pg.evaluate(() => /Not examined – Locked/.test([...document.querySelectorAll('.t-iparts .kit-main')].find(x => /:412$/.test(x.dataset.ipart)).textContent)), 'the list shows “Not examined – Locked”');
  check(await pg.evaluate(() => /4 of 5 building parts checked · 5 findings/.test(document.querySelector('.fdv-body').textContent)), 'the progress line counts what has been checked');
  /* the NS picker 2–7 and an own building part */
  await ck('[data-ipick]'); check(await until(pg, () => document.querySelectorAll('.t-imain').length === 6), 'the picker has the main groups 2–7');
  await ck('[data-ipm="7"]'); check(await until(pg, () => /71/.test(document.querySelector('.t-ipick').textContent) && !/\b23\b/.test(document.querySelector('.t-ipick').textContent)), 'choosing 7 shows its groups');
  /* JP 21:24 "the NS was lacking": every two-digit group has its three-digit parts, and the group rows keep their look (a class of the A4 pages once took it) */
  await ck('[data-ipm="3"]'); await until(pg, () => !!document.querySelector('[data-ipg="36"]')); await ck('[data-ipg="36"]');
  check(await until(pg, () => document.querySelectorAll('[data-ileaf*=":36"]').length >= 8), 'group 36 has its parts (361–369) ' + await pg.evaluate(() => document.querySelectorAll('[data-ileaf*=":36"]').length));
  check(await pg.evaluate(() => getComputedStyle(document.querySelector('button.t-ipg')).flexDirection === 'row'), 'the group rows in the picker keep their look');
  check(await pg.evaluate(() => { const l = document.querySelector('[data-ileaf$=":360"]'); return !!l && /, (generelt|general)$/.test(l.closest("label").textContent.trim()) && !/Hele gruppen/.test(document.querySelector('.t-ipick').textContent); }), 'each group starts with its “… generelt” part (360) instead of “Hele gruppen”');
  await pg.evaluate(() => document.querySelector('[data-ipgall$=":36"]').click());
  check(await until(pg, () => { const r = Object.values(window.__team.recs).find(x => x.k === 'insp' && x.d && x.d.parts); return r && ['360', '361', '362', '369'].every(c => r.d.parts.some(p => p.c === c)); }, 8000), '“Velg alle” takes every part of the group');
  await until(pg, () => /Velg ingen|Choose none/.test((document.querySelector('[data-ipgall$=":36"]') || {}).textContent || ''));
  await pg.evaluate(() => document.querySelector('[data-ipgall$=":36"]').click());
  check(await until(pg, () => { const r = Object.values(window.__team.recs).find(x => x.k === 'insp' && x.d && x.d.parts); return r && !r.d.parts.some(p => /^36/.test(p.c)); }, 8000), '… and “Velg ingen” takes them off again');
  check(await pg.evaluate(() => { const pn = document.querySelector('.t-ipanel'), dn = pn && pn.querySelector('.t-ipdone'); return !!dn && dn.getBoundingClientRect().bottom <= innerHeight + 1 && document.querySelector('[data-iownopen]').getBoundingClientRect().top < document.querySelector('.t-ipick').getBoundingClientRect().top && getComputedStyle(pn).position === 'fixed'; }), 'adding parts is a Team sheet with Done always in view (JP 2026-12-01 17:44)');
  await ck('[data-ipm="5"]'); await until(pg, () => !!document.querySelector('[data-ipg="54"]')); await ck('[data-ipg="54"]');
  check(await until(pg, () => /Brannalarm|Fire alarm/.test(document.querySelector('.t-ipick').textContent) && /Adgangskontroll|Access control/.test(document.querySelector('.t-ipick').textContent)), 'alarm parts are there (541 Brannalarm, 542 Adgangskontroll)');
  await pg.evaluate(() => { const o = document.querySelector('[data-ipg][aria-expanded="true"]'); if (o) o.click(); });
  await ck('[data-ipm="2"]'); await until(pg, () => !!document.querySelector('[data-ipg="26"]')); await ck('[data-ipg="26"]');
  await until(pg, () => !!document.querySelector('[data-ileaf$=":262"]')); await ck('[data-ileaf$=":262"]');
  await until(pg, () => { const r = Object.values(window.__team.recs).find(x => x.k === 'insp' && x.d && x.d.parts); return r && r.d.parts.some(p => p.c === '262'); }, 8000);
  check(await pg.evaluate(() => { const b = document.querySelector('[data-ileaf$=":231"]'); return b === null || (b.checked && !b.disabled); }), 'parts from the Excel are ticked – and can be taken off (JP 17:45)');
  await ck('[data-iownopen]'); await until(pg, () => !!document.querySelector('form[data-iownns]')); await new Promise(r => setTimeout(r, 150));
  await pg.type('form[data-iownns] input[name=c]', '391'); await pg.type('form[data-iownns] input[name=n]', 'Lyskasser'); await ck('form[data-iownns] button[type=submit]');
  check(await until(pg, () => /must start with 2/.test(document.querySelector('[data-iownerr]').textContent)), 'an own code must start with the main group’s digit');
  await pg.evaluate(() => { document.querySelector('form[data-iownns] input[name=c]').value = '298'; }); await ck('form[data-iownns] button[type=submit]');
  check(await until(pg, () => { const r = window.__team.recs.cfginspns; return r && r.d && r.d.c['298'] === 'Lyskasser'; }, 8000), 'an own building part is kept for the team ' + await pg.evaluate(() => JSON.stringify((window.__team.recs.cfginspns || {}).d)));
  check(await until(pg, () => [...document.querySelectorAll('form[data-iownns]')].every(f => f.closest('.ov-ghost'))), 'the sheet closes once the part is added');
  await ck('.t-ipdone'); await until(pg, () => !!document.querySelector('.t-iparts') && !document.querySelector('.t-ipanel'));
  const L2 = await pg.evaluate(() => [...document.querySelectorAll('.t-iparts .kit-main')].map(x => x.dataset.ipart.split(':')[1]));
  check(L2.join() === '217,231,2341,235,262,298,412', 'the list has the picked and own parts in order ' + L2.join());
  /* moving between parts: Previous / Next and the arrow keys (audit 2026-11-30); a part marked changed without a finding says so */
  await ck('[data-ipart$=":231"]'); await until(pg, () => !!document.querySelector('.t-ipartv'));
  check(await until(pg, () => !!document.querySelector('.t-ipartv [data-iswipe="prev"]') && !!document.querySelector('.t-ipartv [data-iswipe="next"]')), 'a part has Previous and Next');
  await pg.evaluate(() => document.activeElement && document.activeElement.blur()); await pg.keyboard.press('ArrowRight');
  check(await until(pg, () => /2341/.test((document.querySelector('.t-iph') || {}).textContent || '')), '→ goes to the next part');
  await pg.keyboard.press('ArrowLeft');
  check(await until(pg, () => { const t = (document.querySelector('.t-iph') || {}).textContent || ''; return /231/.test(t) && !/2341/.test(t); }), '← goes back');
  await ck('[data-ipart$=":"]'); await until(pg, () => !!document.querySelector('[data-ipart$=":298"]')); await ck('[data-ipart$=":298"]'); await until(pg, () => !!document.querySelector('[data-ips$=":298:chg"]'));
  await ck('[data-ips$=":298:chg"]');
  check(await until(pg, () => !!document.querySelector('.t-ichg0')), 'a part marked changed without a finding says so');
  /* the report says every part's state, when it was checked and who, and when the befaring was carried out (JP 2026-12-02) */
  await ck('[data-istep="r"]');
  check(await until(pg, () => { const d = document.querySelector('.t-insp2 .rp-doc'); return !!d && !!d.querySelector('.rp-pst'); }, 20000), 'the report has the table of building parts examined');
  if (process.env.SHOT) { await pg.setViewport({ width: 1100, height: 1300 }); await pg.evaluate(() => { const t = document.querySelector('.t-insp2 .rp-doc .rp-tt'); if (t) t.closest('.rp-f').scrollIntoView(); }); await sl(500); await pg.screenshot({ path: '/tmp/ti-tt-rep.png' }); await pg.setViewport({ width: 400, height: 860, isMobile: true, hasTouch: true }); await sl(400); }
  const rpt = await pg.evaluate(() => { const d = document.querySelector('.t-insp2 .rp-doc'), rows = [...d.querySelectorAll('.rp-pst tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')); return { rows, t: d.innerText }; });
  check(rpt.rows.some(r => /^412\.000 .*Not examined.*Locked.*1 Oct 2020.*TG IU.*3 Nov 2026 · Kari/.test(r)) && rpt.rows.some(r => /^231\.000 .*Changed.*Kari/.test(r)) && rpt.rows.some(r => /Not checked/.test(r)), 'Not examined (with why), Changed and Not checked are in it, with the date and who ' + JSON.stringify(rpt.rows));
  check(/Planned date/.test(rpt.t) && /Carried out/.test(rpt.t) && /Seen \d/.test(rpt.t), 'the report has the planned date, the day it was carried out and the day each finding was seen');
  /* the Excel's “For import” sheet: the import's columns, one row per tiltak, an anlegg checked unchanged too (JP 2026-12-02) */
  await ck('[data-istep="p"]'); await until(pg, () => !!document.querySelector('.t-iparts'));
  await ck('[data-ipart$=":2341"]'); await until(pg, () => !!document.querySelector('[data-ips$=":2341:ok"]')); await ck('[data-ips$=":2341:ok"]');
  await until(pg, () => /Condition today: Unchanged/.test((document.querySelector('.t-ipsl') || {}).textContent || ''));
  check(await pg.evaluate(() => /\d+ of \d+ checked/.test(document.querySelector('[data-istep="p"] small').textContent)), 'the Building parts step says how far you are ' + await pg.evaluate(() => document.querySelector('[data-istep="p"] small').textContent));
  await ck('[data-istep="r"]'); await until(pg, () => !!document.querySelector('[data-idlm]'), 20000);
  /* the report has findings but no conclusion: Download asks first (JP 17:38) – Write it now opens the conclusion */
  await pg.evaluate(() => { window.__got = []; window.PagedPdf.share = f => { window.__got.push(f); }; document.querySelector('[data-idlm]').click(); });
  await until(pg, () => !!document.querySelector('[data-idlgo]')); await pg.evaluate(() => document.querySelector('[data-idlgo]').click());
  check(await until(pg, () => /no conclusion/i.test((document.querySelector('.ask-ov') || {}).textContent || '')), 'downloading a report without a conclusion asks first');
  await pg.evaluate(() => document.querySelector('.ask-ov .ask-no').click());
  check(await until(pg, () => !!document.querySelector('form[data-icon]')) && await pg.evaluate(() => !window.__got.length), '“Write it now” opens the conclusion and nothing is downloaded');
  await pg.evaluate(() => document.querySelector('.t-sheet [data-act=close]').click()); await sl(300);
  await pg.evaluate(() => document.querySelector('[data-idlm]').click());
  await until(pg, () => !!document.querySelector('[data-idls="pdf"]')); await pg.evaluate(() => { document.querySelector('[data-idls="pdf"]').click(); document.querySelector('[data-idlgo]').click(); });
  check(await pg.evaluate(() => !document.querySelector('.ask-ov')), 'the Excel alone is downloaded without asking');
  check(await until(pg, () => window.__got.length === 1, 60000), 'the Excel is made');
  const xb = await pg.evaluate(async () => { const f = window.__got[0]; const b = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); });
  const zf = unzip(Buffer.from(xb, 'base64')), wbx = zf['xl/workbook.xml'] || '', tp = zf['xl/worksheets/sheet5.xml'] || '';
  check(/For import/.test(wbx) && /Anlegg nr/.test(tp) && /Tiltaksbeskr\./.test(tp) && /Tilstandsbeskrivelse/.test(tp), 'the Excel has a “For import” sheet with the import\'s columns');
  const cnt = (re) => (tp.match(re) || []).length;
  check(cnt(/>231\.000</g) === 4 && /Pusse om – 8,000 kr/.test(tp) && /Male fasaden – 12,000 kr/.test(tp), 'every tiltak is a row under 231.000 – the condition with two tiltak gives two rows ' + cnt(/>231\.000</g));
  check(/>2341\.000</.test(tp) && /Unchanged since 2021 – checked/.test(tp), 'an anlegg checked unchanged is a row too');
  check(!/undefined|NaN|>null</.test(tp), 'no undefined/NaN/null in the sheet');
  await ck('[data-istep="p"]'); await until(pg, () => !!document.querySelector('.t-iparts'));
  /* nothing wider than the phone, words in Norwegian */
  const wide = await pg.evaluate(() => [...document.querySelectorAll('.t-insp2 *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 2 && !e.closest('.dc-fsteps'); }).map(e => e.className).slice(0, 5));
  check(!wide.length, 'nothing is wider than the phone ' + JSON.stringify(wide));
  await pg.evaluate(() => localStorage.setItem('team.lang', 'nb')); await pg.reload(); await until(pg, () => !!document.querySelector('.t-iparts'), 20000);
  const no = await pg.evaluate(() => document.querySelector('.t-insp2').textContent);
  check(/Bygningsdeler/.test(no) && /Ikke undersøkt – Låst/.test(no) && /Årsak/.test(no) && /Følgeskade/.test(no) && !/undefined|NaN|\bnull\b/.test(no), 'in Norwegian, without undefined/NaN/null');
  /* on a PC the list and the picker stand side by side (JP 2026-12-01) */
  await pg.setViewport({ width: 1400, height: 900 }); await pg.reload(); await until(pg, () => !!document.querySelector('.t-iparts'), 20000);
  check(await until(pg, () => !!document.querySelector('.t-ilistonly .t-iparts') && !document.querySelector('.t-ipickcol'), 8000), 'on a PC the list has the whole width until you add parts (JP 13:59)');
  if (process.env.SHOT) { await pg.evaluate(() => document.querySelectorAll('.dc-fsteps button')[0].click()); await new Promise(r => setTimeout(r, 900)); await pg.screenshot({ path: '/tmp/ti-step1.png', fullPage: true }); await pg.evaluate(() => document.querySelectorAll('.dc-fsteps button')[1].click()); await until(pg, () => !!document.querySelector('.t-ilistonly'), 8000); }
  const LW0 = await pg.evaluate(() => document.querySelector('.t-ilistonly').getBoundingClientRect().width);
  await pg.evaluate(() => document.querySelector('.t-ilistonly [data-ipick]').click());
  check(await until(pg, (w0) => { const p = document.querySelector('.t-ipanel'); return !!p && !!p.querySelector('.t-imain') && !!p.querySelector('[data-ipickx]') && Math.abs(document.querySelector('.t-ilistonly').getBoundingClientRect().width - w0) < 2; }, 8000, LW0), '“Add building parts” opens the NS 3451 picker as a side panel – the list keeps its width (JP 14:40)');
  check(await pg.evaluate(() => { const pn = document.querySelector('.t-ipanel'), p = pn.getBoundingClientRect(); return getComputedStyle(pn).position === 'fixed' && pn.parentNode === document.body && Math.abs(p.left + p.right - innerWidth) < 20 &&   /* the scrollbar's gutter */  Math.abs(p.top + p.bottom - innerHeight) < 8 && getComputedStyle(pn).backgroundColor !== 'rgba(0, 0, 0, 0)'; }), '… as a Team sheet in the middle, solid (JP 17:44) ' + await pg.evaluate(() => { const pn = document.querySelector('.t-ipanel'), p = pn.getBoundingClientRect(); return JSON.stringify([p.left, p.right, p.top, p.bottom, innerWidth, innerHeight, document.documentElement.clientWidth, getComputedStyle(pn).backgroundColor]); }));
  /* many parts (JP 2026-12-01 12:17): search, filters, folding, rest unchanged, next not checked – and nothing sticky */
  check(await pg.evaluate(() => !document.querySelector('.t-ipickhead') || getComputedStyle(document.querySelector('.t-ipickhead')).position !== 'sticky'), 'the picker head no longer moves with the page');
  await pg.click('.t-ipickcol [data-ipq]'); await pg.keyboard.type('362');
  check(await until(pg, () => { const r = document.querySelector('.t-ipickcol .t-ipres'); return r && !r.hidden && !!r.querySelector('[data-ileaf$=":362"]') && document.querySelector('.t-ipickcol .t-ipbody').hidden; }), 'searching 362 finds it without clicking through the groups');
  await pg.evaluate(() => { const i = document.querySelector('.t-ipickcol [data-ipq]'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); }); await pg.keyboard.type('ventil');
  check(await until(pg, () => document.querySelectorAll('.t-ipickcol .t-ipqres [data-ileaf]').length > 2), 'searching a word finds parts by name (ventil)');
  await pg.evaluate(() => { const i = document.querySelector('.t-ipickcol [data-ipq]'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
  check(await until(pg, () => !document.querySelector('.t-ipickcol .t-ipbody').hidden), 'an empty search shows the groups again');
  await pg.evaluate(() => document.querySelector('[data-ipf="todo"]').click());
  check(await until(pg, () => { const p = [...document.querySelectorAll('.t-ilistcol .t-iparts .kit-main')]; return p.length > 0 && p.every(x => /Ikke sjekket|Not checked/.test(x.textContent)); }), 'the “Not checked” filter shows only parts not checked yet');
  const left0 = await pg.evaluate(() => document.querySelectorAll('.t-ilistcol .t-iparts .kit-main').length);
  await pg.evaluate(() => document.querySelector('.t-ilistcol [data-irest]').click());
  check(await until(pg, (n) => document.querySelectorAll('.t-ilistcol .t-iparts .kit-main').length < n || !!document.querySelector('.t-ipf0'), 8000, left0), '“Rest unchanged” marks a group’s unchecked parts as unchanged in one tap');
  check(await until(pg, () => { const r = Object.values(window.__team.recs).find(x => x.k === 'insp' && x.d && x.d.ps && Object.values(x.d.ps).some(q => q.st === 'ok')); return !!r && Object.values(r.d.ps).filter(q => q.st === 'ok').every(q => /^\d{4}-\d{2}-\d{2}$/.test(q.dt || '') && q.by); }, 8000), '… with today\'s date and who, like one marked by hand (JP 2026-12-02)');
  await pg.evaluate(() => document.querySelector('[data-ipf=""]').click());
  const ex0 = await pg.evaluate(() => document.querySelector('.t-ilistcol [data-ipfold]').getAttribute('aria-expanded'));
  await pg.evaluate(() => document.querySelector('.t-ilistcol [data-ipfold]').click());
  check(await until(pg, (e0) => { const b = document.querySelector('.t-ilistcol [data-ipfold]'); return b && b.getAttribute('aria-expanded') !== e0 && /\d+\/\d+/.test(b.textContent); }, 15000, ex0), 'a group folds and opens and shows how many are checked');
  check(await pg.evaluate(() => { const r = document.querySelector('.t-ilistcol .t-iparts .kit-main'); return !r || r.offsetHeight < 60; }), 'on a PC each part is one short row');
  await pg.evaluate(() => document.querySelector('.t-ipickcol [data-ipm="4"]').click()); await until(pg, () => !!document.querySelector('.t-ipickcol [data-ipg="44"]'));
  await pg.evaluate(() => document.querySelector('.t-ipickcol [data-ipg="44"]').click()); await until(pg, () => !!document.querySelector('.t-ipickcol [data-ileaf$=":442"]'));
  await pg.evaluate(() => document.querySelector('.t-ipickcol [data-ileaf$=":442"]').click());
  check(await until(pg, () => !!document.querySelector('.t-ilistcol [data-ipart$=":442"]'), 8000), 'a part ticked in the picker shows in the list beside it at once');
  if (process.env.SHOT) { await new Promise(r => setTimeout(r, 400)); await pg.screenshot({ path: '/tmp/ti-split.png' }); }
  await pg.evaluate(() => document.querySelector('.t-ipanel [data-ipickx]').click());
  check(await until(pg, () => !document.querySelector('.t-ipanel') && !!document.querySelector('.t-ilistonly')), 'Ferdig closes the side panel');
  await pg.evaluate(() => document.querySelector('.t-ilistonly [data-ipick]').click()); await until(pg, () => !!document.querySelector('.t-ipanel'));
  await pg.keyboard.press('Escape');
  check(await until(pg, () => !document.querySelector('.t-ipanel')), 'Esc closes the side panel');
  /* a part that is already in the list can be taken out again – also one from the last survey (JP 17:45); one with findings stays */
  const rmc = await pg.evaluate(() => { const r = Object.values(window.__team.recs).find(x => x.k === 'insp' && x.d && x.d.parts), fc = new Set(Object.values(window.__team.recs).filter(x => x.k === 'inf' && x.d && !x.del).map(x => String(x.d.code || ''))); const ps = r.d.parts.map(p => p.c); return { free: (r.d.parts.find(p => p.src === 'x' && !fc.has(p.c)) || r.d.parts.find(p => !fc.has(p.c))).c, busy: ps.find(c => fc.has(c)), n: ps.length }; });
  await pg.evaluate(c => { const o = [...document.querySelectorAll('[data-ipfold][aria-expanded="false"]')]; o.forEach(b => b.click()); }, 0); await new Promise(r => setTimeout(r, 300));
  await pg.evaluate(c => document.querySelector('[data-ipart$=":' + c + '"]').click(), rmc.free); await until(pg, () => !!document.querySelector('[data-irmpart]'));
  check(await pg.evaluate(() => { const rm = document.querySelector('[data-irmpart]'), nx = document.querySelector('.t-ipnav [data-iswipe]'); if (!rm || !nx) return false; const a = rm.getBoundingClientRect(), b = nx.getBoundingClientRect(); return Math.abs((a.top + a.bottom) - (b.top + b.bottom)) < 6; }), 'Remove sits on the same line as Previous / Next (JP 18:50)');
  await pg.evaluate(() => document.querySelector('[data-irmpart]').click());
  check(await until(pg, (c) => { const r = Object.values(window.__team.recs).find(x => x.k === 'insp' && x.d && x.d.parts); return !r.d.parts.some(p => p.c === c) && !!document.querySelector('.t-iparts'); }, 8000, rmc.free), 'Remove takes a part out of the inspection and goes back to the list ' + rmc.free);
  await pg.evaluate(() => { const u = [...document.querySelectorAll('#toast button, .t-toast button, [data-undo]')].find(b => /Angre|Undo/.test(b.textContent)); if (u) u.click(); });
  check(await until(pg, (c) => { const r = Object.values(window.__team.recs).find(x => x.k === 'insp' && x.d && x.d.parts); return r.d.parts.some(p => p.c === c); }, 8000, rmc.free), '… and Undo puts it back');
  if (rmc.busy) { await pg.evaluate(c => document.querySelector('[data-ipart$=":' + c + '"]').click(), rmc.busy); await until(pg, () => !!document.querySelector('.t-ipnav'));
    check(await pg.evaluate(() => !document.querySelector('[data-irmpart]')), 'a part with findings has no Remove button – it stays until they are deleted (live check 2026-12-01)'); }
  if (process.env.SHOT) { await new Promise(r => setTimeout(r, 400)); await pg.screenshot({ path: '/tmp/ti-list.png' }); }
  /* Møter and Oppgaver (JP 2026-12-01 21:51): status per meeting, tasks grouped by deadline with who and where from, a quick add, a link to a befaring */
  { const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const mk = async (title, date, extra) => { await new Promise(r => setTimeout(r, 600)); await pg.evaluate(() => document.querySelector('[data-go="meetings"]').click()); await until(pg, () => !!document.querySelector('.t-lcard [data-act=newMeeting]'), 15000); await pg.evaluate(() => document.querySelector('.t-lcard [data-act=newMeeting]').click()); await until(pg, () => !!document.querySelector('form[data-form=meeting]'));
      await pg.evaluate((t, d, x) => { const f = document.querySelector('form[data-form=meeting]'); f.title.value = t; f.date.value = d; f.from.value = '09:00'; f.to.value = '10:00'; f.place.value = 'Brakkerigg'; if (x) f.notes.value = x; f.requestSubmit(); }, title, date, extra || ''); await until(pg, () => /^#m=/.test(location.hash), 10000); };
    await mk('Made-up past meeting', day(-6), 'Minutes – made up'); await mk('Made-up next meeting', day(1));
    await new Promise(r => setTimeout(r, 600)); await pg.evaluate(() => document.querySelector('[data-go="meetings"]').click()); await until(pg, () => document.querySelectorAll('.t-mrow').length >= 2, 10000);
    const mv = await pg.evaluate(() => ({ next: !!document.querySelector('.t-mdate.next'), tiles: document.querySelectorAll('.t-mtiles > div').length, txt: document.querySelector('.t-lcard').innerText }));
    check(mv.next && mv.tiles === 3 && /Saksliste mangler|No agenda yet/.test(mv.txt) && /Referat skrevet|Minutes written/.test(mv.txt) && /Brakkerigg/.test(mv.txt), 'Møter: the next meeting stands out, three tiles, and each meeting says what it lacks or has ' + JSON.stringify(mv).slice(0, 200));
    if (process.env.SHOT) await pg.screenshot({ path: '/tmp/tl-meetings.png' });
    await pg.evaluate(() => document.querySelector('[data-go="actions"]').click()); await until(pg, () => !!document.querySelector('form[data-form=aquick] input'), 10000);
    await pg.click('form[data-form=aquick] input'); await pg.keyboard.type('Made-up quick task'); await pg.keyboard.press('Enter');
    check(await until(pg, () => /Made-up quick task/.test((document.querySelector('.t-lcard') || {}).innerText || ''), 8000), 'a task typed and Enter is added at once, for you');
    await pg.evaluate(() => document.querySelector('[data-act=newAction]').click()); await until(pg, () => !!document.querySelector('form[data-form=action] select[name=insp]'), 8000);
    await pg.evaluate(d => { const f = document.querySelector('form[data-form=action]'); f.text.value = 'Made-up roof follow-up'; f.due.value = d; const o = [...f.insp.options].find(x => x.value.includes('|')); f.insp.value = o ? o.value : f.insp.options[1].value; f.requestSubmit(); }, day(-1));
    await until(pg, () => !document.querySelector('form[data-form=action]'), 8000);
    const av = await pg.evaluate(() => ({ late: !!document.querySelector('.t-lgh.bad'), src: [...document.querySelectorAll('.t-actr')].some(li => /Made-up roof follow-up/.test(li.innerText) && li.querySelector('.t-asrc svg') && /·/.test(li.querySelector('.t-asrc').innerText)), own: /Egen oppgave|Own task/.test(document.querySelector('.t-lcard').innerText), counts: [...document.querySelectorAll('.t-pick .t-pn')].map(x => x.textContent).join() }));
    check(av.late && av.src && av.own, 'Oppgaver: overdue first, a task linked to a befaring part says so, your own says "Own task" ' + JSON.stringify(av));
    if (process.env.SHOT) await pg.screenshot({ path: '/tmp/tl-actions.png' });
  }
  await pg.setViewport({ width: 400, height: 860, isMobile: true, hasTouch: true });
  /* the same building twice (JP 17:38): a new inspection with the same name asks first; “Open the one there is” makes nothing new */
  await pg.goto(T + '#insp'); await until(pg, () => !!document.querySelector('.t-insp2 [data-inew]'), 15000);
  const nIns = (await pg.evaluate(() => Object.values(window.__team.recs).filter(r => r.k === 'insp' && !r.del).length));
  await ck('.t-insp2 [data-inew]'); await until(pg, () => !!document.querySelector('form[data-iform]'));
  await pg.type('form[data-iform] input[name=name]', 'Madeup blokk'); await ck('form[data-iform] button[type=submit]');
  check(await until(pg, () => /already an inspection|finnes allerede/.test((document.querySelector('.ask-ov') || {}).textContent || '')), 'a second inspection with the same name is asked first');
  await pg.evaluate(() => document.querySelector('.ask-ov .ask-no').click());
  check(await until(pg, h => location.hash === h, 8000, '#in=' + pi), '“Open the one there is” opens it');
  check(await until(pg, () => { const g = document.querySelector('.t-top [data-act="settings"]'), q = document.querySelector('.t-top a[href="#search="]'); return !!g && g.offsetHeight > 0 && !!q && q.offsetHeight > 0; }), 'a befaring has the top bar too – search, teams, settings (JP 2026-12-03 08:37)');
  check(await pg.evaluate(n => Object.values(window.__team.recs).filter(r => r.k === 'insp' && !r.del).length === n, nIns), 'and nothing new is made');
  /* the server only has ciphertext */
  const srvRec = await pg.evaluate(async () => { const j = await fetch('/api/recs?since=0', { headers: { 'x-team': '1' } }).then(r => r.json()); return JSON.stringify(j.recs); });
  check(!/Lyskasser|Oppgang C|Drenering|saltutslag/.test(srvRec), 'the server has no readable building parts, places or findings');
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); done();
})().catch(e => { console.error(e); check(false, String(e)); done(); });
