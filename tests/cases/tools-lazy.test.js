/* The tool lists are parsed once, not on every read (features.js, 2026-12-06): on JP's Mac one page change read
   "dash.tools" 2,600 times and parsed 335 MB – the half-second hitch on every page. A reader still gets its own
   copy: what it changes and doesn't save never reaches another reader. Made-up data only. */
const { open, sl } = require('../lib/browser'); const { check, done } = require('../lib/check');
(async () => {
  const { b, p } = await open(393);
  const r = await p.evaluate(() => {
    const t = Features.tools(); t.zzbig = Array.from({ length: 400 }, (_, i) => ({ id: 'z' + i, title: 'Made-up line ' + i + ' '.repeat(60) })); t.zzsmall = [{ id: 'a' }, null, { id: 'b' }]; Features.saveTools(t);
    const jp = JSON.parse; let big = 0; JSON.parse = function (s) { if (String(s).length > 20000) big++; return jp.apply(this, arguments); };
    let n = 0; for (let i = 0; i < 500; i++) { n += Features.list('zzsmall').length; n += (Features.tools().zzsmall || []).length; }
    JSON.parse = jp;
    const a = Features.tools(), c = Features.tools(); a.zzsmall.push({ id: 'c' }); a.zznew = [1]; delete a.zzbig;
    const leak = c.zzsmall.length !== 2 || 'zznew' in c || !c.zzbig || Features.list('zzsmall').length !== 2;
    const keys = Object.keys(Features.tools()), same = a.zzsmall === a.zzsmall, has = 'zzsmall' in c && c.hasOwnProperty('zzsmall') && c.nope === undefined;
    Features.saveTools(a); const after = Features.tools();
    const saved = after.zzsmall.length === 3 && after.zznew.length === 1 && !('zzbig' in after) && !JSON.parse(localStorage.getItem('dash.tools')).zzbig;
    localStorage.setItem('dash.tools', JSON.stringify({ only: [{ id: 1 }] })); const out = Object.keys(Features.tools()).join();
    return { big, n, leak, keys: keys.indexOf('zzbig') > -1 && keys.indexOf('zzsmall') > -1, same, has, saved, out };
  });
  check(r.big <= 2, '1,000 reads of a small list parse the big text at most twice (' + r.big + ')');
  check(r.n === 2000, 'every read gives the list without holes (' + r.n + ')');
  check(!r.leak, 'a change that is not saved never reaches another reader');
  check(r.keys && r.same && r.has, 'the object reads like a plain one: its keys, the same list twice, "in"');
  check(r.saved, 'saving keeps what was changed, added and deleted');
  check(r.out === 'only', 'a change made elsewhere in the storage is seen at the next read (' + r.out + ')');
  check(!p.errs.length, 'no errors ' + p.errs.join(' | ').slice(0, 200));
  await done(b);
})();
