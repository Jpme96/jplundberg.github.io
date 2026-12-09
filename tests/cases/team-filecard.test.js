/* The file card's box (JP 2026-12-09, preview approved): the box follows the card, its top stands still between files, a wide screen shows the page large beside the fields, the document type searches like the code, and «Fill in … first» is quiet. (Was: opening the first file right after an upload must not blink (JP 2026-12-08 12:01 «when I upload files, then right after, open the first document, it blinks like crazy»): while the files are read the card stays as it is. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 1040, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tfc-'));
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

const N = 14, PDFS = Array.from({ length: N }, (_, i) => pdf(['BRANNINSTRUKS ' + (i + 1), 'Testprodukt ' + ['spjeld', 'sluk', 'vifte', 'pumpe'][i % 4] + ' nr ' + i, 'Produsent: Testfirma AS', 'Varsle, redde, slukke'].concat(Array.from({ length: 30 }, (_, j) => 'Linje ' + j + ' med litt tekst om drift og vedlikehold'))).toString('base64'));
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const pg = await b.newPage(); await pg.setViewport({ width: 1512, height: 900 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.setCookie({ name: 'who', value: 'owner%40x.no', domain: 'localhost', path: '/' });
  await pg.evaluateOnNewDocument(() => { if (!localStorage.getItem('team.lang')) localStorage.setItem('team.lang', 'nb'); });
  await pg.goto(T); await pg.waitForSelector('form[data-form=setup]');
  await pg.type('input[name=name]', 'JP'); await pg.type('input[name=pass]', 'owner-pass-1'); await pg.type('input[name=pass2]', 'owner-pass-1');
  await pg.click('button[type=submit]'); await until(pg, () => !!document.querySelector('.t-tabs'), 20000);
  await pg.goto(T + '#docs'); await until(pg, () => !!document.querySelector('[data-dxtool="ren"]'));
  await pg.evaluate(() => document.querySelector('[data-dxtool="ren"]').click()); await sl(600);
  await pg.evaluate((P) => { const dt = new DataTransfer(); P.forEach((b64, i) => dt.items.add(new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], 'Dok ' + (i + 1) + ' brann.pdf', { type: 'application/pdf' }))); dt.items.add(new File(['x'], 'Prosjektert notat.txt', { type: 'text/plain' })); const i = document.querySelector('input[data-dxrenf]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); }, PDFS.slice(0, 4).map(x => x.toString('base64')));
  await until(pg, () => !!document.querySelector('.dx-ren .dcn-row [data-dcnexp]'), 10000); await sl(2500);
  await pg.evaluate(() => { document.querySelector('.dx-ren .dcn-row [data-dcnexp]').click(); });
  await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), 6000);
  check(await until(pg, () => { const a = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-pvc'); return a && getComputedStyle(a).display !== 'none' && /^data:image/.test((a.querySelector('.dcn-pvfr img:not(.dcn-pvlo)') || {}).src || ''); }, 8000), 'on a wide screen the page is shown large beside the fields');
  check(await pg.evaluate(() => { const c = getComputedStyle(document.querySelector('.dcn-fpop:not(.ov-ghost)')).backgroundColor, a = +((c.match(/rgba\([^)]*,\s*([\d.]+)\)/) || [])[1] || (c === 'rgba(0, 0, 0, 0)' ? 0 : 1)); return !document.querySelector('.dx-tov') || a <= .25; }), 'over the naming tool the card adds only a light shade – the page is never nearly black (JP 2026-12-09)');
  check(await pg.evaluate(() => { const f = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-pvfr'), im = f.querySelector('img'), r = f.getBoundingClientRect(); return im && im.getBoundingClientRect().height <= r.height + 1 && Math.abs(r.height - r.width * 1.3) < 3 || r.height < r.width * 1.3; }), 'the page frame keeps its own size – the picture is fitted inside it');
  check(await pg.evaluate(() => { const a = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-pvc'), c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'); return a.getBoundingClientRect().right <= c.getBoundingClientRect().left + 1; }), 'and it stands to the left of the card');
  const room = await pg.evaluate(() => { const sh = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-fsheet'), r = sh.getBoundingClientRect(); const lo = Math.max(...[...sh.children].map(x => x.getBoundingClientRect().bottom)); return Math.round(r.bottom - lo); });
  check(room < 40, 'the box follows the card – no empty space under it (' + room + ' px)');
  const top0 = await pg.evaluate(() => Math.round(document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-fsheet').getBoundingClientRect().top));
  await pg.evaluate(() => document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcnfgo]:not([disabled]):last-of-type, .dcn-fpop:not(.ov-ghost) .dcn-shead [data-dcnfgo]:nth-of-type(2)').click()); await sl(900);
  const top1 = await pg.evaluate(() => Math.round(document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-fsheet').getBoundingClientRect().top));
  check(Math.abs(top1 - top0) <= 2, 'the top of the box stands still when you go to the next file (' + top0 + ' → ' + top1 + ')');
  /* the card chooses tight or not when a file comes on it – never while that file is read (CI 2026-12-09: the content check grew, the card turned tight, everything jumped) */
  { const need = await pg.evaluate(() => document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-fsheet').scrollHeight); let fit = 0;
    for (let h = need + 40; h < need + 160 && !fit; h += 12) { await pg.setViewport({ width: 1512, height: h }); await sl(450); if (await pg.evaluate(() => { const s = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-fsheet'); return !s.classList.contains('dcn-tight') && s.scrollHeight <= s.clientHeight + 2; })) fit = h; }
    if (fit) { await pg.evaluate(() => { const d = document.createElement('div'); d.id = 'grow'; d.style.height = '90px'; document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card').appendChild(d); }); await sl(500);
      check(await pg.evaluate(() => !document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-fsheet').classList.contains('dcn-tight')), 'a card that grows while its file is read keeps its layout (no jump to the tight card)'); }
    else check(false, 'found a window height where the card just fits (' + need + ')');
    await pg.evaluate(() => { const d = document.getElementById('grow'); if (d) d.remove(); }); await pg.setViewport({ width: 1512, height: 900 }); await sl(600); }
  /* the document type searches like the code */
  check(await pg.evaluate(() => { const s = document.querySelector('.dcn-fpop:not(.ov-ghost) select[data-dcntype]'), btn = document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcntpick]'); return !!s && !!btn && s.classList.contains('dcn-hsel'); }), 'the document type is a search button like the code (the select stays for saving)');
  await pg.evaluate(() => document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcntpick]').click());
  check(await until(pg, () => !!document.querySelector('.dcn-cpk .dcn-cpq'), 3000), 'it opens a search');
  await pg.keyboard.type('brann'); await sl(200);
  check(await pg.evaluate(() => (document.querySelector('.dcn-cpk [data-cpv]') || {}).dataset.cpv === 'BR' && !!document.querySelector('.dcn-cpk mark')), '«brann» finds BR first, the matched word marked');
  check(await pg.evaluate(() => { const h = document.querySelector('.dcn-cpk .dcn-cpg'), r = document.querySelector('.dcn-cpk [data-cpv]'); return !h || h.getBoundingClientRect().bottom <= r.getBoundingClientRect().top + 1; }), 'the first row is not under the group title');
  await pg.evaluate(() => { const q = document.querySelector('.dcn-cpk .dcn-cpq'); q.value = ''; q.dispatchEvent(new Event('input')); }); await pg.keyboard.type('dv'); await sl(150);
  check(await pg.evaluate(() => (document.querySelector('.dcn-cpk [data-cpv]') || {}).dataset.cpv === 'DV'), 'the letters find their type first (dv → DV)');
  await pg.keyboard.press('Enter'); await sl(700);
  check(await pg.evaluate(() => !document.querySelector('.dcn-cpk') && document.querySelector('.dcn-fpop:not(.ov-ghost) select[data-dcntype]').value === 'DV' && /DV/.test(document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcntpick]').textContent)), 'Enter takes it – the card shows DV');
  await pg.evaluate(() => document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcntpick]').click()); await until(pg, () => !!document.querySelector('.dcn-cpk .dcn-cpq'), 3000);
  await pg.keyboard.type('test'); await sl(150); await pg.keyboard.press('ArrowDown'); await sl(80);
  const kf = await pg.evaluate(() => { const B = [...document.querySelectorAll('.dcn-cpk [data-cpv]')]; return { i: B.findIndex(x => x.classList.contains('kf')), v: (B[1] || {}).dataset && B[1].dataset.cpv, n: B.length }; });
  check(kf.i === 1 && kf.n >= 2, '↓ marks the next one ' + JSON.stringify(kf));
  await pg.keyboard.press('Enter'); await sl(700);
  check(await pg.evaluate((v) => document.querySelector('.dcn-fpop:not(.ov-ghost) select[data-dcntype]').value === v, kf.v), 'and Enter takes the marked one');
  /* «Fill in … first» is quiet: a file with nothing set */
  const quiet = await pg.evaluate(() => { const f = document.querySelector('.dcn-fillb'); if (!f) return 'none'; const cs = getComputedStyle(f); return cs.backgroundColor === 'rgba(0, 0, 0, 0)' || cs.backgroundColor === 'transparent'; });
  if (quiet !== 'none') check(quiet === true, '«Fill in … first» is not a filled button');
  /* a smaller screen: no page beside the fields */
  {
    const ctr = await pg.evaluate(async () => { const sl = ms => new Promise(r => setTimeout(r, ms)); for (let i = 0; i < 12; i++) { const n = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-pvno'); if (n) { const f = n.closest('.dcn-pvfr').getBoundingClientRect(), r = n.getBoundingClientRect(); return Math.round(Math.abs((r.left + r.right) / 2 - (f.left + f.right) / 2) + Math.abs((r.top + r.bottom) / 2 - (f.top + f.bottom) / 2)); } const nx = [...document.querySelectorAll('.dcn-fpop:not(.ov-ghost) .dcn-shead [data-dcnfgo]')][1]; if (!nx || nx.disabled) return -1; nx.click(); await sl(500); } return -1; });
    if (ctr >= 0) check(ctr <= 3, '«No preview» stands in the middle of its frame (' + ctr + ' px off)'); }
  /* «Check again» updates a code that was only suggested from an earlier reading (JP 2026-12-09: a fire instruction kept 234 from «vindu») */
  await pg.evaluate(() => { if (!document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcncc]')) { const pv = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-shead [data-dcnfgo]'); if (pv) pv.click(); } }); await sl(900);
  { const fid = await pg.evaluate(() => { const P = window.__dcnToolP && window.__dcnToolP(), b = document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcncc]'), f = P && b && P.files.find(x => x.id === b.dataset.dcncc && x.cc && !x.cc.e); if (!f) return ''; f.p.code = '234'; f.sgc = '234'; f.sgk = 'd'; delete f.sgl; return f.id; });
    if (fid) { await pg.evaluate(id => { const b = document.querySelector('[data-dcncc="' + id + '"]'); if (b) b.click(); else window.__dcnToolP().files.find(x => x.id === id).cc = null; }, fid);
      check(await until(pg, (id) => { const f = window.__dcnToolP().files.find(x => x.id === id); return f && f.p.code !== '234'; }, 8000, fid), '«Check again» replaces a code that was only suggested from the text'); }
    else check(false, 'a read PDF in the list ' + JSON.stringify(await pg.evaluate(() => ({ pop: !!document.querySelector('.dcn-fpop:not(.ov-ghost)'), cc: document.querySelectorAll('[data-dcncc]').length, files: (window.__dcnToolP && window.__dcnToolP() || { files: [] }).files.map(f => f.name + ':' + !!f.cc) })))); }
  /* JP's own screens (2026-12-09): his PC in Chrome/Edge (about 1262×952 and 1280×720 at 150 %), a MacBook (1470×956, 1512×982) and a 1080p screen – the card fits inside the window, the page beside it only when wide, the page behind is never nearly black */
  for (const [w, h] of [[1262, 952], [1280, 720], [1470, 956], [1512, 982], [1920, 1080]]) {
    await pg.setViewport({ width: w, height: h }); await sl(700);
    const m = await pg.evaluate(() => { const ov = document.querySelector('.dcn-fpop:not(.ov-ghost)'), sh = ov && ov.querySelector('.dcn-fsheet'), c = ov && ov.querySelector('.dcn-card'), pv = ov && ov.querySelector('.dcn-pvc'); if (!sh) return null;
      const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1, r = sh.getBoundingClientRect(), bg = getComputedStyle(ov).backgroundColor, al = +((bg.match(/,\s*([\d.]+)\)$/) || [])[1] || 1);
      const over = [...c.querySelectorAll('*')].filter(e => { const q = e.getBoundingClientRect(); return e.offsetParent && q.width && (q.right > r.right + 1 || q.left < r.left - 1); }).map(e => (e.className || e.tagName).toString().slice(0, 30)).slice(0, 3);
      const orc = ov.getBoundingClientRect(); return { r: [Math.round(r.left), Math.round(r.right), Math.round(r.top)], ov: [Math.round(orc.left), Math.round(orc.right)], iw: innerWidth, z, inside: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1, mid: Math.round(Math.abs((r.left + r.right) / 2 - (orc.left + orc.right) / 2)), pv: !!pv && getComputedStyle(pv).display !== 'none', al, over, wide: innerWidth >= 1240 }; });
    check(m && m.inside && m.mid <= 4 && !m.over.length && m.al <= .25 && m.pv === m.wide, 'at ' + w + '×' + h + ' the card fits in the middle, the page beside it shows only when wide and the page behind keeps a light shade ' + JSON.stringify(m));
  }
  await pg.setViewport({ width: 1512, height: 900 }); await sl(600);
  await pg.setViewport({ width: 1100, height: 860 }); await sl(600);
  check(await pg.evaluate(() => { const a = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-pvc'); return !a || getComputedStyle(a).display === 'none'; }), 'on a smaller screen there is no page beside the fields');
  /* the shared box keeps its own shape (JP 2026-12-09: the page frame's class had stretched it), and a new batch starts with no building number */
  await pg.evaluate(() => { const x = document.querySelector('.dcn-fpop:not(.ov-ghost) [data-dcnfx]'); if (x) x.click(); }); await sl(700);
  const bx = await pg.evaluate(() => { const d = document.createElement('div'); d.className = 'dcn-pvbox'; d.innerHTML = '<div class="dcn-pvg"><label class="dcn-fl dcn-bno"><span>Bygningsnummer</span><input value="1"></label></div><p class="dcn-pvf"><small>Brukes i alle navn som har den</small><button type="button" class="pill-btn sm ghost">Ferdig</button></p>'; document.querySelector('.dx-ren').appendChild(d); const h = Math.round(d.getBoundingClientRect().height / (parseFloat(getComputedStyle(document.documentElement).zoom) || 1)); d.remove(); return h; });
  check(bx && bx < 200, 'the shared box «Felles for alle filene» is only as tall as its fields (' + bx + ' px)');
  await pg.evaluate(() => { try { const o = JSON.parse(localStorage.getItem('dcn.tool') || '{}'); o.bid = '11715'; localStorage.setItem('dcn.tool', JSON.stringify(o)); } catch (e) {} });
  await sl(500);
  await pg.evaluate(() => { const b = [...document.querySelectorAll('.dx-ren button, .dx-tov button')].find(x => /Begynn på nytt/.test(x.textContent)); b && b.click(); }); await sl(500);
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Tøm'); b && b.click(); }); await sl(800);
  await pg.evaluate((P) => { const dt = new DataTransfer(); dt.items.add(new File([Uint8Array.from(atob(P), c => c.charCodeAt(0))], 'Ny tegning.pdf', { type: 'application/pdf' })); const i = document.querySelector('input[data-dxrenf]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); }, PDFS[5].toString('base64'));
  await until(pg, () => document.querySelectorAll('.dx-ren .dcn-row').length === 1, 8000); await sl(600);
  check(await pg.evaluate(() => !/11715/.test(document.querySelector('.dx-ren').textContent) && ![...document.querySelectorAll('.dx-ren [data-dcnbid]')].some(i => i.value === '11715')), 'a new batch starts with no building number (JP 2026-12-09)');
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); done();
})().catch(e => { console.error(e); process.exit(1); });
