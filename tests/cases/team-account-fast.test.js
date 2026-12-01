/* Settings → Account → E-mail login shows the last known length at once (JP 2026-11-29: it took 1.5–2 s while Cloudflare answered);
   Cloudflare's answer is put in when it comes, and only if it differs. A slow made-up answer, no real Cloudflare. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 560, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tac-'));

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
  let ans = { app: '24h', org: '24h' };
  await pg.setRequestInterception(true);
  pg.on('request', async r => { if (/\/api\/cflogin$/.test(r.url()) && r.method() === 'GET') { await sl(1800); return r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(ans) }).catch(() => {}); } r.continue().catch(() => {}); });
  const openAcct = async () => { await pg.evaluate(() => document.querySelector('[data-act=settings]').click()); await pg.waitForSelector('[data-settab=acct]'); await pg.evaluate(() => document.querySelector('[data-settab=acct]').click()); };
  const close = async () => { await pg.keyboard.press('Escape'); await sl(500); const c = await pg.$('[data-act=close]'); if (c) { await pg.evaluate(() => document.querySelector('[data-act=close]').click()); await sl(500); } };
  await openAcct(); await sl(300);
  check(await pg.evaluate(() => !!document.querySelector('#accessBox select[disabled][aria-busy]')), 'the first time it reads from Cloudflare – the row is there, the choice waits (live check 2026-12-01)');
  check(await until(pg, () => (document.querySelector('[data-acclen]') || {}).value === '24h', 6000), 'then shows the length');
  await close();
  await openAcct(); await sl(300);
  check(await pg.evaluate(() => (document.querySelector('[data-acclen]') || {}).value === '24h'), 'the next time the last known length is there at once');
  await close();
  ans = { app: '168h', org: '168h' };
  await openAcct(); await sl(300);
  check(await pg.evaluate(() => (document.querySelector('[data-acclen]') || {}).value === '24h'), 'still the last known at once …');
  check(await until(pg, () => (document.querySelector('[data-acclen]') || {}).value === '168h', 6000), '… and Cloudflare\'s new answer comes in when it arrives');
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error(e); check(false, String(e)); done(); });
