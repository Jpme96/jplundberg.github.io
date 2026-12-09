/* Better NS code suggestions (JP 2026-11-19): your own code names count as words, a code you chose is learned from the file
   name and suggested first next time (and can be forgotten), and when two codes are close you get both to choose from.
   Made-up names and files only – the real NS 3451 names never go into this repo. */
const { open, go, sl } = require('../lib/browser'); const { check, done } = require('../lib/check');
(async () => {
  const { b, p } = await open(1060);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.evaluate(() => { const t = Features.tools(); t.dckrav = []; t.dctl = []; delete t.fdvlearn; Features.saveTools(t); localStorage.setItem('dcn.nsnames', JSON.stringify({ '311': 'Grunnledninger madeup', '3111': 'Grunnledninger for madeupvann', '627': 'Fasade- og madeupvask', '190': 'Drift og vedlikehold', '361': 'Datablad kanalverk madeup' })); });
  await go(p, 'work/', 2500);
  await p.evaluate(() => PageTabs.show('doc')); await sl(300);
  await p.evaluate(() => document.querySelector('[data-dxtool="ren"]').click()); await sl(300);
  const add = async names => { await p.evaluate(n => { const i = document.querySelector('input[data-dxrenf]'), dt = new DataTransfer(); n.forEach(x => dt.items.add(new File(['made up ' + x], x))); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); }, names); await sl(1200); };
  const pop = async re => p.evaluate(src => { document.querySelectorAll('[data-dcnfx]').forEach(x => x.click()); const r = [...document.querySelectorAll('.dx-ren .dcn-row.dcn-c')].find(x => new RegExp(src).test(x.textContent)); if (!r) return null; const line = r.textContent; r.querySelector('button').click(); return line; }, re.source);
  const inPop = () => p.evaluate(() => { const f = document.querySelector('.dcn-fpop'); return f && { code: (f.querySelector('.dcn-cbtn span') || {}).textContent || '', alt: [...f.querySelectorAll('.dcn-altb b')].map(x => x.textContent), why: (f.querySelector('.dcn-whyi, .dcn-why') || {}).textContent || '' }; });
  await add(['MADEUP grunnledninger.docx', 'MADEUP sprinkler heis.docx', 'MADEUP Zetabeis plan.docx', 'MADEUP oljemaling fasade.docx']);

  await pop(/grunnledninger/); await sl(200);
  const a = await inPop();
  check(a && /^311/.test(a.code), 'your own code names count as words: “grunnledninger” → 311 ' + JSON.stringify(a));

  await pop(/oljemaling fasade/); await sl(200);
  const o = await inPop();
  check(o && /^235/.test(o.code), 'a hand-picked code word beats a word from a name: oljemaling fasade → 235, not 627 ' + JSON.stringify(o));
  const line = await pop(/sprinkler heis/); await sl(200);
  const c = await inPop();
  check(/Choose code: (332 or 621|621 or 332)/.test(line || '') && c && c.alt.length === 2 && c.alt.some(x => /^332/.test(x)) && c.alt.some(x => /^621/.test(x)) && !/^\d/.test(c.code), 'two codes as close: no guess, both to choose from ' + JSON.stringify({ line, c }));
  await p.evaluate(() => [...document.querySelectorAll('.dcn-fpop .dcn-altb')].find(x => /^621/.test(x.textContent)).click()); await sl(300);
  check(/^621/.test(((await inPop()) || {}).code), 'tapping one sets it');

  await pop(/Zetabeis plan/); await sl(200);
  await p.evaluate(() => { const s = document.querySelector('.dcn-fpop select[data-dcncode]'), o = [...s.options].find(x => /^235/.test(x.value)); s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); }); await sl(300);
  await add(['MADEUP Zetabeis fasade.docx']);
  await pop(/Zetabeis fasade/); await sl(200);
  const d = await inPop();
  check(d && /^235/.test(d.code) && /learned from earlier choices/.test(d.why), 'a code you chose once by hand is learned from the file name and is the suggestion next time (JP 2026-12-07) ' + JSON.stringify(d));
  check(await p.evaluate(() => !!(Features.tools().fdvlearn || {}).w && !!Features.tools().fdvlearn.w.zetabei), 'learned codes are kept with your codes (synced, encrypted)');

  /* JP 2026-12-08 "the suggestion was really bad": words on almost any document, and a word the word list gives to another code, are never learned from */
  await p.evaluate(() => document.querySelectorAll('[data-dcnfx]').forEach(x => x.click())); await sl(400);
  await add(['Etasje modell merknad.docx']);
  await pop(/Etasje modell merknad/); await sl(200);
  await p.evaluate(() => { const s = document.querySelector('.dcn-fpop select[data-dcncode]'), o = [...s.options].find(x => /^221/.test(x.value)); s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); }); await sl(300);
  await p.evaluate(() => document.querySelectorAll('[data-dcnfx]').forEach(x => x.click())); await sl(400);
  await add(['Etasje modell merknad brannalarm.docx']);
  await pop(/merknad brannalarm/); await sl(200);
  const g = await inPop();
  check(g && !/^221/.test(g.code) && !(g.alt || []).some(x => /^221/.test(x)), 'generic words (etasje, modell, merknad) teach nothing: a brannalarm file is not given 221 ' + JSON.stringify(g));
  check(await p.evaluate(() => { const w = (Features.tools().fdvlearn || {}).w || {}; return !w.etasje && !w.modell && !w.merknad; }), 'and they are not even kept as clues');

  await p.evaluate(() => document.querySelectorAll('[data-dcnfx]').forEach(x => x.click())); await sl(150);
  const lr = await p.evaluate(() => { const d = document.querySelector('.dcn-lrn'); if (!d) return null; d.open = true; return [...d.querySelectorAll('li')].map(x => x.textContent); });
  check(lr && lr.some(x => /zetabei\s*→\s*235/.test(x)), 'the rules show what was learned ' + JSON.stringify(lr));
  await p.evaluate(() => document.querySelector('[data-dcnlrx="zetabei"]').click()); await sl(300);
  check(await p.evaluate(() => !Features.tools().fdvlearn.w.zetabei), 'and it can be forgotten');
  /* JP 2026-12-09 live: a fire instruction ("close the windows") and a panel's user guide ("the window shows …") got 234 Windows – «vindu»/«window» alone never give a code */
  const win = await p.evaluate(() => { const D = window.DocReadCore, st = t => { const l = D.scoreCodes(t.toLowerCase(), t.toLowerCase().slice(0, 200)); const s = D.strong(l); return s ? String(s.k) : ''; };
    return { instr: st('Branninstruks. Ved brann: lukk vinduer og dører, gå til møteplassen. Lukk vinduet.'), guide: st('User guide. The main window shows the panel. Open the settings window. Close the window.'), real: st('Vinduer og ytterdører – montering av vindu og balkongdør. Vinduer leveres med karm.') }; });
  check(win.instr !== '234' && win.guide !== '234' && win.real === '234', '«vindu»/«window» alone give no code; real window and door words still do ' + JSON.stringify(win));
  /* JP 2026-12-09: a subject word spread over many types («brann») never decides the type; a set copies only a code someone set or the text gave – never a guess */
  await p.evaluate(() => { const t = Features.tools(); t.fdvlearn = { w: { zorblexord: { c: {}, t: { DV: 10, FB: 2, SE: 2, BR: 1 }, a: 0 }, madeupsluk: { c: {}, t: { DA: 9, DV: 1 }, a: 0 } } }; Features.saveTools(t); });
  await go(p, 'work/', 2500); await p.evaluate(() => PageTabs.show('doc')); await sl(300); await p.evaluate(() => document.querySelector('[data-dxtool="ren"]').click()); await sl(800);
  const lt = await p.evaluate(() => { const D = window.DocNaming, a = D.learnedType({ name: 'zorblexord notat.pdf', p: {} }), b = D.learnedType({ name: 'madeupsluk notat.pdf', p: {} }); return { spread: a && a.k, one: b && b.k }; });
  check(!lt.spread && lt.one === 'DA', 'a word used for many types gives no type; one nearly always used for one type still does ' + JSON.stringify(lt));
  const st = await p.evaluate(() => { const D = window.DocNaming, mk = (id, nm, c, guess) => ({ id, name: nm, p: { code: c || '', kind: 'doc' }, sgc: guess ? c : undefined, sgk: guess ? 'n' : undefined }),
    P1 = { files: [mk('a', 'Zetamaker Kappaline sentral.pdf', '234', true), mk('b', 'Zetamaker Kappaline detektor.pdf')] }, P2 = { files: [mk('a', 'Zetamaker Kappaline sentral.pdf', '542'), mk('b', 'Zetamaker Kappaline detektor.pdf')] };
    D.sets(P1, ['a', 'b']); D.sets(P2, ['a', 'b']); return { guess: P1.files[1].p.code, set: P2.files[1].p.code }; });
  check(st.guess === '' && st.set === '542', 'a set copies a code someone set, never a guess ' + JSON.stringify(st));
  /* JP 2026-12-09 live: a code named «Drift og vedlikehold» (190) was suggested for every FDV document – main group 1 and document words in code names never count */
  await p.evaluate(() => document.querySelectorAll('[data-dcnfx]').forEach(x => x.click())); await sl(300);
  await add(['FDV drift og vedlikehold datablad.docx']);
  const dv = await pop(/drift og vedlikehold datablad/); await sl(200);
  const dvc = await inPop();
  check(dvc && !/^(190|361)/.test(dvc.code) && !(dvc.alt || []).some(x => /^(190|361)/.test(x)), 'a code whose name is only document words («Drift og vedlikehold», «Datablad …») is never suggested ' + JSON.stringify(dvc));
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await p.evaluate(() => { localStorage.removeItem('dcn.nsnames'); const t = Features.tools(); delete t.fdvlearn; Features.saveTools(t); });
  await b.close(); done();
})();
