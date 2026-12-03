/* Work roles in Team (JP 2026-11-30 17:53–17:55): preset roles and a person's own role give an access level per area – Documentation
   and Befaringer – checked by the Worker; a role on a project still wins, admins always have everything, and everyone sees who works where. Runs the real _team/worker.js with its storage in memory. Made-up data only. */
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const { check, done } = require('../lib/check');
(async () => {
  const tmp = path.join(__dirname, '..', '.tmp'); fs.mkdirSync(tmp, { recursive: true });
  const copy = path.join(tmp, 'team-workroles-worker-' + process.pid + '.mjs'); fs.copyFileSync(path.join(__dirname, '..', '..', '_team', 'worker.js'), copy);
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
  /* someone's own list's id comes from their e-mail – the same sum as mineId() in the app and ownId() in the Worker */
  const ownIdT = (k, email) => { const e = email.toLowerCase(); let a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995; for (let i = 0; i < e.length; i++) { a = Math.imul(a ^ e.charCodeAt(i), 0x01000193) >>> 0; b = Math.imul(b ^ e.charCodeAt(i), 0x5bd1e995) >>> 0; } return (k === 'lrn' ? 'ln' : k === 'here' ? 'hr' : 'mn') + ('0000000' + a.toString(16)).slice(-8) + ('0000000' + b.toString(16)).slice(-8); };
  let seq = 0; const rid = k => k + 'made' + (++seq).toString().padStart(6, '0');
  const rec = (k, g, extra) => Object.assign({ id: rid(k), k, e: 1, iv: B.iv, ct: B.ct, v: 0 }, g ? { g } : {}, extra || {});
  /* the team: Kari (Can read) and Per (Can edit) – made-up people */
  check((await call(OWNER, 'setup', 'POST', { name: 'Made-up team', me: { name: 'Owner', pub: PUB, priv: B, wrap: B } })).s === 200, 'the owner sets up the team');
  for (const [em, role] of [['kari@x.no', 'read'], ['per@x.no', 'edit']]) {
    const inv = await call(OWNER, 'invites', 'POST', { role, ttl: '1d', label: 'x' });
    await call(em, 'join', 'POST', { code: inv.j.code, name: em.split('@')[0], pub: PUB, priv: B });
    await call(OWNER, 'approve', 'POST', { email: em, role, keys: { 1: B } });
  }
  const res = (r) => r.j && r.j.results ? r.j.results[0] : {};
  const ok = async (em, recs) => { const r = await call(em, 'batch', 'PUT', { recs }); return r.s === 200 && !res(r).error; };
  /* before: Kari reads only */
  check(!(await ok('kari@x.no', [rec('insp')])) && !(await ok('kari@x.no', [rec('dcl')])), 'Can read: no befaring and no Documentation line');
  /* the admin makes two preset roles and gives Kari "Vedlikeholdsplanlegging" and Per his own role */
  const sv = await call(OWNER, 'access', 'POST', { m: {}, wr: { r: [{ id: 'vp1', n: 'Vedlikeholdsplanlegging', lv: { docs: 'read', insp: 'edit' } }, { id: 'fdv1', n: 'FDV-team', lv: { docs: 'approve', insp: 'read' } }, { id: 'BAD!', n: 'x' }, { id: 'adm', n: 'Sneaky', lv: { docs: 'admin' } }],
    p: { 'kari@x.no': 'vp1', 'per@x.no': { n: 'Tekniske anlegg', lv: { insp: 'read', docs: 'edit' } }, 'nobody@x.no': 'fdv1', 'owner@x.no': 'fdv1' } } });
  check(sv.s === 200 && sv.j.wr.r.length === 3 && !sv.j.wr.r.some(r => r.id === 'BAD!') && !sv.j.wr.r.filter(r => r.id === 'adm')[0].lv.docs, 'work roles are saved – bad ids dropped, never an admin level ' + JSON.stringify(sv.j.wr.r));
  check(!sv.j.wr.p['nobody@x.no'] && sv.j.wr.p['kari@x.no'] === 'vp1' && sv.j.wr.p['per@x.no'].n === 'Tekniske anlegg', 'only members get a work role; an own role keeps its name');
  /* the role decides the level per area */
  check(await ok('kari@x.no', [rec('insp')]) && await ok('kari@x.no', [rec('inf')]), 'Kari (Can read in the team) makes befaringer and findings through her work role');
  check(!(await ok('kari@x.no', [rec('dcl')])), '… but stays Can read in Documentation');
  check(!(await ok('per@x.no', [rec('insp')])), 'Per (Can edit in the team) only reads befaringer with his own role');
  check(await ok('per@x.no', [rec('dcl')]), '… and edits in Documentation');
  const cp = await call('kari@x.no', 'rec', 'PUT', Object.assign(rec('cfg'), { id: 'cfginspplaces' })), cq = await call('per@x.no', 'rec', 'PUT', Object.assign(rec('cfg'), { id: 'cfginspplaces' }));
  check(cp.s === 200 && !(cp.j || {}).error && cq.s === 403, 'Kari may set the team’s places (inspns follows Befaringer) ' + JSON.stringify([cp, cq]));
  /* a role set on one project still wins */
  await call(OWNER, 'access', 'POST', { m: {}, pp: { 'kari@x.no': { gp0000001: 'read' } }, wr: { r: [{ id: 'vp1', n: 'Vedlikeholdsplanlegging', lv: { docs: 'read', insp: 'edit' } }], p: { 'kari@x.no': 'vp1' } } });
  check(!(await ok('kari@x.no', [rec('insp', 'gp0000001')])) && await ok('kari@x.no', [rec('insp', 'gq0000002')]), 'a role on a project wins over the work role');
  /* everyone sees who works where */
  const kv = await call('per@x.no', 'access');
  check(kv.j.wr && kv.j.wr.p['kari@x.no'] === 'vp1' && kv.j.wr.r[0].n === 'Vedlikeholdsplanlegging', 'a member sees the work roles');
  check((await call('kari@x.no', 'access', 'POST', { wr: { r: [], p: {} } })).s === 403, 'only admins change work roles');
  /* "No access" per menu area (JP 2026-12-01 15:19–15:29): the area's records are never sent, nor taken – a project of their own still wins */
  const mt = rec('meeting'), ac = rec('action'), dl = rec('dcl', 'gd0000001'), dl2 = rec('dcl', 'gd0000002'), ip = rec('insp', 'gi0000001');
  check(await ok(OWNER, [mt, ac, dl, dl2, ip]), 'the owner adds a meeting, an action, two Documentation lines and a befaring');
  const sv2 = await call(OWNER, 'access', 'POST', { m: {}, pp: { 'kari@x.no': { gd0000002: 'read' } }, wr: { r: [{ id: 'vp1', n: 'Vedlikeholdsplanlegging', lv: { docs: 'none', insp: 'edit', meet: 'none', act: 'read', bad: 'none' } }], p: { 'kari@x.no': 'vp1' } } });
  check(sv2.s === 200 && sv2.j.wr.r[0].lv.docs === 'none' && sv2.j.wr.r[0].lv.meet === 'none' && sv2.j.wr.r[0].lv.act === 'read' && !('bad' in sv2.j.wr.r[0].lv), 'a work role keeps "No access" for the four areas, nothing else ' + JSON.stringify(sv2.j.wr.r[0].lv));
  const got = new Set(((await call('kari@x.no', 'recs')).j.recs || []).map(r => r.id));
  check(!got.has(mt.id) && !got.has(dl.id) && got.has(ac.id) && got.has(ip.id) && got.has(dl2.id), 'Kari gets no meetings and no Documentation – only the project of her own – but actions and befaringer ' + JSON.stringify([got.has(mt.id), got.has(dl.id), got.has(ac.id), got.has(ip.id), got.has(dl2.id)]));
  check(!(await ok('kari@x.no', [rec('meeting')])) && !(await ok('kari@x.no', [rec('dcl', 'gd0000001')])) && !(await ok('kari@x.no', [rec('action')])), 'she can write neither where she has no access, nor where she only reads');
  check(await ok('kari@x.no', [rec('insp', 'gi0000001')]) && (await call('kari@x.no', 'rec', 'PUT', rec('clk'))).s === 200, '… but still makes befaringer and clocks in');
  const per = new Set(((await call('per@x.no', 'recs')).j.recs || []).map(r => r.id));
  check(per.has(mt.id) && per.has(dl.id), 'Per, without that work role, still gets everything');
  /* LCC is an area too (JP 2026-12-03 12:29): only admins until opened; then the work role's LCC level decides */
  const lc = Object.assign(rec('lcc'), { id: 'lcmade000001' }), lb = Object.assign(rec('bld'), { id: 'bdmade000001' });
  check(await ok(OWNER, [lc, lb]), 'the owner makes an LCC and a building');
  const gets = async em => new Set(((await call(em, 'recs')).j.recs || []).map(r => r.id));
  check(!(await gets('per@x.no')).has(lc.id), 'closed: Per gets no LCC');
  check((await call(OWNER, 'lccopen', 'POST', { open: true })).s === 200, 'the owner opens LCC');
  const sv3 = await call(OWNER, 'access', 'POST', { m: {}, wr: { r: [{ id: 'fdv1', n: 'FDV-team', lv: { lcc: 'none' } }, { id: 'les1', n: 'Leser', lv: { lcc: 'read' } }], p: { 'kari@x.no': 'fdv1', 'per@x.no': 'les1' } } });
  check(sv3.s === 200 && sv3.j.wr.r[0].lv.lcc === 'none' && sv3.j.wr.r[1].lv.lcc === 'read' && sv3.j.lcc === 'open', 'a work role keeps an LCC level, and saving roles keeps LCC open ' + JSON.stringify(sv3.j && sv3.j.wr));
  const kg = await gets('kari@x.no'), pg = await gets('per@x.no');
  check(!kg.has(lc.id) && !kg.has(lb.id), 'No access on LCC: Kari gets neither the LCC nor the register');
  check(pg.has(lc.id) && pg.has(lb.id), 'Can read on LCC: Per gets both');
  check(!(await ok('kari@x.no', [Object.assign(rec('lcc'), { id: 'lcmade000002' })])) && !(await ok('per@x.no', [Object.assign(lc, { v: 1 })])), 'neither may change an LCC (No access / Can read)');
  await call(OWNER, 'access', 'POST', { m: {}, wr: { r: [{ id: 'les1', n: 'Leser', lv: { lcc: 'edit' } }], p: { 'per@x.no': 'les1' } } });
  check(await ok('per@x.no', [Object.assign(rec('lcc'), { id: 'lcmade000003' })]), 'Can edit on LCC: Per makes one');
  /* your own work roles across teams: kept on your account, never someone else's (JP 2026-12-03 12:29) */
  const dirc = async (email, method, body) => { const r = await store.fetch(new Request('https://team/dir/myroles', { method, headers: { 'x-email': email, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })); return r.json(); };
  const put = await dirc(OWNER, 'PUT', { r: [{ n: 'FDV-team', lv: { docs: 'approve', lcc: 'none', bad: 'x' } }, { n: 'fdv-TEAM', lv: {} }, { n: '', lv: {} }, { n: 'Vedlikehold', lv: { insp: 'admin', lcc: 'edit' } }] });
  check(put.r.length === 2 && put.r[0].lv.docs === 'approve' && put.r[0].lv.lcc === 'none' && !('bad' in put.r[0].lv) && !('insp' in put.r[1].lv) && put.r[1].lv.lcc === 'edit', 'your list keeps names and levels – no doubles, no empty names, never admin ' + JSON.stringify(put));
  check((await dirc(OWNER, 'GET')).r.length === 2 && (await dirc('kari@x.no', 'GET')).r.length === 0, 'only you get your list back');
  const hole = await store.fetch(new Request('https://team/api//dir/add', { method: 'POST', headers: { 'x-email': OWNER, 'x-owner': OWNER, 'content-type': 'application/json' }, body: '{}' })).then(r => r.json()).catch(() => ({}));
  check(!hole.id, 'the dir calls are never reached from outside ' + JSON.stringify(hole));
  done();
})().catch(e => { console.error(e); process.exit(1); });
