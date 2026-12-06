/* Drawings sent as PDFs with ordinary names (JP 2026-11-29 18:39 – his A3 sales plan was named as a document): clear signs (A3 or landscape, a scale
   bar, rooms with areas, a title block) switch the file to the drawing rule by itself, with its floor, discipline and drawing type from the title
   block offered and "It is a document" to go back; fewer signs ask on the card ("Name it as a drawing" / "No, it is a document") and the card is
   not finished until you answer; an A3 list and an A4 datasheet with a dimension sketch stay documents. Made-up PDFs only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 520, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tdw-'));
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
  await pg.evaluate(() => {
    const pdf = window.__mkpdf; const A3 = [842, 1191], A4 = [595, 842], long = 'Dette er en testfil uten ekte innhold og teksten er lang slik at den ligner et salgsforbehold om areal og leveranse.';
    const files = [
      ['Q12-345_C0101.pdf', A3, [[22, 'Madeupgata 5'], [16, 'C0101'], [10, '2-Roms'], [10, '2. Etasje'], [10, 'BRA: 50,2m2'], [8, long], [8, long], [8, long], [8, long], [8, 'Tegningsnr: Q12-345-P-03'], [8, 'Byggherre: Madeup Eiendom AS'], [8, 'Arkitekt: Madeup Arkitekter AS'], [8, 'Nord'], [8, 'Plan Oppriss'], [8, '0m 1m 2m 3m 4m 5m'], [8, 'Sov 1'], [8, '10,4 m2'], [8, 'Bad'], [8, '4,3 m2'], [8, 'Stue / Kjokken'], [8, '20,5 m2']]],
      ['dokumentliste_A3.pdf', A3, [[20, 'Dokumentliste'], [10, 'Rev. 3'], [9, 'Madeup ventil datablad'], [9, 'Madeup pumpe FDV'], [9, 'Madeup vifte samsvarserklaering'], [9, long]]],
      ['armatur_datablad.pdf', A4, [[24, 'PRODUKTDATABLAD'], [18, 'Madeup armatur L200'], [10, 'Malskisse, mal i mm'], [10, 'Scale 1:2'], [10, 'Rev. 2'], [10, long]]],
      ['C-201.pdf', A4, [[16, 'Madeup skole'], [10, 'Tegningsnr: 201'], [10, 'Tegnet: AB'], [10, 'Kontrollert: CD'], [10, long]]]];
    const dt = new DataTransfer(); files.forEach(([n, sz, rows]) => dt.items.add(new File([pdf(sz, rows)], n, { type: 'application/pdf' })));
    const i = document.querySelector('input[data-dcfiles]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await until(pg, () => !!document.querySelector('.dc-fresh .dcn-row [data-dcnexp]'), 10000);
  await sl(7000);   /* the PDFs are read in the background */
  const rowText = re => pg.evaluate(re => { const r = [...document.querySelectorAll('.dc-fresh .dcn-row')].filter(x => x.offsetParent).find(x => new RegExp(re).test(x.textContent)); return r ? r.textContent : ''; }, re);
  const look = async (re) => { await pg.evaluate(re => { const r = [...document.querySelectorAll('.dc-fresh .dcn-row')].filter(x => x.offsetParent).find(x => new RegExp(re).test(x.textContent)); r.querySelector('[data-dcnexp]').click(); }, re); await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), 5000); await sl(500);
    return pg.evaluate(() => { const c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), v = s => (c.querySelector(s) || {}).value || '';
      return { kind: v('select[data-dcnk]'), floor: v('select[data-dcnv$=":floor"]'), disc: v('select[data-dcnv$=":disc"]'), dtype: v('select[data-dcnv$=":dtype"]'), ask: !!c.querySelector('.dcn-kdq:not(.on)'), back: !!c.querySelector('.dcn-kdq.on [data-dcnkdw$=":doc"]'), good: c.classList.contains('dcn-good'), name: (c.querySelector('.dcn-sug code') || {}).textContent }; }); };
  const shut = async () => { await pg.keyboard.press('Escape'); await sl(600); };
  const a = await look('C0101');
  check(a.kind === 'drawing' && a.back && !a.ask, 'an A3 plan with a scale bar and rooms with areas becomes a drawing by itself, with "It is a document" ' + JSON.stringify(a));
  check(a.floor === 'H02' && a.disc === 'A' && a.dtype === 'P', 'its floor, discipline and drawing type come from the title block ' + JSON.stringify(a));
  /* the drawing's running number (JP 2026-11-30 14:27): from the title block, your own when typed, back to the title block's when emptied */
  const runOf = () => pg.evaluate(() => { const c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), i = c.querySelector('input[data-dcnv$=":run"]'); return { v: i ? i.value : null, num: i ? i.inputMode : '', name: (c.querySelector('.dcn-nn, .dcn-new, [data-dcnnew]') || c).textContent }; });
  const r0 = await runOf();
  check(r0.v === '03' && r0.num === 'numeric' && /-P-03\b/.test(r0.name), 'the drawing has a Løpenummer field with the number from its title block ' + JSON.stringify({ v: r0.v, num: r0.num, has: /-P-03/.test(r0.name) }));
  const setRun = async (x) => { await pg.evaluate((x) => { const i = document.querySelector('.dcn-fpop:not(.ov-ghost) input[data-dcnv$=":run"]'); i.value = x; i.dispatchEvent(new Event('change', { bubbles: true })); }, x); await sl(900); };
  await setRun('7'); const r1 = await runOf();
  check(r1.v === '07' && /-P-07\b/.test(r1.name), 'your own number goes into the name, two digits ' + JSON.stringify({ v: r1.v, has: /-P-07/.test(r1.name) }));
  await setRun(''); const r2 = await runOf();
  check(r2.v === '03', 'emptied: back to the title block\'s number ' + JSON.stringify({ v: r2.v }));
  /* the building number on a card is that file's own (JP 2026-11-30 15:35: it went on to the next drawing), and typing never moves the card */
  const bnoTop = () => pg.evaluate(() => { const i = document.querySelector('.dcn-fpop:not(.ov-ghost) input[data-dcnpvf$=":bno"]'), j = document.querySelector('.dcn-fpop:not(.ov-ghost) select[data-dcnv$=":floor"]'); return i && j ? [Math.round(i.getBoundingClientRect().top), Math.round(j.getBoundingClientRect().top)] : null; });
  const t0 = await bnoTop();
  await pg.evaluate(() => { const i = document.querySelector('.dcn-fpop:not(.ov-ghost) input[data-dcnpvf$=":bno"]'); i.value = '1004'; i.dispatchEvent(new Event('change', { bubbles: true })); }); await sl(900);
  const t1 = await bnoTop(), nm = await pg.evaluate(() => (document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card') || {}).textContent || '');
  check(t0 && t1 && t0[0] === t1[0] && Math.abs(t1[0] - t1[1]) < 30 && /1004-H02-A-/.test(nm), 'the building number goes into this name, and the field stays where it was, level with the others ' + JSON.stringify([t0, t1]));
  const shared = await pg.evaluate(() => { const t = DocHost.Fe.tools(); const p = (t.dctl || [])[0]; return p ? p.bid || '' : null; });
  check(shared === '' || shared == null, 'it is not made the building number of every file ' + JSON.stringify(shared));
  await pg.click('.dcn-fpop:not(.ov-ghost) [data-dcnkdw$=":doc"]'); await sl(900);
  const a2 = await pg.evaluate(() => (document.querySelector('.dcn-fpop:not(.ov-ghost) select[data-dcnk]') || {}).value);
  check(a2 === 'doc', '"It is a document" takes it back – and it stays that way ' + a2); await shut();
  const t = await look('dokumentliste_A3');
  check(t.kind === 'doc' && !t.ask && !t.back, 'an A3 list without drawing signs stays a document, no question ' + JSON.stringify(t)); await shut();
  const d = await look('armatur_datablad');
  check(d.kind === 'doc' && !d.ask && !d.back, 'an A4 datasheet with a dimension sketch stays a document, no question ' + JSON.stringify(d)); await shut();
  check(/Drawing or document\?/.test(await rowText('C-201')), 'a file that might be a drawing says so in the list');
  const m = await look('C-201');
  check(m.kind === 'doc' && m.ask && !m.good, 'fewer signs: the card asks "drawing or document" and is not finished until you answer ' + JSON.stringify(m));
  await pg.click('.dcn-fpop:not(.ov-ghost) [data-dcnkdw$=":drawing"]'); await sl(900);
  const m2 = await pg.evaluate(() => { const c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'); return { kind: c.querySelector('select[data-dcnk]').value, ask: !!c.querySelector('.dcn-kdq:not(.on)') }; });
  check(m2.kind === 'drawing' && !m2.ask, '"Name it as a drawing" switches it, the question is gone ' + JSON.stringify(m2));
  const fits = await pg.evaluate(() => { const c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), r = c.getBoundingClientRect(); return [...c.querySelectorAll('*')].every(e => { const q = e.getBoundingClientRect(); return !q.width || (q.left >= r.left - 1 && q.right <= r.right + 1); }); });
  check(fits, 'nothing on the card reaches past its edge');
  await shut();
  /* the same in the one-off tool "Give files the right names" (JP 19:09 "does it work in the project, and when documents come from a link?") */
  await pg.goto(T + '#docs'); await pg.reload(); await until(pg, () => !!document.querySelector('[data-dxtool="ren"]')); await pg.evaluate(MK);
  await pg.evaluate(() => document.querySelector('[data-dxtool="ren"]').click()); await sl(700);
  await pg.evaluate(() => { const dt = new DataTransfer(); dt.items.add(new File([window.__mkpdf(window.__A3, window.__plan('D0303', 3))], 'Q99-111_D0303.pdf', { type: 'application/pdf' })); const i = document.querySelector('input[data-dxrenf]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); });
  await until(pg, () => !!document.querySelector('.dx-ren .dcn-row, .dx-ren .dcn-card'), 10000); await sl(6000);
  const tk = await pg.evaluate(() => { const c = document.querySelector('.dx-ren .dcn-card, .dcn-fpop:not(.ov-ghost) .dcn-card'); if (!c) { const r = document.querySelector('.dx-ren .dcn-row'); return { row: r ? r.textContent : '' }; } return { kind: c.querySelector('select[data-dcnk]').value, floor: (c.querySelector('select[data-dcnv$=":floor"]') || {}).value }; });
  check(tk.kind === 'drawing' && tk.floor === 'H03' || /Drawing/.test(tk.row || ''), 'in the naming tool the drawing is recognised too ' + JSON.stringify(tk));
  /* a contractor's upload link: the file lands in the project's Levering, marked new, and is recognised when the naming box opens */
  const SITE = 'http://localhost:' + (process.env.PORT || 8770) + '/';
  await pg.goto(T + '#files'); await pg.waitForSelector('[data-act=uplink]'); await pg.click('[data-act=uplink]'); await pg.waitForSelector('form[data-form=uplink]');
  await pg.select('select[name=pid]', await pg.$eval('select[name=pid] option:nth-child(2)', o => o.value));
  await pg.click('form[data-form=uplink] button[type=submit]'); await pg.waitForSelector('#invLink');
  const link = await pg.$eval('#invLink', e => e.value);
  const con = await (await b.createBrowserContext()).newPage(); await con.setRequestInterception(true);
  con.on('request', async r => { const u = r.url(); if (u.includes('/upload/api/')) { const res = await new Promise(ok => { const q = http.request(T.replace(/\/$/, '') + '/api/up/' + u.split('/upload/api/')[1], { method: r.method(), headers: { 'content-type': 'application/json', cookie: 'noauth=1' } }, rs => { let d = ''; rs.on('data', c => d += c); rs.on('end', () => ok({ status: rs.statusCode, body: d })); }); q.on('error', () => ok({ status: 0, body: '' })); if (r.postData()) q.write(r.postData()); q.end(); }); return r.respond({ status: res.status, contentType: 'application/json', body: res.body }); } r.continue(); });
  con.on('pageerror', e => errs.push('upload page: ' + e.message));
  await con.evaluateOnNewDocument(() => { try { if (location.pathname.indexOf('/upload/') === 0) localStorage.setItem('up.lang', 'en'); } catch (e) {} });   /* the link page is Norwegian by default (JP 2026-12-06) – this test reads its English */
  await con.goto(SITE + 'upload/' + link.slice(link.indexOf('#'))); await until(con, () => !!document.getElementById('pick'), 10000); await con.evaluate(MK);
  const dfile = path.join(tmp, 'R77-222_E0404.pdf'); const bytes = await con.evaluate(async () => Array.from(new Uint8Array(await window.__mkpdf(window.__A3, window.__plan('E0404', 4)).arrayBuffer())));
  fs.writeFileSync(dfile, Buffer.from(bytes));
  await (await con.$('#pick')).uploadFile(dfile); await sl(400); await con.click('#send'); await sl(300);
  await con.type('#who', 'Madeup Kontraktor'); await con.click('#send');
  check(await until(con, () => /1 file was sent/.test(document.body.innerText), 15000), 'the contractor sends a made-up drawing on the link');
  const tp = await pg.evaluate(() => ((DocHost.Fe.tools().dctl || [])[0] || {}).id);
  await pg.goto(T + '#dc=' + tp); await sl(800); await pg.evaluate(() => { const s2 = document.querySelector('.dc-fsteps [data-dctab="lev"]'); s2 && s2.click(); });
  check(await until(pg, () => ((DocHost.Fe.tools().dctl || [])[0].files || []).some(f => /E0404/.test(f.name) && f.nw), 25000), 'the file from the link is in Levering, marked new');
  await until(pg, () => !!document.querySelector('.dc-freshline'), 6000); await pg.evaluate(() => document.querySelector('.dc-freshline').click()); await sl(1000);
  await pg.evaluate(() => { const ff = document.querySelector('.dc-freshov [data-dcff="new"]'); ff && ff.click(); }); await sl(6000);
  const lk = await look('E0404');
  check(lk.kind === 'drawing' && lk.floor === 'H04' && lk.disc === 'A' && lk.dtype === 'P', 'the drawing from the link is recognised, with its floor from the title block ' + JSON.stringify(lk));
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error('error', e); process.exit(1); });
