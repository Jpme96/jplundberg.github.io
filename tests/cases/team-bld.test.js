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
  await own.evaluateOnNewDocument(() => { if (!sessionStorage.getItem('keepLang')) localStorage.setItem('team.lang', 'nb'); });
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
  check(await until(own, () => /1 bygg på 1 eiendom$/.test(document.querySelector('[data-bgcount]').textContent)), 'the Sold filter shows the one sold building');
  await own.evaluate(() => { const sel = document.querySelector('[data-bgstsel]'); sel.value = 'all'; sel.dispatchEvent(new Event('change', { bubbles: true })); }); await shot(own, 'register');
  /* a befaring of building 5001 and a requirements project for 5000 + 5001 */
  await own.evaluate(() => window.__teamPut('insp', 'intest0000000001', { v: 2, name: 'Testveien 2', bid: '5001', date: '2026-11-20', st: 'done', by: 'owner@x.no', revs: [] }));
  /* the building's page */
  await own.evaluate(() => { document.querySelector('[data-act=close]') && document.querySelector('[data-act=close]').click(); location.hash = '#bg=bdt01aaaaaaaa'; });
  check(await until(own, () => /Garasje/.test((document.querySelector('.t-bghead h1') || {}).textContent || '') && /1 befaring/.test(document.querySelector('.t-bglive').textContent) && !!document.querySelector('a[href="#in=intest0000000001"]')), 'the building’s page lists its inspection');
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
  check(await until(own, () => !!document.querySelector('.t-bover .t-bf [data-bfadr]')), 'a new building from a befaring opens the full building form on top');
  await own.evaluate(() => { const b = document.querySelector('.t-bover .t-bgform'), set = (n, v) => { b.querySelector('[name=' + n + ']').value = v; }; set('bid', '7777'); set('bn', 'Nybygg'); set('adr', 'Nyveien 99'); set('ns', '613'); b.querySelector('[data-bo=save]').click(); });
  check(await until(own, () => !document.querySelector('.t-bover') && document.querySelector('form[data-iform]').bld.value !== ''), 'saving it fills the befaring with the new building');
  await own.evaluate(() => { const f = document.querySelector('form[data-iform]'); f.querySelector('button[type=submit]').click(); });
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
  check(await until(own, () => /^#ut=bd/.test(location.hash) && !document.querySelector('#lccRoot').hidden && /5001/.test((document.querySelector('#byPickN') || {}).textContent || '') && /Bygg 5001|5001/.test(document.querySelector('#vhRoot .t-kick').textContent), 20000), 'the LCC tile on a building’s page opens that building’s LCC');
  check(await until(own, () => [...document.querySelectorAll('#lccRoot .uw .un')].some(u => u.textContent === 'kr/kWh')), 'number fields in LCC carry their unit');
  /* the building form: Kartverket address (stubbed), new property from it, NS 3457-3 code, the BRA helper (JP 2026-12-03 22:23) */
  await own.setViewport({ width: 1400, height: 900 });
  await own.evaluate(() => { const f0 = window.fetch; window.fetch = (u, o) => String(u).includes('/api/pub') ? Promise.resolve(new Response(JSON.stringify({ a: [{ adr: 'Testgata 1', post: '0150 Oslo', kom: 'Oslo', knr: '0301', gb: '207/1' }] }), { status: 200, headers: { 'content-type': 'application/json' } })) : f0(u, o); location.hash = '#overview'; });
  await own.evaluate(() => document.querySelector('[data-act=settings]').click()); await until(own, () => !!document.querySelector('[data-settab="bygg"]'));
  await own.evaluate(() => document.querySelector('[data-settab="bygg"]').click()); await until(own, () => !!document.querySelector('[data-bg="add"]'));
  await own.evaluate(() => document.querySelector('[data-bg="add"]').click()); await until(own, () => !!document.querySelector('.t-bf [data-bfadr]'));
  await own.focus('.t-bf [data-bfadr]'); await own.type('.t-bf [data-bfadr]', 'Testgata');
  check(await until(own, () => !!document.querySelector('.t-bfpop [data-bfa]')), 'the address search lists matches from Kartverket');
  await own.evaluate(() => document.querySelector('.t-bfpop [data-bfa]').click());
  check(await own.evaluate(() => { const b = document.querySelector('.t-bf'); return b.querySelector('[name=area]').value === 'NO1' && /Oslo/.test(b.querySelector('.t-bfinfo').textContent) && !b.querySelector('.t-bfnew').hidden && b.querySelector('[name=gb]').value === '207/1' && b.querySelector('[name=adr]').value === 'Testgata 1'; }), 'picking it fills the address, municipality, gnr/bnr, price area and opens a new property');
  await own.evaluate(() => { const b = document.querySelector('.t-bf'); b.querySelector('[name=eid]').value = '91999'; b.querySelector('[name=bn]').value = 'Testbygg'; b.querySelector('[name=bid]').value = '8888'; });
  await own.focus('.t-bf [data-bfns]'); await own.type('.t-bf [data-bfns]', 'barnesk');
  check(await until(own, () => !!document.querySelector('.t-bfpop [data-bfn="613"]')), 'the type search finds 613 Barneskole'); await shot(own, 'bform');
  await own.evaluate(() => document.querySelector('.t-bfpop [data-bfn="613"]').click());
  await own.evaluate(() => document.querySelector('.t-bf [data-bfmix]').click());
  await own.evaluate(() => { const b = document.querySelector('.t-bf'); b.querySelector('.t-bfmr').innerHTML = ''; b.querySelector('[data-bfmixadd]').click(); b.querySelector('[data-bfmixadd]').click(); const r = b.querySelectorAll('.t-bfmrow'); r[0].querySelector('select').value = '653'; r[0].querySelector('input').value = '60'; r[1].querySelector('select').value = '141'; r[1].querySelector('input').value = '40'; r[1].querySelector('input').dispatchEvent(new Event('input', { bubbles: true })); });
  check(await own.evaluate(() => /653/.test(document.querySelector('.t-bfms').textContent) && !!document.querySelector('[data-bfmuse="653"]')), 'the BRA helper suggests the code the standard’s way');
  await own.evaluate(() => document.querySelector('.t-bf [data-bg="save"]').click());
  check(await until(own, () => Object.values(window.__team.recs).some(r => r && r.k === 'bld' && !r.del && r.d && r.d.bid === '8888' && r.d.ns === '613' && r.d.area === 'NO1' && r.d.eid === '91999' && r.d.gb === '207/1' && r.d.type === 'Barneskole')), 'the building is saved with its property, code and price area');
  check(await until(own, () => [...document.querySelectorAll('.t-bgrow')].some(r => /613 Barneskole/.test(r.textContent))), 'the list shows the code and name');
  /* Vedlikehold (JP 2026-12-03 22:23): the plan from the befaring, the portfolio ranks it, Vent 3 år, compare, and a file for a building with no befaring */
  await own.evaluate(async () => { const c = document.querySelector('[data-act=close]'); c && c.click();
    await window.__teamPut('inf', 'iftest000000001', { pi: 'intest0000000001', code: '23', tg: 2, kg: 3, text: 'Råte i vinduer', tt: [{ typ: 'rep', a: 'Skifte vinduer', c: 200000, p: 'now' }] });
    await window.__teamPut('inf', 'iftest000000002', { pi: 'intest0000000001', code: '26', tg: 2, kg: 2, text: 'Slitt tak', tt: [{ typ: 'rep', a: 'Nytt tak', c: 500000, p: 'y3' }] });
    location.hash = '#lcc'; });
  check(await until(own, () => { const r = document.querySelector('#vhRoot .vh-row[data-vhb]'); return r && r.dataset.vhb === 'bdt01aaaaaaaa' && /200[\s ]000 kr/.test(r.textContent); }, 20000), 'the portfolio ranks the building whose befaring says «now» first');
  check(await own.evaluate(() => !document.querySelector('.vh-more') || /Vis alle/.test(document.querySelector('.vh-more').textContent)) && await own.evaluate(() => !/undefined|NaN|null/.test(document.querySelector('#vhRoot').innerText)), 'no undefined, NaN or null on the portfolio'); await shot(own, 'vh-port');
  await own.evaluate(() => document.querySelector('[data-vhseg="pv"] [data-v="prop"]').click()); check(await until(own, () => document.querySelectorAll('.vh-pg').length >= 4), 'Etter eiendom groups by property');
  await own.evaluate(() => document.querySelector('.vh-pg').click()); check(await until(own, () => !!document.querySelector('.t-sheet .vh-row4')), 'a property opens with its buildings ranked');
  await own.evaluate(() => { document.querySelector('.t-sheet [data-act=close]').click(); document.querySelector('[data-vhseg="pv"] [data-v="rank"]').click(); });
  await own.evaluate(() => { const c = document.querySelectorAll('[data-vhcmp]'); c[0].click(); c[1].click(); }); check(await until(own, () => !document.querySelector('.vh-cmpbar').hidden && !document.querySelector('[data-vh="cmp"]').disabled), 'two ticked buildings can be compared');
  await own.evaluate(() => document.querySelector('[data-vh="cmp"]').click()); check(await until(own, () => document.querySelectorAll('.t-sheet .vh-cmpt th').length === 3 && !!document.querySelector('.t-sheet .vh-cmpt td.hi')), 'the comparison marks the highest and lowest'); await shot(own, 'vh-cmp');
  await own.evaluate(() => document.querySelector('.t-sheet [data-act=close]').click());
  await own.evaluate(() => { location.hash = '#lcc=bdt01aaaaaaaa'; }); await until(own, () => !!document.querySelector('.vh-other')); await own.evaluate(() => (document.querySelector('[data-vhmode="vp"]') || { click() {} }).click());
  check(await until(own, () => document.querySelectorAll('.vh-trow').length === 2 && /200\s000\s*kr/.test(document.querySelector('.vh-tile b').textContent) && /Testveien 2/.test(document.querySelector('.vh-src').textContent)), 'the plan has the befaring’s two tiltak, and says where the numbers come from'); await shot(own, 'vh-plan');
  await own.evaluate(() => document.querySelector('[data-vhwait]').click());
  check(await until(own, () => /^0\s*kr/.test(document.querySelector('.vh-tile b').textContent.trim()) && /utsatt 3 år/.test(document.querySelector('#vhRoot').textContent)), 'Vent 3 år moves it out of «now»');
  check(await until(own, () => Object.values(window.__team.recs).some(r => r && r.k === 'lcc' && !r.del && r.d && r.d.vp && r.d.vp.wait && Object.keys(r.d.vp.wait).length === 1)), 'and it is kept on the building’s LCC record');
  check(await own.evaluate(() => !Object.values(window.__team.recs).some(r => r && r.k === 'lcc' && !r.del && r.d && r.d.st && r.d.bid === 'bdt01aaaaaaaa')), 'only looking at the plan makes no LCC (it read «LCC: Utkast» after a visit – live 2026-12-06)');
  await own.evaluate(() => (document.querySelector('[data-vhmode="lcc"]') || { click() {} }).click());
  check(await until(own, () => Object.values(window.__team.recs).some(r => r && r.k === 'lcc' && r.d && r.d.vp && r.d.vp.wait && r.d.st && (r.d.st.P || []).length), 15000), 'opening the LCC takes the befaring’s parts at once, on step 1 – and the saving keeps the plan’s choices');
  await own.evaluate(() => (document.querySelector('[data-vhmode="vp"]') || { click() {} }).click()); await new Promise(r => setTimeout(r, 800));
  await own.evaluate(() => { location.hash = '#lcc=bdt02aaaaaaaa'; }); await until(own, () => /Ingen tall ennå/.test((document.querySelector('.vh-src') || {}).textContent || ''), 20000);
  await own.evaluate(() => document.querySelector('[data-vh="up"]').click()); await until(own, () => !!document.querySelector('.im-sh [data-imfile]'));
  await own.evaluate(() => { const i = document.querySelector('.im-sh [data-imfile]'), d = new DataTransfer(); d.items.add(new File(['NS-kode;Bygningsdel;Tilstandsgrad;Tiltak;Kostnad;År\n27;Tak;2;Reparere tak;150000;2029\n31;Sanitær;3;Nye rør;80000;2025\n;;;;;\n33;Brannslokking;;Uten pris;;\n'], 'tilstand.csv', { type: 'text/csv' })); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); });
  check(await until(own, () => /tilstand\.csv/.test((document.querySelector('.im-sh .im-file') || {}).textContent || '') && /Kolonner/.test(document.querySelector('.im-sh .im-steps .on').textContent)), 'the file is read – the same import as every list');
  check(await own.evaluate(() => [...document.querySelectorAll('.im-sh [data-immap]')].map(x => x.value).join() === 'c,n,tg,a,kr,yr'), 'the columns are guessed');
  await own.evaluate(() => document.querySelector('.im-sh [data-im="next"]').click()); check(await until(own, () => /Importer 2 tiltak/.test((document.querySelector('.im-sh [data-im="run"]') || {}).textContent || '') && /Mangler kostnad/.test(document.querySelector('.im-sh .im-rows').textContent)), 'the check counts the tiltak and says what a left-out row lacks');
  await own.evaluate(() => document.querySelector('.im-sh [data-im="run"]').click()); await until(own, () => /2 tiltak lagt inn/.test((document.querySelector('.im-sh .im-fin') || {}).textContent || ''));
  await own.evaluate(() => document.querySelector('.im-sh [data-im="undo"]').click()); check(await until(own, () => /Importen er angret/.test(document.querySelector('.im-sh .im-fin').textContent) && !Object.values(window.__team.recs).some(r => r && r.k === 'lcc' && r.d && r.d.vp && (r.d.vp.imp || []).length)), 'Angre takes the tiltak out again');
  await own.evaluate(() => document.querySelector('.im-sh [data-im="fin"]').click()); await until(own, () => !document.querySelector('.t-sheet.im-sh'));
  await own.evaluate(() => document.querySelector('[data-vh="up"]').click()); await until(own, () => !!document.querySelector('.im-sh [data-imfile]'));
  await own.evaluate(() => { const i = document.querySelector('.im-sh [data-imfile]'), d = new DataTransfer(); d.items.add(new File(['NS-kode;Bygningsdel;Tilstandsgrad;Tiltak;Kostnad;År\n27;Tak;2;Reparere tak;150000;2029\n31;Sanitær;3;Nye rør;80000;2025\n'], 'tilstand.csv', { type: 'text/csv' })); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); });
  await until(own, () => !!document.querySelector('.im-sh [data-im="run"]') || !!document.querySelector('.im-sh [data-im="next"]')); await own.evaluate(() => { const n = document.querySelector('.im-sh [data-im="next"]'); if (n) n.click(); }); await until(own, () => !!document.querySelector('.im-sh [data-im="run"]'));
  await own.evaluate(() => document.querySelector('.im-sh [data-im="run"]').click()); await until(own, () => !!document.querySelector('.im-sh [data-im="fin"]')); await own.evaluate(() => document.querySelector('.im-sh [data-im="fin"]').click());
  check(await until(own, () => document.querySelectorAll('.vh-trow .vh-ff').length === 2 && /80\s000\s*kr/.test(document.querySelectorAll('.vh-tile b')[3].textContent)), 'the tiltak come in marked «fra fil», with the year that has passed as etterslep'); await shot(own, 'vh-file');
  await own.setViewport({ width: 400, height: 860 }); await new Promise(r => setTimeout(r, 400));
  check(await own.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'on a phone the plan fits the width'); await shot(own, 'vh-phone');
  await own.evaluate(() => { location.hash = '#lcc'; }); await until(own, () => !!document.querySelector('.vh-row[data-vhb]'));
  check(await own.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'and so does the portfolio'); await shot(own, 'vh-phone-port');
  /* the LCC follows the befaring (JP 2026-12-04 08:41 "shouldn't this follow the befaring"): its parts come in by themselves, a tiltak's cost as the first alternative, a new part offers itself */
  await own.setViewport({ width: 1400, height: 900 }); await own.evaluate(() => { location.hash = '#lcc=bdt01aaaaaaaa&a'; }); await until(own, () => !document.querySelector('#lccRoot').hidden);
  await own.evaluate(() => { document.querySelector('#lccRoot [data-step="1"]').click(); document.querySelector('#lccRoot [data-tab="alt"]').click(); });
  check(await until(own, () => { const p = [...document.querySelectorAll('#partList [data-sel]')].map(b => b.textContent); return p.length === 2 && p.some(t => /^23/.test(t)) && p.some(t => /^26/.test(t)); }), 'an empty LCC takes the befaring’s building parts by itself');
  check(await own.evaluate(() => [...document.querySelectorAll('#opts .opt .onm, #opts .opt [data-on]')].some(e => /Tiltak fra befaringen/.test(e.textContent || e.value)) && /Følger/.test(document.querySelector('#bfGet').textContent) && document.querySelector('#bfGet').disabled), 'the tiltak’s cost is the first alternative, and the button says it follows the befaring');
  await own.evaluate(async () => { await window.__teamPut('inf', 'iftest000000003', { pi: 'intest0000000001', code: '41', tg: 2, text: 'Gamle tavler', tt: [] }); });
  check(await until(own, () => /Hent 1 del/.test(document.querySelector('#bfGet').textContent) && !document.querySelector('#bfGet').disabled, 15000), 'a part added to the befaring later is offered');
  await own.evaluate(() => document.querySelector('#bfGet').click());
  check(await until(own, () => [...document.querySelectorAll('#partList [data-sel]')].some(b => /^41/.test(b.textContent))), 'and fetching brings it in');
  /* a «generelt» code the LCC has no part for (360 Ventilasjon, generelt) goes to its two-digit group – it was left out (test-data walk 2026-12-06) */
  await sl(1500);   /* let the save of the part fetched above land first – on GitHub the new finding sometimes came while it was on its way */
  await own.evaluate(async () => { await window.__teamPut('inf', 'iftest000000004', { pi: 'intest0000000001', code: '360', tg: 2, text: 'Made-up ventilation note', tt: [] }); });
  check(await until(own, () => { if (window.TeamLcc && window.TeamLcc.refresh) window.TeamLcc.refresh(); return /Hent 1 del/.test(document.querySelector('#bfGet').textContent) && !document.querySelector('#bfGet').disabled; }, 20000), 'a finding on 360 is offered as a part');
  await own.evaluate(() => document.querySelector('#bfGet').click());
  check(await until(own, () => { const p = [...document.querySelectorAll('#partList [data-sel]')].map(b => b.textContent); return p.some(t => /^36\d+ alternativ/.test(t) && /Luftbehandling/.test(t)); }), '…and comes in as group 36 (Luftbehandling) – the row reads code + «n alternativer»');
  /* the maintenance plan downloads (JP 2026-12-04 "I cannot download the vedlikehold rapport"): PDF through print, Excel through lcc.js's writer */
  await own.setViewport({ width: 1400, height: 900 }); await own.evaluate(() => { location.hash = '#lcc=bdt01aaaaaaaa'; }); await until(own, () => !!document.querySelector('.vh-other'));
  await own.evaluate(() => (document.querySelector('[data-vhmode="vp"]') || { click() {} }).click()); await until(own, () => !!document.querySelector('[data-vh="dlm"][data-to="b"]'));
  await own.evaluate(() => document.querySelector('[data-vh="dlm"][data-to="b"]').click()); check(await until(own, () => !!document.querySelector('.vh-dlpop [data-vh="dlpdf"]') && !!document.querySelector('.vh-dlpop [data-vh="dlxls"]')), 'the plan has Last ned ▾ with a PDF report and Excel');
  await own.evaluate(() => { (() => { const wrap = v => { if (v && !v.__w) { const h = v.html; v.html = function (a) { window.__pdfH = a; return h.apply(this, arguments); }; v.__w = 1; } return v; }; if (window.FdvPdf) wrap(window.FdvPdf); else { let f; Object.defineProperty(window, 'FdvPdf', { configurable: true, get() { return f; }, set(v) { f = wrap(v); } }); } window.__pdfH = ''; })(); document.querySelector('.vh-dlpop [data-vh="dlpdf"]').click(); });
  const rep = h => own.evaluate(h => { const d = document.createElement('div'); d.innerHTML = window.__pdfH || ''; return h === 'rows' ? d.querySelectorAll('.vr-t tbody tr').length : d.textContent; }, h);
  check(await until(own, () => !!document.getElementById('ppView') && /^Vedlikeholdsplan .*\.pdf$/.test(document.querySelector('#ppView b').textContent) && document.querySelectorAll('#ppView figure img').length >= 1 && !!document.querySelector('#ppView [data-ppsave]'), 60000), 'the PDF report is made as a file and shown with Save – no print dialog');
  check(await own.evaluate(() => { const w = document.createElement('div'); w.className = 'rp-doc'; w.style.cssText = 'position:absolute;left:-9999px;width:300px'; w.innerHTML = '<div class="vh-rep"><table class="vr-t"><tr><td>En veldig lang adresse som tar plassen 12</td><td id="zzW">Kontorbygg</td><td class="n">1 000 000</td><td class="n">1 000 000</td><td class="n">1 000 000</td></tr></table></div>'; document.body.appendChild(w); const c = w.querySelector('#zzW'), cs = getComputedStyle(c); const r = document.createRange(); r.selectNodeContents(c); const one = r.getClientRects().length === 1; const ok = cs.overflowWrap === 'normal' && one; w.remove(); return ok; }), 'a word in a report table is never cut in the middle («Kontorbyg / g» in the portfolio PDF)');
  check(/Vedlikeholdsplan/.test(await rep()) && /Testveien 2/.test(await rep()) && await rep('rows') === 2, 'it holds the plan’s key numbers and its tiltak'); await shot(own, 'vh-rep');
  await own.evaluate(() => document.querySelector('#ppView [data-ppclose]').click()); check(await until(own, () => !document.getElementById('ppView') && !document.querySelector('.rp-pdfbox') && document.documentElement.style.zoom !== '1'), 'closing it leaves the page as it was');
  await own.evaluate(() => { window.__dlx = null; const T = window.TeamLcc, d0 = T.dl; T.dl = (n, b) => { window.__dlx = [n, b && b.size, b && b.type]; }; document.querySelector('[data-vh="dlm"][data-to="b"]').click(); setTimeout(() => { document.querySelector('.vh-dlpop [data-vh="dlxls"]').click(); T.dl = d0; }, 50); });
  check(await until(own, () => window.__dlx && /^Vedlikeholdsplan .*\.xlsx$/.test(window.__dlx[0]) && window.__dlx[1] > 2000), 'the Excel is made, named after the building');
  await own.evaluate(() => { location.hash = '#lcc'; }); await until(own, () => !!document.querySelector('[data-vh="dlm"][data-to="port"]'));
  await own.evaluate(() => { window.__pdfH = ''; document.querySelector('[data-vh="dlm"][data-to="port"]').click(); setTimeout(() => document.querySelector('.vh-dlpop [data-vh="dlpdf"]').click(), 50); });
  check(await until(own, () => !!document.getElementById('ppView'), 60000) && await rep('rows') >= 5, 'the portfolio has a report too, every building on its row');
  await own.evaluate(() => document.querySelector('#ppView [data-ppclose]').click()); await until(own, () => !document.getElementById('ppView')); await own.setViewport({ width: 400, height: 860 }); await sl(500);
  /* six menu items on a phone: four and More (JP 2026-12-04) */
  check(await own.evaluate(() => { const m = document.querySelector('.t-tabs .t-tmore'), v = [...document.querySelectorAll('.t-tabs > button')].filter(b => getComputedStyle(b).display !== 'none'); return m && getComputedStyle(m).display !== 'none' && v.length === 4 && !m.hasAttribute('data-cur') && v.some(b => b.dataset.go === 'lcc' && b.getAttribute('aria-current') === 'true'); }), 'on a phone the menu shows four and More – Vedlikehold among the four (FDVU, 2026-12-04)');
  await own.evaluate(() => { document.querySelector('.t-tmore > summary').click(); });
  check(await until(own, () => document.querySelector('.t-tmore').open && !!document.querySelector('.t-tmpop [data-go="meetings"]') && !!document.querySelector('.t-tmpop [data-go="ut"]')), 'More opens the rest');
  await own.evaluate(() => document.querySelector('.t-tmpop [data-go="ut"]').click()); check(await until(own, () => !document.querySelector('.t-tmore').open), 'and closes on a choice');
  /* a property: download its buildings, upload a file for it */
  await own.setViewport({ width: 1400, height: 900 }); await own.evaluate(() => { location.hash = '#lcc'; }); await until(own, () => !!document.querySelector('[data-vhseg="pv"] [data-v="prop"]'), 15000); await own.evaluate(() => document.querySelector('[data-vhseg="pv"] [data-v="prop"]').click()); await until(own, () => !!document.querySelector('.vh-pg'));
  await own.evaluate(() => document.querySelector('.vh-pg').click()); await until(own, () => !!document.querySelector('[data-vh="propdl"]'));
  check(await own.evaluate(() => { let got = ''; const o = URL.createObjectURL; URL.createObjectURL = b => { got = b.type + ' ' + b.size; return o.call(URL, b); }; document.querySelector('[data-vh="propdl"]').click(); URL.createObjectURL = o; return /text\/csv/.test(got) && +got.split(' ')[1] > 100; }), 'a property’s buildings download as a file Excel opens');
  await own.evaluate(() => document.querySelector('.t-sheet [data-vh="up"][data-to="port"]').click());
  check(await until(own, () => /Importer bygg/.test((document.querySelector('.t-sheet.im-sh h2') || {}).textContent || '') && /legges på eiendom/.test(document.querySelector('.t-sheet.im-sh').textContent)), 'Importer bygg til eiendommen says which property the rows go to');
  await own.evaluate(() => { const c = document.querySelector('.t-sheet [data-act=close]') || document.querySelector('.t-sheet .t-shx'); if (c) c.click(); });
  await own.setViewport({ width: 1400, height: 900 });
  /* English: Vedlikehold and LCC carry both languages in their code (tl(en, nb), 2026-12-07) – nothing is laid over the page any more */
  await own.evaluate(() => { sessionStorage.setItem('keepLang', '1'); localStorage.setItem('team.lang', 'en'); location.hash = '#lcc'; }); await own.reload(); await until(own, () => !!document.querySelector('.t-tabs'), 20000);
  check(await until(own, () => /Maintenance/.test((document.querySelector('#vhRoot .vh-h1') || {}).textContent || '') && /Where the money is needed most/.test(document.querySelector('#vhRoot').textContent), 20000), 'in English the portfolio is in English ' + await own.evaluate(() => JSON.stringify([(document.querySelector('#vhRoot .vh-h1') || {}).textContent, localStorage.getItem('team.lang'), document.documentElement.lang])));
  await own.evaluate(() => { location.hash = '#lcc=bdt01aaaaaaaa'; }); await until(own, () => !!document.querySelector('.vh-other'));
  check(await until(own, () => /Maintenance plan/.test(document.querySelector('.vhx .t-kick, #vhRoot .t-kick').textContent) && /The numbers come from the inspection/.test(document.querySelector('.vh-src').textContent) && !/Tallene|Vedlikeholdsplan|Når trengs/.test(document.querySelector('#vhRoot').innerText)), 'and so is a building’s maintenance plan');
  await own.evaluate(() => (document.querySelector('[data-vhmode="lcc"]') || { click() {} }).click());
  check(await until(own, () => /Costs for the whole building/.test(document.querySelector('#lccRoot').textContent) && /Set-up · building/.test(document.querySelector('#lcSteps').textContent)), 'and the LCC analysis'); await shot(own, 'vh-en');
  check(await until(own, () => { const t = document.querySelector('#lccRoot').innerText; return /External walls/.test(t) && /Roofs/.test(t) && !/Yttervegger|Yttertak/.test(t) && /^School · /m.test(document.querySelector('#vhRoot').innerText); }), 'names the LCC keeps in Norwegian (its parts) and the building type are shown in English (tr, btShow – 2026-12-07)');
  { const got = new Set();   /* every English page is walked – a Norwegian word left on one fails the test (a new text written only in Norwegian is easy to miss) */ const grab = () => own.evaluate(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const e = n.parentElement; if (!e || !e.closest('.vhx, .lcx, .vhs') || e.closest('[hidden], .hide')) continue; const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (/[æøåÆØÅ]|\b(og|ikke|med|som|det|er|av|til|fra|for|ved|uten|eller|ingen|hver|alle|kostnad|bygg|tiltak|valgt|sum|neste|siste|ennå|vises|seg|per år|i år|år)\b/i.test(t)) out.push(t); } document.querySelectorAll('.vhx [placeholder], .lcx [placeholder], .lcx [title], .lcx [aria-label]').forEach(e => ['placeholder', 'title', 'aria-label'].forEach(a => { const v = e.getAttribute(a); if (v && /[æøå]|\b(og|med|for|til)\b/i.test(v)) out.push(v); })); return out; });
    for (const st of [0, 1, 2, 3]) { await own.evaluate(i => document.querySelector('[data-step="' + i + '"]').click(), st); await sl(300); const tabs = await own.evaluate(() => [...document.querySelectorAll('#lccRoot .tabs [data-tab]')].filter(b => getComputedStyle(b).display !== 'none').map(b => b.dataset.tab)); for (const tb of tabs) { await own.evaluate(t => document.querySelector('#lccRoot .tabs [data-tab="' + t + '"]').click(), tb); await sl(600); (await grab()).forEach(x => got.add(x)); } }
    await own.evaluate(() => (document.querySelector('[data-vhmode="vp"]') || { click() {} }).click()); await sl(500); (await grab()).forEach(x => got.add(x));
    await own.evaluate(() => { location.hash = '#lcc'; }); await sl(800); (await grab()).forEach(x => got.add(x));
    if (process.env.DUMPTX) { require('fs').mkdirSync('/tmp/tx', { recursive: true }); require('fs').writeFileSync('/tmp/tx/left.json', JSON.stringify([...got], null, 0)); }
    const NOW = /(?<![\p{L}])(og|ikke|som|det|er|av|fra|eller|ingen|hver|enn|den|kan|være|har|både|mer|viser|ennå|uten|ved|siste|neste|valgt|kostnad|alle|bygg|på|år|nå|til|med|tiltak|befaringen|dagens|utført|planlagt|bestilt|velg|legg|lagre|hent|vis|deler|bygningsdel)(?![\p{L}])/iu, left = [...got].filter(x => NOW.test(x));
    check(!left.length, 'no Norwegian word is left on the English pages of Vedlikehold and LCC ' + JSON.stringify(left.slice(0, 6)).slice(0, 700)); }
  await own.evaluate(() => { sessionStorage.removeItem('keepLang'); localStorage.setItem('team.lang', 'nb'); });
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); done();
})().catch(e => { check(false, 'crashed: ' + (e && e.stack || e)); done(); });
