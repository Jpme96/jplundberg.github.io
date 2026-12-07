/* The invite chooses what the person gets (JP 2026-12-02 12:15; as a grid since 2026-12-07): a template, a level per area and tab,
   and all projects or only chosen ones; kept with the invite, shown on the request and put in place when approved. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const http = require('http');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 700, U = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(U.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(120); } return false; }
const shot = async (pg, n) => { if (process.env.SHOT) await pg.screenshot({ path: '/tmp/tinv-' + n + '.png', fullPage: false }); };
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const errs = [];
  async function person(email, W = 430) {
    const ctx = await b.createBrowserContext(), p = await ctx.newPage();
    await p.setViewport({ width: W, height: 900, isMobile: false, hasTouch: true });
    await p.setCookie({ name: 'who', value: encodeURIComponent(email), domain: 'localhost', path: '/' });
    p.on('pageerror', e => errs.push(email + ': ' + e.message));
    await p.evaluateOnNewDocument(() => { localStorage.setItem('team.lang', 'en'); });
    p.ctx = ctx; return p;
  }
  const accGet = p => p.evaluate(() => fetch('/api/access', { headers: { 'x-team': '1' } }).then(r => r.json()));
  const own = await person('owner@x.no');
  await own.goto(U); await own.waitForSelector('form[data-form=setup]');
  await own.type('input[name=name]', 'Owner'); await own.type('input[name=pass]', 'owner-pass-1'); await own.type('input[name=pass2]', 'owner-pass-1');
  await own.click('button[type=submit]'); await until(own, () => !!document.querySelector('.t-tabs'), 20000);
  /* a short page doesn't scroll or bounce (JP 2026-12-02 15:07) */
  await own.evaluate(() => { location.hash = '#meetings'; }); await sl(700);
  check(await own.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1 && getComputedStyle(document.documentElement).overscrollBehaviorY === 'none' && /dvh|px/.test(getComputedStyle(document.body).minHeight + ' ' + (document.body.style.minHeight || 'px'))), 'a short page is no taller than the screen and does not rubber-band');
  /* the team has a work role, and two projects (made-up records on this device only – the list reads them) */
  await own.evaluate(() => fetch('/api/access', { method: 'POST', headers: { 'x-team': '1', 'content-type': 'application/json' }, body: JSON.stringify({ wr: { r: [{ id: 'fdv1', n: 'FDV team', lv: { insp: 'none', docs: 'approve' } }], p: {} } }) }));
  await own.reload(); await until(own, () => !!document.querySelector('.t-tabs') && (window.__team.acc.wr.r || []).length === 1, 20000);
  const G = await own.evaluate(() => { const S = window.__team; S.recs.dcpa1 = { k: 'dcp', d: { key: 'dckrav', p: { id: 'krava1', name: 'Madeupgata 5' } } }; S.recs.dcpb1 = { k: 'dcp', d: { key: 'dckrav', p: { id: 'kravb1', name: 'Eksempelveien 12' } } }; return null; });
  async function openInvite() { await own.evaluate(() => { const c = document.querySelector('.t-sheet [data-act=close]'); if (c) c.click(); }); await sl(300); await own.evaluate(() => { location.hash = '#overview'; }); await sl(200); await own.evaluate(() => { location.hash = '#team'; }); await until(own, () => !!document.querySelector('[data-act=invite]')); await own.evaluate(() => document.querySelector('[data-act=invite]').click()); await until(own, () => !!document.querySelector('.t-invbody')); }
  const setSel = (sel, v) => own.evaluate((s, v) => { const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, sel, v);
  const sum = () => own.evaluate(() => document.querySelector('.t-invsum').innerText.replace(/\s+/g, ' '));
  async function join(link, email, name) {
    const p = await person(email); await p.goto(link.replace(/^https?:\/\/[^/]+\//, U)); await p.waitForSelector('form[data-form=join]');
    await p.type('input[name=name]', name); await p.type('input[name=pass]', name.toLowerCase() + '-pass-1'); await p.type('input[name=pass2]', name.toLowerCase() + '-pass-1'); await p.click('button[type=submit]');
    await until(p, () => !!document.getElementById('checkCode'), 15000); return p;
  }
  async function makeLink() { await own.click('form[data-form=invite] button[type=submit]'); await own.waitForSelector('#invLink'); return own.$eval('#invLink', e => e.value); }

  /* 1 – Kari: the team's work role FDV team, as a template */
  await openInvite();
  check(await own.evaluate(() => { const f = document.querySelector('form[data-form=invite]'), i = f.querySelector('input[name=label]'); return i.getBoundingClientRect().width >= f.getBoundingClientRect().width - 2; }), 'the fields fill the sheet');
  check(await own.evaluate(() => document.querySelector('select[name=ttl]').value === '1d'), 'the link lasts 1 day by default');
  check(await own.evaluate(() => document.querySelectorAll('.t-invbody .t-gar').length === 7), 'the grid has a row per area in the menu (Utvikling too, 2026-12-07)');
  check(await own.evaluate(() => { const on = a => (document.querySelector('.t-invbody [data-gl="' + a + '"][aria-pressed="true"]') || {}).dataset || {}; return on('meet').glv === 'edit' && on('drift').glv === 'read' && on('docs').glv === 'edit'; }), 'a new invite starts as a new member always did: Edit, Drift Se');
  await own.type('input[name=label]', 'Kari');
  await setSel('select[data-invtp]', 'fdv1');
  check(await until(own, () => { const on = a => (document.querySelector('.t-invbody [data-gl="' + a + '"][aria-pressed="true"]') || {}).dataset || {}; return on('vh.insp').glv === 'none' && on('docs').glv === 'approve'; }), 'the template fills in the grid');
  check(/FDV team/.test(await sum()) && /All projects/.test(await sum()) && !/Maintenance/.test(await own.evaluate(() => document.querySelector('.t-invsum .t-gmenu-row').innerText)), 'the summary shows the template and their menu – no Maintenance ' + await sum());
  check(/Kari approves in Documentation/.test(await own.evaluate(() => document.querySelector('.t-invbody .t-gsum').innerText)), 'and says it in one line');
  await shot(own, 'form');
  const l1 = await makeLink();
  check(await own.evaluate(() => /When you approve, Kari gets/i.test(document.querySelector('.t-sheet').innerText)), 'the link sheet repeats what they get');
  const kari = await join(l1, 'kari@y.no', 'Kari');

  /* 2 – Ola: no Maintenance, by one tap in the grid */
  await openInvite(); await own.type('input[name=label]', 'Ola');
  await own.evaluate(() => document.querySelector('.t-invbody [data-gl="vh"][data-glv="none"]').click());
  check(await until(own, () => /Own grid/.test(document.querySelector('.t-invsum').innerText) && !/Maintenance/.test(document.querySelector('.t-invsum .t-gmenu-row').innerText)), 'a tap in the grid takes Maintenance away');
  const l2 = await makeLink(); const ola = await join(l2, 'ola@y.no', 'Ola');

  /* 3 – Per: only one chosen project */
  await openInvite(); await own.type('input[name=label]', 'Per');
  await own.evaluate(() => document.querySelector('.t-invbody [data-glim="1"]').click());
  check(await until(own, () => document.querySelectorAll('.t-invbody [data-gpl]').length === 2), '“Only chosen” lists the projects');
  await own.evaluate(() => { [...document.querySelectorAll('.t-invbody [data-gpl]')].find(x => /Madeupgata/.test(x.textContent)).click(); });
  check(await until(own, () => /1 project/.test(document.querySelector('.t-invsum').innerText)), 'choosing a project counts it');
  await shot(own, 'some');
  const gA = await own.evaluate(() => document.querySelector('.t-invbody [data-gpl][aria-pressed="true"]').dataset.gpl);
  const l3 = await makeLink(); const per = await join(l3, 'per@y.no', 'Per');

  /* 4 – Mahmut: Befaringer and nothing else (JP 2026-12-07 20:52 «mahmut needs to see befaringer, but not the rest») */
  await openInvite(); await own.type('input[name=label]', 'Mahmut');
  await own.evaluate(() => { for (const a of ['meet', 'act', 'fo', 'drift', 'vh', 'ut', 'docs']) document.querySelector('.t-invbody [data-gl="' + a + '"][data-glv="none"]').click(); });
  await own.evaluate(() => document.querySelector('.t-invbody [data-gx="vh"]').click());
  await until(own, () => !!document.querySelector('.t-invbody [data-gl="vh.insp"]')); await own.evaluate(() => document.querySelector('.t-invbody [data-gl="vh.insp"][data-glv="edit"]').click());
  check(await until(own, () => /Mahmut can edit Inspections\. Nothing else/.test(document.querySelector('.t-invbody .t-gsum').innerText) && /Maintenance\s*only Inspections/.test(document.querySelector('.t-invsum .t-gmenu-row').innerText)), 'Befaringer only: the line and the menu say so ' + await own.evaluate(() => document.querySelector('.t-invbody .t-gsum').innerText));
  await shot(own, 'mahmut');
  const l4 = await makeLink(); const mah = await join(l4, 'mahmut@y.no', 'Mahmut');

  /* the requests show what was chosen; approving puts it in place */
  await own.goto(U + '#overview'); await own.reload(); await until(own, () => !!document.querySelector('.t-tabs'), 20000); await own.goto(U + '#req'); check(await until(own, () => document.querySelectorAll('[data-act=rqok]').length === 4, 20000), 'four requests wait');
  check(await own.evaluate(() => { const r = [...document.querySelectorAll('.t-rq')]; const k = r.find(x => /Kari/.test(x.innerText)), p = r.find(x => /Per/.test(x.innerText)); return /FDV team – Approves in Documentation/.test(k.innerText) && /only chosen projects/.test(p.innerText); }), 'the requests say what they get');
  await shot(own, 'req');
  for (const nm of ['Kari', 'Ola', 'Per', 'Mahmut']) { await own.evaluate(n => [...document.querySelectorAll('.t-rq')].find(x => x.innerText.indexOf(n) >= 0).querySelector('[data-act=rqok]').click(), nm); await until(own, n => ![...document.querySelectorAll('.t-rq')].some(x => x.innerText.indexOf(n) >= 0), 15000, nm); }
  const A = await accGet(own), gk = A.gr['kari@y.no'], go = A.gr['ola@y.no'], gp = A.gr['per@y.no'];
  check(gk && gk.n === 'FDV team' && gk.a.docs === 'approve' && gk.a.vh === 'none', 'Kari has the grid from FDV team ' + JSON.stringify(gk));
  check(go && go.a.vh === 'none' && go.a.meet === 'edit', 'Ola has the grid without Maintenance ' + JSON.stringify(go));
  check(gp && gp.lim === 1 && gp.pl.join() === gA && gp.a.docs === 'edit', 'Per sees only the chosen project ' + JSON.stringify(gp));
  check(await until(ola, () => !!document.querySelector('.t-tabs') && !document.querySelector('[data-go="insp"], [data-go="lcc"]') && !!document.querySelector('[data-go="meetings"]'), 20000), 'Ola\'s menu has no Maintenance');
  check(await until(kari, () => !!document.querySelector('.t-tabs') && !document.querySelector('[data-go="insp"], [data-go="lcc"]'), 20000), 'nor Kari\'s (FDV team)');
  check(await until(mah, () => !!document.querySelector('.t-tabs') && !!document.querySelector('.t-tabs [data-go="insp"]') && !document.querySelector('.t-tabs [data-go="meetings"], .t-tabs [data-go="actions"], .t-tabs [data-go="docs"], .t-tabs [data-go="drift"], .t-tabs [data-go="fo"]'), 20000), 'Mahmut\'s menu: Overview and Maintenance (Befaringer) – nothing else ' + await mah.evaluate(() => [...document.querySelectorAll('.t-tabs [data-go]')].map(b => b.dataset.go).join()));
  await mah.evaluate(() => { location.hash = '#insp'; });
  check(await until(mah, () => !!document.querySelector('[data-iquick], [data-inew], .t-ipage') && !document.querySelector('.t-ptabs a[href="#lcc"]'), 20000), 'he opens Befaringer, with no Maintenance plan tab');
  /* closing the invite goes back to Settings → Members, not to the page behind (checked 2026-12-02) */
  await openInvite(); await own.evaluate(() => document.querySelector('.t-sheet [data-act=close]').click());
  check(await until(own, () => !!document.querySelector('.t-settabs') && !document.querySelector('.t-invbody')), 'closing the invite goes back to Settings');
  /* Roller on a PC: the people, then Mahmut's grid and his menu */
  await own.setViewport({ width: 1440, height: 900 }); await own.evaluate(() => { const c = document.querySelector('.t-sheet [data-act=close]'); if (c) c.click(); }); await sl(300);
  await own.evaluate(() => { location.hash = '#team'; }); await until(own, () => !!document.querySelector('[data-settab=roles]')); await own.evaluate(() => document.querySelector('[data-settab=roles]').click());
  check(await until(own, () => [...document.querySelectorAll('[data-act=accp]')].some(b => /Mahmut/.test(b.textContent) && /Can edit Inspections/.test(b.textContent))), 'Roller lists Mahmut with one line of what he has'); await shot(own, 'roles-list');
  await own.evaluate(() => [...document.querySelectorAll('[data-act=accp]')].find(b => /Mahmut/.test(b.textContent)).click());
  check(await until(own, () => !!document.querySelector('[data-gk="p:mahmut@y.no"] [data-gl="vh.insp"][data-glv="edit"][aria-pressed="true"]') && /Inspections/.test(document.querySelector('.t-gmenu').innerText)), 'his grid opens on Maintenance with Inspections on Edit'); await shot(own, 'roles-person');
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); done();
})().catch(e => { check(false, 'crashed: ' + (e && e.stack || e)); done(); });
