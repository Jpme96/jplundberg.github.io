/* Befaring in Team (JP 2026-11-30 14:48 "Move the whole befaring on team"): a befaring is made, edited and given findings with a photo
   on a phone-sized screen; the findings are records of their own; a photo taken without signal waits and is sent when the line is back;
   the report has the findings, the photo and the team's name, in Norwegian too; deleting asks first. Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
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
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); if (process.env.DBG) pg.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 600)); });
  await pg.setCookie({ name: 'who', value: 'owner%40x.no', domain: 'localhost', path: '/' });
  await pg.evaluateOnNewDocument(() => { if (!localStorage.getItem('team.lang')) localStorage.setItem('team.lang', 'en'); });
  await pg.goto(T); await pg.waitForSelector('form[data-form=setup]');
  await pg.type('input[name=team]', 'Madeup Bygg Team', { delay: 0 }).catch(() => {});
  await pg.evaluate(() => { const t = document.querySelector('input[name=team]'); if (t) t.value = 'Madeup Bygg Team'; });
  await pg.type('input[name=name]', 'Kari'); await pg.type('input[name=pass]', 'owner-pass-1'); await pg.type('input[name=pass2]', 'owner-pass-1');
  await pg.click('button[type=submit]'); await until(pg, () => !!document.querySelector('.t-tabs'), 20000);
  /* Dokumentasjon → Befaringer */
  await pg.goto(T + '#docs'); await until(pg, () => !!document.querySelector('[data-dtab="insp"]'), 15000);
  await pg.evaluate(() => { const r = document.querySelector('[data-dtab="insp"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); r.click(); });
  check(await until(pg, () => !!document.querySelector('#tInsp [data-inew]'), 15000), 'Befaringer has “New inspection”');
  await pg.click('#tInsp [data-inew]');
  await until(pg, () => !!document.querySelector('form[data-iform]'));
  await pg.type('form[data-iform] input[name=name]', 'Madeupveien 3');
  await pg.type('form[data-iform] input[name=address]', 'Madeupveien 3, 0101 Testby');
  await pg.type('form[data-iform] input[name=client]', 'Madeup Eiendom AS');
  check(await pg.evaluate(() => /^\d{4}-001$/.test(document.querySelector('form[data-iform] input[name=no]').value)), 'the report number is given by itself (year-001)');
  await pg.click('form[data-iform] button[type=submit]');
  check(await until(pg, () => /^#in=in/.test(location.hash) && !!document.querySelector('.t-insp2 h1')), 'saving opens the befaring on its own page');
  const id = await pg.evaluate(() => location.hash.slice(4));
  check(await pg.evaluate(() => document.querySelector('.t-insp2 h1').textContent === 'Madeupveien 3'), 'its title is the building');
  /* a finding with a photo */
  await pg.click('[data-ifind]'); await until(pg, () => !!document.querySelector('form[data-ifform]'));
  await pg.select('form[data-ifform] select[name=code]', '26');
  await pg.type('form[data-ifform] input[name=part]', 'Bad 2. etasje');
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
  const st = await pg.evaluate((id) => { const R = window.__team.recs; const f = Object.values(R).filter(r => r.k === 'inf' && !r.del && r.d && r.d.pi === id); return { n: f.length, pf: !!(f[0] && f[0].d.pf && f[0].d.pf.fid), tg: f[0] && f[0].d.tg, code: f[0] && f[0].d.code, cost: f[0] && f[0].d.cost, insp: R[id] && R[id].k + ':' + R[id].d.v }; }, id);
  check(st.n === 1 && st.pf && st.tg === '3' && st.code === '26' && st.cost === 45000 && st.insp === 'insp:2', 'the finding is its own record, its photo a Team file ' + JSON.stringify(st));
  /* the server only has ciphertext */
  const srvRec = await pg.evaluate(async () => { const j = await fetch('/api/recs?since=0', { headers: { 'x-team': '1' } }).then(r => r.json()); return JSON.stringify(j.recs.filter(r => r.k === 'inf' || r.k === 'insp')); });
  check(!/Madeupveien|Fukt|membran/.test(srvRec) && /"k":"inf"/.test(srvRec), 'the server only has the befaring and its finding encrypted');
  /* a second finding without signal: it shows at once, the photo waits, and both are sent when the line is back */
  await pg.click('[data-ifind]'); await until(pg, () => !!document.querySelector('form[data-ifform]'));
  await pg.type('form[data-ifform] textarea[name=text]', 'Sprekk i grunnmur – made-up.');
  await (await pg.$('form[data-ifform] input[name=photo]')).uploadFile(png);
  await pg.setOfflineMode(true);
  await pg.click('form[data-ifform] button[type=submit]');
  check(await until(pg, () => document.querySelectorAll('.t-if').length === 2, 15000), 'without signal the finding is there at once');
  check(await until(pg, () => /waits for signal/.test(document.querySelector('.t-ifl').textContent), 8000), '… and says its photo waits for signal');
  await pg.setOfflineMode(false); await pg.evaluate(() => window.dispatchEvent(new Event('online')));
  check(await until(pg, () => { const R = window.__team.recs; const f = Object.values(R).filter(r => r.k === 'inf' && !r.del && r.d && /Sprekk/.test(r.d.text)); return f.length === 1 && f[0].d.pf && f[0].d.pf.fid && !f[0].d.pq && !f[0].pending; }, 30000), 'back online: the finding and its photo are sent');
  /* the building tab and the conclusion */
  await pg.evaluate(() => { const r = document.querySelector('[data-itab="b"]'); r.click(); });
  check(await until(pg, () => /Madeup Eiendom AS/.test(document.querySelector('.t-insp2').textContent)), 'the Building tab shows the details');
  await pg.evaluate(() => { const r = document.querySelector('[data-itab="c"]'); r.click(); });
  await until(pg, () => !!document.querySelector('button[data-icon]')); await pg.click('button[data-icon]');
  await until(pg, () => !!document.querySelector('form[data-icon] textarea')); await pg.type('form[data-icon] textarea', 'Bygget er i middels stand – made-up conclusion.');
  await pg.click('form[data-icon] button[type=submit]');
  check(await until(pg, () => /middels stand/.test(document.querySelector('.t-insp2').textContent)), 'the conclusion is saved');
  /* the report: findings, the photo, the team's name */
  await pg.evaluate(() => { const r = document.querySelector('[data-itab="r"]'); r.click(); });
  check(await until(pg, () => !!document.querySelector('.t-insp2 .rp-doc')), 'the report is drawn');
  const rp = await pg.evaluate(() => { const d = document.querySelector('.t-insp2 .rp-doc'); return { t: d.textContent, ph: d.querySelectorAll('img[data-rph]').length, tg3: /TG 3/.test(d.textContent) }; });
  check(/Fukt i gulvet/.test(rp.t) && /Sprekk/.test(rp.t) && rp.tg3 && /Madeup Bygg Team/.test(rp.t) && /45/.test(rp.t) && /middels stand/.test(rp.t), 'the report has the findings, the grades, the cost, the conclusion and the team\'s name');
  check(rp.ph === 2 && await until(pg, () => [...document.querySelectorAll('.t-insp2 .rp-doc img[data-rph]')].every(i => i.naturalWidth > 10), 15000), 'the report shows both photos');
  if (process.env.SHOT) { await sl(800); await pg.screenshot({ path: '/tmp/ti-rep.png' }); await pg.setViewport({ width: 1400, height: 900 }); await sl(800); await pg.screenshot({ path: '/tmp/ti-rep-pc.png' }); await pg.evaluate(() => document.querySelector('[data-itab="f"]').click()); await sl(800); await pg.screenshot({ path: '/tmp/ti-list-pc.png' }); await pg.evaluate(() => document.querySelector('[data-itab="r"]').click()); await pg.setViewport({ width: 400, height: 860, isMobile: true, hasTouch: true }); await sl(800); }
  /* the PDF is made on the device, with the photos */
  await pg.click('[data-ipdf]');
  check(await until(pg, () => !!document.getElementById('ppView'), 60000), 'Make PDF shows the PDF');
  const pdfInfo = await pg.evaluate(() => (document.querySelector('#ppView small') || {}).textContent || '');
  check(/\d+ pages/.test(pdfInfo), 'the PDF has pages ' + JSON.stringify(pdfInfo));
  if (process.env.SHOT) await pg.screenshot({ path: '/tmp/ti-pdf.png' });
  await pg.evaluate(() => { const v = document.getElementById('ppView'); if (v) v.remove(); });
  check(!/undefined|NaN|\bnull\b/.test(rp.t), 'no undefined/NaN/null in the report');
  /* nothing wider than the phone */
  const wide = await pg.evaluate(() => [...document.querySelectorAll('.t-insp2 *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 2 && !e.closest('.rp-doc table, .rp-doc figure, .t-itabs'); }).map(e => e.className).slice(0, 5));
  check(!wide.length, 'nothing on the befaring is wider than the phone ' + JSON.stringify(wide));
  /* Norwegian */
  await pg.evaluate(() => localStorage.setItem('team.lang', 'nb')); await pg.reload(); await until(pg, () => !!document.querySelector('.t-insp2 .rp-doc'), 20000);
  const no = await pg.evaluate(() => document.querySelector('.t-insp2').textContent);
  check(/Funn/.test(no) && /Rapport/.test(no) && /Konklusjon/.test(no) && !/Worst grade|What should be done|No findings were recorded/.test(no), 'in Norwegian, the report too');
  /* delete asks first; the list is empty after */
  await pg.click('[data-idel]');
  check(await until(pg, () => !!document.querySelector('.ask-ov, [role=alertdialog], .t-ask, dialog[open]'), 5000), 'deleting the befaring asks first');
  await pg.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter(x => x.offsetParent && /^(Slett|Delete)$/.test(x.textContent.trim())); bs[bs.length - 1].click(); });
  check(await until(pg, () => location.hash === '#docs' && !Object.values(window.__team.recs).some(r => (r.k === 'insp' || r.k === 'inf') && !r.del), 15000), 'the befaring and its findings are gone');
  /* befaringer moved from /cmd: the file "Send all to Team" makes is imported in Settings → The team, findings and photos included */
  const mvf = path.join(tmp, 'mv.json');
  fs.writeFileSync(mvf, JSON.stringify({ team: 'insp2', v: 1, list: [{ r: { id: 'x1', building: 'Madeup skole', no: '2026-007', date: '2026-11-12', address: 'Testgata 9', client: 'Madeup kommune', level: '2', conclusion: 'Made-up conclusion from cmd.', revs: [{ id: 'r1', n: '01', date: '2026-11-13', text: 'First' }] },
    f: [{ id: 'a', code: '23', part: 'Sørvegg', tg: '2', kg: '2', kt: 'safety', text: 'Råte i kledning – made-up', action: 'Bytt bord', when: 'y1', cost: 25000, photo: 'ph1' }, { id: 'b', code: '', tg: '1', kg: '1', text: 'Liten sprekk – made-up' }],
    ph: { ph1: 'data:image/png;base64,' + pngB64 } }] }));
  await pg.evaluate(() => { location.hash = '#docs'; }); await sl(600);
  await pg.evaluate(() => document.querySelector('[data-act=settings]').click()); await until(pg, () => !!document.querySelector('[data-settab=team]'));
  await pg.evaluate(() => document.querySelector('[data-settab=team]').click()); await until(pg, () => !!document.querySelector('input[data-dcimport]'));
  await (await pg.$('input[data-dcimport]')).uploadFile(mvf);
  check(await until(pg, () => { const R = Object.values(window.__team.recs); const i = R.find(r => r.k === 'insp' && !r.del && r.d && r.d.v === 2 && r.d.name === 'Madeup skole'); if (!i) return false; const f = R.filter(r => r.k === 'inf' && !r.del && r.d && r.d.pi === i.id); return f.length === 2 && f.some(x => x.d.pf && x.d.pf.fid) && i.d.conclusion && i.d.revs.length === 1 && i.d.level === '2'; }, 30000), 'a befaring moved from /cmd arrives with its findings, photo, conclusion and revision');
  check(await until(pg, () => /^#in=/.test(location.hash) && /Madeup skole/.test((document.querySelector('.t-insp2 h1') || {}).textContent || ''), 10000), '… and opens');
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); done();
})().catch(e => { console.error(e); check(false, String(e)); done(); });
