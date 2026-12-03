/* Vedlikehold (JP 2026-12-03 22:23, preview https://claude.ai/artifact/WCLjP9x48ZWu6UG7nKmqsT approved):
   the portfolio is the start page; each building has its page with the maintenance plan and the LCC analysis (lcc.js, in #lccRoot under this page).
   The plan reads the latest befaring's tiltak (TeamInsp.planOf) and what was imported from a file (the building's lcc record, d.vp.imp);
   "Vent 3 år" is kept on the same record (d.vp.wait). Norwegian only, like LCC (English before it opens to the whole team). */
(function () {
  let H = null, R = null, inited = false;
  const V = { k: 'now', pv: 'rank', q: '', f: 'all', all: false, cmp: [], grp: 'when', span: 10, wy: 3, mode: {} };
  const PY = { now: 0, y1: 1, y3: 3, y5: 5, y10: 10, watch: 10 };
  const WH = [[0, 'Nå', 'bad'], [1, 'Innen 1 år', 'soon'], [3, 'Innen 3 år', 'soon'], [5, 'Innen 5 år', 'plan'], [99, 'Senere', 'na']];
  const Y0 = new Date().getFullYear();
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = v => Math.round(+v || 0).toLocaleString('nb-NO');
  const mill = v => ((+v || 0) / 1e6).toLocaleString('nb-NO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const $ = s => R.querySelector(s), $$ = s => [...R.querySelectorAll(s)];
  const recs = () => H.recs();
  const list = k => Object.values(recs()).filter(r => r && r.k === k && !r.del && r.d);
  const lcId = id => 'lc' + String(id).slice(2);
  const gone = d => d.st === 'so' || d.st === 'rv';
  const BST = { ib: ['I bruk', 'ok'], ub: ['Under bygging', 'plan'], so: ['Solgt', 'na'], rv: ['Revet', 'na'] };
  const LST = { utkast: ['Utkast', 'na'], til: ['Til godkjenning', 'soon'], ok: ['Godkjent', 'ok'] };
  const tag = (t, c) => `<span class="stt stt-${c}">${esc(t)}</span>`;
  const route = () => { const m = location.hash.match(/^#lcc=([a-z0-9]+)(&a)?/i); if (!m) return ''; if (m[2]) { V.mode[m[1]] = 'lcc'; history.replaceState(null, '', '#lcc=' + m[1]); } return m[1]; };

  /* ---------- data ---------- */
  function vpOf(id) { const r = recs()[lcId(id)]; return (r && !r.del && r.d && r.d.vp) || {}; }
  function bfOf(b) { const no = String(b.d.bid || ''); return list('insp').filter(x => x.d.v === 2 && (x.d.bld === b.id || (no && String(x.d.bid || '') === no))).sort((x, y) => String(y.d.date || '').localeCompare(String(x.d.date || '')) || (y.t || 0) - (x.t || 0))[0] || null; }
  function items(b) { const out = [], bf = bfOf(b), vp = vpOf(b.id), w = vp.wait || {};
    if (bf && window.TeamInsp && window.TeamInsp.planOf) window.TeamInsp.planOf(bf.id).forEach((t, i) => { const key = t.fid + '|' + i; out.push({ key, code: String(t.code || ''), part: t.part || '', a: t.a, kr: t.kr, y: (PY[t.p] != null ? PY[t.p] : 5), tg: t.tg, why: t.why, src: 'bf' }); });
    const have = {}; out.forEach(t => { have[t.code.slice(0, 3)] = 1; });
    (vp.imp || []).forEach((t, i) => { const c = String(t.c || ''); if (bf && have[c.slice(0, 3)]) return;   /* where the befaring has the part, the befaring wins */
      out.push({ key: 'imp|' + i, code: c, part: t.n || '', a: t.a || '', kr: +t.kr || 0, y: t.yr ? Math.max(0, +t.yr - Y0) : (PY[t.p] != null ? PY[t.p] : 5), tg: t.tg, why: '', src: 'file', late: t.yr && +t.yr < Y0 }); });
    out.forEach(t => { t.w = w[t.key] ? 3 : 0; t.yy = t.y + t.w; });
    return out; }
  function est(b, bf) { bf = bf === undefined ? bfOf(b) : bf; if (!bf) return true; const d = String(bf.d.date || ''); return d && +d.slice(0, 4) < Y0 - 2; }
  function sums(b) { const it = items(b), bta = +b.d.bta || 0, sum = f => it.filter(f).reduce((s, t) => s + t.kr, 0);
    const now = sum(t => t.yy === 0), f5 = sum(t => t.yy <= 5), y10 = sum(t => t.yy < 10), late = sum(t => t.late);
    return { it, now, f5, y10, avg: y10 / 10, m2: bta ? now / bta : 0, am2: bta ? y10 / 10 / bta : 0, late, tg3: it.filter(t => String(t.tg) === '3').length, n0: it.filter(t => t.yy === 0).length }; }
  function blds() { return list('bld'); }
  function props() { const m = {}; blds().forEach(r => { const e = String(r.d.eid || '') || '-'; (m[e] = m[e] || { eid: e, en: r.d.en || (e === '-' ? 'Uten eiendomsnummer' : e), by: [] }).by.push(r); }); return m; }
  function typeAvg(ns) { const L = blds().filter(r => r.d.ns === ns && !gone(r.d) && +r.d.bta && sums(r).it.length); if (L.length < 2) return null; const a = L.map(r => sums(r));   /* only buildings that have numbers – an empty one would make every other look expensive */ return { n: L.length, am2: a.reduce((s, x) => s + x.y10 / 10, 0) / L.reduce((s, r) => s + (+r.d.bta), 0), m2: a.reduce((s, x) => s + x.now, 0) / L.reduce((s, r) => s + (+r.d.bta), 0) }; }
  const label = d => (d.bn || 'Bygg') + (d.bid ? ' · ' + d.bid : '');
  const typeOf = d => d.ns ? d.ns + ' ' + (d.type || '') : (d.type || '');

  /* ---------- mount ---------- */
  function mount(el, host) { H = host; R = el; el.classList.add('vhx');
    if (!inited) { inited = true; window.addEventListener('hashchange', () => { if (R && R.isConnected && /^#lcc/.test(location.hash)) draw(); }); attach(); }
    if (H.docsReady) H.docsReady(); if (H.inspReady) H.inspReady().then(() => { if (R && R.isConnected) draw(); });
    draw(); }
  function refresh() { if (!R || !R.isConnected) return; const a = document.activeElement; if (a && R.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; draw(); }
  function draw() { if (!R || !R.isConnected) return; const id = route(), b = id && recs()[id];
    const lr = document.getElementById('lccRoot');
    if (id && b && !b.del && b.d) building(b, lr); else { if (lr) lr.hidden = true; portfolio(); } }

  /* ---------- the portfolio ---------- */
  function fit(r) { const d = r.d, q = V.q.toLowerCase(); if (q && ![d.adr, d.bn, d.bid, d.eid, d.en, d.type, d.ns].join(' ').toLowerCase().includes(q)) return false;
    if (V.f === 'so') return gone(d); if (gone(d)) return false; if (V.f === 'tg3') return sums(r).tg3 > 0; if (V.f === 'est') return est(r); if (/^g\d$/.test(V.f)) return String(d.ns || '')[0] === V.f[1]; if (/^\d{3}$/.test(V.f)) return d.ns === V.f; return true; }
  function fOpts() { const L = blds().filter(r => !gone(r.d)), gs = {}; L.forEach(r => { const c = String(r.d.ns || ''); if (!c) return; (gs[c[0]] = gs[c[0]] || {})[c] = ((gs[c[0]] || {})[c] || 0) + 1; });
    const G = { 1: 'Bolig', 2: 'Industri og lager', 3: 'Kontor og forretning', 4: 'Samferdsel', 5: 'Hotell og restaurant', 6: 'Undervisning, kultur og idrett', 7: 'Helse', 8: 'Beredskap mv.' };
    return `<option value="all">Alle bygg</option><option value="tg3">Med TG3</option><option value="est">Bare anslag</option>` + Object.keys(gs).sort().map(g => `<optgroup label="${g} ${G[g] || ''} (NS 3457-3)"><option value="g${g}">Alle i ${g} ${G[g] || ''}</option>${Object.keys(gs[g]).sort().map(c => `<option value="${c}">${c} ${esc((L.find(r => r.d.ns === c) || {}).d.type || '')} (${gs[g][c]})</option>`).join('')}</optgroup>`).join('') + `<option value="so">Solgt / revet</option>`; }
  function portfolio() {
    const L = blds().filter(r => !gone(r.d)), S = L.map(r => [r, sums(r)]), ne = Object.keys(props()).length;
    const tn = S.reduce((s, x) => s + x[1].now, 0), t5 = S.reduce((s, x) => s + x[1].f5, 0), ES = L.filter(r => est(r)).length;
    const v = (x) => V.k === 'now' ? x[1].now : V.k === 'm2' ? x[1].m2 : x[1].f5;
    const rows = blds().filter(fit).map(r => [r, sums(r)]).sort((a, b) => (!!b[1].it.length - !!a[1].it.length) || v(b) - v(a)), mx = rows.length ? v(rows[0]) || 1 : 1;
    const can = H.can('bld'), canL = H.can('lcc');
    let h = `<div class="vh-top"><div><p class="t-kick">Vedlikehold</p><h1 class="vh-h1">Portefølje</h1><p class="vh-live">${L.length} bygg på ${ne} eiendommer · <b>${S.reduce((s, x) => s + x[1].n0, 0)} tiltak må gjøres nå</b> · ${ES} bygg med anslag</p></div><span class="vh-sp"></span>${can ? '<button class="t-btn ghost sm" type="button" data-vh="new">+ Nytt bygg</button>' : ''}${canL ? '<button class="t-btn ghost sm" type="button" data-vh="up" data-to="port">Last opp fil …</button>' : ''}</div>`;
    h += `<div class="vh-tiles"><div class="vh-tile"><small>Bygg</small><b>${L.length} <i>bygg</i></b><small>på ${ne} eiendommer</small></div><div class="vh-tile"><small>Må gjøres nå</small><b>${mill(tn)} <i>mill. kr</i></b><small>tiltak med prioritet «nå»</small></div><div class="vh-tile"><small>Neste 5 år</small><b>${mill(t5)} <i>mill. kr</i></b><small>planlagte tiltak</small></div><div class="vh-tile"><small>Med anslag</small><b>${ES} <i>bygg</i></b><small>fra fil, eldre befaring eller ingen</small></div></div>`;
    if (!blds().length) h += `<div class="t-card"><p class="t-empty">Ingen bygg ennå. ${can ? 'Legg til et bygg, eller last opp en porteføljefil.' : ''}</p></div>`;
    else { h += `<section class="t-card"><div class="vh-ch"><h2>Hvor pengene trengs mest</h2><span class="vh-sp"></span><div class="vh-seg" data-vhseg="pv"><button type="button" data-v="rank"${V.pv === 'rank' ? ' class="on"' : ''}>Rangert</button><button type="button" data-v="prop"${V.pv === 'prop' ? ' class="on"' : ''}>Etter eiendom</button></div><div class="vh-seg" data-vhseg="k"><button type="button" data-v="now"${V.k === 'now' ? ' class="on"' : ''}>Må gjøres nå</button><button type="button" data-v="m2"${V.k === 'm2' ? ' class="on"' : ''}>Per m²</button><button type="button" data-v="f5"${V.k === 'f5' ? ' class="on"' : ''}>Neste 5 år</button></div></div>
      <div class="vh-tools"><span class="t-bgsrch"><input type="search" data-vhq placeholder="Søk adresse, eiendom, byggnummer, type …" value="${esc(V.q)}" aria-label="Søk i byggene"></span><select data-vhf aria-label="Filter">${fOpts()}</select></div><div class="vh-list">`;
      if (!rows.length) h += '<p class="t-empty">Ingen bygg passer.</p>';
      else if (V.pv === 'rank') { const show = V.all || V.q ? rows : rows.slice(0, 15); h += show.map((x, k) => prow(x, k + 1, v, mx)).join(''); if (show.length < rows.length) h += `<button type="button" class="vh-more" data-vh="all">Vis alle ${rows.length} bygg</button>`; }
      else { const g = {}; rows.forEach(x => { const e = String(x[0].d.eid || '') || '-'; (g[e] = g[e] || []).push(x); }); const P = props();
        h += Object.keys(g).sort((a, b) => g[b].reduce((s, x) => s + v(x), 0) - g[a].reduce((s, x) => s + v(x), 0)).map(e => { const sum = g[e].reduce((s, x) => s + (V.k === 'm2' ? x[1].now : v(x)), 0);
          return `<button type="button" class="vh-pg" data-vhprop="${esc(e)}"><span><b>${esc(P[e] ? P[e].en : e)}</b> <small>· ${e === '-' ? 'uten eiendomsnummer' : 'eiendom ' + esc(e)} · ${g[e].length} bygg${g[e].some(x => est(x[0])) ? ' · noen anslag' : ''}</small></span><span class="vh-kr">${nf(sum)} kr</span><span class="vh-car">›</span></button>`; }).join(''); }
      h += `</div><div class="vh-cmpbar" hidden></div><p class="t-small">Kryss av 2–4 bygg for å sammenligne dem. Klikk et bygg for å åpne vedlikeholdsplanen. «Anslag» = tallene kommer fra en fil, en befaring eldre enn 2 år, eller det finnes ingen.</p></section>`; }
    R.innerHTML = h; const f = $('[data-vhf]'); if (f) f.value = V.f; cmpBar(); }
  function prow(x, k, v, mx) { const r = x[0], d = r.d, s = x[1], e = est(r), bf = bfOf(r);
    return `<div class="vh-row" data-vhb="${r.id}"><label class="vh-ck" title="Velg for å sammenligne"><input type="checkbox" data-vhcmp="${r.id}"${V.cmp.includes(r.id) ? ' checked' : ''}><b>${k}</b></label><span class="vh-rn"><b>${esc(d.adr || d.en || '')} · ${esc(label(d))}</b><small>${esc([typeOf(d), d.bta ? nf(d.bta) + ' m²' : '', bf ? 'befaring ' + (bf.d.date ? H.fmtDate(bf.d.date) : '') : vpOf(r.id).imp ? 'fra fil' : 'ingen befaring'].filter(Boolean).join(' · '))}${e ? ' ' + tag('anslag', 'soon') : ''}</small></span>${s.it.length ? `<span class="vh-kr">${V.k === 'm2' ? nf(s.m2) + ' kr/m²' : nf(v(x)) + ' kr'}</span><span class="vh-o">${V.k === 'm2' ? nf(s.now) + ' kr' : nf(s.m2) + ' kr/m²'}</span>` : '<span class="vh-kr vh-none">Ingen tall</span><span class="vh-o"></span>'}<span class="vh-bar"><i style="width:${Math.max(1, v(x) / mx * 100)}%"></i></span></div>`; }
  function cmpBar() { const el = $('.vh-cmpbar'); if (!el) return; V.cmp = V.cmp.filter(id => recs()[id] && !recs()[id].del); el.hidden = !V.cmp.length;
    el.innerHTML = V.cmp.length ? `<b>${V.cmp.length} valgt</b><span class="vh-cmpn">${V.cmp.map(id => esc(label(recs()[id].d))).join(', ')}</span><span class="vh-sp"></span><button type="button" class="t-inlink" data-vh="cmpclr">Fjern valget</button><button type="button" class="t-btn sm" data-vh="cmp"${V.cmp.length < 2 ? ' disabled' : ''}>Sammenlign</button>` : ''; }
  function cmpSheet() { const L = V.cmp.map(id => recs()[id]).filter(Boolean), S = L.map(sums);
    const rows = [['Brukes som', (r) => typeOf(r.d) || '–'], ['BTA', r => r.d.bta ? nf(r.d.bta) + ' m²' : '–'], ['Tatt i bruk', r => r.d.year || '–'], ['Må gjøres nå', (r, s) => s.now, 'kr'], ['Per m² nå', (r, s) => s.m2, 'kr/m²'], ['Neste 5 år', (r, s) => s.f5, 'kr'], ['Snitt per år (10 år)', (r, s) => s.avg, 'kr/år'], ['Snitt per m² per år', (r, s) => s.am2, 'kr/m² år'], ['Mot snittet for typen', (r, s) => { const a = typeAvg(r.d.ns); return a && a.am2 ? Math.round((s.am2 / a.am2 - 1) * 100) : null; }, '%'], ['TG3-tiltak', (r, s) => s.tg3, ''], ['Tallene kommer fra', r => { const bf = bfOf(r); return bf ? 'befaring ' + (bf.d.date ? H.fmtDate(bf.d.date) : '') : vpOf(r.id).imp ? 'fil (anslag)' : 'ingen'; }]];
    const same = new Set(L.map(r => r.d.ns || '')).size === 1;
    const body = `<h2>Sammenlign ${L.length} bygg</h2><p class="t-small">${same ? 'Samme bygningstype – tallene kan sammenlignes direkte.' : '<span style="color:var(--warn)">Ulike bygningstyper – se helst på tallene per m².</span>'}</p><div class="vh-cmpw"><table class="vh-cmpt"><thead><tr><th></th>${L.map(r => `<th><button type="button" class="t-inlink" data-vhgo="${r.id}">${esc(r.d.adr || r.d.en || '')}</button><small>${esc(label(r.d))}</small></th>`).join('')}</tr></thead><tbody>${rows.map(row => { const vals = L.map((r, i) => row[1](r, S[i])), nums = vals.filter(x => typeof x === 'number'), mn = Math.min(...nums), mx = Math.max(...nums);
      return `<tr><td>${row[0]}</td>${vals.map(x => { if (typeof x !== 'number' || row[2] == null) return `<td>${esc(x == null ? '–' : x)}</td>`; const cl = nums.length > 1 && mn !== mx ? (x === mn ? 'lo' : x === mx ? 'hi' : '') : ''; return `<td class="${cl}">${row[2] === '%' ? (x > 0 ? '+' : '') + x + ' %' : nf(x) + (row[2] ? ' ' + row[2] : '')}</td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div><p class="t-small">Grønt = lavest, rødt = høyest i raden. «Mot snittet for typen» sammenligner med alle bygg med samme NS 3457-3-kode.</p>`;
    H.sheet(body, 't-isheet vh-wide vhs'); }
  function propSheet(e) { const P = props()[e]; if (!P) return; const L = P.by.filter(r => !gone(r.d)).map(r => [r, sums(r)]).sort((a, b) => b[1].now - a[1].now), now = L.reduce((s, x) => s + x[1].now, 0), f5 = L.reduce((s, x) => s + x[1].f5, 0), m2 = L.reduce((s, x) => s + (+x[0].d.bta || 0), 0), mx = L.length ? L[0][1].now || 1 : 1;
    H.sheet(`<p class="t-kick">${e === '-' ? 'Uten eiendomsnummer' : 'Eiendom ' + esc(e)}</p><h2>${esc(P.en)}</h2><p class="t-small">${L.length} bygg · ${nf(m2)} m² BTA${L.some(x => est(x[0])) ? ' · noen tall er anslag' : ''}</p>
      <div class="vh-tiles vh-t3"><div class="vh-tile"><small>Må gjøres nå</small><b>${mill(now)} <i>mill. kr</i></b></div><div class="vh-tile"><small>Neste 5 år</small><b>${mill(f5)} <i>mill. kr</i></b></div><div class="vh-tile"><small>Per m² nå</small><b>${m2 ? nf(now / m2) : '–'} <i>kr/m²</i></b></div></div>
      <div class="vh-list">${L.map((x, k) => `<button type="button" class="vh-row vh-row4" data-vhgo="${x[0].id}"><b class="vh-n">${k + 1}</b><span class="vh-rn"><b>${esc(label(x[0].d))}</b><small>${esc([typeOf(x[0].d), x[0].d.bta ? nf(x[0].d.bta) + ' m²' : ''].filter(Boolean).join(' · '))}${est(x[0]) ? ' ' + tag('anslag', 'soon') : ''}</small></span><span class="vh-kr">${nf(x[1].now)} kr</span><span class="vh-bar"><i style="width:${Math.max(1, x[1].now / mx * 100)}%"></i></span></button>`).join('')}</div>
      <div class="t-btns">${H.can('bld') ? `<button class="t-btn ghost sm" type="button" data-vh="new" data-eid="${esc(e)}">+ Nytt bygg på eiendommen</button>` : ''}</div>`, 't-isheet vhs'); }

  /* ---------- one building ---------- */
  function building(b, lr) { const d = b.d, s = sums(b), bf = bfOf(b), vp = vpOf(b.id), mode = V.mode[b.id] || 'vp', L = recs()[lcId(b.id)], ls0 = (L && !L.del && L.d && L.d.st && L.d.st.ST && L.d.st.ST.s) || 'utkast', TL = window.TeamLcc, lm = TL && TL.cur && TL.cur() === b.id && TL.menu(), ls = LST[lm && lm.st] ? lm.st : LST[ls0] ? ls0 : 'utkast';
    const ps = H.bldProjects ? H.bldProjects(String(d.bid || ''), b.id) : [], ins = list('insp').filter(x => x.d.v === 2 && (x.d.bld === b.id || (d.bid && String(x.d.bid || '') === String(d.bid))));
    let h = `<a class="vh-back" href="#lcc">‹ Portefølje</a><p class="t-kick">${esc([d.eid ? 'Eiendom ' + d.eid : '', d.bn, d.bid ? 'bygg ' + d.bid : ''].filter(Boolean).join(' · '))}</p>
      <div class="vh-th"><h1 class="vh-h1">${esc(d.adr || d.en || label(d))}</h1>${tag(BST[d.st || 'ib'][0], BST[d.st || 'ib'][1])}${tag('LCC: ' + LST[ls][0], LST[ls][1])}<span class="vh-sp"></span><span class="t-bkw"><button type="button" class="t-btn ghost sm vh-sw" data-vh="sw"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5h9l-2.5-2.5M13 11H4l2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Bytt bygg</button></span><span class="t-bkw"><button type="button" class="t-bkmore" data-vh="more" aria-label="Mer for bygget">⋯</button></span></div>
      <p class="vh-live">${esc([typeOf(d), d.bta ? nf(d.bta) + ' m² BTA' : '', d.year ? 'tatt i bruk ' + d.year : ''].filter(Boolean).join(' · '))}${s.n0 ? ` · <b>${s.n0} tiltak må gjøres nå</b>` : ''}${s.it.length ? ` · snitt <b>${nf(s.avg)} kr i året</b> de neste 10 årene` : ''} · <a href="#bg=${b.id}">${ps.length} ${ps.length === 1 ? 'prosjekt' : 'prosjekter'}</a> · <a href="#bg=${b.id}">${ins.length} ${ins.length === 1 ? 'befaring' : 'befaringer'}</a></p>
      <div class="vh-mode" role="tablist"><button type="button" data-vhmode="vp"${mode === 'vp' ? ' class="on"' : ''}><b>Vedlikeholdsplan</b><small>Hva koster bygget, og hva gjør vi først</small></button><button type="button" data-vhmode="lcc"${mode === 'lcc' ? ' class="on"' : ''}><b>LCC-analyse</b><small>Full analyse og rapport etter standardene</small></button></div>`;
    if (mode === 'vp') h += plan(b, s, bf, vp);
    R.innerHTML = h;
    if (lr) { lr.hidden = mode !== 'lcc'; lr.classList.add('lcx-vh'); if (TL && TL.open && (!TL.cur || TL.cur() !== b.id)) TL.open(b.id); }
    if (mode === 'vp') { chart(s); what(s); } }
  function plan(b, s, bf, vp) { const d = b.d, a = typeAvg(d.ns), dv = a && a.am2 ? Math.round((s.am2 / a.am2 - 1) * 100) : null, canL = H.can('lcc');
    const src = bf ? `<span>●</span><span>Tallene kommer fra befaringen <b>${esc(bf.d.name || 'Befaring')}</b>${bf.d.date ? ' · ' + H.fmtDate(bf.d.date) : ''}${(vp.imp || []).length ? ' · noen tiltak <span class="vh-ff">fra fil</span>' : ''}</span>` : (vp.imp || []).length ? `<span>▤</span><span>Tallene kommer fra fila <b>${esc(vp.src || 'opplastet fil')}</b>${vp.at ? ' (lastet opp ' + H.fmtDate(String(vp.at).slice(0, 10)) + ')' : ''} · merket <span class="vh-ff">fra fil</span> til en befaring tar over</span>` : `<span>○</span><span>Ingen tall ennå – start en befaring eller last opp en tilstandsrapport eller vedlikeholdsplan.</span>`;
    let h = `<div class="vh-src${bf ? '' : ' file'}">${src}<span class="vh-sp"></span>${canL ? '<button class="t-btn ghost sm" type="button" data-vh="up" data-to="b">Last opp fil …</button>' : ''}${bf ? `<a class="t-inlink" href="#in=${bf.id}">Åpne befaringen ›</a>` : ''}</div>`;
    if (!s.it.length) return h + `<div class="t-card vh-empty"><h2>Ingen vedlikeholdsplan ennå</h2><p>Planen bygger seg selv fra tiltakene i byggets siste befaring. Har dere en tilstandsrapport eller en plan i Excel, kan den lastes opp i stedet.</p><div class="t-btns">${H.can('insp') ? `<button class="t-btn sm" type="button" data-vh="newinsp">Start en befaring</button>` : ''}${canL ? '<button class="t-btn ghost sm" type="button" data-vh="up" data-to="b">Last opp fil …</button>' : ''}</div></div>`;
    h += `<div class="vh-tiles"><div class="vh-tile"><small>Må gjøres nå</small><b>${mill(s.now)} <i>mill. kr</i></b><small>${s.n0} tiltak</small></div><div class="vh-tile"><small>Neste 5 år</small><b>${mill(s.f5)} <i>mill. kr</i></b><small>${s.it.filter(t => t.yy <= 5).length} tiltak</small></div><div class="vh-tile"><small>Snitt per år (10 år)</small><b>${nf(s.avg)} <i>kr/år</i></b><small>${d.bta ? nf(s.am2) + ' kr/m²' : 'BTA mangler'}${dv != null ? ` · <span class="vh-vs ${dv > 0 ? 'up' : 'dn'}">${dv > 0 ? '+' : ''}${dv} % mot ${a.n} bygg av typen ${esc(d.ns)}</span>` : ''}</small></div><div class="vh-tile"><small>Etterslep</small><b>${mill(s.late)} <i>mill. kr</i></b><small>tiltak med år som er passert</small></div></div>`;
    if (!s.it.length) return h + '<div class="t-card"><p class="t-empty">Ingen tiltak ennå.</p></div>';
    h += `<div class="vh-g2"><section class="t-card"><div class="vh-ch"><h2>Når trengs pengene</h2><span class="vh-sp"></span><div class="vh-seg" data-vhseg="span"><button type="button" data-v="10"${V.span === 10 ? ' class="on"' : ''}>10 år</button><button type="button" data-v="20"${V.span === 20 ? ' class="on"' : ''}>20 år</button></div></div><div class="vh-chart"></div><div class="vh-leg"><span style="--c:var(--bad)">Nå</span><span style="--c:var(--warn)">Planlagte tiltak</span></div></section>
      <section class="t-card"><div class="vh-ch"><h2>Hva om vi venter?</h2></div><div class="vh-what"><label>Utsett tiltakene som må gjøres nå med <b class="vh-wyv"></b><input type="range" min="0" max="10" value="${V.wy}" data-vhwy></label><div class="vh-wn"><div><small>Om vi gjør det nå</small><b class="vh-w0"></b></div><div><small>Om vi venter</small><b class="vh-w1"></b></div></div><p class="vh-wd"></p></div><p class="t-small">Anslag: skadene sprer seg (følgeskader, ca. 8 % per år etter det første) og prisene stiger (3,5 % per år). Satsene kan endres i LCC-analysen.</p></section></div>`;
    const keyOf = V.grp === 'when' ? (t => WH.find(w => t.yy <= w[0])[1]) : (t => (t.code || '').slice(0, 2) + ' ' + (t.part || '')), order = V.grp === 'when' ? WH.map(w => w[1]) : [...new Set(s.it.slice().sort((x, y) => String(x.code).localeCompare(String(y.code))).map(keyOf))];
    h += `<section class="t-card"><div class="vh-ch"><h2>Tiltakene</h2><span class="vh-sp"></span><div class="vh-seg" data-vhseg="grp"><button type="button" data-v="when"${V.grp === 'when' ? ' class="on"' : ''}>Etter når</button><button type="button" data-v="part"${V.grp === 'part' ? ' class="on"' : ''}>Etter bygningsdel</button></div></div>` +
      order.map(k => { const g = s.it.filter(t => keyOf(t) === k); if (!g.length) return ''; const w = WH.find(x => x[1] === k);
        return `<div class="vh-grp"><p>${w ? tag(k, w[2]) : `<b>${esc(k)}</b>`} <span class="t-small">${g.length} tiltak · ${nf(g.reduce((s2, t) => s2 + t.kr, 0))} kr</span></p>` + g.map(t => `<div class="vh-trow"><b class="vh-code">${esc(t.code)}</b><span class="vh-rn"><b>${esc(t.part || t.a)}${t.src === 'file' ? '<span class="vh-ff">fra fil</span>' : ''}</b><small>${esc(t.a && t.part ? t.a : t.why || '')}${t.w ? ' · <b class="vh-wt">utsatt 3 år</b>' : ''}</small></span>${t.tg != null && t.tg !== '' ? tag('TG' + t.tg, String(t.tg) === '3' ? 'bad' : String(t.tg) === '2' ? 'soon' : 'ok') : '<span></span>'}<span class="vh-kr">${nf(t.kr)} kr<small>${Y0 + t.yy}</small></span>${canL ? `<button type="button" class="vh-wait${t.w ? ' on' : ''}" data-vhwait="${esc(t.key)}">${t.w ? 'Angre' : 'Vent 3 år'}</button>` : '<span></span>'}</div>`).join('') + '</div>'; }).join('') +
      `<p class="t-small">«Vent 3 år» flytter tiltaket i planen og viser hva det gjør med tallene. Ingenting endres i befaringen.</p></section>`;
    return h; }
  function chart(s) { const el = $('.vh-chart'); if (!el) return; const n = V.span, cols = [];
    for (let i = 0; i < n; i++) cols.push([i === 0 ? s.it.filter(t => t.yy === 0).reduce((a, t) => a + t.kr, 0) : 0, s.it.filter(t => t.yy === i && i > 0).reduce((a, t) => a + t.kr, 0), i]);
    const mx = Math.max(1, ...cols.map(c => c[0] + c[1]));
    el.innerHTML = cols.map(c => `<div class="vh-col" title="${Y0 + c[2]}: ${nf(c[0] + c[1])} kr"><i style="height:${c[1] / mx * 160}px;background:var(--warn)"></i><i style="height:${c[0] / mx * 160}px;background:var(--bad)"></i><em>${c[2] % 2 ? '' : Y0 + c[2]}</em></div>`).join(''); }
  function what(s) { const y = V.wy, base = s.it.filter(t => t.y === 0).reduce((a, t) => a + t.kr, 0), extra = Math.round(base * (Math.pow(1.035, y) - 1) + (y >= 2 ? base * 0.08 * (y - 1) : 0));
    const q = c => $(c); if (!q('.vh-wyv')) return; q('.vh-wyv').textContent = y === 0 ? '0 år (gjør det nå)' : y + ' år'; q('.vh-w0').textContent = mill(base) + ' mill. kr'; q('.vh-w1').textContent = mill(base + extra) + ' mill. kr';
    q('.vh-wd').innerHTML = base ? `Det koster <b class="vh-wt">${extra ? '+' : ''}${nf(extra)} kr</b> mer.` : 'Ingen tiltak med prioritet «nå».'; }
  function swPop(btn) { const cur = route(), L = blds().filter(r => !gone(r.d)).map(r => [r, sums(r)]).sort((a, b) => b[1].now - a[1].now); let rec = []; try { rec = JSON.parse(localStorage.getItem('team.vh.rec') || '[]'); } catch (e) {}
    const P = props(), g = {}; L.forEach(x => { const e = String(x[0].d.eid || '') || '-'; (g[e] = g[e] || []).push(x); });
    const pop = document.createElement('div'); pop.className = 't-bkpop vh-swpop';
    pop.innerHTML = `<span class="t-bkq"><input type="search" placeholder="Søk adresse, byggnummer, eiendom …" data-vhswq></span><div class="t-bkl">${rec.filter(id => id !== cur && recs()[id] && !recs()[id].del).slice(0, 3).map((id, i) => (i ? '' : '<p class="t-bkph">Sist åpnet</p>') + `<button type="button" class="t-bkpi" data-vhgo="${id}" data-t="${esc(Object.values(recs()[id].d).join(' ').toLowerCase())}"><b>${esc(recs()[id].d.adr || recs()[id].d.en || '')} · ${esc(label(recs()[id].d))}</b></button>`).join('')}${Object.keys(g).map(e => `<div data-vhg><p class="t-bkph">${esc(P[e].en)}${e !== '-' ? ' · ' + esc(e) : ''}</p>${g[e].map(x => `<button type="button" class="t-bkpi${x[0].id === cur ? ' cur' : ''}" data-vhgo="${x[0].id}" data-t="${esc([x[0].d.adr, x[0].d.bn, x[0].d.bid, x[0].d.eid, x[0].d.en].join(' ').toLowerCase())}"><span class="vh-rn"><b>${esc(label(x[0].d))}</b><small>${esc(typeOf(x[0].d))}</small></span><span class="vh-kr">${nf(x[1].now)} kr</span></button>`).join('')}</div>`).join('')}</div><button type="button" class="t-inlink vh-swall" data-vhgo="">Hele porteføljen (${L.length} bygg) ›</button>`;
    btn.parentNode.appendChild(pop); setTimeout(() => { const i = pop.querySelector('input'); i && i.focus(); }, 0); }
  function closePops() { document.querySelectorAll('.vh-swpop').forEach(p => p.remove()); }
  function go(id) { closePops(); if (id) { let rec = []; try { rec = JSON.parse(localStorage.getItem('team.vh.rec') || '[]'); } catch (e) {} rec = [id].concat(rec.filter(x => x !== id)).slice(0, 6); try { localStorage.setItem('team.vh.rec', JSON.stringify(rec)); } catch (e) {} }
    location.hash = id ? '#lcc=' + id : '#lcc'; scrollTo(0, 0); }
  async function setVp(id, fn) { const k = lcId(id), r = recs()[k], d = Object.assign({}, (r && !r.del && r.d) || { bid: id }), vp = Object.assign({}, d.vp || {}); fn(vp); d.vp = vp; if (!d.bid) d.bid = id; return H.put('lcc', k, d); }

  /* ---------- upload: a condition survey, a maintenance plan, or a portfolio file ---------- */
  let UP = null;
  const KINDS = { tr: ['Tilstandsrapport', 'Excel/CSV med NS-kode, TG, tiltak og kostnad'], vp: ['Vedlikeholdsplan', 'Én rad per tiltak med år og kostnad'], port: ['Porteføljefil', 'Mange bygg i én fil'] };
  const FIELDS = { tr: [['c', 'Anlegg / NS-kode', /^(anlegg\s*nr\.?|ns[\s-]*(3451|kode)?|kode|bygningsdel\s*(nr|kode)|nr\.?)$/i], ['n', 'Bygningsdel', /^(anleggsnavn|bygningsdel|navn)$/i], ['tg', 'Tilstandsgrad', /^(tilstandsgrad|tg)$/i], ['a', 'Tiltak', /^tiltak/i], ['kr', 'Kostnad (kr)', /kostnad|bel[øo]p|kr/i], ['yr', 'År', /^(år|utf[øo]res|planlagt\s*år|year)/i]],
    vp: [['c', 'NS-kode', /^(ns|kode|bygningsdel\s*(nr|kode)|anlegg)/i], ['n', 'Bygningsdel', /^(bygningsdel|navn|del)$/i], ['a', 'Tiltak', /tiltak|beskrivelse/i], ['kr', 'Kostnad (kr)', /kostnad|bel[øo]p|kr/i], ['yr', 'År', /^(år|utf[øo]res|planlagt|year)/i]],
    port: [['eid', 'Eiendomsnummer', /eiendom.*n(r|ummer)|^eid$/i], ['en', 'Eiendom / navn', /^(eiendom|eiendomsnavn|navn)$/i], ['bid', 'Byggnummer', /bygg.*n(r|ummer)|bygningsnummer/i], ['bn', 'Byggnavn', /byggnavn|bygning$/i], ['adr', 'Adresse', /adresse/i], ['bta', 'BTA (m²)', /^bta/i], ['year', 'Tatt i bruk', /bygge[åa]r|tatt i bruk|år/i], ['ns', 'Bygningstype (kode)', /bygningstype|type|ns\s*3457/i]] };
  function upOpen(to) { UP = { to, kind: to === 'port' ? 'port' : 'tr', st: 0, name: '', rows: null, hi: 0, map: {} }; upDraw(); }
  function upDraw() { if (!UP) return; let body = '';
    if (UP.st === 0) body = `<div class="vh-opt">${Object.keys(KINDS).filter(k => UP.to === 'port' ? true : k !== 'port').map(k => `<button type="button" data-vhkind="${k}"${UP.kind === k ? ' class="on"' : ''}><b>${KINDS[k][0]}</b><small>${KINDS[k][1]}</small></button>`).join('')}</div><label class="vh-drop">${UP.name ? `<b>${esc(UP.name)}</b> · ${UP.rows ? UP.rows.length - UP.hi - 1 : 0} rader` : '<b>Velg en fil</b> (Excel eller CSV)'}<input type="file" accept=".xlsx,.xlsm,.csv,.txt" data-vhfile hidden></label>`;
    if (UP.st === 1) { const hd = UP.rows[UP.hi] || []; body = `<p>Hvilken kolonne er hva? Team har gjettet – endre der det er feil.</p><table class="vh-map"><thead><tr><th>Brukes som</th><th>Kolonne i fila</th><th>Eksempel</th></tr></thead><tbody>${FIELDS[UP.kind].map(f => `<tr><td>${f[1]}</td><td><select data-vhmap="${f[0]}"><option value="">– ikke i fila –</option>${hd.map((x, j) => `<option value="${j}"${UP.map[f[0]] === j ? ' selected' : ''}>${esc(x || 'Kolonne ' + (j + 1))}</option>`).join('')}</select></td><td class="t-small">${esc(UP.map[f[0]] != null ? (UP.rows[UP.hi + 1] || [])[UP.map[f[0]]] || '' : '')}</td></tr>`).join('')}</tbody></table>`; }
    if (UP.st === 2) { const P = upParse(); body = UP.kind === 'port' ? `<p><b>${P.nu.length} nye bygg</b> legges i byggregisteret${P.old.length ? `, <b>${P.old.length}</b> finnes fra før (samme byggnummer) og hoppes over` : ''}.</p><ul class="t-list">${P.nu.slice(0, 8).map(x => `<li class="vh-li"><span><b>${esc(x.adr || x.en)} · ${esc(x.bn || 'Bygg')}${x.bid ? ' · ' + esc(x.bid) : ''}</b><small>${esc([x.eid ? 'eiendom ' + x.eid : '', x.bta ? nf(x.bta) + ' m²' : '', x.ns].filter(Boolean).join(' · '))}</small></span>${tag('Nytt', 'plan')}</li>`).join('')}${P.nu.length > 8 ? `<li class="t-small">… og ${P.nu.length - 8} til</li>` : ''}</ul>`
      : `<p><b>${P.items.length} tiltak</b> i fila${P.skip ? `, ${P.skip} uten kode eller kostnad hoppes over` : ''}. De legges inn merket <span class="vh-ff">fra fil</span>. Der befaringen har samme bygningsdel, vinner befaringen.</p><ul class="t-list">${P.items.slice(0, 8).map(t => `<li class="vh-li"><span><b>${esc(t.c)} ${esc(t.n || '')}</b><small>${esc([t.a, t.tg !== '' && t.tg != null ? 'TG' + t.tg : '', t.yr || ''].filter(Boolean).join(' · '))}</small></span><b>${nf(t.kr)} kr</b></li>`).join('')}${P.items.length > 8 ? `<li class="t-small">… og ${P.items.length - 8} til</li>` : ''}</ul>${UP.to === 'b' ? '<p class="t-small">Tiltak som allerede er lastet opp fra fil på dette bygget erstattes.</p>' : ''}`; }
    const html = `<h2>Last opp fil</h2><p class="t-small">${UP.to === 'port' ? 'Til porteføljen' : 'Til ' + esc(label((recs()[route()] || { d: {} }).d))}</p><div class="vh-prog">${[0, 1, 2].map(i => `<span${i <= UP.st ? ' class="on"' : ''}></span>`).join('')}</div>${body}<div class="t-btns">${UP.st ? '<button class="t-btn ghost sm" type="button" data-vhup="back">Tilbake</button>' : '<button class="t-btn ghost sm" type="button" data-act="close">Avbryt</button>'}<button class="t-btn sm" type="button" data-vhup="next"${UP.st === 0 && !UP.rows ? ' disabled' : ''}>${UP.st === 2 ? (UP.kind === 'port' ? 'Legg inn byggene' : 'Legg inn tiltakene') : 'Neste'}</button></div>`;
    const cur = document.querySelector('.t-sheet.vh-upsh'); if (cur) { const x = cur.querySelector('.t-shx'); cur.innerHTML = html; if (x) cur.prepend(x); } else H.sheet(html, 't-isheet vh-upsh vhs'); }   /* a step changes in place – no new fade each time */
  function upGuess() { const rows = UP.rows; let best = 0, bi = 0; for (let i = 0; i < Math.min(rows.length, 15); i++) { let n = 0; (rows[i] || []).forEach(v => { FIELDS[UP.kind].forEach(f => { if (f[2].test(String(v || '').trim())) n++; }); }); if (n > best) { best = n; bi = i; } }
    UP.hi = bi; UP.map = {}; const hd = rows[bi] || []; FIELDS[UP.kind].forEach(f => { const j = hd.findIndex((v, jj) => f[2].test(String(v || '').trim()) && !Object.values(UP.map).includes(jj)); if (j >= 0) UP.map[f[0]] = j; }); }
  function upParse() { const m = UP.map, rows = UP.rows.slice(UP.hi + 1), g = (r, k) => m[k] == null ? '' : String(r[m[k]] == null ? '' : r[m[k]]).trim(), num = v => { const x = parseFloat(String(v).replace(/\s/g, '').replace(/kr/i, '').replace(',', '.')); return isFinite(x) ? x : 0; };
    if (UP.kind === 'port') { const have = {}; blds().forEach(r => { if (r.d.bid) have[String(r.d.bid)] = 1; }); const nu = [], old = [];
      rows.forEach(r => { if (!r || !r.length) return; const x = { eid: g(r, 'eid'), en: g(r, 'en'), bid: g(r, 'bid'), bn: g(r, 'bn'), adr: g(r, 'adr'), bta: num(g(r, 'bta')), year: g(r, 'year').replace(/\D/g, '').slice(0, 4), ns: (g(r, 'ns').match(/\b\d{3}\b/) || [''])[0] }; if (!x.bid && !x.bn && !x.adr) return; if (x.bid && have[x.bid]) old.push(x); else { nu.push(x); if (x.bid) have[x.bid] = 1; } });
      return { nu, old }; }
    let skip = 0; const items = [];
    rows.forEach(r => { if (!r || !r.length) return; const c = g(r, 'c').replace(/\s/g, '').replace(/[^\d.]/g, '').slice(0, 10), kr = num(g(r, 'kr')); if (!c || !kr) { if (g(r, 'c') || g(r, 'kr')) skip++; return; }
      let tg = g(r, 'tg').toLowerCase(); tg = /^[0-3]$/.test(tg) ? tg : ''; const yr = (g(r, 'yr').match(/\b(19|20)\d{2}\b/) || [''])[0];
      items.push({ c, n: g(r, 'n').slice(0, 80), a: g(r, 'a').slice(0, 200), kr: Math.round(kr), tg, yr: yr ? +yr : 0, p: yr ? '' : tg === '3' ? 'now' : tg === '2' ? 'y3' : 'y5' }); });
    return { items, skip }; }
  async function upFile(f) { const isX = /\.xls[xm]$/i.test(f.name), X = window.DocCtl || {};
    try { let sheets; if (isX) { if (H.docsReady) await H.docsReady(); sheets = await (window.DocCtl || X).readBook(await f.arrayBuffer()); } else { const t = (await f.text()).replace(/^﻿/, ''), sep = /;/.test(t.split('\n')[0]) ? ';' : /\t/.test(t) ? '\t' : ','; sheets = [{ rows: t.split(/\r?\n/).map(l => l.split(sep).map(c => c.replace(/^"|"$/g, ''))) }]; }
      const sh = (sheets || []).find(s => s.rows && s.rows.length > 1); if (!sh) throw new Error('empty'); UP.rows = sh.rows; UP.name = f.name.slice(0, 80); upGuess(); upDraw(); }
    catch (e) { H.toast('Fila kunne ikke leses – bruk Excel (.xlsx) eller CSV.'); } }
  async function upDone(btn) { const P = upParse(); if (btn) btn.disabled = true;
    if (UP.kind === 'port') { let n = 0; for (const x of P.nu) { const d = { eid: x.eid, en: x.en || x.adr, bid: x.bid, bn: x.bn || 'Bygg', adr: x.adr, bta: x.bta || 0, bra: 0, year: x.year, st: 'ib' }; if (x.ns) { d.ns = x.ns; d.type = H.btName ? H.btName(x.ns) : ''; } if (await H.put('bld', 'bd' + H.rid(), d)) n++; } H.closeSheet(); UP = null; H.toast(n + ' bygg lagt inn fra fila'); H.changed(); draw(); return; }
    const id = route(); if (!id) { H.toast('Åpne et bygg først'); return; }
    if (await setVp(id, vp => { vp.imp = P.items.slice(0, 500); vp.src = UP.name; vp.at = new Date().toISOString(); })) { H.closeSheet(); UP = null; H.toast(P.items.length + ' tiltak fra fila er lagt inn – merket «fra fil»'); draw(); } else if (btn) btn.disabled = false; }

  /* ---------- events ---------- */
  function attach() {
    document.addEventListener('click', async e => { const t = e.target; if (!t.closest) return;
      if (UP) { const k = t.closest('[data-vhkind]'); if (k) { UP.kind = k.dataset.vhkind; UP.rows = null; UP.name = ''; upDraw(); return; }
        const u = t.closest('[data-vhup]'); if (u) { if (u.dataset.vhup === 'back') { UP.st--; upDraw(); } else if (UP.st === 2) upDone(u); else if (UP.rows) { UP.st++; upDraw(); } return; } }
      if (!R || !R.isConnected) return;
      if (!t.closest('.vh-swpop') && !t.closest('[data-vh="sw"]')) closePops();
      const gb = t.closest('[data-vhgo]'); if (gb) { H.closeSheet && H.closeSheet(); go(gb.dataset.vhgo); return; }
      const pr = t.closest('[data-vhprop]'); if (pr && R.contains(pr)) { propSheet(pr.dataset.vhprop); return; }
      const a = t.closest('[data-vh]'); if (a) { const k = a.dataset.vh;
        if (k === 'all') { V.all = true; portfolio(); return; }
        if (k === 'cmp') { cmpSheet(); return; }
        if (k === 'cmpclr') { V.cmp = []; if (H.closeSheet) H.closeSheet(); draw(); return; }
        if (k === 'new') { H.closeSheet && H.closeSheet(); H.bldOver(a.dataset.eid ? { eid: a.dataset.eid, en: (props()[a.dataset.eid] || {}).en } : {}, nid => { if (nid) go(nid); }); return; }
        if (k === 'up') { upOpen(a.dataset.to); return; }
        if (k === 'newinsp') { const b = recs()[route()]; location.hash = '#insp'; (H.inspReady ? H.inspReady() : Promise.resolve()).then(() => setTimeout(() => { if (window.TeamInsp && b) window.TeamInsp.newFor(b.d.bid || ''); }, 300)); return; }
        if (k === 'sw') { if (document.querySelector('.vh-swpop')) closePops(); else swPop(a); return; }
        if (k === 'more') { const TL = window.TeamLcc, m = TL && TL.menu && TL.cur() === route() ? TL.menu() : null; if (H.bldClose) H.bldClose(); H.bldMenu(a.parentNode, route(), m ? { from: 'vh', lcc: { st: m.st, can: m.can, set: v => { m.set(v); setTimeout(draw, 0); } } } : { from: 'vh' }); return; } }
      if (!R.contains(t)) return;
      const ck = t.closest('.vh-ck'); if (ck) { const i = ck.querySelector('input'); if (t !== i) return; const id = i.dataset.vhcmp; if (i.checked) { if (V.cmp.length >= 4) { i.checked = false; H.toast('Du kan sammenligne opptil 4 bygg'); return; } V.cmp.push(id); } else V.cmp = V.cmp.filter(x => x !== id); cmpBar(); return; }
      const row = t.closest('[data-vhb]'); if (row) { go(row.dataset.vhb); return; }
      const sg = t.closest('[data-vhseg] button'); if (sg) { const w = sg.parentNode.dataset.vhseg; V[w] = w === 'span' ? +sg.dataset.v : sg.dataset.v; draw(); return; }
      const md = t.closest('[data-vhmode]'); if (md) { V.mode[route()] = md.dataset.vhmode; draw(); return; }
      const wt = t.closest('[data-vhwait]'); if (wt) { wt.disabled = true; await setVp(route(), vp => { const w = Object.assign({}, vp.wait || {}); if (w[wt.dataset.vhwait]) delete w[wt.dataset.vhwait]; else w[wt.dataset.vhwait] = 3; vp.wait = w; }); draw(); return; } });
    document.addEventListener('input', e => { const t = e.target; if (!t.matches) return;
      if (t.matches('[data-vhq]') && R && R.contains(t)) { V.q = t.value; const p = t.selectionStart; portfolio(); const i = $('[data-vhq]'); if (i) { i.focus(); i.setSelectionRange(p, p); } return; }
      if (t.matches('[data-vhwy]')) { V.wy = +t.value; const b = recs()[route()]; if (b) what(sums(b)); return; }
      if (t.matches('[data-vhswq]')) { const q = t.value.toLowerCase(), pop = t.closest('.vh-swpop'); pop.querySelectorAll('[data-t]').forEach(b => { b.hidden = !!q && !b.dataset.t.includes(q); }); pop.querySelectorAll('[data-vhg]').forEach(g => { g.hidden = !g.querySelector('[data-t]:not([hidden])'); }); } });
    document.addEventListener('change', e => { const t = e.target; if (!t.matches) return;
      if (t.matches('[data-vhf]')) { V.f = t.value; portfolio(); return; }
      if (t.matches('[data-vhfile]') && t.files[0]) { upFile(t.files[0]); return; }
      if (t.matches('[data-vhmap]') && UP) { UP.map[t.dataset.vhmap] = t.value === '' ? null : +t.value; upDraw(); } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('.vh-swpop')) { closePops(); e.stopPropagation(); } }, true);
  }
  window.TeamVh = { mount, refresh };
})();
