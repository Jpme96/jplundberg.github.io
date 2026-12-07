/* Befaring in Team (JP 2026-11-30 14:48 "Move the whole befaring on team"): a befaring is made, edited and given findings with a photo
   on a phone-sized screen; the findings are records of their own; a photo taken without signal waits and is sent when the line is back;
   the report has the findings, the photo and the team's name, in Norwegian too; deleting asks first. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');

const zlib = require('zlib');
function unzip(buf, namesOnly) { const out = {}; let e = buf.length - 22; while (e > 0 && buf.readUInt32LE(e) !== 0x06054b50) e--; let p = buf.readUInt32LE(e + 16); const n = buf.readUInt16LE(e + 10);
  for (let i = 0; i < n; i++) { const m = buf.readUInt16LE(p + 10), cs = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42), name = buf.slice(p + 46, p + 46 + nl).toString();
    if (!namesOnly) { const ds = lo + 30 + buf.readUInt16LE(lo + 26) + buf.readUInt16LE(lo + 28), raw = buf.slice(ds, ds + cs), d = m === 8 ? zlib.inflateRawSync(raw) : raw; out[name] = /\.(xml|rels)$/.test(name) ? d.toString('utf8') : d; } else out[name] = 1; p += 46 + nl + xl + cl; }
  return out; }
function jpegSize(b) { let i = 2; while (b && i < b.length) { if (b[i] !== 0xff) return null; const t = b[i + 1], l = b.readUInt16BE(i + 2); if (t >= 0xc0 && t <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + l; } return null; }
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 640, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tin-'));
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const pg = await b.newPage(); await pg.setViewport({ width: 400, height: 860, isMobile: true, hasTouch: true });
  const errs = []; pg.on('pageerror', e => { errs.push(e.message); if (process.env.DBG) console.log('PAGEERR', e.stack); }); if (process.env.DBG) pg.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 600)); });
  await pg.setCookie({ name: 'who', value: 'owner%40x.no', domain: 'localhost', path: '/' });
  await pg.evaluateOnNewDocument(() => { if (!localStorage.getItem('team.lang')) localStorage.setItem('team.lang', 'en'); });
  await pg.goto(T); await pg.waitForSelector('form[data-form=setup]');
  await pg.type('input[name=team]', 'Madeup Bygg Team', { delay: 0 }).catch(() => {});
  await pg.evaluate(() => { const t = document.querySelector('input[name=team]'); if (t) t.value = 'Madeup Bygg Team'; });
  await pg.type('input[name=name]', 'Kari'); await pg.type('input[name=pass]', 'owner-pass-1'); await pg.type('input[name=pass2]', 'owner-pass-1');
  await pg.click('button[type=submit]'); await until(pg, () => !!document.querySelector('.t-tabs'), 20000);
  /* Befaringer is its own menu item, not a Documentation tab (JP 2026-11-30 17:34) */
  const menu = await pg.evaluate(() => [...document.querySelectorAll('.t-tabs > button[data-go]')].map(x => x.dataset.go));
  check(JSON.stringify(menu) === JSON.stringify(['overview', 'meetings', 'actions', 'fo', 'drift', 'lcc', 'ut', 'docs']), 'the menu after FDVU: Forvaltning, Drift, Vedlikehold (Befaringer inside it), Utvikling, then Dokumentasjon (2026-12-04) ' + JSON.stringify(menu));
  await pg.goto(T + '#docs'); await until(pg, () => !!document.querySelector('[data-dtab]'), 15000);
  check(await pg.evaluate(() => !document.querySelector('[data-dtab="insp"]') && !document.getElementById('tInsp')), 'Documentation has no Inspections tab any more');
  /* a project with its building and property numbers – a befaring takes them from it (JP 18:09) */
  const pj = path.join(tmp, 'p.json'); fs.writeFileSync(pj, JSON.stringify({ team: 'dctl', p: { name: 'Madeup borettslag', no: '9', bid: '30001', bname: 'Blokk A', pid: '0301-9/77', pname: 'Madeup eiendom', lines: [] } }));
  await pg.evaluate(() => document.querySelector('[data-act=settings]').click()); await until(pg, () => !!document.querySelector('[data-settab=team]'));
  await pg.evaluate(() => document.querySelector('[data-settab=team]').click()); await until(pg, () => !!document.querySelector('input[data-dcimport]'));
  await (await pg.$('input[data-dcimport]')).uploadFile(pj); await sl(2500);
  await pg.goto(T + '#insp'); await pg.reload();
  check(await until(pg, () => !!document.querySelector('.t-insp2 [data-inew]'), 15000), 'Befaringer has “New inspection”');
  check(await pg.evaluate(() => { const c = document.querySelector('.t-ipage .t-icard') || document.querySelector('.t-ipage'), a = document.querySelector('#app'); return c.getBoundingClientRect().width > a.getBoundingClientRect().width * .8 && getComputedStyle(document.querySelector('.t-ipage')).maxWidth === 'none' && getComputedStyle(document.querySelector('.t-ipage')).alignItems !== 'center'; }), 'the Befaringer list uses the page width (a report class once made it narrow)');
  await pg.click('.t-insp2 [data-inew]'); await until(pg, () => !!document.querySelector('form[data-iform]'));
  await pg.select('form[data-iform] select[name=pid]', await pg.evaluate(() => [...document.querySelectorAll('form[data-iform] select[name=pid] option')].find(o => /borettslag/.test(o.textContent)).value));
  check(await pg.evaluate(() => { const f = document.querySelector('form[data-iform]'); return f.bid.value === '30001' && f.eid.value === '0301-9/77' && f.ename.value === 'Madeup eiendom' && f.name.value === 'Blokk A'; }), 'choosing the project fills in its building and property numbers');
  await pg.evaluate(() => { const f = document.querySelector('form[data-iform]'); f.pid.value = ''; ['bid', 'bname', 'eid', 'ename', 'name'].forEach(n => { f[n].value = ''; }); });
  await pg.type('form[data-iform] input[name=bid]', '10001'); await pg.type('form[data-iform] input[name=eid]', '0301-1/23');
  await pg.type('form[data-iform] input[name=name]', 'Madeupveien 3');
  await pg.type('form[data-iform] input[name=address]', 'Madeupveien 3, 0101 Testby');
  await pg.type('form[data-iform] input[name=client]', 'Madeup Eiendom AS');
  check(await pg.evaluate(() => { const i = document.querySelector('form[data-iform] input[name=co]'); return !!i && i.value === '' && /Madeup Bygg Team/.test(i.placeholder); }), 'the company field is empty with the team\'s name as its hint');
  await pg.type('form[data-iform] input[name=co]', 'Madeup Rådgivning AS');
  check(await pg.evaluate(() => /^\d{4}-001$/.test(document.querySelector('form[data-iform] input[name=no]').value)), 'the report number is given by itself (year-001)');
  await pg.click('form[data-iform] button[type=submit]');
  check(await until(pg, () => /^#in=in/.test(location.hash) && !!document.querySelector('.t-insp2 .fdv-title h2')), 'saving opens the befaring on its own page');
  const id = await pg.evaluate(() => location.hash.slice(4));
  check(await pg.evaluate(() => document.querySelector('.t-insp2 .fdv-title h2').textContent === 'Madeupveien 3'), 'its title is the building');
  check(await pg.evaluate(() => { const t = document.querySelector('.t-insp2').textContent; return /Building 10001/.test(t) && /Property 0301-1\/23/.test(t) && document.querySelectorAll('.t-insp2 .dc-fsteps [data-istep]').length === 3 && document.querySelector('.t-insp2 .dc-fsteps [aria-selected=true]').dataset.istep === 'b'; }), 'laid out like a project: the numbers under the title, three steps, it opens on the building');
  check(await pg.evaluate(() => /Not started/.test(document.querySelector('.t-insp2 .dc-verdict').textContent)), 'a new befaring is “Not started”');
  /* the cover photo and the documents it rests on (step 1) */
  const cov = path.join(tmp, 'c.png'); fs.writeFileSync(cov, Buffer.from(await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 1200; const x = c.getContext('2d'); x.fillStyle = '#c96'; x.fillRect(0, 0, 900, 1200); return c.toDataURL('image/png').split(',')[1]; }), 'base64'));
  await (await pg.$('.t-insp2 input[data-icover]:not([capture])')).uploadFile(cov);
  check(await until(pg, () => { const R = Object.values(window.__team.recs).find(r => r.k === 'insp' && r.d && r.d.name === 'Madeupveien 3'); const i = document.querySelector('.t-icovf img'); return R && R.d.cv && R.d.cv.pf && R.d.cv.pf.fid && i && i.naturalWidth > 10; }, 20000), 'a cover photo is a Team file and shows in a 4:3 frame');
  /* the cover's frame (JP 21:45): zoom in, drag, and it is kept; the photo fills its 4:3 frame */
  await until(pg, () => document.querySelector('.t-icovfr.t-icovset img'), 5000);
  await pg.evaluate(() => document.querySelector('[data-icovzb="1"]').click());
  const cvR = () => pg.evaluate(() => { const R = Object.values(window.__team.recs).find(r => r.k === 'insp' && r.d && r.d.name === 'Madeupveien 3'); return R && R.d.cv; });
  check(await until(pg, async () => true) && await (async () => { for (let i = 0; i < 40; i++) { const c = await cvR(); if (c && c.z > 1.2) return true; await sl(150); } return false; })(), 'zoom in on the cover is kept');
  const fb = await pg.evaluate(() => { const r = document.querySelector('.t-icovfr').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; });
  await pg.mouse.move(fb.x, fb.y); await pg.mouse.down(); await pg.mouse.move(fb.x, fb.y - fb.h / 3, { steps: 6 }); await pg.mouse.up();
  check(await (async () => { for (let i = 0; i < 40; i++) { const c = await cvR(); if (c && c.y > 55) return true; await sl(150); } return false; })(), 'dragging the cover moves what shows ' + JSON.stringify(await cvR()));
  check(await pg.evaluate(() => { const f = document.querySelector('.t-icovfr').getBoundingClientRect(), i = document.querySelector('.t-icovfr img').getBoundingClientRect(); return i.left <= f.left + 1 && i.right >= f.right - 1 && i.top <= f.top + 1 && i.bottom >= f.bottom - 1; }), 'the photo always fills its frame');
  const lst = path.join(tmp, 'docs.txt'); fs.writeFileSync(lst, 'Dokument\nPlantegninger kjeller-loft\nFDV ventilasjon\nTilstandsanalyse 2021\n');
  await (await pg.$('.t-insp2 input[data-idoclist]')).uploadFile(lst);
  check(await until(pg, () => document.querySelectorAll('.t-idoc').length === 3, 10000), 'a document list gives one row per name (the heading row skipped)');
  check(await pg.evaluate(() => [...document.querySelectorAll('.t-idoc select')].map(x => x.value).join() === 'dwg,fdv,prev'), 'each document gets a kind from its name');
  await pg.evaluate(() => { const c = document.querySelector('.t-idoc input[data-idocok]'); c.click(); });
  check(await until(pg, () => /1 read/.test(document.querySelector('.t-insp2').textContent), 8000), 'a document can be marked read');
  /* status from ⋯ */
  await pg.click('.t-insp2 [data-imenu]'); await until(pg, () => !!document.querySelector('.t-imenu .dc-addlist:not([hidden]) [data-ist$=":go"]'));
  await pg.click('.t-imenu [data-ist$=":go"]');
  check(await until(pg, () => /In progress/.test(document.querySelector('.t-insp2 .dc-verdict').textContent), 8000), 'the status is set from ⋯ (In progress)');
  const ck = sel => pg.evaluate(s => document.querySelector(s).click(), sel);
  await ck('[data-istep="p"]'); await until(pg, () => !!document.querySelector('.t-ichoose [data-ipick]'));
  await ck('.t-ichoose [data-ipick]'); await until(pg, () => !!document.querySelector('[data-ipg="26"]')); await ck('[data-ipg="26"]');
  await until(pg, () => !!document.querySelector('[data-ileaf$=":260"]')); await ck('[data-ileaf$=":260"]');
  await until(pg, () => { const r = Object.values(window.__team.recs).find(x => x.k === 'insp' && x.d && x.d.parts); return r && r.d.parts.some(p => p.c === '260'); });
  await ck('[data-ipickx]'); await until(pg, () => !!document.querySelector('[data-ipart$=":260"]')); await ck('[data-ipart$=":260"]'); await until(pg, () => !!document.querySelector('[data-ifind]'));
  /* a finding with a photo */
  await ck('[data-ifind][data-icode]'); await until(pg, () => !!document.querySelector('form[data-ifform]'));
  check(await pg.evaluate(() => { const sh = document.querySelector('form[data-ifform]').closest('.t-sheet'); return !!sh.querySelector('.t-shx[data-act=close]') && [...sh.querySelectorAll('.t-irow button')].some(b => b.dataset.act === 'close'); }), 'the finding sheet has a ✕ and Cancel beside Save (live check 2026-12-01)');
  await pg.select('form[data-ifform] select[name=tg]', '3'); await pg.select('form[data-ifform] select[name=kg]', '2');
  await pg.type('form[data-ifform] textarea[name=text]', 'Fukt i gulvet ved sluk – made-up finding.');
  await pg.type('form[data-ifform] input[name=action]', 'Bytt membran');
  await pg.type('form[data-ifform] input[name=cost]', '45000');
  const png = path.join(tmp, 'p.png');
  const pngB64 = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 800; c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#3d7'; x.fillRect(0, 0, 800, 600); x.fillStyle = '#123'; x.fillRect(100, 100, 300, 200); return c.toDataURL('image/png').split(',')[1]; });
  fs.writeFileSync(png, Buffer.from(pngB64, 'base64'));
  await (await pg.$('form[data-ifform] input[name=photo]')).uploadFile(png);
  if (process.env.SHOT) await pg.screenshot({ path: '/tmp/ti-form.png' });
  await pg.click('form[data-ifform] button[type=submit]');
  check(await until(pg, () => document.querySelectorAll('.t-if').length === 1 && !document.querySelector('form[data-ifform]'), 20000), 'the finding is on the list');
  check(await until(pg, () => { const i = document.querySelector('.t-if img[data-iph]'); return !!(i && i.naturalWidth > 10); }, 15000), 'with its photo');
  if (process.env.SHOT) await pg.screenshot({ path: '/tmp/ti-list.png' });
  const st = await pg.evaluate((id) => { const R = window.__team.recs; const f = Object.values(R).filter(r => r.k === 'inf' && !r.del && r.d && r.d.pi === id); return { n: f.length, pf: !!(f[0] && f[0].d.photos && f[0].d.photos[0] && f[0].d.photos[0].pf && f[0].d.photos[0].pf.fid), tg: f[0] && f[0].d.tg, code: f[0] && f[0].d.code, cost: f[0] && f[0].d.cost, insp: R[id] && R[id].k + ':' + R[id].d.v }; }, id);
  check(st.n === 1 && st.pf && st.tg === '3' && st.code === '260' && st.cost === 45000 && st.insp === 'insp:2', 'the finding is its own record, its photo a Team file ' + JSON.stringify(st));
  /* the server only has ciphertext */
  const srvRec = await pg.evaluate(async () => { const j = await fetch('/api/recs?since=0', { headers: { 'x-team': '1' } }).then(r => r.json()); return JSON.stringify(j.recs.filter(r => r.k === 'inf' || r.k === 'insp')); });
  check(!/Madeupveien|Fukt|membran/.test(srvRec) && /"k":"inf"/.test(srvRec), 'the server only has the befaring and its finding encrypted');
  /* a second finding without signal: it shows at once, the photo waits, and both are sent when the line is back */
  await ck('[data-ifind][data-icode]'); await until(pg, () => !!document.querySelector('form[data-ifform]'));
  await pg.type('form[data-ifform] textarea[name=text]', 'Sprekk i grunnmur – made-up.');
  await (await pg.$('form[data-ifform] input[name=photo]')).uploadFile(png);
  await pg.setOfflineMode(true);
  await pg.click('form[data-ifform] button[type=submit]');
  check(await until(pg, () => document.querySelectorAll('.t-if').length === 2, 15000), 'without signal the finding is there at once');
  check(await until(pg, () => /waits for signal/.test(document.querySelector('.t-ifl').textContent), 8000), '… and says its photo waits for signal');
  await pg.setOfflineMode(false); await pg.evaluate(() => window.dispatchEvent(new Event('online')));
  check(await until(pg, () => { const R = window.__team.recs; const f = Object.values(R).filter(r => r.k === 'inf' && !r.del && r.d && /Sprekk/.test(r.d.text)); const q = f[0] && f[0].d.photos && f[0].d.photos[0]; return f.length === 1 && q && q.pf && q.pf.fid && !q.pq && !f[0].pending; }, 30000), 'back online: the finding and its photo are sent');
  /* the building step and the conclusion */
  await pg.evaluate(() => { const r = document.querySelector('[data-istep="b"]'); r.click(); });
  check(await until(pg, () => /Madeup Eiendom AS/.test(document.querySelector('.t-insp2').textContent)), 'the Building step shows the details');
  await pg.evaluate(() => { const r = document.querySelector('[data-istep="r"]'); r.click(); });
  await until(pg, () => !!document.querySelector('button[data-icon]')); await pg.evaluate(() => document.querySelector('button[data-icon]').click());
  await until(pg, () => !!document.querySelector('form[data-icon] textarea')); await pg.type('form[data-icon] textarea', 'Bygget er i middels stand – made-up conclusion.');
  await pg.click('form[data-icon] button[type=submit]');
  check(await until(pg, () => /middels stand/.test(document.querySelector('.t-insp2').textContent)), 'the conclusion is saved');
  /* the report: findings, the photo, the team's name */
  check(await until(pg, () => !!document.querySelector('.t-insp2 .rp-doc')), 'the report is drawn');
  const rp = await pg.evaluate(() => { const d = document.querySelector('.t-insp2 .rp-doc'); return { t: d.textContent, ph: d.querySelectorAll('img[data-rph]').length, tg3: /TG 3/.test(d.textContent) }; });
  check(/Fukt i gulvet/.test(rp.t) && /Sprekk/.test(rp.t) && rp.tg3 && /Madeup Rådgivning AS/.test(rp.t) && !/Madeup Bygg Team/.test(rp.t) && /45/.test(rp.t) && /middels stand/.test(rp.t), 'the report has the findings, the grades, the cost, the conclusion and the company chosen for this befaring (JP 2026-12-02)');
  check(rp.ph === 3 && await until(pg, () => [...document.querySelectorAll('.t-insp2 .rp-doc img[data-rph]')].every(i => i.naturalWidth > 10), 15000), 'the report shows both photos and the cover');
  if (process.env.SHOT) { await sl(800); await pg.screenshot({ path: '/tmp/ti-rep.png' }); await pg.setViewport({ width: 1400, height: 900 }); await sl(800); await pg.screenshot({ path: '/tmp/ti-rep-pc.png' }); await pg.evaluate(() => document.querySelector('[data-istep="p"]').click()); await sl(800); await pg.screenshot({ path: '/tmp/ti-list-pc.png' }); await pg.evaluate(() => document.querySelector('[data-istep="r"]').click()); await pg.setViewport({ width: 400, height: 860, isMobile: true, hasTouch: true }); await sl(800); }
  /* the preview is the PDF itself: real A4 pages (JP 17:37) */
  check(await until(pg, () => { const i = [...document.querySelectorAll('.t-ipages:not(.t-iold) .t-ia4 img')]; return i.length && i.every(x => x.naturalWidth > 10); }, 60000), 'the report shows real A4 pages');
  const a4 = await pg.evaluate(() => { const i = document.querySelector('.t-ia4 img'); return i.naturalHeight / i.naturalWidth; });
  check(Math.abs(a4 - 297 / 210) < .03, 'the pages are A4 ' + a4.toFixed(3));
  if (process.env.SHOT) { await pg.evaluate(() => document.querySelector('.t-irtabs').scrollIntoView()); await sl(400); await pg.screenshot({ path: '/tmp/ti-pages.png' }); await pg.evaluate(() => document.querySelector('[data-idlm]').click()); await sl(300); await pg.screenshot({ path: '/tmp/ti-dl.png' }); await pg.evaluate(() => document.querySelector('[data-idlm]').click()); }
  await pg.evaluate(() => document.querySelector('[data-ipview]').click());
  check(await until(pg, () => !!document.getElementById('ppView'), 20000), 'tapping a page opens the PDF');
  const pdfInfo = await pg.evaluate(() => (document.querySelector('#ppView small') || {}).textContent || '');
  check(/\d+ pages/.test(pdfInfo), 'the PDF has pages ' + JSON.stringify(pdfInfo));
  if (process.env.SHOT) await pg.screenshot({ path: '/tmp/ti-pdf.png' });
  await pg.evaluate(() => { const v = document.getElementById('ppView'); if (v) v.remove(); });
  /* the download menu like a project's: Excel with photos */
  await pg.evaluate(() => { window.__got = []; window.PagedPdf.share = f => { window.__got.push(f); }; document.querySelector('[data-idlm]').click(); });
  check(await until(pg, () => !!document.querySelector('.t-idlm .dc-addlist:not([hidden]) [data-idlall]')), 'Download opens its menu with All in one');
  await pg.evaluate(() => { const c = document.querySelector('[data-idls="pdf"]'); c.click(); });
  check(await pg.evaluate(() => /\(1\)/.test(document.querySelector('[data-idlgo]').textContent)), 'the chosen count follows the ticks');
  await pg.evaluate(() => document.querySelector('[data-idlgo]').click());
  check(await until(pg, () => window.__got.length === 1, 60000), 'the Excel is made');
  const xb = await pg.evaluate(async () => { const f = window.__got[0]; const b = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return { name: f.name, b64: btoa(s) }; });
  if (process.env.XOUT) fs.writeFileSync(process.env.XOUT, Buffer.from(xb.b64, 'base64'));
  const zf = unzip(Buffer.from(xb.b64, 'base64'));
  const wb = zf['xl/workbook.xml'] || '', dash = zf['xl/worksheets/sheet1.xml'] || '', parts = zf['xl/worksheets/sheet2.xml'] || '';
  check(/\.xlsx$/.test(xb.name) && /Dashboard/.test(wb) && /Building parts/.test(wb) && /Summary/.test(wb) && /Photos/.test(wb), 'the Excel has Dashboard, Building parts, Summary and Photos ' + xb.name);
  check(/Fukt i gulvet/.test(parts) && /COUNTIF/.test(dash) && /SUMIFS/.test(dash), 'Building parts has the findings and the Dashboard works from them');
  const charts = Object.keys(zf).filter(n => /^xl\/charts\/chart\d+\.xml$/.test(n));
  check(charts.length >= 2 && charts.every(n => /<c:numCache>/.test(zf[n]) && /<c:strCache>/.test(zf[n])), 'the charts carry their values (shown on a phone) ' + charts.length);
  check(!/<f>'Building parts'!O\d+<\/f>/.test(dash), 'the action on the Dashboard is never a bare reference (it showed 0)');
  check(Object.keys(zf).filter(n => /^xl\/media\/p\d+\.jpeg$/.test(n)).length === 2 && Object.keys(zf).some(n => /^xl\/media\/t\d+\.jpeg$/.test(n)), 'the photos are inside the Excel');
  const jp = zf[Object.keys(zf).find(n => /^xl\/media\/p\d+\.jpeg$/.test(n))], jw = jpegSize(jp);
  check(jw && jw[0] * 3 === jw[1] * 4, 'each photo is cropped to 4:3 ' + JSON.stringify(jw));
  check(!/undefined|NaN|>null</.test(Object.values(zf).filter(v => typeof v === 'string').join('')), 'no undefined/NaN/null in the Excel');
  /* the Excel tab opens the Excel itself (JP 21:44) */
  await pg.evaluate(() => document.querySelector('[data-irtab="x"]').click()); await until(pg, () => !!document.querySelector('[data-ixsheet]'));
  if (process.env.SHOT) { await pg.evaluate(() => document.querySelector('.t-ixopen').scrollIntoView({ block: 'start' })); await sl(400); await pg.screenshot({ path: '/tmp/ti-xtab.png' }); }
  check(await pg.evaluate(() => document.querySelector('.t-ixopen button').textContent.trim() === 'Open' && document.querySelectorAll('.t-ixl [data-ixsheet]').length === 5), 'the Excel tab has one “Open” and lists the five sheets, For import too');
  await pg.evaluate(() => { try { localStorage.setItem('dash.xvZoom', '1'); } catch (e) {} document.querySelector('[data-ixsheet="2"]').click(); });
  check(await until(pg, () => !!document.querySelector('.xv') && /Fukt i gulvet/.test(document.querySelector('.xv').textContent), 30000), 'a sheet in the Excel tab opens in the Excel viewer');
  check(await until(pg, () => document.querySelectorAll('.xv .xv-obj img').length >= 1, 8000), 'the viewer shows the photos on their rows');
  await pg.evaluate(() => { const t = [...document.querySelectorAll('.xv-tabs button, .xv [data-xvs]')].find(b => /Dashboard/.test(b.textContent)); if (t) t.click(); });
  check(await until(pg, () => document.querySelectorAll('.xv .xv-obj svg').length >= 2, 8000), 'the viewer draws the Dashboard charts from their stored values');
  await pg.evaluate(() => { const z = document.querySelector('.xv [data-xv="zin"]'); if (z) { z.click(); z.click(); } }); await sl(400);
  check(await pg.evaluate(() => { const o = document.querySelector('.xv .xv-obj'), lay = document.querySelector('.xv .xv-draw'), t = document.querySelector('.xv .xv-t'); const want = o.style.top; const td = [...t.querySelectorAll('td')].find(c => c.offsetTop + 'px' === want); if (!td) return false; return Math.abs(o.getBoundingClientRect().top - td.getBoundingClientRect().top) < 4; }), 'a chart stays on its cell when the sheet is zoomed');
  await pg.evaluate(() => { const x = document.querySelector('.xv [data-xv="close"]'); if (x) x.click(); }); await sl(400);
  await pg.evaluate(() => document.querySelector('[data-irtab="p"]').click());
  /* the report step (audit 2026-11-30): the download bar first; a new revision in a sheet; removing one asks; the conclusion offers a suggestion */
  check(await pg.evaluate(() => getComputedStyle(document.querySelector('.t-irtabs [aria-selected="true"]')).borderBottomColor === getComputedStyle(document.querySelector('[data-idlm]')).backgroundColor), 'the report tabs take the team colour, like Download');
  check(await pg.evaluate(() => { const bar = document.querySelector('.t-irbar'), cards = document.querySelector('.t-icons'); return !!bar && !!cards && (bar.compareDocumentPosition(cards) & Node.DOCUMENT_POSITION_FOLLOWING); }), 'the download bar comes before the conclusion and revisions');
  await pg.evaluate(() => document.querySelector('[data-irevnew]').click()); await until(pg, () => !!document.querySelector('form[data-irev] input'));
  await pg.type('form[data-irev] input', 'Made-up change'); await pg.evaluate(() => document.querySelector('form[data-irev] button[type=submit]').click());
  check(await until(pg, () => /Made-up change/.test((document.querySelector('.t-irevl') || {}).textContent || ''), 8000), 'a new revision is added from its sheet');
  await pg.evaluate(() => document.querySelector('.t-irevl [data-irevdel]').click());
  check(await until(pg, () => !!document.querySelector('.ask-no'), 5000), 'removing a revision asks first');
  await pg.evaluate(() => document.querySelector('.ask-no').click()); await sl(400);
  check(await pg.evaluate(() => /Made-up change/.test(document.querySelector('.t-irevl').textContent)), '… and saying no keeps it');
  await pg.evaluate(() => document.querySelector('button[data-icon]').click()); await until(pg, () => !!document.querySelector('[data-iconuse]'));
  check(await pg.evaluate(() => /TG3|TG2|faults|avvik/.test(document.querySelector('.t-isugg').textContent)), 'the conclusion sheet offers a suggestion from the findings');
  await pg.keyboard.press('Escape'); await until(pg, () => !document.querySelector('.t-sheetbg:not(.ov-ghost)'));
  /* All in one = one .zip with the PDF and the Excel */
  await pg.evaluate(() => { window.__got = []; document.querySelector('[data-idlm]').click(); });
  await until(pg, () => !!document.querySelector('.t-idlm .dc-addlist:not([hidden]) [data-idlall]'));
  await pg.evaluate(() => document.querySelector('[data-idlall]').click());
  check(await until(pg, () => window.__got.length === 1, 90000), 'All in one gives one file');
  const zb = await pg.evaluate(async () => { const f = window.__got[0]; const b = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return { name: f.name, b64: btoa(s) }; });
  const zn = Object.keys(unzip(Buffer.from(zb.b64, 'base64'), true));
  check(/\.zip$/.test(zb.name) && zn.some(n => /\.pdf$/.test(n)) && zn.some(n => /\.xlsx$/.test(n)), 'the .zip has the PDF and the Excel ' + JSON.stringify(zn));
  check(!/undefined|NaN|\bnull\b/.test(rp.t), 'no undefined/NaN/null in the report');
  /* nothing wider than the phone */
  const wide = await pg.evaluate(() => [...document.querySelectorAll('.t-insp2 *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 2 && !e.closest('.rp-doc table, .rp-doc figure, .dc-fsteps, .t-ifilt'); }).map(e => e.className).slice(0, 5));
  check(!wide.length, 'nothing on the befaring is wider than the phone ' + JSON.stringify(wide));
  /* Norwegian */
  await pg.evaluate(() => localStorage.setItem('team.lang', 'nb')); await pg.reload(); await until(pg, () => !!document.querySelector('.t-insp2 .rp-doc'), 20000);
  const no = await pg.evaluate(() => document.querySelector('.t-insp2').textContent);
  check(/Bygningsdeler/.test(no) && /Rapport/.test(no) && /Konklusjon/.test(no) && !/Worst grade|What should be done|No findings were recorded/.test(no), 'in Norwegian, the report too');
  /* work roles (JP 17:53): the admin adds the usual ones in Roles, gives himself one; it shows in Members and on the befaring */
  await pg.goto(T + '#team'); await until(pg, () => !!document.querySelector('[data-settab=roles]'), 20000);
  await pg.evaluate(() => document.querySelector('[data-settab=roles]').click()); await until(pg, () => !!document.querySelector('[data-act=acctusual]'), 10000);
  await pg.evaluate(() => document.querySelector('[data-act=acctusual]').click()); await until(pg, () => document.querySelectorAll('[data-act=acct]').length === 6);
  check(await pg.evaluate(() => [...document.querySelectorAll('[data-act=acct] b')].map(b => b.textContent).join() === 'Befarer,Vedlikeholdsplanlegger,Driftsoperatør,FDV-dokumentasjon,Entreprenør,Leser – ser alt'), 'Add the usual ones gives six templates');
  await pg.evaluate(() => document.querySelector('[data-act=accp]').click()); await until(pg, () => !!document.querySelector('select[data-gan]'));
  await pg.evaluate(() => { const x = document.querySelector('select[data-gan]'); x.value = 'FDV-dokumentasjon'; x.dispatchEvent(new Event('change', { bubbles: true })); });
  await until(pg, () => !document.querySelector('[data-act=accsave]').disabled); await pg.evaluate(() => document.querySelector('[data-act=accsave]').click());
  check(await until(pg, () => document.querySelector('[data-act=accsave]') && document.querySelector('[data-act=accsave]').disabled, 10000), 'where the admin works is saved');
  await pg.evaluate(() => document.querySelector('[data-settab=members]').click());
  check(await until(pg, () => /FDV-dokumentasjon/.test((document.querySelector('.t-sheet .t-list') || {}).textContent || '')), 'Members shows where he works');
  await pg.goto(T + '#in=' + id); await pg.reload();
  check(await until(pg, () => /FDV-dokumentasjon/.test((document.querySelector('.t-insp2 .t-iwho2') || {}).textContent || ''), 20000), 'the befaring shows who works on it and where they work');
  /* locking: nothing can be changed, the one who locked (or an admin) opens it again (JP 17:53) */
  await pg.click('.t-insp2 [data-imenu]'); await until(pg, () => !!document.querySelector('.t-imenu .dc-addlist:not([hidden]) [data-ilock]'));
  await pg.click('.t-imenu [data-ilock]');
  check(await until(pg, () => !!document.querySelector('.t-ilocked') && !document.querySelector('.t-insp2 [data-iedit], .t-insp2 button[data-icon], .t-insp2 [data-irev]'), 8000), 'locked: a banner, and nothing to edit');
  await pg.click('[data-istep="p"]'); await sl(400);
  check(await pg.evaluate(() => !document.querySelector('[data-ifind], [data-ifdel], [data-ipick], [data-iximp]')), '… no adding parts or findings either');
  await pg.click('[data-iback]'); await until(pg, () => location.hash === '#insp' && !!document.querySelector('.t-irow2'));
  check(await pg.evaluate(() => { const t = document.querySelector('.t-irow2').textContent; return /Låst|Locked/.test(t) && /Pågående|In progress/.test(t) && /2 (funn|findings)/.test(t) && /Kari/.test(t); }), 'the overview shows status, locked, findings and who works on it');
  await pg.evaluate(() => { const r = document.querySelector('[data-iflt="done"]'); r.click(); });
  check(await until(pg, () => !document.querySelector('.t-irow2') && /Ingen med denne statusen|None with this status/.test(document.querySelector('.t-insp2').textContent), 6000), 'the status filter hides the others');
  await pg.evaluate(() => { const r = document.querySelector('[data-iflt="all"]'); r.click(); }); await until(pg, () => !!document.querySelector('.t-irow2'));
  await pg.click('.t-irow2 [data-iopen]'); await until(pg, () => !!document.querySelector('.t-ilocked [data-iunlock]'));
  await pg.click('.t-ilocked [data-iunlock]');
  check(await until(pg, () => !document.querySelector('.t-ilocked') && !!document.querySelector('.t-iul') && !!document.querySelector('[data-ipick], [data-ifind], [data-iedit]'), 8000), 'unlocked: editing again, and it says who unlocked it');
  /* delete asks first; the list is empty after */
  await pg.click('.t-insp2 [data-imenu]'); await until(pg, () => !!document.querySelector('.t-imenu .dc-addlist:not([hidden]) [data-idel]'));
  await pg.click('.t-imenu [data-idel]');
  check(await until(pg, () => !!document.querySelector('.ask-ov, [role=alertdialog], .t-ask, dialog[open]'), 5000), 'deleting the befaring asks first');
  await pg.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter(x => x.offsetParent && /^(Slett|Delete)$/.test(x.textContent.trim())); bs[bs.length - 1].click(); });
  check(await until(pg, () => location.hash === '#insp' && !Object.values(window.__team.recs).some(r => (r.k === 'insp' || r.k === 'inf') && !r.del), 15000), 'the befaring and its findings are gone');
  /* Angre after deleting (JP 21:24): the befaring comes back with its findings, then it is deleted again */
  const nInf = () => pg.evaluate(() => Object.values(window.__team.recs).filter(r => r.k === 'inf' && !r.del).length);
  check(await until(pg, () => { const b = document.querySelector('#toast.on button'); return !!b && /Angre|Undo/.test(b.textContent); }, 3000), 'deleting a befaring offers Angre');
  await pg.evaluate(() => document.querySelector('#toast.on button').click());
  check(await until(pg, () => Object.values(window.__team.recs).some(r => r.k === 'insp' && !r.del && r.d && r.d.name === 'Madeupveien 3') && Object.values(window.__team.recs).filter(r => r.k === 'inf' && !r.del).length >= 2, 10000), 'Angre brings the befaring and its findings back ' + await nInf());
  await pg.evaluate(id => { location.hash = '#in=' + id; }, id); await until(pg, () => !!document.querySelector('.t-insp2 [data-imenu]'), 10000);
  await pg.evaluate(() => document.querySelector('.t-insp2 [data-imenu]').click()); await until(pg, () => !!document.querySelector('.t-imenu [data-idel]'));
  await pg.evaluate(() => document.querySelector('.t-imenu [data-idel]').click()); await until(pg, () => !!document.querySelector('.ask-ok'), 5000);
  await pg.evaluate(() => document.querySelector('.ask-ok').click());
  check(await until(pg, () => location.hash === '#insp' && !Object.values(window.__team.recs).some(r => (r.k === 'insp' || r.k === 'inf') && !r.del), 15000), '… and deleting it again removes it');
  await pg.evaluate(id => { location.hash = '#in=' + id; }, id);
  check(await until(pg, () => /finnes ikke \(lenger\)|not here \(any more\)/.test(document.querySelector('#app').textContent) && !!document.querySelector('#app a[href="#insp"]'), 8000), 'an old link to a deleted befaring says so and leads back');
  await pg.evaluate(() => { location.hash = '#insp'; });
  /* an admin can switch Inspections out of the menu for the whole team */
  await pg.evaluate(() => document.querySelector('[data-act=settings]').click()); await until(pg, () => !!document.querySelector('[data-settab=team]'));
  await pg.evaluate(() => document.querySelector('[data-settab=menu]').click()); await until(pg, () => !!document.querySelector('input[data-pgoff="insp"]'));
  await pg.evaluate(() => document.querySelector('input[data-pgoff="insp"]').click());
  await pg.evaluate(() => { location.hash = '#lcc'; }); check(await until(pg, () => !!document.querySelector('.t-tabs [data-go="lcc"]') && !document.querySelector('.t-ptabs a[href="#insp"]'), 8000), 'switched off: Befaringer is gone from Vedlikehold');
  await pg.evaluate(() => document.querySelector('[data-act=settings]').click()); await until(pg, () => !!document.querySelector('[data-settab=team]'));
  await pg.evaluate(() => document.querySelector('[data-settab=menu]').click()); await until(pg, () => !!document.querySelector('input[data-pgoff="insp"]'));
  await pg.evaluate(() => document.querySelector('input[data-pgoff="insp"]').click()); await pg.evaluate(() => { const c = document.querySelector('.t-sheet [data-act=close]'); if (c) c.click(); });
  await sl(800); await pg.evaluate(() => { location.hash = '#insp'; }); check(await until(pg, () => !!document.querySelector('.t-ipage') && !!document.querySelector('.t-ptabs a[href="#insp"]'), 8000), '… and back when switched on');
  /* befaringer moved from /cmd: the file "Send all to Team" makes is imported in Settings → The team, findings and photos included */
  const mvf = path.join(tmp, 'mv.json');
  fs.writeFileSync(mvf, JSON.stringify({ team: 'insp2', v: 1, list: [{ r: { id: 'x1', building: 'Madeup skole', no: '2026-007', date: '2026-11-12', address: 'Testgata 9', client: 'Madeup kommune', level: '2', conclusion: 'Made-up conclusion from cmd.', docs: 'Nei', revs: [{ id: 'r1', n: '01', date: '2026-11-13', text: 'First' }] },
    f: [{ id: 'a', code: '23', part: 'Sørvegg', tg: '2', kg: '2', kt: 'safety', text: 'Råte i kledning – made-up', action: 'Bytt bord', when: 'y1', cost: 25000, photo: 'ph1' }, { id: 'b', code: '', tg: '1', kg: '1', text: 'Liten sprekk – made-up' }, { id: 'c', code: '0301', part: 'Vindu, soverom', tg: '2', kg: '3', text: 'Made-up – a code that is not NS 3451' }],
    ph: { ph1: 'data:image/png;base64,' + pngB64 } }] }));
  await pg.evaluate(() => { if (document.querySelector('.t-sheetbg')) document.querySelector('.t-sheetbg').click(); location.hash = '#insp'; }); await sl(800);
  if (!(await pg.evaluate(() => !!document.querySelector('input[data-dcimport]')))) { await pg.evaluate(() => document.querySelector('[data-act=settings]').click()); await until(pg, () => !!document.querySelector('[data-settab=team]')); }
  await pg.evaluate(() => document.querySelector('[data-settab=team]').click()); await until(pg, () => !!document.querySelector('input[data-dcimport]'));
  await (await pg.$('input[data-dcimport]')).uploadFile(mvf);
  check(await until(pg, () => { const R = Object.values(window.__team.recs); const i = R.find(r => r.k === 'insp' && !r.del && r.d && r.d.v === 2 && r.d.name === 'Madeup skole'); if (!i) return false; const f = R.filter(r => r.k === 'inf' && !r.del && r.d && r.d.pi === i.id); return f.length === 3 && f.some(x => x.d.pf && x.d.pf.fid) && i.d.conclusion && i.d.revs.length === 1 && i.d.level === '2'; }, 30000), 'a befaring moved from /cmd arrives with its findings, photo, conclusion and revision');
  check(await until(pg, () => location.hash === '#insp' && /Madeup skole/.test((document.querySelector('.t-irow2') || {}).textContent || ''), 10000), '… and lands on the Inspections overview');
  /* live audit 2026-11-30: a code that is not NS 3451 gets its own group with the finding's own words, a "Nei" in the old documents field is no document, Esc closes the ⋯ menu */
  await pg.evaluate(() => { const r = [...document.querySelectorAll('[data-iopen]')].find(x => /Madeup skole/.test(x.textContent)); r.click(); });
  check(await until(pg, () => !!document.querySelector('.t-insp2 .fdv-title h2')), 'the moved befaring opens');
  check(await pg.evaluate(() => !document.querySelector('.t-insp2 .t-ipre') || ![...document.querySelectorAll('.t-insp2 .t-ipre')].some(p => p.textContent.trim() === 'Nei')), 'an old “Nei” in the documents field is not shown as a document');
  await pg.evaluate(() => document.querySelector('[data-istep="p"]').click());
  check(await until(pg, () => /Andre koder – ikke i NS 3451/.test(document.querySelector('.t-insp2').textContent) && /Vindu, soverom/.test([...document.querySelectorAll('.t-insp2 .t-iparts')].map(x => x.textContent).join(' ')) && ![...document.querySelectorAll('.t-insp2 .fdv-h')].some(h => h.textContent.trim() === '0')), 'a code that is not NS 3451 has its own group and the finding’s own words ' + await pg.evaluate(() => [...document.querySelectorAll('.t-insp2 .fdv-h, .t-insp2 .t-iparts b')].map(x => x.textContent).join(' / ')));
  await pg.evaluate(() => document.querySelector('.t-insp2 [data-imenu]').click()); await until(pg, () => !!document.querySelector('.t-imenu .dc-addlist:not([hidden])'));
  await pg.keyboard.press('Escape');
  check(await until(pg, () => !document.querySelector('.t-imenu .dc-addlist:not([hidden])'), 3000), 'Esc closes the ⋯ menu');
  /* JP 20:37 – the audit's suggestions: the offer to set In progress, empty numbers shown, the cost with spaces, removing asks first, the cover's colour field */
  check(await pg.evaluate(() => !!document.querySelector('.t-istnote [data-ist$=":go"]')), 'a befaring with findings that is “Not started” offers “Sett til Pågående”');
  await pg.evaluate(() => document.querySelector('.t-istnote [data-ist]').click());
  check(await until(pg, () => !document.querySelector('.t-istnote') && /Pågående/.test(document.querySelector('.t-insp2 .dc-verdict').textContent), 8000), '… which sets it, and the offer goes');
  await pg.evaluate(() => document.querySelector('[data-istep="b"]').click());
  check(await until(pg, () => { const t = [...document.querySelectorAll('.t-insp2 .fdv-kv tr')].map(r => r.textContent); return t.some(x => /Byggnummer.*Ikke satt.*Legg til/.test(x)) && t.some(x => /Eiendomsnummer.*Ikke satt/.test(x)); }), 'empty building and property numbers are shown with “Legg til”');
  await pg.evaluate(() => document.querySelector('[data-istep="p"]').click()); await sl(300);
  await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-ipart]')].find(x => /Yttervegger|23/.test(x.textContent)); b.click(); }); await until(pg, () => !!document.querySelector('[data-ifind][data-fid]'));
  await pg.evaluate(() => document.querySelector('[data-ifind][data-fid]').click()); await until(pg, () => !!document.querySelector('.t-ifform input[name=cost]'));
  check(await pg.evaluate(() => /^25\s000$/.test(document.querySelector('.t-ifform input[name=cost]').value)), 'the cost is shown with a space for thousands ' + await pg.evaluate(() => JSON.stringify(document.querySelector('.t-ifform input[name=cost]').value)));
  await pg.keyboard.press('Escape'); await until(pg, () => !document.querySelector('.t-sheetbg:not(.ov-ghost)'));
  const nF = () => pg.evaluate(() => document.querySelectorAll('[data-ifdel]').length);
  const n0 = await nF(); await pg.evaluate(() => document.querySelector('[data-ifdel]').click());
  check(await until(pg, () => !!document.querySelector('.ask-no'), 3000) && (await nF()) === n0, 'removing a finding asks first');
  await pg.keyboard.press('Escape'); await sl(500);
  check((await nF()) === n0, '… and saying no keeps it');
  if (process.env.SHOT) { await pg.evaluate(() => document.querySelector('[data-istep="r"]').click()); await until(pg, () => { const i = document.querySelector('.t-ipages:not(.t-iold) .t-ia4 img'); return i && i.naturalWidth > 10; }, 60000); await pg.evaluate(() => document.querySelector('.t-ia4').scrollIntoView()); await sl(400); await pg.screenshot({ path: '/tmp/ti-cover0.png' }); await pg.evaluate(() => document.querySelectorAll('.t-ia4')[1].scrollIntoView()); await sl(600); await pg.screenshot({ path: '/tmp/ti-cover1.png' }); const pgs = await pg.evaluate(() => [...document.querySelectorAll('.t-ia4 img')].map(i => i.src)); pgs.forEach((u, i) => require('fs').writeFileSync('/tmp/ti-p' + (i + 1) + '.jpg', Buffer.from(u.split(',')[1], 'base64'))); }

  /* Oversikt shows the befaringer still being worked on (audit 2026-11-30) */
  await pg.evaluate(() => { location.hash = '#overview'; });
  check(await until(pg, () => !!document.querySelector('a.t-inspc[href^="#in="]'), 8000), 'Oversikt lists the befaringer in progress');
  /* Møter and Oppgaver: the same toolbar and empty state as the other list pages */
  await pg.evaluate(() => { location.hash = '#meetings'; }); check(await until(pg, () => !!document.querySelector('.t-lbar [data-act=newMeeting]') && !!document.querySelector('.t-lnone')), 'Møter has the shared toolbar and empty state');
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  /* live check 2026-12-01: a part with a finding can't be set to Unchanged, and the report counts the parts like the app does */
  { const pc = await pg.evaluate(() => { const r = Object.values(window.__team.recs).find(x => x.k === 'insp' && x.d && x.d.v === 2 && !x.del && Object.values(window.__team.recs).some(y => y.k === 'inf' && !y.del && y.d && y.d.pi === x.id && y.d.code)); if (!r) return null; const f = Object.values(window.__team.recs).find(y => y.k === 'inf' && !y.del && y.d && y.d.pi === r.id && y.d.code && y.d.code.length > 2); return f ? { id: r.id, c: f.d.code, inList: (r.d.parts || []).some(p => p.c === f.d.code) } : null; });
    if (pc) {
      await pg.goto(T + '#in=' + pc.id); await until(pg, () => !!document.querySelector('.dc-fsteps'), 15000); await pg.evaluate(() => document.querySelectorAll('.dc-fsteps button')[1].click()); await until(pg, () => !!document.querySelector('[data-ipart]'), 8000);
      await pg.evaluate(() => [...document.querySelectorAll('[data-ipfold][aria-expanded="false"]')].forEach(b => b.click())); await new Promise(r => setTimeout(r, 300));
      await pg.evaluate(c => document.querySelector('[data-ipart$=":' + c + '"]').click(), pc.c); await until(pg, () => !!document.querySelector('[data-ips$=":ok"]'), 8000);
      await pg.evaluate(() => document.querySelector('[data-ips$=":ok"]').click()); await new Promise(r => setTimeout(r, 800));
      check(await pg.evaluate(a => { const r = window.__team.recs[a.id]; return ((r.d.ps || {})[a.c] || {}).st !== 'ok'; }, pc), 'a part with a finding can’t be set to Unchanged (live check 2026-12-01)'); } }
  /* Settings never puts the cursor in a field by itself */
  await pg.goto(T + '#team'); await until(pg, () => !!document.querySelector('[data-settab=roles]'), 15000); await pg.evaluate(() => document.querySelector('[data-settab=roles]').click()); await new Promise(r => setTimeout(r, 600));
  check(await pg.evaluate(() => !/^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')), 'Settings → Roles opens without a field in focus (live check 2026-12-01)');
  await b.close(); done();
})().catch(e => { console.error(e); check(false, String(e)); done(); });
