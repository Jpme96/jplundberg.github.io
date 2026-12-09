/* The file card fits its popup at every size (JP 2026-11-29 13:13: on his Mac a long name pushed the bin past the card's edge). Long
   realistic names, Team's new-files box in a project and the naming tool, in Norwegian and English, from a small phone to a big screen –
   including low laptop windows that get the compact card. Nothing may reach past the card, and the card not past its popup. The bin is
   at the top beside Open; "Use this name" sits under the new name. cmd's tool: doc-card-edges. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 460, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tcf-'));
function pdf(lines) {
  const esc = s => s.replace(/[\\()]/g, m => '\\' + m);
  const body = 'BT /F1 24 Tf 60 780 Td (' + esc(lines[0]) + ') Tj ET\n' + lines.slice(1).map((l, i) => 'BT /F1 11 Tf 60 ' + (740 - 18 * i) + ' Td (' + esc(l) + ') Tj ET').join('\n');
  return build(['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    '<< /Length ' + Buffer.byteLength(body, 'latin1') + ' >>\nstream\n' + body + '\nendstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>']);
}
function build(objs) {
  let out = '%PDF-1.4\n'; const off = [];
  objs.forEach((o, i) => { off.push(Buffer.byteLength(out, 'latin1')); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const x = Buffer.byteLength(out, 'latin1');
  out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + off.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF\n';
  return Buffer.from(out, 'latin1');
}
/* the first file is a real PDF, so the card shows page 1 and the quick buttons beside the fields (JP 2026-12-08: that column ran past the card and cut «Samme som før») */
const PDF64 = pdf(['BRANNINSTRUKS', 'Testprodukt spjeld', 'Varsle, redde, slukke']).toString('base64');
const NAMES = ['Testprodukt spjeld FDV-dokumentasjon drift og vedlikehold 1 (test 1) Testfirma AS.pdf', 'Testprodukt sluk samsvarserklaering med lang beskrivelse 6 (test 6) Testfirma AS.pdf', 'Kort.pdf'];
const SIZES = [[360, 740], [393, 852], [768, 1024], [1180, 640], [1280, 720], [1512, 862], [1920, 1080]];
/* every visible thing in the open card inside the card, and the card inside its popup */
const edges = pg => pg.evaluate(() => {
  const pop = document.querySelector('.dcn-fpop:not(.ov-ghost)'); if (!pop) return { none: 1 };
  const sh = pop.querySelector('.dcn-fsheet').getBoundingClientRect(), c = pop.querySelector('.dcn-card'), cr = c.getBoundingClientRect(), bad = [];
  if (cr.right > sh.right + 1 || cr.left < sh.left - 1) bad.push('card past its popup');
  const cs = getComputedStyle(c), inR = cr.right - parseFloat(cs.borderRightWidth);
  [...c.querySelectorAll('button, input, select, code, .stt, b, small, label, p, a, .dcn-pg')].forEach(e => { if (!e.offsetParent) return; const r = e.getBoundingClientRect(); if (r.width && (r.right > inR + 1 || r.left < cr.left - 1)) bad.push(((e.textContent || '').trim() || e.className).slice(0, 28)); });
  [...c.querySelectorAll('.dcn-qa .pill-btn')].forEach(e => { if (e.offsetParent && e.scrollWidth > e.clientWidth + 1) bad.push('cut: ' + e.textContent.trim().slice(0, 28)); });
  const head = c.querySelector('.dcn-head'), bin = c.querySelector('[data-dcfdel]'), use = c.querySelector('[data-dcnuse], [data-dcnfill]'), code = c.querySelector('.dcn-sug code');
  return { bad: [...new Set(bad)], binTop: !!(bin && head && head.contains(bin)), under: !!(use && code && use.getBoundingClientRect().top >= code.getBoundingClientRect().bottom - 1) };
});
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const pg = await b.newPage(); await pg.setViewport({ width: 1280, height: 800 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.setCookie({ name: 'who', value: 'owner%40x.no', domain: 'localhost', path: '/' });
  await pg.evaluateOnNewDocument(() => { if (!localStorage.getItem('team.lang')) localStorage.setItem('team.lang', 'nb'); });
  await pg.goto(T); await pg.waitForSelector('form[data-form=setup]');
  await pg.type('input[name=name]', 'JP'); await pg.type('input[name=pass]', 'owner-pass-1'); await pg.type('input[name=pass2]', 'owner-pass-1');
  await pg.click('button[type=submit]'); await until(pg, () => !!document.querySelector('.t-tabs'), 20000);
  const proj = path.join(tmp, 'p.json'); fs.writeFileSync(proj, JSON.stringify({ team: 'dctl', p: { name: 'Madeup skole rehabilitering', no: '7', lines: [{ id: 'a1', code: '360', name: 'Luftbehandling', st: 'missing', t: 'DV' }] } }));
  await pg.goto(T + '#docs'); await pg.waitForSelector('[data-act=settings]'); await pg.evaluate(() => document.querySelector('[data-act=settings]').click());
  await pg.waitForSelector('[data-settab=team]'); await pg.evaluate(() => document.querySelector('[data-settab=team]').click()); await sl(500);
  await (await pg.$('input[data-dcimport]')).uploadFile(proj); await sl(2500);
  const addFiles = (sel) => pg.evaluate((N, sel, P) => { const dt = new DataTransfer(), raw = Uint8Array.from(atob(P), c => c.charCodeAt(0)); N.forEach((nm, i) => dt.items.add(new File([i === 0 ? raw : '%PDF made up ' + nm], nm, { type: 'application/pdf' }))); const i = document.querySelector(sel); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); }, NAMES, sel, PDF64);
  const openCard = (rowSel) => pg.evaluate(sel => { const r = [...document.querySelectorAll(sel)].filter(x => x.offsetParent).find(x => /spjeld/.test(x.textContent)); if (r) r.querySelector('[data-dcnexp]').click(); return !!r; }, rowSel);
  for (const lang of ['nb', 'en']) {
    await pg.evaluate(l => localStorage.setItem('team.lang', l), lang);
    for (const place of ['project', 'tool']) {
      await pg.setViewport({ width: 1280, height: 800 });
      await pg.goto(T + '#docs'); await pg.reload(); await until(pg, () => !!document.querySelector('[data-dcopen]'));
      let rowSel;
      if (place === 'project') {
        await pg.evaluate(() => document.querySelector('[data-dcopen]').click()); await sl(900); await pg.evaluate(() => document.querySelector('.dc-fsteps [data-dctab="lev"]').click()); await sl(500);
        if (lang === 'nb') { await addFiles('input[data-dcfiles]'); await until(pg, () => !!document.querySelector('.dc-fresh .dcn-row [data-dcnexp]'), 10000); }
        else { await pg.evaluate(() => { const g = document.querySelector('[data-dcfreshopen]'); if (g) g.click(); }); await until(pg, () => !!document.querySelector('.dc-fresh .dcn-row [data-dcnexp]'), 8000); await pg.evaluate(() => { const a = [...document.querySelectorAll('.dc-fresh [data-dcfft], .dc-fresh .dc-chip, .dc-fresh button')].find(x => /^(All|Alle)\b/.test(x.textContent.trim())); if (a) a.click(); }); await sl(600); }
        rowSel = '.dc-fresh .dcn-row, .dx-ren .dcn-row';
      } else {
        await pg.evaluate(() => document.querySelector('[data-dxtool="ren"]').click()); await sl(600); await addFiles('input[data-dxrenf]');
        await until(pg, () => document.querySelectorAll('.dx-ren .dcn-row [data-dcnexp]').length >= 3, 10000); rowSel = '.dx-ren .dcn-row';
      }
      await sl(800);
      if (!(await openCard(rowSel))) { check(false, lang + ' ' + place + ': the file card opens'); continue; }
      await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), 6000);
      for (const [w, h] of SIZES) {
        await pg.setViewport({ width: w, height: h }); await sl(600);   /* a change of isMobile would reload the page – widths alone */
        const e = await edges(pg);
        check(!e.none && !e.bad.length && e.binTop && e.under, lang + ' ' + place + ' ' + w + '×' + h + ': the card fits – nothing past its edge, the bin at the top, the button under the new name ' + JSON.stringify(e));
      }
      /* one size for every file on a PC (JP 2026-12-08 «the pop-up is not constant») */
      await pg.setViewport({ width: 1512, height: 862 }); await sl(600);
      const sz = () => pg.evaluate(() => { const r = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-fsheet').getBoundingClientRect(); return 'w' + Math.round(r.width) + ' top' + Math.round(r.top); });   /* width and top stay; the height follows the card (JP 2026-12-09) */
      const s1 = await sz(); await pg.evaluate(() => { const n = document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcnfgo]:not([disabled]):last-of-type') || [...document.querySelectorAll('.dcn-fpop:not(.ov-ghost) [data-dcnfgo]:not([disabled])')].pop(); if (n) n.click(); }); await sl(900);
      const s2 = await sz();
      check(s1 === s2, lang + ' ' + place + ': the file card keeps its width and its top from one file to the next ' + s1 + ' / ' + s2);
    }
  }
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error('error', e); process.exit(1); });
