/* The shared building register across teams (JP 2026-12-03 13:31, option 1): an admin shares the register of one team with another team
   where they are admin; both teams' buildings move into one register (encrypted with its own key, kept in each team as cfgreg), a change made
   in one team shows in the other, a team that isn't linked gets nothing, and a team that stops sharing keeps its own copy. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const http = require('http');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 780, U = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(U.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(150); } return false; }
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const errs = [];
  const ctx = await b.createBrowserContext(), p = await ctx.newPage();
  await p.setViewport({ width: 1440, height: 900 });
  await p.setCookie({ name: 'who', value: encodeURIComponent('owner@x.no'), domain: 'localhost', path: '/' });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/REGERR/.test(m.text())) console.log(m.text()); });
  await p.evaluateOnNewDocument(() => { localStorage.setItem('team.lang', 'nb'); window.confirm = () => true; document.addEventListener('DOMContentLoaded', () => new MutationObserver(() => { const y = document.querySelector('.ask-ov .ask-ok'); if (y) y.click(); }).observe(document.body, { childList: true, subtree: true })); });
  async function setup(team, pass) {
    await p.waitForSelector('form[data-form=setup]');
    await p.$eval('input[name=team]', e => { e.value = ''; }); await p.type('input[name=team]', team);
    await p.type('input[name=name]', 'JP'); await p.type('input[name=pass]', pass); await p.type('input[name=pass2]', pass);
    await p.click('button[type=submit]');
    check(await until(p, t => !!document.querySelector('.t-tabs') && document.body.innerText.includes(t), 20000, team), team + ' is set up');
  }
  const blds = () => p.evaluate(() => Object.values(window.__team.recs).filter(r => r && r.k === 'bld' && !r.del && r.d).map(r => ({ id: r.id, bid: r.d.bid, bn: r.d.bn, reg: !!r.reg })).sort((a, c) => a.bid.localeCompare(c.bid)));
  const put = (id, d) => p.evaluate((id, d) => window.__teamPut('bld', id, d), id, d);
  const go = async q => { await p.goto(U + q); await until(p, () => !!document.querySelector('.t-tabs'), 20000); await sl(600); };
  /* two teams of the owner, each with buildings of its own – 5000 is in both */
  await p.goto(U); await setup('Nord', 'owner-pass-1');
  await put('bdnord00000001', { eid: '81001', en: 'Testgata 1', bid: '5000', bn: 'Hovedbygg' }); await put('bdnord00000002', { eid: '81001', en: 'Testgata 1', bid: '5001', bn: 'Garasje' });
  await p.evaluate(() => window.__teamPut('lcc', 'lcnord00000001', { st: { S: { r: 4, N: 60 }, mark: 'Nord-LCC' }, bid: 'bdnord00000001', got: false }));
  await p.goto(U + '?new=1'); await setup('Sør', 'owner-pass-2');
  const tidB = await p.evaluate(() => window.__team.tid);
  await put('bdsor000000001', { eid: '82002', en: 'Prøvevei 2', bid: '6000', bn: 'Skole' }); await put('bdsor000000002', { eid: '81001', en: 'Testgata 1', bid: '5000', bn: 'Hovedbygg (Sør)' });
  await p.evaluate(() => window.__teamPut('lcc', 'lcsor000000001', { st: { S: { r: 4, N: 60 }, mark: 'Sør-LCC' }, bid: 'bdsor000000001', got: false }));
  /* Nord shares its register with Sør */
  await go('?t=team#overview');
  await p.evaluate(() => document.querySelector('[data-act=settings]').click()); await until(p, () => !!document.querySelector('[data-settab="bygg"]'));
  await p.evaluate(() => document.querySelector('[data-settab="bygg"]').click()); await until(p, () => !!document.querySelector('[data-reg=more]'));
  await p.evaluate(() => document.querySelector('[data-reg=more]').click());
  check(await until(p, () => document.querySelectorAll('[data-regsel]').length === 1 && /Sør/.test(document.querySelector('.t-regpick').textContent)), 'the owner’s other team is offered');
  await p.evaluate(() => { document.querySelector('[data-regsel]').click(); document.querySelector('[data-reg=go]').click(); });
  check(await until(p, () => /Byggregisteret er delt/.test(document.getElementById('toast').textContent), 30000), 'the register is shared ' + await p.evaluate(() => document.getElementById('toast').textContent));
  let nb = await blds();
  check(nb.length === 3 && nb.every(x => x.reg) && nb.map(x => x.bid).join() === '5000,5001,6000', 'Nord now reads three buildings from the shared register – Sør’s 6000 moved in, its second 5000 left out ' + JSON.stringify(nb));
  check(await p.evaluate(() => /Nord.*Sør|Sør.*Nord/.test(document.querySelector('.t-regc').textContent)), 'Settings says which teams share it');
  const lccs = () => p.evaluate(() => Object.values(window.__team.recs).filter(r => r && r.k === 'lcc' && !r.del && r.d).map(r => r.id + ':' + r.d.st.mark + ':' + !!r.reg).sort().join(','));
  check(await until(p, () => Object.values(window.__team.recs).filter(r => r && r.k === 'lcc' && r.reg && !r.del && r.d).length === 2, 15000), 'the buildings’ LCCs came along – Nord’s and Sør’s ' + await lccs());
  /* Sør reads the same register */
  await go('?t=' + tidB + '#overview');
  check(await until(p, () => Object.values(window.__team.recs).filter(r => r && r.k === 'bld' && r.reg && !r.del).length === 3, 20000), 'Sør reads the same three buildings');
  nb = await blds(); check(nb.every(x => x.reg), 'Sør has no buildings of its own left beside them ' + JSON.stringify(nb));
  check(await until(p, () => ['lcnord00000001', 'lcsor000000001'].every(id => window.__team.recs[id] && window.__team.recs[id].reg && window.__team.recs[id].d), 15000), 'Sør reads Nord’s LCC too ' + await lccs());
  await p.evaluate(async () => { const r = window.__team.recs.lcnord00000001; await window.__teamPut('lcc', r.id, Object.assign({}, r.d, { st: Object.assign({}, r.d.st, { mark: 'Nord-LCC endret i Sør' }) })); });
  /* a change in Sør shows in Nord */
  await p.evaluate(async () => { const r = Object.values(window.__team.recs).find(x => x.k === 'bld' && x.reg && x.d && x.d.bid === '6000'); await window.__teamPut('bld', r.id, Object.assign({}, r.d, { bn: 'Skole – endret i Sør' })); });
  await go('?t=team#overview');
  check(await until(p, () => Object.values(window.__team.recs).some(r => r && r.k === 'bld' && r.reg && r.d && r.d.bn === 'Skole – endret i Sør'), 20000), 'a building changed in Sør is changed in Nord');
  check(await until(p, () => { const r = window.__team.recs.lcnord00000001; return r && r.reg && r.d && r.d.st.mark === 'Nord-LCC endret i Sør'; }, 20000), 'an LCC changed in Sør is changed in Nord');
  /* a building left in a team beside the register (e.g. a move that failed) is offered "Move them in" */
  await p.evaluate(async () => { const S = window.__team, c = S.recs.cfgregister; c.del = 1; S.reg = null; await window.__teamPut('bld', 'bdnord00000009', { eid: '81001', en: 'Testgata 1', bid: '5009', bn: 'Bod' }); c.del = 0; });
  check(await p.evaluate(() => !window.__team.recs.bdnord00000009.reg), 'a building is left in Nord outside the register');
  await p.evaluate(() => document.querySelector('[data-act=settings]').click()); await until(p, () => !!document.querySelector('[data-settab="bygg"]'));
  await p.evaluate(() => document.querySelector('[data-settab="bygg"]').click());
  check(await until(p, () => !!document.querySelector('[data-reg=move]') && /1 bygg i dette teamet/.test(document.querySelector('.t-regwarn').textContent), 15000), 'Settings says it is not shared and offers to move it in');
  await p.evaluate(() => document.querySelector('[data-reg=move]').click());
  check(await until(p, () => window.__team.recs.bdnord00000009 && window.__team.recs.bdnord00000009.reg && !document.querySelector('[data-reg=move]'), 20000), 'Move them in puts it in the shared register');
  await p.evaluate(() => { const c = document.querySelector('[data-act=close]'); c && c.click(); });
  /* a team that isn't linked gets nothing */
  await p.goto(U + '?new=1'); await setup('Vest', 'owner-pass-3');
  const vr = await p.evaluate(() => fetch('/api/reg/recs?since=0', { headers: { 'x-team': '1', 'x-tid': window.__team.tid } }).then(r => r.status));
  check(vr === 404, 'a team that does not share it gets nothing (' + vr + ')');
  /* Sør stops sharing: it keeps its own copy; Nord keeps the register */
  await go('?t=' + tidB + '#overview');
  await p.evaluate(() => document.querySelector('[data-act=settings]').click()); await until(p, () => !!document.querySelector('[data-settab="bygg"]'));
  await p.evaluate(() => document.querySelector('[data-settab="bygg"]').click()); await until(p, () => !!document.querySelector('[data-reg=leave]'), 20000);
  await p.evaluate(() => document.querySelector('[data-reg=leave]').click()); if (await until(p, () => !!document.querySelector('.ask-ov .ask-ok'), 3000)) await p.evaluate(() => document.querySelector('.ask-ov .ask-ok') && document.querySelector('.ask-ov .ask-ok').click());
  check(await until(p, () => /eget byggregister igjen/.test(document.getElementById('toast').textContent), 30000), 'Sør stops sharing ' + await p.evaluate(() => document.getElementById('toast').textContent + ' | ' + (document.querySelector('.ask-ov') ? 'ASK OPEN ' + document.querySelector('.ask-ov').innerText : 'no ask') + ' | ' + !!document.querySelector('[data-reg=leave]')));
  nb = await blds(); check(nb.length === 4 && nb.every(x => !x.reg), 'Sør keeps its own copy of all four (with the one moved in later) ' + JSON.stringify(nb));
  check(await until(p, () => ['lcnord00000001', 'lcsor000000001'].every(id => window.__team.recs[id] && !window.__team.recs[id].reg && !window.__team.recs[id].del && window.__team.recs[id].d), 15000), 'and of both LCCs ' + await lccs());
  await go('?t=team#overview'); nb = await blds();
  check(nb.length === 4 && nb.every(x => x.reg), 'Nord still reads the shared register');
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); done();
})().catch(e => { check(false, 'crashed: ' + (e && e.stack || e)); done(); });
