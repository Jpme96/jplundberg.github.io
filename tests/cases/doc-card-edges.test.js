/* cmd's "Give files the right names": the file card fits its popup at every width with long names – the bin at the top beside Open,
   "Use this name" under the new name (JP 2026-11-29 13:13; Team's places in team-card-fit). Made-up data only. */
const { open, go, sl } = require('../lib/browser'); const { check, done } = require('../lib/check');
(async () => {
  const { b, p } = await open(1280);
  await p.evaluate(() => { const t = Features.tools(); t.dckrav = []; t.dctl = []; Features.saveTools(t); });
  await go(p, 'work/', 2500);
  await p.evaluate(() => PageTabs.show('doc')); await sl(300);
  await p.evaluate(() => document.querySelector('[data-dxtool="ren"]').click()); await sl(300);
  await p.evaluate(() => { const i = document.querySelector('input[data-dxrenf]'), dt = new DataTransfer(); ['Testprodukt spjeld FDV-dokumentasjon drift og vedlikehold 1 (test 1) Testfirma AS.pdf', 'Testprodukt sluk samsvarserklaering med lang beskrivelse 6 (test 6) Testfirma AS.pdf'].forEach(n => dt.items.add(new File(['%PDF made up'], n, { type: 'application/pdf' }))); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); });
  await sl(2500);
  await p.evaluate(() => { const r = [...document.querySelectorAll('.dx-ren .dcn-row')].find(x => /spjeld/.test(x.textContent)); r.querySelector('[data-dcnexp]').click(); }); await sl(800);
  for (const [w, h] of [[360, 740], [393, 852], [768, 1024], [1180, 640], [1280, 720], [1512, 862], [1920, 1080]]) {
    await p.setViewport({ width: w, height: h }); await sl(600);
    const e = await p.evaluate(() => {
      const pop = document.querySelector('.dcn-fpop:not(.ov-ghost)'); if (!pop) return { none: 1 };
      const sh = pop.querySelector('.dcn-fsheet').getBoundingClientRect(), c = pop.querySelector('.dcn-card'), cr = c.getBoundingClientRect(), bad = [];
      if (cr.right > sh.right + 1 || cr.left < sh.left - 1) bad.push('card past its popup');
      [...c.querySelectorAll('button, input, select, code, .stt, b, small, label, p, a')].forEach(x => { if (!x.offsetParent) return; const r = x.getBoundingClientRect(); if (r.width && (r.right > cr.right + 1 || r.left < cr.left - 1)) bad.push(((x.textContent || '').trim() || x.className).slice(0, 28)); });
      const head = c.querySelector('.dcn-head'), bin = c.querySelector('[data-dcfdel]'), use = c.querySelector('[data-dcnuse], [data-dcnfill]'), code = c.querySelector('.dcn-sug code');
      return { bad: [...new Set(bad)], binTop: !!(bin && head.contains(bin)), under: !!(use && code && use.getBoundingClientRect().top >= code.getBoundingClientRect().bottom - 1) };
    });
    check(!e.none && !e.bad.length && e.binTop && e.under, w + '×' + h + ': the card fits – nothing past its edge, the bin at the top, the button under the new name ' + JSON.stringify(e));
  }
  await b.close(); done();
})();
