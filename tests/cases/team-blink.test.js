/* Opening the first file right after an upload must not blink (JP 2026-12-08 12:01 «when I upload files, then right after, open the first document, it blinks like crazy»): while the files are read the card stays as it is. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 1000, T = 'http://localhost:' + TPORT + '/';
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
  const pg = await b.newPage(); await pg.setViewport({ width: 1512, height: 862 });
  const slow = async on => { const c = await pg.target().createCDPSession(); await c.send('Emulation.setCPUThrottlingRate', { rate: on ? 4 : 1 }); };   /* reading the PDFs as slowly as an ordinary laptop, so the card is open while they are read */
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.setCookie({ name: 'who', value: 'owner%40x.no', domain: 'localhost', path: '/' });
  await pg.evaluateOnNewDocument(() => { if (!localStorage.getItem('team.lang')) localStorage.setItem('team.lang', 'nb'); });
  await pg.goto(T); await pg.waitForSelector('form[data-form=setup]');
  await pg.type('input[name=name]', 'JP'); await pg.type('input[name=pass]', 'owner-pass-1'); await pg.type('input[name=pass2]', 'owner-pass-1');
  await pg.click('button[type=submit]'); await until(pg, () => !!document.querySelector('.t-tabs'), 20000);
  await pg.goto(T + '#docs'); await until(pg, () => !!document.querySelector('[data-dxtool="ren"]'));
  await pg.evaluate(() => { document.documentElement.classList.remove('t-still'); window.__moTest = 1; });
  await pg.evaluate(() => document.querySelector('[data-dxtool="ren"]').click()); await sl(600);
  await pg.evaluate(() => { const R = window.DocReadCore; window.__mainReads = R ? 0 : -1; if (R) { const o = R.read; R.read = function () { window.__mainReads++; return o.apply(this, arguments); }; } });
  await slow(true);
  await pg.evaluate((P) => { const dt = new DataTransfer(); P.forEach((b64, i) => dt.items.add(new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], 'Dok ' + (i + 1) + ' brann.pdf', { type: 'application/pdf' }))); const i = document.querySelector('input[data-dxrenf]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); }, PDFS);
  await until(pg, () => !!document.querySelector('.dx-ren .dcn-row [data-dcnexp]'), 10000);
  /* right after the upload: open the first file and watch the card for 5 s while the PDFs are still read */
  await pg.evaluate(() => { document.querySelector('.dx-ren .dcn-row [data-dcnexp]').click(); });
  await until(pg, () => !!document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), 6000);
  await pg.evaluate(() => { const W = window.__blink = { card: 0, pg: 0, anim: [], pop: 0, op: [], two: 0 }; W.d0 = window.__dcDraws || 0; W.lt = []; const tL = performance.now(); new PerformanceObserver(l => l.getEntries().forEach(e => { if (e.startTime - tL > 800) W.lt.push(Math.round(e.duration)); })).observe({ type: 'longtask' }); W.shift = 0; W.ss = []; new PerformanceObserver(l => l.getEntries().forEach(e => { if ((e.sources || []).some(x => x.node && x.node.closest && x.node.closest('.dcn-fpop'))) { W.shift += e.value; if (W.ss.length < 8) W.ss.push(+e.value.toFixed(3) + ' ' + (e.sources || []).map(x => { const n = x.node; return n && n.nodeType === 1 ? (n.className || n.tagName).toString().slice(0, 40) + ' ' + Math.round(x.previousRect.y) + '→' + Math.round(x.currentRect.y) + ' h' + Math.round(x.previousRect.height) + '→' + Math.round(x.currentRect.height) + ' w' + Math.round(x.previousRect.width) + '→' + Math.round(x.currentRect.width) : '#text'; }).join(' | ')); } })).observe({ type: 'layout-shift' }); let last = document.querySelector('body > .dcn-fpop:not(.ov-ghost) .dcn-card'), lastImg = null;
    document.addEventListener('animationstart', e => { const t = e.target; if (t.closest && t.closest('.dcn-fpop')) W.anim.push(e.animationName + ':' + (t.className || t.tagName).toString().slice(0, 30)); }, true);
    new MutationObserver(() => { const c = document.querySelector('body > .dcn-fpop:not(.ov-ghost) .dcn-card'); if (c && c !== last) { W.card++; last = c; } const im = document.querySelector('body > .dcn-fpop:not(.ov-ghost) .dcn-pg img'); if (im && im !== lastImg) { if (lastImg) W.pg++; lastImg = im; } W.pop = document.querySelectorAll('.dcn-fpop').length > W.pop ? document.querySelectorAll('.dcn-fpop').length : W.pop; }).observe(document.body, { childList: true, subtree: true });
    const t0 = performance.now(); (function f() { const c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'); if (c) { const o = getComputedStyle(c.closest('.dcn-fpop')).opacity * getComputedStyle(c).opacity; if (o < .9) W.op.push(Math.round(performance.now() - t0)); } const two = [...document.querySelectorAll('.dcn-ov.dcn-fpop:not(.ov-ghost)')].filter(x => getComputedStyle(x).visibility !== 'hidden' && x.getClientRects().length).length; if (two > 1) W.two++; if (performance.now() - t0 < 5000) requestAnimationFrame(f); })(); });
  await sl(5200);
  const W = await pg.evaluate(() => Object.assign(window.__blink, { draws: (window.__dcDraws || 0) - window.__blink.d0 }));
  const fades = W.op.length;
  console.log('BLINK', JSON.stringify({ card: W.card, pg: W.pg, pops: W.pop, fades, anim: W.anim.slice(0, 30), animN: W.anim.length }));
  const other = W.anim.filter(a => !/^fx-in:/.test(a)), fx = W.anim.filter(a => /^fx-in:/.test(a));   /* fx-in: what the reading adds fades in once (2026-12-08) */
  check(W.card <= 1 && W.pg === 0 && fades < 30 && other.length <= 4 && fx.length <= 12, 'opening the first file right after an upload: the card stays put while the files are read – no card swapped, no picture redrawn, no fade replayed ' + JSON.stringify({ card: W.card, pg: W.pg, fades, anim: W.anim.length }));
  console.log('LONGTASKS', JSON.stringify(W.lt));
  const mr = await pg.evaluate(() => window.__mainReads);
  check(mr === 0, 'the PDFs are read in the worker, never on the page (reads on the page: ' + mr + ')');
  check(Math.max(0, ...W.lt) < 250, 'reading the files takes the screen at most briefly – the text and the findings are worked out in a worker (JP 2026-12-08 «permanent solution»); long tasks on a 4× slower CPU: ' + JSON.stringify(W.lt));
  check(W.draws <= 3, 'while the files are read only the open card is drawn again – the page behind it at most every 4 s (JP 2026-12-08 «still a tiny bit») – page draws in 5 s: ' + W.draws);
  check(W.two === 0, 'never two card popups on screen at once (each brings its own dark backdrop – the page flickered darker while the files were read) – frames with two: ' + W.two);
  check(W.shift < 0.005, 'nothing on the card moves while the files are read – the picture, the why line, the headline offer and the content check have their places from the start (JP 2026-12-08 «the flicker and stutter is still there») – layout shift ' + W.shift.toFixed(3) + ' ' + JSON.stringify(W.ss || []));
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); srv.kill(); done();
})().catch(e => { console.error('error', e); process.exit(1); });
