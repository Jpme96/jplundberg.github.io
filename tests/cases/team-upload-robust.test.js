/* The contractor's side of an upload link (JP 2026-11-29 20:21 "do 3–5"): a busy server (503) and a lost "done" answer are tried again,
   a big file in several pieces arrives whole, "Try again" after a dropped line sends the same file again without leaving a half file
   behind, and the page fits a phone. Made-up files only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 580, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tup-'));
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 900 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.setCookie({ name: 'who', value: 'owner%40x.no', domain: 'localhost', path: '/' });
  await pg.evaluateOnNewDocument(() => { localStorage.setItem('team.lang', 'en'); });
  await pg.goto(T); await pg.waitForSelector('form[data-form=setup]');
  await pg.type('input[name=name]', 'JP'); await pg.type('input[name=pass]', 'owner-pass-1'); await pg.type('input[name=pass2]', 'owner-pass-1');
  await pg.click('button[type=submit]'); await until(pg, () => !!document.querySelector('.t-tabs'), 20000);
  const proj = path.join(tmp, 'p.json'); fs.writeFileSync(proj, JSON.stringify({ team: 'dctl', p: { name: 'Madeup site', no: '7', lines: [] } }));
  await pg.goto(T + '#docs'); await pg.waitForSelector('[data-act=settings]'); await pg.evaluate(() => document.querySelector('[data-act=settings]').click());
  await pg.waitForSelector('[data-settab=team]'); await pg.evaluate(() => document.querySelector('[data-settab=team]').click()); await sl(500);
  await (await pg.$('input[data-dcimport]')).uploadFile(proj); await sl(2500);
  await pg.goto(T + '#docs'); await pg.reload(); await until(pg, () => !!document.querySelector('[data-dcopen]'));
  await pg.evaluate(() => document.querySelector('[data-dcopen]').click()); await sl(900); await pg.evaluate(() => document.querySelector('.dc-fsteps [data-dctab="lev"]').click()); await sl(500);
  const SITE = 'http://localhost:' + (process.env.PORT || 8770) + '/';
  await pg.goto(T + '#files'); await pg.reload(); await pg.waitForSelector('[data-act=uplink]'); await pg.click('[data-act=uplink]'); await pg.waitForSelector('form[data-form=uplink]');
  await pg.select('select[name=pid]', await pg.$eval('select[name=pid] option:nth-child(2)', o => o.value));
  await pg.click('form[data-form=uplink] button[type=submit]'); await pg.waitForSelector('#invLink');
  const link = await pg.$eval('#invLink', e => e.value), lid = link.split('#')[1].split('.')[1];
  const con = await (await b.createBrowserContext()).newPage(); await con.setRequestInterception(true);
  let fail = { chunk: 0, done: 0, drop: false }, seen = { chunk: 0, done: 0 };
  con.on('request', async r => { const u = r.url(); if (!u.includes('/upload/api/')) return r.continue();
    const what = /\/chunk$/.test(u) ? 'chunk' : /\/done$/.test(u) ? 'done' : '';
    if (what) seen[what]++;
    if (what === 'chunk' && fail.drop) return r.abort('failed');
    if (what && fail[what] > 0) { fail[what]--; return r.respond({ status: what === 'done' ? 502 : 503, contentType: 'application/json', body: '{"error":"busy"}' }); }
    const res = await new Promise(ok => { const q = http.request(T.replace(/\/$/, '') + '/api/up/' + u.split('/upload/api/')[1], { method: r.method(), headers: { 'content-type': 'application/json', cookie: 'noauth=1' } }, rs => { let dd = ''; rs.on('data', x => dd += x); rs.on('end', () => ok({ status: rs.statusCode, body: dd })); }); q.on('error', () => ok({ status: 0, body: '' })); if (r.postData()) q.write(r.postData()); q.end(); });
    return r.respond({ status: res.status, contentType: 'application/json', body: res.body }); });
  con.on('pageerror', e => errs.push('upload page: ' + e.message));
  await con.evaluateOnNewDocument(() => { try { if (location.pathname.indexOf('/upload/') === 0) localStorage.setItem('up.lang', 'en'); } catch (e) {} });   /* the link page is Norwegian by default (JP 2026-12-06) – this test reads its English */
  await con.goto(SITE + 'upload/' + link.slice(link.indexOf('#'))); await until(con, () => !!document.getElementById('pick'), 10000);
  const big = path.join(tmp, 'Madeup stor tegningspakke.pdf'); const buf = Buffer.alloc(2500000); for (let i = 0; i < buf.length; i++) buf[i] = (i * 7919 + 13) & 255; Buffer.from('%PDF-1.4\n').copy(buf); fs.writeFileSync(big, buf);
  /* 1. a busy server twice and a lost "done" answer: the file still goes, in three pieces */
  fail.chunk = 2; fail.done = 1;
  await (await con.$('#pick')).uploadFile(big); await sl(400); await con.click('#send'); await sl(300); await con.type('#who', 'Madeup Bygg'); await con.click('#send');
  check(await until(con, () => /1 file was sent/.test(document.body.innerText), 40000), 'a busy server (503 twice) and a lost "done" (502) are tried again – the 2.5 MB file is sent ' + JSON.stringify(seen));
  /* 2. the line drops for a whole piece: "Try again" sends the same file again, no half file left behind */
  const small = path.join(tmp, 'Madeup sluk FDV.pdf'); fs.writeFileSync(small, '%PDF-1.4 made-up ' + 'y'.repeat(4000));
  fail.drop = true;
  await (await con.$('#pick')).uploadFile(small); await sl(400); await con.click('#send');
  check(await until(con, () => /Try again/.test((document.getElementById('send') || {}).textContent || ''), 40000), 'a dropped line ends in "Try again"');
  fail.drop = false; await con.click('#send');
  check(await until(con, () => /1 file was sent/.test(document.body.innerText) && !/Try again/.test(document.getElementById('send').textContent), 30000), '"Try again" sends it');
  const mem = JSON.parse((await new Promise(ok => http.get(T.replace(/\/$/, '') + '/__mem', rs => { let dd = ''; rs.on('data', x => dd += x); rs.on('end', () => ok(dd)); }))));
  const ufs = mem.filter(([k]) => k.startsWith('uf:' + lid + ':')).map(([, v]) => v);
  check(ufs.length === 2 && ufs.every(f => f.done), 'the link holds the two files, both whole – no half file from the failed try ' + JSON.stringify(ufs.map(f => [f.n, f.done])));
  /* 3. the big file arrives whole in the project */
  const tp = await pg.evaluate(() => ((DocHost.Fe.tools().dctl || [])[0] || {}).id);
  await pg.goto(T + '#dc=' + tp); await sl(800); await pg.evaluate(() => { const s2 = document.querySelector('.dc-fsteps [data-dctab="lev"]'); s2 && s2.click(); });
  check(await until(pg, () => ((DocHost.Fe.tools().dctl || [])[0].files || []).some(f => /stor tegningspakke/.test(f.name) && f.size === 2500000), 30000), 'the 2.5 MB file is in Levering with its full size');
  /* 4. the page on a phone */
  await con.setViewport({ width: 393, height: 852 }); await sl(500);
  const ph = await con.evaluate(() => { const d = document.documentElement, s = document.getElementById('send'), p = document.querySelector('label[for=pick], #pickBtn, .u-pick') || document.getElementById('pick'); return { side: d.scrollWidth - d.clientWidth, send: s ? Math.round(s.getBoundingClientRect().height) : 0 }; });
  check(ph.side <= 1 && ph.send >= 40, 'on a phone nothing runs off the side and Send is big enough to tap ' + JSON.stringify(ph));
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error('error', e); process.exit(1); });
