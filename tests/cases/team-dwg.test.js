/* DWG drawings in Team's viewer (JP 2026-11-30): the mlightcad viewer with LibreDWG in its own worker opens a drawing on the device, nothing of it
   loads before a DWG is opened, and a drawing it can't read says so and offers its PDF twin. The DWG is LibreDWG's own sample file (tests/files). */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 620, T = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(T.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tdw-'));
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 900 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); if (process.env.DBG) pg.on('console', async m => { const a = await Promise.all(m.args().map(x => x.evaluate(v => v && v.stack ? v.stack : (v && v.message) || String(v)).catch(() => '?'))); if (m.type() === 'error') console.log('CONSOLE', m.type(), a.join(' | ').slice(0, 800)); });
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
  /* nothing of the viewer is loaded before a DWG is opened */
  const loaded = () => pg.evaluate(() => performance.getEntriesByType('resource').filter(e => /\/vendor\/dwg\//.test(e.name)).map(e => e.name.split('/').pop()));
  const dwg = fs.readFileSync(path.join(__dirname, '..', 'files', 'example_2018.dwg')).toString('base64');
  await pg.evaluate((b64) => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), dt = new DataTransfer();
    dt.items.add(new File([u], 'example_2018.dwg', { type: 'application/acad' }));
    dt.items.add(new File(['not a drawing at all'], 'Madeup plan 1.dwg', { type: 'application/acad' }));
    dt.items.add(new File([window.__mkpdf([842, 595], [[20, 'Madeup plan 1'], [10, 'Made-up twin for the test']])], 'Madeup plan 1.pdf', { type: 'application/pdf' }));
    const i = document.querySelector('input[data-dcfiles]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); }, dwg);
  await sl(2500);
  await pg.evaluate(() => { const l = document.querySelector('.dc-freshov [data-dcfreshlater]'); if (l) l.click(); }); await sl(600);
  check((await loaded()).length === 0, 'the DWG viewer is not loaded before a drawing is opened ' + JSON.stringify(await loaded()));
  const ids = await pg.evaluate(() => { const o = {}; DocHost.Fe.tools().dctl[0].files.forEach(f => { o[f.name] = f.id; }); return o; });
  const openF = (id) => pg.evaluate((id) => { const b = [...document.querySelectorAll('[data-dcview="' + id + '"]')].find(x => x.offsetParent); if (b) { b.click(); return true; } return false; }, id);
  /* a phone that has never opened a drawing: the drawing's own small picture at once, and the ~15 MB viewer only after "Open the drawing" (JP 2026-11-30) */
  await pg.setViewport({ width: 400, height: 860 });
  await pg.evaluate(() => { window.__mm = window.matchMedia; window.matchMedia = q => /coarse/.test(q) ? { matches: true } : window.__mm(q); });
  check(await openF(ids['example_2018.dwg']), 'the DWG has an Open button on a phone');
  check(await until(pg, () => { const i = document.querySelector('.dx-fv .dx-dwgpv img'); return !!(i && i.naturalWidth > 10); }, 10000), 'a phone shows the picture kept inside the DWG at once');
  check(await pg.evaluate(() => !!document.querySelector('.dx-fv [data-dxdwgo]')), 'a phone asks before the viewer is downloaded');
  await sl(800); check((await loaded()).length === 0, 'nothing of the viewer is downloaded until asked ' + JSON.stringify(await loaded()));
  await pg.click('.dx-fv [data-dxdwgo]');
  check(await until(pg, () => !!document.querySelector('.dx-fv .dx-dwg.on canvas') && !document.querySelector('.dx-fv .dx-dwgpv'), 90000), '“Open the drawing” opens it, and the small picture makes room');
  check(await pg.evaluate(() => getComputedStyle(document.querySelector('.dx-fv .dx-dwg canvas')).touchAction === 'none'), 'one finger moves the drawing, not the page');
  await pg.keyboard.press('Escape'); await sl(800);
  await pg.evaluate(() => { window.matchMedia = window.__mm; }); await pg.setViewport({ width: 1400, height: 900 });
  check(await openF(ids['example_2018.dwg']), 'the DWG has an Open button');
  const shown = await until(pg, () => !!document.querySelector('.dx-fv .dx-dwg.on canvas'), 90000);
  const st = await pg.evaluate(() => { const c = document.querySelector('.dx-fv .dx-dwg canvas'); return { canvas: !!c, w: c ? c.width : 0, h: c ? c.height : 0, msg: (document.querySelector('.dx-fv .dx-fvb') || {}).innerText || '' }; });
  check(shown && st.w > 100 && st.h > 100, 'a DWG opens in the viewer and is drawn on the device ' + JSON.stringify(st));
  check((await loaded()).some(n => /dwg-view\.js/.test(n)), 'the viewer is loaded once a drawing is opened ' + JSON.stringify(await loaded()));
  check(await pg.evaluate(() => { const b = document.querySelector('.dx-fv .dx-fvb'), d = b.querySelector('.dx-dwg').getBoundingClientRect(), r = b.getBoundingClientRect(); return b.scrollHeight <= b.clientHeight + 1 && d.bottom <= r.bottom + 1; }), 'the drawing fits the popup – no scrolling, nothing below the edge');
  // Viewing, not editing (JP 2026-11-30 11:22): white paper, a left-button drag moves the drawing, zoom has an end.
  const s0 = await pg.evaluate(() => window.DwgView.state());
  check(s0 && s0.bg === 0xffffff && s0.mode === 1, 'the drawing is on white paper and the left button moves it ' + JSON.stringify(s0));
  const bx = await pg.evaluate(() => { const r = document.querySelector('.dx-fv .dx-dwg canvas').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await pg.mouse.move(bx.x, bx.y); await pg.mouse.down(); for (let i = 1; i <= 8; i++) await pg.mouse.move(bx.x + i * 15, bx.y + i * 8); await pg.mouse.up(); await sl(300);
  const s1 = await pg.evaluate(() => window.DwgView.state());
  check(Math.abs(s1.x - s0.x) + Math.abs(s1.y - s0.y) > 0, 'dragging with the left button moves the drawing ' + JSON.stringify([s0.x, s1.x]));
  for (let i = 0; i < 60; i++) { await pg.mouse.wheel({ deltaY: -400 }); }
  await sl(400); const s2 = await pg.evaluate(() => window.DwgView.state());
  check(s2.max < 1e9 && s2.z <= s2.max * 1.0001, 'zooming in stops at a limit ' + JSON.stringify([s0.z, s2.z, s2.max]));
  for (let i = 0; i < 60; i++) { await pg.mouse.wheel({ deltaY: 400 }); }
  await sl(400); const s3 = await pg.evaluate(() => window.DwgView.state());
  check(s3.min > 0 && s3.z >= s3.min * .9999, 'zooming out stops at a limit ' + JSON.stringify([s3.z, s3.min]));
  const zf0 = (await pg.evaluate(() => window.DwgView.state())).z; await pg.click('.dx-fv [data-dxdz="in"]'); await sl(300);
  const zf1 = (await pg.evaluate(() => window.DwgView.state())).z; check(zf1 > zf0 * 1.3, 'the + button zooms in ' + JSON.stringify([zf0, zf1]));
  await pg.click('.dx-fv [data-dxdz="fit"]'); await sl(1500); check(await pg.evaluate(() => !!window.DwgView.state()), '“Whole drawing” works');
  if (process.env.SHOT) { await sl(8000); await pg.screenshot({ path: '/tmp/dwg-view.png' }); console.log('DOM', await pg.evaluate(() => [...document.querySelectorAll('.dx-dwg *')].filter(e => e.offsetParent && e.className && typeof e.className === 'string').map(e => e.tagName + '.' + e.className.split(' ').slice(0, 2).join('.')).filter((v, i, a) => a.indexOf(v) === i).slice(0, 60).join(' '))); }
  await pg.keyboard.press('Escape'); await sl(800);
  check(await pg.evaluate(() => !document.querySelector('.dx-fv')), 'Escape closes the viewer');
  /* a DWG the reader can't read: said plainly, with its PDF twin one tap away */
  await pg.evaluate(() => { window.__ea = []; const o = window.TeamErr.add; window.TeamErr.add = function (k, m, at) { window.__ea.push([k, m, at]); return o.apply(this, arguments); }; });
  const o2 = await openF(ids['Madeup plan 1.dwg']); if (process.env.DBG) console.log('OPEN2', o2, await pg.evaluate(() => [!!document.querySelector('.dx-fv'), [...document.querySelectorAll('[data-dcview]')].length, document.querySelector('.dx-fv') && document.querySelector('.dx-fv').innerText.slice(0, 200)]));
  const bad = await until(pg, () => !!document.querySelector('.dx-fv [data-dxfvtwin]'), 90000);
  const bt = await pg.evaluate(() => (document.querySelector('.dx-fv .dx-fvb') || {}).innerText || '');
  check(bad && /could not be shown here/.test(bt), 'a broken DWG says it could not be shown and offers the PDF version ' + JSON.stringify(bt));
  check(await pg.evaluate(() => (window.__ea || []).some(x => /^DWG not shown: not a DWG header$/.test(x[1]) && /^not AC (<1MB|1-5MB)$/.test(x[2]) && !/Madeup|plan/.test(x.join(' ')))), 'why the drawing could not be shown goes to the error list – the reason, version and size only, never the name ' + JSON.stringify(await pg.evaluate(() => window.__ea || [])));
  await pg.evaluate(() => document.querySelector('.dx-fv [data-dxfvtwin]').click());
  check(await until(pg, () => /Madeup plan 1\.pdf/.test((document.querySelector('.dx-fv .dx-fvt') || {}).textContent || '') && !!document.querySelector('.dx-fv .dx-fvz canvas'), 20000), '“Show the PDF version” opens the twin');
  await pg.keyboard.press('Escape'); await sl(500);
  /* the same drawing again, after other files: the viewer starts over cleanly */
  await openF(ids['example_2018.dwg']);
  check(await until(pg, () => !!document.querySelector('.dx-fv .dx-dwg.on canvas'), 90000), 'a drawing opens again the second time');
  await sl(3000); await pg.keyboard.press('Escape'); await sl(800);
  /* the drawing's own small picture on its card (JP 2026-11-30 13:22); a file that isn't a real DWG keeps the icon */
  await pg.evaluate(() => { const b = document.querySelector('.dc-freshline, [data-dcfreshopen]'); if (b) b.click(); }); await sl(1200);
  await pg.evaluate(() => { const s = document.querySelector('.dc-freshov [data-dcstep="2"]'); if (s) s.click(); }); await sl(800);
  await pg.evaluate((id) => { const r = document.querySelector('[data-dcnexp="' + id + '"]'); if (r) r.click(); }, ids['example_2018.dwg']);
  check(await until(pg, () => { const i = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-head .dcn-th img'); return !!(i && i.naturalWidth > 10); }, 15000), 'the DWG card shows the picture kept inside the drawing');
  const thBox = await pg.evaluate(() => { const c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'), t = c.querySelector('.dcn-th'), r = t.getBoundingClientRect(), q = c.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), inside: r.left >= q.left && r.right <= q.right, img: /^data:image\/jpeg/.test(t.querySelector('img').src) }; });
  check(thBox.w >= 40 && thBox.w <= 80 && thBox.inside && thBox.img, 'the picture is small, inside the card, a JPEG made on the device ' + JSON.stringify(thBox));
  const paper = await pg.evaluate(() => new Promise(res => { const im = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-th img'), c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const q = x.getImageData(0, 0, c.width, c.height).data; let w = 0; for (let i = 0; i < q.length; i += 4) if (q[i] > 230 && q[i + 1] > 230 && q[i + 2] > 230) w++; res(Math.round(100 * w / (q.length / 4))); }));
  check(paper > 60, 'the picture is on white paper like the viewer (the sample keeps it on black) – ' + paper + '% white');
  await pg.click('.dcn-fpop:not(.ov-ghost) .dcn-th');
  check(await until(pg, () => !!document.querySelector('.dx-fv .dx-dwg.on canvas'), 60000), 'tapping the picture opens the drawing');
  await pg.keyboard.press('Escape'); await sl(700);
  await pg.evaluate((id) => { const r = document.querySelector('[data-dcnexp="' + id + '"]'); if (r) r.click(); }, ids['Madeup plan 1.dwg']); await sl(2500);
  check(await pg.evaluate(() => { const c = document.querySelector('.dcn-fpop:not(.ov-ghost) .dcn-card'); return !!c && !c.querySelector('.dcn-th') && !!c.querySelector('.dcn-head .dcn-thw > i'); }), 'a file that is not a real DWG keeps the plain icon');
  await pg.keyboard.press('Escape'); await sl(500);
  check(!errs.filter(e => !/font|Font|jsdelivr|fetch/.test(e)).length, 'no page errors ' + errs.join(' | '));
  await b.close(); done();
})().catch(e => { console.error(e); check(false, String(e)); done(); });
