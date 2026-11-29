/* The PDF's headline is offered under the description – never filled in by itself (JP 2026-11-29 15:06): the biggest line that looks
   like a product ("Madeup stikkontakt 2-veis jordet"), not a document word ("Produktdatablad"), a company name or a sentence; nothing
   when all the text is one size; "Use it" puts it in, "Back to the file name" takes it out. Made-up PDFs only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 465, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'thd-'));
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
  /* three made-up PDFs: [size, text] lines from the top */
  await pg.evaluate(() => {
    const pdf = rows => { const esc = s => s.replace(/[\\()]/g, m => '\\' + m); let y = 790, body = 'BT '; rows.forEach(([sz, t]) => { body += '/F1 ' + sz + ' Tf 1 0 0 1 50 ' + y + ' Tm (' + esc(t) + ') Tj '; y -= sz * 1.5; }); body += 'ET';
      const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>', '<< /Length ' + body.length + ' >>\nstream\n' + body + '\nendstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
      let out = '%PDF-1.4\n'; const offs = []; objs.forEach((o, i) => { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; }); const x = out.length;
      out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF\n'; return new Blob([out], { type: 'application/pdf' }); };
    const files = [
      ['datablad_123.pdf', [[28, 'PRODUKTDATABLAD'], [22, 'Madeup stikkontakt 2-veis jordet'], [16, 'Madefirma AS'], [10, 'Dette er en testfil uten ekte innhold.'], [10, 'Spenning 230 V, IP20, hvit.']]],
      ['scan_001.pdf', [[12, 'Madefirma AS'], [12, 'Madeup sluk'], [12, 'Samsvarserklaering'], [12, 'Dette er en testfil uten ekte innhold.']]],
      ['MA-4471.pdf', [[26, 'MONTERINGSANVISNING'], [18, 'Madeup varmepumpe X200'], [10, 'Les hele anvisningen før montering.'], [10, 'Dette er en testfil uten ekte innhold.']]]];
    const dt = new DataTransfer(); files.forEach(([n, rows]) => dt.items.add(new File([pdf(rows)], n, { type: 'application/pdf' })));
    const i = document.querySelector('input[data-dcfiles]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await until(pg, () => !!document.querySelector('.dc-fresh .dcn-row [data-dcnexp]'), 10000);
  await sl(6000);   /* the PDFs are read in the background */
  const look = async (re) => { await pg.evaluate(re => { const r = [...document.querySelectorAll('.dc-fresh .dcn-row')].filter(x => x.offsetParent).find(x => new RegExp(re).test(x.textContent)); r.querySelector('[data-dcnexp]').click(); }, re); await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), 5000); await sl(500);
    const v = await pg.evaluate(() => { const c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'); return { hd: (c.querySelector('.dcn-hd b') || {}).textContent || '', desc: (c.querySelector('input[data-dcnv$=":desc"]') || {}).value || '' }; });
    return v; };
  const a = await look('datablad_123');
  check(a.hd === 'Madeup stikkontakt 2-veis jordet', 'the product headline is offered – not "PRODUKTDATABLAD", not the company ' + JSON.stringify(a));
  check(!/stikkontakt/i.test(a.desc), 'it is not filled in by itself ' + JSON.stringify(a));
  await pg.click('.dcn-fpop:not(.ov-ghost) [data-dcnhd]'); await sl(900);
  const a2 = await pg.evaluate(() => { const c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'); return { desc: c.querySelector('input[data-dcnv$=":desc"]').value, name: (c.querySelector('.dcn-sug code') || {}).textContent, back: !!c.querySelector('[data-dcnhdback]'), offer: !!c.querySelector('[data-dcnhd]') }; });
  check(a2.desc === 'Madeup stikkontakt 2-veis jordet' && /Madeup stikkontakt 2-veis jordet\.pdf$/.test(a2.name) && a2.back && !a2.offer, '"Use it" puts the headline in the description and the new name ' + JSON.stringify(a2));
  await pg.click('.dcn-fpop:not(.ov-ghost) [data-dcnhdback]'); await sl(900);
  const a3 = await pg.evaluate(() => document.querySelector('.dcn-fpop:not(.ov-ghost) input[data-dcnv$=":desc"]').value);
  check(/datablad_123|datablad 123/i.test(a3), '"Back to the file name" takes it out again ' + JSON.stringify(a3));
  await pg.keyboard.press('Escape'); await sl(500);
  const s = await look('scan_001');
  check(!s.hd, 'no offer when all the text is one size – never a company or a sentence ' + JSON.stringify(s));
  await pg.keyboard.press('Escape'); await sl(500);
  const m = await look('MA-4471');
  check(m.hd === 'Madeup varmepumpe X200', 'a document word as the biggest line is skipped for the product under it ' + JSON.stringify(m));
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error('error', e); process.exit(1); });
