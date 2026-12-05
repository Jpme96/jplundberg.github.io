/* Team keeps no history (JP 2026-11-24; audit 2026-11-29 "fix all the points"): no old versions, a deleted record keeps only a small
   mark, the owner's one-time clean-up removes what was kept before, and after it a daily job drops old marks and the file pieces of
   deleted projects. Also from the audit: upload links follow their project's access, and someone who leaves stops getting pushes.
   Runs the real _team/worker.js with its storage in memory. Made-up data only. */
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const { check, done } = require('../lib/check');
(async () => {
  const tmp = path.join(__dirname, '..', '.tmp'); fs.mkdirSync(tmp, { recursive: true });
  const copy = path.join(tmp, 'team-nohist-worker-' + process.pid + '.mjs'); fs.copyFileSync(path.join(__dirname, '..', '..', '_team', 'worker.js'), copy);
  const mod = await import(pathToFileURL(copy).href);
  const mem = new Map(), clone = v => v === undefined ? v : JSON.parse(JSON.stringify(v));
  const storage = { get: async k => clone(mem.get(k)), put: async (k, v) => { mem.set(k, clone(v)); }, delete: async k => Array.isArray(k) ? k.filter(x => mem.delete(x)).length : mem.delete(k), deleteAll: async () => mem.clear(),
    list: async ({ prefix = '', limit, startAfter } = {}) => { let ks = [...mem.keys()].filter(k => k.startsWith(prefix) && (!startAfter || k > startAfter)).sort(); if (limit) ks = ks.slice(0, limit); return new Map(ks.map(k => [k, clone(mem.get(k))])); } };
  const store = new mod.TeamStore({ storage, waitUntil: () => {}, id: { toString: () => 'testteam' } }, { ORIGIN: 'http://localhost' });
  const OWNER = 'owner@x.no';
  async function call(email, p, method = 'GET', body) {
    const r = await store.fetch(new Request('https://team/api/' + p, { method, headers: { 'x-email': email, 'x-owner': OWNER, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }));
    let j = null; try { j = await r.json(); } catch (e) {} return { s: r.status, j };
  }
  const B = { iv: 'aXZpdml2aXZpdml2', ct: 'Y3RjdGN0Y3RjdGN0' }, PUB = { kty: 'EC', crv: 'P-256', x: 'eA', y: 'eQ' };
  let seq = 0; const rid = k => k + 'made' + (++seq).toString().padStart(6, '0');
  const rec = (k, g, extra) => Object.assign({ id: rid(k), k, e: 1, iv: B.iv, ct: B.ct, v: 0 }, g ? { g } : {}, extra || {});
  check((await call(OWNER, 'setup', 'POST', { name: 'Made-up team', me: { name: 'Owner', pub: PUB, priv: B, wrap: B } })).s === 200, 'the owner sets up the team');
  for (const [em, role] of [['kari@x.no', 'edit'], ['con@x.no', 'read']]) {
    const inv = await call(OWNER, 'invites', 'POST', { role, ttl: '1d', label: 'x' });
    await call(em, 'join', 'POST', { code: inv.j.code, name: em.split('@')[0], pub: PUB, priv: B });
    await call(OWNER, 'approve', 'POST', { email: em, role, keys: { 1: B } });
  }

  /* 1. no old versions, and a delete keeps no content */
  const p = rec('dcp', 'gp0000001'), l = rec('dcl', 'gp0000001');
  await call(OWNER, 'batch', 'PUT', { recs: [p, l] });
  for (let v = 1; v <= 3; v++) await call(OWNER, 'rec', 'PUT', Object.assign({}, l, { v }));
  check(![...mem.keys()].some(k => k.startsWith('h:')), 'changing a record keeps no old versions');
  await call(OWNER, 'rec', 'PUT', { id: l.id, k: 'dcl', del: true, v: 4 });
  const dl = mem.get('r:' + l.id);
  check(dl && dl.del === 1 && !dl.ct && !dl.iv && !dl.e && dl.g === 'gp0000001', 'a deleted record keeps only a small mark – never its content ' + JSON.stringify(dl));
  const seen = (await call('kari@x.no', 'recs?since=0')).j.recs.filter(r => r.id === l.id)[0];
  check(seen && seen.del && !seen.ct, 'and the others get only the mark');
  const back = await call(OWNER, 'rec', 'PUT', Object.assign({}, l, { v: 5 }));
  check(back.s === 200 && mem.get('r:' + l.id).ct === B.ct, 'Undo after a delete still works (the device sends the content again)');

  /* 1b. the papirkurv: a deleted whole thing keeps its last sealed copy 30 days, for admins only */
  {
    const m1 = rec('meeting'), i1 = rec('insp'), f1 = rec('inf'), f2 = rec('inf');
    await call(OWNER, 'batch', 'PUT', { recs: [m1, i1, f1, f2] });
    await call(OWNER, 'rec', 'PUT', { id: f2.id, k: 'inf', del: true, v: 1 });   /* one finding removed on its own */
    check(!mem.has('b:' + f2.id) && !mem.get('r:' + f2.id).ct, 'a part deleted on its own is not kept (only whole things are)');
    await call(OWNER, 'batch', 'PUT', { recs: [{ id: f1.id, k: 'inf', del: true, v: 1, bn: i1.id }, { id: i1.id, k: 'insp', del: true, v: 1 }] });
    await call(OWNER, 'rec', 'PUT', { id: m1.id, k: 'meeting', del: true, v: 1 });
    const bi = mem.get('b:' + i1.id), bf = mem.get('b:' + f1.id);
    check(bi && bi.ct === B.ct && bi.p === i1.id && bi.by === OWNER && bf && bf.p === i1.id && !mem.get('r:' + i1.id).ct, 'a deleted befaring and what went with it are in the bin – the record itself keeps only its mark');
    check((await call('kari@x.no', 'bin')).s === 403 && (await call('kari@x.no', 'bin', 'POST', { restore: [i1.id] })).s === 403, 'only admins see or use the bin');
    check(!(await call('kari@x.no', 'recs?since=0')).j.recs.some(r => r.id === i1.id && r.ct), 'the others still get only the mark');
    const lst = await call(OWNER, 'bin'); check(lst.s === 200 && lst.j.bin.length === 3 && lst.j.bin.every(x => x.ct && x.p), 'the admin gets the three entries, still sealed ' + lst.j.bin.length);
    const rs = await call(OWNER, 'bin', 'POST', { restore: [i1.id, f1.id] });
    const ri = mem.get('r:' + i1.id); check(rs.j.n === 2 && ri.ct === B.ct && !ri.del && ri.v === 3 && !mem.has('b:' + i1.id) && !mem.has('b:' + f1.id) && mem.has('b:' + m1.id), 'restore puts them back as new versions and takes them out of the bin');
    check((await call('kari@x.no', 'recs?since=0')).j.recs.some(r => r.id === i1.id && r.ct && !r.del), 'and the others get it again');
    await call(OWNER, 'rec', 'PUT', Object.assign({}, m1, { v: 2 }));
    check(!mem.has('b:' + m1.id), 'Angre right after a delete takes it out of the bin too');
    await call(OWNER, 'rec', 'PUT', { id: m1.id, k: 'meeting', del: true, v: 3 }); await call(OWNER, 'rec', 'PUT', Object.assign({}, m1, { v: 4 })); 
    await call(OWNER, 'rec', 'PUT', { id: m1.id, k: 'meeting', del: true, v: 5 });
    check((await call(OWNER, 'bin', 'POST', { purge: [m1.id] })).j.n === 1 && !mem.has('b:' + m1.id), '«Slett for godt» removes the entry');
    const a1 = rec('action'); await call(OWNER, 'rec', 'PUT', a1); await call(OWNER, 'rec', 'PUT', { id: a1.id, k: 'action', del: true, v: 1 });
    mem.set('b:' + a1.id, Object.assign(mem.get('b:' + a1.id), { t: Date.now() - 36 * 864e5 })); await store.binSweep(Date.now());
    check(!mem.has('b:' + a1.id), 'after its time an entry is gone by itself');
  }

  /* 2. the owner's one-time clean-up of what was kept before */
  const now = Date.now(), old = now - 31 * 864e5;   /* a deleted project's files are kept 30 days, like the bin (was one day) */
  for (let i = 0; i < 60; i++) mem.set('h:' + l.id + ':' + i, { id: l.id, k: 'dcl', iv: B.iv, ct: B.ct + 'x'.repeat(200), v: i });
  const gone = rec('dcf', 'gd0000002'); mem.set('r:' + gone.id, Object.assign({}, gone, { del: 1, v: 3, t: old, by: OWNER, seq: 90 }));   /* deleted before, content still kept */
  const fresh = rec('dcp', 'gf0000003'); mem.set('r:' + fresh.id, { id: fresh.id, k: 'dcp', del: 1, v: 2, t: now - 3600e3, by: OWNER, seq: 91, g: 'gf0000003' });   /* deleted an hour ago */
  mem.set('fg:' + 'a'.repeat(24), 'gd0000002'); mem.set('f:' + 'a'.repeat(24) + ':0', { iv: B.iv, ct: B.ct, by: OWNER }); mem.set('f:' + 'a'.repeat(24) + ':1', { iv: B.iv, ct: B.ct, by: OWNER });   /* a deleted project's file */
  mem.set('fg:' + 'b'.repeat(24), 'gp0000001'); mem.set('f:' + 'b'.repeat(24) + ':0', { iv: B.iv, ct: B.ct, by: OWNER });   /* a live project's file */
  mem.set('fg:' + 'c'.repeat(24), 'gf0000003'); mem.set('f:' + 'c'.repeat(24) + ':0', { iv: B.iv, ct: B.ct, by: OWNER });   /* deleted an hour ago: Undo may still want it */
  check((await call('kari@x.no', 'tidy')).s === 403, 'only the owner may see or run the clean-up');
  const dry = await call(OWNER, 'tidy');
  check(dry.s === 200 && dry.j.hist === 60 && dry.j.delFat === 1 && dry.j.files === 1 && !dry.j.tidied, 'the owner sees what would go first ' + JSON.stringify(dry.j));
  check(mem.has('h:' + l.id + ':0') && mem.get('r:' + gone.id).ct, '… and looking removes nothing');
  let go = await call(OWNER, 'tidy', 'POST', { go: 1 }); for (let i = 0; i < 5 && go.j.more; i++) go = await call(OWNER, 'tidy', 'POST', { go: 1, cur: go.j.cur });
  check(go.s === 200 && go.j.tidied > 0, 'the clean-up runs to the end ' + JSON.stringify(go.j));
  check(![...mem.keys()].some(k => k.startsWith('h:')), 'every old version is gone');
  check(!mem.get('r:' + gone.id).ct && mem.get('r:' + gone.id).del === 1, 'deleted records keep only their mark');
  check(!mem.has('f:' + 'a'.repeat(24) + ':0') && !mem.has('f:' + 'a'.repeat(24) + ':1') && !mem.has('fg:' + 'a'.repeat(24)), 'the file pieces of a deleted project are gone');
  check(mem.has('f:' + 'b'.repeat(24) + ':0'), 'a live project\'s file stays');
  check(mem.has('f:' + 'c'.repeat(24) + ':0'), 'a project deleted less than 30 days ago keeps its files for now');

  /* 3. after the clean-up, the daily job keeps it so */
  const t31 = rec('dcl', 'gp0000001'); mem.set('r:' + t31.id, { id: t31.id, k: 'dcl', del: 1, v: 2, t: now - 31 * 864e5, by: OWNER, seq: 92, g: 'gp0000001' });
  const t5 = rec('dcl', 'gp0000001'); mem.set('r:' + t5.id, { id: t5.id, k: 'dcl', del: 1, v: 2, t: now - 5 * 864e5, by: OWNER, seq: 93, g: 'gp0000001' });
  mem.set('r:' + fresh.id, Object.assign(mem.get('r:' + fresh.id), { t: now - 31 * 864e5 }));
  mem.set('daily', 0); await store.daily();
  check(!mem.has('r:' + t31.id) && mem.has('r:' + t5.id), 'a deleted mark goes after 30 days, a newer one stays');
  check(!mem.has('f:' + 'c'.repeat(24) + ':0') && mem.has('f:' + 'b'.repeat(24) + ':0'), 'a project deleted more than 30 days ago loses its file pieces; a live one keeps them');

  /* 4. upload links follow their project's access */
  await call(OWNER, 'access', 'POST', { m: {}, pp: { 'kari@x.no': { gp0000001: 'none' } }, tr: {} });
  const lidA = '1'.repeat(16), lidB = '2'.repeat(16);
  check((await call('kari@x.no', 'uplink', 'POST', { lid: lidA, days: 7, g: 'gp0000001' })).s === 404, 'no link for a project you have no access to');
  check((await call(OWNER, 'uplink', 'POST', { lid: lidA, days: 7, g: 'gp0000001' })).s === 200, 'the owner makes a link for the project');
  await call(OWNER, 'rec', 'PUT', Object.assign(rec('upl', 'gp0000001'), { id: 'ul' + lidA }));
  check(!(await call('kari@x.no', 'recs?since=0')).j.recs.some(r => r.id === 'ul' + lidA), 'someone with no access to the project never gets its link (or its key)');
  check((await call('kari@x.no', 'uploads?lid=' + lidA)).s === 404, '… can\'t list what was sent on it');
  check((await call('kari@x.no', 'uplink?lid=' + lidA, 'DELETE')).s === 404 && !mem.get('u:' + lidA).off, '… can\'t switch it off');
  check((await call('kari@x.no', 'uprm', 'POST', { lid: lidA, all: true })).s === 404, '… nor empty it');
  check((await call('kari@x.no', 'upneeds', 'POST', Object.assign({ lid: lidA }, B))).s === 404, '… nor change its list');
  check((await call(OWNER, 'uplink', 'POST', { lid: lidB, days: 7 })).s === 200, 'a link without a project works as before');
  check((await call('kari@x.no', 'uploads?lid=' + lidB)).s === 200, '… and everyone in the team sees it');
  check((await call('con@x.no', 'uplink?lid=' + lidB, 'DELETE')).s === 403, 'Can read can\'t switch a link off');
  /* the contractor's pieces belong to the link's project at once */
  const fidL = 'd'.repeat(24);
  const up = await store.fetch(new Request('https://team/up/' + lidA + '/chunk', { method: 'PUT', body: JSON.stringify(Object.assign({ fid: fidL, n: 0, name: B }, B)) }));
  check(up.status === 200 && mem.get('fg:' + fidL) === 'gp0000001', 'what a contractor sends on a project\'s link carries that project');
  check((await call('kari@x.no', 'fchunk?fid=' + fidL + '&n=0')).s === 404, '… so someone with no access can\'t fetch it');
  /* a file a contractor started and never finished is cleared after two days (2026-11-29 review) – a finished one and a fresh one stay */
  const fidN = 'e'.repeat(24), fidD = 'f'.repeat(24);
  await store.fetch(new Request('https://team/up/' + lidA + '/chunk', { method: 'PUT', body: JSON.stringify(Object.assign({ fid: fidN, n: 0, name: B }, B)) }));
  await store.fetch(new Request('https://team/up/' + lidA + '/chunk', { method: 'PUT', body: JSON.stringify(Object.assign({ fid: fidD, n: 0, name: B }, B)) }));
  await store.fetch(new Request('https://team/up/' + lidA + '/done', { method: 'POST', body: JSON.stringify({ fid: fidD }) }));
  mem.set('uf:' + lidA + ':' + fidL, Object.assign(mem.get('uf:' + lidA + ':' + fidL), { t: now - 3 * 864e5 }));
  mem.set('uf:' + lidA + ':' + fidD, Object.assign(mem.get('uf:' + lidA + ':' + fidD), { t: now - 3 * 864e5 }));
  const b0 = mem.get('u:' + lidA).bytes;
  mem.set('daily', 0); await store.daily();
  const lA = mem.get('u:' + lidA);
  check(!mem.has('uf:' + lidA + ':' + fidL) && !mem.has('f:' + fidL + ':0') && lA.files.indexOf(fidL) < 0 && lA.bytes < b0, 'a half-sent file older than two days is gone, with its pieces and its room on the link');
  check(mem.has('uf:' + lidA + ':' + fidN) && mem.has('uf:' + lidA + ':' + fidD), 'a fresh half-sent file and a finished one stay');

  /* 5. someone who is no longer in the team gets no pushes */
  mem.set('p:ghost@x.no:abc', { email: 'ghost@x.no', sub: { endpoint: 'https://push.example/x', keys: { p256dh: 'x', auth: 'y' } }, at: now, last: 0 });
  await call(OWNER, 'rec', 'PUT', rec('dcl', 'gb0000009'));
  await new Promise(r => setTimeout(r, 300));
  check(!mem.has('p:ghost@x.no:abc'), 'a push subscription of someone not in the team is dropped, not used');
  const rm = await call(OWNER, 'remove', 'POST', { email: 'con@x.no', rotate: { epoch: 2, keys: { 'owner@x.no': B, 'kari@x.no': B } } });
  mem.set('p:con@x.no:def', { email: 'con@x.no', sub: { endpoint: 'https://push.example/y', keys: { p256dh: 'x', auth: 'y' } } });
  check(rm.s === 200, 'the owner removes a member ' + JSON.stringify(rm.j));
  await new Promise(r => setTimeout(r, 50));
  mem.set('p:kari@x.no:k1', { email: 'kari@x.no', sub: { endpoint: 'https://push.example/z', keys: { p256dh: 'x', auth: 'y' } }, last: now });
  const rm2 = await call(OWNER, 'remove', 'POST', { email: 'kari@x.no', rotate: { epoch: 3, keys: { 'owner@x.no': B } } });
  check(rm2.s === 200 && !mem.has('p:kari@x.no:k1'), 'removing someone removes their pushes too ' + JSON.stringify(rm2.j));

  const all = JSON.stringify([...mem.entries()]);
  check(!/Made-up line|Made-up project/.test(all), 'the server never sees what was written');
  fs.rmSync(copy, { force: true });
  done();
})();
