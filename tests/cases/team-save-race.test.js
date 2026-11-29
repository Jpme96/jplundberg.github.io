/* Team: files uploaded together into a project are saved one after another, never side by side with the same record versions – the server
   turned the later saves down and Team said "Some changes could not be saved" though nothing was wrong (JP 2026-11-29 00:59). Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 430, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tsr-'));
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const pg = await b.newPage(); await pg.setViewport({ width: 1280, height: 800 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.setCookie({ name: 'who', value: 'owner%40x.no', domain: 'localhost', path: '/' });
  await pg.evaluateOnNewDocument(() => { localStorage.setItem('team.lang', 'en'); window.confirm = () => true; });
  await pg.goto(T); await pg.waitForSelector('form[data-form=setup]');
  await pg.$eval('input[name=team]', e => { e.value = ''; }); await pg.type('input[name=team]', 'Race team');
  await pg.type('input[name=name]', 'JP'); await pg.type('input[name=pass]', 'owner-pass-1'); await pg.type('input[name=pass2]', 'owner-pass-1');
  await pg.click('button[type=submit]'); await until(pg, () => !!document.querySelector('.t-tabs'), 20000);
  const proj = path.join(tmp, 'p.json'); fs.writeFileSync(proj, JSON.stringify({ team: 'dctl', p: { name: 'Madeup race site', no: '7', lines: [{ id: 'a1', code: '320', name: 'Pipes', st: 'missing', t: 'DV' }, { id: 'a2', code: '360', name: 'Air', st: 'missing', t: 'DV' }] } }));
  await pg.goto(T + '#docs'); await pg.waitForSelector('[data-act=settings]'); await pg.evaluate(() => document.querySelector('[data-act=settings]').click());
  await pg.waitForSelector('[data-settab=team]'); await pg.evaluate(() => document.querySelector('[data-settab=team]').click()); await sl(500);
  await (await pg.$('input[data-dcimport]')).uploadFile(proj); await sl(2500);
  await pg.goto(T + '#docs'); await until(pg, () => !!document.querySelector('[data-dcopen]'), 10000);
  await pg.evaluate(() => document.querySelector('[data-dcopen]').click()); await sl(1000);
  await pg.evaluate(() => document.querySelector('.dc-fsteps [data-dctab="lev"]').click()); await sl(800);
  const seen = []; await pg.exposeFunction('__tlog', t => seen.push(t));
  await pg.evaluate(() => { const el = document.getElementById('toast'); new MutationObserver(() => window.__tlog(el.textContent)).observe(el, { childList: true, characterData: true, subtree: true }); });
  for (let round = 0; round < 4; round++) {
    await pg.evaluate((round) => {
      const mk = (t) => { const body = 'BT /F1 12 Tf 1 0 0 1 60 780 Tm (' + t + ') Tj ET'; const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>', '<< /Length ' + body.length + ' >>\nstream\n' + body + '\nendstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']; let out = '%PDF-1.4\n', offs = []; objs.forEach((o, i) => { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; }); const x = out.length; out += 'xref\n0 6\n0000000000 65535 f \n' + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF'; return new Blob([out], { type: 'application/pdf' }); };
      const dt = new DataTransfer(); ['320 DV Madeup pump FDV ' + round + '.pdf', 'Madeup valve sheet ' + round + '.pdf', 'Madeup radiator manual ' + round + '.pdf', '360 DV Madeup fan ' + round + '.pdf'].forEach(nm => dt.items.add(new File([mk('Madeup ' + nm)], nm, { type: 'application/pdf' })));
      const i = [...document.querySelectorAll('input[data-dcfiles]')].find(x => !x.closest('.ov-ghost')); i.files = dt.files;   /* never the input of a popup that is fading away */ i.dispatchEvent(new Event('change', { bubbles: true }));
    }, round);
    await sl(5000);
  }
  const lost = seen.filter(t => /could not be saved|kunne ikke lagres/.test(t));
  await until(pg, () => /16/.test((document.querySelector('.dc-fsteps [data-dctab="lev"]') || {}).textContent || ''), 20000);   /* a slow CI machine is still adding the last round */
  const files = await pg.evaluate(() => (document.querySelector('.dc-fsteps [data-dctab="lev"]') || {}).textContent || '');
  check(!lost.length, 'files uploaded together never say "Some changes could not be saved" ' + JSON.stringify(seen));
  check(/16/.test(files), 'all 16 files are in Levering ' + files.replace(/\s+/g, ' '));
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error('error', e); process.exit(1); });
