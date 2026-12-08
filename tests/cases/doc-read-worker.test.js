/* The PDF reading runs in a worker (cmd/doc-read-worker.js, JP 2026-12-08 «permanent solution»): the worker is built from the same
   code as the page's fallback (the DCR part of doc-naming.js), so both must find exactly the same. Made-up PDFs only. */
const fs = require('fs'), path = require('path');
const { open, go, sl } = require('../lib/browser'); const { check, done } = require('../lib/check');
function pdf(lines, land) {
  const esc = s => s.replace(/[\\()]/g, m => '\\' + m);
  const body = 'BT /F1 24 Tf 60 ' + (land ? 540 : 780) + ' Td (' + esc(lines[0]) + ') Tj ET\n' + lines.slice(1).map((l, i) => 'BT /F1 11 Tf 60 ' + ((land ? 500 : 740) - 16 * i) + ' Td (' + esc(l) + ') Tj ET').join('\n');
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + (land ? '842 595' : '595 842') + '] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    '<< /Length ' + Buffer.byteLength(body, 'latin1') + ' >>\nstream\n' + body + '\nendstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
  let out = '%PDF-1.4\n'; const off = [];
  objs.forEach((o, i) => { off.push(Buffer.byteLength(out, 'latin1')); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const x = Buffer.byteLength(out, 'latin1');
  out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + off.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF\n';
  return Buffer.from(out, 'latin1').toString('base64');
}
const FILES = [
  pdf(['Testlys Nodlys 200', 'Produkt: Testlys 200 Madefirma AS', 'Produktdatablad for nodlys og ledelys', 'Teknisk data: nodlys armatur, ledelys, batteri 3 timer', 'Montering i tak. Vedlikehold: test nodlys hver maned.', 'Bruker Drift']),
  pdf(['PLAN 2. ETASJE', 'Tegningsnr. A-21-102', 'Malestokk 1:50', 'Tegnet av: XX  Kontrollert av: YY', 'Rev. B', 'Stue 24,5 m2  Sov 1 10,4 m2  Bad 4,2 m2  Kjokken 8,1 m2'], true),
  pdf(['EU-samsvarserklaering', 'Vi erklaerer at produktet Madeup takvifte T10 er i samsvar med', 'declaration of conformity ventilasjonsaggregat aggregat', 'Produsent: Madefirma'])
];
(async () => {
  const { b, p } = await open(1280);
  await p.evaluate(() => { const t = Features.tools(); t.dckrav = []; t.dctl = []; Features.saveTools(t); });
  await go(p, 'work/', 2500);
  await p.evaluate(() => PageTabs.show('doc')); await sl(300);
  await p.evaluate(() => document.querySelector('[data-dxtool="ren"]').click()); await sl(800);   /* loads the file naming (and its reader) */
  const r = await p.evaluate(async (F) => {
    if (!window.DocReadCore) return { err: 'no DocReadCore' };
    const lib = await new Promise((res, rej) => { if (window.pdfjsLib) return res(window.pdfjsLib); const s = document.createElement('script'); s.src = '/cmd/vendor/pdf.min.js?v=3.11.174'; s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = '/cmd/vendor/pdf.worker.min.js?v=3.11.174'; res(window.pdfjsLib); }; s.onerror = rej; document.head.appendChild(s); });
    const w = new Worker('/cmd/doc-read-worker.js?v=test'); let n = 0;
    const ask = buf => new Promise(res => { const id = ++n, h = e => { if (e.data && e.data.id === id) { w.removeEventListener('message', h); res(e.data.r || e.data); } }; w.addEventListener('message', h); w.postMessage({ id, op: 'read', buf, pn: 'Prosjekt X', nsk: {} }, [buf]); setTimeout(() => res('timeout'), 20000); });
    const out = [];
    for (const b64 of F) {
      const u8 = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const here = await DocReadCore.read(lib, () => Promise.resolve(u8.slice()), { pn: 'Prosjekt X', nsk: {} });
      const there = await ask(u8.slice().buffer);
      out.push({ here: JSON.stringify(here), there: JSON.stringify(there) });
    }
    w.terminate(); return out;
  }, FILES);
  check(Array.isArray(r) && r.length === 3, 'the worker and the page both read the made-up PDFs ' + JSON.stringify(r).slice(0, 200));
  (Array.isArray(r) ? r : []).forEach((x, i) => check(x.here === x.there && x.here.length > 50, 'file ' + (i + 1) + ': the worker finds exactly what the page finds ' + (x.here === x.there ? x.here.slice(0, 160) : JSON.stringify({ here: x.here.slice(0, 200), there: x.there.slice(0, 200) }))));
  const o = Array.isArray(r) ? r.map(x => JSON.parse(x.here)) : [];
  check(o[0] && o[0].sc && o[0].sc.k === '443' && o[0].st && o[0].st.k === 'DA' && /Madefirma/.test(o[0].mf), 'a datasheet: emergency light (443), datasheet (DA), the maker ' + JSON.stringify(o[0] && { sc: o[0].sc, st: o[0].st, mf: o[0].mf }));
  check(o[1] && o[1].dw === 'sure' && o[1].dp && o[1].dp.floor === 'H02' && o[1].dp.rev === 'B', 'a drawing sent as a PDF: recognised, floor and revision from the title block ' + JSON.stringify(o[1] && { dw: o[1].dw, dp: o[1].dp }));
  check(o[2] && o[2].st && o[2].st.k === 'SE', 'a declaration of conformity (SE) ' + JSON.stringify(o[2] && o[2].st));
  check(!p.errs.length, 'no page errors ' + p.errs.join(' | '));
  await b.close(); done();
})().catch(e => { console.error('error', e); process.exit(1); });
