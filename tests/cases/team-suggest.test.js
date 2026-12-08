/* Better suggestions (JP 2026-11-29 19:20 "do 1 and 2"): the product list finds the code from the PDF's text when the name says nothing
   (Norwegian and Swedish), the title/headline counts most, the description starts as the cleaned old name (no copy marks or dates), maker and
   product from the PDF are offered, and the team's learning knows what an upload link usually delivers. Made-up PDFs only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 540, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tsg-'));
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
  const MK = () => {
    window.__mkpdf = (size, rows) => { const esc = s => s.replace(/[\\()]/g, m => '\\' + m); let y = size[1] - 50, body = 'BT '; rows.forEach(([sz, t]) => { body += '/F1 ' + sz + ' Tf 1 0 0 1 40 ' + y + ' Tm (' + esc(t) + ') Tj '; y -= sz * 1.5; }); body += 'ET';
      const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + size[0] + ' ' + size[1] + '] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>', '<< /Length ' + body.length + ' >>\nstream\n' + body + '\nendstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
      let out = '%PDF-1.4\n'; const offs = []; objs.forEach((o, i) => { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; }); const x = out.length;
      out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF\n'; return new Blob([out], { type: 'application/pdf' }); };
    window.__A3 = [842, 1191]; window.__long = 'Dette er en testfil uten ekte innhold og teksten er lang slik at den ligner et salgsforbehold om areal og leveranse.';
    window.__plan = (no, floor) => [[22, 'Madeupgata 5'], [16, no], [10, '2-Roms'], [10, floor + '. Etasje'], [10, 'BRA: 50,2m2'], [8, window.__long], [8, window.__long], [8, 'Byggherre: Madeup Eiendom AS'], [8, 'Arkitekt: Madeup Arkitekter AS'], [8, 'Nord'], [8, 'Plan Oppriss'], [8, '0m 1m 2m 3m 4m 5m'], [8, 'Sov 1'], [8, '10,4 m2'], [8, 'Bad'], [8, '4,3 m2'], [8, 'Stue / Kjokken'], [8, '20,5 m2']];
  };
  await pg.evaluate(MK);
  const long = 'Dette er en testfil uten ekte innhold og teksten er lang nok til a ligne et ekte dokument fra en leverandor.';
  const send = (files) => pg.evaluate((files) => { const dt = new DataTransfer(); files.forEach(([n, rows]) => dt.items.add(new File([window.__mkpdf([595, 842], rows)], n, { type: 'application/pdf' }))); const i = document.querySelector('input[data-dcfiles]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); }, files);
  await send([
    ['scan_004.pdf', [[24, 'PRODUKTDATABLAD'], [18, 'Ventilasjonsaggregat Madeup X200'], [10, long], [10, 'Luftmengde 400 m3/h.']]],
    ['Madeup gulvsluk 2024-05-01 - Kopi.pdf', [[20, 'Madeup gulvsluk G50'], [12, 'Monteringsanvisning'], [10, long]]],
    ['dok_77.pdf', [[20, 'Tilluftsdon Madeup TD'], [12, 'Monteringsanvisning'], [10, 'Madeup tilluftsdon for ventilationskanaler. ' + long]]],
    ['info_12.pdf', [[12, 'Produkt: Madeup takvifte T10'], [10, 'Madefirma AS'], [10, long]]]]);
  await until(pg, () => document.querySelectorAll('.dc-fresh .dcn-row [data-dcnexp]').length >= 4, 10000);
  await sl(8000);   /* the PDFs are read in the background */
  const look = async (re) => { await until(pg, re => [...document.querySelectorAll('.dc-fresh .dcn-row')].some(x => x.offsetParent && new RegExp(re).test(x.textContent)), 15000, re); await pg.evaluate(re => { const r = [...document.querySelectorAll('.dc-fresh .dcn-row')].filter(x => x.offsetParent).find(x => new RegExp(re).test(x.textContent)); r.querySelector('[data-dcnexp]').click(); }, re); await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), 5000); await sl(500);
    return pg.evaluate(() => { const c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), v = s => (c.querySelector(s) || {}).value || '';
      return { code: v('select[data-dcncode]'), type: v('select[data-dcntype]'), desc: v('input[data-dcnv$=":desc"]'), mp: (c.querySelector('[data-dcnmp]') ? c.querySelector('[data-dcnmp]').parentNode.textContent : ''), why: (c.querySelector('.dcn-whyi, .dcn-why') || {}).textContent || '' }; }); };
  const shut = async () => { await pg.keyboard.press('Escape'); await sl(600); };
  const a = await look('scan_004');
  check(/^365/.test(a.code) && a.type === 'DA', 'a name that says nothing: the PDF\'s product (ventilasjonsaggregat) gives the code, its wording the type ' + JSON.stringify(a)); await shut();
  const b0 = await look('gulvsluk');
  check(/^315/.test(b0.code) && /^Madeup gulvsluk$/.test(b0.desc.trim()), 'the description is the old name without the date and "- Kopi" ' + JSON.stringify(b0)); await shut();
  const c = await look('dok_77');
  check(/^364/.test(c.code), 'Swedish works too (tilluftsdon → air distribution) ' + JSON.stringify(c)); await shut();
  const d = await look('info_12');
  check(/Madeup takvifte T10 Madefirma/.test(d.mp) && !/T10 T10/.test(d.mp) && /^365/.test(d.code), 'maker and product from the PDF are offered, not put in by themselves ' + JSON.stringify(d));
  await pg.click('.dcn-fpop:not(.ov-ghost) [data-dcnmp]'); await sl(900);
  const d2 = await pg.evaluate(() => document.querySelector('.dcn-fpop:not(.ov-ghost) input[data-dcnv$=":desc"]').value);
  check(/Madeup takvifte T10/.test(d2), '"Use it" puts them in the description ' + d2); await shut();
  /* the team's learning: what an upload link usually delivers */
  const SITE = 'http://localhost:' + (process.env.PORT || 8770) + '/';
  await pg.goto(T + '#files'); await pg.reload(); await pg.waitForSelector('[data-act=uplink]'); await pg.click('[data-act=uplink]'); await pg.waitForSelector('form[data-form=uplink]');
  await pg.select('select[name=pid]', await pg.$eval('select[name=pid] option:nth-child(2)', o => o.value));
  await pg.click('form[data-form=uplink] button[type=submit]'); await pg.waitForSelector('#invLink');
  const link = await pg.$eval('#invLink', e => e.value);
  const con = await (await b.createBrowserContext()).newPage(); await con.setRequestInterception(true);
  con.on('request', async r => { const u = r.url(); if (u.includes('/upload/api/')) { const res = await new Promise(ok => { const q = http.request(T.replace(/\/$/, '') + '/api/up/' + u.split('/upload/api/')[1], { method: r.method(), headers: { 'content-type': 'application/json', cookie: 'noauth=1' } }, rs => { let dd = ''; rs.on('data', x => dd += x); rs.on('end', () => ok({ status: rs.statusCode, body: dd })); }); q.on('error', () => ok({ status: 0, body: '' })); if (r.postData()) q.write(r.postData()); q.end(); }); return r.respond({ status: res.status, contentType: 'application/json', body: res.body }); } r.continue(); });
  con.on('pageerror', e => errs.push('upload page: ' + e.message));
  await con.evaluateOnNewDocument(() => { try { if (location.pathname.indexOf('/upload/') === 0) localStorage.setItem('up.lang', 'en'); } catch (e) {} });   /* the link page is Norwegian by default (JP 2026-12-06) – this test reads its English */
  await con.goto(SITE + 'upload/' + link.slice(link.indexOf('#'))); await until(con, () => !!document.getElementById('pick'), 10000); await con.evaluate(MK);
  const plain = async (n) => { const f = path.join(tmp, n); const bytes = await con.evaluate(async (L) => Array.from(new Uint8Array(await window.__mkpdf([595, 842], [[14, 'Drift og vedlikehold'], [10, L]]).arrayBuffer())), 'Dette er en testfil nummer ' + n + '.');   /* FDV wording on both – it must only teach the type, never the code (2026-11-29) */   /* different content – the same content would be a duplicate */ fs.writeFileSync(f, Buffer.from(bytes)); return f; };
  const up = async (names) => { await con.reload(); await until(con, () => !!document.getElementById('pick'), 10000); await con.evaluate(MK); const fsx = []; for (const n of names) fsx.push(await plain(n)); await (await con.$('#pick')).uploadFile(...fsx); await sl(400); await con.click('#send'); await sl(300); if (await con.evaluate(() => !document.getElementById('needWho').hidden)) await con.type('#who', 'Madeup Elektro'); await con.click('#send'); return until(con, () => /sent/.test(document.body.innerText), 15000); };
  check(await up(['a1.pdf', 'b2.pdf']), 'the contractor sends two files on the link');
  const tp = await pg.evaluate(() => ((DocHost.Fe.tools().dctl || [])[0] || {}).id);
  const openBox = async (re) => { await pg.goto(T + '#dc=' + tp); await sl(800); await pg.evaluate(() => { const s2 = document.querySelector('.dc-fsteps [data-dctab="lev"]'); s2 && s2.click(); });
    await until(pg, (re) => ((DocHost.Fe.tools().dctl || [])[0].files || []).some(f => new RegExp(re).test(f.name)), 25000, re); await until(pg, () => !!document.querySelector('.dc-freshline'), 6000); await pg.evaluate(() => document.querySelector('.dc-freshline').click()); await sl(1500); };
  await openBox('b2');
  for (const n of ['a1', 'b2']) {
    await look(n);
    await pg.evaluate(() => { const s0 = document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcncode]'); s0.value = '433'; s0.dispatchEvent(new Event('change', { bubbles: true })); }); await sl(700);
    await pg.select('.dcn-fpop:not(.ov-ghost) [data-dcntype]', 'DA'); await sl(700);
    await pg.click('.dcn-fpop:not(.ov-ghost) [data-dcnuse]'); await sl(2200); await shut();
  }
  await shut(); await shut();
  check(await up(['c3.pdf']), 'later the same link sends one more file');
  await openBox('c3');
  const lk = await look('c3');
  check(/^433/.test(lk.code) && /upload link/.test(lk.why), 'its code comes from what this link usually delivers ' + JSON.stringify(lk));
  await shut(); await shut();
  /* a document word never decides the code: after two FDV files were named 433, a floor drain's FDV still gets its own code (2026-11-29) */
  await pg.goto(T + '#dc=' + tp); await sl(900); await pg.evaluate(() => { const s2 = document.querySelector('.dc-fsteps [data-dctab="lev"]'); s2 && s2.click(); }); await sl(900); await pg.evaluate(MK);
  await send([['sluk_77.pdf', [[20, 'Gulvsluk G9'], [14, 'Drift og vedlikehold'], [10, long]]]]);
  await until(pg, () => [...document.querySelectorAll('.dc-fresh .dcn-row')].some(r => /sluk_77/.test(r.textContent)), 15000); await sl(7000);
  const sk = await look('sluk_77');
  check(/^315/.test(sk.code) && sk.type === 'DV', 'FDV wording gives the type, the product the code – not what other FDV files were named ' + JSON.stringify(sk));
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error('error', e); process.exit(1); });
