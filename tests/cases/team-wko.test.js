/* FDVU, the next step (JP 2026-12-06 19:36 "go for it", preview https://claude.ai/artifact/NjpssktQqwLoEA9XTUwBLc): Settings in one place
   (people and the team, then the areas, with one search), floors and rooms on a building, a work order made from a deviation and sent as a link,
   the contractor accepting it and reporting it done with a photo and the cost on the link page (no account), approving it in Team (the
   deviation closes with the cost), Forvaltning › Lovpålagt and Kostnader per år, Drift › Energi, «Min dag» on Oversikt and a component's
   condition over time. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const http = require('http'); const fs = require('fs'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 940, U = 'http://localhost:' + TPORT + '/', SITE = 'http://localhost:' + (process.env.PORT || 8770) + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(U.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(120); } return false; }
const shot = async (pg, n) => { if (process.env.SHOT) await pg.screenshot({ path: '/tmp/two-' + n + '.png' }); };
const BLD = 'bdwko00aaaaaaaa1', Y0 = new Date().getFullYear(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'two-'));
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
  const past = new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 10);
  await own.evaluate(async (BLD, Y0, past) => {
    await window.__teamPut('bld', BLD, { eid: '94001', en: 'Testveien 4', bid: '7201', bn: 'Testskole', adr: 'Testveien 4', bta: 2400, bra: 2000, year: 1990, st: 'ib', ns: '613', type: 'Barneskole' });
    await window.__teamPut('anl', 'anwko000000000001', { b: BLD, c: '362', n: 'Testaggregat 1', p: '', y: 2005, src: 'man' });
    await window.__teamPut('ets', 'etwko000000000001', { b: BLD, a: '', n: 'Slokkeutstyr – kontroll', typ: 'slukk', iv: 12, next: past, law: 1, who: 'drift', rem: 14, rep: 0, ck: [], c: '33' });
    await window.__teamPut('ets', 'etwko000000000002', { b: BLD, a: '', n: 'El-kontroll (internkontroll)', typ: '', iv: 12, next: '2099-01-01', law: 1, who: 'drift', rem: 14, rep: 0, ck: [], c: '' });
    await window.__teamPut('insp', 'inwko00000000001', { v: 2, name: 'Testveien 4 – ' + (Y0 - 3), bld: BLD, bid: '7201', date: (Y0 - 3) + '-05-10', st: 'done', by: 'owner@x.no', revs: [], parts: [{ c: '362' }] });
    await window.__teamPut('inf', 'ifwko00000000001', { pi: 'inwko00000000001', code: '362', tg: 1, kg: 1, text: 'Grei stand' });
    await window.__teamPut('insp', 'inwko00000000002', { v: 2, name: 'Testveien 4 – ' + Y0, bld: BLD, bid: '7201', date: Y0 + '-03-10', st: 'done', by: 'owner@x.no', revs: [], parts: [{ c: '362' }] });
    await window.__teamPut('inf', 'ifwko00000000002', { pi: 'inwko00000000002', code: '362', tg: 2, kg: 2, text: 'Støy fra vifte' });
  }, BLD, Y0, past);

  /* ---------- Settings in one place ---------- */
  await own.evaluate(() => { location.hash = '#overview'; }); await own.waitForSelector('[data-act=settings]');
  await own.evaluate(() => document.querySelector('[data-act=settings]').click());
  check(await until(own, () => { const g = [...document.querySelectorAll('.t-sheet-set .t-setgrp')].map(x => x.textContent).join('|'); return /Folk og teamet/.test(g) && /Områdene/.test(g); }), 'Settings has two groups: people and the team, then the areas');
  check(await own.evaluate(() => ['menu', 'fo', 'drift', 'vh', 'doc'].every(k => !!document.querySelector('.t-sheet-set [data-settab="' + k + '"]'))), 'every area has its part in Settings (Menyen, Forvaltning, Drift, Vedlikehold, Dokumentasjon)');
  await own.evaluate(() => document.querySelector('.t-sheet-set [data-settab="drift"]').click());
  check(await until(own, () => { const t = document.querySelector('.t-sheet-set .t-setbody').textContent; return /Ettersynstyper/.test(t) && /Leverandører/.test(t) && /Energi – normtall/.test(t) && /Levetider/.test(t); }), 'Settings › Drift has every list Drift uses, the new ones included');
  await own.evaluate(() => document.querySelector('.t-sheet-set [data-settab="menu"]').click());
  check(await until(own, () => !!document.querySelector('.t-sheet-set [data-pgoff="dr.ao"]') && !!document.querySelector('.t-sheet-set [data-pgoff="fo.lov"]') && !!document.querySelector('.t-sheet-set .t-sw2')), 'Menyen has the new tabs, indented under their area');
  await shot(own, 'set-menu');
  await own.evaluate(() => { const i = document.querySelector('[data-setq]'); i.focus(); });
  await own.keyboard.type('lev');
  check(await until(own, () => { const t = document.querySelector('.t-sheet-set .t-setbody').textContent; return /treff/.test(t) && /Leverandører/.test(t) && /Levetider/.test(t); }), 'the search finds settings in every part at once');
  check(await own.evaluate(() => document.activeElement && document.activeElement.matches('[data-setq]')), 'typing in the search keeps the cursor there');
  await shot(own, 'set-search');
  await own.evaluate(() => [...document.querySelectorAll('.t-sheet-set [data-act="sethit"]')].find(x => /Leverandører/.test(x.textContent)).click());
  check(await until(own, () => !!document.querySelector('form[data-fdform="supp"]')), 'a hit opens the list itself');
  await own.evaluate(() => { const f = document.querySelector('form[data-fdform="supp"]'); f.r.value = 'Testrør AS; rørlegger; 900 00 001'; f.querySelector('[type=submit]').click(); });
  await until(own, () => !document.querySelector('form[data-fdform="supp"]'));
  await own.evaluate(() => { const c = document.querySelector('[data-act=close]'); if (c) c.click(); });

  /* ---------- floors and rooms ---------- */
  await own.evaluate(BLD => { location.hash = '#bg=' + BLD; }, BLD);
  check(await until(own, () => !!document.querySelector('.fd-flc [data-fd="fled"]'), 20000), 'the building page has a card for floors and rooms');
  await own.evaluate(() => document.querySelector('.fd-flc [data-fd="fled"]').click());
  await until(own, () => !!document.querySelector('form[data-fdform="fl"]'));
  await own.evaluate(() => { const f = document.querySelector('form[data-fdform="fl"]'); f.n0.value = 'U1'; f.t0.value = 'Underetasje'; f.r0.value = 'U1-03; Fyrrom; 36\nU1-01; Lager; 42'; document.querySelector('[data-fd="fladd"]').click(); });
  await until(own, () => !!document.querySelector('form[data-fdform="fl"] [name=n1]'));
  await own.evaluate(() => { const f = document.querySelector('form[data-fdform="fl"]'); f.n1.value = '1'; f.r1.value = '101 Hovedinngang 64'; f.querySelector('[type=submit]').click(); });
  check(await until(own, () => { const c = document.querySelector('.fd-flc'); return c && /2 etasjer · 3 rom/.test(c.textContent) && /142 m²/.test(c.textContent); }), 'the floors and rooms are saved and counted with their area');
  await shot(own, 'floors');

  /* ---------- a deviation with a room → a work order ---------- */
  await own.evaluate(BLD => { location.hash = '#drift=av&b=' + BLD; }, BLD);
  await until(own, () => !!document.querySelector('#fdRoot [data-fd="avnew"]'), 20000);
  await own.evaluate(() => document.querySelector('#fdRoot [data-fd="avnew"]').click());
  check(await until(own, () => !!document.querySelector('form[data-fdform="av"] select[name=fl]')), 'the deviation form asks for floor and room when the building has them');
  await own.evaluate(() => { const f = document.querySelector('form[data-fdform="av"]'); f.text.value = 'Lekkasje fra ventil'; f.fl.value = 'U1'; f.fl.dispatchEvent(new Event('change', { bubbles: true })); });
  await until(own, () => document.querySelectorAll('form[data-fdform="av"] select[name=rm] option').length === 3);
  await own.evaluate(() => { const f = document.querySelector('form[data-fdform="av"]'); f.rm.value = 'U1-03 Fyrrom'; f.querySelector('[type=submit]').click(); });
  check(await until(own, () => /U1 · U1-03 Fyrrom/.test((document.querySelector('#fdRoot .fd-av') || {}).textContent || '')), 'the deviation says where: floor and room');
  await own.evaluate(() => document.querySelector('#fdRoot [data-fdav]').click());
  await until(own, () => !!document.querySelector('.t-sheet [data-fd="aofrom"]'));
  await own.evaluate(() => document.querySelector('.t-sheet [data-fd="aofrom"]').click());
  check(await until(own, () => { const f = document.querySelector('form[data-fdform="ao"]'); return f && f.t.value === 'Lekkasje fra ventil' && f.fl && f.fl.value === 'U1' && f.rm.value === 'U1-03 Fyrrom'; }), 'a work order from the deviation starts with its text, building, floor and room');
  await shot(own, 'aoform');
  check(await own.evaluate(() => [...document.querySelectorAll('#fdSupp option')].some(o => o.value === 'Testrør AS')), 'the contractors from Settings are offered');
  await own.evaluate(() => { const f = document.querySelector('form[data-fdform="ao"]'); f.firm.value = 'Testrør AS'; f.est.value = '8500'; f.querySelector('[type=submit][value=send]').click(); });
  check(await until(own, () => /upload\/#/.test((document.querySelector('.fd-aomsg') || {}).value || ''), 15000), 'sending makes a link and a message to give the contractor');
  const msg = await own.evaluate(() => document.querySelector('.fd-aomsg').value), link = msg.match(/https:\/\/jplundberg\.com\/upload\/#\S+/)[0];
  check(/Lekkasje fra ventil/.test(msg) && /Frist/.test(msg), 'the message says what, where and by when');
  await own.evaluate(() => document.querySelector('.t-sheet [data-act=close]').click());
  await own.evaluate(() => { location.hash = '#drift=ao'; });
  check(await until(own, () => /A-0001/.test((document.querySelector('#fdRoot .fd-ao') || {}).textContent || '') && /Sendt/.test(document.querySelector('#fdRoot .fd-ao').textContent)), 'Drift › Arbeidsordrer lists it as sent');
  await shot(own, 'list');

  /* ---------- the contractor's side: no account ---------- */
  const con = await (await b.createBrowserContext()).newPage(); await con.setViewport({ width: 393, height: 852 }); await con.setRequestInterception(true);
  con.on('request', async r => { const u = r.url(); if (!u.includes('/upload/api/')) return r.continue();
    const res = await new Promise(ok => { const q = http.request(U.replace(/\/$/, '') + '/api/up/' + u.split('/upload/api/')[1], { method: r.method(), headers: { 'content-type': 'application/json', cookie: 'noauth=1' } }, rs => { let dd = ''; rs.on('data', x => dd += x); rs.on('end', () => ok({ status: rs.statusCode, body: dd })); }); q.on('error', () => ok({ status: 0, body: '' })); if (r.postData()) q.write(r.postData()); q.end(); });
    return r.respond({ status: res.status, contentType: 'application/json', body: res.body }); });
  con.on('pageerror', e => errs.push('link page: ' + e.message));
  await con.evaluateOnNewDocument(() => { Object.defineProperty(navigator, 'language', { get: () => 'nb-NO' }); });
  await con.goto(SITE + 'upload/' + link.slice(link.indexOf('#')));
  check(await until(con, () => !!document.querySelector('.u-ao') && /Lekkasje fra ventil/.test(document.querySelector('.u-ao').textContent) && /U1-03 Fyrrom/.test(document.querySelector('.u-ao').textContent), 10000), 'the link opens the work order: what, where and by when');
  check(await con.evaluate(() => document.documentElement.scrollWidth <= 393), 'the link page fits a phone');
  await con.evaluate(() => document.querySelector('[data-ao="acc"]').click());
  check(await until(con, () => /Akseptert/.test(document.querySelector('.u-ao').textContent) && !!document.getElementById('aoCost')), 'accepting shows «Meld utført» with the cost');
  if (process.env.SHOT) await con.screenshot({ path: '/tmp/two-link.png', fullPage: true });
  const img = path.join(tmp, 'Testbilde etter.png'); fs.writeFileSync(img, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
  await con.type('#who', 'Testrør AS'); await (await con.$('#pick')).uploadFile(img); await sl(300); await con.click('#send');
  check(await until(con, () => /1 fil ble sendt/.test(document.getElementById('done').textContent), 10000), 'a photo goes with the files on the same page');
  await con.evaluate(() => { document.getElementById('aoCost').value = '8900'; document.getElementById('aoNote').value = 'Byttet pakning'; document.querySelector('[data-ao="done"]').click(); });
  check(await until(con, () => /Meldt utført/.test(document.querySelector('.u-ao').textContent)), 'the contractor reports it done with the cost');

  /* ---------- back in Team: the answer, the check, the approval ---------- */
  await own.evaluate(() => document.querySelector('#fdRoot [data-fdao]').click());
  await until(own, () => !!document.querySelector('.t-sheet [data-fd="aopoll"]'));
  await own.evaluate(() => document.querySelector('.t-sheet [data-fd="aopoll"]').click());
  check(await until(own, () => { const s = document.querySelector('.t-sheet'); return s && /Utført – kontroller/.test(s.textContent) && /Testbilde etter\.png/.test(s.textContent) && /8 900 kr/.test(s.textContent.replace(/ /g, ' ')); }, 15000), 'Team sees it done, with the photo and the cost');
  await shot(own, 'aosheet');
  await own.evaluate(async () => { await window.__teamDoc('dctl', { id: 'pjwko0001', name: 'Testprosjekt rør', bid: '7201', made: new Date().toISOString(), lines: [] }); });
  await own.evaluate(() => document.querySelector('.t-sheet [data-fd="aook"]').click());
  check(await until(own, () => { const f = document.querySelector('form[data-fdform="aook"]'); return f && [...f.pid.options].some(o => o.value === 'pjwko0001'); }, 15000), 'approving asks whether the files go into the building’s Documentation project');
  await own.evaluate(() => { const f = document.querySelector('form[data-fdform="aook"]'); f.pid.value = 'pjwko0001'; f.querySelector('[type=submit]').click(); });
  check(await until(own, () => { const s = document.querySelector('.t-sheet'); return s && /Kontrollert/.test(s.querySelector('.fd-aoh').textContent) && /I Dokumentasjon/.test(s.textContent); }, 15000), 'approving closes it and the photo is in Documentation');
  check(await own.evaluate(() => Object.values(window.__team.recs).some(r => r.k === 'file' && r.d && r.d.pid === 'pjwko0001' && /Testbilde/.test(r.d.name))), 'the project has the photo as its own file');
  check(await own.evaluate(() => { const a = Object.values(window.__team.recs).find(r => r.k === 'action' && r.d && r.d.avv); return !!a && a.d.done && a.d.avv.cost === 8900; }), 'the deviation is closed with the actual cost');
  await own.evaluate(() => document.querySelector('.t-sheet [data-act=close]').click());
  await con.reload(); check(await until(con, () => /Godkjent av teamet/.test((document.querySelector('.u-ao') || {}).textContent || ''), 10000), 'the contractor sees that it was approved');

  /* ---------- Forvaltning › Lovpålagt and Kostnader per år ---------- */
  await own.evaluate(() => { location.hash = '#fo=lov'; });
  check(await until(own, () => !!document.querySelector('#fdRoot .fd-lov'), 15000), 'Forvaltning › Lovpålagt shows every building against the checks');
  await shot(own, 'lov');
  check(await own.evaluate(() => { const c = document.querySelector('#fdRoot .fd-lov [data-t="slukk"]'), m = document.querySelector('#fdRoot .fd-lov [data-t="brann"]'), l = document.querySelector('#fdRoot .fd-lov [data-t="lek"]'), h = document.querySelector('#fdRoot .fd-lov [data-t="heis"]'); return c && c.classList.contains('bad') && m && /\?/.test(m.textContent) && l && /\?/.test(l.textContent) && h && /–/.test(h.textContent); }), 'an overdue check is red, what the law asks but is not set up asks (a school needs a playground check), a lift check is not needed without a lift');
  check(await own.evaluate(() => document.querySelector('#fdRoot .fd-lov [data-t="el"]').classList.contains('ok')), 'a check without a type counts for the law type its name says («El-kontroll» → Elektrisk anlegg)');
  await own.evaluate(() => document.querySelector('#fdRoot .fd-lov [data-t="brann"]').click());
  check(await until(own, () => { const f = document.querySelector('form[data-fdform="et"]'); return f && /Brannalarm/.test(f.n.value); }), 'a missing square sets the check up, already filled from the type');
  await own.evaluate(() => document.querySelector('.t-sheet [data-act=close]').click());
  await own.evaluate(() => { location.hash = '#fo=kost'; });
  check(await until(own, () => { const t = ((document.querySelector('#fdRoot .fd-kost') || {}).textContent || '').replace(/ /g, ' '); return /8 900 kr/.test(t); }, 15000), 'Kostnader per år counts the approved work order once (not again through the deviation)');
  await shot(own, 'kost');

  /* ---------- Drift › Energi ---------- */
  await own.evaluate(BLD => { location.hash = '#drift=en'; }, BLD);
  await until(own, () => !!document.querySelector('#fdRoot [data-fd="ennew"]'), 15000);
  await own.evaluate(() => document.querySelector('#fdRoot [data-fd="ennew"]').click());
  await until(own, () => !!document.querySelector('form[data-fdform="en"]'));
  await own.evaluate(() => { const f = document.querySelector('form[data-fdform="en"]'); f.k.value = '24000'; f.querySelector('[type=submit]').click(); });
  check(await until(own, () => !!document.querySelector('#fdRoot .fd-enc') && /24 000 kWh/.test(document.querySelector('#fdRoot .fd-enl').textContent.replace(/ /g, ' '))), 'a reading shows in the chart and the month list');
  check(await own.evaluate(() => /normtall for typen: 150/.test(document.querySelector('#fdRoot .fd-tiles').textContent)), 'the norm comes from the building type (example figure)');
  await shot(own, 'energi');

  /* ---------- a component's condition over time ---------- */
  await own.evaluate(BLD => { location.hash = '#drift=an&b=' + BLD; }, BLD);
  await until(own, () => !!document.querySelector('#fdRoot [data-fdan2]'), 15000);
  await own.evaluate(() => document.querySelector('#fdRoot [data-fdan2]').click());
  check(await until(own, () => document.querySelectorAll('.t-sheet .fd-tgb').length === 2 && /Ble dårligere/.test(document.querySelector('.t-sheet').textContent)), 'the component shows its condition from both inspections and that it got worse');
  await shot(own, 'tg');
  check(await own.evaluate(() => !!document.querySelector('.t-sheet [data-fd="aofrom"][data-src="an"]')), 'a component can get a work order too');
  await own.evaluate(() => document.querySelector('.t-sheet [data-act=close]').click());

  /* ---------- «Min dag» ---------- */
  await own.evaluate(() => { location.hash = '#overview'; });
  check(await until(own, () => { const d = document.querySelector('.fd-day'); return d && /Min dag/.test(d.textContent) && /Slokkeutstyr/.test(d.textContent); }, 15000), 'Oversikt shows «Min dag» with the overdue check');
  await shot(own, 'minday');
  await own.evaluate(() => [...document.querySelectorAll('.fd-day [data-fd="day"]')].find(x => /Slokkeutstyr/.test(x.textContent)).click());
  check(await until(own, () => /drift/.test(location.hash) && !!document.querySelector('.t-sheet [data-fd="done"]')), 'a line opens the check where it is marked done');

  /* ---------- phone ---------- */
  await own.evaluate(() => { const c = document.querySelector('.t-sheet [data-act=close]'); if (c) c.click(); });
  await own.setViewport({ width: 393, height: 852 });
  for (const h of ['#drift=ao', '#fo=lov', '#fo=kost', '#drift=en']) { await own.evaluate(h => { location.hash = h; }, h); await sl(700); check(await own.evaluate(() => document.documentElement.scrollWidth <= 393), 'no sideways scroll on a phone: ' + h); }
  await own.evaluate(() => document.querySelector('[data-act=settings]').click()); await sl(500);
  check(await own.evaluate(() => { const n = document.querySelector('.t-setnav .t-settabs'); const sh = document.querySelector('.t-sheet-set'); return n && getComputedStyle(n).flexDirection === 'row' && document.documentElement.scrollWidth <= 393 && sh.scrollWidth <= sh.clientWidth + 1 && sh.getBoundingClientRect().left >= 0; }), 'on a phone the Settings parts are a row of chips, and the sheet itself never scrolls sideways');
  await shot(own, 'set-phone');
  check(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); done();
})().catch(e => { console.error(e); process.exit(1); });
