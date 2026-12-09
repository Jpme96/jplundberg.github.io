/* One NS 3451 list everywhere (JP 2026-12-07 #17 – "why do I have to import it?"): the code names a team imported are what Befaring, LCC
   and Drift show (the built-in list is off in places), a part whose code isn't in the list is marked, and the list is kept on your account
   so a team that has none offers it with one tap. Made-up names only – never the standard's text. */
const { spawn } = require('child_process'); const path = require('path'); const http = require('http');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 980, U = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(U.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(120); } return false; }
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const errs = [], pg = await b.newPage(); await pg.setViewport({ width: 1440, height: 900 });
  await pg.setCookie({ name: 'who', value: encodeURIComponent('owner@x.no'), domain: 'localhost', path: '/' });
  pg.on('pageerror', e => errs.push(e.message));
  await pg.evaluateOnNewDocument(() => { localStorage.setItem('team.lang', 'nb'); });
  await pg.goto(U); await pg.waitForSelector('form[data-form=setup]');
  await pg.type('input[name=name]', 'Owner'); await pg.type('input[name=pass]', 'owner-pass-1'); await pg.type('input[name=pass2]', 'owner-pass-1');
  await pg.click('button[type=submit]'); await until(pg, () => !!document.querySelector('.t-tabs'), 20000);
  await pg.evaluate(() => { location.hash = '#docs'; }); await until(pg, () => !!(window.DocHost && window.DocHost.nsSave), 15000);
  /* a made-up list of 60 names, numbered like the team's own copy: 542 is the fire alarm there, 541 isn't in it */
  const saved = await pg.evaluate(async () => { const m = {}; for (let i = 0; i < 60; i++) m[String(311 + i)] = 'Madeup del ' + (311 + i); m['542'] = 'Madeup brannvarsel'; m['365'] = 'Madeup luftbehandling'; return DocHost.nsSave(m); });
  check(saved !== false, 'the team saves its imported code names');
  check(await until(pg, () => !!(window.__teamNs && window.__teamNs() && window.__teamNs()['542'])), 'the team list is there for every area');
  await pg.evaluate(() => { location.hash = '#insp'; }); await until(pg, () => !!window.TeamInsp, 15000);
  const ins = await pg.evaluate(() => ({ n542: TeamInsp.ns3('542'), n365: TeamInsp.ns3('365'), in541: TeamInsp.inList('541'), in542: TeamInsp.inList('542') }));
  check(ins.n542 === 'Madeup brannvarsel' && ins.n365 === 'Madeup luftbehandling' && ins.in541 === false && ins.in542 === true, 'Befaring names parts from the team list and knows a code that isn\'t in it ' + JSON.stringify(ins));
  /* the list is put on your account when you import it */
  const acct = await pg.evaluate(async () => { for (let i = 0; i < 30; i++) { const r = await fetch('/api/myns', { headers: { 'x-team': '1' } }).then(x => x.json()).catch(() => ({})); if (r.m && r.m['542']) return Object.keys(r.m).length; await new Promise(z => setTimeout(z, 200)); } return 0; });
  check(acct >= 60, 'the list is kept on your account ' + acct);
  /* a team that has none offers your list with one tap */
  await pg.evaluate(() => DocHost.nsSave(null)); await sl(500);
  const offer = await pg.evaluate(async () => { for (let i = 0; i < 40; i++) { const m = DocHost.nsMine && DocHost.nsMine(); if (m) return Object.keys(m).length; await new Promise(z => setTimeout(z, 250)); } return 0; });
  check(offer >= 60, 'with no list in the team, your own is offered ' + offer);
  await pg.evaluate(m => DocHost.nsSave(DocHost.nsMine()), null); await sl(600);
  check(await pg.evaluate(() => !!(window.__teamNs() && window.__teamNs()['542'] === 'Madeup brannvarsel')), '«Use my list here» puts it back in the team');
  /* a new team where you are admin gets your list by itself (JP 2026-12-09 «the code is the one everybody uses») */
  await pg.goto(U + '?new=1'); await pg.waitForSelector('form[data-form=setup]');
  await pg.$eval('input[name=team]', e => { e.value = ''; }); await pg.type('input[name=team]', 'Second site');
  await pg.type('input[name=name]', 'Owner'); await pg.type('input[name=pass]', 'owner-pass-2'); await pg.type('input[name=pass2]', 'owner-pass-2');
  await pg.click('button[type=submit]'); await until(pg, () => !!document.querySelector('.t-tabs') && document.body.innerText.includes('Second site'), 20000);
  check(await until(pg, () => !!(window.__teamNs && window.__teamNs() && window.__teamNs()['542'] === 'Madeup brannvarsel'), 15000), 'a new team where you are admin gets your code names by itself');
  check(!errs.length, 'no errors ' + errs.join(' | '));
  await b.close(); done();
})().catch(e => { console.error(e); process.exit(1); });
