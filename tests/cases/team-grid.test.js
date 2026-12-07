/* Roles as one grid (JP 2026-12-07 21:02): a level per menu area and per tab for each person – the Worker sends and takes records by it,
   tab by tab where a tab has records of its own; Styre is admin inside that area only; "only chosen projects"; templates; an invite
   carries the grid; someone with no grid yet keeps the rules from before. The app's copy of the rules gives the same answers as the
   Worker's. Runs the real _team/worker.js with its storage in memory. Made-up people and data only. */
const path = require('path'), fs = require('fs'), vm = require('vm'), { pathToFileURL } = require('url');
const { check, done } = require('../lib/check');
(async () => {
  const tmp = path.join(__dirname, '..', '.tmp'); fs.mkdirSync(tmp, { recursive: true });
  const src = path.join(__dirname, '..', '..', '_team', 'worker.js'), copy = path.join(tmp, 'team-grid-worker-' + process.pid + '.mjs'); fs.copyFileSync(src, copy);
  const mod = await import(pathToFileURL(copy).href);
  const mem = new Map(), clone = v => v === undefined ? v : JSON.parse(JSON.stringify(v));
  const storage = { get: async k => clone(mem.get(k)), put: async (k, v) => { mem.set(k, clone(v)); }, delete: async k => mem.delete(k), deleteAll: async () => mem.clear(),
    list: async ({ prefix = '' } = {}) => new Map([...mem.keys()].filter(k => k.startsWith(prefix)).sort().map(k => [k, clone(mem.get(k))])) };
  const store = new mod.TeamStore({ storage, waitUntil: () => {} }, { ORIGIN: 'http://localhost' });
  const OWNER = 'owner@x.no';
  async function call(email, p, method = 'GET', body) {
    const r = await store.fetch(new Request('https://team/api/' + p, { method, headers: { 'x-email': email, 'x-owner': OWNER, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }));
    let j = null; try { j = await r.json(); } catch (e) {} return { s: r.status, j };
  }
  const B = { iv: 'aXZpdml2aXZpdml2', ct: 'Y3RjdGN0Y3RjdGN0' }, PUB = { kty: 'EC', crv: 'P-256', x: 'eA', y: 'eQ' };
  let seq = 0; const rid = k => k + 'grid' + (++seq).toString().padStart(6, '0');
  const rec = (k, g, extra) => Object.assign({ id: rid(k), k, e: 1, iv: B.iv, ct: B.ct, v: 0 }, g ? { g } : {}, extra || {});
  const res = r => r.j && r.j.results ? r.j.results[0] : {};
  const ok = async (em, recs) => { const r = await call(em, 'batch', 'PUT', { recs }); return r.s === 200 && !res(r).error; };
  const seen = async em => new Set(((await call(em, 'recs')).j.recs || []).map(r => r.id));
  const role = async em => (((await call(OWNER, 'members')).j.members || []).filter(m => m.email === em)[0] || {}).role;

  check((await call(OWNER, 'setup', 'POST', { name: 'Made-up team', me: { name: 'Owner', pub: PUB, priv: B, wrap: B } })).s === 200, 'the owner sets up the team');
  for (const [em, r] of [['mahmut@x.no', 'edit'], ['kari@x.no', 'read'], ['ola@x.no', 'edit'], ['per@x.no', 'edit']]) {
    const inv = await call(OWNER, 'invites', 'POST', { role: r, ttl: '1d', label: 'x' });
    await call(em, 'join', 'POST', { code: inv.j.code, name: em.split('@')[0], pub: PUB, priv: B });
    await call(OWNER, 'approve', 'POST', { email: em, role: r, keys: { 1: B } });
  }
  /* what the owner has made */
  const mt = rec('meeting'), ip = rec('insp'), lc = rec('lcc'), an = rec('anl'), en = rec('enm'), d1 = rec('dcl', 'gd0000001'), d2 = rec('dcl', 'gd0000002'), bd = rec('bld'), dd = rec('dds');
  await call(OWNER, 'lccopen', 'POST', { open: 1 });
  check(await ok(OWNER, [mt, ip, lc, an, en, d1, d2, bd, dd]), 'the owner adds a meeting, a befaring, an LCC, a component, energy, two Documentation lines, a building and a Kjøp og salg case');

  /* before the grid: the rules from before (Per, Can edit, writes a meeting) */
  check(await ok('per@x.no', [rec('meeting')]), 'no grid yet: Per (Can edit) writes a meeting as before');

  /* the grid: Mahmut sees only Befaringer; Kari has Drift but not Energi; Ola is a contractor on one project */
  const sv = await call(OWNER, 'access', 'POST', { m: {}, gr: {
    'mahmut@x.no': { a: { vh: 'none' }, t: { 'vh.insp': 'edit' }, n: 'Befarer', tp: 'tbef1' },
    'kari@x.no': { a: { drift: 'edit', meet: 'read', bad: 'own' }, t: { 'dr.en': 'none', 'xx.y': 'own' } },
    'ola@x.no': { a: { docs: 'edit' }, lim: 1, pl: ['gd0000001', 'BAD G!'] },
    'owner@x.no': { a: { meet: 'none' } }, 'nobody@x.no': { a: { meet: 'edit' } } },
    tp: [{ id: 'tbef1', n: 'Befarer', t: { 'vh.insp': 'edit' }, lim: 1 }, { id: 'BAD!', n: 'x' }] });
  check(sv.s === 200, 'the admin saves the grid');
  check(!sv.j.gr['owner@x.no'] && !sv.j.gr['nobody@x.no'] && sv.j.gr['mahmut@x.no'].n === 'Befarer' && sv.j.gr['mahmut@x.no'].tp === 'tbef1', 'only members who are not admins get a grid; the template name and id are kept');
  check(!('bad' in sv.j.gr['kari@x.no'].a) && !('xx.y' in sv.j.gr['kari@x.no'].t) && sv.j.gr['ola@x.no'].pl.join() === 'gd0000001', 'unknown areas, tabs and project ids are dropped ' + JSON.stringify(sv.j.gr));
  check(sv.j.tp.length === 1 && !('lim' in sv.j.tp[0]), 'templates: bad ids dropped, no project limit on a template');

  /* Mahmut: Befaringer only */
  check(await ok('mahmut@x.no', [rec('insp'), rec('inf'), rec('iph')]), 'Mahmut makes befaringer, findings and photos');
  check(!(await ok('mahmut@x.no', [rec('lcc')])) && !(await ok('mahmut@x.no', [rec('meeting')])) && !(await ok('mahmut@x.no', [rec('anl')])), '… but no LCC or plan, no meeting, no component');
  let got = await seen('mahmut@x.no');
  check(got.has(ip.id) && !got.has(mt.id) && !got.has(lc.id) && !got.has(an.id) && !got.has(d1.id) && got.has(bd.id), 'Mahmut is sent the befaring and the building register – no meeting, LCC, component or Documentation ' + JSON.stringify([...got]));
  check(await role('mahmut@x.no') === 'edit', 'his team role follows the grid');
  const ma = await call('mahmut@x.no', 'access');
  check(ma.j.gr && Object.keys(ma.j.gr).join() === 'mahmut@x.no' && ma.j.gn && ma.j.gn['mahmut@x.no'] === 'Befarer' && 'kari@x.no' in ma.j.gn, 'a member gets their own grid and only the names of the others’ templates');

  /* Kari: Drift but not its Energi tab – the server checks the tab */
  check(await ok('kari@x.no', [rec('anl'), rec('ets')]), 'Kari (Can read before) edits components and checks');
  check(!(await ok('kari@x.no', [rec('enm')])), '… but not Energi, which is Ingen in her grid');
  got = await seen('kari@x.no');
  check(got.has(an.id) && !got.has(en.id) && got.has(mt.id) && !got.has(ip.id), 'she is sent the component and the meeting, not the energy record or the befaring');
  check(!(await ok('kari@x.no', [rec('meeting')])), 'Møter is Se for her: she reads meetings, writes none');
  check(await role('kari@x.no') === 'edit', 'Kari’s team role became Can edit from the grid');
  const ct = await call('kari@x.no', 'rec', 'PUT', Object.assign(rec('cfg'), { id: 'cfgettyp' }));
  check(ct.s === 403, 'only Styre may change Drift’s lists');

  /* Styre in Drift: the lists and deleting what someone else made – nothing outside Drift */
  await call(OWNER, 'access', 'POST', { m: {}, gr: { 'kari@x.no': { a: { drift: 'own' } }, 'mahmut@x.no': { a: {}, t: { 'vh.insp': 'edit' } }, 'ola@x.no': { a: { docs: 'edit' }, lim: 1, pl: ['gd0000001'] } } });
  const ct2 = await call('kari@x.no', 'rec', 'PUT', Object.assign(rec('cfg'), { id: 'cfgettyp' }));
  check(ct2.s === 200 && !(ct2.j || {}).error, 'Styre in Drift changes the check types ' + JSON.stringify(ct2));
  const del = await call('kari@x.no', 'batch', 'PUT', { recs: [{ id: an.id, k: 'anl', del: 1, v: 1 }] });
  check(del.s === 200 && !res(del).error, '… and deletes a component the owner made ' + JSON.stringify(del.j));
  check(!(await ok('kari@x.no', [rec('meeting')])) && (await role('kari@x.no')) === 'approve', 'Styre is admin in Drift only – no meetings now, and her team role is never admin');
  const bdel = await call('kari@x.no', 'batch', 'PUT', { recs: [{ id: bd.id, k: 'bld', del: 1, v: 1 }] });
  check(bdel.s !== 200 || !!res(bdel).error, 'deleting a building needs Styre in Forvaltning’s register, not in Drift');

  /* Ola: only the chosen project */
  check(await ok('ola@x.no', [rec('dcl', 'gd0000001')]) && !(await ok('ola@x.no', [rec('dcl', 'gd0000002')])), 'Ola writes in his project and not in another');
  got = await seen('ola@x.no');
  check(got.has(d1.id) && !got.has(d2.id) && !got.has(mt.id) && !got.has(ip.id), 'Ola is sent only his project’s line');

  /* the rules from before still hold for someone with no grid (Per) */
  check(await ok('per@x.no', [rec('meeting')]) && (await role('per@x.no')) === 'edit', 'Per has no grid: as before');

  /* an invite carries the grid; approving puts it in place */
  const inv = await call(OWNER, 'invites', 'POST', { role: 'edit', ttl: '1d', label: 'Lise', set: { gr: { a: { fo: 'approve' }, t: { 'fo.ks': 'none' }, n: 'Forvalter' } } });
  await call('lise@x.no', 'join', 'POST', { code: inv.j.code, name: 'Lise', pub: PUB, priv: B });
  await call(OWNER, 'approve', 'POST', { email: 'lise@x.no', role: 'edit', keys: { 1: B } });
  const acc = (await call(OWNER, 'access')).j;
  check(acc.gr['lise@x.no'] && acc.gr['lise@x.no'].a.fo === 'approve' && acc.gr['lise@x.no'].t['fo.ks'] === 'none' && (await role('lise@x.no')) === 'approve', 'the invite’s grid is hers once approved, and her team role follows it');
  check(!(await ok('lise@x.no', [rec('dds')])) && await ok('lise@x.no', [rec('kst')]), 'Lise: no Kjøp og salg (Ingen on that tab), costs per year yes');

  /* removing someone takes their grid with them */
  const keys2 = {}; for (const e of [OWNER, 'mahmut@x.no', 'kari@x.no', 'ola@x.no', 'per@x.no']) keys2[e] = B;
  const rm = await call(OWNER, 'remove', 'POST', { email: 'lise@x.no', rotate: { epoch: 2, keys: keys2 } });
  const acc2 = (await call(OWNER, 'access')).j;
  check(rm.s === 200 && !acc2.gr['lise@x.no'] && (await role('lise@x.no')) === undefined, 'removed: no grid left for her ' + JSON.stringify(rm));

  /* the app's copy of the rules answers as the Worker's does */
  const app = fs.readFileSync(path.join(__dirname, '..', '..', '_team', 'public', 'app.js'), 'utf8'), wk = fs.readFileSync(src, 'utf8');
  const cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b));
  const A = vm.createContext({ L: (e) => e }), W = vm.createContext({});
  vm.runInContext(cut(app, 'var GLV = ', '  function gLeg(') + '\nthis.gKey = gKey;', A);
  vm.runInContext(cut(wk, 'const GLV = ', 'const GPRJ = ').replace(/^const /gm, 'var ') + '\nthis.gKey = gKey;', W);
  const LV = ['none', 'read', 'edit', 'approve', 'own'], AR = ['meet', 'act', 'fo', 'drift', 'vh', 'ut', 'docs'], TB = ['fo.reg', 'fo.lov', 'fo.kost', 'fo.ks', 'fo.rap', 'dr.et', 'dr.av', 'dr.ao', 'dr.an', 'dr.avt', 'dr.en', 'vh.insp', 'vh.plan', 'ut.lcc', 'ut.kal', 'dc.doc', 'dc.files'];
  const KEYS = AR.concat(TB, ['insp', 'lcc', 'reg', '-']); let bad = [], n = 0, r0 = 7;
  const rnd = () => { r0 = (r0 * 1103515245 + 12345) % 2147483648; return r0 / 2147483648; };
  for (let i = 0; i < 300; i++) { const g = { a: {}, t: {} }; AR.forEach(a => { if (rnd() < .8) g.a[a] = LV[Math.floor(rnd() * 5)]; }); TB.forEach(t => { if (rnd() < .25) g.t[t] = LV[Math.floor(rnd() * 5)]; });
    KEYS.forEach(k => { n++; const x = A.gKey(g, k), y = W.gKey(g, k); if (x !== y && bad.length < 3) bad.push([k, x, y, JSON.stringify(g)]); }); }
  check(!bad.length && n > 5000, 'the app and the Worker give the same level for ' + n + ' grids × keys ' + JSON.stringify(bad));
  done();
})().catch(e => { console.error(e); process.exit(1); });
