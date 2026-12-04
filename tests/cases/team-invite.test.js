/* The invite chooses what the person gets (JP 2026-12-02 12:15, preview approved): access role, work role, the menu – a change there makes their own
   work role – and the whole team or only chosen projects; kept with the invite, shown on the request and put in place when approved. Made-up data only. */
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

  /* 1 – Kari: Can edit with the work role FDV team */
  await openInvite();
  check(await own.evaluate(() => { const f = document.querySelector('form[data-form=invite]'), i = f.querySelector('input[name=label]'); return i.getBoundingClientRect().width >= f.getBoundingClientRect().width - 2; }), 'the fields fill the sheet');
  check(await own.evaluate(() => document.querySelector('select[name=ttl]').value === '1d'), 'the link lasts 1 day by default');
  check(await own.evaluate(() => document.querySelectorAll('[data-invar]').length === 6), 'the menu has a row per area (Drift and Forvaltning too, 2026-12-04)');
  await own.type('input[name=label]', 'Kari');
  await setSel('select[data-invwr]', 'fdv1');
  check(await until(own, () => document.querySelector('[data-invar="insp"]').value === 'none' && document.querySelector('[data-invar="docs"]').value === 'approve'), 'the work role fills in the menu');
  check(/Can edit FDV team The whole team/.test(await sum()) && await own.evaluate(() => /Inspections/.test(document.querySelector('.t-invsum .t-vchip.no').textContent)), 'the summary shows role, work role and Inspections crossed out ' + await sum());
  await own.type('input[name=label]', ''); await shot(own, 'form');
  const l1 = await makeLink();
  check(await own.evaluate(() => /When you approve, Kari gets/i.test(document.querySelector('.t-sheet').innerText)), 'the link sheet repeats what they get');
  const kari = await join(l1, 'kari@y.no', 'Kari');

  /* 2 – Ola: their own menu – Inspections off */
  await openInvite(); await own.type('input[name=label]', 'Ola');
  await setSel('select[data-invar="insp"]', 'none');
  check(await until(own, () => document.querySelector('select[data-invwr]').value === '__own'), 'changing a menu row makes their own work role');
  const l2 = await makeLink(); const ola = await join(l2, 'ola@y.no', 'Ola');

  /* 3 – Per: only one chosen project */
  await openInvite(); await own.type('input[name=label]', 'Per');
  await own.evaluate(() => document.querySelector('[data-invsc="some"]').click());
  check(await until(own, () => document.querySelectorAll('[data-invp]').length === 2 && !document.querySelector('[data-invar]')), '“Only chosen projects” lists the projects instead of the menu');
  await own.evaluate(() => { const c = [...document.querySelectorAll('[data-invp]')].find(x => /Madeupgata/.test(x.closest('label').textContent)); c.click(); });
  check(await until(own, () => /1 project/.test(document.querySelector('.t-invsum').innerText)), 'ticking a project counts it');
  await shot(own, 'some');
  const gA = await own.evaluate(() => Object.keys(document.querySelector('[data-invp]:checked') ? { [document.querySelector('[data-invp]:checked').dataset.invp]: 1 } : {})[0]);
  const l3 = await makeLink(); const per = await join(l3, 'per@y.no', 'Per');

  /* the requests show what was chosen; approving puts it in place */
  await own.goto(U + '#overview'); await own.reload(); await until(own, () => !!document.querySelector('.t-tabs'), 20000); await own.goto(U + '#req'); check(await until(own, () => document.querySelectorAll('[data-act=rqok]').length === 3, 20000), 'three requests wait');
  if (process.env.DBG) console.log(await own.evaluate(() => [...document.querySelectorAll('.t-rq')].map(x => x.innerText.slice(0, 200))));
  check(await own.evaluate(() => { const r = [...document.querySelectorAll('.t-rq')]; const k = r.find(x => /Kari/.test(x.innerText)), p = r.find(x => /Per/.test(x.innerText)); return k.querySelector('select[data-rqwr]').value === 'fdv1' && /only 1 project/.test(p.innerText); }), 'the requests show the work role (changeable) and the projects');
  await shot(own, 'req');
  for (const nm of ['Kari', 'Ola', 'Per']) { await own.evaluate(n => [...document.querySelectorAll('.t-rq')].find(x => x.innerText.indexOf(n) >= 0).querySelector('[data-act=rqok]').click(), nm); await until(own, n => ![...document.querySelectorAll('.t-rq')].some(x => x.innerText.indexOf(n) >= 0), 15000, nm); }
  const A = await accGet(own);
  check(A.wr.p['kari@y.no'] === 'fdv1', 'Kari has the work role FDV team');
  check(A.wr.p['ola@y.no'] && A.wr.p['ola@y.no'].lv && A.wr.p['ola@y.no'].lv.insp === 'none', 'Ola has their own role without Inspections ' + JSON.stringify(A.wr.p['ola@y.no']));
  check(A.tr['per@y.no'] === 'none' && A.pp['per@y.no'] && A.pp['per@y.no'][gA] === 'edit' && Object.keys(A.pp['per@y.no']).length === 1, 'Per sees only the chosen project, with Can edit ' + JSON.stringify([A.tr['per@y.no'], A.pp['per@y.no']]));
  check(await until(ola, () => !!document.querySelector('.t-tabs') && !document.querySelector('[data-go="insp"]') && !!document.querySelector('[data-go="meetings"]'), 20000), 'Ola\'s menu has no Inspections');
  check(await until(kari, () => !!document.querySelector('.t-tabs') && !document.querySelector('[data-go="insp"]'), 20000), 'nor Kari\'s (FDV team)');
  /* closing the invite goes back to Settings → Members, not to the page behind (checked 2026-12-02) */
  await openInvite(); await own.evaluate(() => document.querySelector('.t-sheet [data-act=close]').click());
  check(await until(own, () => !!document.querySelector('.t-settabs') && !document.querySelector('.t-invbody')), 'closing the invite goes back to Settings');
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); done();
})().catch(e => { check(false, 'crashed: ' + (e && e.stack || e)); done(); });
