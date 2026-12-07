/* The Team Worker (work.jplundberg.com) – a separate system from /cmd.
   - It has its own storage (one Durable Object, TeamStore) and none of /cmd's bindings or secrets.
   - Cloudflare Access (its own app, email code) only proves WHO someone is; the member list here decides WHAT they get.
   - Everything people write is encrypted on their devices with the team key. The Worker sees only ciphertext,
     ids, kinds, times, version numbers, names, emails and roles.
   - The team key never reaches the Worker: an admin's device wraps it for each member's own public key (ECDH).
   Plain variables in the Cloudflare dashboard (never in the repo): TEAM_DOMAIN, POLICY_AUD, OWNER (the owner's login
   email), ORIGIN (https://work.jplundberg.com). */

const ROLES = ['read', 'edit', 'approve', 'admin'];
const KINDS = /^(meeting|action|note|dcp|dcl|dct|dcr|dcf|dce|insp|inf|iph|file|upl|clk|cfg|mine|lrn|here|bld|lcc|lpf|anl|ets|etu|dds|avt|wko|enm|kst)$/;   /* wko = a work order to a contractor, enm = a building's energy use for one year, kst = a cost entered by hand (JP 2026-12-06 19:36) */   /* avt = a service agreement in Drift (2026-12-05) */   /* FDVU (JP 2026-12-04 22:40): anl = a component (anlegg) in a building, ets = an ettersyn/kontroll on it, etu = one done (date, result, report pieces), dds = a Kjøp og salg case (teknisk DD) */   /* bld = one building in the team's register (Settings → Bygg), lcc = a building's LCC, lpf = an LCC portfolio (JP 2026-12-03 11:35) */   /* iph = one photo of a befaring's photo round (JP 2026-12-02), its own record so two people sort at once */   /* inf = one finding of a befaring (insp), its own record so two people can add findings at once (JP 2026-11-30) */   /* here = where someone left off in Documentation (JP 2026-11-29 15:46) – only theirs, like mine */   /* clk = one clock-in/out (Phase G, 2026-11-15: anyone in the team clocks themselves, only their own), cfg = team settings only admins write (cfgclock: clocking on/off for the team and per person) */   /* file = a shared file (its bytes are encrypted chunks f:<fid>:<n>), upl = an upload link for a contractor (its key stays in the record) */   /* insp = a building inspection shared from /cmd */   /* dc*: Document control and requirements (projects, lines, types, the checklist; dcf = a plan file, dce = Excel edits) */
const ID = /^[a-z0-9]{8,40}$/, TID = /^(team|[a-z0-9]{12})$/, GID = /^[a-z0-9]{4,40}$/;
/* Access (JP 2026-11-16, Documentation): who may do what. ACTS = the lowest role each action needs by default (today's rules);
   an admin can change them, and give a person another role – or none – on one project. A project is a group id (g) the app
   puts on its records, so the Worker never needs to read them. Admins and the owner always have everything. */
const ACTS = { newp: 'edit', delp: 'admin', edit: 'edit', send: 'edit', import: 'edit', na: 'edit', approve: 'approve', types: 'admin', rules: 'admin', codes: 'admin', insp: 'edit', delinsp: 'admin', inspns: 'edit', bld: 'edit', delbld: 'admin', lcc: 'edit', dellcc: 'admin', drift: 'edit', deldrift: 'admin', dd: 'approve', deldd: 'admin', fdlist: 'admin' };   /* FDVU (2026-12-04): drift = the component register, ettersyn and marking them done; dd = Kjøp og salg; fdlist = the team's lists (ettersyn types, lifetimes, the DD template) */   /* bld: add and change buildings, delbld: delete one (JP 2026-12-03 10:56 "they can add and edit buildings, I can delete"); lcc: make and change LCCs and portfolios */   /* inspns: the team's own building parts and places in befaringer (JP 2026-11-30 17:55) */   /* insp: make and change befaringer and their findings; delinsp: delete a whole befaring (JP 2026-11-30 14:50) */   /* codes: the team's code template in file naming (JP 2026-11-25) */
const DUR = { '24h': 864e5, '1w': 7 * 864e5, '1m': 30 * 864e5, '3m': 91 * 864e5 };   /* how long access lasts (JP 2026-12-02 19:20) */
const XWAIT = 864e5;   /* after a no, a new request for more time after a day */
const WLV = ['read', 'edit', 'approve'];   /* the levels a work role can give (never admin) */
const AREA = a => /^(insp|delinsp|inspns)$/.test(a) ? 'insp' : 'docs';
/* LCC is an area too (JP 2026-12-03 12:29): its level counts once an admin has opened LCC (acc.lcc = 'open'); before that only admins */
/* menu areas (JP 2026-12-01 15:19–15:29): a work role gives each a level, 'none' = no access – the area is gone from their menu and nothing from it is sent or taken */
const AREAS = ['docs', 'insp', 'meet', 'act', 'lcc', 'drift', 'fo'], WLVN = ['none'].concat(WLV);
const FDA = /^(drift|fo)$/;
const LCCK = /^(bld|lcc|lpf)$/;   /* LCC and the building register: admins only until an admin opens them (acc.lcc = 'open') – the server enforces it */
/* roles as one grid (JP 2026-12-07 21:02, preview https://claude.ai/artifact/DbqebCpSuoHmsCgb6kGTbg): each person has a level per menu area and, where it is opened, per tab –
   acc.gr[email] = { a: {area: lv}, t: {tab: lv}, n: the template's name, lim: 1 = only chosen projects (pl: groups) in Dokumentasjon and Befaringer }; acc.tp = the team's templates.
   'own' (Styre) is admin inside that area only. Someone with no grid yet keeps the rules from before (roleIn's second half) – nothing changes until an admin saves. */
const GLV = ['none', 'read', 'edit', 'approve', 'own'], GL2R = { none: 'none', read: 'read', edit: 'edit', approve: 'approve', own: 'admin' };
const GT = { meet: [], act: [], fo: ['fo.reg', 'fo.lov', 'fo.kost', 'fo.ks', 'fo.rap'], drift: ['dr.et', 'dr.av', 'dr.ao', 'dr.an', 'dr.avt', 'dr.en'], vh: ['vh.insp', 'vh.plan'], ut: ['ut.lcc', 'ut.kal'], docs: ['dc.doc', 'dc.files'] };
const GTAB = {}; for (const a of Object.keys(GT)) for (const t of GT[a]) GTAB[t] = a;
const gMax = l => l.reduce((m, v) => GLV.indexOf(v) > GLV.indexOf(m) ? v : m, 'none');
const gTab = (gr, t) => { const v = gr.t && gr.t[t]; if (GLV.includes(v)) return v; const a = gr.a && gr.a[GTAB[t]]; return GLV.includes(a) ? a : 'none'; };
const gArea = (gr, a) => GT[a].length ? gMax(GT[a].map(t => gTab(gr, t))) : (GLV.includes(gr.a && gr.a[a]) ? gr.a[a] : 'none');
/* the level for what a record or a check is about: a tab, an area, or one of the server's own groups – insp (Befaringer), lcc (the plan and LCC share records), reg (the building register, used from every area), '-' (team things) */
function gKey(gr, k) {
  if (GTAB[k]) return gTab(gr, k);
  if (GT[k]) return gArea(gr, k);
  if (k === 'insp') return gTab(gr, 'vh.insp');
  if (k === 'lcc') return gMax(['vh.plan', 'ut.lcc', 'ut.kal'].map(t => gTab(gr, t)));
  if (k === 'reg') return gMax(Object.keys(GTAB).filter(t => t !== 'dc.files').map(t => gTab(gr, t)));
  const m = gMax(Object.keys(GT).map(a => gArea(gr, a))); return m === 'own' ? 'approve' : m === 'none' ? 'read' : m;   /* '-': the highest level they have anywhere, never admin */
}
const GPRJ = /^(docs|insp|dc\.doc|dc\.files|vh\.insp)$/;   /* where "only chosen projects" applies */
const LEG = k => GTAB[k] ? (GTAB[k] === 'vh' ? (k === 'vh.insp' ? 'insp' : 'lcc') : GTAB[k] === 'ut' ? 'lcc' : GTAB[k]) : k === 'reg' ? '-' : k;   /* a tab read with the rules from before */
function gClean(v) {
  if (!v || typeof v !== 'object') return null; const o = { a: {}, t: {} };
  for (const a of Object.keys(GT)) if (GLV.includes(v.a && v.a[a])) o.a[a] = v.a[a];
  for (const t of Object.keys(GTAB)) if (GLV.includes(v.t && v.t[t])) o.t[t] = v.t[t];
  const n = String(v.n || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40); if (n) o.n = n;
  if (typeof v.tp === 'string' && /^[a-z0-9]{1,16}$/.test(v.tp)) o.tp = v.tp;   /* the template it started from */
  if (v.lim) { o.lim = 1; o.pl = (Array.isArray(v.pl) ? v.pl : []).filter(g => typeof g === 'string' && GID.test(g)).slice(0, 500); }
  return o;
}
const gRole = gr => GL2R[gKey(gr, '-')];   /* the team role kept on the member for a person with a grid */
const areaK = (k, id) => k === 'anl' ? 'dr.an' : k === 'ets' || k === 'etu' ? 'dr.et' : k === 'avt' ? 'dr.avt' : k === 'wko' ? 'dr.ao' : k === 'enm' ? 'dr.en' : (k === 'cfg' && /^cfg(ettyp|life|avtyp|suppl|ennorm)$/.test(id || '')) ? 'drift' : k === 'dds' ? 'fo.ks' : k === 'kst' ? 'fo.kost' : (k === 'cfg' && id === 'cfgddmal') ? 'fo' : /^(lcc|lpf)$/.test(k) ? 'lcc' : k === 'bld' ? 'reg' : /^(insp|inf|iph)$/.test(k) || (k === 'cfg' && /^cfginsp(ns|places|phname)$/.test(id || '')) ? 'insp' : /^(meeting|note)$/.test(k) ? 'meet' : k === 'action' ? 'act' : /^(dcp|dcl|dcf|dce|file)$/.test(k) ? 'dc.doc' : k === 'upl' ? 'dc.files' : '-';
/* who made a record: kept as `cb` since 2026-12-02; an older record that was never changed since reads its only writer */
function madeBy(r) { return r ? r.cb || (r.v === 1 ? r.by : '') : ''; }
const PROLES = ['none'].concat(['read', 'edit', 'approve', 'admin']);
const MAXREC = 900000, MAXLOG = 2000, LOCKMS = 90000, MAXBATCH = 600;
const BINTOP = /^(meeting|action|insp|dcp|bld|lcc|wko)$/, BINSUB = /^(inf|iph|dcl|dcf|dce)$/, BINMAX = 35 * 864e5;   /* papirkurv (JP 2026-12-03 "yeah", built 2026-12-05): the last sealed copy of a deleted whole thing, and of what was deleted with it (bn = its id), is kept 30 days for admins to restore */
const TOMB = 30 * 864e5, DAY = 864e5;   /* a deleted record's small mark is kept 30 days, so a device that was away catches the delete (JP 2026-11-29: no history) */
const TTL = { '15m': 15 * 60e3, '1d': 864e5, '7d': 7 * 864e5 };
const FID = /^[a-f0-9]{20,32}$/, LID = /^[a-f0-9]{16}$/, MAXCHUNK = 1500000, MAXCHUNKS = 60, TEAMBYTES = 10e9, LINKBYTES = 1e9, LINKFILES = 300;

async function pubData(url, env) {
  const k = url.searchParams.get('k') || '', cache = caches.default;
  const hit = async (key, ttl, make) => { const ck = new Request('https://pub.cache/' + key); const c = await cache.match(ck); if (c) return c.json(); const v = await make(); if (v) await cache.put(ck, new Response(JSON.stringify(v), { headers: { 'content-type': 'application/json', 'cache-control': 'max-age=' + ttl } })); return v; };
  try {
    if (k === 'adr') {   /* Kartverket's open address API (official addresses in the matrikkel) */
      const q = String(url.searchParams.get('q') || '').slice(0, 80).trim(); if (q.length < 3) return json({ a: [] });
      const v = await hit('adr/' + encodeURIComponent(q.toLowerCase()), 86400, async () => { const r = await fetch('https://ws.geonorge.no/adresser/v1/sok?sok=' + encodeURIComponent(q) + '&treffPerSide=8&fuzzy=true', { headers: { accept: 'application/json' } }); if (!r.ok) return null; const j = await r.json();
        return { a: (j.adresser || []).map(a => ({ adr: a.adressetekst || '', post: [a.postnummer, a.poststed ? a.poststed.charAt(0) + a.poststed.slice(1).toLowerCase() : ''].filter(Boolean).join(' '), kom: a.kommunenavn ? a.kommunenavn.charAt(0) + a.kommunenavn.slice(1).toLowerCase() : '', knr: a.kommunenummer || '', gb: a.gardsnummer ? a.gardsnummer + '/' + (a.bruksnummer || 0) : '' })) }; });
      return json(v || { a: [] }); }
    if (k === 'kostra') {   /* KOSTRA (SSB table 12051): what the municipality's own buildings (formålsbygg) cost per m² a year – maintenance, running, of which cleaning and energy; the municipality and the whole country, the latest year (JP 2026-12-03 "I think Kostra is enough") */
      const kn = String(url.searchParams.get('knr') || ''); const rg = /^\d{4}$/.test(kn) ? kn : '';
      const v = await hit('kostra/' + (rg || 'EAK') + '/' + new Date().toISOString().slice(0, 7), 86400 * 7, async () => {
        const base = 'https://data.ssb.no/api/v0/no/table/12051', mr = await fetch(base, { headers: { accept: 'application/json' } }); if (!mr.ok) return null; const meta = await mr.json();
        const vars = meta.variables || [], reg = vars.find(x => (x.values || []).indexOf('EAK') >= 0), tid = vars.find(x => x.time || /^tid$/i.test(x.code)), con = vars.find(x => /contents/i.test(x.code));
        if (!reg || !tid || !con) return null;
        const C = ['KOSvedlikeholdpe0000', 'KOSdriftperkvm0000', 'KOSrenholdperkvm0000', 'KOSenergiperkvm0000'].filter(c => con.values.indexOf(c) >= 0), R = [rg && reg.values.indexOf(rg) >= 0 ? rg : '', 'EAK'].filter(Boolean);
        const yrs = tid.values.slice(-2), q = { query: [{ code: con.code, selection: { filter: 'item', values: C } }, { code: reg.code, selection: { filter: 'item', values: R } }, { code: tid.code, selection: { filter: 'item', values: yrs } }], response: { format: 'json-stat2' } };
        const dr = await fetch(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(q) }); if (!dr.ok) return null; const j = await dr.json();
        const ids = j.id, size = j.size, ix = (n, c) => { const x = j.dimension[n].category.index; return Array.isArray(x) ? x.indexOf(c) : x[c]; }, at = sel => { let o = 0; for (let i = 0; i < ids.length; i++) { const p = ix(ids[i], sel[ids[i]]); if (p == null || p < 0) return null; o += p * size.slice(i + 1).reduce((a, b) => a * b, 1); } const v = j.value[o]; return v == null ? null : +v; };
        const out = { yr: '', kom: rg && R[0] === rg ? rg : '', v: {} };
        for (const y of yrs.slice().reverse()) { const got = {}; let any = false; C.forEach(c => { const a = rg && R[0] === rg ? at({ [con.code]: c, [reg.code]: rg, [tid.code]: y }) : null, l = at({ [con.code]: c, [reg.code]: 'EAK', [tid.code]: y }); if (a != null || l != null) any = true; got[c] = { k: a, l: l }; }); if (any) { out.yr = y; out.v = got; break; } }
        return out.yr ? out : null; });
      return json(v || { error: 'none' }); }
    if (k === 'spot') {   /* the day-ahead price for a price area: the average of three days per month for the last 12 months (hvakosterstrommen.no, from ENTSO-E/Nord Pool) */
      const ar = String(url.searchParams.get('a') || ''); if (!/^NO[1-5]$/.test(ar)) return json({ error: 'bad area' }, 400);
      const v = await hit('spot2/' + ar + '/' + new Date().toISOString().slice(0, 10), 86400, async () => { const now = new Date(), ps = [];
        for (let i = 1; i <= 12; i++) for (const day of [3, 13, 23]) { const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, day)); const u = 'https://www.hvakosterstrommen.no/api/v1/prices/' + d.getUTCFullYear() + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0') + '_' + ar + '.json';   /* three days a month (36 days, under the 50 requests a Worker may make) – steadier than one (JP 2026-12-04) */
          ps.push(fetch(u).then(r => r.ok ? r.json() : []).then(a => a.length ? a.reduce((s, x) => s + (+x.NOK_per_kWh || 0), 0) / a.length : null).catch(() => null)); }
        const vals = (await Promise.all(ps)).filter(x => x != null); if (!vals.length) return null;
        return { a: ar, kr: Math.round(vals.reduce((s, x) => s + x, 0) / vals.length * 1000) / 1000, n: vals.length, at: now.toISOString().slice(0, 10) }; });
      return v ? json(v) : json({ error: 'not available' }, 502); }
    return json({ error: 'not found' }, 404);
  } catch (e) { return json({ error: 'not available' }, 502); }
}

function json(o, status = 200) {
  return new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    /* the DWG viewer's workers (LibreDWG compiled with Emscripten) need 'unsafe-eval' inside the worker – only for these files, never the app's pages (JP 2026-11-30) */
    if (url.pathname.startsWith('/dc/vendor/dwg/') && env.ASSETS) { const r = await env.ASSETS.fetch(request), h = new Headers(r.headers);
      h.set('Content-Security-Policy', "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval'; connect-src 'self' https://cdn.jsdelivr.net; font-src 'self' https://cdn.jsdelivr.net; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
      if (url.pathname.endsWith('.wasm')) h.set('content-type', 'application/wasm');
      return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }); }
    if (!url.pathname.startsWith('/api/')) return env.ASSETS ? env.ASSETS.fetch(request) : new Response('not found', { status: 404 });
    /* a contractor's upload link (jplundberg.com/upload/ → the /cmd Worker → here): no sign-in – the link itself is the permission,
       and what is uploaded is already encrypted with the link's key, which never reaches a server (it is in the #part of the link) */
    const up = url.pathname.match(/^\/api\/up\/(team|[a-z0-9]{12})\/([a-f0-9]{16})\/(info|list|chunk|done|needs|reply)$/);
    if (up) {
      if (up[1] !== 'team') { const ok = await (await env.TEAM.get(env.TEAM.idFromName('dir')).fetch(new Request('https://team/dir/has?id=' + up[1]))).json(); if (!ok.has) return json({ error: 'this link does not work' }, 404); }
      const body = request.method === 'GET' ? undefined : await request.text();
      if (body && body.length > 2200000) return json({ error: 'too big' }, 413);
      return env.TEAM.get(env.TEAM.idFromName(up[1])).fetch(new Request('https://team/up/' + up[2] + '/' + up[3], { method: request.method, headers: { 'content-type': 'application/json' }, body }));
    }
    if (url.pathname.startsWith('/api/up/')) return json({ error: 'not found' }, 404);
    /* Team's error lines for cmd's error list (2026-11-20, JP): only the /cmd Worker asks, over its service binding –
       a request from the internet always carries work.jplundberg.com, never the host 'internal' */
    if (url.pathname === '/api/errlog-internal') {
      if (url.hostname !== 'internal') return json({ error: 'not found' }, 404);
      return env.TEAM.get(env.TEAM.idFromName('dir')).fetch(new Request('https://team/dir/errlog', { method: request.method === 'DELETE' ? 'DELETE' : 'GET' }));
    }
    if (!env.TEAM_DOMAIN || !env.POLICY_AUD || !env.OWNER) return json({ error: 'worker not configured' }, 503);
    const check = await verifyAccess(request, env).catch(e => ({ ok: false, reason: 'error: ' + e.message }));
    if (!check.ok || !check.email) return json({ error: 'unauthorized', reason: check.reason || 'no email' }, 401);
    /* every request must come from the Team app itself: our own header (reads too – live audit 2026-11-29), and for writes (when the browser says) our own origin */
    if (request.headers.get('x-team') !== '1') return json({ error: 'bad request' }, 400);
    if (request.method !== 'GET') {
      const o = request.headers.get('origin');
      if (o && env.ORIGIN && o !== env.ORIGIN) return json({ error: 'bad origin' }, 403);
    }
    const email = check.email.toLowerCase(), owner = String(env.OWNER).trim().toLowerCase();
    const h = new Headers({ 'content-type': 'application/json', 'x-email': email, 'x-owner': owner });
    const xj = request.headers.get('x-join') || ''; if (/^[a-f0-9]{32}$/.test(xj)) h.set('x-join', xj);   /* an invite code: lets the invited see the team's name */
    /* more than one team: each team is its own Durable Object (its own members, invites, key and records).
       The first team keeps the name 'team'; a list of the others lives in the Durable Object 'dir'. */
    const dir = env.TEAM.get(env.TEAM.idFromName('dir'));
    if (url.pathname === '/api/teams') {
      if (request.method === 'POST') {
        if (email !== owner) return json({ error: 'only the owner can make a team' }, 403);
        return dir.fetch(new Request('https://team/dir/add', { method: 'POST', headers: h, body: '{}' }));
      }
      if (request.method !== 'GET') return json({ error: 'not found' }, 404);
      const ids = ['team'].concat((await (await dir.fetch(new Request('https://team/dir/list', { headers: h }))).json()).ids || []);
      const out = [];
      await Promise.all(ids.map(async (id, i) => {
        const r = await (await env.TEAM.get(env.TEAM.idFromName(id)).fetch(new Request('https://team/api/me', { headers: h }))).json().catch(() => ({}));
        const role = r.member ? r.member.role : r.pending ? 'pending' : '';
        if (role || (email === owner && (id !== 'team' || r.team))) out[i] = { id, name: r.team ? r.team.name : '', role, ready: !!r.team };
      }));
      return json({ teams: out.filter(Boolean), owner: email === owner });
    }
    /* open public data for the building register and the LCC (JP 2026-12-03 22:18–22:23): fetched here so the app's CSP stays 'self'; nothing of the team's is sent – only the text typed in the address field or a price area */
    if (url.pathname === '/api/pub' && request.method === 'GET') return pubData(url, env);
    if (url.pathname === '/api/myns' && /^(GET|PUT)$/.test(request.method)) return dir.fetch(new Request('https://team/dir/myns', { method: request.method, headers: h, body: request.method === 'PUT' ? await request.text() : undefined }));   /* your NS 3451 code names across your teams (JP 2026-12-07 #17) */
    if (url.pathname === '/api/myroles' && /^(GET|PUT)$/.test(request.method)) return dir.fetch(new Request('https://team/dir/myroles', { method: request.method, headers: h, body: request.method === 'PUT' ? await request.text() : undefined }));   /* your work roles across your teams (JP 2026-12-03) */
    /* Settings → Requests: everyone waiting to join, from every team where you are admin, in one list */
    if (url.pathname === '/api/requests' && request.method === 'GET') {
      const ids = ['team'].concat((await (await dir.fetch(new Request('https://team/dir/list', { headers: h }))).json()).ids || []);
      const out = [];
      await Promise.all(ids.map(async (id, i) => {
        const r = await (await env.TEAM.get(env.TEAM.idFromName(id)).fetch(new Request('https://team/api/reqs', { headers: h }))).json().catch(() => ({}));
        if (r && Array.isArray(r.requests) && r.keys) out[i] = { id, requests: r.requests, more: Array.isArray(r.more) ? r.more : [], epoch: r.epoch, keys: r.keys, priv: r.priv };
      }));
      return json({ teams: out.filter(Boolean) });
    }
    if (url.pathname === '/api/teams/delete' && request.method === 'POST') {   /* the owner deletes a team: everything in it is gone (asked twice in the app) */
      if (email !== owner) return json({ error: 'only the owner can delete a team' }, 403);
      const b = await request.json().catch(() => ({})), id = String(b.id || '');
      if (!TID.test(id)) return json({ error: 'bad team' }, 400);
      if (id !== 'team') { const ok = await (await dir.fetch(new Request('https://team/dir/has?id=' + id, { headers: h }))).json(); if (!ok.has) return json({ error: 'no such team' }, 404); }
      const r = await env.TEAM.get(env.TEAM.idFromName(id)).fetch(new Request('https://team/api/wipe', { method: 'POST', headers: h, body: JSON.stringify({ confirm: b.confirm }) }));
      if (!r.ok) return r;
      if (id !== 'team') await dir.fetch(new Request('https://team/dir/del?id=' + id, { method: 'POST', headers: h }));
      return json({ ok: true });
    }
    /* how often the e-mail code is asked (JP 2026-11-25 22:01, owner only): the Access app's own session and the account's
       login session together decide it, so both are set to the same length. Needs two secrets in the Cloudflare dashboard:
       CF_API_TOKEN (Access: Apps and Policies – Edit, Access: Organizations – Edit) and CF_ACCOUNT_ID. Never in the repo. */
    /* signing out of both: this address and the account's own login – otherwise Cloudflare signs the same e-mail straight back in
       and you can't try another (JP 2026-11-25 22:01) */
    if (url.pathname === '/api/signout') return json({ u: String(env.TEAM_DOMAIN).trim().replace(/\/+$/, '') + '/cdn-cgi/access/logout' });
    if (url.pathname === '/api/cflogin') {
      if (email !== owner) return json({ error: 'only the owner' }, 403);
      if (!env.CF_API_TOKEN || !env.CF_ACCOUNT_ID) return json({ set: false });
      try { return json(await accessCfg(env, url.hostname, request.method === 'PUT' ? await request.json().catch(() => ({})) : null)); }
      catch (e) { return json({ set: true, error: String(e && e.message || e).slice(0, 200) }, 502); }
    }
    /* the app's error lines (masked in the app and again here; never who it was) – kept in 'dir' for 21 days */
    if (url.pathname === '/api/errlog' && request.method === 'POST') {
      const eb = await request.text(); if (eb.length > 40000) return json({ error: 'too big' }, 413);
      /* someone not in the team (the sign-in and join screens) sends at most 10 lines a day, so nobody can push the real ones out (audit 2026-11-29) */
      const et = request.headers.get('x-tid') || 'team', eh = { 'content-type': 'application/json' };
      const em = TID.test(et) ? await (await env.TEAM.get(env.TEAM.idFromName(et)).fetch(new Request('https://team/api/me', { headers: h }))).json().catch(() => ({})) : {};
      if (!em || !em.member) eh['x-lim'] = (await sha('errlog|' + email)).slice(0, 24);
      return dir.fetch(new Request('https://team/dir/errlog', { method: 'POST', headers: eh, body: eb }));
    }
    const tid = request.headers.get('x-tid') || 'team';
    if (!TID.test(tid)) return json({ error: 'bad team' }, 400);
    if (tid !== 'team') { const ok = await (await dir.fetch(new Request('https://team/dir/has?id=' + tid, { headers: h }))).json(); if (!ok.has) return json({ error: 'no such team' }, 404); }
    const stub = env.TEAM.get(env.TEAM.idFromName(tid));
    h.set('x-tid', tid);   /* the team's own id – the shared building register checks which teams it serves (2026-12-03) */
    const body = request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.text();
    if (body && body.length > 4000000) return json({ error: 'too big' }, 413);
    return stub.fetch(new Request('https://team' + url.pathname + url.search, { method: request.method, headers: h, body }));
  }
};

/* ---------- Cloudflare Access: the login length (owner setting) ---------- */
const ACCESS_LEN = ['1h', '8h', '24h', '72h', '168h', '336h', '720h'];
async function accessCfg(env, host, put) {
  /* a pasted secret often brings a space, a line break or quotes along – "Invalid header value" (JP 2026-11-25 22:57) */
  const clean = v => String(v || '').trim().replace(/^["']|["']$/g, '').replace(/\s+/g, '');
  const tok = clean(env.CF_API_TOKEN), acct = clean(env.CF_ACCOUNT_ID);
  /* Cloudflare's newer tokens (cfut_…) have more than letters and digits: only refuse what can't be a token at all, and say why */
  if (/[^\x21-\x7e]/.test(tok)) throw new Error('CF_API_TOKEN has characters a token never has (hidden dots from a masked copy?) – copy it again');
  if (tok.length < 20) throw new Error('CF_API_TOKEN is too short (' + tok.length + ' characters) – copy the whole token');
  if (!/^[a-f0-9]{32}$/.test(acct)) throw new Error('CF_ACCOUNT_ID looks wrong – 32 letters and digits');
  const base = 'https://api.cloudflare.com/client/v4/accounts/' + acct + '/access/';
  const cf = async (path, opt) => { const r = await fetch(base + path, Object.assign({ headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' } }, opt || {}));
    const j = await r.json().catch(() => ({})); if (!r.ok || j.success === false) throw new Error((j.errors && j.errors[0] && j.errors[0].message) || ('Cloudflare ' + r.status)); return j.result; };
  const apps = await cf('apps?per_page=100'), app = (apps || []).filter(a => String(a.domain || '').replace(/\/.*$/, '') === host)[0];
  if (!app) throw new Error('no Access application for ' + host);
  if (put) {
    const d = String(put.d || ''); if (ACCESS_LEN.indexOf(d) < 0) throw new Error('bad length');
    /* the app first: its length is the one that decides for Team; then the organization's (the e-mail code itself) */
    const a2 = Object.assign({}, app, { session_duration: d }); ['id', 'aud', 'created_at', 'updated_at', 'uid'].forEach(k => delete a2[k]);
    if (Array.isArray(app.policies)) a2.policies = app.policies.map(p => ({ id: p.id, precedence: p.precedence }));
    await cf('apps/' + app.id, { method: 'PUT', body: JSON.stringify(a2) });
    /* sending the organization back as read refused it ("invalid_org_config", JP 2026-11-26 06:53): empty and read-only
       fields go, and if Cloudflare still says no, only the fields it needs plus the length are sent (nothing else is reset by PATCH-like keeping) */
    const org = await cf('organizations'), drop = o => { const x = {}; for (const k in o) { const v = o[k]; if (v === null || v === '' || /^(created_at|updated_at|id|uid)$/.test(k)) continue; if (v && typeof v === 'object' && !Array.isArray(v)) { const y = drop(v); if (Object.keys(y).length) x[k] = y; } else x[k] = v; } return x; };
    try { await cf('organizations', { method: 'PUT', body: JSON.stringify(Object.assign(drop(org), { session_duration: d })) }); }
    catch (e) {
      const keep = {}; ['name', 'auth_domain', 'is_ui_read_only', 'allow_authenticate_via_warp', 'auto_redirect_to_identity', 'login_design', 'custom_pages', 'warp_auth_session_duration', 'user_seat_expiration_inactive_time'].forEach(k => { if (org[k] !== undefined && org[k] !== null && org[k] !== '') keep[k] = org[k]; });
      try { await cf('organizations', { method: 'PUT', body: JSON.stringify(Object.assign(drop(keep), { session_duration: d })) }); }
      catch (e2) { return { set: true, ok: true, d: d, org: false, why: String(e2 && e2.message || e2) }; }
    }
    return { set: true, ok: true, d: d };
  }
  const org = await cf('organizations');
  /* a policy with its own length wins over the app's: say so, then the owner knows why a change doesn't show */
  const pol = (app.policies || []).some(p => p.session_duration && p.session_duration !== app.session_duration);
  return { set: true, app: app.session_duration || '24h', org: org.session_duration || '24h', pol: pol, choices: ACCESS_LEN };
}

/* ---------- the team's storage: one Durable Object, so every change is in order and never lost ---------- */
export class TeamStore {
  constructor(ctx, env) { this.ctx = ctx; this.s = ctx.storage; this.env = env; }

  /* ---------- file pieces (JP 2026-11-24: 10 GB per team, project files shared with the team) ----------
     Encrypted pieces live in R2 (binding FILES, bucket team-files) under this team's own prefix; a team's database holds at most 10 GB
     in all, so files can't stay there. Pieces from before are read from the database and moved over a few at a time (moveSome).
     Without the FILES binding everything works as before, in the database. */
  ckey(fid, n) { return 't/' + this.ctx.id.toString() + '/f/' + fid + '/' + n; }
  async cGet(fid, n) {
    if (this.env && this.env.FILES) { const o = await this.env.FILES.get(this.ckey(fid, n)); if (o) return await o.json(); }
    return (await this.s.get('f:' + fid + ':' + n)) || null;
  }
  async cPut(fid, n, v) {
    if (this.env && this.env.FILES) { await this.env.FILES.put(this.ckey(fid, n), JSON.stringify(v)); await this.s.delete('f:' + fid + ':' + n); }
    else await this.s.put('f:' + fid + ':' + n, v);
  }
  async cDel(fid, n) { if (this.env && this.env.FILES) await this.env.FILES.delete(this.ckey(fid, n)); await this.s.delete('f:' + fid + ':' + n); }
  async moveSome() {
    if (!this.env || !this.env.FILES || this.moving || (await this.s.get('fmoved'))) return; this.moving = true;
    try { const m = await this.s.list({ prefix: 'f:', limit: 20 }); if (!m.size) { await this.s.put('fmoved', Date.now()); return; }
      for (const [k, v] of m) { const q = k.split(':'); await this.env.FILES.put(this.ckey(q[1], q[2]), JSON.stringify(v)); await this.s.delete(k); } }
    catch (e) {} finally { this.moving = false; }
  }
  async wipeFiles() {
    if (!this.env || !this.env.FILES) return; const pre = 't/' + this.ctx.id.toString() + '/'; let cur;
    for (let i = 0; i < 2000; i++) { const l = await this.env.FILES.list({ prefix: pre, cursor: cur, limit: 1000 }); if (l.objects.length) await this.env.FILES.delete(l.objects.map(o => o.key)); if (!l.truncated) break; cur = l.cursor; }
  }
  /* a project's delivered file leaves the project: its pieces go too (only pieces of the team's own uploads – never an upload link's) */
  async delChunks(email, b) {
    const fid = String(b.fid || ''), n = Math.min(MAXCHUNKS, Math.max(0, b.n | 0)); if (!FID.test(fid)) return json({ error: 'bad file' }, 400);
    let used = (await this.s.get('fbytes')) || 0, gone = 0;
    for (let i = 0; i < n; i++) { const c = await this.cGet(fid, i); if (!c) continue; if (String(c.by || '').indexOf('link:') === 0) return json({ error: 'not yours' }, 403); used -= (c.ct || '').length; await this.cDel(fid, i); gone++; }
    if (gone && gone >= n) await this.s.delete('fg:' + fid);
    await this.s.put('fbytes', Math.max(0, used)); return json({ ok: true, gone });
  }

  async fetch(request) {
    const url = new URL(request.url), m = request.method, p = url.pathname.replace(/^\/api\//, '').replace(/\/+$/, '');
    if (url.pathname.startsWith('/reg/')) { try { return await this.regx(url.pathname.slice(5).replace(/\/+$/, ''), url, request); } catch (e) { return json({ error: 'server error' }, 500); } }   /* a shared building register's own store – only asked by a team's store, never from outside */
    if (url.pathname.startsWith('/dir/')) return this.dir(url.pathname.slice(5).replace(/\/+$/, ''), url, request);   /* only the Durable Object 'dir' is ever asked these – never from outside (/api//dir/… reached it before, 2026-12-03) */
    if (p.startsWith('/up/')) { try { return await this.upPublic(p.slice(4), m, request, url); } catch (e) { return json({ error: 'server error' }, 500); } }
    if (!this.noLog) { this.noLog = 1; if (!(await this.s.get('nolog'))) { await this.wipeLog(); await this.s.put('nolog', 1); } }   /* no change log any more – the old lines go once (JP 2026-11-24 22:57, asked and approved) */
    const email = request.headers.get('x-email') || '', owner = request.headers.get('x-owner') || '';
    let b = {};
    if (m !== 'GET' && m !== 'DELETE') { try { b = JSON.parse((await request.text()) || '{}') || {}; } catch (e) { return json({ error: 'bad json' }, 400); } }
    const team = await this.s.get('team');
    const me = await this.s.get('m:' + email);
    const rank = me ? ROLES.indexOf(me.role) : -1;
    const isAdmin = rank >= 3;
    try {
      if (p === 'me' && m === 'GET') return this.meInfo(email, owner, team, me, request.headers.get('x-join') || '');
      if (p === 'setup' && m === 'POST') return this.setup(email, owner, team, b);
      if (!team) return json({ error: 'no team yet' }, 404);
      if (p === 'join' && m === 'POST') return this.join(email, me, b);
      if (p === 'join' && m === 'DELETE') { await this.s.delete('q:' + email); return json({ ok: true }); }
      if (!me) return json({ error: 'not a member' }, 403);
      /* time-limited access (JP 2026-12-02 19:20–19:26): after the end they get nothing and change nothing – only ask for more time; their work stays */
      const expired = me.role !== 'admin' && me.until && Date.now() > me.until;
      if (p === 'more' && m === 'POST') return this.askMore(email, me, team, b);
      if (p === 'more' && m === 'DELETE') { await this.s.delete('x:' + email); return json({ ok: true }); }
      if (expired) return json({ error: 'expired', until: me.until }, 403);
      /* who waits to join, for Settings → Requests across all teams (JP 2026-11-26 00:00) – admins only, without marking you as seen */
      if (p === 'reqs' && m === 'GET') { const qs = [], more = []; if (isAdmin) { for (const [, v] of await this.s.list({ prefix: 'q:' })) qs.push({ email: v.email, name: v.name, pub: v.pub, at: v.at, role: v.role, set: v.set }); for (const [, v] of await this.s.list({ prefix: 'x:' })) more.push(v); } return json({ requests: qs, more, epoch: team.epoch, keys: isAdmin ? me.keys || {} : undefined, priv: isAdmin ? me.priv : undefined }); }
      await this.touch(me);
      if (p === 'priv' && m === 'POST') { if (!blob(b.priv)) return json({ error: 'bad key' }, 400); me.priv = b.priv; await this.s.put('m:' + email, me); return json({ ok: true }); }
      if (p === 'members' && m === 'GET') return this.members(isAdmin);
      const acc = await this.access();
      const elev = !!(acc.pp[email] && Object.values(acc.pp[email]).some(r => ROLES.indexOf(r) >= 1)) || (acc.tr[email] !== 'none' && AREAS.some(ar => ROLES.indexOf(this.wlv(acc, email, ar)) >= 1)) || !!(acc.gr && acc.gr[email] && Object.keys(GT).some(a => GLV.indexOf(gArea(acc.gr[email], a)) >= 2));   /* someone with a project of their own to work on, or a work role that lets them write (JP 2026-11-30) */
      if (p === 'access' && m === 'GET') return json(isAdmin ? acc : { m: acc.m, pp: { [email]: acc.pp[email] || {} }, tr: { [email]: acc.tr[email] || '' }, wr: acc.wr, lcc: acc.lcc, gr: acc.gr[email] ? { [email]: acc.gr[email] } : {}, gn: Object.assign(Object.fromEntries(Object.keys(acc.gr).map(e => [e, acc.gr[e].n || ''])), acc.an) });   /* gn: who works where, by template name */
      /* the shared building register (JP 2026-12-03 13:31, option 1): one register for several teams, encrypted with its own key (kept in each
         linked team as the record cfgregister); its records live in their own store 'reg:<rid>'. Linking a team takes an admin of that team who is
         admin in a team already linked; reading follows LCC (lccSees), writing the actions bld / delbld of the team you write from. */
      if (p.startsWith('reg/')) {
        const q = p.slice(4), acc = await this.access(), tid = request.headers.get('x-tid') || 'team', RID = /^[a-f0-9]{12}$/;
        const R = rid => this.env.TEAM.get(this.env.TEAM.idFromName('reg:' + rid)), rq = (rid, path, method, body) => R(rid).fetch(new Request('https://team/reg/' + path, { method: method || 'GET', headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })).then(r => r.json().then(j => ({ s: r.status, j })));
        if (q === 'new' && m === 'POST') { if (!isAdmin) return json({ error: 'admins only' }, 403); if (acc.reg) return json({ error: 'already shared', rid: acc.reg }, 409);
          const rid = hex(crypto.getRandomValues(new Uint8Array(6))), r = await rq(rid, 'init', 'POST', { tid }); if (r.s !== 200) return json(r.j, r.s);
          const a = (await this.s.get('acc')) || {}; a.reg = rid; await this.s.put('acc', a); return json({ ok: true, rid }); }
        if (q === 'link' && m === 'POST') { if (!isAdmin) return json({ error: 'admins only' }, 403); const rid = String(b.rid || ''); if (!RID.test(rid)) return json({ error: 'bad register' }, 400);
          if (acc.reg && acc.reg !== rid) return json({ error: 'linked to another register', rid: acc.reg }, 409);
          const ts = (await rq(rid, 'teams')).j.teams || []; if (!ts.length) return json({ error: 'no such register' }, 404);
          let ok = false; for (const t of ts) { if (t === tid) { ok = true; break; } const r = await this.env.TEAM.get(this.env.TEAM.idFromName(t)).fetch(new Request('https://team/api/me', { headers: { 'x-email': email, 'x-owner': owner } })).then(x => x.json()).catch(() => ({})); if (r && r.member && r.member.role === 'admin') { ok = true; break; } }
          if (!ok) return json({ error: 'you must be admin in a team that already shares it' }, 403);
          await rq(rid, 'add', 'POST', { tid }); const a = (await this.s.get('acc')) || {}; a.reg = rid; await this.s.put('acc', a); return json({ ok: true, rid }); }
        if (!acc.reg) return json({ error: 'not shared' }, 404);
        if (q === 'unlink' && m === 'POST') { if (!isAdmin) return json({ error: 'admins only' }, 403); await rq(acc.reg, 'rm', 'POST', { tid }); const a = (await this.s.get('acc')) || {}; a.reg = ''; await this.s.put('acc', a); return json({ ok: true }); }
        if (!this.regSees(me, acc)) return json({ error: 'admins only' }, 403);
        if (q === 'teams' && m === 'GET') { const r = await rq(acc.reg, 'teams'); return json({ teams: r.j.teams || [], rid: acc.reg }); }
        if (q === 'recs' && m === 'GET') { const r = await rq(acc.reg, 'recs?tid=' + tid + '&since=' + (+url.searchParams.get('since') || 0)); return json(r.j, r.s); }
        if (q === 'rec' && m === 'PUT') { const isL = b.k === 'lcc', act = isL ? (b.del ? 'dellcc' : 'lcc') : b.del ? 'delbld' : 'bld', role = this.roleIn(me, acc, '', isL ? 'lcc' : act === 'delbld' && acc.gr[email] ? 'fo.reg' : 'reg');   /* an LCC follows its building into the register (JP 2026-12-03 14:32) */
          if (role === 'none' || ROLES.indexOf(role) < ROLES.indexOf(acc.m[act] || ACTS[act])) return json({ error: 'your role does not allow this' }, 403);
          const r = await rq(acc.reg, 'rec', 'PUT', { tid, by: email, rec: { id: b.id, k: b.k, v: b.v, iv: b.iv, ct: b.ct, del: !!b.del } }); return json(r.j, r.s); }
        return json({ error: 'not found' }, 404);
      }
      if (p === 'lccopen' && m === 'POST') { if (!isAdmin) return json({ error: 'admins only' }, 403); const a = (await this.s.get('acc')) || {}; a.lcc = b.open ? 'open' : 'admin'; await this.s.put('acc', a); return json({ ok: true, lcc: a.lcc }); }   /* LCC and Settings → Bygg for everyone, or admins only (JP 2026-12-03) */   /* everyone sees who works where (JP 17:53) */
      if (p === 'access' && m === 'POST') { if (!isAdmin) return json({ error: 'admins only' }, 403); return this.setAccess(email, b); }
      /* older Documentation records get their project's group id once (an admin's device knows it; the Worker can't read them) */
      if (p === 'gtag' && m === 'POST') { if (!isAdmin) return json({ error: 'admins only' }, 403); let n = 0; for (const id of Object.keys(b.g || {}).slice(0, 20000)) { const g = b.g[id]; if (!ID.test(id) || typeof g !== 'string' || !GID.test(g)) continue; const r = await this.s.get('r:' + id); if (r && !r.g && /^(dcp|dcl|dcf|dce|file|upl)$/.test(r.k)) { r.g = g; await this.s.put('r:' + id, r); n++; if (r.k === 'upl') { const l = await this.s.get('u:' + id.slice(2)); for (const fid of (l && l.files) || []) if (!(await this.s.get('fg:' + fid))) await this.s.put('fg:' + fid, g); } } } for (const fid of Object.keys(b.f || {}).slice(0, 20000)) { const g = b.f[fid]; if (!FID.test(fid) || typeof g !== 'string' || !GID.test(g) || (await this.s.get('fg:' + fid))) continue; await this.s.put('fg:' + fid, g); n++; } return json({ ok: true, n }); }
      if (p === 'recs' && m === 'GET') { this.ctx.waitUntil(this.daily()); this.ctx.waitUntil(this.limitWarn(team)); return this.recs(url, team, email, me, acc); }
      if (p === 'tidy') { if (!owner || email !== owner) return json({ error: 'only the owner' }, 403); return this.tidy(m, m === 'GET' ? { cur: url.searchParams.get('cur') || '' } : b); }
      if (p === 'rec' && m === 'PUT') { if (rank < 1 && b.k !== 'clk' && b.k !== 'mine' && b.k !== 'lrn' && b.k !== 'here' && !elev) return json({ error: 'read only' }, 403); return this.putRec(email, me, team, b, acc); }
      if (p === 'batch' && m === 'PUT') { if (rank < 1 && !elev) return json({ error: 'read only' }, 403); return this.batch(email, me, team, b, acc); }
      if (p === 'lock' && m === 'POST') { if (rank < 1) return json({ error: 'read only' }, 403); return this.lock(email, b); }
      if (p === 'log' && m === 'GET') return this.logList(url);
      if (p === 'fchunk' && m === 'GET') return this.getChunk(url, me, acc);
      if (p === 'fchunk' && m === 'PUT') { if (rank < 1 && !elev) return json({ error: 'read only' }, 403); return this.putChunk(email, b, me, acc); }
      if (p === 'fdel' && m === 'POST') { if (rank < 1) return json({ error: 'read only' }, 403); return this.delChunks(email, b); }
      if (p === 'push' && m === 'GET') return json({ key: (await this.vapid()).pub });
      if (p === 'push' && m === 'POST') return this.pushSub(email, b);
      /* reminders for ettersyn and agreements (2026-12-05): the app sends only an id and a time per reminder – never what it is about;
         an alarm sends "n checks due soon" on the day to those who see Drift and have pushes on */
      if (p === 'remind' && m === 'PUT') { if (ROLES.indexOf(this.roleIn(me, acc, '', 'drift')) < ROLES.indexOf(acc.m.drift || ACTS.drift)) return json({ error: 'your role does not allow this' }, 403); return this.remindSet(b); }
      /* upload links follow their project's access (audit 2026-11-29): someone with no access to the project never sees or changes its link */
      if (/^(uploads|uprm|upkept|upneeds|uplink|upao)$/.test(p)) {
        const lid = String(m === 'GET' || m === 'DELETE' ? url.searchParams.get('lid') || '' : b.lid || '');
        const lg = p === 'uplink' && m === 'POST' ? (typeof b.g === 'string' && GID.test(b.g) ? b.g : '') : await this.linkG(lid);
        let ar; if (p === 'uplink' && m === 'POST') ar = b.wo ? 'drift' : undefined; else if (LID.test(lid)) { const l0 = await this.s.get('u:' + lid); if (l0 && l0.wo) ar = 'drift'; }   /* a work order's link follows Drift, not Documentation (2026-12-06) */
        const lr = this.roleIn(me, acc, lg, ar);
        if (lr === 'none') return json({ error: 'not found' }, 404);
        if (!(p === 'uploads' && m === 'GET') && ROLES.indexOf(lr) < 1) return json({ error: 'read only' }, 403);
        b.__g = lg;
      }
      if (p === 'uploads' && m === 'GET') return this.uploads(url);
      /* remove what came in on a link (testing, or junk): a file already kept in the shared files is only taken off the list */
      if (p === 'uprm' && m === 'POST') return this.upRemove(email, b);
      /* the change log can be emptied by an admin (JP, while testing) – one line says who did it */
      if (p === 'log' && m === 'DELETE') { if (rank < 3) return json({ error: 'admins only' }, 403); return this.logReset(email); }
      if (p === 'upkept' && m === 'POST') { const lid = String(b.lid || ''), fids = Array.isArray(b.fids) ? b.fids.slice(0, 300) : []; if (!LID.test(lid)) return json({ error: 'bad link' }, 400); for (const fid of fids) { if (!FID.test(String(fid))) continue; const k = 'uf:' + lid + ':' + fid, f = await this.s.get(k); if (f && !f.kept) { f.kept = Date.now(); await this.s.put(k, f); const gg = b.__g || (typeof b.g === 'string' && GID.test(b.g) && ROLES.indexOf(this.roleIn(me, acc, b.g)) >= 1 ? b.g : ''); if (gg && !(await this.s.get('fg:' + fid))) await this.s.put('fg:' + fid, gg); } } return json({ ok: true }); }   /* a work order's files kept in a project belong to that project (2026-12-06) */   /* a kept file belongs to the link's project at once (S6) */
      if (p === 'uplink' && m === 'POST') return this.upLink(email, b);
      /* the contractor's live list: the app sends the project's missing documents, already encrypted with the link's key */
      if (p === 'upneeds' && m === 'POST') {
        const lid = String(b.lid || ''); if (!LID.test(lid) || !blob(b) || b.ct.length > 160000) return json({ error: 'bad list' }, 400);
        const l = await this.s.get('u:' + lid); if (!l) return json({ error: 'no such link' }, 404);
        l.needs = { iv: b.iv, ct: b.ct }; l.needsAt = Date.now(); await this.s.put('u:' + lid, l);
        return json({ ok: true, at: l.needsAt });
      }
      /* a work order on a link (JP 2026-12-06): what the contractor sees, sealed by the app with the link's key */
      if (p === 'upao' && m === 'POST') {
        const lid = String(b.lid || ''); if (!LID.test(lid) || !blob(b) || b.ct.length > 60000) return json({ error: 'bad order' }, 400);
        const l = await this.s.get('u:' + lid); if (!l) return json({ error: 'no such link' }, 404);
        l.ao = { iv: b.iv, ct: b.ct }; l.aoAt = Date.now(); await this.s.put('u:' + lid, l);
        return json({ ok: true, at: l.aoAt });
      }
      if (p === 'uplink' && m === 'DELETE') { const lid = url.searchParams.get('lid') || ''; if (!LID.test(lid)) return json({ error: 'bad link' }, 400); const l = await this.s.get('u:' + lid); if (l) { l.exp = Math.min(l.exp, Date.now()); l.off = 1; await this.s.put('u:' + lid, l); await this.log(email, 'uplink-off', {}); } return json({ ok: true }); }
      if (!isAdmin) return json({ error: 'admins only' }, 403);
      if (p === 'invites' && m === 'POST') return this.invite(email, b);
      if (p === 'invites' && m === 'GET') return this.invites();
      if (p === 'invites' && m === 'DELETE') { const id = url.searchParams.get('id') || ''; if (!/^[a-f0-9]{16}$/.test(id)) return json({ error: 'bad id' }, 400); for (const [k, v] of await this.s.list({ prefix: 'i:' })) if (k.slice(2, 18) === id) await this.s.delete(k); return json({ ok: true }); }
      if (p === 'approve' && m === 'POST') return this.approve(email, team, b);
      if (p === 'until' && m === 'POST') return this.setUntil(email, b);
      if (p === 'bin') { if (me.role !== 'admin') return json({ error: 'admins only' }, 403); return this.bin(email, m, b); }
      if (p === 'rename' && m === 'POST') { const nm = str(b.name, 60); if (!nm) return json({ error: 'a name is needed' }, 400); const old = team.name; team.name = nm; await this.s.put('team', team); await this.log(email, 'rename', { name: nm, from: old }); return json({ ok: true }); }
      if (p === 'wipe' && m === 'POST') { if (!owner || email !== owner) return json({ error: 'only the owner can delete a team' }, 403); if (typeof b.confirm !== 'string' || b.confirm.trim() !== team.name) return json({ error: 'type the team name to delete it' }, 409); await this.wipeFiles(); await this.s.deleteAll(); return json({ ok: true }); }
      if (p === 'decline' && m === 'POST') { const q = await this.s.get('q:' + low(b.email)); if (!q) return json({ error: 'no request' }, 404); await this.s.delete('q:' + q.email); await this.log(email, 'decline', { who: q.email, name: q.name }); return json({ ok: true }); }
      if (p === 'role' && m === 'POST') return this.setRole(email, owner, b);
      if (p === 'remove' && m === 'POST') return this.remove(email, owner, team, b);
      return json({ error: 'not found' }, 404);
    } catch (e) { return json({ error: 'server error' }, 500); }
  }

  /* the list of teams besides the first: ids only (each team keeps its own name) */
  async dir(p, url, request) {
    if (p === 'errlog') return this.errlog(request);
    const ids = (await this.s.get('ids')) || [];
    if (p === 'list') return json({ ids });
    if (p === 'has') return json({ has: ids.includes(url.searchParams.get('id')) });
    if (p === 'del') { await this.s.put('ids', ids.filter(function (x) { return x !== url.searchParams.get('id'); })); return json({ ok: true }); }
    if (p === 'vapid') return json(await makeVapid(this.s));
    if (p === 'myroles') return this.myRoles(request);
    if (p === 'myns') return this.myNs(request);
    if (p === 'add') { if (ids.length >= 50) return json({ error: 'too many teams' }, 409); const id = hex(crypto.getRandomValues(new Uint8Array(6))); ids.push(id); await this.s.put('ids', ids); return json({ id }); }
    return json({ error: 'not found' }, 404);
  }

  /* a shared building register's store (DO 'reg:<rid>'): which teams it serves, and its records – ciphertext with the register's key,
     ids, versions, times and who; the same no-history rule as a team (a deleted one keeps only its mark) */
  async regx(p, url, request) {
    const m = request.method, ts = (await this.s.get('teams')) || [];
    let b = {}; if (m !== 'GET') { try { b = JSON.parse((await request.text()) || '{}') || {}; } catch (e) { return json({ error: 'bad json' }, 400); } }
    const tid = String(b.tid || url.searchParams.get('tid') || '');
    if (p === 'teams') return json({ teams: ts });
    if (!TID.test(tid)) return json({ error: 'bad team' }, 400);
    if (p === 'init' && m === 'POST') { if (ts.length) return json({ error: 'taken' }, 409); await this.s.put('teams', [tid]); return json({ ok: true }); }
    if (p === 'add' && m === 'POST') { if (!ts.includes(tid)) { ts.push(tid); await this.s.put('teams', ts.slice(0, 50)); } return json({ ok: true, teams: ts }); }
    if (p === 'rm' && m === 'POST') { await this.s.put('teams', ts.filter(x => x !== tid)); return json({ ok: true }); }
    if (!ts.includes(tid)) return json({ error: 'not linked' }, 403);
    if (p === 'recs' && m === 'GET') { const since = +url.searchParams.get('since') || 0, out = []; for (const [, v] of await this.s.list({ prefix: 'r:' })) if ((v.seq || 0) > since) out.push(v); return json({ recs: out, seq: (await this.s.get('seq')) || 0 }); }
    if (p === 'rec' && m === 'PUT') { const r = b.rec || {}, by = String(b.by || '').slice(0, 200);
      if (!ID.test(String(r.id || '')) || !/^(bld|lcc)$/.test(r.k)) return json({ error: 'bad record' }, 400);
      if (!r.del && (typeof r.iv !== 'string' || typeof r.ct !== 'string' || r.ct.length > 200000)) return json({ error: 'bad record' }, 400);
      const cur = await this.s.get('r:' + r.id), cv = cur ? cur.v : 0; if ((+r.v || 0) !== cv) return json({ error: 'changed meanwhile', v: cv }, 409);
      const seq = ((await this.s.get('seq')) || 0) + 1, t = Date.now(), cb = cur ? (cur.cb || cur.by) : by;
      const nr = r.del ? { id: r.id, k: r.k, v: cv + 1, t, by, seq, del: 1, cb } : { id: r.id, k: r.k, v: cv + 1, t, by, seq, iv: r.iv, ct: r.ct, cb };
      await this.s.put('seq', seq); await this.s.put('r:' + r.id, nr); return json({ ok: true, v: nr.v, t, seq }); }
    return json({ error: 'not found' }, 404);
  }

  /* your own work roles, across every team (JP 2026-12-03 12:29 "the roles does not go through every team"): names and a level per area, like a team's
     work roles – kept under a sum of your e-mail; each team still decides who gets which role and keeps its own copy */
  async myRoles(request) {
    const email = String(request.headers.get('x-email') || '').toLowerCase(); if (!email) return json({ error: 'who?' }, 401);
    const k = 'wr:' + (await sha('myroles|' + email)).slice(0, 32);
    if (request.method === 'GET') return json({ r: (await this.s.get(k)) || [] });
    if (request.method !== 'PUT') return json({ error: 'method not allowed' }, 405);
    let b = {}; try { b = JSON.parse((await request.text()) || '{}') || {}; } catch (e) { return json({ error: 'bad json' }, 400); }
    const nm = n => String(n || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40), out = [];
    for (const r of (Array.isArray(b.r) ? b.r : []).slice(0, 40)) { const n = nm(r && r.n); if (!n || out.some(x => x.n.toLowerCase() === n.toLowerCase())) continue; const lv = {}; for (const ar of AREAS) if (r.lv && WLVN.includes(r.lv[ar])) lv[ar] = r.lv[ar]; out.push({ n, lv }); }
    if (out.length) await this.s.put(k, out); else await this.s.delete(k);
    return json({ r: out });
  }

  /* your NS 3451 code names, across every team (JP 2026-12-07 16:41 "why do I have to import it?"): the list you imported from your own copy of the
     standard, kept under a sum of your e-mail so a team where you are admin can take it in with one tap – codes and names only */
  async myNs(request) {
    const email = String(request.headers.get('x-email') || '').toLowerCase(); if (!email) return json({ error: 'who?' }, 401);
    const k = 'ns:' + (await sha('myns|' + email)).slice(0, 32);
    if (request.method === 'GET') return json({ m: (await this.s.get(k)) || {} });
    let b = {}; try { b = JSON.parse((await request.text()) || '{}') || {}; } catch (e) { return json({ error: 'bad json' }, 400); }
    const out = {}; let n = 0;
    for (const [c, v] of Object.entries(b.m && typeof b.m === 'object' ? b.m : {})) { if (n >= 3000 || !/^\d{2,4}$/.test(c)) continue; const nm = String(v || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 100); if (nm) { out[c] = nm; n++; } }
    if (JSON.stringify(out).length > 120000) return json({ error: 'too big' }, 413);
    if (n) await this.s.put(k, out); else await this.s.delete(k);
    return json({ n });
  }

  /* error lines from the app, like cmd's: kind, masked message and place, the view, the version, the device type, a count */
  async errlog(request) {
    const cut = Date.now() - 21 * 864e5, m = request.method;
    const l = ((await this.s.get('errlog')) || []).filter(x => x && x.t > cut);
    if (m === 'GET') return json({ list: l });
    if (m === 'DELETE') { await this.s.delete('errlog'); return json({ ok: true }); }
    if (m !== 'POST') return json({ error: 'method not allowed' }, 405);
    let b = {}; try { b = JSON.parse((await request.text()) || '{}') || {}; } catch (e) { return json({ error: 'bad json' }, 400); }
    const mask = x => String(x == null ? '' : x).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '@').replace(/\d/g, '#').replace(/\s+/g, ' ').trim();
    const dev = [b.os, b.br, b.w ? b.w + 'px' : ''].map(x => String(x || '').replace(/[^\w ()]/g, '').slice(0, 24)).filter(Boolean).join(' ').slice(0, 60) || '?';
    let n = 0, cap = 40;
    const lim = request.headers.get('x-lim'), lk = lim && /^[a-f0-9]{24}$/.test(lim) ? 'elim:' + lim + ':' + Math.floor(Date.now() / 864e5) : '';
    if (lk) { const used = (await this.s.get(lk)) || 0; cap = Math.max(0, 10 - used); }
    (Array.isArray(b.errs) ? b.errs : []).slice(0, cap).forEach(e => {
      if (!e || !e.m) return;
      const x = { k: String(e.k || 'js').replace(/[^\w-]/g, '').slice(0, 12), m: mask(e.m).slice(0, 200), a: mask(e.a).slice(0, 80), p: String(e.p || '').replace(/[^\w#=-]/g, '').slice(0, 24), v: String(e.v || '').replace(/[^\w.-]/g, '').slice(0, 16), d: dev, n: Math.max(1, Math.min(9999, +e.n || 1)), t: Math.min(Date.now(), +e.t || Date.now()) };
      const hit = l.find(y => y.k === x.k && y.m === x.m && y.a === x.a && y.p === x.p && y.v === x.v && y.d === x.d);
      if (hit) { hit.n = Math.max(hit.n, x.n); hit.t = Math.max(hit.t, x.t); } else l.push(x);
      n++;
    });
    if (lk && n) { await this.s.put(lk, ((await this.s.get(lk)) || 0) + n); for (const k of (await this.s.list({ prefix: 'elim:' })).keys()) if (+k.split(':')[2] < Math.floor(Date.now() / 864e5) - 1) await this.s.delete(k); }
    l.sort((a, b2) => a.t - b2.t); await this.s.put('errlog', l.slice(-300));
    return json({ ok: true, n });
  }

  async touch(me) { const now = Date.now(); if (!me.seen || now - me.seen > 300e3) { me.seen = now; await this.s.put('m:' + me.email, me); } }

  async meInfo(email, owner, team, me, join) {
    const out = { email, isOwner: !!owner && email === owner, team: team ? { name: team.name, epoch: team.epoch } : null };
    if (me) { await this.touch(me); out.member = { name: me.name, role: me.role, pub: me.pub, priv: me.priv, keys: me.keys }; if (me.until && me.role !== 'admin') { out.member.until = me.until; out.member.joined = me.joined || 0; const x = await this.s.get('x:' + email); if (x) out.member.ask = { ask: x.ask, d: x.d, at: x.at }; if (me.xd) out.member.xd = me.xd; } }
    else if (team) { const q = await this.s.get('q:' + email); if (q) out.pending = { name: q.name, at: q.at, pub: q.pub, priv: q.priv }; }
    /* someone who isn't in the team, isn't waiting and has no live invite doesn't learn its name (JP 2026-11-25 23:14) */
    if (team && !me && !out.pending && !out.isOwner) {
      let ok = false; if (/^[a-f0-9]{32}$/.test(join)) { const inv = await this.s.get('i:' + await sha(join)); ok = !!inv && inv.exp >= Date.now(); }
      if (!ok) out.team = { name: '', epoch: team.epoch };
    }
    return json(out);
  }

  /* the owner (OWNER in the dashboard) makes the team once, from their own device */
  async setup(email, owner, team, b) {
    if (team) return json({ error: 'the team exists' }, 409);
    if (!owner || email !== owner) return json({ error: 'only the owner can set up the team' }, 403);
    const name = str(b.name, 60), mn = str(b.me && b.me.name, 60);
    if (!name || !mn || !jwk(b.me.pub) || !blob(b.me.priv) || !blob(b.me.wrap)) return json({ error: 'missing parts' }, 400);
    await this.s.put('team', { name, epoch: 1, created: Date.now() });
    await this.s.put('m:' + email, { email, name: mn, role: 'admin', pub: b.me.pub, priv: b.me.priv, keys: { 1: b.me.wrap }, joined: Date.now(), seen: Date.now() });
    await this.log(email, 'setup', {});
    return json({ ok: true });
  }

  /* an invite: a random code that works once and runs out; only its hash is kept */
  async invite(email, b) {
    const role = ROLES.includes(b.role) && b.role !== 'admin' ? b.role : 'edit';
    const ttl = TTL[b.ttl] || TTL['15m'];
    const code = hex(crypto.getRandomValues(new Uint8Array(16)));
    const h = await sha(code), now = Date.now();
    for (const [k, v] of await this.s.list({ prefix: 'i:' })) if (v.exp < now) await this.s.delete(k);
    const set = this.cleanSet(b.set, role);
    await this.s.put('i:' + h, Object.assign({ by: email, at: now, exp: now + ttl, role, label: str(b.label, 60) }, set ? { set } : {}));
    await this.log(email, 'invite', { role });
    return json({ code, exp: now + ttl, role });
  }
  /* what an invite sets beside the access role: a work role (an id from the team's list, or the person's own {n, lv}), "only their projects" and a level per project group – ids and levels only, never a project's name */
  cleanSet(v, role) {
    if (!v || typeof v !== 'object' || role === 'admin') return null;
    const out = {}, nm = n => String(n || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40);
    if (typeof v.wr === 'string' && /^[a-z0-9]{1,16}$/.test(v.wr)) out.wr = v.wr;
    else if (v.wr && typeof v.wr === 'object') { const lv = {}; for (const ar of AREAS) if (WLVN.includes(v.wr.lv && v.wr.lv[ar])) lv[ar] = v.wr.lv[ar]; if (Object.keys(lv).length) out.wr = { n: nm(v.wr.n) || 'Egen', lv }; }
    if (v.tr === 'none') out.tr = 'none';
    if (v.gr) { const g = gClean(v.gr); if (g) out.gr = g; }   /* the grid the invite chose (JP 2026-12-07) */
    if (DUR[v.ul]) out.ul = v.ul; else if (typeof v.ud === 'number' && v.ud > Date.now() && v.ud < Date.now() + 3 * 365 * 864e5) out.ud = v.ud;   /* how long they may stay: a length from approval, or a date */
    const pp = {}; let n = 0; for (const g of Object.keys(v.pp || {})) if (GID.test(g) && ['read', 'edit', 'approve'].includes(v.pp[g]) && ++n <= 500) pp[g] = v.pp[g];
    if (n) out.pp = pp;
    return Object.keys(out).length ? out : null;
  }
  async invites() {
    const now = Date.now(), out = [];
    for (const [k, v] of await this.s.list({ prefix: 'i:' })) { if (v.exp < now) { await this.s.delete(k); continue; } out.push({ id: k.slice(2, 18), exp: v.exp, role: v.role, label: v.label || '', by: v.by, set: v.set }); }
    return json({ invites: out });
  }

  /* someone opens an invite and signs in: their request waits for an admin; the code is used up */
  async join(email, me, b) {
    if (me) return json({ error: 'already a member' }, 409);
    if (typeof b.code !== 'string' || !/^[a-f0-9]{32}$/.test(b.code)) return json({ error: 'bad invite' }, 400);
    const k = 'i:' + await sha(b.code), inv = await this.s.get(k);
    if (!inv || inv.exp < Date.now()) { if (inv) await this.s.delete(k); return json({ error: 'this invite has run out or was used' }, 410); }
    const name = str(b.name, 60);
    if (!name || !jwk(b.pub) || !blob(b.priv)) return json({ error: 'missing parts' }, 400);
    await this.s.delete(k);
    await this.s.put('q:' + email, Object.assign({ email, name, pub: b.pub, priv: b.priv, at: Date.now(), role: inv.role, by: inv.by }, inv.set ? { set: inv.set } : {}));
    await this.log(email, 'request', {});
    return json({ ok: true });
  }

  async members(isAdmin) {
    const ms = [], qs = [];
    const xs = {}; if (isAdmin) for (const [, v] of await this.s.list({ prefix: 'x:' })) xs[v.email] = v;
    for (const [, v] of await this.s.list({ prefix: 'm:' })) ms.push({ email: v.email, name: v.name, role: v.role, seen: v.seen || 0, joined: v.joined || 0, pub: isAdmin ? v.pub : undefined, epochs: isAdmin ? Object.keys(v.keys || {}).map(Number) : undefined, until: isAdmin && v.role !== 'admin' ? v.until || 0 : undefined, ask: isAdmin && xs[v.email] ? { ask: xs[v.email].ask, d: xs[v.email].d, at: xs[v.email].at } : undefined });
    if (isAdmin) for (const [, v] of await this.s.list({ prefix: 'q:' })) qs.push({ email: v.email, name: v.name, pub: v.pub, at: v.at, role: v.role, set: v.set });
    return json({ members: ms, requests: isAdmin ? qs : undefined });
  }

  /* approve: the admin's device sends the team key(s), each wrapped for the new member's public key */
  async approve(email, team, b) {
    const q = await this.s.get('q:' + low(b.email));
    if (!q) return json({ error: 'no request' }, 404);
    let role = ROLES.includes(b.role) ? b.role : q.role || 'edit';
    const keys = b.keys && typeof b.keys === 'object' ? b.keys : null;
    if (!keys || !blob(keys[team.epoch])) return json({ error: 'the team key for this member is missing' }, 400);
    for (const e of Object.keys(keys)) if (!/^\d{1,4}$/.test(e) || +e > team.epoch || !blob(keys[e])) return json({ error: 'bad key' }, 400);
    await this.s.delete('q:' + q.email);
    const set0 = b.set !== undefined ? this.cleanSet(b.set, role) : q.set; if (set0 && set0.gr && role !== 'admin') role = gRole(set0.gr);   /* a grid decides the team role */
    const until = role === 'admin' || !set0 ? 0 : set0.ud || (DUR[set0.ul] ? Date.now() + DUR[set0.ul] : 0);
    await this.s.put('m:' + q.email, Object.assign({ email: q.email, name: q.name, role, pub: q.pub, priv: q.priv, keys, joined: Date.now(), seen: 0 }, until ? { until } : {}));
    { const set = set0; if (set && role !== 'admin') {   /* what the invite chose (or the approver changed): work role, menu, projects (JP 2026-12-02 12:15) */
      const ac = (await this.s.get('acc')) || {}; ac.pp = ac.pp || {}; ac.tr = ac.tr || {}; ac.wr = ac.wr || { r: [], p: {} }; ac.wr.r = ac.wr.r || []; ac.wr.p = ac.wr.p || {};
      if (typeof set.wr === 'string' && ac.wr.r.some(x => x.id === set.wr)) ac.wr.p[q.email] = set.wr; else if (set.wr && typeof set.wr === 'object') ac.wr.p[q.email] = set.wr;
      if (set.tr === 'none') ac.tr[q.email] = 'none';
      if (set.gr) { ac.gr = ac.gr || {}; ac.gr[q.email] = set.gr; delete ac.tr[q.email]; delete ac.wr.p[q.email]; }
      if (set.pp && Object.keys(set.pp).length) ac.pp[q.email] = set.pp;
      await this.s.put('acc', ac);
    } }
    await this.log(email, 'approve', { who: q.email, name: q.name, role });
    return json({ ok: true });
  }

  async setRole(email, owner, b) {
    const t = await this.s.get('m:' + low(b.email));
    if (!t) return json({ error: 'no such member' }, 404);
    if (!ROLES.includes(b.role)) return json({ error: 'bad role' }, 400);
    if (t.email === owner && b.role !== 'admin') return json({ error: 'the owner stays admin' }, 409);
    if (t.role === 'admin' && b.role !== 'admin' && (await this.admins()) < 2) return json({ error: 'the team needs an admin' }, 409);
    t.role = b.role; if (t.role === 'admin') { delete t.until; await this.s.delete('x:' + t.email); } await this.s.put('m:' + t.email, t);
    await this.log(email, 'role', { who: t.email, name: t.name, role: b.role });
    return json({ ok: true });
  }
  /* someone asks for more time (themselves, also after the end): how much, a date, and why – the why sealed with the team key (the Worker can't read it) */
  async askMore(email, me, team, b) {
    if (me.role === 'admin') return json({ error: 'admins have no limit' }, 409);
    if (me.xd && !me.xd.ok && Date.now() - me.xd.at < XWAIT) return json({ error: 'wait', after: me.xd.at + XWAIT }, 429);
    const ask = DUR[b.ask] ? b.ask : b.ask === 'date' && typeof b.d === 'number' && b.d > Date.now() && b.d < Date.now() + 3 * 365 * 864e5 ? 'date' : '';
    if (!ask) return json({ error: 'how long?' }, 400);
    const x = { email, name: me.name, ask, at: Date.now(), until: me.until || 0 }; if (ask === 'date') x.d = b.d;
    if (blob(b) && b.ct.length < 4000 && /^\d{1,4}$/.test(String(b.e || ''))) { x.iv = b.iv; x.ct = b.ct; x.e = +b.e; }
    await this.s.put('x:' + email, x);
    this.ctx.waitUntil(this.pushAdmins(team, me.name + ' · more time'));
    return json({ ok: true, at: x.at });
  }
  /* an admin sets, extends or ends someone's time, or answers a request for more (ext = a length added to what is left, d = a date, until 0 = no limit, no = decline) */
  async setUntil(by, b) {
    const t = await this.s.get('m:' + low(b.email)); if (!t) return json({ error: 'no such member' }, 404);
    if (t.role === 'admin') return json({ error: 'admins have no limit' }, 409);
    const now = Date.now(), x = await this.s.get('x:' + t.email);
    if (b.no) { if (x) await this.s.delete('x:' + t.email); t.xd = { at: now, ok: 0 }; await this.s.put('m:' + t.email, t); return json({ ok: true }); }
    const was = t.until || 0;
    if (DUR[b.ext]) t.until = Math.max(now, t.until || now) + DUR[b.ext];
    else if (typeof b.d === 'number' && b.d > now && b.d < now + 3 * 365 * 864e5) t.until = b.d;
    else if (b.until === 0) delete t.until;
    else return json({ error: 'how long?' }, 400);
    if (x) { await this.s.delete('x:' + t.email); t.xd = { at: now, ok: 1, until: t.until || 0 }; } else if (!t.until || t.until > was) delete t.xd;   /* more time from the admin clears an old no (a shorter end keeps it) */
    if (t.until) t.us = now; else delete t.us;   /* when this end was set: a short grant is warned about late */
    await this.s.put('m:' + t.email, t); this.xwAt = 0;   /* a new end time is looked at on the next poll */
    return json({ ok: true, until: t.until || 0 });
  }
  async pushAdmins(team, body) {
    const subs = await this.s.list({ prefix: 'p:' }); if (!subs.size) return; const v = await this.vapid(), adm = {};
    for (const [, m] of await this.s.list({ prefix: 'm:' })) if (m.role === 'admin') adm[m.email] = 1;
    for (const [k, x] of subs) { if (!adm[x.email]) continue; const r = await webPush(v, x.sub, { title: team.name, body, tag: 'team-req', url: '/#req' }).catch(() => null); if (r && (r.status === 404 || r.status === 410)) await this.s.delete(k); }
  }
  async access() { const a = (await this.s.get('acc')) || {}; return { m: Object.assign({}, ACTS, a.m || {}), pp: a.pp || {}, tr: a.tr || {}, wr: { r: (a.wr && a.wr.r) || [], p: (a.wr && a.wr.p) || {} }, lcc: a.lcc === 'open' ? 'open' : 'admin', reg: a.reg || '', gr: a.gr || {}, tp: a.tp || [], an: a.an || {} }; }
  lccSees(me, acc) { return me.role === 'admin' || (acc.lcc === 'open' && this.roleIn(me, acc, '', 'lcc') !== 'none'); }   /* open, and their level for the plan / LCC isn't Ingen */
  regSees(me, acc) { return acc.gr && acc.gr[me.email] && me.role !== 'admin' ? acc.lcc === 'open' && this.roleIn(me, acc, '', 'reg') !== 'none' : this.lccSees(me, acc); }   /* the building register: once LCC is opened, everyone with a grid who works in an area that uses buildings */   /* open, and their work role doesn't say No access on LCC (JP 2026-12-03 12:29) */
  /* work roles (JP 2026-11-30 17:53–17:55): a person's role per area – a preset one from the team's list, or one of their own – carries an access level for Documentation and for Befaringer */
  wlv(acc, email, ar) { const w = acc.wr || {}, p = (w.p || {})[email]; if (!p) return ''; const r = typeof p === 'string' ? (w.r || []).filter(x => x.id === p)[0] : p; const v = r && r.lv ? r.lv[ar] : ''; return WLVN.includes(v) ? v : ''; }
  /* the role someone has where a record lives: their team role, or the one an admin gave them on that project ('none' = not there) */
  roleIn(me, acc, g, ar) { if (me.role === 'admin') return 'admin';
    const gr = acc.gr && acc.gr[me.email]; if (gr) { const k = ar || 'docs'; if (gr.lim && GPRJ.test(k) && !(g && (gr.pl || []).includes(g))) return 'none'; return GL2R[gKey(gr, k)] || 'none'; }
    ar = LEG(ar || 'docs'); const pr = g && acc.pp[me.email] ? acc.pp[me.email][g] : ''; if (pr && PROLES.includes(pr)) return pr; return acc.tr[me.email] === 'none' ? 'none' : ar === '-' ? me.role : (this.wlv(acc, me.email, ar || 'docs') || (FDA.test(ar || '') ? 'read' : me.role)); }   /* Drift and Forvaltning start as Can read until a work role gives more (JP 2026-12-04 preview) */   /* '-' = no area: the team role */
  /* a file piece: seen when its project is open to them in Documentation or in Befaringer (a befaring's photos follow its project) */
  pieceIn(me, acc, g) { return this.roleIn(me, acc, g, 'docs') !== 'none' || this.roleIn(me, acc, g, 'insp') !== 'none'; }
  async setAccess(email, b) {
    const m = {}, pp = {}, tr = {}, mem = {};
    for (const [, v] of await this.s.list({ prefix: 'm:' })) mem[v.email] = v;
    for (const a of Object.keys(ACTS)) { const r = b.m && b.m[a]; m[a] = ROLES.includes(r) ? r : ACTS[a]; }
    for (const e of Object.keys(b.pp || {})) { if (!mem[e] || mem[e].role === 'admin') continue; const o = {}; let n = 0; for (const g of Object.keys(b.pp[e] || {})) { if (GID.test(g) && PROLES.includes(b.pp[e][g]) && ++n <= 500) o[g] = b.pp[e][g]; } if (n) pp[e] = o; }
    for (const e of Object.keys(b.tr || {})) if (mem[e] && mem[e].role !== 'admin' && b.tr[e] === 'none') tr[e] = 'none';
    const wr = { r: [], p: {} }, lv = o => { const v = {}; for (const ar of AREAS) if (o && WLVN.includes(o[ar])) v[ar] = o[ar]; return v; }, nm = n => String(n || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40);
    for (const r of (b.wr && Array.isArray(b.wr.r) ? b.wr.r : []).slice(0, 40)) if (r && /^[a-z0-9]{1,16}$/.test(r.id) && nm(r.n) && !wr.r.some(x => x.id === r.id)) wr.r.push({ id: r.id, n: nm(r.n), lv: lv(r.lv) });
    for (const e of Object.keys((b.wr && b.wr.p) || {})) { if (!mem[e]) continue; const v = b.wr.p[e]; if (typeof v === 'string' && wr.r.some(x => x.id === v)) wr.p[e] = v; else if (v && typeof v === 'object' && nm(v.n)) wr.p[e] = { n: nm(v.n), lv: lv(v.lv) }; }
    /* the grid (JP 2026-12-07): a person saved with a grid leaves the rules from before – their project roles, "only their projects" and work role go, and their team role follows the grid */
    const gr = {}, tp = [], an = {};
    for (const e of Object.keys(b.gr || {})) { if (!mem[e] || mem[e].role === 'admin') continue; const v = gClean(b.gr[e]); if (v) gr[e] = v; }
    for (const e of Object.keys(b.an || {})) { const n = String(b.an[e] || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40); if (mem[e] && mem[e].role === 'admin' && n) an[e] = n; }   /* where an admin works – a name only, shown to the team */
    for (const t of (Array.isArray(b.tp) ? b.tp : []).slice(0, 40)) { const v = gClean(t); if (v && t && /^[a-z0-9]{1,16}$/.test(t.id) && v.n && !tp.some(x => x.id === t.id)) { delete v.lim; delete v.pl; tp.push(Object.assign({ id: t.id }, v)); } }
    for (const e of Object.keys(gr)) { delete pp[e]; delete tr[e]; delete wr.p[e]; const want = gRole(gr[e]); if (mem[e].role !== want) { mem[e].role = want; await this.s.put('m:' + e, mem[e]); } }
    const lcc = ((await this.s.get('acc')) || {}).lcc === 'open' ? 'open' : 'admin';   /* the LCC switch has its own call (lccopen) and is kept here */
    const reg = ((await this.s.get('acc')) || {}).reg || '';   /* the shared building register this team is linked to (reg/link) */
    await this.s.put('acc', { m, pp, tr, wr, lcc, reg, gr, tp, an }); await this.log(email, 'access', {});
    return json({ ok: true, m, pp, tr, wr, lcc, reg, gr, tp, an });
  }
  async admins() { let n = 0; for (const [, v] of await this.s.list({ prefix: 'm:' })) if (v.role === 'admin') n++; return n; }

  /* remove: they get nothing more at once, and the team moves to a new key that only the others get */
  async remove(email, owner, team, b) {
    const who = low(b.email), t = await this.s.get('m:' + who);
    if (!t) return json({ error: 'no such member' }, 404);
    if (who === owner) return json({ error: 'the owner cannot be removed' }, 409);
    if (t.role === 'admin' && (await this.admins()) < 2) return json({ error: 'the team needs an admin' }, 409);
    const r = b.rotate || {}, next = team.epoch + 1;
    if (r.epoch !== next || !r.keys || typeof r.keys !== 'object') return json({ error: 'a new team key is needed' }, 400);
    const rest = [];
    for (const [, v] of await this.s.list({ prefix: 'm:' })) if (v.email !== who) rest.push(v);
    for (const v of rest) if (!blob(r.keys[v.email])) return json({ error: 'the new key is missing for a member' }, 400);
    await this.s.delete('m:' + who); await this.s.delete('x:' + who);
    { const ac = await this.s.get('acc'); if (ac && ((ac.pp && ac.pp[who]) || (ac.tr && ac.tr[who]) || (ac.wr && ac.wr.p && ac.wr.p[who]) || (ac.gr && ac.gr[who]))) { if (ac.gr) delete ac.gr[who]; if (ac.pp) delete ac.pp[who]; if (ac.tr) delete ac.tr[who]; if (ac.wr && ac.wr.p) delete ac.wr.p[who]; await this.s.put('acc', ac); } }   /* their access goes with them */
    for (const v of rest) { v.keys = Object.assign({}, v.keys, { [next]: r.keys[v.email] }); await this.s.put('m:' + v.email, v); }
    team.epoch = next; await this.s.put('team', team);
    for (const [k, v] of await this.s.list({ prefix: 'lock:' })) if (v.by === who) await this.s.delete(k);
    for (const k of (await this.s.list({ prefix: 'p:' + who + ':' })).keys()) await this.s.delete(k);   /* their pushes go with them (audit 2026-11-29) */
    await this.log(email, 'remove', { who, name: t.name });
    return json({ ok: true, epoch: next });
  }

  async recs(url, team, email, me, acc) {
    const since = +url.searchParams.get('since') || 0, out = [], hid = [];
    /* only what the person may see: a project they have 'none' on – or, with no team access, everything but their own projects – never leaves the server */
    for (const [, v] of await this.s.list({ prefix: 'r:' })) if (v.seq > since) { if (v.k === 'lrn' && v.by !== email && me.role !== 'admin') continue; if ((v.k === 'mine' || v.k === 'here') && v.by !== email) continue;   /* someone's own code list: only them (audit 2026-11-29) */   /* someone's own learning votes: only them and admins (JP 16:34 "I don't want other people to see how much it learned") */
      if ((v.k === 'bld' || (v.k === 'cfg' && v.id === 'cfgregister')) ? !this.regSees(me, acc) : (LCCK.test(v.k) || (v.k === 'cfg' && v.id === 'cfglccpris')) && !this.lccSees(me, acc)) { hid.push(v.id); continue; }   /* the shared register's key goes with LCC */   /* LCC is admins only until opened */
      if (!/^(dct|dcr|cfg)$/.test(v.k) && !(/^(mine|lrn)$/.test(v.k) && v.by === email) && this.roleIn(me, acc, v.g, areaK(v.k, v.id)) === 'none') { hid.push(v.id); continue; } out.push(v); }   /* project types and client checklists are for everyone in the team */
    const locks = {}, now = Date.now();
    for (const [k, v] of await this.s.list({ prefix: 'lock:' })) if (v.until > now) locks[k.slice(5)] = v; else await this.s.delete(k);
    return json({ seq: (await this.s.get('seq')) || 0, epoch: team.epoch, recs: out, locks, hid: since ? undefined : hid.length || undefined });
  }

  /* a record: saved only if nobody saved it since you read it (v), never while someone else is writing in it */
  async putRec(email, me, team, b, acc) {
    const r = await this.applyRec(email, me, team, b, acc);
    if (r.error) return json(r, r.status);
    if (b.k !== 'clk') await this.log(email, r.a, { k: b.k, id: b.id, s: logSum(b.s) });   /* clocking in and out stays out of the change log */
    if (!b.nq) this.nudge(email, me, team, [b.k], [r.g]).catch(() => {});   /* nq: the app says it is no news yet (a befaring with nothing in it) */
    return json({ ok: true, v: r.v, seq: r.seq, t: r.t });
  }
  /* many records in one go (Document control: a project and its lines). Each is checked on its own; one log line. */
  async batch(email, me, team, b, acc) {
    const list = Array.isArray(b.recs) ? b.recs : null;
    if (!list || !list.length || list.length > MAXBATCH) return json({ error: 'bad batch' }, 400);
    const out = []; let n = 0;
    const gs = [];
    for (const x of list) { const r = await this.applyRec(email, me, team, x || {}, acc); if (!r.error) gs.push(r.g); out.push(r.error ? { id: x && x.id, error: r.error, status: r.status, rec: r.rec } : { id: x.id, v: r.v, seq: r.seq, t: r.t }); if (!r.error) n++; }
    if (n) { await this.log(email, 'batch', { k: String(list[0].k || ''), n, s: logSum(b.s) }); { const ks = list.filter(x => x && !x.nq).map(x => x.k); if (ks.length) this.nudge(email, me, team, ks, gs).catch(() => {}); } }
    return json({ ok: true, results: out });
  }
  async applyRec(email, me, team, b, acc) {
    if (typeof b.id !== 'string' || !ID.test(b.id) || typeof b.k !== 'string' || !KINDS.test(b.k)) return { error: 'bad record', status: 400 };
    const del = !!b.del;
    if (!del && (!blob(b) || b.ct.length > MAXREC)) return { error: 'bad record', status: 400 };
    if (!del && (!Number.isInteger(b.e) || b.e < 1 || b.e > team.epoch || !me.keys[b.e])) return { error: 'old key', status: 409 };
    const lk = await this.s.get('lock:' + (b.lockId || b.id));
    if (lk && lk.until > Date.now() && lk.by !== email) return { error: 'someone is writing', by: lk.by, status: 423 };
    const old = await this.s.get('r:' + b.id);
    if (old && old.k !== b.k) return { error: 'bad record', status: 400 };
    const rk = me ? ROLES.indexOf(me.role) : -1;
    if (b.g !== undefined && (typeof b.g !== 'string' || !GID.test(b.g))) return { error: 'bad record', status: 400 };
    const g = old && old.g ? old.g : b.g;
    if (acc) {   /* Documentation: the action this write is, against the role the person has where it lives (the access matrix) */
      if (LCCK.test(b.k) && !(b.k === 'bld' ? this.regSees(me, acc) : this.lccSees(me, acc))) return { error: 'admins only', status: 403 };
      const act = b.k === 'bld' ? (del ? 'delbld' : 'bld') : b.k === 'lcc' || b.k === 'lpf' ? (del ? 'dellcc' : 'lcc') : b.k === 'dct' ? 'types' : b.k === 'dcr' ? 'rules' : b.k === 'dcp' ? (del ? 'delp' : old && !old.del ? 'edit' : 'newp') : /^(dcl|dcf|dce)$/.test(b.k) ? 'edit' : b.k === 'insp' ? (del ? 'delinsp' : 'insp') : b.k === 'inf' || b.k === 'iph' ? 'insp' : /^(anl|ets|etu|avt|wko|enm)$/.test(b.k) ? (del ? 'deldrift' : 'drift') : b.k === 'dds' ? (del ? 'deldd' : 'dd') : b.k === 'kst' ? (del ? 'deldd' : 'dd') : '';
      const ak = areaK(b.k, b.id); let role = this.roleIn(me, acc, /^(dcp|dcl|dcf|dce|file|upl|insp|inf|iph)$/.test(b.k) ? g : '', ak === '-' ? (/^(dct|dcr)$/.test(b.k) || (b.k === 'cfg' && /^cfg(ncodes|learn)$/.test(b.id)) ? 'docs' : '-') : ak);   /* clocking in and other team things follow the team role, not an area */   /* a befaring linked to a project follows that project's access */
      if (act === 'delbld' && acc.gr[email]) role = this.roleIn(me, acc, '', 'fo.reg');   /* deleting a building: Styre in the register's own tab */
      if (role === 'none' && !/^(mine|lrn|here)$/.test(b.k)) return { error: 'no access', status: 403 };   /* your own lists are yours, whatever your projects */
      const mine0 = /^(delp|delinsp|deldrift|deldd)$/.test(act) && old && madeBy(old) === email && ROLES.indexOf(role) >= 1;   /* what you started yourself you may delete (JP 2026-12-02 22:22) – Kan redigere and up */
      if (act && ROLES.indexOf(role) < ROLES.indexOf(acc.m[act] || ACTS[act]) && !mine0) return { error: 'your role does not allow this', status: 403 };
      if (!act && b.k !== 'clk' && b.k !== 'mine' && b.k !== 'lrn' && b.k !== 'here' && ROLES.indexOf(role) < 1) return { error: 'read only', status: 403 };
    }
    /* the naming code template (cfgncodes) follows the access matrix's "codes" (admin by default); other settings: admins */
    if (b.k === 'cfg' && rk < 3 && !((b.id === 'cfgncodes' || b.id === 'cfglearn') && acc && ROLES.indexOf(this.roleIn(me, acc, '')) >= ROLES.indexOf(acc.m.codes || ACTS.codes)) && !(/^cfg(ettyp|life|ddmal|avtyp|suppl|ennorm)$/.test(b.id) && acc && ROLES.indexOf(this.roleIn(me, acc, '', b.id === 'cfgddmal' ? 'fo' : 'drift')) >= ROLES.indexOf(acc.m.fdlist || ACTS.fdlist)) && !((b.id === 'cfginspns' || b.id === 'cfginspplaces' || b.id === 'cfginspphname') && acc && ROLES.indexOf(this.roleIn(me, acc, '', 'insp')) >= ROLES.indexOf(acc.m.inspns || ACTS.inspns))) return { error: 'admins only', status: 403 };   /* the befaring lists (own building parts, places) follow "inspns" */
    if ((b.k === 'mine' || b.k === 'lrn' || b.k === 'here') && ((old && old.by !== email) || b.id !== ownId(b.k, email))) return { error: 'not yours', status: 403 };   /* the id comes from the owner's e-mail (audit 2026-11-29: nobody can take another's first) */   /* lrn: someone's own votes for the file suggestions (JP 2026-11-25) */   /* a person's own code list: only they write it (JP 2026-11-25) */                         /* team settings: admins */
    if (b.k === 'clk' && old && old.by !== email && rk < 3) return { error: 'not yours', status: 403 };  /* your own clock entries: only you (and admins, to fix a forgotten one) */
    if ((old ? old.v : 0) !== (b.v | 0)) return { error: 'changed meanwhile', rec: old, status: 409 };
    const seq = ((await this.s.get('seq')) || 0) + 1;
    /* no history (JP 2026-11-24, audit 2026-11-29): no old versions are kept, and a deleted record keeps only a small mark – never its content */
    const rec = del ? { id: b.id, k: b.k, del: 1, v: (old ? old.v : 0) + 1, t: Date.now(), by: email, seq }
      : { id: b.id, k: b.k, e: b.e, iv: b.iv, ct: b.ct, v: (old ? old.v : 0) + 1, t: Date.now(), by: email, seq };
    if (g) rec.g = g;
    { const cb = old ? madeBy(old) : email; if (cb) rec.cb = cb; }   /* who first saved it – kept on every version and on the deleted mark */
    if (!del) delete rec.del;
    if (del && old && !old.del && old.ct) { const bp = BINTOP.test(b.k) ? b.id : BINSUB.test(b.k) && typeof b.bn === 'string' && ID.test(b.bn) ? b.bn : '';
      if (bp) await this.s.put('b:' + b.id, Object.assign({ id: b.id, k: b.k, e: old.e, iv: old.iv, ct: old.ct, p: bp, by: email, t: rec.t, wb: old.by || '' }, old.g ? { g: old.g } : {}, madeBy(old) ? { cb: madeBy(old) } : {})); }
    else if (!del && old && old.del) await this.s.delete('b:' + b.id);   /* back again (Angre): nothing of it stays in the bin */
    await this.s.put('r:' + b.id, rec); await this.s.put('seq', seq);
    return { v: rec.v, seq, t: rec.t, g: rec.g || '', a: del ? 'del' : old ? (old.del ? 'restore' : 'edit') : 'new' };
  }

  async lock(email, b) {
    if (typeof b.id !== 'string' || !ID.test(b.id)) return json({ error: 'bad id' }, 400);
    const k = 'lock:' + b.id, cur = await this.s.get(k), now = Date.now();
    if (cur && cur.until > now && cur.by !== email) return json({ ok: false, by: cur.by, until: cur.until }, 423);
    if (b.on === false) { if (cur && cur.by === email) await this.s.delete(k); return json({ ok: true }); }
    const l = { by: email, until: now + LOCKMS }; await this.s.put(k, l);
    return json({ ok: true, until: l.until });
  }

  /* ---------- shared files: the bytes are encrypted on the device in chunks of about 1 MB; the name and type are in a 'file' record ---------- */
  async putChunk(email, b, me, acc) {
    const n = b.n | 0;
    if (!FID.test(String(b.fid || '')) || n < 0 || n >= MAXCHUNKS || !blob(b) || b.ct.length > MAXCHUNK) return json({ error: 'bad chunk' }, 400);
    /* a project's file knows its project (JP 2026-11-25 16:42 "people who does not have access to the project should not be able to see the project") */
    if (b.g !== undefined && (typeof b.g !== 'string' || !GID.test(b.g))) return json({ error: 'bad chunk' }, 400);
    if (b.g && me && acc && !this.pieceIn(me, acc, b.g)) return json({ error: 'no access' }, 403);
    if (!b.g && me && ROLES.indexOf(me.role) < 1) return json({ error: 'read only' }, 403);   /* read-only people with a project of their own send only to that project */
    if (b.g && n === 0 && !(await this.s.get('fg:' + b.fid))) await this.s.put('fg:' + b.fid, b.g);
    const used = (await this.s.get('fbytes')) || 0;
    if (used + b.ct.length > TEAMBYTES) return json({ error: 'the team has no room for more files' }, 507);
    const old = await this.cGet(b.fid, n);
    if (old && old.by !== email) return json({ error: 'bad chunk' }, 409);
    await this.cPut(b.fid, n, { iv: b.iv, ct: b.ct, by: email, t: Date.now() });
    await this.s.put('fbytes', used + b.ct.length - (old ? old.ct.length : 0));
    return json({ ok: true });
  }
  async getChunk(url, me, acc) {
    const fid = url.searchParams.get('fid') || '', n = +url.searchParams.get('n') | 0;
    if (!FID.test(fid)) return json({ error: 'bad file' }, 400);
    if (me && acc) { const g = await this.s.get('fg:' + fid); if (g && !this.pieceIn(me, acc, g)) return json({ error: 'not found' }, 404); }   /* a file from a project you're not in is not there for you */
    const c = await this.cGet(fid, n); this.ctx.waitUntil(this.moveSome());
    return c ? json({ iv: c.iv, ct: c.ct }) : json({ error: 'not found' }, 404);
  }

  /* ---------- upload links: a contractor sends files to a project without an account ---------- */
  async upLink(email, b) {
    const lid = String(b.lid || ''), days = Math.min(60, Math.max(1, +b.days || 14));
    if (!LID.test(lid)) return json({ error: 'bad link' }, 400);
    if (await this.s.get('u:' + lid)) return json({ error: 'exists' }, 409);
    await this.s.put('u:' + lid, { by: email, at: Date.now(), exp: Date.now() + days * 864e5, n: 0, bytes: 0, files: [], g: b.__g || undefined, wo: b.wo ? 1 : undefined });
    await this.log(email, 'uplink', { days });
    return json({ ok: true, exp: Date.now() + days * 864e5 });
  }
  async linkG(lid) {
    if (!LID.test(lid || '')) return '';
    const r = await this.s.get('r:ul' + lid); if (r && r.g) return r.g;
    const l = await this.s.get('u:' + lid); return (l && l.g) || '';
  }
  async uploads(url) {
    const lid = url.searchParams.get('lid') || ''; if (!LID.test(lid)) return json({ error: 'bad link' }, 400);
    const l = await this.s.get('u:' + lid); if (!l) return json({ files: [], exp: 0 });
    const out = [];
    for (const fid of l.files) { const f = await this.s.get('uf:' + lid + ':' + fid); if (f && f.done) out.push({ fid, name: f.name, size: f.size, n: f.n, t: f.t, kept: f.kept || 0 }); }
    return json({ files: out, exp: l.exp, off: !!l.off, rep: l.rep || null, repAt: l.repAt || 0 });
  }
  async upPublic(rest, m, request, url) {
    const [lid, what] = rest.split('/'), l = LID.test(lid || '') ? await this.s.get('u:' + lid) : null, team = await this.s.get('team');
    if (!l || !team || l.exp < Date.now()) return json({ error: 'this link has run out or was switched off' }, 410);
    if (what === 'info' && m === 'GET') return json({ ok: true, exp: l.exp, n: l.n, left: Math.max(0, LINKFILES - l.n), ao: l.ao || null, rep: l.rep || null });
    /* a work order on the link (JP 2026-12-06): the contractor's answer – accepted, can't, done with cost and a note – sealed in their browser with the link's key */
    if (what === 'reply' && m === 'PUT') { let r = {}; try { r = JSON.parse((await request.text()) || '{}') || {}; } catch (e) { return json({ error: 'bad json' }, 400); }
      if (!l.ao || !blob(r) || r.ct.length > 40000) return json({ error: 'bad reply' }, 400);
      l.rep = { iv: r.iv, ct: r.ct }; l.repAt = Date.now(); const push = l.wo && (!l.pAt || Date.now() - l.pAt > 5 * 60000); if (push) l.pAt = Date.now(); await this.s.put('u:' + lid, l);
      if (push) await this.woPush().catch(() => 0);   /* at most one push per order every five minutes */
      return json({ ok: true, at: l.repAt }); }
    /* what's still missing on the link's project – encrypted by the team's app with the link's key (2026-11-21, JP) */
    if (what === 'needs' && m === 'GET') return json({ needs: l.needs || null, at: l.needsAt || 0 });
    /* what was sent on this link – for the sender's own log (the names are opened in their browser with the link's key) */
    if (what === 'list' && m === 'GET') {
      const out = [];
      for (const fid of l.files) { const f = await this.s.get('uf:' + lid + ':' + fid); if (f && f.done) out.push({ fid, name: f.name, size: f.size, t: f.t, kept: f.kept || 0 }); }
      return json({ files: out, exp: l.exp });
    }
    let b = {}; try { b = JSON.parse((await request.text()) || '{}') || {}; } catch (e) { return json({ error: 'bad json' }, 400); }
    const fid = String(b.fid || ''); if (!FID.test(fid)) return json({ error: 'bad file' }, 400);
    const fk = 'uf:' + lid + ':' + fid;
    let f = await this.s.get(fk);
    if (what === 'chunk' && m === 'PUT') {
      const n = b.n | 0;
      if (n < 0 || n >= MAXCHUNKS || !blob(b) || b.ct.length > MAXCHUNK) return json({ error: 'bad chunk' }, 400);
      if (!f) { if (n !== 0 || !blob(b.name) || b.name.ct.length > 8000 || l.n >= LINKFILES) return json({ error: 'bad file' }, 400); f = { name: { iv: b.name.iv, ct: b.name.ct }, t: Date.now(), n: 0, size: 0, done: false }; l.files.push(fid); l.n++; }
      if (f.done) return json({ error: 'already sent' }, 409);
      if (l.bytes + b.ct.length > LINKBYTES) return json({ error: 'the link is full' }, 507);
      const used = (await this.s.get('fbytes')) || 0; if (used + b.ct.length > TEAMBYTES) return json({ error: 'the team has no room for more files' }, 507);
      const old = await this.cGet(fid, n);
      await this.cPut(fid, n, { iv: b.iv, ct: b.ct, by: 'link:' + lid, t: Date.now() });
      if (n === 0) { const lg = await this.linkG(lid); if (lg && !(await this.s.get('fg:' + fid))) await this.s.put('fg:' + fid, lg); }
      const grow = b.ct.length - (old ? old.ct.length : 0);
      f.n = Math.max(f.n, n + 1); f.size += grow; l.bytes += grow;
      await this.s.put('fbytes', used + grow); await this.s.put(fk, f); await this.s.put('u:' + lid, l);
      return json({ ok: true });
    }
    if (what === 'done' && m === 'POST') {
      if (!f || !(f.n > 0)) return json({ error: 'nothing was sent' }, 400);
      f.done = true; f.t = Date.now(); await this.s.put(fk, f);
      await this.log('link:' + lid, 'upload', {});
      this.nudge('link:' + lid, { name: 'Upload link' }, team, ['upl']).catch(() => {});
      return json({ ok: true });
    }
    return json({ error: 'not found' }, 404);
  }

  /* ---------- push when Team is closed: only "someone changed something" – never what was written ---------- */
  async vapid() {
    if (this.vp) return this.vp;
    const dir = this.env && this.env.TEAM ? this.env.TEAM.get(this.env.TEAM.idFromName('dir')) : null;
    if (dir) { const r = await dir.fetch(new Request('https://team/dir/vapid')).catch(() => null); if (r && r.ok) { this.vp = await r.json(); return this.vp; } }
    return (this.vp = await makeVapid(this.s));
  }
  async pushSub(email, b) {
    const sub = b.sub, ep = String((sub && sub.endpoint) || b.endpoint || '');
    if (!/^https:\/\/[^\s]{10,700}$/.test(ep)) return json({ error: 'bad subscription' }, 400);
    const k = 'p:' + email + ':' + (await sha(ep)).slice(0, 24);
    if (b.on === false) { await this.s.delete(k); return json({ ok: true, on: false }); }
    if (!sub.keys || typeof sub.keys.p256dh !== 'string' || typeof sub.keys.auth !== 'string') return json({ error: 'bad subscription' }, 400);
    await this.s.put(k, { email, sub: { endpoint: ep, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }, at: Date.now(), last: 0 });
    return json({ ok: true, on: true });
  }
  async remindSet(b) { const now = Date.now(), seen = {}, r = [];
    for (const x of (Array.isArray(b.r) ? b.r : []).slice(0, 600)) { const id = String((x && x.id) || ''), t = +(x && x.t) || 0; if (!ID.test(id) || seen[id] || !(t > now - DAY) || t > now + 800 * DAY) continue; seen[id] = 1; r.push({ id, t }); }
    const old = (await this.s.get('rm')) || { r: [], sent: {} }, sent = {}; r.forEach(x => { if (old.sent && old.sent[x.id] === x.t) sent[x.id] = x.t; });   /* one already sent for that time is not sent again */
    await this.s.put('rm', { r, sent }); const next = await this.remindArm({ r, sent });
    return json({ ok: true, n: r.length, next });
  }
  async remindArm(rm) { const now = Date.now(), ts = rm.r.filter(x => rm.sent[x.id] !== x.t).map(x => Math.max(x.t, now + 60000)), next = ts.length ? Math.min(...ts) : 0;
    if (typeof this.s.setAlarm === 'function') { if (next) await this.s.setAlarm(next); else if (typeof this.s.deleteAlarm === 'function') await this.s.deleteAlarm(); }
    return next; }
  async alarm() { const rm = (await this.s.get('rm')) || { r: [], sent: {} }, now = Date.now(), due = rm.r.filter(x => x.t <= now && rm.sent[x.id] !== x.t);
    if (due.length) { due.forEach(x => { rm.sent[x.id] = x.t; }); await this.s.put('rm', rm); await this.remindSend(due.length).catch(() => {}); }
    await this.remindArm(rm); }
  /* a contractor answered a work order (JP 2026-12-06 22:40): one push to those who see Drift – only that it happened, never which order or what */
  async woPush() { const subs = await this.s.list({ prefix: 'p:' }); if (!subs.size) return 0; const team = (await this.s.get('team')) || {}, v = await this.vapid(), acc = await this.access(), mem = {}, now = Date.now(); let n = 0;
    for (const [, m] of await this.s.list({ prefix: 'm:' })) mem[m.email] = m;
    for (const [k, x] of subs) { const m = mem[x.email]; if (!m) continue; if ((m.role !== 'admin' && m.until && now > m.until) || this.roleIn(m, acc, '', 'drift') === 'none') continue;
      const r = await webPush(v, x.sub, { title: team.name || 'Team', body: 'Drift · en leverandør har svart på en arbeidsordre / a contractor answered a work order', tag: 'team-wo', url: '/#drift=ao' }).catch(() => null); n++;
      if (r && (r.status === 404 || r.status === 410)) await this.s.delete(k); }
    return n; }
  async remindSend(n) { const subs = await this.s.list({ prefix: 'p:' }); if (!subs.size) return 0; const team = (await this.s.get('team')) || {}, v = await this.vapid(), acc = await this.access(), mem = {}, now = Date.now(); let sentN = 0;
    for (const [, m] of await this.s.list({ prefix: 'm:' })) mem[m.email] = m;
    for (const [k, x] of subs) { const m = mem[x.email]; if (!m) { await this.s.delete(k); continue; }
      if ((m.role !== 'admin' && m.until && now > m.until) || this.roleIn(m, acc, '', 'drift') === 'none') continue;   /* only those who see Drift, never past their time */
      const r = await webPush(v, x.sub, { title: team.name || 'Team', body: 'Drift · ' + n + (n === 1 ? ' påminnelse' : ' påminnelser') + ' / ' + (n === 1 ? 'reminder' : 'reminders'), tag: 'team-remind', url: '/#drift' }).catch(() => null); sentN++;
      if (r && (r.status === 404 || r.status === 410)) await this.s.delete(k); }
    return sentN; }
  /* time-limited access about to end (JP 2026-12-05): one push to that person's own devices – three days before, or three hours
     before when they got two days or less. Once per end time (m.xw); never who, what or why in the push. Looked at when someone
     in the team polls, at most every ten minutes. */
  /* the papirkurv: admins only. GET lists the entries (still sealed – the names are opened on the device); POST { restore: [ids] } puts each back as a
     new version of its record (one whose id is in use again is left, and said); POST { purge: [ids] | 'all' } removes them for good. */
  async bin(email, m, b) {
    if (m === 'GET') { const out = []; for (const [, v] of await this.s.list({ prefix: 'b:' })) out.push(v); return json({ ok: true, bin: out, days: 30 }); }
    if (m !== 'POST') return json({ error: 'not found' }, 404);
    if (b.purge) { const ks = b.purge === 'all' ? Array.from((await this.s.list({ prefix: 'b:' })).keys()) : (Array.isArray(b.purge) ? b.purge : []).filter(x => typeof x === 'string' && ID.test(x)).slice(0, 2000).map(x => 'b:' + x);
      for (let i = 0; i < ks.length; i += 128) await this.s.delete(ks.slice(i, i + 128)); return json({ ok: true, n: ks.length }); }
    if (Array.isArray(b.restore)) { let n = 0; const skipped = []; let seq = (await this.s.get('seq')) || 0;
      for (const id of b.restore.slice(0, 2000)) { if (typeof id !== 'string' || !ID.test(id)) continue; const x = await this.s.get('b:' + id); if (!x) continue;
        const old = await this.s.get('r:' + id); if (old && !old.del) { skipped.push(id); continue; }
        const rec = { id, k: x.k, e: x.e, iv: x.iv, ct: x.ct, v: (old ? old.v : 0) + 1, t: Date.now(), by: email, seq: ++seq }; if (x.g) rec.g = x.g; if (x.cb) rec.cb = x.cb;
        await this.s.put('r:' + id, rec); await this.s.delete('b:' + id); n++; }
      await this.s.put('seq', seq); return json({ ok: true, n, skipped }); }
    return json({ error: 'bad request' }, 400);
  }
  async binSweep(now) { const gone = []; for (const [k, v] of await this.s.list({ prefix: 'b:' })) if ((v.t || 0) < now - BINMAX) gone.push(k); for (let i = 0; i < gone.length; i += 128) await this.s.delete(gone.slice(i, i + 128)); return gone.length; }
  async limitWarn(team) {
    const now = Date.now(); if (this.xwBusy || now - (this.xwAt || 0) < 600e3) return 0; this.xwBusy = 1; this.xwAt = now; let n = 0;
    try {
      let subs = null, v = null;
      for (const [k, m] of await this.s.list({ prefix: 'm:' })) {
        if (m.role === 'admin' || !m.until || m.until <= now || m.xw === m.until) continue;
        const win = m.until - (m.us || m.joined || 0) <= 2 * DAY ? 3 * 3600e3 : 3 * DAY; if (m.until - now > win) continue;
        m.xw = m.until; await this.s.put(k, m); n++;
        if (!subs) { subs = await this.s.list({ prefix: 'p:' }); v = subs.size ? await this.vapid() : null; }
        for (const [pk, x] of subs) { if (x.email !== m.email) continue;
          const r = await webPush(v, x.sub, { title: (team && team.name) || 'Team', body: 'Tilgangen din går snart ut / Your access ends soon', tag: 'team-limit', url: '/' }).catch(() => null);
          if (r && (r.status === 404 || r.status === 410)) await this.s.delete(pk); }
      }
    } catch (e) {} finally { this.xwBusy = 0; }
    return n;
  }
  async nudge(by, me, team, kinds, gs) {
    kinds = (kinds || []).filter(k => k !== 'clk' && k !== 'cfg' && k !== 'mine' && k !== 'lrn' && k !== 'here' && !LCCK.test(k) && !/^(anl|ets|etu|dds|avt|wko|enm|kst)$/.test(k));   /* LCC and the building register are no news for the others (2026-12-03) */ if (!kinds.length) return;   /* clocking in, settings and someone's own lists or learning are no news for the others */
    const subs = await this.s.list({ prefix: 'p:' }); if (!subs.size) return;
    const v = await this.vapid(), what = Array.from(new Set((kinds || []).map(k => ({ meeting: 'meeting', action: 'action', note: 'note', insp: 'inspection', inf: 'inspection', iph: 'inspection', file: 'file', upl: 'upload' })[k] || (/^dc/.test(k || '') ? 'document' : '')).filter(Boolean)));
    const body = (me && me.name ? me.name : 'Someone') + ' · ' + (what.length ? what.join(', ') : 'a change');
    const now = Date.now(), acc = await this.access(), mem = {};
    for (const [, m] of await this.s.list({ prefix: 'm:' })) mem[m.email] = m;
    gs = gs || []; const all = !gs.length || gs.some(g => !g);
    for (const [k, x] of subs) {
      const m = mem[x.email];
      if (!m) { await this.s.delete(k); continue; }   /* no longer in the team: no more pushes (audit 2026-11-29) */
      if (m.role !== 'admin' && m.until && now > m.until) continue;   /* their time has run out: no news */
      if (kinds.every(kk => (all ? [''] : gs).every(g => this.roleIn(m, acc, g, areaK(kk)) === 'none'))) continue;   /* only about what they can see – projects and areas */   /* only about projects they can see */
      if (x.email === by || now - (x.last || 0) < 180e3) continue;   /* not to the one who did it, at most every 3 minutes */
      x.last = now; await this.s.put(k, x);
      const r = await webPush(v, x.sub, { title: team.name, body, tag: 'team', url: '/' }).catch(() => null);
      if (r && (r.status === 404 || r.status === 410)) await this.s.delete(k);
    }
  }

  /* ---------- no history (audit 2026-11-29, JP "fix all the points") ----------
     Once the owner has run the one-time clean-up (tidy, 'tidied'), a daily job keeps it so: deleted records' small marks go after
     30 days, and the file pieces of a project whose every record is deleted (for more than a day) go too. */
  async daily() {
    const now = Date.now(); if (this.dailyRun || now - ((await this.s.get('daily')) || 0) < DAY) return;
    this.dailyRun = 1;
    try { await this.s.put('daily', now); await this.binSweep(now);   /* the bin empties itself whether or not the one-time clean-up was run */
      if (await this.s.get('tidied')) { await this.sweep(now, now + 20000, true); await this.staleUps(now, now + 25000); } } catch (e) {} finally { this.dailyRun = 0; }
  }
  /* a file a contractor started but never finished (the page closed, the line went) is gone after two days – its pieces no longer
     take room on the link or in the team (2026-11-29 review: they stayed for ever) */
  async staleUps(now, until) {
    let used = (await this.s.get('fbytes')) || 0, changed = false;
    for (const [lk, l] of await this.s.list({ prefix: 'u:' })) {
      if (Date.now() > until) break; if (!l || !Array.isArray(l.files)) continue; let lch = false;
      for (const fid of l.files.slice()) { const k = 'uf:' + lk.slice(2) + ':' + fid, f = await this.s.get(k); if (!f || f.done || (f.t || 0) > now - 2 * DAY) continue;
        for (let i = 0; i < (f.n || 0); i++) { const c = await this.cGet(fid, i); if (c) { used -= c.ct.length; await this.cDel(fid, i); } }
        await this.s.delete(k); await this.s.delete('fg:' + fid); l.files = l.files.filter(x => x !== fid); l.bytes = Math.max(0, (l.bytes || 0) - (f.size || 0)); l.n = Math.max(0, (l.n || 0) - 1); lch = changed = true; }
      if (lch) await this.s.put(lk, l);
    }
    if (changed) await this.s.put('fbytes', Math.max(0, used));
  }
  /* groups (projects) with deleted records and no live one, deleted for more than a day */
  async deadGroups(now) {
    const live = new Set(), dead = {};
    for (const [, v] of await this.s.list({ prefix: 'r:' })) { if (!v.g) continue; if (!v.del) live.add(v.g); else dead[v.g] = Math.max(dead[v.g] || 0, v.t || 0); }
    const out = new Set(); for (const g in dead) if (!live.has(g) && dead[g] < now - TOMB) out.add(g);   /* 30 days, like the bin: a restored project gets its files back (was one day) */
    return out;
  }
  async sweep(now, until, prune) {
    let tomb = 0, files = 0, more = false;
    const dead = await this.deadGroups(now); let used = (await this.s.get('fbytes')) || 0;   /* before the marks go: a group is known dead only by its marks */
    for (const [k, g] of await this.s.list({ prefix: 'fg:' })) {
      if (!dead.has(g)) continue; if (Date.now() > until) { more = true; break; }
      const fid = k.slice(3); for (let i = 0; i < MAXCHUNKS; i++) { const c = await this.cGet(fid, i); if (!c) break; used -= (c.ct || '').length; await this.cDel(fid, i); }
      await this.s.delete(k); files++;
    }
    await this.s.put('fbytes', Math.max(0, used));
    if (prune && !more) { const gone = []; for (const [k, v] of await this.s.list({ prefix: 'r:' })) if (v.del && !v.ct && (v.t || 0) < now - TOMB) gone.push(k);
      for (let i = 0; i < gone.length; i += 128) await this.s.delete(gone.slice(i, i + 128)); tomb = gone.length; }
    return { tomb, files, more };
  }
  /* the owner's one-time clean-up: GET counts what would go, POST { go: 1 } removes it (in rounds – call again while more) */
  async tidy(m, b) {
    const now = Date.now(), until = now + 20000, out = { hist: 0, histKB: 0, delFat: 0, delKB: 0, files: 0, more: false };
    let cur = typeof b.cur === 'string' ? b.cur : '';
    while (Date.now() < until) {
      const opt = { prefix: 'h:', limit: 25 }; if (cur) opt.startAfter = cur;
      const pg = await this.s.list(opt); if (!pg.size) { cur = ''; break; }
      const keys = []; for (const [k, v] of pg) { out.hist++; out.histKB += JSON.stringify(v).length / 1024; keys.push(k); cur = k; }
      if (m === 'POST' && b.go) { await this.s.delete(keys); cur = ''; }
    }
    if (cur) { out.more = true; out.cur = cur; }
    else {
      for (const [k, v] of await this.s.list({ prefix: 'r:' })) if (v.del && v.ct) { out.delFat++; out.delKB += JSON.stringify(v).length / 1024;
        if (m === 'POST' && b.go) await this.s.put(k, { id: v.id, k: v.k, del: 1, v: v.v, t: v.t, by: v.by, seq: v.seq, g: v.g }); }
      const dead = await this.deadGroups(now);
      if (m === 'POST' && b.go) { const r = await this.sweep(now, until, false); out.files = r.files; out.more = r.more; if (!r.more) await this.s.put('tidied', now); }
      else for (const [, g] of await this.s.list({ prefix: 'fg:' })) if (dead.has(g)) out.files++;
    }
    out.histKB = Math.round(out.histKB); out.delKB = Math.round(out.delKB); out.tidied = (await this.s.get('tidied')) || 0;
    return json(out);
  }

  /* no change log (JP 2026-11-24 22:57 "I honestly don't want to store logs"): nothing is written; the calls stay so nothing else changes */
  async log() {}
  async wipeLog() { const all = await this.s.list({ prefix: 'l:' }); for (const k of all.keys()) await this.s.delete(k); await this.s.delete('lseq'); }
  async logReset() { await this.wipeLog(); return json({ ok: true }); }
  async upRemove(email, b) {
    const lid = String(b.lid || ''); if (!LID.test(lid)) return json({ error: 'bad link' }, 400);
    const l = await this.s.get('u:' + lid); if (!l) return json({ ok: true });
    const all = !!b.all, fids = all ? l.files.slice() : (Array.isArray(b.fids) ? b.fids.slice(0, 300) : []).filter(f => FID.test(String(f)));
    let used = (await this.s.get('fbytes')) || 0, n = 0;
    for (const fid of fids) {
      const k = 'uf:' + lid + ':' + fid, f = await this.s.get(k); if (!f) continue;
      if (!f.kept) for (let i = 0; i < (f.n || 0); i++) { const c = await this.cGet(fid, i); if (c) { used -= c.ct.length; await this.cDel(fid, i); } }
      await this.s.delete(k); l.files = l.files.filter(x => x !== fid); l.bytes = Math.max(0, l.bytes - (f.kept ? 0 : f.size || 0)); n++;
    }
    if (all) { l.off = 1; l.exp = Math.min(l.exp, Date.now()); }
    await this.s.put('fbytes', Math.max(0, used)); await this.s.put('u:' + lid, l);
    await this.log(email, 'upload-removed', { n });
    return json({ ok: true, removed: n });
  }
  async logList(url) {
    const before = +url.searchParams.get('before') || 0, lim = Math.min(200, +url.searchParams.get('n') || 100);
    const opt = { prefix: 'l:', reverse: true, limit: lim };
    if (before) opt.end = 'l:' + String(before).padStart(9, '0');
    const out = []; for (const [, v] of await this.s.list(opt)) out.push(v);
    return json({ log: out });
  }
}

/* someone's own code list / learning votes: the id comes from their e-mail – the same sum as mineId() in the app */
function ownId(k, email) {
  const e = String(email || '').toLowerCase(); let a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995;
  for (let i = 0; i < e.length; i++) { a = Math.imul(a ^ e.charCodeAt(i), 0x01000193) >>> 0; b = Math.imul(b ^ e.charCodeAt(i), 0x5bd1e995) >>> 0; }
  return (k === 'lrn' ? 'ln' : k === 'here' ? 'hr' : 'mn') + ('0000000' + a.toString(16)).slice(-8) + ('0000000' + b.toString(16)).slice(-8);
}

/* ---------- small helpers ---------- */
function low(s) { return String(s || '').trim().toLowerCase(); }
function str(s, n) { return typeof s === 'string' ? s.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n) : ''; }
function blob(o) { return !!o && typeof o.iv === 'string' && typeof o.ct === 'string' && o.iv.length < 64 && /^[A-Za-z0-9+/=_-]+$/.test(o.ct + o.iv); }
function jwk(o) { return !!o && o.kty === 'EC' && o.crv === 'P-256' && typeof o.x === 'string' && typeof o.y === 'string' && !o.d; }
function logSum(s) { return blob(s) && s.ct.length < 2000 ? { e: s.e, iv: s.iv, ct: s.ct } : undefined; }
function clean(x) { const o = {}; for (const k in x) if (x[k] !== undefined) o[k] = x[k]; return o; }
function hex(u) { return [...u].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function sha(s) { return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))); }

/* ---- Web Push (RFC 8291 + VAPID), as in the /cmd Worker; the key pair is made once and kept in the 'dir' Durable Object ---- */
async function makeVapid(s) {
  const have = await s.get('vapid'); if (have) return have;
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const v = { jwk: await crypto.subtle.exportKey('jwk', kp.privateKey), pub: b64u(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))) };
  await s.put('vapid', v); return v;
}
function b64u(u8) { let s = ''; u8.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function cat(...parts) { const n = parts.reduce((a, p) => a + p.length, 0), out = new Uint8Array(n); let o = 0; parts.forEach(p => { out.set(p, o); o += p.length; }); return out; }
async function hkdf(salt, ikm, info, len) { const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8)); }
async function encryptPush(sub, text) {
  const te = new TextEncoder(), uaPub = bytes(sub.keys.p256dh), auth = bytes(sub.keys.auth);
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
  const ikm = await hkdf(auth, ecdh, cat(te.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(te.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0]), new Uint8Array([asPub.length]), asPub, ct);
}
async function webPush(v, sub, msg) {
  const aud = new URL(sub.endpoint).origin, te = new TextEncoder();
  const h = b64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))), p = b64u(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 50 * 60, sub: 'https://work.jplundberg.com' })));
  const key = await crypto.subtle.importKey('jwk', v.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(h + '.' + p)));
  return fetch(sub.endpoint, { method: 'POST', body: await encryptPush(sub, JSON.stringify(msg)), headers: { 'Authorization': 'vapid t=' + h + '.' + p + '.' + b64u(sig) + ', k=' + v.pub, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', 'TTL': '3600', 'Urgency': 'normal' } });
}

/* ---- Cloudflare Access token check (RS256 JWT), as in the /cmd Worker ---- */
let certCache = { at: 0, keys: [] };
async function verifyAccess(request, env) {
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return { ok: false, reason: 'no Access token' };
  const [h, p, s] = token.split('.');
  if (!h || !p || !s) return { ok: false, reason: 'malformed token' };
  const header = JSON.parse(dec(h)), payload = JSON.parse(dec(p));
  const team = env.TEAM_DOMAIN.trim().replace(/\/+$/, ''), wantAud = env.POLICY_AUD.trim();
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (payload.iss !== team) return { ok: false, reason: 'TEAM_DOMAIN does not match' };
  if (!aud.includes(wantAud)) return { ok: false, reason: 'POLICY_AUD does not match' };
  if (!payload.exp || payload.exp * 1000 < Date.now()) return { ok: false, reason: 'login expired, reload the page' };
  if (Date.now() - certCache.at > 3600e3 || !certCache.keys.some(k => k.kid === header.kid)) {
    const res = await fetch(team + '/cdn-cgi/access/certs');
    certCache = { at: Date.now(), keys: (await res.json()).keys || [] };
  }
  const k = certCache.keys.find(x => x.kid === header.kid);
  if (!k) return { ok: false, reason: 'signing key not found' };
  const { alg, use, kid, ...pub } = k;
  const key = await crypto.subtle.importKey('jwk', pub, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, bytes(s), new TextEncoder().encode(h + '.' + p));
  return valid ? { ok: true, email: payload.email ? String(payload.email) : '' } : { ok: false, reason: 'bad signature' };
}
function b64url(s) { return s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '='); }
function dec(s) { return new TextDecoder().decode(bytes(s)); }
function bytes(s) { return Uint8Array.from(atob(b64url(s)), c => c.charCodeAt(0)); }
