/* The naming tool for big batches (JP 2026-12-07 16:42 «do all» – about 1000 files a day): the tool keeps its files on the device,
   Shift-click picks a range, «Select similar», pick by state, keys on the card, page 1 of the PDF on the card, «Same as the one before»,
   «Skip finished», «Not FDV», groups, search, the day's count, a name part for all picked, the PDF headlines for all. Made-up data only. */
const fs = require('fs'), os = require('os'), path = require('path');
const { open, go, sl } = require('../lib/browser'); const { check, done } = require('../lib/check');
/* a tiny real PDF with text (one page, Helvetica) */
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
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dbatch-'));
const mk = (n, lines) => { const f = path.join(dir, n); fs.writeFileSync(f, pdf(lines)); return f; };
(async () => {
  const { b, p } = await open(1280);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.evaluate(() => { const t = Features.tools(); t.dckrav = []; t.dctl = []; delete t.fdvlearn; Features.saveTools(t); try { localStorage.removeItem('dcn.day'); localStorage.removeItem('dcn.grp'); } catch (e) {} });
  await go(p, 'work/', 2500);
  const openTool = async () => { await p.evaluate(() => PageTabs.show('doc')); await sl(300); await p.evaluate(() => document.querySelector('[data-dxtool="ren"]').click()); await sl(500); };
  await openTool();
  const names = ['Zorbix pumpe A.pdf', 'Zorbix pumpe B.pdf', 'Zorbix pumpe C.pdf', 'Quilt ventil D.pdf', 'Quilt ventil E.pdf', '4ce2d0fd-1a2b-4c3d-9e8f-0123456789ab.pdf'];
  await (await p.$('input[data-dxrenf]')).uploadFile(...names.map((n, i) => mk(n, ['Madeup headline ' + i, 'Produsent Zorbfirma AS', 'Text for ' + n])));
  await sl(3500);
  const rows = () => p.evaluate(() => [...document.querySelectorAll('.dx-tov .dcn-files > .dcn-row.dcn-c')].filter(x => x.offsetParent).map(x => x.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)));
  check((await rows()).length === 6, 'six files in the list ' + (await rows()).length);

  /* search hides rows on the page, nothing is drawn again (#10) */
  const d0 = await p.evaluate(() => window.__dcDraws || 0);
  await p.type('input[data-dcnq]', 'quilt'); await sl(200);
  const r1 = await rows(), d1 = await p.evaluate(() => window.__dcDraws || 0);
  check(r1.length === 2 && r1.every(x => /Quilt/.test(x)) && d1 === d0, 'the search shows only the matching files, without drawing the list again ' + JSON.stringify({ r1, draws: d1 - d0 }));
  await p.evaluate(() => { const i = document.querySelector('input[data-dcnq]'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); }); await sl(150);
  const sg = await p.evaluate(async () => { const b = document.querySelector('[data-dcnpks="sug"]'); if (!b) return { none: 1 }; const n = +(b.textContent.match(/\((\d+)\)/) || [])[1]; b.click(); await new Promise(r => setTimeout(r, 400)); const got = DocNaming.picked().length; document.querySelector('[data-dcnpks="none"]').click(); await new Promise(r => setTimeout(r, 300)); return { n, got, all: document.querySelectorAll('.dx-tov .dcn-files > .dcn-row.dcn-c').length }; });
  check(sg.none || (sg.got === sg.n && sg.n < sg.all), '«Those with a suggestion (n)» picks exactly those n ' + JSON.stringify(sg));

  /* group by how far it has come (#9) */
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  await p.select('select[data-dcngrp]', 'st');
  const gh = await p.evaluate(async () => { for (let i = 0; i < 50; i++) { const g = [...document.querySelectorAll('.dx-tov .dcn-gh b')].map(x => x.textContent); if (g.length) return g; await new Promise(r => setTimeout(r, 150)); } return []; });
  check(gh.length >= 1, 'grouping puts a heading over each group ' + JSON.stringify(gh));
  await p.select('select[data-dcngrp]', ''); await sl(300);

  /* Shift-click picks everything between (#1) */
  const boxes = await p.$$('.dx-tov .dcn-files [data-dcnpk]');
  await boxes[0].click(); await sl(250);
  const bx2 = await p.$$('.dx-tov .dcn-files [data-dcnpk]');
  await p.keyboard.down('Shift'); await bx2[3].click(); await p.keyboard.up('Shift'); await sl(300);
  const npk = await p.evaluate(() => DocNaming.picked().length);
  check(npk === 4, 'Shift-click picks the four files from the first to the fourth ' + npk);

  /* a name part for all picked (#5), with Undo */
  await p.evaluate(() => document.querySelector('[data-dcnpart]').click()); await sl(300);
  await p.select('.dcn-bulk select[data-ptk]', 'desc'); await p.type('.dcn-bulk input[data-ptv]', 'Felles del'); await p.evaluate(() => document.querySelector('.dcn-bulk [data-ptgo]').click()); await sl(400);
  const pt = await p.evaluate(() => [...document.querySelectorAll('.dx-tov .dcn-files > .dcn-row.dcn-c')].filter(x => /felles del/.test(x.dataset.dcnq || '')).length);
  check(pt === 4, 'the description is set on the four picked files ' + pt);
  /* the PDF headlines for all picked (#8) */
  const hdb = await p.evaluate(() => !!document.querySelector('[data-dcnpkhd]'));
  if (hdb) { await p.evaluate(() => document.querySelector('[data-dcnpkhd]').click()); await sl(400); }
  const hd = await p.evaluate(() => [...document.querySelectorAll('.dx-tov .dcn-files > .dcn-row.dcn-c')].filter(x => /madeup headline/.test(x.dataset.dcnq || '')).length);
  check(hdb && hd >= 3, 'the PDFs\' headlines become the descriptions of the picked files ' + JSON.stringify({ hdb, hd }));
  await p.evaluate(() => document.querySelector('[data-dcnpks="none"]').click()); await sl(300);

  /* select similar (#2): files whose name starts the same */
  await p.evaluate(() => [...document.querySelectorAll('.dx-tov .dcn-row.dcn-c')].find(x => /Zorbix pumpe A/.test(x.textContent)).querySelector('[data-dcnexp]').click()); await sl(700);
  const pg = await p.evaluate(async () => { for (let i = 0; i < 40; i++) { const g = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-pg img'); if (g) return g.naturalWidth > 100; await new Promise(r => setTimeout(r, 150)); } return false; });
  check(pg, 'the card shows page 1 of the PDF (#7)');
  check(await p.evaluate(() => { const b = document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcnskip]'); return !!b && b.getAttribute('aria-pressed') === 'true' && /Only unfinished/.test(b.textContent); }), 'the card has «Only unfinished», on by default and with its words (#12)');
  await p.evaluate(() => document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcnskip]').click()); await sl(500);
  check(await p.evaluate(() => { const b = document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcnskip]'); return b.getAttribute('aria-pressed') === 'false' && localStorage.getItem('dcn.skip') === '0' && /^File /.test(document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-fpos').textContent); }), 'one tap turns «Only unfinished» off');
  await p.evaluate(() => document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcnskip]').click()); await sl(500);
  await p.evaluate(() => document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcnsim]').click()); await sl(300);
  const sims = await p.evaluate(() => [...document.querySelectorAll('.dcn-fpop:not(.ov-ghost) [data-dcnsimw]')].map(x => x.dataset.dcnsimw.split('|')[1]));
  await p.evaluate(() => document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcnsimw$="|stem"]').click()); await sl(400);
  const sp = await p.evaluate(() => DocNaming.picked().length);
  check(sims.indexOf('stem') > -1 && sp === 3, 'Select similar picks the three files whose name starts the same ' + JSON.stringify({ sims, sp }));
  await p.evaluate(() => document.querySelector('[data-dcnpks="none"]').click()); await sl(300);

  /* keys on the card (#3) and «Same as the one before» (#11) */
  await p.evaluate(() => [...document.querySelectorAll('.dx-tov .dcn-row.dcn-c')].find(x => /Zorbix pumpe A/.test(x.textContent)).querySelector('[data-dcnexp]').click()); await sl(600);
  await p.evaluate(() => { const s = document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcncode]'); if (![...s.options].some(x => x.value === '315')) s.insertAdjacentHTML('beforeend', '<option value="315">315</option>'); s.value = '315'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await sl(400);
  await p.evaluate(() => { const s = document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcntype]'); s.value = 'DV'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await sl(400);
  await p.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
  const before = await p.evaluate(() => DocNaming.state ? 0 : 0);
  await p.keyboard.press('Enter'); await sl(1800);
  const renamed = await p.evaluate(() => [...document.querySelectorAll('.dx-tov .dcn-row.dcn-c')].some(x => /^315 DV/.test(x.textContent.trim())));
  check(renamed, 'Enter on the card uses the new name');
  const day = await p.evaluate(() => (document.querySelector('.dx-tov .dcn-day') || {}).textContent || '');
  check(/Today: 1 renamed/.test(day), 'the day count goes up (#16) ' + day);
  await p.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
  const on = await p.evaluate(() => (document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-hn b') || {}).textContent || '');
  await p.keyboard.press('s'); await sl(500);
  const same = await p.evaluate(() => ({ code: (document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcncode]') || {}).value, type: (document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcntype]') || {}).value }));
  check(/Zorbix pumpe B/.test(on) && same.code === '315' && same.type === 'DV', 'S on the next card copies code and type from the one before ' + JSON.stringify({ on, same }));

  /* Not FDV (#14): set aside, counts as done */
  await p.evaluate(() => document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcnsx]').click()); await sl(500);
  await p.keyboard.press('Escape'); await sl(400);
  const sx = await p.evaluate(() => { const r = [...document.querySelectorAll('.dx-tov .dcn-row.dcn-c')].find(x => /Zorbix pumpe B/.test(x.textContent)); return !!(r && r.classList.contains('dcn-sx') && /Not FDV/.test(r.textContent)); });
  check(sx, 'Not FDV sets the file aside, tagged in the list');

  /* the tool keeps its files on the device (#15): a reload still has them */
  await sl(900);
  await p.reload({ waitUntil: 'networkidle2' }); await sl(2500); await openTool(); await sl(1200);
  const kept = await rows();
  check(kept.length === 6 && kept.some(x => /^315 DV/.test(x)), 'after a reload the tool still has its six files and the name given ' + kept.length);
  check(!errs.length, 'no errors ' + errs.join(' | '));
  await b.close(); done();
})().catch(e => { console.error(e); process.exit(1); });
