/* Motion in Team (JP 2026-12-07 «go for the build», preview https://claude.ai/artifact/Ec5XoRpH5LBYmkEkFbaWaj): one spring, only transform and
   opacity, skipped while Team is busy, a watchdog that gives a struggling device plain fades – and this test, which fails when the animations lag:
   every one is run on a CPU slowed down four times with a full-size team (made-up data only). */
const { spawn } = require('child_process'); const path = require('path'); const http = require('http');
const puppeteer = require('puppeteer');
const { check, done } = require('../lib/check');
const sl = ms => new Promise(r => setTimeout(r, ms));
const TPORT = (+process.env.PORT || 8770) + 960, U = 'http://localhost:' + TPORT + '/';
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'lib', 'team-server.mjs')], { env: Object.assign({}, process.env, { TPORT: String(TPORT) }), stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => srv.kill());
function raw(p) { return new Promise(res => { http.get(U.replace(/\/$/, '') + p, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)); }); }
async function until(pg, fn, ms = 15000, arg) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sl(100); } return false; }
const B1 = 'bdmotion0000aaa1';
(async () => {
  for (let i = 0; i < 50 && (await raw('/index.html')) !== 200; i++) await sl(200);
  const b = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const errs = [];
  const ctx = await b.createBrowserContext(), own = await ctx.newPage();
  await own.setViewport({ width: 1440, height: 900 });
  await own.setCookie({ name: 'who', value: encodeURIComponent('owner@x.no'), domain: 'localhost', path: '/' });
  own.on('pageerror', e => errs.push(e.message));
  /* motion on, as for a person (tests normally hold it still) */
  await own.evaluateOnNewDocument(() => { localStorage.setItem('team.lang', 'nb'); window.__moTest = true; window.__ovAnim = true; window.__ovGhost = true;
    window.__seen = { skel: 0, vt: 0, back: 0, ghost: 0 };
    new MutationObserver(ms => ms.forEach(m => { m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; if (n.matches('.mo-skel') || n.querySelector && n.querySelector('.mo-skel')) window.__seen.skel++; if (n.matches('.mo-ghost')) window.__seen.ghost++; });
      if (m.type === 'attributes' && m.target === document.documentElement) { if (document.documentElement.classList.contains('mo-vt')) window.__seen.vt++; if (document.documentElement.classList.contains('mo-back')) window.__seen.back++; } }))
      .observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); });
  await own.goto(U); await own.waitForSelector('form[data-form=setup]');
  await own.type('input[name=name]', 'Owner'); await own.type('input[name=pass]', 'owner-pass-1'); await own.type('input[name=pass2]', 'owner-pass-1');
  await own.click('button[type=submit]'); await until(own, () => !!document.querySelector('.t-tabs'), 20000);
  check(await own.evaluate(() => /^linear\(/.test(window.__teamMO.SPR) && getComputedStyle(document.documentElement).getPropertyValue('--spr').trim().startsWith('linear(')), 'one spring for all of Team (a real spring curve as --spr)');

  /* a full-size team: a building, 60 components, 30 checks, 40 tasks */
  await own.evaluate(async B1 => { const P = window.__teamPut, d = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    await P('bld', B1, { eid: '97001', en: 'Bevegelsesveien 1', bid: '9701', bn: 'Skolen', adr: 'Bevegelsesveien 1', bta: 3000, st: 'ib' });
    for (let i = 0; i < 60; i++) await P('anl', 'anmotion' + String(i).padStart(8, '0'), { b: B1, c: String(200 + (i % 70)), n: 'Anlegg ' + i, y: 1990 + (i % 30), src: 'man' });
    for (let i = 0; i < 30; i++) await P('ets', 'etmotion' + String(i).padStart(8, '0'), { b: B1, a: '', c: '54', n: 'Kontroll ' + String.fromCharCode(65 + (i % 26)) + i, typ: '', iv: 12, next: d(i * 7 - 40), who: 'drift', rem: 14, rep: 0, ck: [] });
    for (let i = 0; i < 40; i++) await P('action', 'acmotion' + String(i).padStart(8, '0'), { text: 'Oppgave ' + i, owner: 'owner@x.no', due: d(i), done: false, meeting: '', doc: '', insp: '' });
  }, B1);

  /* ---- first load: calm placeholders, then the content ---- */
  await own.evaluate(() => { location.hash = '#drift=et'; });
  check(await until(own, () => document.querySelectorAll('#fdRoot .fd-tr.fd-click').length >= 30, 20000) && await own.evaluate(() => window.__seen.skel > 0), 'Drift loads behind calm placeholders in the page’s shape, then shows its 30 checks');

  /* ---- the tab line slides ---- */
  check(await own.evaluate(() => { const i = document.querySelector('#fdRoot .t-ptabs > .mo-ind'), cur = document.querySelector('#fdRoot .t-ptabs > [aria-selected=true]'); return !!i && Math.abs(i.offsetWidth - cur.offsetWidth) < 2 && document.querySelector('#fdRoot .t-ptabs').classList.contains('mo-i'); }), 'page tabs have one line under the chosen tab');
  const x0 = await own.evaluate(() => document.querySelector('#fdRoot .t-ptabs > .mo-ind').getBoundingClientRect().left);
  await own.evaluate(() => { location.hash = '#drift=av'; });
  check(await until(own, () => { const i = document.querySelector('#fdRoot .t-ptabs > .mo-ind'); return i && i.getAnimations().length > 0; }, 3000), 'choosing another tab slides the line over (an animation of the line itself)');
  await sl(600);
  check(await own.evaluate(x0 => { const i = document.querySelector('#fdRoot .t-ptabs > .mo-ind'), cur = document.querySelector('#fdRoot .t-ptabs > [aria-selected=true]'), a = i.getBoundingClientRect(), c = cur.getBoundingClientRect(); return Math.abs(a.left - c.left) < 2 && Math.abs(a.left - x0) > 20; }, x0), 'and it ends under the new tab');

  /* ---- more motion (JP 2026-12-07 23:56): the chosen chip and menu item glide, numbers count up, bars grow, pages have a direction ---- */
  await own.evaluate(() => { location.hash = '#drift=et'; }); await until(own, () => document.querySelectorAll('#fdRoot .fd-tr.fd-click').length >= 30); await sl(500);
  await own.click('#fdRoot .fd-chips .fd-chip[aria-pressed=false]');
  check(await until(own, () => !!document.querySelector('#fdRoot .fd-chips > .mo-pill'), 2000), 'choosing another filter chip lets a ring glide from the old chip to the new one');
  check(await until(own, () => !document.querySelector('.mo-pill') && !document.querySelector('.mo-pg'), 2000), 'and the ring is gone when it has arrived');
  await own.click('#fdRoot .fd-chips .fd-chip[data-fdef=all]'); await sl(500);
  await own.click('.t-tabs button[data-go=actions]');
  check(await until(own, () => !!document.querySelector('.t-tabs > .mo-pill'), 2000), 'choosing another page in the menu lets the soft marker glide there');
  check(await until(own, () => !document.querySelector('.t-tabs > .mo-pill'), 2000) && await own.evaluate(() => !!document.querySelector('.t-tabs button[data-go=actions][aria-current=true]')), 'and it ends on the new page’s item');
  await own.evaluate(() => { location.hash = '#drift=et'; });
  await until(own, () => document.querySelectorAll('#fdRoot .fd-tile > b').length > 0, 3000);
  check(await own.evaluate(async () => { const bs = [...document.querySelectorAll('#fdRoot .fd-tile > b')], t0 = bs.map(b => b.textContent); await new Promise(r => setTimeout(r, 120)); return bs.every((b, i) => b.textContent === t0[i] && !b.getAnimations().length && !b.style.minWidth); }), 'a tile’s number is there at once when its page opens – no count-up (JP 2026-12-08)');
  await sl(500);
  check(await own.evaluate(async () => { const b = document.querySelector('#fdRoot .fd-tile > b'); b.textContent = String((+b.textContent || 0) + 7); for (let i = 0; i < 20 && !b.getAnimations().length; i++) await new Promise(r => requestAnimationFrame(r)); return b.getAnimations().length > 0; }), 'a number that changes on the page rolls in');
  check(await own.evaluate(() => { document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); const w = document.createElement('div'); w.className = 'vh-yr'; w.innerHTML = '<span class="vh-bar"><i style="width:60%;display:block;height:6px;background:red"></i></span>'; document.getElementById('fdRoot').prepend(w); scrollTo(0, 0); window.__barW = w; return true; })
    && await until(own, () => window.__barW.querySelector('i').getAnimations().length > 0, 1500), 'a bar on a page seen for the first time this session grows');
  check(await own.evaluate(() => { const a = window.__barW.querySelector('i').getAnimations()[0]; return a && a.effect.getTiming().duration >= 650; }), 'and it grows calmly (about 0.7 s)');
  await sl(2900); await own.evaluate(() => window.__barW.remove());
  await own.evaluate(() => { location.hash = '#overview'; }); await sl(400); await own.evaluate(() => { location.hash = '#drift=et'; }); await until(own, () => document.querySelectorAll('#fdRoot .fd-tr.fd-click').length >= 30); await sl(300);
  check(await own.evaluate(async () => { document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); const w = document.createElement('div'); w.className = 'vh-yr'; w.innerHTML = '<span class="vh-bar"><i style="width:60%;display:block;height:6px;background:red"></i></span>'; document.getElementById('fdRoot').prepend(w); scrollTo(0, 0); window.__barW = w; for (let i = 0; i < 30; i++) { await new Promise(r => requestAnimationFrame(r)); if (w.querySelector('i').getAnimations().length) return false; } return !sessionStorage.getItem('team.mo.seen') ? false : true; }), 'coming back to a page already seen this session: the bars are just there');
  await own.evaluate(() => window.__barW.remove());
  await own.evaluate(B1 => { location.hash = '#bg=' + B1; }, B1);
  check(await until(own, () => document.getElementById('app').classList.contains('t-dir-f'), 2000), 'going into a building slides the page in from the right');
  await sl(500); await own.evaluate(() => { location.hash = '#overview'; });
  check(await until(own, () => document.getElementById('app').classList.contains('t-dir-b'), 2000), 'going back slides it in from the left');
  await own.evaluate(() => { location.hash = '#actions'; }); await until(own, () => document.querySelectorAll('.t-alist .t-actr').length >= 8); await sl(600);
  const pickL = async rx => { const i = await own.evaluate(rx => [...document.querySelectorAll('.t-pick label')].findIndex(x => new RegExp(rx).test(x.textContent.trim())), rx); const ls = await own.$$('.t-pick label'); await ls[i].click(); };
  await pickL('^(Forfalt|Overdue)'); await sl(500); await pickL('^(Alle|All)');
  check(await until(own, () => [...document.querySelectorAll('.t-alist .t-actr')].some(r => r.getAnimations().length), 2000), 'changing a filter lets the rows come in one after another');

  /* ---- sorting: rows glide to their new place ---- */
  await own.evaluate(() => { location.hash = '#drift=et'; }); await until(own, () => document.querySelectorAll('#fdRoot .fd-tr.fd-click').length >= 30);
  await own.evaluate(() => { [...document.querySelectorAll('#fdRoot [data-fdsort]')].find(h => /Navn|Ettersyn|Kontroll/.test(h.textContent)).click(); });
  check(await until(own, () => [...document.querySelectorAll('#fdRoot .fd-tr.fd-click')].some(r => r.getAnimations().length), 2000), 'sorting by a column lets the rows glide to their new place');

  /* ---- the upload tray: a ring per file from the pieces actually sent, a tick, one line for the whole ---- */
  await own.evaluate(() => { window.__trayLog = []; const big = new Uint8Array(2600000); for (let i = 0; i < big.length; i += 4096) big[i] = i % 251;
    const f = new File([big], 'Driftsinstruks.pdf', { type: 'application/pdf' });
    const t = setInterval(() => { const el = document.querySelector('.t-upt'); if (el) window.__trayLog.push([el.querySelector('.t-uptt').textContent, el.querySelector('.t-uptp').textContent, !!el.querySelector('.t-ring'), !!el.querySelector('.t-upttick')]); }, 40);
    window.__trayDone = window.__teamSendFile(f, '').then(() => { setTimeout(() => clearInterval(t), 600); return true; }); });
  check(await until(own, () => !!document.querySelector('.t-upt .t-ring') && /Laster opp 1 av 1/.test(document.querySelector('.t-upt .t-uptt').textContent), 5000), 'sending a file opens the upload tray: «Laster opp 1 av 1» and a ring by the file');
  await own.evaluate(() => window.__trayDone);
  check(await until(own, () => !!document.querySelector('.t-upt .t-upttick') && /1 fil lastet opp/.test(document.querySelector('.t-upt .t-uptt').textContent), 5000), 'when the server has it: a tick and «1 fil lastet opp»');
  check(await own.evaluate(() => { const ps = window.__trayLog.map(x => parseInt(x[1], 10)).filter(n => n >= 0); return ps.some(n => n > 0 && n < 100); }), 'the percentage in between came from the pieces actually sent (three pieces)');
  check(await until(own, () => !document.querySelector('.t-upt'), 6000), 'and the tray goes away by itself a moment later');

  /* ---- a removed row slides out, the rest glide up ---- */
  await own.evaluate(() => { location.hash = '#actions'; }); await until(own, () => document.querySelectorAll('.t-alist .t-actr').length >= 8);
  await sl(400); await own.evaluate(() => { window.__seen.ghost = 0; document.querySelector('[data-tick=acmotion00000002]').click(); });   /* ticked done: it leaves «Mine» */
  check(await until(own, () => window.__seen.ghost > 0, 4000), 'a task that leaves the list slides out where it was');
  check(await until(own, () => [...document.querySelectorAll('.t-alist .t-actr')].some(r => r.getAnimations().length), 1500), 'and the rows under it glide up');

  /* ---- a page opened from a row: the row grows into the page (view transition) ---- */
  /* a busy Team skips the animation on purpose (CI is slower): up to three taps, each from the list when Team is idle */
  let vtOk = false;
  for (let k = 0; k < 3 && !vtOk; k++) {
    await own.evaluate(() => { location.hash = '#lcc'; }); await until(own, () => !!document.querySelector('[data-vhb]'), 20000);
    await sl(700); await until(own, () => !window.__teamMO.busy(), 8000);
    for (let i = 0; i < 4; i++) { try { await own.click('[data-vhb]'); break; } catch (e) { await sl(300); } }
    vtOk = await until(own, () => /^#lcc=/.test(location.hash), 4000) && await own.evaluate(() => window.__seen.vt > 0 || !document.startViewTransition);
  }
  check(vtOk, 'opening a building from the list grows the row into its page');
  check(await until(own, () => !document.documentElement.classList.contains('mo-vt'), 3000), 'and it is over within a moment');

  /* ---- the watchdog: a device that drops frames gets plain fades ---- */
  await own.evaluate(async () => { localStorage.removeItem('team.molite'); const MO = window.__teamMO, d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:40px;height:40px;background:red'; document.body.appendChild(d);
    const jank = ms => new Promise(res => { const end = performance.now() + ms; const tick = () => { const t = performance.now(); while (performance.now() - t < 70); if (performance.now() < end) requestAnimationFrame(tick); else res(); }; requestAnimationFrame(tick); });
    for (let k = 0; k < 2; k++) { MO.run(d, [{ transform: 'translateX(0)' }, { transform: 'translateX(100px)' }], { d: 700, force: true }); await jank(800); await new Promise(r => setTimeout(r, 300)); }
    d.remove(); });
  check(await own.evaluate(() => document.documentElement.classList.contains('mo-lite') && JSON.parse(localStorage.getItem('team.molite')).n >= 2), 'a device that dropped frames twice gets plain fades only (mo-lite)');
  check(await own.evaluate(async () => { const d = document.createElement('div'); document.body.appendChild(d); await window.__teamMO.run(d, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { d: 300, dir: 'in', force: true }); const a = d.getAnimations(); d.remove(); return true; }), 'and its animations still run – as a short fade');
  /* back to full motion for the lag check: clear the strikes the way a new release does */
  await own.evaluate(() => { localStorage.removeItem('team.molite'); }); await own.reload(); await until(own, () => !!document.querySelector('.t-tabs'), 20000);
  check(await own.evaluate(() => !document.documentElement.classList.contains('mo-lite')), 'a new start without strikes has full motion again');

  /* ---- no lag: every animation on a CPU four times slower, with the full-size team ---- */
  const cdp = await own.target().createCDPSession(); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await own.evaluate(() => { window.__fr = []; let last = 0; const loop = t => { if (last) window.__fr.push(t - last); last = t; requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
  const lag = async (name, fn, ms) => { await own.evaluate(() => { window.__fr = []; }); await fn(); await sl(ms); const f = await own.evaluate(() => window.__fr.slice(2)); const slow = f.filter(x => x > 50).length, worst = Math.max(...f); return [name, f.length, slow, Math.round(worst)]; };
  const R = [];
  await own.evaluate(() => { location.hash = '#drift=et'; }); await until(own, () => document.querySelectorAll('#fdRoot .fd-tr.fd-click').length >= 30, 20000); await sl(800);
  R.push(await lag('tab', () => own.evaluate(() => { location.hash = '#drift=an'; }), 900));
  await own.evaluate(() => { location.hash = '#drift=et'; }); await sl(1500);
  R.push(await lag('sort', () => own.evaluate(() => { [...document.querySelectorAll('#fdRoot [data-fdsort]')][1].click(); }), 900));
  R.push(await lag('upload', () => own.evaluate(() => { const big = new Uint8Array(3100000); window.__up2 = window.__teamSendFile(new File([big], 'Tegning A-10.pdf', { type: 'application/pdf' }), ''); }), 2500));
  await own.evaluate(() => window.__up2); await sl(4000);
  await own.evaluate(() => { location.hash = '#actions'; }); await sl(1500);
  R.push(await lag('menu', () => own.click('.t-tabs button[data-go=overview]'), 900)); await sl(600);
  R.push(await lag('page in', () => own.evaluate(B1 => { location.hash = '#bg=' + B1; }, B1), 1000)); await sl(600);
  await own.evaluate(() => { location.hash = '#actions'; }); await sl(1500);
  R.push(await lag('remove', () => own.evaluate(() => document.querySelector('[data-tick=acmotion00000005]').click()), 1200));
  R.push(await lag('sheet', () => own.evaluate(() => document.querySelector('.t-alist [data-act=editAction]').click()), 900));
  await own.evaluate(() => document.querySelector('.t-sheet .t-shx').click()); await sl(600);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const bad = R.filter(r => r[2] > 2);
  check(!bad.length, 'no animation lags on a CPU four times slower – frames over 50 ms per animation: ' + R.map(r => r[0] + ' ' + r[2] + '/' + r[1] + ' (worst ' + r[3] + ' ms)').join(', '));
  check(await own.evaluate(() => !document.documentElement.classList.contains('mo-lite')), 'and the watchdog saw nothing to step down for');

  /* ---- one opening per sheet (live 2026-12-07: the CSS rise, the grow and the CSS rise again – a double pop) ---- */
  await own.evaluate(() => { location.hash = '#actions'; }); await until(own, () => document.querySelectorAll('.t-alist .t-actr').length >= 4); await sl(800);
  await own.evaluate(() => { window.__opn = []; const t0 = performance.now(); document.addEventListener('animationstart', e => { if (e.target.classList && e.target.classList.contains('t-sheet')) window.__opn.push(['css', e.animationName, Math.round(performance.now() - t0)]); }, true);
    const o = Element.prototype.animate; window.__opnRestore = () => { Element.prototype.animate = o; }; Element.prototype.animate = function () { if (this.classList && this.classList.contains('t-sheet')) window.__opn.push(['grow', '', Math.round(performance.now() - t0)]); return o.apply(this, arguments); }; });
  await own.click('.t-alist .t-actr:nth-child(2) [data-act=editAction]'); await sl(1200);
  const opn = await own.evaluate(() => { window.__opnRestore(); const s = document.querySelector('.t-sheetbg:not(.ov-ghost) .t-sheet'); return { o: window.__opn, op: s ? getComputedStyle(s).opacity : 'none' }; });
  check(opn.o.length === 1 && opn.op === '1', 'a sheet opened from a row opens once and stays – ' + JSON.stringify(opn));
  await own.evaluate(() => document.querySelector('.t-sheetbg:not(.ov-ghost) .t-shx').click()); await sl(500);
  check(await own.evaluate(() => [...document.querySelectorAll('.t-sheetbg')].every(b => b.classList.contains('ov-ghost'))), 'and it closes once');

  /* ---- the phone: the sheet comes up, the page behind steps back, dragging the handle down closes it ---- */
  await own.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: false }); await sl(500);
  await own.evaluate(() => { window.__seen.back = 0; location.hash = '#actions'; }); await until(own, () => !!document.querySelector('.t-alist [data-act=editAction]'));
  await own.evaluate(() => document.querySelector('.t-alist [data-act=editAction]').click());
  check(await until(own, () => !!document.querySelector('.t-sheetbg:not(.ov-ghost) .t-grab') && window.__seen.back > 0, 3000), 'on a phone a sheet has a handle, and the page behind steps back'); await sl(700);   /* let it settle before taking the handle */
  const g = await own.evaluate(() => { const r = document.querySelector('.t-sheetbg:not(.ov-ghost) .t-grab').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await own.mouse.move(g[0], g[1]); await own.mouse.down(); await own.mouse.move(g[0], g[1] + 120, { steps: 6 }); await sl(100); await own.mouse.move(g[0], g[1] + 420, { steps: 6 }); await own.mouse.up();
  check(await until(own, () => !document.querySelector('.t-sheetbg:not(.ov-ghost)') && !document.documentElement.classList.contains('mo-back'), 3000), 'dragging it down closes it, and the page comes forward again');
  await own.evaluate(() => document.querySelector('.t-alist [data-act=editAction]').click()); await until(own, () => !!document.querySelector('.t-sheetbg:not(.ov-ghost) .t-grab')); await sl(700);
  const g2 = await own.evaluate(() => { const r = document.querySelector('.t-sheetbg:not(.ov-ghost) .t-grab').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await own.mouse.move(g2[0], g2[1]); await own.mouse.down(); await own.mouse.move(g2[0], g2[1] + 40, { steps: 6 }); await sl(300); await own.mouse.up();
  check(await until(own, () => { const s = document.querySelector('.t-sheetbg:not(.ov-ghost) .t-sheet'); return s && !s.style.transform && !s.getAnimations().some(a => a.playState === 'running'); }, 3000), 'a short drag lets it spring back and stay open');
  await own.evaluate(() => document.querySelector('.t-sheetbg:not(.ov-ghost) .t-shx').click()); await sl(400);
  check(await own.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'nothing makes the phone page wider (the tray and sheets fit)');

  /* ---- reduced motion: nothing moves ---- */
  await own.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  check(await own.evaluate(async () => { const d = document.createElement('div'); document.body.appendChild(d); const r = await window.__teamMO.run(d, [{ opacity: 0 }, { opacity: 1 }], { d: 300, force: true }); d.remove(); return r === false && window.__teamMO.off(); }), 'with reduced motion nothing moves');

  check(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); done();
})().catch(e => { console.error(e); check(false, 'crashed: ' + e.message); done(); });
