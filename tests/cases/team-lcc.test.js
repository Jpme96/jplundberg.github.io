/* LCC in Team and the building register (JP 2026-12-03 11:35 "build it now, but hide it for all except admin"): admins only until an admin
   opens it – the Worker sends LCC records (bld, lcc, lpf) to nobody else and takes none from them; Settings → Bygg holds the buildings,
   only admins delete one (with Angre); an LCC is saved per building and comes back after a reload; portfolios are saved too.
   Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const http = require('http');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 740, U = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(U.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(120); } return false; }
const shot = async (pg, n) => { if (process.env.SHOT) await pg.screenshot({ path: '/tmp/tlcc-' + n + '.png', fullPage: true }); };
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const errs = [];
  async function person(email, W = 1440) {
    const ctx = await b.createBrowserContext(), p = await ctx.newPage();
    await p.setViewport({ width: W, height: 900 });
    await p.setCookie({ name: 'who', value: encodeURIComponent(email), domain: 'localhost', path: '/' });
    p.on('pageerror', e => errs.push(email + ': ' + e.message));
    await p.evaluateOnNewDocument(() => { localStorage.setItem('team.lang', 'nb'); });
    return p;
  }
  const api = (p, path, method, body) => p.evaluate((path, method, body) => fetch('/api/' + path, { method: method || 'GET', headers: { 'x-team': '1', 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }).then(async r => ({ s: r.status, j: await r.json().catch(() => ({})) })), path, method, body);
  const own = await person('owner@x.no');
  await own.goto(U); await own.waitForSelector('form[data-form=setup]');
  await own.type('input[name=name]', 'Owner'); await own.type('input[name=pass]', 'owner-pass-1'); await own.type('input[name=pass2]', 'owner-pass-1');
  await own.click('button[type=submit]'); await until(own, () => !!document.querySelector('.t-tabs'), 20000);
  /* Kari joins (Kan redigere) */
  await own.evaluate(() => { location.hash = '#team'; }); await until(own, () => !!document.querySelector('[data-act=invite]')); await own.evaluate(() => document.querySelector('[data-act=invite]').click()); await until(own, () => !!document.querySelector('form[data-form=invite]'));
  await own.click('form[data-form=invite] button[type=submit]'); await own.waitForSelector('#invLink'); const link = await own.$eval('#invLink', e => e.value);
  const kari = await person('kari@y.no'); await kari.goto(link.replace(/^https?:\/\/[^/]+\//, U)); await kari.waitForSelector('form[data-form=join]');
  await kari.type('input[name=name]', 'Kari'); await kari.type('input[name=pass]', 'kari-pass-1'); await kari.type('input[name=pass2]', 'kari-pass-1'); await kari.click('button[type=submit]');
  await until(kari, () => !!document.getElementById('checkCode'), 15000);
  await own.goto(U + '#overview'); await own.reload(); await until(own, () => !!document.querySelector('.t-tabs'), 20000); await own.goto(U + '#req');
  await until(own, () => document.querySelectorAll('[data-act=rqok]').length === 1, 20000); await own.evaluate(() => document.querySelector('[data-act=rqok]').click()); await until(own, () => !document.querySelector('[data-act=rqok]'), 15000);
  check(await until(kari, () => !!document.querySelector('.t-tabs'), 30000), 'Kari is in the team');
  /* the menu: LCC for the admin only */
  await own.goto(U + '#overview'); await own.reload(); await until(own, () => !!document.querySelector('.t-tabs'), 20000);
  check(await own.evaluate(() => !!document.querySelector('.t-tabs [data-go="lcc"]')), 'the admin has LCC in the menu');
  check(await kari.evaluate(() => !document.querySelector('.t-tabs [data-go="lcc"]')), 'Kari has no LCC in the menu');
  /* Settings → Bygg: a new building */
  await own.evaluate(() => { location.hash = '#overview'; document.querySelector('[data-act=settings]').click(); }); await until(own, () => !!document.querySelector('[data-settab="bygg"]'));
  check(await kari.evaluate(() => { document.querySelector('[data-act=settings]').click(); return new Promise(r => setTimeout(() => r(!document.querySelector('[data-settab="bygg"]')), 400)); }), 'Kari has no Bygg tab in Settings');
  await kari.evaluate(() => document.querySelector('[data-act=close]') && document.querySelector('[data-act=close]').click());
  await own.evaluate(() => document.querySelector('[data-settab="bygg"]').click()); await until(own, () => !!document.querySelector('[data-bg="add"]'));
  await own.evaluate(() => document.querySelector('[data-bg="add"]').click()); await until(own, () => !!document.querySelector('.t-bgform'));
  const fill = async (n, v) => { await own.evaluate((n, v) => { const i = document.querySelector('.t-bgform [name=' + n + ']'); i.value = v; }, n, v); };
  await fill('eid', '99001'); await fill('en', 'Madeupveien 1'); await fill('bid', '77001'); await fill('bn', 'Hovedbygg'); await fill('bta', '4 200');
  await fill('ns', '311');
  await own.evaluate(() => document.querySelector('.t-bgform [data-bg="save"]').click());
  check(await until(own, () => [...document.querySelectorAll('.t-bgrow')].some(r => /Hovedbygg · 77001/.test(r.textContent) && /4[\s ]200 m² BTA/.test(r.textContent))), 'the building is in the list'); await shot(own, 'bygg');
  /* the same building number twice is refused */
  await own.evaluate(() => document.querySelector('[data-bg="add"]').click()); await until(own, () => !!document.querySelector('.t-bgform'));
  await fill('bid', '77001'); await fill('bn', 'Kopi'); await own.evaluate(() => document.querySelector('.t-bgform [data-bg="save"]').click());
  check(await until(own, () => /finnes allerede/.test((document.querySelector('.t-bgerr') || {}).textContent || '')), 'the same building number twice is refused');
  await own.evaluate(() => document.querySelector('.t-bgform [data-bg="cancel"]').click());
  /* a new befaring offers the register's buildings on its building number, and a known number fills in the rest */
  await own.evaluate(() => document.querySelector('[data-act=close]').click()); await own.evaluate(() => { location.hash = '#insp'; });
  await until(own, () => !!document.querySelector('.t-insp2 [data-inew]'), 20000); await own.evaluate(() => document.querySelector('.t-insp2 [data-inew]').click()); await until(own, () => !!document.querySelector('form[data-iform]'));
  check(await own.evaluate(() => !!document.querySelector('#ibldList option[value="77001"]') && document.querySelector('form[data-iform] [name=bid]').getAttribute('list') === 'ibldList'), 'a new befaring offers the register’s buildings');
  await own.evaluate(() => { const i = document.querySelector('form[data-iform] [name=bid]'); i.value = '77001'; i.dispatchEvent(new Event('change', { bubbles: true })); });
  check(await own.evaluate(() => { const f = document.querySelector('form[data-iform]'); return f.bname.value === 'Hovedbygg' && f.eid.value === '99001' && f.ename.value === 'Madeupveien 1'; }), 'and a known building number fills in the building and the property');
  await own.evaluate(() => { const c = document.querySelector('.t-sheet [data-act=close], .t-shx'); c && c.click(); }); await own.evaluate(() => { location.hash = '#overview'; }); await own.evaluate(() => document.querySelector('[data-act=settings]').click()); await until(own, () => !!document.querySelector('[data-settab="bygg"]'));
  /* the server: Kari gets no LCC records and can't write one */
  let kr = await api(kari, 'recs?since=0'); check(kr.s === 200 && !kr.j.recs.some(r => /^(bld|lcc|lpf)$/.test(r.k)), 'the server sends Kari no building or LCC records');
  const kw = await api(kari, 'rec', 'PUT', { k: 'bld', id: 'bdzzzzzzzzzzzzzzzzzz', v: 0, e: 1, iv: 'aaaa', ct: 'bbbb' }); check(kw.s === 403, 'and refuses a building from her (' + kw.s + ')');
  /* the admin's LCC: pick the building, add a part, it is saved */
  await own.evaluate(() => document.querySelector('[data-act=close]').click()); await own.evaluate(() => { location.hash = '#lcc'; });
  /* Vedlikehold (JP 2026-12-03 22:23): the portfolio first, then the building's page with the plan and the LCC analysis */
  check(await until(own, () => !!document.querySelector('#vhRoot .vh-row[data-vhb]'), 20000), 'Vedlikehold opens on the portfolio, with the building');
  check(await own.evaluate(() => !!document.querySelector('.t-top [data-act=settings]') && /Vedlikehold/.test(document.querySelector('.t-tabs [data-go="lcc"]').textContent)), 'the page has the top bar, and the menu says Vedlikehold');
  await own.type('[data-vhq]', 'zzzz'); check(await until(own, () => !document.querySelector('.vh-row[data-vhb]') && /Ingen bygg passer/.test(document.querySelector('#vhRoot').textContent)), 'search narrows the list');
  await own.evaluate(() => { const i = document.querySelector('[data-vhq]'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await own.evaluate(() => document.querySelector('.vh-row[data-vhb] .vh-rn').click());
  check(await until(own, () => /^#lcc=bd/.test(location.hash) && !!document.querySelector('.vh-other') && /Madeupveien 1/.test(document.querySelector('.vh-h1').textContent)), 'a row opens the building’s page, its address as the title');
  check(await own.evaluate(() => /Eiendom 99001/.test(document.querySelector('#vhRoot .t-kick').textContent) && /77001/.test(document.querySelector('#vhRoot .t-kick').textContent)), 'the kicker has the property and the building number');
  await own.evaluate(() => document.querySelector('[data-vh="sw"]').click()); check(await until(own, () => !!document.querySelector('.vh-swpop input') && !!document.querySelector('.vh-swpop .t-bkpi.cur')), 'Bytt bygg opens a list with a search');
  await own.keyboard.press('Escape'); check(await until(own, () => !document.querySelector('.vh-swpop')), 'and Esc closes it');
  await own.evaluate(() => (document.querySelector('[data-vhmode="lcc"]') || { click() {} }).click());
  check(await until(own, () => !document.querySelector('#lccRoot').hidden && !!document.querySelector('#lccRoot #lcSteps') && getComputedStyle(document.querySelector('#lccRoot .top')).display === 'none'), 'LCC-analyse shows the analysis under the building’s own head');
  await own.evaluate(() => document.querySelector('[data-vh="more"]').click()); check(await until(own, () => !!document.querySelector('.t-bkmenu [data-bka=open]') && !!document.querySelector('.t-bkmenu [data-bks=so]')), 'the ⋯ menu has Open, Edit, Status and Delete');
  await own.evaluate(() => document.querySelector('.t-bkmenu [data-bks=ub]').click());
  check(await until(own, () => /Under bygging/.test((document.getElementById('toast') || {}).textContent || '')), 'a status is set from the menu, with Angre');
  await own.evaluate(() => document.querySelector('[data-vh="more"]').click()); check(await until(own, () => !!document.querySelector('.t-bkmenu [data-bkl=til]')), '⋯ also has the LCC’s own status');
  await own.evaluate(() => document.querySelector('.t-bkmenu [data-bkl=til]').click()); check(await until(own, () => /LCC: Til godkjenning/.test(document.querySelector('.vh-th').textContent)), 'the LCC’s status is set from there');
  check(await until(own, () => /Under bygging/.test(document.querySelector('.vh-th').textContent) && ![...document.querySelectorAll('.vh-th .stt')].some(t => t.closest('button'))), 'both statuses show as tags beside the title, and only ⋯ opens the menu');
  await own.evaluate(() => document.querySelector('[data-step="1"]').click()); check(await until(own, () => document.querySelector('[data-step="1"]').classList.contains('on') && !document.querySelector('[data-pane="run"]').classList.contains('hide') && document.querySelector('[data-tab="setup"]').classList.contains('off')), 'step 2 Kostnader opens Årskostnader and shows only its sub-tabs');
  await own.evaluate(() => document.querySelector('[data-step="0"]').click());
  /* Hent priser: the price area's spot price through the Worker (stubbed here) + grid rent and tax, district heating from SSB */
  await own.evaluate(() => { window.__f0 = window.fetch; window.fetch = (u, o) => String(u).includes('/api/pub') ? Promise.resolve(new Response(JSON.stringify({ a: 'NO1', kr: 0.8, n: 12 }), { status: 200, headers: { 'content-type': 'application/json' } })) : window.__f0(u, o); document.querySelector('[data-tab="setup"]').click(); document.querySelector('#enHent').click(); });
  check(await until(own, () => document.querySelector('[data-s="pr"]').value === '1.17' && document.querySelector('[data-s="pfv"]').value === '1.06' && /NO1/.test(document.querySelector('#enSrc').textContent)), 'Hent priser fills power (spot + grid and tax), district heating and says where from');
  await own.evaluate(() => { window.fetch = window.__f0; document.querySelector('[data-step="0"]').click(); });
  await own.evaluate(() => document.querySelector('[data-tab="alt"]').click()); await own.evaluate(() => document.querySelector('#nsOpen').click()); await until(own, () => !!document.querySelector('#nsov:not(.hide)'));
  await own.evaluate(() => document.querySelector('[data-nsg="3"]').click()); await own.evaluate(() => document.querySelector('[data-nsadd="325"]').click()); await own.evaluate(() => document.querySelector('#nsov footer [data-nsx]').click());
  check(await until(own, () => document.querySelectorAll('#opts .opt').length === 3), 'a part from NS 3451 comes with three suggestions');
  await sl(1500);
  const lc = await api(own, 'recs?since=0'); check(lc.j.recs.some(r => r.k === 'lcc' && !r.del), 'the LCC is saved as its own record');
  for (const t of ['bygg', 'run', 'pak', 'plan', 'proj', 'res', 'hva', 'klima', 'rap', 'setup']) { await own.evaluate(t => document.querySelector('[data-tab="' + t + '"]').click(), t); await sl(150); }
  check(await own.evaluate(() => document.querySelectorAll('#rep .a4').length >= 10), 'the report has its A4 pages');
  check(await own.evaluate(() => !/undefined|NaN/.test(document.querySelector('#lccRoot').innerText)), 'no undefined or NaN on the LCC page'); await shot(own, 'lcc');
  /* a reload brings it back */
  await own.reload(); await until(own, () => !!document.querySelector('.t-tabs'), 20000);
  check(await until(own, () => !!document.querySelector('#opts') && /Madeupveien 1/.test((document.querySelector('#ttl') || {}).textContent || ''), 20000), 'after a reload the same building opens');
  await own.evaluate(() => document.querySelector('[data-tab="alt"]').click());
  check(await until(own, () => [...document.querySelectorAll('#partList [data-sel]')].some(b => /325/.test(b.textContent))), 'with the part that was added');
  /* not squeezed (JP 2026-12-04): Documentation's .note is not a padded flex row inside LCC, and a part shows its code above a name with room */
  check(await own.evaluate(() => { const n = document.querySelector('.lcx .note'), b = document.querySelector('#partList .pbtn'); if (!n || !b) return false; const cs = getComputedStyle(n); return cs.display === 'block' && parseFloat(cs.paddingLeft) === 0 && !!b.querySelector('.pc b') && !!b.querySelector('.pn') && getComputedStyle(b).flexDirection === 'column'; }), 'LCC notes are plain text and a part reads code, then name');
  /* buttons in fixed places (JP 2026-12-04 09:48): + Legg til ▾ in the head, ⋯ menus, Kopier and Fjern with Angre, the choose button last in each card */
  check(await own.evaluate(() => { const m = document.querySelector('#addMenu'), pop = document.querySelector('#addPop'); if (!m || !pop || !pop.classList.contains('hide') || !pop.contains(document.querySelector('#nsOpen'))) return false; m.click(); const open = !pop.classList.contains('hide'); document.body.click(); document.querySelector('#altH').click(); return open && pop.classList.contains('hide') && !document.querySelector('#partList .prm:not(.lmenu *)') && !/Kopier alternativ/.test(document.querySelector('.lcx').textContent); }), 'LCC: + Legg til opens a menu, no ✕ on the parts');
  const nA = await own.evaluate(() => document.querySelectorAll('#opts .opt').length);
  await own.evaluate(() => { document.querySelector('#opts [data-omenu]').click(); document.querySelector('#opts .lmenu:not(.hide) [data-ocopy]').click(); });
  check(await until(own, n => document.querySelectorAll('#opts .opt').length === n + 1 && /\(kopi\)/.test(document.querySelector('#opts').textContent), 15000, nA), 'LCC: ⋯ → Kopier copies an alternative');
  await own.evaluate(() => { const b = [...document.querySelectorAll('#opts [data-omenu]')].pop(); b.click(); document.querySelector('#opts .lmenu:not(.hide) [data-orm]').click(); });
  check(await until(own, n => document.querySelectorAll('#opts .opt').length === n && !document.querySelector('#lcUndo').classList.contains('hide'), 15000, nA), 'LCC: Fjern takes it out and offers Angre');
  check(await own.evaluate(() => [...document.querySelectorAll('#opts .opt')].every(o => o.lastElementChild.matches('button[data-use]')) && getComputedStyle(document.querySelector('#skipW')).display === 'none'), 'LCC: the choose button is the last thing in every card');
  /* the Bygget card reads the register (JP 2026-12-04): no fields of its own, Endre bygg opens the register's form */
  await own.evaluate(() => document.querySelector('[data-step="0"]').click()); await own.evaluate(() => document.querySelector('[data-tab="setup"]').click());
  check(await until(own, () => /Madeupveien 1/.test((document.querySelector('#bdView') || {}).textContent || '') && /4[\s ]200 m² BTA/.test(document.querySelector('#bdView').textContent) && !document.querySelector('[data-bd="type"]')), 'LCC’s Bygget card shows the register’s building, with no fields of its own');
  check(await own.evaluate(() => !document.querySelector('[data-lvl="port"]') && !document.querySelector('#pRows')), 'LCC’s own portfolio is gone – Vedlikehold has it');
  /* Hent fra KOSTRA: drift without cleaning and energy into 31, cleaning split into 61/62 (stubbed answer) */
  await own.evaluate(() => { window.__f1 = window.fetch; window.fetch = (u, o) => String(u).includes('k=kostra') ? Promise.resolve(new Response(JSON.stringify({ yr: '2025', kom: '', v: { KOSdriftperkvm0000: { k: null, l: 200 }, KOSrenholdperkvm0000: { k: null, l: 100 }, KOSenergiperkvm0000: { k: null, l: 60 }, KOSvedlikeholdpe0000: { k: null, l: 120 } } }), { status: 200, headers: { 'content-type': 'application/json' } })) : window.__f1(u, o); document.querySelector('#kosHent').click(); });
  check(await until(own, () => { const v = c => { const rows = [...document.querySelectorAll('#bwRows tr')]; const r = rows.find(x => (x.querySelector('.code') || {}).textContent === c); return r && r.querySelector('[data-bw]').value; }; return v('31') === '40' && v('61') === '88' && v('62') === '12' && /KOSTRA 2025 for landet/.test(document.querySelector('#kosSrc').textContent); }), 'Hent fra KOSTRA fills drift, regular and periodic cleaning, and says where from');
  await own.evaluate(() => { window.fetch = window.__f1; });
  /* the alternatives: calm cards, the pen opens the fields */
  await own.evaluate(() => { document.querySelector('[data-step="1"]').click(); document.querySelector('[data-tab="alt"]').click(); });
  check(await until(own, () => document.querySelectorAll('#opts .opt .oed').length >= 2 && document.querySelectorAll('#opts .osum').length >= 2 && !document.querySelector('#opts .ofl:not(.hide)')), 'each alternative is a calm card with a pen');
  await own.evaluate(() => document.querySelector('#opts .opt .oed').click());
  check(await until(own, () => !!document.querySelector('#opts .opt .ofl:not(.hide) [data-of]') && !!document.querySelector('#opts .opt [data-on]')), 'the pen opens that alternative’s fields and name'); await shot(own, 'alt-pen');
  await own.evaluate(() => document.querySelector('#opts .opt .oed').click()); check(await until(own, () => !document.querySelector('#opts .ofl:not(.hide)')), 'and closes them again');
  /* Vedlikehold reads the LCC's tiltaksplan when there is no befaring or file, and a part with alternatives links to them */
  await own.evaluate(() => { const id = location.hash.replace(/^#(lcc|ut)=/, '').replace(/&.*$/, ''); location.hash = '#lcc'; setTimeout(() => { location.hash = '#lcc=' + id; }, 200); });
  await until(own, () => !!document.querySelector('.vh-other')); await own.evaluate(() => (document.querySelector('[data-vhmode="vp"]') || { click() {} }).click());
  check(await until(own, () => /LCC-analysens tiltaksplan/.test((document.querySelector('.vh-src') || {}).textContent || '') && document.querySelectorAll('.vh-trow').length > 0), 'Vedlikeholdsplan shows the LCC’s tiltaksplan when there is no befaring or file');
  check(await until(own, () => !!document.querySelector('.vh-alt[data-vhalt="325"]')), 'a tiltak whose part has alternatives says so'); await shot(own, 'vh-lccplan');
  await own.evaluate(() => document.querySelector('.vh-alt').click());
  check(await until(own, () => !document.querySelector('#lccRoot').hidden && !document.querySelector('[data-pane="alt"]').classList.contains('hide') && /325/.test(document.querySelector('#altH').textContent)), 'and it opens LCC-analyse on that part’s alternatives');
  /* open it to the team: Kari sees LCC and the buildings, can change a building but not delete one */
  await own.evaluate(() => { location.hash = '#overview'; }); await own.evaluate(() => document.querySelector('[data-act=settings]').click()); await until(own, () => !!document.querySelector('[data-settab="bygg"]'));
  await own.evaluate(() => document.querySelector('[data-settab="bygg"]').click()); await until(own, () => !!document.querySelector('[data-bgopen]'));
  await own.evaluate(() => document.querySelector('[data-bgopen]').click());
  check(await (async () => { for (let i = 0; i < 40; i++) { const a = await api(own, 'access'); if (a.j.lcc === 'open') return true; await sl(200); } return false; })(), 'the switch opens LCC for the team');
  kr = await api(kari, 'recs?since=0'); check(kr.j.recs.some(r => r.k === 'bld'), 'now Kari receives the buildings');
  await kari.reload(); await until(kari, () => !!document.querySelector('.t-tabs'), 20000);
  check(await until(kari, () => !!document.querySelector('.t-tabs [data-go="lcc"]'), 20000), 'and has LCC in the menu');
  const bid = kr.j.recs.find(r => r.k === 'bld').id;
  const kd = await api(kari, 'rec', 'PUT', { k: 'bld', id: bid, del: true, v: kr.j.recs.find(r => r.k === 'bld').v }); check(kd.s === 403, 'but the server refuses her deleting a building (' + kd.s + ')');
  check(await until(kari, () => { location.hash = '#lcc'; return !!document.querySelector('#lccRoot.lcx') && !document.querySelector('.lcx-ro'); }, 20000), 'Kari (Can edit) may change LCC');
  /* LCC in the work roles (JP 2026-12-03 12:29): Can read on LCC = look only; your roles from your other teams are offered */
  check((await api(own, 'myroles', 'PUT', { r: [{ n: 'Fra et annet team', lv: { lcc: 'read', docs: 'none' } }] })).s === 200, 'the owner keeps a role from another team in his own list');
  await own.evaluate(() => document.querySelector('[data-settab="roles"]').click());
  check(await until(own, () => /er åpne for teamet/.test((document.querySelector('.t-glcc') || {}).textContent || '')), 'Roller says the plan, Utvikling and the register are open');
  check(await own.evaluate(() => [...document.querySelectorAll('.t-mx td')].some(td => /Lage og endre LCC/.test(td.textContent)) && [...document.querySelectorAll('.t-mx td')].some(td => /Slette bygg fra registeret/.test(td.textContent))), 'what each level can do lists LCC and the buildings');
  check(await until(own, () => [...document.querySelectorAll('[data-act=acctmine]')].some(b => /Fra et annet team/.test(b.textContent))), 'a role from his other teams is offered as a template'); await shot(own, 'roles');
  await own.evaluate(() => [...document.querySelectorAll('[data-act=acctmine]')].find(b => /Fra et annet team/.test(b.textContent)).click());
  check(await until(own, () => [...document.querySelectorAll('[data-act=acct]')].some(b => /Fra et annet team/.test(b.textContent)) && !document.querySelector('[data-act=acctmine]')), 'one tap adds it here as a template');
  /* the template: renamed, LCC Se, Dokumentasjon Ingen (its levels from the other team) */
  await own.evaluate(() => [...document.querySelectorAll('[data-act=acct]')].find(b => /Fra et annet team/.test(b.textContent)).click());
  await until(own, () => !!document.querySelector('[data-gtn]'));
  check(await own.evaluate(() => { const on = s => (document.querySelector('[data-gl="' + s + '"][aria-pressed="true"]') || {}).dataset; return on('ut') && on('ut').glv === 'read' && on('docs') && on('docs').glv === 'none'; }), 'the template has Utvikling on Se and Dokumentasjon on Ingen');
  await own.evaluate(() => { const i = document.querySelector('[data-gtn]'); i.value = 'Leser LCC'; i.dispatchEvent(new Event('change', { bubbles: true })); });
  /* in a narrow card each area's choices go under its name (JP 2026-12-04 13:49: every level says which area it is) */
  check(await own.evaluate(async () => { const c = document.querySelector('.t-ged').closest('.t-acard'), w0 = c.style.width; c.style.width = '520px'; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const g = getComputedStyle(c.querySelector('.t-garh')).gridTemplateColumns.split(' ').length; c.style.width = w0; return g === 1; }), 'a narrow Roles card puts the levels under the area’s name');
  await own.evaluate(() => document.querySelector('[data-act=accback]').click());
  await until(own, () => !!document.querySelector('[data-act=accp][data-email="kari@y.no"]')); await own.evaluate(() => document.querySelector('[data-act=accp][data-email="kari@y.no"]').click());
  await until(own, () => !!document.querySelector('select[data-gtp="kari@y.no"]'));
  await own.select('select[data-gtp="kari@y.no"]', await own.evaluate(() => [...document.querySelectorAll('select[data-gtp="kari@y.no"] option')].find(o => /Leser LCC/.test(o.textContent)).value));
  check(await until(own, () => /Leser LCC/.test((document.querySelector('select[data-gtp="kari@y.no"] option:checked') || {}).textContent || '') && /ser .*(Utvikling|LCC)/.test(document.querySelector('.t-gsum').textContent)), 'Kari gets the template – the summary says she sees LCC');
  await own.evaluate(() => document.querySelector('[data-act=accsave]').click());
  check(await (async () => { for (let i = 0; i < 40; i++) { const a = await api(own, 'access'); const g = (a.j.gr || {})['kari@y.no']; if (g && g.n === 'Leser LCC' && g.a.ut === 'read') return true; await sl(200); } return false; })(), 'saved: Kari has the template, LCC Se');
  check(await (async () => { for (let i = 0; i < 40; i++) { const m = await api(own, 'myroles'); if ((m.j.r || []).some(x => x.n === 'Leser LCC' && x.lv.lcc === 'read')) return true; await sl(200); } return false; })(), 'and the team’s roles go into his own list for the other teams');
  await kari.reload(); await until(kari, () => !!document.querySelector('.t-tabs'), 20000); await kari.evaluate(() => { location.hash = '#lcc'; });
  check(await until(kari, () => !!document.querySelector('#lccRoot.lcx-ro') && getComputedStyle(document.querySelector('#nbBtn2, #nbBtn')).display === 'none', 20000), 'Can read on LCC: Kari only looks – no new building, nothing saved');
  const kw2 = await api(kari, 'rec', 'PUT', { k: 'lcc', id: 'lczzzzzzzzzzzzzzzzzz', v: 0, e: 1, iv: 'aaaa', ct: 'bbbb' }); check(kw2.s === 403, 'and the server refuses an LCC from her (' + kw2.s + ')');
  await own.evaluate(() => document.querySelector('[data-settab="bygg"]').click()); await until(own, () => !!document.querySelector('.t-sheet [data-bkm]'));
  check(await own.evaluate(() => /1 av 1 som ikke er admin ser Vedlikehold/.test(document.querySelector('.t-sheet').textContent)), 'Bygg says how many see LCC');
  /* the admin deletes it – its LCC goes with it – and Angre brings both back */
  await own.evaluate(() => document.querySelector('.t-sheet [data-bkm]').click()); await until(own, () => !!document.querySelector('.t-bkmenu [data-bka=del]')); await own.evaluate(() => document.querySelector('.t-bkmenu [data-bka=del]').click());
  await until(own, () => !!document.querySelector('.ask-ok, [data-ask=ok], .t-ask button'), 5000);
  await own.evaluate(() => { const b = document.querySelector('.ask-ok') || document.querySelector('[data-ask=ok]') || [...document.querySelectorAll('button')].find(x => /^(Slett|Delete)$/.test(x.textContent.trim())); b && b.click(); });
  check(await (async () => { for (let i = 0; i < 90; i++) { const r = await api(own, 'recs?since=0'); const bl = r.j.recs.find(x => x.id === bid), lcr = r.j.recs.find(x => x.k === 'lcc'); if (bl && bl.del && lcr && lcr.del) return true; await sl(200); } return false; })(), 'deleting the building deletes its LCC too');
  await own.evaluate(() => { const u = document.querySelector('#toast button'); u && u.click(); });
  check(await (async () => { for (let i = 0; i < 90; i++) { const r = await api(own, 'recs?since=0'); const bl = r.j.recs.find(x => x.id === bid), lcr = r.j.recs.find(x => x.k === 'lcc'); if (bl && !bl.del && lcr && !lcr.del) return true; await sl(200); } return false; })(), 'Angre brings the building and its LCC back');
  /* a building that goes away under the open LCC (live errors 2026-12-03: «reading 'e'» in lcc.js) – nothing may throw */
  const e0 = errs.length;
  await own.evaluate(() => { location.hash = '#lcc=' + (window.TeamLcc.cur() || '') + '&a'; });
  await sl(800);
  /* the report as a file (JP 2026-12-05 18:13): drawn page by page and shown with Save – no print dialog */
  await own.evaluate(() => { const st = [...document.querySelectorAll('#lcSteps [data-step]')].pop(); if (st) st.click(); }); await new Promise(r => setTimeout(r, 500));
  await own.evaluate(() => { const t = document.querySelector('#lccRoot .tabs [data-tab="rep"]') || [...document.querySelectorAll('#lccRoot .tabs [data-tab]')].filter(b => getComputedStyle(b).display !== 'none').pop(); if (t) t.click(); }); await new Promise(r => setTimeout(r, 900));
  const nA4 = await own.evaluate(() => document.querySelectorAll('#rep .a4').length);
  if (nA4) { /* the downloads are also on top of the report – the 11 pages put the only button 12,000 px down (live 2026-12-05) */
    const top = await own.evaluate(async () => { window.scrollTo(0, 0); const t = document.querySelector('#lccRoot [data-repdl="repPdf"]'), r = document.getElementById('rep'); if (!t) return null; const o = { above: t.getBoundingClientRect().bottom <= r.getBoundingClientRect().top + 1, xls: !!document.querySelector('#lccRoot [data-repdl="repXls"]') };
      const A = window.Ask; window.Ask = null; t.click(); window.Ask = A;   /* no question (as when every price is your own): the download must still start – a button re-clicked inside its own click does nothing */
      await new Promise(r => setTimeout(r, 600)); o.ask = !!document.querySelector('.ask-ok'); return o; });
    check(top && top.above && top.xls, 'LCC: «Last ned PDF» and Excel sit above the report as well');
    await own.evaluate(() => { window.print = () => { window.__printedLcc = 1; }; });
    const t0 = Date.now(); let ok = false; while (Date.now() - t0 < 90000 && !ok) { ok = await own.evaluate(n => { const v = document.getElementById('ppView'); return !!v && /^LCC .*\.pdf$/.test(v.querySelector('b').textContent) && v.querySelectorAll('figure img').length === n; }, nA4); if (!ok) await new Promise(r => setTimeout(r, 300)); }
    check(ok && await own.evaluate(() => !window.__printedLcc), 'the LCC report is made as a PDF file with every A4 page (' + nA4 + '), and nothing is printed');
    check(await own.evaluate(() => { const b = document.querySelector('#ppView [data-ppsave], #ppView [data-ppshare]'); const acc = getComputedStyle(document.documentElement).getPropertyValue('--acc-fill').trim(); const d = document.createElement('i'); d.style.background = acc; document.body.appendChild(d); const want = getComputedStyle(d).backgroundColor; d.remove(); const all = [...document.querySelectorAll('#ppView [data-ppsave], #ppView [data-ppshare]')].map(x => getComputedStyle(x).backgroundColor); return !!b && all.includes(want) && !all.includes('rgb(124, 92, 255)'); }), 'the PDF viewer\'s main button has the team colour, not cmd\'s purple');
    await own.evaluate(() => { const c = document.querySelector('#ppView [data-ppclose]'); if (c) c.click(); }); await new Promise(r => setTimeout(r, 300));
    check(await own.evaluate(() => !document.documentElement.classList.contains('t-pdfing') && document.documentElement.style.zoom !== '1'), 'and the page is back as it was'); }
  else check(false, 'the report tab has its A4 pages');
  await own.evaluate(() => { window.TeamLcc._stale('bdgone0000000001'); const x = document.querySelector('#repXls'); if (x) x.click(); try { const m = window.TeamLcc.menu(); if (m && m.set) m.set(m.st); } catch (e) { throw e; } document.querySelectorAll('#lccRoot [data-bm], #lccRoot [data-bd]').forEach(i => i.dispatchEvent(new Event('change', { bubbles: true }))); window.TeamLcc.refresh(); });
  await sl(800);
  check(errs.length === e0, 'a building gone under the open LCC throws nothing ' + JSON.stringify(errs.slice(e0, e0 + 2)));
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); done();
})().catch(e => { check(false, 'crashed: ' + (e && e.stack || e)); done(); });
