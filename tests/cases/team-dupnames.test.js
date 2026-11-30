/* Two files with the same name, and the same document as different files (JP 2026-11-30): the card says which file has the same name, is
   not green until the names differ and offers what tells them apart (the PDF's headline, part 2); files with the same text but not the same
   bytes are a marked group in Duplikater that the button at the top leaves alone; almost the same text as a named file is a new version. Made-up PDFs only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 600, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tdn-'));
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
  const proj = path.join(tmp, 'p.json'); fs.writeFileSync(proj, JSON.stringify({ team: 'dctl', p: { name: 'Madeup site', no: '7', lines: [{ id: 'l1', code: '364', name: 'Madeup vifter', st: 'missing', t: 'DV' }] } }));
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
  const T1 = [[20, 'Madeup Vifte V100'], [10, 'Drift og vedlikehold for ventilasjonsvifte'], ...Array.from({ length: 14 }, (_, i) => [9, 'Linje ' + i + ' med testtekst om vifta som snurrer og blaser luft gjennom kanalen i bygget nummer ' + i])];
  const T2 = [[20, 'Madeup Vifte V200'], [10, 'Datablad for en helt annen vifte'], ...Array.from({ length: 14 }, (_, i) => [9, 'Annen tekst ' + i + ' om motoren og lageret og stromforbruket og stoyen fra modell to ' + (i * 7)])];
  const T3 = T1.map((r, i) => i === 5 ? [9, 'Endret linje i revisjon B med ny tekst om vifta'] : r);
  await pg.evaluate((L) => { const dt = new DataTransfer(); L.forEach(([n, rows, tail]) => dt.items.add(new File([window.__mkpdf([595, 842], rows), tail || ''], n, { type: 'application/pdf' })));
    const i = document.querySelector('input[data-dcfiles]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); },
    [['Madeup vifte A.pdf', T1], ['Madeup vifte B.pdf', T1, '\n% saved again\n'], ['Madeup vifte C.pdf', T2]]);
  /* the PDFs are read on the device: wait until every file has its fingerprint */
  const fps = async () => pg.evaluate(() => { const t = DocHost.Fe.tools(); const p = (t && t.dctl || [])[0]; return p ? p.files.map(f => [f.name, f.cc && f.cc.fp || '']) : []; });
  let ok = false; for (let i = 0; i < 60 && !ok; i++) { const x = await fps(); ok = x.length === 3 && x.every(y => y[1]); if (!ok) await sl(500); }
  const fp = await fps();
  check(ok && fp[0][1] === fp[1][1] && fp[0][1] !== fp[2][1], 'the same text gives the same fingerprint, other text another ' + JSON.stringify(fp));
  /* Duplikater: A and B are not the same file but have the same text – one group, marked, and not taken by the button at the top */
  /* the files were read after the popup opened on Give names: step 1 now shows that there is something to look at */
  await pg.evaluate(() => { if (!document.querySelector('.dc-freshov')) { const b = document.querySelector('.dc-freshline, [data-dcfreshopen]'); if (b) b.click(); } }); await sl(1200);
  const st1 = await pg.evaluate(() => (document.querySelector('.dc-freshov [data-dcstep="1"]') || {}).textContent || '');
  check(/Duplicates/.test(st1) && /1 left/.test(st1), 'step 1 says there is a group to look at ' + JSON.stringify(st1));
  await pg.evaluate(() => document.querySelector('.dc-freshov [data-dcstep="1"]').click()); await sl(900);
  const d1 = await pg.evaluate(() => ({ grp: [...document.querySelectorAll('.dc-freshov .dc-tdg')].map(g => ({ tx: g.classList.contains('dc-tdtx'), n: g.querySelectorAll('.dc-tdr').length, tag: (g.querySelector('.dc-tdgh .stt') || {}).textContent || '' })), all: !!document.querySelector('.dc-freshov [data-dcdupall]') }));
  if (process.env.SHOT) await pg.screenshot({ path: '/tmp/dup-tx.png' });
  check(d1.grp.length === 1 && d1.grp[0].tx && d1.grp[0].n === 2 && /same document/.test(d1.grp[0].tag) && !d1.all, 'same text, different file: one group marked “Looks like the same document”, no bulk button ' + JSON.stringify(d1));
  await pg.evaluate(() => document.querySelector('.dc-freshov [data-dcdupok]').click()); await sl(900);
  check(await pg.evaluate(() => !document.querySelector('.dc-freshov .dc-tdg')), '“They are different” takes the group away');
  /* Give names: A and C get the same code, type and description – C is not finished and says which file it clashes with */
  await pg.evaluate(() => { const s = document.querySelector('.dc-freshov [data-dcstep="2"]'); if (s) s.click(); }); await sl(900);
  const ids = await pg.evaluate(() => { const t = DocHost.Fe.tools(); const p = t.dctl[0]; const o = {}; p.files.forEach(f => { o[f.name.slice(-5, -4)] = f.id; }); return o; });
  const setUp = async (id, desc) => {
    await pg.evaluate((id) => { const r = document.querySelector('[data-dcnexp="' + id + '"]'); if (r) r.click(); }, id);
    await until(pg, (id) => !!document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card[data-dcnf="' + id + '"]'), 6000, id);
    for (let i = 0; i < 3; i++) {
      await pg.evaluate(() => { const s0 = document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcncode]'); if (s0.value !== '364') { s0.value = '364'; s0.dispatchEvent(new Event('change', { bubbles: true })); } }); await sl(600);
      await pg.evaluate(() => { const s1 = document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcntype]'); if (s1 && s1.value !== 'DV') { s1.value = 'DV'; s1.dispatchEvent(new Event('change', { bubbles: true })); } }); await sl(600);
      await pg.evaluate((d) => { const i = document.querySelector('.dcn-fpop:not(.ov-ghost) input[data-dcnv$=":desc"]'); if (i && i.value !== d) { i.value = d; i.dispatchEvent(new Event('change', { bubbles: true })); } }, desc); await sl(700);
      const v = await pg.evaluate(() => { const c = document.querySelector('.dcn-fpop:not(.ov-ghost)'); return c && c.querySelector('[data-dcncode]').value === '364' && (c.querySelector('[data-dcntype]') || {}).value === 'DV'; }); if (v) break;
    }
    await pg.keyboard.press('Escape'); await sl(600);
  };
  await setUp(ids.A, 'Madeup vifte'); await setUp(ids.C, 'Madeup vifte');
  await pg.evaluate((id) => document.querySelector('[data-dcnexp="' + id + '"]').click(), ids.C); await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), 6000); await sl(400);
  const c1 = await pg.evaluate(() => { const c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'); return { clash: (c.querySelector('.dcn-clash') || {}).textContent || '', good: c.classList.contains('dcn-good'), st: (c.querySelector('.dcn-head > .dc-st') || {}).textContent || '', use: (c.querySelector('[data-dcnuse]') || {}).textContent || '', offers: [...c.querySelectorAll('[data-dcncl]')].map(b => b.dataset.dcncl.split('|')[1]) }; });
  check(/Same name as/.test(c1.clash) && /Madeup vifte A\.pdf/.test(c1.clash) && !c1.good && /Same name/.test(c1.st) && /anyway/.test(c1.use), 'the card says which file has the same name, is not green and its button says “anyway” ' + JSON.stringify(c1));
  if (process.env.SHOT) { await pg.setViewport({ width: 1100, height: 900 }); await sl(400); await pg.screenshot({ path: '/tmp/clash-card.png' }); await pg.setViewport({ width: 393, height: 852 }); await sl(400); await pg.screenshot({ path: '/tmp/clash-phone.png' }); await pg.setViewport({ width: 1400, height: 900 }); await sl(300); }
  check(c1.offers.indexOf('h') >= 0 && c1.offers.indexOf('part') >= 0, 'it offers the headline from the PDF and “part 2” ' + JSON.stringify(c1.offers));
  const fit = await pg.evaluate(() => { const c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), r = c.getBoundingClientRect(); return [...c.querySelectorAll('.dcn-clash *')].every(e => { const q = e.getBoundingClientRect(); return !q.width || (q.left >= r.left - 1 && q.right <= r.right + 1); }); });
  check(fit, 'nothing in the same-name box reaches past the card');
  await pg.keyboard.press('Escape'); await sl(600);
  const row = await pg.evaluate((id) => (document.querySelector('[data-dcnexp="' + id + '"]') || {}).textContent || '', ids.C);
  check(/Same name as Madeup vifte A\.pdf/.test(row), 'the list row says it too ' + JSON.stringify(row));
  await pg.evaluate((id) => document.querySelector('[data-dcnexp="' + id + '"]').click(), ids.C); await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcncl$="|h"]'), 6000);
  await pg.evaluate(() => document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcncl$="|h"]').click()); await sl(1000);
  const c2 = await pg.evaluate(() => { const c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'); return { clash: !!c.querySelector('.dcn-clash'), good: c.classList.contains('dcn-good'), desc: (c.querySelector('input[data-dcnv$=":desc"]') || {}).value }; });
  check(!c2.clash && c2.good && /V200/.test(c2.desc), 'one tap on the headline makes the names different and the card green ' + JSON.stringify(c2));
  await pg.keyboard.press('Escape'); await sl(500);
  /* A gets its name; a new file with almost the same text is offered as a new version of it */
  await pg.evaluate((id) => document.querySelector('[data-dcnexp="' + id + '"]').click(), ids.A); await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcnuse]'), 6000);
  await pg.click('.dcn-fpop:not(.ov-ghost) [data-dcnuse]'); await sl(2500); await pg.keyboard.press('Escape'); await sl(500); await pg.keyboard.press('Escape'); await sl(500);
  /* B gets the same name as A again: downloading the files asks first, instead of quietly calling one of them "(2)" */
  await pg.evaluate(() => { if (!document.querySelector('.dc-freshov')) { const b = document.querySelector('.dc-freshline, [data-dcfreshopen]'); if (b) b.click(); } }); await sl(1000);
  await pg.evaluate(() => { const s2 = document.querySelector('.dc-freshov [data-dcstep="2"]'); if (s2) s2.click(); const a = document.querySelector('.dc-freshov [data-dcff="all"]'); if (a) a.click(); }); await sl(800);
  await setUp(ids.B, 'Madeup vifte'); await pg.keyboard.press('Escape'); await sl(500); await pg.evaluate(() => { const l = document.querySelector('.dc-freshov [data-dcfreshlater]'); if (l) l.click(); }); await sl(600);
  await pg.evaluate(() => { const pid = DocHost.Fe.tools().dctl[0].id, a = JSON.parse(localStorage.getItem('dash.dcDl') || '{}'); a[pid] = { files: 1 }; localStorage.setItem('dash.dcDl', JSON.stringify(a)); });
  await pg.evaluate(() => document.querySelector('.dc-fsteps [data-dctab="end"]').click()); await sl(900);   /* Download is in the report, from the last step */
  await pg.evaluate(() => { const r = document.querySelector('[data-dctab="report"]'); if (r) r.click(); }); await sl(900);
  await pg.evaluate(() => { const m = document.querySelector('[data-dcdlm]'); if (m) m.click(); }); await sl(600);
  await pg.evaluate(() => { const g = document.querySelector('[data-dcdlgo]'); if (g) g.click(); });
  const ask = await until(pg, () => /same name/.test((document.querySelector('.ask-ov') || {}).textContent || ''), 6000);
  const askT = await pg.evaluate(() => (document.querySelector('.ask-ov') || {}).textContent || '');
  check(ask && /2 files have the same name/.test(askT) && /Download anyway/.test(askT) && /Show the files/.test(askT), 'downloading files with the same name asks first ' + JSON.stringify(askT));
  await pg.evaluate(() => { const n = document.querySelector('.ask-ov .ask-no'); if (n) n.click(); }); await sl(600);
  await pg.evaluate(() => document.querySelector('.dc-fsteps [data-dctab="lev"]').click()); await sl(900);
  await pg.evaluate((T3) => { const dt = new DataTransfer(); dt.items.add(new File([window.__mkpdf([595, 842], T3)], 'Madeup vifte rev B.pdf', { type: 'application/pdf' })); const i = document.querySelector('input[data-dcfiles]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); }, T3);
  let vid = ''; for (let i = 0; i < 60 && !vid; i++) { vid = await pg.evaluate(() => { const t = DocHost.Fe.tools(); const f = t.dctl[0].files.filter(x => /rev B/.test(x.name) && x.cc && x.cc.sh)[0]; return f ? f.id : ''; }); if (!vid) await sl(500); }
  await pg.evaluate(() => { const b = document.querySelector('.dc-freshline, [data-dcfreshopen]'); if (b) b.click(); }); await sl(1200);
  await pg.evaluate((id) => { const r = document.querySelector('[data-dcnexp="' + id + '"]'); if (r) r.click(); }, vid); await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), 6000); await sl(400);
  const ver = await pg.evaluate(() => (document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-ver') || {}).textContent || '');
  check(/New version of/.test(ver) && /364 DV/.test(ver), 'almost the same text as a named file: “New version of …?” ' + JSON.stringify(ver));
  /* the very same file twice (same bytes) getting the same name: the card says it is the same file and offers to remove the copy (JP 2026-11-30 13:22) */
  await pg.keyboard.press('Escape'); await sl(500);
  await pg.evaluate((T) => { const bl = window.__mkpdf([595, 842], T), dt = new DataTransfer(); dt.items.add(new File([bl], 'Madeup kopi X.pdf', { type: 'application/pdf' })); dt.items.add(new File([bl], 'Madeup kopi Y.pdf', { type: 'application/pdf' }));
    const i = document.querySelector('input[data-dcfiles]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); }, T2.map(r => [r[0], r[1] + ' kopi']));
  await sl(3000); await pg.evaluate(() => { const l = document.querySelector('.dc-freshov [data-dcfreshlater]'); if (l) l.click(); }); await sl(600);
  const ids2 = await pg.evaluate(() => { const o = {}; DocHost.Fe.tools().dctl[0].files.forEach(f => { if (/kopi [XY]/.test(f.name)) o[f.name.slice(-5, -4)] = f.id; }); return o; });
  check(await pg.evaluate((x) => { const F = DocHost.Fe.tools().dctl[0].files, a = F.find(f => f.id === x.X), b2 = F.find(f => f.id === x.Y); return !!(a && b2 && a.h && a.h === b2.h); }, ids2), 'the two copies have the same fingerprint of their bytes');
  await pg.evaluate(() => { const b = document.querySelector('.dc-freshline, [data-dcfreshopen]'); if (b) b.click(); }); await sl(1200);
  await pg.evaluate(() => { const s = document.querySelector('.dc-freshov [data-dcstep="2"]'); if (s) s.click(); }); await sl(900);
  await setUp(ids2.X, 'Madeup kopi'); await setUp(ids2.Y, 'Madeup kopi');
  await pg.evaluate((id) => document.querySelector('[data-dcnexp="' + id + '"]').click(), ids2.Y); await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), 6000); await sl(400);
  const same = await pg.evaluate(() => { const c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), q = c.querySelector('.dcn-clash'); return { t: q ? q.textContent : '', same: !!(q && q.classList.contains('dcn-same')), rm: !!c.querySelector('.dcn-same [data-dcfdel]'), part: /part \d/.test(q ? q.textContent : '') }; });
  check(same.same && /same file as/.test(same.t) && /Madeup kopi X\.pdf/.test(same.t) && same.rm && !same.part, 'exact copies: “This is the same file as …”, Remove this copy, no “part 2” ' + JSON.stringify(same));
  await pg.keyboard.press('Escape'); await sl(400);
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); done();
})().catch(e => { console.error(e); check(false, String(e)); done(); });
