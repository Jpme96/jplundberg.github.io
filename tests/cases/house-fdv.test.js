/* FDV review on House → Docs (house-fdv.page.js, 2026-12-06): a review file is checked and read in, nothing counts
   before it is approved, an approved line with a fixed interval becomes an Upkeep task (and goes again with Undo),
   a line without one only gets marked, the gaps can be ticked, a newer file keeps what was approved, and the report
   is built for the whole building or one side. Made-up data only. */
const { open, go, sl, until } = require('../lib/browser'); const { check, done } = require('../lib/check');
(async () => {
  const { b, p } = await open(393);
  await p.evaluate(() => { ['house', 'hdocs'].forEach(f => { try { Features.set(f, true); } catch (e) {} }); });
  await go(p, 'house/', 2500);
  await p.evaluate(() => { const t = document.querySelector('[data-ptab="docs"]'); if (t) t.click(); }); await sl(600);
  check(await until(p, () => /FDV review/.test((document.querySelector('[data-tool="hfdvrev"]') || {}).textContent || ''), 15000), 'House has the FDV review card, with the import');
  check(await p.evaluate(() => HouseFdv.clean({ items: [{ what: 'x' }] }) === null && HouseFdv.clean({ cmdFdv: 1, items: [] }) === null && HouseFdv.clean('nope') === null), 'a file that is not a review is refused');
  const REV = { cmdFdv: 1, name: 'Madeupveien 1', made: '2026-12-06', stats: { files: 12, pages: 80, docs: 9 },
    items: [{ id: 'a1', part: 'Roof', what: 'Clean the made-up roof drains', often: 'Twice a year', months: 6, who: 'board', file: 'Made-up roof.pdf', page: 1, quote: 'Clean all drains twice a year', how: { need: 'Gloves', warn: 'Use a board under the ladder.', steps: ['Lift the grate.', 'Remove the leaves.'], src: 'Made-up roof.pdf, p. 1' } },
      { id: 'a2', part: 'Windows', what: 'Oil the made-up window fittings', often: 'Every year', months: 12, who: 'me', file: 'Made-up windows.pdf', page: 2, quote: 'oil the fittings every year' },
      { id: 'a3', part: 'Doors', what: 'Look over the made-up doors', often: 'Regularly (no number)', months: 0, who: 'board', file: 'Made-up doors.pdf', page: 4, quote: 'check regularly <b>x</b>' }],
    gaps: [{ t: 'Made-up lift', d: 'No documentation for the lift.' }], unsure: ['One made-up doubt.'] };
  const drop = async (rev) => { await p.evaluate(rev => { const i = document.querySelector('[data-tool="hfdvrev"] [data-hfin]'); const dt = new DataTransfer(); dt.items.add(new File([JSON.stringify(rev)], 'review.json', { type: 'application/json' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); }, rev); };
  await drop(REV);
  check(await until(p, () => document.querySelectorAll('[data-tool="hfdvrev"] .hf-li').length === 4, 15000), 'the three lines and the one gap show');
  const first = await p.evaluate(() => { const el = document.querySelector('[data-tool="hfdvrev"]'), t = Features.tools(); return { tiles: [...el.querySelectorAll('.hf-tiles b')].map(x => x.textContent).join(','), tags: [...el.querySelectorAll('.hf-li .stt')].map(x => x.textContent).join('|'), up: (t.hmaint || []).length, html: el.innerHTML.includes('<b>x</b>'), w: el.scrollWidth <= el.clientWidth + 1 }; });
  check(first.tiles === '3,0,0,1' && first.up === 0, 'nothing counts yet: 3 to go through, 0 approved, nothing in Upkeep (' + first.tiles + ')');
  check(/The board/.test(first.tags) && /My home/.test(first.tags), 'each line carries its tag – My home or The board');
  check(!first.html && first.w, 'text from the file is shown as text, and the card fits a phone');
  await sl(400); await until(p, () => !!document.querySelector('[data-hfhow="a1"]'), 15000);   /* the list is drawn once more 60 ms after the save – press when it has settled */
  await p.evaluate(() => document.querySelector('[data-hfhow="a1"]').click());
  check(await until(p, () => /Lift the grate/.test((document.querySelector('.hf-how') || {}).textContent || '') && /board under the ladder/.test((document.querySelector('.hf-warn') || {}).textContent || ''), 15000), '«How to do it» opens the steps and the warning ' + await p.evaluate(() => { const b = document.querySelector('[data-hfhow="a1"]'), el = document.querySelector('[data-tool="hfdvrev"]'); return JSON.stringify({ btn: b ? b.outerHTML.slice(0, 160) : null, how: (document.querySelector('.hf-how') || {}).outerHTML || null, n: document.querySelectorAll('#hfdvrev').length, tools: document.querySelectorAll('[data-tool="hfdvrev"]').length, lang: document.documentElement.lang, li: (el.querySelector('.hf-li') || {}).innerHTML }).slice(0, 900); }));
  await p.evaluate(() => document.querySelector('[data-hfst="a1|y"]').click());
  check(await until(p, () => { const m = (Features.tools().hmaint || []); return m.length === 1 && m[0].every === 6 && /made-up roof drains/i.test(m[0].title) && /Made-up roof\.pdf/.test(m[0].notes); }), 'approving a line with an interval makes an Upkeep task with the interval and the source');
  await p.evaluate(() => document.querySelector('[data-hfshow="all"]').click()); await sl(200);
  await p.evaluate(() => document.querySelector('[data-hfst="a3|y"]').click());
  check(await until(p, () => (Features.tools().hfdv[0].st || {}).a3 === 'y') && await p.evaluate(() => (Features.tools().hmaint || []).length === 1), 'a line without a fixed interval is approved without a task – cmd never makes up a number');
  await p.evaluate(() => document.querySelector('[data-hfst="a1|"]').click());
  check(await until(p, () => (Features.tools().hmaint || []).length === 0 && !(Features.tools().hfdv[0].st || {}).a1), 'Undo on the line takes its Upkeep task away again');
  await p.evaluate(() => { document.querySelector('[data-hfst="a2|y"]').click(); }); await until(p, () => (Features.tools().hmaint || []).length === 1);
  await p.evaluate(() => { const c = document.querySelector('[data-hfgap]'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); });
  check(await until(p, () => (Features.tools().hfdv[0].gs || {}).g0 === 1), 'a gap can be ticked as asked for');
  /* a newer file: a line gone, a line new – what was approved stays with the lines that are still there */
  const REV2 = JSON.parse(JSON.stringify(REV)); REV2.items = REV2.items.filter(x => x.id !== 'a3').concat([{ id: 'a4', part: 'Roof', what: 'A made-up new line', often: 'Every year', months: 12, who: 'board', file: 'Made-up roof.pdf', page: 2, quote: 'q' }]);
  await drop(REV2);
  check(await until(p, () => { const r = Features.tools().hfdv; return r.length === 1 && r[0].items.length === 3 && r[0].st.a2 === 'y' && !r[0].st.a3 && r[0].gs.g0 === 1 && (Features.tools().hmaint || []).length === 1; }), 'a newer file replaces the review for the home and keeps the approvals and the Upkeep task');
  await p.evaluate(() => document.querySelector('[data-hfpdf]').click()); await sl(200);
  check(await p.evaluate(() => document.querySelectorAll('.hf-menu [data-hfpdfgo]').length === 4 && !!document.querySelector('.hf-menu [data-hfpdfgo="how"]')), 'the report asks: the whole building, only my home, only the board, only the instructions');
  await p.evaluate(() => document.querySelector('[data-hfpdfgo="board"]').click());
  check(await until(p, () => !!document.querySelector('#ppView'), 40000), 'the report is made as a PDF and opens in the viewer');
  if (process.env.HFSHOT) await p.screenshot({ path: '/tmp/hf-pdf.png' });
  await p.evaluate(() => { const x = document.querySelector('#ppView [data-ppclose]'); if (x) x.click(); }); await sl(300);
  /* every instruction in one PDF, and one instruction as its own (JP 2026-12-06) */
  await p.evaluate(() => { window.__hfn = []; const o = PagedPdf.html; PagedPdf.html = function (h, f, n) { window.__hfn.push({ n, h }); return o.apply(this, arguments); }; });
  await p.evaluate(() => { document.querySelector('[data-hfpdf]').click(); }); await sl(200);
  await p.evaluate(() => document.querySelector('[data-hfpdfgo="how"]').click());
  check(await until(p, () => !!document.querySelector('#ppView'), 40000), 'only the instructions: a PDF opens');
  check(await p.evaluate(() => { const x = window.__hfn[0]; const n = Features.tools().hfdv[0].items.filter(i => i.how).length; return x && /instrukser/.test(x.n) && (x.h.match(/hfr-in/g) || []).length === n && n > 0 && !/<table/.test(x.h); }), 'it holds every instruction and no tables');
  await p.evaluate(() => { const x = document.querySelector('#ppView [data-ppclose]'); if (x) x.click(); }); await sl(300);
  check(await p.evaluate(() => { const n = Features.tools().hfdv[0].items.filter(i => i.how).length; return document.querySelectorAll('[data-hfone]').length === n; }), 'each line with an instruction has its own Download (PDF)');
  await p.evaluate(() => document.querySelector('[data-hfone]').click());
  check(await until(p, () => !!document.querySelector('#ppView') && window.__hfn.length === 2, 40000), 'one instruction: its own PDF opens');
  check(await p.evaluate(() => { const x = window.__hfn[1], id = document.querySelector('[data-hfone]').dataset.hfone, it = Features.tools().hfdv[0].items.find(i => i.id === id); return /\.pdf$/.test(x.n) && x.n.indexOf(it.what.slice(0, 8)) === 0 && (x.h.match(/hfr-in/g) || []).length === 1; }), 'named after the line, with only that instruction');
  await p.evaluate(() => { const x = document.querySelector('#ppView [data-ppclose]'); if (x) x.click(); }); await sl(300);
  if (process.env.HFSHOT) { await p.evaluate(() => { const t = [...document.querySelectorAll('button, a')].find(x => /^\s*Docs\s*$/.test(x.textContent)); if (t) t.click(); document.querySelector('[data-hfhow]').click(); }); await sl(700); const el = await p.$('[data-tool="hfdvrev"]'); await el.screenshot({ path: '/tmp/hf-card.png' }); }
  const rep = await p.evaluate(() => { const t = Features.tools(), piece = JSON.stringify(t.hfdv).length; return { piece }; });
  check(rep.piece > 200, 'the review is its own tool list (dash.tools.hfdv)');
  /* instant page change away and back: one card, the review still there */
  for (const pg of ['/cmd/', '/cmd/house/']) { const c0 = await p.evaluate(() => SoftNav.count); await p.evaluate(pg => { const a = [...document.querySelectorAll('a[href]')].find(a => a.getAttribute('href') === pg || a.pathname === pg); if (a) a.click(); }, pg); await until(p, (c0) => SoftNav.count > c0, 15000, c0); await sl(1800); }
  check(await p.evaluate(() => document.querySelectorAll('#hfdvrev').length === 1 && /made-up window fittings/i.test(document.querySelector('[data-tool="hfdvrev"]').textContent + JSON.stringify(Features.tools().hfdv))), 'after Home and back: the card once, the review kept');
  check(!p.errs.length, 'no errors ' + JSON.stringify(p.errs).slice(0, 300));
  await done(b);
})();
