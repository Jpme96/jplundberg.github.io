/* The photo round (JP 2026-12-02, preview approved 10:18): start a photo round with only a name, take photos in Team's own camera with a
   place chip, upload photos (made JPG, the camera's own date from EXIF), lay them on an anlegg – a new NS part made while sorting – or as
   general, two people's records apart, "Open as a tab" and close it, only sorted photos in the report's photo documentation, the zip with
   the team's names and the Excel's photo list. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const zlib = require('zlib');
function unzip(buf, namesOnly) { const out = {}; let e = buf.length - 22; while (e > 0 && buf.readUInt32LE(e) !== 0x06054b50) e--; let p = buf.readUInt32LE(e + 16); const n = buf.readUInt16LE(e + 10);
  for (let i = 0; i < n; i++) { const m = buf.readUInt16LE(p + 10), cs = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42), name = buf.slice(p + 46, p + 46 + nl).toString();
    if (!namesOnly) { const ds = lo + 30 + buf.readUInt16LE(lo + 26) + buf.readUInt16LE(lo + 28), raw = buf.slice(ds, ds + cs), d = m === 8 ? zlib.inflateRawSync(raw) : raw; out[name] = /\.(xml|rels)$/.test(name) ? d.toString('utf8') : d; } else out[name] = 1; p += 46 + nl + xl + cl; }
  return out; }
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const shot = async (pg, n) => { if (process.env.SHOT) await pg.screenshot({ path: '/tmp/tph-' + n + '.png' }); };
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 680, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tph-'));
/* a JPEG with the camera's date in it: an APP1 Exif segment with DateTimeOriginal */
function withExif(jpg, when) {
  const ascii = Buffer.from(when + '\0', 'latin1');   /* 20 bytes */
  const t = Buffer.alloc(8 + 2 + 12 + 4 + 2 + 12 + 4 + ascii.length); let o = 0;
  t.write('II', 0, 'latin1'); t.writeUInt16LE(42, 2); t.writeUInt32LE(8, 4); o = 8;
  t.writeUInt16LE(1, o); o += 2; t.writeUInt16LE(0x8769, o); t.writeUInt16LE(4, o + 2); t.writeUInt32LE(1, o + 4); t.writeUInt32LE(26, o + 8); o += 12; t.writeUInt32LE(0, o); o += 4;
  t.writeUInt16LE(1, o); o += 2; t.writeUInt16LE(0x9003, o); t.writeUInt16LE(2, o + 2); t.writeUInt32LE(ascii.length, o + 4); t.writeUInt32LE(44, o + 8); o += 12; t.writeUInt32LE(0, o); o += 4;
  ascii.copy(t, o);
  const body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), t]), seg = Buffer.alloc(4); seg.writeUInt16BE(0xFFE1, 0); seg.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([jpg.slice(0, 2), seg, body, jpg.slice(2)]);
}
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const pg = await b.newPage(); await pg.setViewport({ width: 820, height: 1180, isMobile: false, hasTouch: true });
  const errs = []; pg.on('pageerror', e => { errs.push(e.message); if (process.env.DBG) console.log('PAGEERR', e.stack); });
  const ck = sel => pg.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => x.offsetParent) || document.querySelector(s); if (!e) throw new Error('no ' + s); e.click(); }, sel);
  const recs = (k) => pg.evaluate(k => Object.values(window.__team.recs).filter(r => !r.del && r.d && r.k === k).map(r => ({ id: r.id, d: r.d })), k);
  await pg.setCookie({ name: 'who', value: 'owner%40x.no', domain: 'localhost', path: '/' });
  await pg.evaluateOnNewDocument(() => { if (!localStorage.getItem('team.lang')) localStorage.setItem('team.lang', 'en'); });
  await pg.goto(T); await pg.waitForSelector('form[data-form=setup]');
  await pg.type('input[name=name]', 'Kari'); await pg.type('input[name=pass]', 'owner-pass-1'); await pg.type('input[name=pass2]', 'owner-pass-1');
  await pg.click('button[type=submit]'); await until(pg, () => !!document.querySelector('.t-tabs'), 20000);
  await pg.goto(T + '#insp'); await until(pg, () => !!document.querySelector('.t-insp2 [data-iquick]'), 15000);
  /* start a photo round: only the name, the camera opens at once */
  await ck('.t-insp2 [data-iquick]'); await until(pg, () => !!document.querySelector('form[data-iquickf]'));
  await pg.type('form[data-iquickf] input[name=name]', 'Madeupveien 12'); await ck('form[data-iquickf] button[type=submit]');
  check(await until(pg, () => !!document.querySelector('.t-cam [data-camnat][capture]') && /Take photo/.test(document.querySelector('.t-camgo').textContent), 15000), '“Start a photo round” makes the inspection and opens the photo bar – “Take photo” opens the phone\'s own camera');
  const pi = (await recs('insp'))[0].id;
  check(await pg.evaluate(() => /Take photos · Madeupveien 12/.test(document.querySelector('.t-camhead').textContent) && !document.querySelector('video')), 'the bar says which inspection, and there is no live camera of Team\'s own');
  const camJpg = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 1200; c.height = 900; const x = c.getContext('2d'); x.fillStyle = '#6a9'; x.fillRect(0, 0, 1200, 900); return c.toDataURL('image/jpeg', .8).split(',')[1]; });
  const c1 = path.join(tmp, 'IMG_0001.jpg'), c2 = path.join(tmp, 'IMG_0002.jpg'); fs.writeFileSync(c1, Buffer.from(camJpg, 'base64')); fs.writeFileSync(c2, Buffer.from(camJpg, 'base64'));
  check(await pg.evaluate(() => /No place/.test(document.querySelector('.t-camchip.on').textContent) && !!document.querySelector('.t-cambg')), 'the bar starts with “No place” chosen, over a dimmed page (JP 12:41)');
  await (await pg.$('.t-cam [data-camnat]')).uploadFile(c1);
  check(await until(pg, () => /1 taken/.test(document.querySelector('.t-camcnt').textContent) && /Take next/.test(document.querySelector('.t-camgo').textContent) && /url\(/.test(document.querySelector('.t-camth').style.backgroundImage), 15000), 'back from the camera the bar shows the photo, “1 taken” and “Take next”');
  await pg.setViewport({ width: 393, height: 852, isMobile: false, hasTouch: true }); await ck('[data-camplus]'); await until(pg, () => !!document.querySelector('[data-camnew]')); await sl(300); await shot(pg, 'cam-add'); await pg.setViewport({ width: 820, height: 1180, isMobile: false, hasTouch: true });
  check(await pg.evaluate(() => { const r = document.querySelector('[data-camnew]').getBoundingClientRect(), b = document.querySelector('.t-cam').getBoundingClientRect(); return !document.querySelector('.t-camchips [data-camnew]') && r.left >= b.left && r.right <= b.right; }), 'the new place is typed on its own row, inside the bar');
  await pg.type('[data-camnew]', 'Kjeller'); await pg.keyboard.press('Enter');
  check(await until(pg, () => /Kjeller/.test((document.querySelector('.t-camchip.on') || {}).textContent || '')), '+ New place adds a place chip on the spot and chooses it');
  check(await until(pg, () => Object.values(window.__team.recs).some(r => !r.del && r.k === 'iph' && r.d && r.d.pl === 'Kjeller'), 10000), 'choosing a place after the shot tags the photo just taken');
  await (await pg.$('.t-cam [data-camnat]')).uploadFile(c2);
  check(await until(pg, () => /2 taken · the last one in Kjeller/.test(document.querySelector('.t-camcnt').textContent), 15000), 'the next photo keeps the place');
  /* on a phone: the chosen place is in view and a message sits at the top – never over the bar (JP 11:15) */
  await pg.setViewport({ width: 393, height: 852, isMobile: false, hasTouch: true }); await sl(300);
  await pg.evaluate(() => { const t = document.getElementById('toast'); t.textContent = '2 photos deleted'; t.classList.add('on'); });
  await sl(400); await shot(pg, 'cam-phone');
  const lay = await pg.evaluate(() => { const r = e => e.getBoundingClientRect(), row = r(document.querySelector('.t-camchips')), on = r(document.querySelector('.t-camchip.on')), t = r(document.getElementById('toast')), bar = r(document.querySelector('.t-cam'));
    return { inView: on.left >= row.left - 1 && on.right <= row.right + 1, apart: t.bottom <= bar.top, fits: bar.left >= 0 && bar.right <= innerWidth + 1 && bar.bottom <= innerHeight + 1 }; });
  check(lay.inView && lay.apart && lay.fits, 'the bar on a phone: the chosen place in view, a message not over it ' + JSON.stringify(lay));
  await pg.evaluate(() => document.getElementById('toast').classList.remove('on'));
  await pg.setViewport({ width: 820, height: 1180, isMobile: false, hasTouch: true }); await sl(200);
  await ck('[data-camdone]');
  check(await until(pg, async () => true) && await until(pg, (id) => Object.values(window.__team.recs).filter(r => !r.del && r.k === 'iph' && r.d && r.d.pi === id && r.d.pf && r.d.pf.fid).length === 2, 20000, pi), 'two photo records with their files');
  let ph = await recs('iph');
  check(ph.every(p => p.d.pl === 'Kjeller' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(p.d.dt) && p.d.to === ''), 'each keeps its place, the moment it was taken, and lies in the pile');
  check(await until(pg, () => !document.querySelector('.t-cam')) && await until(pg, () => /2 photos to sort/.test((document.querySelector('.t-phpile') || {}).textContent || '')), 'Done closes the bar; Building parts shows “2 photos to sort”');
  /* upload: a PNG becomes JPG, the camera date comes from EXIF */
  const jpgB64 = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 800; c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#58a'; x.fillRect(0, 0, 800, 600); return c.toDataURL('image/jpeg', .8).split(',')[1]; });
  const pngB64 = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#a85'; x.fillRect(0, 0, 900, 600); return c.toDataURL('image/png').split(',')[1]; });
  const f1 = path.join(tmp, 'IMG_4101.jpg'), f2 = path.join(tmp, 'skisse.png');
  fs.writeFileSync(f1, withExif(Buffer.from(jpgB64, 'base64'), '2026:11:28 13:40:00')); fs.writeFileSync(f2, Buffer.from(pngB64, 'base64'));
  await (await pg.$('input[data-iphup]')).uploadFile(f1, f2);
  check(await until(pg, (id) => Object.values(window.__team.recs).filter(r => !r.del && r.k === 'iph' && r.d && r.d.pi === id).length === 4, 20000, pi), 'two uploaded photos join the pile');
  ph = await recs('iph'); const ex = ph.find(p => /^2026-11-28T13:40/.test(p.d.dt));
  check(!!ex, 'the uploaded JPEG keeps the camera\'s own date (EXIF) ' + JSON.stringify(ph.map(p => p.d.dt)));
  const kinds = await pg.evaluate(async (ids) => { const out = []; for (const id of ids) { const r = window.__team.recs[id]; const b = await window.__ih_get(r.d); out.push(b ? b.type : null); } return out; }, ph.map(p => p.id)).catch(() => null);
  /* sorting: choose photos, add a new NS part while sorting, the photos go on it */
  await ck('[data-iphsort$=":todo"]'); await until(pg, () => document.querySelectorAll('.t-sheet [data-iphsel]').length === 4);
  check(await pg.evaluate(() => [...document.querySelectorAll('.t-sheet .t-phday')].length === 2 && /28 November 2026/i.test(document.querySelector('.t-sheet .t-phday').textContent)), 'the photos are grouped by the day they were taken, the oldest first');
  /* a photo large: the eye opens it, › goes on, Esc closes (JP 15:48, no Choose 16:37) */
  await ck('.t-sheet .t-phzoom');
  check(await until(pg, () => { const i = document.querySelector('.t-phview .t-pvimg img'); return !!i && /^blob:/.test(i.src) && /1 \/ 4/.test(document.querySelector('.t-pvtop').textContent); }), 'the magnifier shows the photo large, 1 / 4');
  await sl(700); await shot(pg, 'view'); await ck('.t-phview [data-pvgo="1"]'); await until(pg, () => /2 \/ 4/.test(document.querySelector('.t-pvtop').textContent));
  check(await pg.evaluate(() => !document.querySelector('.t-phview button[data-pvsel]') && getComputedStyle(document.querySelector('.t-phview')).backgroundColor === 'rgb(14, 14, 18)'), '› goes to the next one; the large view only shows – no Choose button, and nothing shows through it (JP 16:37)');
  check(await pg.evaluate(() => { const i = document.querySelector('.t-pvimg img').getBoundingClientRect(), b = document.querySelector('.t-pvbot').getBoundingClientRect(), t = document.querySelector('.t-pvtop').getBoundingClientRect(); return i.bottom <= b.top + 1 && i.top >= t.bottom - 1; }), 'the photo stays between the top line and the caption');
  /* zoom (JP 17:38): a double-tap zooms in where you tap, 0 (or a double-tap) goes back, the wheel zooms too */
  const bx = await pg.evaluate(() => { const r = document.querySelector('.t-pvimg').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await pg.mouse.click(bx.x + 40, bx.y + 20); await sl(60); await pg.mouse.click(bx.x + 40, bx.y + 20); await sl(200);
  check(await pg.evaluate(() => document.querySelector('.t-phview').classList.contains('t-pvzoomed') && /scale\(2\.5\)/.test(document.querySelector('.t-pvimg img').style.transform) && !!document.querySelector('.t-phview')), 'a double-tap zooms the photo in (2.5×) and the view stays open'); await shot(pg, 'zoom');
  await pg.mouse.move(bx.x, bx.y); await pg.mouse.down(); await pg.mouse.move(bx.x - 60, bx.y - 30, { steps: 4 }); await pg.mouse.up(); await sl(100);
  check(await pg.evaluate(() => /translate\(-?\d/.test(document.querySelector('.t-pvimg img').style.transform) && /2 \/ 4/.test(document.querySelector('.t-pvtop').textContent)), 'dragging moves the zoomed photo – it does not go to the next one');
  await pg.keyboard.press('0'); await sl(100);
  check(await pg.evaluate(() => !document.querySelector('.t-phview').classList.contains('t-pvzoomed') && !document.querySelector('.t-pvimg img').style.transform), '0 shows the whole photo again');
  await pg.mouse.move(bx.x, bx.y); await pg.mouse.wheel({ deltaY: -300 }); await sl(150);
  check(await pg.evaluate(() => document.querySelector('.t-phview').classList.contains('t-pvzoomed')), 'the mouse wheel zooms');
  await pg.keyboard.press('0'); await sl(60);
  await pg.keyboard.press('Escape');
  check(await until(pg, () => !document.querySelector('.t-phview') && !!document.querySelector('.t-sheet') && !document.querySelector('.t-sheet .t-ph.on')), 'Esc closes the large view and the sheet stays');
  check(await pg.evaluate(() => /Download all 4 photos/.test(document.querySelector('.t-sheet').innerText)), 'with nothing chosen the sheet offers all photos as a zip');
  await shot(pg, 'sort'); const sels = await pg.$$('.t-sheet [data-iphsel]'); await sels[1].click(); await sels[2].click();
  check(await until(pg, () => /2 chosen/.test(document.querySelector('.t-phwhere').textContent)), 'tapping photos chooses them');
  await sl(300); await shot(pg, 'chosen'); await ck('.t-sheet [data-iphadd]'); await until(pg, () => !!document.querySelector('[data-iphnq]'));
  await pg.type('[data-iphnq]', '332');
  check(await until(pg, () => !!document.querySelector('[data-iphnew="332"]')), '“Add building part” searches NS 3451 while sorting');
  await ck('[data-iphnew="332"]');
  check(await until(pg, (id) => { const r = Object.values(window.__team.recs).find(x => x.id === id); return r && (r.d.parts || []).some(p => p.c === '332'); }, 10000, pi), 'the part is added to the inspection');
  check(await until(pg, () => Object.values(window.__team.recs).filter(r => !r.del && r.k === 'iph' && r.d && r.d.to === '332').length === 2), 'and the two photos lie on it');
  await until(pg, () => document.querySelectorAll('.t-sheet [data-iphsel]').length === 2);
  await (await pg.$$('.t-sheet [data-iphsel]'))[0].click(); await until(pg, () => !!document.querySelector('.t-sheet [data-iphto="gen"]'));
  await ck('.t-sheet [data-iphto="gen"]');
  check(await until(pg, () => Object.values(window.__team.recs).filter(r => !r.del && r.k === 'iph' && r.d && r.d.to === 'gen').length === 1), '“General” keeps a photo for the report\'s photo documentation');
  /* open as a tab, close it again */
  await ck('.t-sheet [data-iphtab$=":1"]');
  check(await until(pg, () => document.querySelectorAll('.dc-fsteps [data-istep]').length === 4 && !!document.querySelector('.t-phtab')), '“Open as a tab” gives the inspection a Photos step and opens it');
  check(await pg.evaluate(() => /1 photo to sort/.test(document.querySelector('.dc-fsteps [data-istep="i"]').textContent)), 'the step says how many are left to sort');
  await sl(400); await shot(pg, 'tab'); await ck('[data-iphtab$=":0"]');
  check(await until(pg, () => document.querySelectorAll('.dc-fsteps [data-istep]').length === 3), '“Close the tab” takes it away again');
  /* the part shows its photos */
  await ck('[data-istep="p"]'); await until(pg, () => !!document.querySelector('[data-ipart$=":332"]')); await ck('[data-ipart$=":332"]');
  await sl(800); await shot(pg, 'part');
  check(await until(pg, () => document.querySelectorAll('.t-phmini img').length === 2), 'the anlegg shows the photos laid on it');
  /* the report: only sorted photos, in Photo documentation */
  await ck('[data-istep="r"]');
  check(await until(pg, () => { const d = document.querySelector('.t-insp2 .rp-doc'); return !!d && !!d.querySelector('.rp-fdoc'); }, 20000), 'the report has Photo documentation');
  const fd = await pg.evaluate(() => { const s = document.querySelector('.t-insp2 .rp-doc .rp-fdoc'); return { n: s.querySelectorAll('img[data-rph]').length, t: s.innerText }; });
  check(fd.n === 3 && /General/.test(fd.t) && /332/.test(fd.t), 'with the three sorted photos – the unsorted one stays out ' + JSON.stringify(fd));
  /* the zip: a folder per anlegg, names by the team's rule */
  await pg.evaluate(() => { window.__got = []; window.PagedPdf.share = f => { window.__got.push(f); }; document.querySelector('[data-idlm]').click(); });
  check(await until(pg, () => !!document.querySelector('[data-idls="ph"]')), 'Download offers “Photos (.zip)”');
  await pg.evaluate(() => { const set = (k, on) => { const c = document.querySelector('[data-idls="' + k + '"]'); if (c && c.checked !== on) c.click(); }; set('pdf', false); set('x', false); set('ph', true); document.querySelector('[data-idlgo]').click(); });
  check(await until(pg, () => window.__got.length === 1, 30000), 'the photo zip is made');
  const zb = await pg.evaluate(async () => { const f = window.__got[0]; const b = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return { name: f.name, b64: btoa(s) }; });
  const zn = Object.keys(unzip(Buffer.from(zb.b64, 'base64'), true));
  check(zn.length === 4 && zn.some(n => /^Unsorted\/Unsorted[^/]*\.jpg$/.test(n)) && zn.filter(n => /^332[^/]*\/Kjeller–332–[^/–]+–\d{4}-\d{2}-\d{2}\.jpg$/.test(n)).length === 1 && zn.filter(n => /^332[^/]*\/Kjeller–332–[^/–]+–\d{4}-\d{2}-\d{2}–2\.jpg$/.test(n)).length === 1 && zn.includes('General/General–2026-11-28.jpg'), 'all photos: a folder per anlegg, the unsorted in their own, names by the FDVU rule (place–anlegg–part–date, “–2” only when two would be the same) ' + JSON.stringify(zn));
  /* the team's rule changes the names */
  await pg.evaluate(() => { location.hash = '#overview'; }); await until(pg, () => !!document.querySelector('[data-act=settings]'), 15000);
  await pg.evaluate(() => document.querySelector('[data-act=settings]').click()); await until(pg, () => !!document.querySelector('[data-settab=vh]'), 8000); await pg.evaluate(() => document.querySelector('[data-settab=vh]').click());
  check(await until(pg, () => !!document.querySelector('select[data-phnp="pl"]') && /332|360\.000/.test(document.querySelector('.t-phnex').textContent)), 'Settings → Maintenance has “Photo names” with an example');
  const setSel = (sel, v) => pg.evaluate((s, v) => { const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, sel, v);
  check(await pg.evaluate(() => /^4512–U1–U1-03 Fyrrom–/.test(document.querySelector('.t-phnex code').textContent)), 'the standard has the floor before the room (eiendom–etasje–rom, the FDVU spec)');
  await setSel('select[data-phnp="pl"]', '0'); await until(pg, () => !/Fyrrom/.test(document.querySelector('.t-phnex').textContent));
  await setSel('select[data-phnp="fl"]', '0'); await until(pg, () => !/U1/.test(document.querySelector('.t-phnex').textContent));
  check(/^4512–/.test(await pg.evaluate(() => document.querySelector('.t-phnex code').textContent)), 'the standard name starts with the property number (forvaltningsenhetsnummer = eiendomsnummer, JP 23:38)');
  await setSel('select[data-phnp="eno"]', '0'); await until(pg, () => !/^4512/.test(document.querySelector('.t-phnex code').textContent));
  await setSel('select[data-phnsep]', '-');
  check(await until(pg, () => document.querySelector('.t-phnex code').textContent === '360.000-Luftbehandling-2026-12-02.jpg'), 'turning pieces off and changing the separator shows at once ' + await pg.evaluate(() => document.querySelector('.t-phnex code').textContent));
  await pg.keyboard.press('Escape'); await pg.evaluate(() => { const x = document.querySelector('.t-sheet [data-act=close]'); if (x) x.click(); }); await sl(400);
  await pg.goto(T + '#in=' + pi); await until(pg, () => !!document.querySelector('[data-idlm]'), 20000);
  await pg.evaluate(() => { window.__got = []; document.querySelector('[data-idlm]').click(); }); await sl(200);
  await pg.evaluate(() => { const set = (k, on) => { const c = document.querySelector('[data-idls="' + k + '"]'); if (c && c.checked !== on) c.click(); }; set('pdf', false); set('x', false); set('ph', true); document.querySelector('[data-idlgo]').click(); });
  await until(pg, () => window.__got.length === 1, 30000);
  const zb2 = await pg.evaluate(async () => { const f = window.__got[0]; const b = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); });
  const zn2 = Object.keys(unzip(Buffer.from(zb2, 'base64'), true));
  check(zn2.some(n => /\/332-[^/]+-\d{4}-\d{2}-\d{2}\.jpg$/.test(n)) && !zn2.some(n => / /.test(n.split('/').pop())), 'the team\'s photo name rule is followed ' + JSON.stringify(zn2));
  /* the Excel has the photo list */
  await pg.evaluate(() => { window.__got = []; document.querySelector('[data-idlm]').click(); }); await sl(200);
  await pg.evaluate(() => { const set = (k, on) => { const c = document.querySelector('[data-idls="' + k + '"]'); if (c && c.checked !== on) c.click(); }; set('pdf', false); set('x', true); set('ph', false); document.querySelector('[data-idlgo]').click(); });
  check(await until(pg, () => window.__got.length === 1, 60000), 'the Excel is made');
  const xb = await pg.evaluate(async () => { const f = window.__got[0]; const b = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); });
  const zf = unzip(Buffer.from(xb, 'base64'));
  check(/Photo list/.test(zf['xl/workbook.xml'] || '') && /332-[^<]*\d{4}-\d{2}-\d{2}\.jpg/.test(zf['xl/worksheets/sheet6.xml'] || ''), 'the Excel has the photo list with the file names');
  /* JP 17:38: the sort sheet is bigger on a PC, photos waiting to upload are said, the same name twice is asked and tagged */
  await pg.setViewport({ width: 1400, height: 900 }); await pg.goto(T + '#in=' + pi); await until(pg, () => !!document.querySelector('[data-istep="p"]'), 15000); await ck('[data-istep="p"]'); await sl(500);
  await pg.evaluate(() => { const b = document.querySelector('[data-iphsort]'); if (b) b.click(); }); await until(pg, () => !!document.querySelector('.t-sheet .t-phgrid'));
  check(await pg.evaluate(() => { const w = document.querySelector('.t-sheet').getBoundingClientRect().width / (parseFloat(getComputedStyle(document.documentElement).zoom) || 1 || 1), t = document.querySelector('.t-sheet .t-ph').getBoundingClientRect().width; return w > 900 && t >= 170; }), 'on a PC the sort sheet is wide and the photos big'); await shot(pg, 'sort-pc');
  check(await pg.evaluate(() => !!document.querySelector('.t-sheet .t-shx')), 'the sort sheet has its ✕ (it was missing – the class list had two names)');
  await pg.evaluate(() => document.querySelector('.t-sheet [data-act=close]').click()); await sl(300);
  await pg.evaluate(() => { const r = Object.values(window.__team.recs).find(x => x.k === 'iph' && !x.del); r.d.pq = 1; location.hash = '#insp'; }); await sl(600);
  await pg.evaluate(p => { location.hash = '#in=' + p; }, pi); await until(pg, () => !!document.querySelector('[data-istep="p"]')); await ck('[data-istep="p"]');
  check(await until(pg, () => /1 photo is waiting to upload/.test((document.querySelector('.t-phwaitq') || {}).textContent || '')), 'a photo still waiting to upload is said under the photo buttons'); await shot(pg, 'waiting');
  await pg.goto(T + '#insp'); await until(pg, () => !!document.querySelector('.t-insp2 [data-iquick]'), 15000);
  await ck('.t-insp2 [data-iquick]'); await until(pg, () => !!document.querySelector('form[data-iquickf]'));
  await pg.type('form[data-iquickf] input[name=name]', 'Madeupveien 12'); await ck('form[data-iquickf] button[type=submit]');
  check(await until(pg, () => /already an inspection/.test((document.querySelector('.ask-ov') || {}).textContent || '')), 'a photo round with the name of another inspection asks first');
  await pg.evaluate(() => document.querySelector('.ask-ov .ask-ok').click());
  check(await until(pg, () => Object.values(window.__team.recs).filter(r => r.k === 'insp' && !r.del).length === 2, 15000), '“Make a new one” makes it');
  await pg.evaluate(() => { const c = document.querySelector('[data-camx], .t-cam [data-act=close]'); if (c) c.click(); }); await sl(300);
  await pg.goto(T + '#insp'); await until(pg, () => document.querySelectorAll('.t-insp2 .t-irow2').length === 2, 15000);
  check(await pg.evaluate(() => [...document.querySelectorAll('.t-insp2 .t-irow2')].every(li => /Same name as/.test(li.textContent))), 'the list tags both with “Same name as …”'); await shot(pg, 'twins');
  /* deleting a befaring takes its photo-round photos too, and Angre brings them back (live audit 2026-12-02: they were left behind) */
  const nPh = async () => pg.evaluate(p => Object.values(window.__team.recs).filter(r => r.k === 'iph' && !r.del && r.d && r.d.pi === p).length, pi);
  const ph0 = await nPh(); await pg.goto(T + '#in=' + pi); await until(pg, () => !!document.querySelector('.t-insp2 [data-imenu]'), 15000);
  await pg.evaluate(() => document.querySelector('.t-insp2 [data-imenu]').click()); await until(pg, () => !!document.querySelector('[data-idel]'));
  await pg.evaluate(() => document.querySelector('[data-idel]').click()); await until(pg, () => !!document.querySelector('.ask-ok'), 5000); await pg.evaluate(() => document.querySelector('.ask-ok').click());
  check(ph0 > 0 && await until(pg, p => !Object.values(window.__team.recs).some(r => r.k === 'iph' && !r.del && r.d && r.d.pi === p), 15000, pi), 'deleting the befaring removes its photos too (' + ph0 + ')');
  await until(pg, () => !!document.querySelector('#toast .t-undo')); await pg.evaluate(() => document.querySelector('#toast .t-undo').click());
  check(await until(pg, async n => true) && await until(pg, (a) => Object.values(window.__team.recs).filter(r => r.k === 'iph' && !r.del && r.d && r.d.pi === a[0]).length === a[1], 15000, [pi, ph0]), 'Angre brings the photos back');
  /* photos left behind by an older delete (their befaring gone) are cleared once a session, after an hour – here the befaring is gone on this device and the photos made old by hand */
  await pg.evaluate(p => { const R = window.__team.recs; Object.values(R).filter(r => r.k === 'iph' && r.d && r.d.pi === p).forEach(r => { r.t = Date.now() - 2 * 36e5; }); R[p] = { id: p, k: 'insp', del: 1 }; window.TeamInsp.sweep(); }, pi);
  check(await until(pg, p => !Object.values(window.__team.recs).some(r => r.k === 'iph' && !r.del && r.d && r.d.pi === p), 15000, pi), 'photos whose befaring is gone are cleared');
  /* the server only has ciphertext */
  const srvRec = await pg.evaluate(async () => { const j = await fetch('/api/recs?since=0', { headers: { 'x-team': '1' } }).then(r => r.json()); return JSON.stringify(j.recs.filter(r => r.k === 'iph')); });
  check(/"k":"iph"/.test(srvRec) && !/Kjeller|"332"|"to":/.test(srvRec), 'the server only has the photo records encrypted');
  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); done();
})().catch(e => { check(false, 'crashed: ' + (e && e.stack || e)); done(); });
