/* Live check 2026-11-28 (JP "check live again for improvements"): a project without requirements whose list was made from what was
   delivered says so (not "From the requirements"), a line without a type has no lone "– Air handling", and two projects with one
   name are told apart by the day they were made. Made-up data only. */
const { open, go, sl } = require('../lib/browser'); const { check, done } = require('../lib/check');
(async () => {
  const { b, p } = await open(1280);
  await p.evaluate(() => {
    const t = Features.tools(), mk = (id, made) => ({ id, name: 'Madeup site', made, lines: [{ id: id + 'l1', code: '360', st: 'recv' }, { id: id + 'l2', code: '362', st: 'missing' }], files: [{ id: id + 'f1', name: '360 Madeup damper.pdf', line: id + 'l1', p: { code: '360' } }, { id: id + 'f2', name: 'Madeup loose sheet.pdf', p: {} }] });
    t.dckrav = [{ id: 'kmadeupj', name: 'Madeup join', lines: [{ id: 'kj1', code: '320', t: 'D' }] }]; t.dctl = [{ id: 'pmadeupj', name: 'Madeup join', made: '2026-11-26T09:00:00.000Z', lines: [], files: [] }, mk('pmadeupa', '2026-11-20T10:00:00.000Z'), mk('pmadeupb', '2026-11-27T10:00:00.000Z'), (q => (q.files = q.files.slice(0, 1), q))(mk('pmadeupc', '2026-11-27T14:30:00.000Z'))]; Features.saveTools(t);
  });
  await go(p, 'work/', 2500);
  await p.evaluate(() => PageTabs.show('doc')); await sl(400);
  const rows = await p.evaluate(() => [...document.querySelectorAll('#wkDocCtl .dx-row .dx-part')].map(x => x.textContent).filter(x => /made/.test(x)));
  check(rows.length === 3 && new Set(rows).size === 3 && rows.filter(x => /20\.11\.2026\)$/.test(x)).length === 1 && rows.filter(x => /27\.11\.2026 \d\d:\d\d\)/.test(x)).length === 2, 'projects with one name show the day each was made, with the time when it is the same day ' + JSON.stringify(rows));
  /* opening a requirements list whose name a project without requirements already has: the list goes into that project (JP 2026-11-28 12:22) */
  await p.evaluate(() => document.querySelector('[data-dropen="kmadeupj"]').click()); await sl(800);
  const jn = await p.evaluate(() => { const L = Features.list('dctl'); return { n: L.filter(x => x.name === 'Madeup join').length, krav: (L.find(x => x.id === 'pmadeupj') || {}).krav, lines: ((L.find(x => x.id === 'pmadeupj') || {}).lines || []).length, hash: location.hash }; });
  check(jn.n === 1 && jn.krav === 'kmadeupj' && jn.lines === 1 && /pmadeupj/.test(jn.hash), 'the list joins the project of the same name – no second project ' + JSON.stringify(jn));
  await go(p, 'work/', 2000); await p.evaluate(() => PageTabs.show('doc')); await sl(400);
  const tagA = await p.evaluate(() => document.querySelector('[data-dcopen="pmadeupa"] .dc-st').textContent);
  check(/1 of 2 delivered · 0 approved · 1 not on the list/.test(tagA), 'the project row also counts files that are on no line ' + tagA);
  await p.evaluate(() => document.querySelector('[data-dcopen="pmadeupa"]').click()); await sl(600);
  const st = await p.evaluate(() => [...document.querySelectorAll('#wkDocCtl [data-dctab]')].map(x => x.dataset.dctab + ':' + x.textContent.replace(/\s+/g, ' ').trim()));
  check(st.some(x => /^plan:.*Made from the delivery/.test(x)) && !st.some(x => /From the requirements/.test(x)), 'no requirements: the plan step says it was made from the delivery ' + JSON.stringify(st));
  await p.evaluate(() => document.querySelector('#wkDocCtl [data-dctab="plan"]').click()); await sl(500);
  const pl = await p.evaluate(() => document.querySelector('#wkDocCtl').textContent.replace(/\s+/g, ' '));
  check(/made from what was delivered \(2 lines\)/.test(pl) && !/made from the requirements/.test(pl), 'the plan step explains where the list came from ' + pl.slice(0, 300));
  const ll = await p.evaluate(() => ({ rows: [...document.querySelectorAll('#wkDocCtl .dc-levlines > li')].map(x => x.textContent.replace(/\s+/g, ' ').trim()), dl: !!document.querySelector('#wkDocCtl .dc-levhead [data-dcvx7]') }));
  check(ll.rows.length === 2 && /360/.test(ll.rows[0]) && /Madeup damper/.test(ll.rows[0]) && ll.dl, 'the plan step lists the lines made from the delivery, with the plan to download ' + JSON.stringify(ll));
  await p.evaluate(() => document.querySelector('#wkDocCtl [data-dctab="cmp"]').click()); await sl(500);
  const heads = await p.evaluate(() => [...document.querySelectorAll('#wkDocCtl .dc-flist2 li b, #wkDocCtl .dc-frow b')].map(x => x.textContent.trim()).filter(Boolean));
  check(heads.length && !heads.some(x => /^–/.test(x)), 'line titles without a type have no lone dash ' + JSON.stringify(heads));
  /* Ikke på listen ennå: the line choice on the file's row, no lone dash, no stray dot; a pile with 0 is grey (JP 2026-11-28 14:02) */
  await p.evaluate(() => document.querySelector('#wkDocCtl [data-dcpile="loose"]').click()); await sl(500);
  const lo = await p.evaluate(() => { const li = document.querySelector('#wkDocCtl .dc-loose'); if (!li) return null; const n = li.querySelector('.dc-lx').getBoundingClientRect(), s = li.querySelector('select.dc-link').getBoundingClientRect(); return { code: li.querySelector('.dc-code').textContent, opts: [...li.querySelectorAll('option')].map(o => o.textContent), same: Math.abs((n.top + n.bottom) / 2 - (s.top + s.bottom) / 2) < 20, pills: [...document.querySelectorAll('#wkDocCtl .dc-pile .dc-fpill')].map(x => x.className) }; });
  check(lo && lo.code !== '–' && lo.same && lo.opts.length > 1 && !lo.opts.some(o => / · $/.test(o)) && lo.pills.some(c => /dc-v-wa/.test(c)), 'a file not on the list: its line choice is on its row, no dash, no stray dot ' + JSON.stringify(lo));
  /* a saved description from before the maker fix loses its label */
  await go(p, 'work/', 2000); await p.evaluate(() => { PageTabs.show('doc'); }); await sl(300); await p.evaluate(() => document.querySelector('[data-dxtool="ren"]').click()); for (let i = 0; i < 20 && !(await p.evaluate(() => !!window.DocNaming)); i++) await sl(250);
  const nm = await p.evaluate(() => { const t = Features.tools(), pr = t.dctl.find(x => x.id === 'pmadeupa'), f = JSON.parse(JSON.stringify(pr.files[0])); f.p.abbr = 'DV'; f.nv = { desc: 'Madeup damper Produsent Testfirma' }; return DocNaming.newName(pr, f); });
  check(/Madeup damper Testfirma/.test(nm) && !/Produsent/.test(nm), 'a saved description loses the maker’s label ' + nm);
  await go(p, 'work/#dc=pmadeupc', 2000); await p.evaluate(() => { const b = document.querySelector('#wkDocCtl [data-dctab="cmp"]'); if (b) b.click(); }); await sl(500);
  const z = await p.evaluate(() => [...document.querySelectorAll('#wkDocCtl .dc-pile')].map(x => x.querySelector('b').textContent + ':' + x.querySelector('.dc-fpill').className));
  check(z.length && z.filter(x => /^0:/.test(x)).every(x => /dc-v-ne/.test(x)) && z.some(x => /^0:/.test(x)), 'a pile with 0 is grey, not red or green ' + JSON.stringify(z));
  const app = require('fs').readFileSync(require('path').join(__dirname, '../../_team/public/app.js'), 'utf8');
  check(/nmN\[String\(p\.name[^\]]*\] > 1 && p\.made \? L\('made ', 'laget '\)/.test(app), 'Team\'s overview cards also show the day for two projects with one name');
  /* Team keeps the verdict colours (its build keeps only CSS for class names written out whole – 2026-11-29) */
  const dcss = require('fs').readFileSync(require('path').join(__dirname, '../../_team/public/dc/dc.css'), 'utf8');
  check(['dc-v-ok', 'dc-v-no', 'dc-v-wa', 'dc-v-ne', 'dcn-s-done', 'dcn-s-ready', 'dcn-s-todo', 'dcn-warn'].every(c => dcss.includes('.' + c + ' ') || dcss.includes('.' + c + '{') || dcss.includes('.' + c + ',')), 'Team has every verdict and file-state colour');
  check(!p.errs.length, 'no errors ' + p.errs.join(' | '));
  await b.close(); done();
})().catch(e => { console.error('error', e); process.exit(1); });
