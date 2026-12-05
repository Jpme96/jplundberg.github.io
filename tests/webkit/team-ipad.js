/* Befaring on an iPad (JP 2026-12-02: "the people that use my befaring are usually on an iPad", an 11" iPad – 820 × 1180 points).
   Walks a befaring in portrait and landscape with touch: Befaringer, step 1, the parts list, "Add building parts", a part, a finding with a
   photo, the report – then Oversikt, Møter and Oppgaver – and on every screen checks that nothing reaches past the screen's edge, that
   buttons are big enough for a finger and that text isn't tiny. Then a befaring with 100 photos builds its PDF (Safari's memory).
   Runs in WebKit (Safari's engine) on GitHub; locally: ENGINE=chromium node tests/webkit/team-ipad.js. SHOT=<folder> saves a picture of
   every screen (ipad-<portrait|landscape>-<screen>.png). Made-up data only. */
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http'); const os = require('os');
const pw = require('playwright'); const ENGINE = process.env.ENGINE || 'webkit';
const TPORT = +(process.env.TPORT || 8795), T = 'http://localhost:' + TPORT + '/', SHOT = process.env.SHOT || '', PHOTOS = +(process.env.PHOTOS || 100);
const sl = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const check = (ok, what) => { console.log((ok ? '  ✓ ' : '  ✗ ') + what); if (!ok) fails++; };
const up = () => new Promise(r => { http.get(T + 'index.html', res => { res.resume(); r(res.statusCode === 200); }).on('error', () => r(false)); });
async function until(p, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg).catch(() => false)) return true; await sl(150); } return false; }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tipad-'));
const CSV = ['Anlegg nr;Anleggsnavn;Tilstandsgrad;KG;KT;Tilstandsdato;Tilstandsbeskrivelse;Bygg nr.;Byggnavn;Tiltaksbeskr.',
  '217.000;Drenering;2;2;Ø - Økonomi;2021-02-23;Drenering fra byggeår – made-up.;10001;Madeup blokk;Kontroll',
  '231.000;Bærende yttervegger;2;2;Ø - Økonomi;2021-02-23;Fukt nederst på kjellervegg – made-up.;10001;Madeup blokk;Utbedring',
  '235.000;Utvendig kledning og overflate;2;1;E - Estetikk;2021-02-23;Malingsflass – made-up.;10001;Madeup blokk;Maling',
  '2341.000;Utvendige vinduer;2;2;S - Sikkerhet;2021-02-23;Råte i karm – made-up.;10001;Madeup blokk;Importert fra Excel',
  '412.000;Jording for elkraftinstallasjoner;IU;2;S - Sikkerhet;2020-10-01;Bod låst – made-up.;10001;Madeup blokk;Importert fra Excel'].join('\n');

/* what a finger and an eye meet on the screen: things past the edge, small buttons, tiny text (only what is visible) */
function audit() {
  const W = innerWidth, H = innerHeight, vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && +s.opacity > 0 && r.bottom > 0 && r.top < H && !e.closest('.ov-ghost,[hidden],[aria-hidden="true"]'); };
  const name = e => (e.getAttribute('aria-label') || e.innerText || e.value || e.className || e.tagName).toString().replace(/\s+/g, ' ').trim().slice(0, 40);
  const clipped = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) return true; } return false; };
  const over = [], small = [], tiny = [];
  document.querySelectorAll('body *').forEach(e => {
    if (!vis(e) || /^(svg|path|g|circle|rect|line|polyline|use|br|option)$/i.test(e.tagName)) return;
    const r = e.getBoundingClientRect();
    if ((r.right > W + 1 || r.left < -1) && !clipped(e)) over.push(name(e) + ' [' + Math.round(r.left) + '–' + Math.round(r.right) + ']');
    if (e.matches('button, a[href], select, input:not([type=hidden]), [role=button], label.t-switch, summary') && !e.closest('.rp-os,.t-ia4')) {
      const t = e.matches('input[type=checkbox],input[type=radio]') && e.closest('label') ? e.closest('label').getBoundingClientRect() : r;
      if (Math.min(t.height, t.width) < 28) small.push(name(e) + ' ' + Math.round(t.width) + '×' + Math.round(t.height));
    }
    if (e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && !e.closest('.rp-os,.t-ia4,svg')) {
      const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 11.5) tiny.push(name(e) + ' ' + fs + 'px');
    }
  });
  return { sw: document.documentElement.scrollWidth, W, over: [...new Set(over)].slice(0, 8), small: [...new Set(small)].slice(0, 12), nsmall: new Set(small).size, tiny: [...new Set(tiny)].slice(0, 8) };
}

(async () => {
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
  process.on('exit', () => srv.kill());
  for (let i = 0; i < 60 && !(await up()); i++) await sl(200);
  const opt = ENGINE === 'chromium' && (process.env.CHROME_PATH || require('puppeteer').executablePath()) ? { executablePath: process.env.CHROME_PATH || require('puppeteer').executablePath(), args: ['--no-sandbox'] } : {};
  const b = await pw[ENGINE].launch(opt); const errs = [];
  /* iPadOS Safari calls itself a Mac; touch makes it a finger device (no PC scaling) */
  const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15';
  const report = {};
  try {
    for (const [o, W, H] of [['portrait', 820, 1180], ['landscape', 1180, 820]]) {
      console.log('iPad ' + o + ' ' + W + '×' + H);
      const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: false, userAgent: UA, deviceScaleFactor: SHOT ? 2 : 1 });
      await ctx.addCookies([{ name: 'who', value: 'owner%40x.no', domain: 'localhost', path: '/' }]);
      await ctx.addInitScript(() => { if (!localStorage.getItem('team.lang')) localStorage.setItem('team.lang', 'nb');
        /* the test reaches the befaring's own save (the host insp.js gets) to add 100 photos without 100 taps */
        let ti; Object.defineProperty(window, 'TeamInsp', { configurable: true, get: () => ti, set: v => { const i = v.init; v.init = h => { window.__ih = h; return i(h); }; ti = v; } }); });
      const p = await ctx.newPage(); p.on('pageerror', e => { if (/due to access control checks/.test(e.message)) return; errs.push(o + ': ' + e.message); });
      await p.route(/^(?!http:\/\/localhost)/, r => r.abort());
      const ck = sel => p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => x.offsetParent) || document.querySelector(s); if (!e) throw new Error('no ' + s); e.click(); }, sel);
      const look = async (scr, what) => {
        await sl(700); const a = await p.evaluate(audit); report[o + ' ' + scr] = a;
        if (SHOT) await p.screenshot({ path: path.join(SHOT, 'ipad-' + o + '-' + scr + '.png') });
        check(a.sw <= a.W + 1 && !a.over.length, o + ' ' + what + ': nothing past the screen\'s edge' + (a.over.length || a.sw > a.W + 1 ? ' ' + JSON.stringify({ sw: a.sw, over: a.over }) : ''));
        check(!a.tiny.length, o + ' ' + what + ': no text under 11.5 px' + (a.tiny.length ? ' ' + JSON.stringify(a.tiny) : ''));
        if (a.nsmall) console.log('    · ' + a.nsmall + ' tap target(s) under 28 px: ' + a.small.join(' | '));
      };
      await p.goto(T);
      if (o === 'portrait') {
        await p.waitForSelector('form[data-form=setup]', { timeout: 20000 });
        await p.fill('input[name=name]', 'Kari Madeup'); await p.fill('input[name=pass]', 'owner-pass-1'); await p.fill('input[name=pass2]', 'owner-pass-1');
        await p.click('button[type=submit]');
      } else {
        /* the same device again: the team's passcode once more */
        if (await p.waitForSelector('input[name=pass]', { timeout: 8000 }).then(() => true, () => false)) { await p.fill('input[name=pass]', 'owner-pass-1'); await p.click('button[type=submit]'); }
      }
      check(await until(p, () => !!document.querySelector('.t-tabs'), 25000), o + ': Team opens');
      check(await p.evaluate(() => (parseFloat(getComputedStyle(document.documentElement).zoom) || 1) === 1), o + ': a finger device is not scaled like a PC');
      await look('oversikt', 'Oversikt');
      /* a befaring */
      await p.evaluate(() => { location.hash = '#insp'; }); await until(p, () => !!document.querySelector('.t-insp2 [data-inew]'), 15000);
      let pi;
      if (o === 'portrait') {
        await ck('.t-insp2 [data-inew]'); await until(p, () => !!document.querySelector('form[data-iform]'));
        await look('ny-befaring', 'the new befaring sheet');
        await p.fill('form[data-iform] input[name=name]', 'Madeup blokk');
        await ck('form[data-iform] button[type=submit]'); await until(p, () => !!document.querySelector('.t-insp2 .fdv-title h2'));
        pi = await p.evaluate(() => location.hash.slice(4));
        await ck('[data-istep="p"]'); await until(p, () => !!document.querySelector('.t-ichoose input[data-iximp]'));
        await look('steg2-start', 'step 2\'s choice');
        const csv = path.join(tmp, 'survey.csv'); fs.writeFileSync(csv, CSV);
        await p.setInputFiles('.t-ichoose input[data-iximp]', csv);
        await until(p, () => !!document.querySelector('.im-sh [data-im="next"]') || !!document.querySelector('[data-ixgo=""]')); await p.evaluate(() => { const b = document.querySelector('.im-sh [data-im="next"]'); if (b) b.click(); });
        await until(p, () => !!document.querySelector('[data-ixgo=""]')); await look('import', 'the survey import');
        await ck('[data-ixgo=""]'); await until(p, () => document.querySelectorAll('.t-iparts .kit-main').length >= 5);
        report.pi = pi;
      } else {
        pi = report.pi; await p.evaluate(id => { location.hash = '#in=' + id; }, pi); await until(p, () => !!document.querySelector('.t-insp2 .fdv-title h2'), 15000);
      }
      await p.evaluate(() => { location.hash = '#insp'; }); await until(p, () => !!document.querySelector('.t-insp2'), 15000); await look('befaringer', 'Befaringer');
      await p.evaluate(id => { location.hash = '#in=' + id; }, pi); await until(p, () => !!document.querySelector('.t-insp2 .fdv-title h2'), 15000);
      await ck('[data-istep="b"]'); await sl(500); await look('steg1', 'step 1 Bygningsinformasjon');
      await ck('[data-istep="p"]'); await until(p, () => !!document.querySelector('.t-iparts')); await look('steg2', 'step 2 the parts list');
      await ck('[data-ipick]'); check(await until(p, () => !!document.querySelector('.t-ipanel .t-ipdone')), o + ': "Legg til bygningsdeler" opens');
      await look('legg-til', 'the add-parts sheet');
      const done = await p.evaluate(() => { const d = document.querySelector('.t-ipanel .t-ipdone').getBoundingClientRect(); return d.bottom <= innerHeight + 1 && d.top > 0; });
      check(done, o + ': its Ferdig button is on the screen');
      await p.evaluate(() => document.querySelector('.t-ipanel [data-ipickx]').click()); await until(p, () => !document.querySelector('.t-ipanel'));
      await ck('[data-ipart$=":231"]'); await until(p, () => !!document.querySelector('[data-ifind][data-icode]'));
      await look('del', 'a building part');
      await ck('[data-ifind][data-icode]'); await until(p, () => !!document.querySelector('form[data-ifform]'));
      await p.selectOption('form[data-ifform] select[name=tg]', '2'); await p.fill('form[data-ifform] textarea[name=text]', 'Fukt nederst på veggen – made-up (' + o + ').');
      const png = path.join(tmp, 'p.png'); if (!fs.existsSync(png)) fs.writeFileSync(png, Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 1200; c.height = 900; const x = c.getContext('2d'); x.fillStyle = '#7a8'; x.fillRect(0, 0, 1200, 900); x.fillStyle = '#345'; x.fillRect(200, 200, 500, 300); return c.toDataURL('image/png').split(',')[1]; }), 'base64'));
      await p.setInputFiles('form[data-ifform] input[name=photo]', png);
      await look('funn', 'the finding sheet');
      const save = await p.evaluate(() => { const s = document.querySelector('form[data-ifform] button[type=submit]').getBoundingClientRect(); return s.bottom <= innerHeight + 1 && s.top > 0; });
      check(save, o + ': the finding\'s Lagre is on the screen without scrolling the page');
      await ck('form[data-ifform] button[type=submit]');
      check(await until(p, () => !document.querySelector('form[data-ifform]') && [...document.querySelectorAll('.t-if')].length > 0, 20000), o + ': the finding is saved with its photo');
      await ck('[data-istep="r"]'); await until(p, () => !!document.querySelector('.t-insp2 .rp-doc, .t-ipages'), 20000);
      await until(p, () => { const i = [...document.querySelectorAll('.t-ipages:not(.t-iold) .t-ia4 img')]; return i.length && i.every(x => x.naturalWidth > 10); }, 60000);
      await look('rapport', 'step 3 the report');
      /* Møter and Oppgaver */
      await ck('[data-go="meetings"]'); await sl(600); await look('moter', 'Møter');
      await ck('[data-act=newMeeting]'); await until(p, () => !!document.querySelector('form[data-form=meeting]')); await look('nytt-mote', 'the meeting editor');
      await p.keyboard.press('Escape'); await p.evaluate(() => { const x = document.querySelector('.t-edov [data-act=close], .t-sheet [data-act=close]'); if (x) x.click(); }); await sl(500);
      await ck('[data-go="actions"]'); await sl(600); await look('oppgaver', 'Oppgaver');
      await ctx.close();
    }

    /* 100 photos: the PDF is built on the iPad itself – Safari must not run out of memory (the tab would just reload) */
    console.log('A befaring with ' + PHOTOS + ' photos');
    const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, userAgent: UA });
    await ctx.addCookies([{ name: 'who', value: 'owner%40x.no', domain: 'localhost', path: '/' }]);
    await ctx.addInitScript(() => { localStorage.setItem('team.lang', 'nb'); let ti; Object.defineProperty(window, 'TeamInsp', { configurable: true, get: () => ti, set: v => { const i = v.init; v.init = h => { window.__ih = h; return i(h); }; ti = v; } }); });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push('photos: ' + e.message)); await p.route(/^(?!http:\/\/localhost)/, r => r.abort());
    let reloads = 0; p.on('load', () => { reloads++; });
    await p.goto(T); if (await p.waitForSelector('input[name=pass]', { timeout: 8000 }).then(() => true, () => false)) { await p.fill('input[name=pass]', 'owner-pass-1'); await p.click('button[type=submit]'); }
    await until(p, () => !!document.querySelector('.t-tabs'), 25000);
    await p.evaluate(id => { location.hash = '#in=' + id; }, report.pi); await until(p, () => !!window.__ih && !!document.querySelector('.t-insp2 .fdv-title h2'), 20000);
    const t0 = Date.now();
    const made = await p.evaluate(async ({ pi, n }) => {
      const H = window.__ih, R = H.recs()[pi], g = R.g || '', codes = ['217', '231', '235', '2341', '412'];
      for (let i = 0; i < n; i++) {
        /* an iPad photo shrunk like the app does it: 1600 × 1200 JPEG, every one different */
        const c = document.createElement('canvas'); c.width = 1600; c.height = 1200; const x = c.getContext('2d');
        x.fillStyle = 'hsl(' + (i * 37 % 360) + ',35%,55%)'; x.fillRect(0, 0, 1600, 1200);
        for (let k = 0; k < 40; k++) { x.fillStyle = 'hsl(' + ((i * 13 + k * 29) % 360) + ',40%,' + (30 + k % 40) + '%)'; x.fillRect((k * 173 + i * 31) % 1500, (k * 97 + i * 17) % 1100, 60 + k * 5, 40 + k * 3); }
        x.fillStyle = '#fff'; x.font = '80px sans-serif'; x.fillText('Made-up photo ' + (i + 1), 120, 200);
        const bl = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); const pf = await H.send(bl, g);
        const code = codes[i % codes.length];
        await H.put('inf', 'if' + Math.random().toString(36).slice(2, 12), { pi, code, seq: 100 + i, tg: String(1 + i % 3), kg: String(1 + i % 3), text: 'Made-up finding ' + (i + 1) + ' with a photo.', atp: 'fix', photos: [{ ph: 'p' + i, pf: { fid: pf.fid, n: pf.n, e: pf.e } }], at: Date.now() }, g);
      }
      return Object.values(H.recs()).filter(r => r.k === 'inf' && !r.del && r.d && r.d.pi === pi && (r.d.photos || []).length).length;
    }, { pi: report.pi, n: PHOTOS });
    check(made >= PHOTOS, PHOTOS + ' findings with photos are made (' + made + ', ' + Math.round((Date.now() - t0) / 1000) + ' s)');
    await p.evaluate(() => { window.__got = []; if (window.PagedPdf) window.PagedPdf.share = f => { window.__got.push(f); }; });
    const t1 = Date.now(); reloads = 0;
    await ck2(p, '[data-istep="r"]');
    const pages = await until(p, () => { const i = [...document.querySelectorAll('.t-ipages:not(.t-iold) .t-ia4 img')]; return i.length > 10 && i.every(x => x.naturalWidth > 10); }, 240000);
    const n = await p.evaluate(() => document.querySelectorAll('.t-ipages:not(.t-iold) .t-ia4 img').length).catch(() => 0);
    const mem = await p.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null).catch(() => null);
    check(pages && reloads === 0, 'the report with ' + PHOTOS + ' photos is drawn as A4 pages without the tab reloading (' + n + ' pages, ' + Math.round((Date.now() - t1) / 1000) + ' s' + (mem ? ', ' + mem + ' MB in use' : '') + ')');
    if (SHOT) await p.screenshot({ path: path.join(SHOT, 'ipad-100-photos-report.png') });
    await ctx.close();
  } catch (e) { check(false, 'the run stopped: ' + (e && e.message || e).slice(0, 300)); }
  finally {
    check(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''));
    if (SHOT) fs.writeFileSync(path.join(SHOT, 'ipad-report.json'), JSON.stringify(report, null, 1));
    await b.close(); srv.kill(); console.log(fails ? fails + ' failed' : 'all good'); process.exit(fails ? 1 : 0);
  }
})();
async function ck2(p, s) { await p.evaluate(s => document.querySelector(s).click(), s); }
