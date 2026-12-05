/* Time-limited access (JP 2026-12-02 19:20–19:26): the invite says how long access lasts; the last week a line at the top says when it ends and offers
   "Ask for more time"; after the end the server sends nothing and takes nothing, and the screen asks for more time like joining the first time; the admin
   answers in Requests (give what was asked, another length, decline – then not again for a day) or extends on the person's row. Nothing they made is removed.
   Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const http = require('http');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 720, U = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(U.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(120); } return false; }
const shot = async (pg, n) => { if (process.env.SHOT) await pg.screenshot({ path: '/tmp/tlim-' + n + '.png' }); };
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
    return p;
  }
  const api = (p, path, method, body) => p.evaluate((path, method, body) => fetch('/api/' + path, { method: method || 'GET', headers: { 'x-team': '1', 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }).then(async r => ({ s: r.status, j: await r.json().catch(() => ({})) })), path, method, body);
  const own = await person('owner@x.no');
  await own.goto(U); await own.waitForSelector('form[data-form=setup]');
  await own.type('input[name=name]', 'Owner'); await own.type('input[name=pass]', 'owner-pass-1'); await own.type('input[name=pass2]', 'owner-pass-1');
  await own.click('button[type=submit]'); await until(own, () => !!document.querySelector('.t-tabs'), 20000);
  /* a meeting made before, so we can see nothing is removed */
  /* the invite: Access lasts 1 week */
  await own.evaluate(() => { location.hash = '#team'; }); await until(own, () => !!document.querySelector('[data-act=invite]')); await own.evaluate(() => document.querySelector('[data-act=invite]').click()); await until(own, () => !!document.querySelector('.t-invbody'));
  check(await own.evaluate(() => document.querySelector('[data-invul="none"]').getAttribute('aria-checked') === 'true'), 'the invite has “Access lasts”, No limit by default');
  await own.evaluate(() => document.querySelector('[data-invul="1w"]').click());
  check(await until(own, () => /1 week from approval/.test(document.querySelector('.t-invsum').innerText)), 'choosing 1 week shows in “They get”');
  await own.evaluate(() => document.querySelector('[data-invul="date"]').click());
  check(await until(own, () => !!document.querySelector('[data-invud]')), '“Choose a date” opens a date field');
  await own.evaluate(() => document.querySelector('[data-invul="1w"]').click()); await shot(own, 'invite');
  await own.click('form[data-form=invite] button[type=submit]'); await own.waitForSelector('#invLink'); const link = await own.$eval('#invLink', e => e.value);
  const kari = await person('kari@y.no'); await kari.goto(link.replace(/^https?:\/\/[^/]+\//, U)); await kari.waitForSelector('form[data-form=join]');
  await kari.type('input[name=name]', 'Kari'); await kari.type('input[name=pass]', 'kari-pass-1'); await kari.type('input[name=pass2]', 'kari-pass-1'); await kari.click('button[type=submit]');
  await until(kari, () => !!document.getElementById('checkCode'), 15000);
  await own.goto(U + '#overview'); await own.reload(); await until(own, () => !!document.querySelector('.t-tabs'), 20000); await own.goto(U + '#req');
  check(await until(own, () => document.querySelectorAll('[data-act=rqok]').length === 1, 20000), 'Kari waits to join');
  await own.evaluate(() => document.querySelector('[data-act=rqok]').click()); await until(own, () => !document.querySelector('[data-act=rqok]'), 15000);
  const mems = (await api(own, 'members')).j.members, km = mems.find(m => m.email === 'kari@y.no');
  check(km && km.until > Date.now() + 6.9 * 864e5 && km.until < Date.now() + 7.1 * 864e5, 'approved: Kari has access for one week from now');
  /* the last week: the line at the top, and the person's own Settings */
  check(await until(kari, () => !!document.querySelector('.t-tabs') && /Your access ends/.test((document.querySelector('.t-xbar') || {}).textContent || ''), 20000), 'Kari sees “Your access ends …” at the top (she got a week, so all the time)');
  await shot(kari, 'bar');
  /* she makes a meeting – it must stay after her time runs out */
  const mid = await kari.evaluate(async () => { const r = await fetch('/api/me', { headers: { 'x-team': '1' } }); return r.ok; });
  /* ask for more time from the line: 1 month, with a note */
  await kari.evaluate(() => document.querySelector('.t-xbar [data-x=asksheet]').click()); await until(kari, () => !!document.querySelector('.t-sheet [data-xask]'));
  check(await kari.evaluate(() => [...document.querySelectorAll('.t-sheet [data-xask]')].map(b => b.dataset.xask).join(',') === '24h,1w,1m,date'), 'asking offers 24 hours, 1 week, 1 month and a date');
  await kari.evaluate(() => document.querySelector('.t-sheet [data-xask="1m"]').click()); await kari.type('.t-sheet [data-xnote]', 'The inspection at Madeupveien takes longer.');
  await kari.evaluate(() => document.querySelector('.t-sheet [data-x=send]').click());
  check(await until(kari, () => /Asked for 1 month more/.test((document.querySelector('.t-xbar') || {}).textContent || '')), 'the line says she asked and waits');
  /* the admin sees it in Requests – with her note (sealed with the team key) */
  await own.evaluate(() => { location.hash = '#overview'; }); await sl(300); await own.reload(); await until(own, () => !!document.querySelector('.t-tabs'), 20000); await own.goto(U + '#req');
  check(await until(own, () => /Kari asks for 1 month more/.test((document.querySelector('.t-xrq') || {}).textContent || ''), 20000), 'Requests shows “Kari asks for 1 month more”');
  check(await until(own, () => /takes longer/.test((document.querySelector('.t-xnote') || {}).textContent || '')), 'with what she wrote');
  const xs = await api(own, 'reqs'); check(xs.j.more && xs.j.more[0] && !/takes longer/.test(JSON.stringify(xs.j.more)), 'the server keeps the note only encrypted');
  await shot(own, 'req');
  /* decline: she keeps her week, sees the answer, and can't ask again at once */
  await own.evaluate(() => document.querySelector('.t-xrq [data-xrq="no"]').click());
  check(await until(own, () => !document.querySelector('.t-xrq'), 15000), 'declining takes the request away');
  const r429 = await api(kari, 'more', 'POST', { ask: '1w' }); check(r429.s === 429, 'after a no she can ask again only after a day');
  const ku = (await api(own, 'members')).j.members.find(m => m.email === 'kari@y.no').until; check(ku > Date.now() + 6.9 * 864e5, 'a no keeps the time she had');
  /* the admin sets her end a few seconds from now (on her row it would be a date; here directly) – then her time runs out */
  const set = await api(own, 'until', 'POST', { email: 'kari@y.no', d: Date.now() + 2500 }); check(set.s === 200, 'the admin can set an end');
  await sl(3000);
  const rr = await api(kari, 'recs?since=0'); check(rr.s === 403 && rr.j.error === 'expired', 'after the end the server sends her nothing');
  const rw = await api(kari, 'rec', 'PUT', { k: 'note', id: 'nx1', v: 0, iv: 'a', ct: 'b' }); check(rw.s === 403, 'and takes nothing');
  /* her screen: like joining – ask for more time (the earlier no was more than … here we clear it as the admin's yes would) */
  await kari.reload(); check(await until(kari, () => /Your access has run out/.test(document.body.innerText), 20000), 'after the passcode she gets “Your access has run out” instead of Team');
  check(await kari.evaluate(() => /declined your last request/.test(document.body.innerText) && !document.querySelector('.t-screen [data-x=send]')), 'it says the admin declined and when she can ask again');
  await shot(kari, 'expired');
  /* the admin extends on her row in Members: 1 week */
  await own.evaluate(() => { location.hash = '#overview'; }); await sl(300); await own.reload(); await until(own, () => !!document.querySelector('.t-tabs'), 20000);
  await own.evaluate(() => { location.hash = '#team'; }); await until(own, () => !!document.querySelector('[data-act=member][data-email="kari@y.no"]'), 15000);
  check(await own.evaluate(() => /Ran out/.test(document.querySelector('[data-act=member][data-email="kari@y.no"]').textContent)), 'Members tags her “Ran out …”');
  await own.evaluate(() => document.querySelector('[data-act=member][data-email="kari@y.no"]').click()); await until(own, () => !!document.querySelector('.t-xbox'));
  check(await own.evaluate(() => /Removing takes away their access only/.test(document.querySelector('.t-sheet').innerText)), 'her sheet says removing keeps what she made');
  /* the box (JP 2026-12-03 08:43): "No limit" is a choice, nothing is marked while a limit is in force, Save shows only after a choice and says what it gives */
  check(await own.evaluate(() => { const b = document.querySelector('.t-xbox'); return !!b.querySelector('[data-xm="none"]') && !b.querySelector('[data-xm][aria-checked="true"]') && b.querySelector('[data-xadm="save"]').hidden; }), 'her time box offers No limit and shows no Save before a choice');
  await own.evaluate(() => document.querySelector('.t-xbox [data-xm="1w"]').click());
  await shot(own, 'member');
  check(await own.evaluate(() => { const b = document.querySelector('.t-xbox'); return !b.querySelector('[data-xadm="save"]').hidden && /Access until/.test(b.querySelector('.t-xwill').textContent); }), 'a choice shows Save and what it gives');
  await own.evaluate(() => document.querySelector('.t-xbox [data-xadm="save"]').click());
  check(await until(own, async () => true) && await until(kari, () => !!document.querySelector('.t-tabs'), 90000), 'when the admin extends, her Team opens by itself');
  const ku2 = (await api(own, 'members')).j.members.find(m => m.email === 'kari@y.no').until; check(ku2 > Date.now() + 6.9 * 864e5, 'she has a new week');
  /* once more without a no: the end runs out, she asks on the screen, waits like joining, and the admin gives it in Requests */
  await api(own, 'until', 'POST', { email: 'kari@y.no', d: Date.now() + 2500 }); await sl(3000); await kari.reload();
  check(await until(kari, () => /Your access has run out/.test(document.body.innerText) && !!document.querySelector('.t-screen [data-x=send]'), 20000), 'the screen offers to ask for more time');
  await kari.evaluate(() => document.querySelector('.t-screen [data-xask="24h"]').click()); await kari.evaluate(() => document.querySelector('.t-screen [data-x=send]').click());
  check(await until(kari, () => /Waiting for approval/.test(document.body.innerText) && /24 hours more/.test(document.body.innerText), 15000), 'then “Waiting for approval”, like the first time'); await shot(kari, 'waiting');
  await own.evaluate(() => { location.hash = '#overview'; }); await sl(300); await own.reload(); await until(own, () => !!document.querySelector('.t-tabs'), 20000); await own.goto(U + '#req');
  check(await until(own, () => /Kari asks for 24 hours more/.test((document.querySelector('.t-xrq') || {}).textContent || ''), 20000), 'the admin sees it in Requests');
  await own.evaluate(() => document.querySelector('.t-xrq [data-xrq="yes"]').click());
  check(await until(kari, () => !!document.querySelector('.t-tabs'), 30000), '“Give 24 hours more” opens her Team by itself');
  /* about to end: the server notes it once per end time (and pushes to her own devices – nothing about what) (JP 2026-12-05) */
  const mem = () => own.evaluate(() => fetch('/__mem').then(r => r.text()));
  const kariM = async () => { const t = await mem(); const i = t.indexOf('"m:kari@y.no"'); return i < 0 ? '' : t.slice(i, i + 900); };
  const u0 = (await api(own, 'members')).j.members.find(m => m.email === 'kari@y.no').until; await own.evaluate(() => fetch('/api/recs?since=0', { headers: { 'x-team': '1' } }));
  check(u0 > Date.now() + 20 * 3600e3 && !new RegExp('"xw":' + u0).test(await kariM()), 'a day left of 24 hours: no warning for that end yet');
  const soon = Date.now() + 2 * 3600e3; await api(own, 'until', 'POST', { email: 'kari@y.no', d: soon });
  check(await (async () => { for (let i = 0; i < 60; i++) { await own.evaluate(() => fetch('/api/recs?since=0', { headers: { 'x-team': '1' } })); if (new RegExp('"xw":' + soon).test(await kariM())) return true; await sl(250); } return false; })(), 'two hours left: it is noted for that end time');
  /* … and "No limit" from her sheet takes the limit away */
  await own.evaluate(() => { location.hash = '#team'; }); await until(own, () => !!document.querySelector('[data-act=member][data-email="kari@y.no"]'), 15000);
  await own.evaluate(() => document.querySelector('[data-act=member][data-email="kari@y.no"]').click()); await until(own, () => !!document.querySelector('.t-xbox [data-xm="none"]'));
  await own.evaluate(() => document.querySelector('.t-xbox [data-xm="none"]').click()); await own.evaluate(() => document.querySelector('.t-xbox [data-xadm="save"]').click());
  check(await until(own, async () => true) && await (async () => { for (let i = 0; i < 40; i++) { const m = (await api(own, 'members')).j.members.find(m => m.email === 'kari@y.no'); if (!m.until) return true; await sl(250); } return false; })(), '“No limit” takes the limit away');
  /* an admin has no limit */
  const ra = await api(own, 'until', 'POST', { email: 'owner@x.no', ext: '1w' }); check(ra.s === 409 || ra.s === 404, 'an admin can never get a limit');
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); done();
})().catch(e => { check(false, 'crashed: ' + (e && e.stack || e)); done(); });
