/* Befaring in Team (JP 2026-11-30 14:48 "Move the whole befaring on team"; plan claude/plan-befaring-to-team-2026-11-30.md).
   A befaring is one record ('insp', d.v === 2: the inspection and the building) and each finding its own record ('inf', d.pi = the
   befaring's id) – two people can add findings at the same time. Photos are Team files (encrypted 1 MB pieces), shrunk on the phone.
   A befaring may belong to a Documentation project (its group g – access follows that project). Who may do what: the access
   matrix's 'insp' (Kan redigere and up) and 'delinsp' (admins) – the Worker checks the same. The report and its PDF are made here,
   on the device, after NS 3424's order (moved from cmd's Work → Befaring). Loaded by app.js the first time a befaring is shown. */
(function () {
  'use strict';
  var H = null, IS = { tab: 'b', edit: '', busy: 0, flt: 'all', menu: '' }, PH = {}, PHP = {};
  try { IS.tab = sessionStorage.getItem('team.inspTab') || 'b'; IS.flt = sessionStorage.getItem('team.inspFlt') || 'all'; } catch (e) {}
  function k(key, en, o) { return window.I18N ? window.I18N.k(key, en, o) : en; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nb() { return !!(window.I18N && window.I18N.lang === 'nb'); }
  /* a number typed in either language: spaces are thousands; a comma is the decimal mark in Norwegian, a thousands mark in English */
  function accOf() { return H.accent ? H.accent() : '#2a2859'; }
  /* dark letters on a light accent, white on a dark one */
  function onAcc(h) { var n = parseInt(String(h).replace('#', ''), 16); if (!isFinite(n)) return '#fff'; var l = .2126 * (n >> 16) + .7152 * (n >> 8 & 255) + .0722 * (n & 255); return l > 160 ? '#18181b' : '#fff'; }
  function numIn(v) { v = String(v || '').replace(/\s/g, ''); return parseFloat(nb() ? v.replace(',', '.') : v.replace(/,/g, '')); }
  var nf = { format: function (n) { return new Intl.NumberFormat(nb() ? 'nb-NO' : 'en-GB', { maximumFractionDigits: 0 }).format(n); } };
  function fmt(s, o) { if (!s) return ''; var d = new Date(String(s).slice(0, 10) + 'T12:00:00'); return isNaN(d) ? '' : d.toLocaleDateString(nb() ? 'nb-NO' : 'en-GB', o || { day: 'numeric', month: 'short' }); }
  /* dates of the work itself (JP 2026-12-02): a part's state keeps the day it was checked (d.ps[c].dt, by), a finding the day it was seen (x.dt –
     older ones read their saved time); "Utført" in the report comes from those, the date in step 1 is the planned one */
  function isoOf(ms) { var d = new Date(ms); return isNaN(d) ? '' : d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fdate(x) { return (x && (x.dt || (x.at ? isoOf(x.at) : ''))) || ''; }
  function psDate(d, f, c) { var q = ((d && d.ps) || {})[c] || {}; if (q.dt) return q.dt; var ds = findsOf(f, c).map(fdate).filter(Boolean).sort(); return ds[0] || ''; }
  function doneDates(d, f) { var ds = []; Object.keys((d && d.ps) || {}).forEach(function (c) { var q = d.ps[c]; if (q && q.st && q.dt) ds.push(q.dt); }); f.forEach(function (x) { var v = fdate(x); if (v && !x.fx) ds.push(v); }); return ds.sort(); }
  function doneTxt(d, f) { var ds = doneDates(d, f); if (!ds.length) return ''; var a = ds[0], b = ds[ds.length - 1], L = { day: 'numeric', month: 'long', year: 'numeric' }; return a === b ? fmt(a, L) : fmt(a, a.slice(0, 4) === b.slice(0, 4) ? { day: 'numeric', month: 'short' } : L) + ' – ' + fmt(b, L); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function uid(p) { return (p || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  /* the NS 3451 names (the team's own names first) and the grades – as in cmd */
  var NS = window.NS3451 || [], NSM = {}; NS.forEach(function (q) { NSM[q[0]] = q; });
  function own() { var tm = window.__teamNs && window.__teamNs(); if (tm) return tm; try { return (window.DocHost && window.DocHost.LP && window.DocHost.LP.ownMap && window.DocHost.LP.ownMap()) || {}; } catch (e) { return {}; } }
  function nsName(code) { code = String(code || ''); var o = own()[code]; if (o) return o; var q = NSM[code] || NSM[code.slice(0, 2)] || NSM[code.slice(0, 1)]; return q ? (nb() ? q[2] : q[1]) : ''; }
  function nsLabel(code) { return code ? code + ' ' + nsName(code) : ''; }
  function partLabel(x) { return [nsLabel(x.code), x.part].filter(Boolean).join(' · ') || (nb() ? 'Uten kode' : 'No code'); }
  var TG = { 0: ['TG 0', 'No issues', 'var(--ok)'], 1: ['TG 1', 'Minor issues', 'var(--blue)'], 2: ['TG 2', 'Significant issues', 'var(--warn)'], 3: ['TG 3', 'Serious issues', 'var(--danger)'], iu: ['TG IU', 'Not examined', '#8b8f9a'] };
  var KG = { 0: ['KG 0', 'No consequences', 'var(--ok)'], 1: ['KG 1', 'Small consequences', 'var(--blue)'], 2: ['KG 2', 'Medium consequences', 'var(--warn)'], 3: ['KG 3', 'Large consequences', 'var(--danger)'] };
  function prio(x) { var t = +x.tg, q = +x.kg; if (!isFinite(t) || x.kg == null || x.kg === '' || !isFinite(q)) return null; var s = t * q; return s >= 6 ? 3 : s >= 3 ? 2 : s >= 1 ? 1 : 0; }
  function revs(r) { return (Array.isArray(r.revs) ? r.revs : []).filter(function (v) { return v && v.n; }); }
  function nextRev(r) { var hi = revs(r).reduce(function (a, v) { return Math.max(a, parseInt(v.n, 10) || 0); }, 0); return (hi + 1 < 10 ? '0' : '') + (hi + 1); }
  function curRev(r) { var l = revs(r); return l.length ? l[l.length - 1] : null; }
  /* ---------- the report (moved from cmd/fdv.page.js, 2026-11-30) ---------- */
  function tgName(t) { return { 0: I18N.k('ui.tg-0', 'No issues'), 1: I18N.k('ui.tg-1', 'Minor issues'), 2: I18N.k('ui.tg-2', 'Significant issues'), 3: I18N.k('ui.tg-3', 'Serious issues'), iu: I18N.k('ui.tg-iu', 'Not examined') }[t] || ''; }
  function kgName(k) { return { 0: I18N.k('ui.kg-0', 'KG 0 – No consequences'), 1: I18N.k('ui.kg-1', 'KG 1 – Small consequences'), 2: I18N.k('ui.kg-2', 'KG 2 – Medium consequences'), 3: I18N.k('ui.kg-3', 'KG 3 – Large consequences') }[k] || ''; }
  function ktName(k) { return { safety: I18N.k('ui.kt-safety', 'Safety'), health: I18N.k('ui.kt-health', 'Health'), env: I18N.k('ui.kt-env', 'Environment'), cost: I18N.k('ui.kt-cost', 'Cost'), use: I18N.k('ui.kt-use', 'Function and use'), look: I18N.k('ui.kt-look', 'Aesthetics') }[k] || ''; }
  function whenName(k) { return { now: I18N.k('ui.when-now', 'Now'), y1: I18N.k('ui.when-y1', 'Within 1 year'), y5: I18N.k('ui.when-y5', '1–5 years'), y10: I18N.k('ui.when-y10', '5–10 years') }[k] || ''; }
  function prioName(p) { return { 3: I18N.k('ui.prio-3', 'High priority'), 2: I18N.k('ui.prio-2', 'Medium priority'), 1: I18N.k('ui.prio-1', 'Low priority'), 0: I18N.k('ui.prio-0', 'No priority') }[p] || ''; }
  function levelName(l) { return { 1: I18N.k('ui.level-1', 'Level 1 – general, visual'), 2: I18N.k('ui.level-2', 'Level 2 – more detailed, simple measurements'), 3: I18N.k('ui.level-3', 'Level 3 – thorough, special examinations') }[l] || ''; }
  function opts(list, sel, first) { return (first ? '<option value="">' + esc(first) + '</option>' : '') + list.map(function (q) { return '<option value="' + q[0] + '"' + (String(q[0]) === String(sel == null ? '' : sel) ? ' selected' : '') + '>' + esc(q[1]) + '</option>'; }).join(''); }
  /* order: by code (no code last), then worst first */
  function byCode(a, b) { var x = a.code || '~', y = b.code || '~'; return x < y ? -1 : x > y ? 1 : ((+a.seq || 0) - (+b.seq || 0) || (String(b.tg) > String(a.tg) ? 1 : -1)); }
  function BTYPES() { return [['', I18N.k('ui.fdv-btype-none', '– Not set –')], ['tenement', I18N.k('ui.tb-bt-tenement', 'Tenement building (bygård)')], ['flat', I18N.k('ui.fdv-bt-flat', 'Apartment building')], ['row', I18N.k('ui.tb-bt-row', 'Terraced houses')], ['semi', I18N.k('ui.fdv-bt-semi', 'Semi-detached or terraced house')], ['house', I18N.k('ui.fdv-bt-house', 'Detached house')], ['cabin', I18N.k('ui.fdv-bt-cabin', 'Cabin or holiday home')],
    ['office', I18N.k('ui.fdv-bt-office', 'Office or commercial')], ['school', I18N.k('ui.fdv-bt-school', 'School or kindergarten')], ['care', I18N.k('ui.fdv-bt-care', 'Health or care building')], ['industry', I18N.k('ui.fdv-bt-industry', 'Industry or warehouse')], ['other', I18N.k('ui.fdv-bt-other', 'Other')]]; }
  /* the building type is the register's NS 3457-3 code (JP 2026-12-04 "one type everywhere"); the old words (tenement, office …) are only read */
  function nsList() { return H && H.btList ? H.btList().filter(function (x) { return !x[2]; }) : []; }
  function btOpts(cur) { var L0 = BTYPES(), old = cur && !/^\d{3}$/.test(cur) ? L0.filter(function (x) { return x[0] === cur; }) : [];
    return [L0[0]].concat(old, nsList().map(function (x) { return [x[0], x[0] + ' ' + x[1]]; })); }
  function btName(k) { if (/^\d{3}$/.test(String(k || ''))) { var n = H && H.btName ? H.btName(k) : ''; return k + (n ? ' ' + n : ''); } var q = BTYPES().filter(function (x) { return x[0] === k; })[0]; return q && k ? q[1] : ''; }
  var RP = { photos: true };
  /* charts for the report (plain SVG, so they print): findings per building part, the TG × KG matrix, cost by when */
  var TGO = ['3', '2', '1', '0', 'iu'];
  /* findings per building part: one quiet bar each (the total), the grades as text after it */
  function chartParts(f) {
    var rows = [], seen = {};
    f.forEach(function (x) { var k = x.code ? x.code.slice(0, 2) : ''; if (!seen[k]) { seen[k] = { k: k, n: {} }; rows.push(seen[k]); } seen[k].n[x.tg] = (seen[k].n[x.tg] || 0) + 1; });
    if (rows.length < 2) return '';   /* one bar tells nothing the grade table doesn't */
    var tot = function (r) { return TGO.reduce(function (a, t) { return a + (r.n[t] || 0); }, 0); }, max = Math.max.apply(null, rows.map(tot));
    /* plain HTML rows (they reflow on a phone and print sharp): name, a quiet bar for the total, the count, the grades as text */
    return '<figure class="rp-chart rp-bars"><figcaption>' + esc(I18N.k('ui.fdv-chart-parts', 'Findings per building part')) + '</figcaption>' + rows.map(function (r) { var n = tot(r);
      return '<div class="rp-bar1"><span class="rp-bl">' + esc(r.k ? nsLabel(r.k) : I18N.k('ui.ns-no-code', '– No code –')) + '</span><span class="rp-bt"><i style="width:' + Math.max(3, Math.round(n / max * 100)) + '%"></i></span><b>' + n + '</b><small>' + esc(TGO.filter(function (t) { return r.n[t]; }).map(function (t) { return TG[t][0] + ': ' + r.n[t]; }).join(' · ')) + '</small></div>'; }).join('') + '</figure>';
  }
  function chartKey() { return '<p class="rp-key">' + TGO.map(function (t) { return '<span><i style="background:' + TG[t][2] + '"></i>' + TG[t][0] + '</span>'; }).join('') + '</p>'; }
  /* condition × consequence as a plain table of counts; the cells of the high and medium priority give a faint tint */
  function chartMatrix(f) {
    var xs = f.filter(function (x) { return x.kg != null && x.kg !== '' && x.tg !== 'iu'; }); if (!xs.length) return '';
    var tint = { 3: '#ffe1dc', 2: '#fff1d1', 1: '#f4f5f7', 0: '#fff' }, rows = '';
    for (var k = 3; k >= 0; k--) { rows += '<tr><th>KG ' + k + '</th>'; for (var t = 0; t <= 3; t++) { var n = xs.filter(function (x) { return +x.tg === t && +x.kg === k; }).length, pr = prio({ tg: String(t), kg: String(k) }); rows += '<td class="n" style="background:' + tint[pr] + '">' + (n || '') + '</td>'; } rows += '</tr>'; }
    return '<figure class="rp-chart rp-mx"><figcaption>' + esc(I18N.k('ui.fdv-chart-matrix', 'Condition × consequence')) + '</figcaption><table class="rp-mxt"><thead><tr><th></th><th class="n">TG 0</th><th class="n">TG 1</th><th class="n">TG 2</th><th class="n">TG 3</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="rp-key"><span><i style="background:' + tint[3] + '"></i>' + esc(prioName(3)) + '</span><span><i style="background:' + tint[2] + '"></i>' + esc(prioName(2)) + '</span></p></figure>';
  }
  /* the cost summary in the conclusion: a sentence, then the totals by when, by priority and by main group */
  function costSummary(f, cost) {
    var withC = f.filter(function (x) { return +x.cost > 0; }), noC = f.filter(function (x) { return (x.tg === '2' || x.tg === '3') && !(+x.cost > 0); }).length;
    if (!cost) return noC ? '<p class="rp-small">' + esc(I18N.k('ui.fdv-no-costs', 'No cost estimates yet – {n} findings with TG 2–3 have none.', { n: noC })) + '</p>' : '';
    var kr = function (n) { return nf.format(Math.round(n)) + ' kr'; }, sum = function (fn) { return withC.filter(fn).reduce(function (a, x) { return a + +x.cost; }, 0); };
    var pp = function (x) { return (priOf(x, f) || {}).p; };
    var soon = sum(function (x) { var q = pp(x); return q === 'now' || q === 'y1'; }), hi = sum(function (x) { return pp(x) === 'now'; });
    var row = function (lab, v) { return v ? '<tr><td>' + esc(lab) + '</td><td class="n">' + kr(v) + '</td><td class="n">' + Math.round(v / cost * 100) + ' %</td></tr>' : ''; };
    var when = '';
    var pri = PRI.map(function (q) { return row(priName(q), sum(function (x) { return pp(x) === q; })); }).join('') + row(I18N.k('ui.fdv-prio-unset', 'No KG set'), sum(function (x) { return !pp(x); }));
    var grp = NS.filter(function (q) { return q[0].length === 1; }).map(function (q) { return row(q[0] + ' ' + nsName(q[0]), sum(function (x) { return (x.code || '')[0] === q[0]; })); }).join('') + row(I18N.k('ui.ns-no-code', '– No code –'), sum(function (x) { return !x.code; }));
    var head = function (t) { return '<table class="rp-ctab"><thead><tr><th>' + esc(t) + '</th><th class="n">kr</th><th class="n">%</th></tr></thead><tbody>'; };
    return '<div class="rp-keep"><h3>' + esc(I18N.k('ui.fdv-cost-summary', 'Cost summary')) + '</h3><p class="rp-p">' + esc([I18N.k('ui.fdv-cost-l1', 'Estimated cost of the measures: {t} in total.', { t: kr(cost) }), soon ? I18N.k('ui.fdv-cost-l2', '{s} of it now or within a year.', { s: kr(soon) }) : '', hi ? I18N.k('ui.tb-cost-l3', '{h} of it as immediate action.', { h: kr(hi) }) : '', withC.length === 1 ? I18N.k('ui.fdv-cost-l4a', 'One finding carries an estimate.') : I18N.k('ui.fdv-cost-l4', '{n} findings carry an estimate.', { n: withC.length })].filter(Boolean).join(' '))   /* no "0 kr now" parts */ +
      (noC ? ' ' + esc(I18N.k('ui.fdv-cost-missing', '{n} findings with TG 2–3 have no estimate yet.', { n: noC })) : '') + '</p>' +
      (function () { var n = function (h) { return (h.match(/<tr>/g) || []).length; }, t = [[I18N.k('ui.priority', 'Priority'), pri], [I18N.k('ui.building-part-ns-3451', 'Building part (NS 3451)'), grp]].filter(function (q) { return n(q[1]) >= 2; });   /* a table with one row says nothing the sentence doesn't */
        return t.length ? '<div class="rp-ctabs">' + t.map(function (q) { return head(q[0]) + q[1] + '</tbody></table>'; }).join('') : '<div>'; })() + '</div>' +
      '<p class="rp-cost">' + esc(I18N.k('ui.total-cost-estimate', 'Total cost estimate')) + ': <b>' + kr(cost) + '</b> ' + esc(I18N.k('ui.tb-exvat', 'excl. VAT')) + '</p><p class="rp-small">' + esc(I18N.k('ui.fdv-cost-note', 'Estimates are rough and meant for planning; get prices before ordering work.')) + '</p></div>';   /* rp-keep: the table never splits from its head (live check 2026-12-01: three rows alone on page 5) */
  }
  /* the report after NS 3424's order: 1 the assignment, 2 the conclusion, 3 the main report (by NS 3451 code), 4 appendices (photos, grades) */
  /* the report's own, muted colours (JP 2026-11-14: the bright app colours looked childish on paper) – the app keeps its own */
  /* Oslo kommune's colours (Boligbygg's – JP 2026-12-01: "would love Boligbygg's colour scheme"): dark blue for the frame, light blue
     for panels; the grades as soft chips with dark text (TG 3 red, TG 2 amber, TG 0–1 green) so they never mix with the frame */
  /* JP 2026-12-01 11:08: "just follow the team color, even on the reports" – the frame is the team's accent; mix() makes the light shades */
  function mix(h, t) { var n = parseInt(String(h).replace('#', ''), 16); if (!isFinite(n)) return '#f4f5f7'; return '#' + [n >> 16, n >> 8 & 255, n & 255].map(function (c) { return ('0' + Math.round(255 - (255 - c) * t).toString(16)).slice(-2); }).join(''); }
  var RC = { 3: '#9a2f05', 2: '#8a5a00', 1: '#0b5a3d', 0: '#0b5a3d', iu: '#4b4a6e' }, RCB = { 3: '#ffe1dc', 2: '#fff1d1', 1: '#c7fde9', 0: '#e5ffe6', iu: '#ececf2' }, RPC = { now: '#9a2f05', y1: '#a4521a', y3: '#8a5a00', y5: '#1f42aa', y10: '#1f42aa', watch: '#6a698b' };
  /* the report in Oslo kommune's colours (JP 2026-12-01 – it was the team's colour from 2026-11-30 21:41): app.css styles .rp-os */
  function report(r) { var a = accOf(); return '<div class="rp-os" style="--ra:' + a + ';--rt:' + (H.accentText ? H.accentText() : a) + ';--ron:' + onAcc(a) + ';--rl1:' + mix(a, .06) + ';--rl2:' + mix(a, .16) + '">' + tr(report0(r)) + '</div>'; }
  function tr(h) { return String(h).replace(/data-t="(ui\.[\w.-]+)">([^<]*)</g, function (m, key, en) { return 'data-t="' + key + '">' + esc(k(key, en)) + '<'; }); }
  /* the cover: its own A4 page edge to edge (PagedPdf's .rp-bleed) – the photo in the 4:3 frame from step 1, the address as the
     title on a dark band over it, then client / date / report no., four numbers, the contents and who made it (JP 2026-12-01) */
  function cover(r, f, me, worst, cost, app) {
    var L = function (key, en) { return esc(I18N.k(key, en)); }, dt = r.date ? fmt(r.date, { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    var title = r.address || r.building || r.name || '', sub = [r.address && r.building && r.address.toLowerCase().indexOf(String(r.building).toLowerCase()) < 0 ? r.building : '', r.bid ? I18N.k('ui.tb-bid-s', 'Building {v}', { v: r.bid }) : '', r.eid ? I18N.k('ui.tb-eid-s', 'Property {v}', { v: r.eid }) : '', I18N.k('ui.tb-scope-v', 'The common areas')].filter(Boolean).join(' · ');
    var now = f.filter(function (x) { return (priOf(x, f) || {}).p === 'now'; }).length, rv = curRev(r);
    var cell = function (lab, v) { return v ? '<div class="rp-bc"><small>' + lab + '</small><b data-noi18n>' + esc(v) + '</b></div>' : ''; };
    var tile = function (n, lab, bad) { return '<div class="rp-bt4' + (bad ? ' rp-bt4b' : '') + '"><b>' + esc(n) + '</b><small>' + lab + '</small></div>'; };
    var who = [me.name, me.employer].filter(Boolean);
    return '<div class="rp-bleed">' +
      '<div class="rp-bph' + (r.cv && r.cv.ph ? '' : ' rp-bph0') + '">' + (r.cv && r.cv.ph ? '<img class="rp-ph" data-rph="' + esc(r.cv.ph) + '" alt="">' : '') +
        (worst ? '<span class="rp-bworst" style="--c:' + RC[worst] + ';--b:' + RCB[worst] + '">' + L('ui.worst-grade', 'Worst grade') + ' · ' + TG[worst][0] + '</span>' : '') +
        '<div class="rp-bband"><p class="rp-bkick">' + L('ui.fdv-condition-report', 'Condition survey report') + ' · NS 3424 · ' + esc(I18N.k('ui.tb-level-n', 'Level {n}', { n: r.level || 1 })) + '</p><h1 data-noi18n>' + esc(title) + '</h1>' + (sub ? '<p class="rp-bsub" data-noi18n>' + esc(sub) + '</p>' : '') + '</div></div>' +
      '<div class="rp-bmeta">' + cell(L('ui.client', 'Client'), r.client) + (doneTxt(r, f) ? cell(L('ui.tb-done', 'Carried out'), doneTxt(r, f)) : cell(L('ui.tb-pdate', 'Planned date'), dt)) + cell(L('ui.fdv-no', 'Report no.'), [r.no, rv ? 'Rev. ' + rv.n : ''].filter(Boolean).join(' · ')) + '</div>' +
      '<div class="rp-btiles">' + tile(partsOf({ d: r }, f).length, L('ui.tb-c-parts', 'building parts')) + tile(f.length, L('ui.fdv-findings', 'findings')) + tile(now, L('ui.tb-c-now', 'immediate actions'), now > 0) + tile(cost ? nf.format(Math.round(cost)) : '0', L('ui.tb-c-kr', 'kr excl. VAT')) + '</div>' +
      '<div class="rp-bbot"><div><small class="rp-blab">' + L('ui.fdv-contents', 'Contents') + '</small><ol class="rp-btoc"><li>' + L('ui.fdv-s1', 'Assignment') + '</li><li>' + L('ui.fdv-s2', 'Conclusion') + '</li><li>' + L('ui.fdv-s3', 'Main report') + '</li>' + (app ? '<li>' + L('ui.fdv-s4', 'Appendices') + '</li>' : '') + '</ol></div>' +
        '<div class="rp-bby"><small class="rp-blab">' + L('ui.tb-made-by', 'Prepared by') + '</small>' + who.map(function (w) { return '<b data-noi18n>' + esc(w) + '</b>'; }).join('') + '<p>' + L('ui.fdv-std-line', 'Building parts after NS 3451, condition and consequence grades after NS 3424.') + '</p>' + (r.fromx ? '<p data-noi18n>' + esc(I18N.k('ui.tb-fx', 'From the condition survey {y} – not inspected now', { y: r.fromx })) + '</p>' : '') + '</div></div>' +
      '<p class="rp-bfoot" data-noi18n>' + esc([me.employer, r.no ? I18N.k('ui.fdv-report-no', 'Report no. {n}', { n: r.no }) : '', title].filter(Boolean).join(' · ')) + '</p></div>';
  }
  /* every building part with today's state, when it was checked and by whom – Unchanged and Not examined are in the report too (JP 2026-12-02) */
  function partsTable(r, f) {
    var ps = partsOf({ d: r }, f); if (!ps.length) return '';
    var L = function (k, en) { return esc(I18N.k(k, en)); }, SN = { ok: I18N.k('ui.tb-ps-ok', 'Unchanged'), chg: I18N.k('ui.tb-ps-chg', 'Changed'), iu: I18N.k('ui.tb-ps-iu', 'Not examined') }, SC = { ok: 'ok', chg: 'chg', iu: 'iu' };
    return '<h3>' + L('ui.tb-pt-h', 'Building parts examined') + '</h3><table class="rp-grid rp-pst"><thead><tr><th>' + L('ui.building-part', 'Building part') + '</th><th>' + L('ui.tb-st-today', 'Condition today') + '</th><th>' + L('ui.tb-pt-last', 'Last assessed') + '</th><th>' + L('ui.tb-pt-when', 'Checked') + '</th><th class="n">' + L('ui.tb-pt-n', 'Findings') + '</th></tr></thead><tbody>' + ps.map(function (p) {
      var st = partSt(r, f, p.c), q = (r.ps || {})[p.c] || {}, dt = st ? psDate(r, f, p.c) : '', n = findsOf(f, p.c).length, who = q.by ? H.realName(q.by) : '';
      return '<tr><td data-noi18n><b>' + esc(p.src === 'x' ? anOf(p) : p.c) + '</b> ' + esc(p.c ? partName(p.c, r) : I18N.k('ui.ns-no-code', '– No code –')) + (r.src && p.src !== 'x' ? '<br><small>' + esc(I18N.k('ui.tb-an-new', 'New – not in the import')) + '</small>' : '') + '</td><td>' + (st ? '<span class="rp-pss rp-pss-' + SC[st] + '">' + esc(SN[st]) + '</span>' + (st === 'iu' && q.why ? '<br><small>' + esc(whyName(q.why)) + '</small>' : '') : '<span class="rp-pss">' + L('ui.tb-nck', 'Not checked') + '</span>') + '</td><td data-noi18n>' + (p.last && (p.last.dt || (p.last.tg !== '' && p.last.tg != null)) ? esc(p.last.dt ? fmt(p.last.dt, { day: 'numeric', month: 'short', year: 'numeric' }) : '') + (p.last.tg !== '' && p.last.tg != null && TG[p.last.tg] ? ' <span class="rp-tg" style="--c:' + RC[p.last.tg] + ';--b:' + RCB[p.last.tg] + '">' + TG[p.last.tg][0] + '</span>' : '') : '–') + '</td><td data-noi18n>' + esc(dt ? fmt(dt, { day: 'numeric', month: 'short', year: 'numeric' }) + (who ? ' · ' + who : '') : '–') + '</td><td class="n">' + (n || '') + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  /* the photos sorted in the photo round: per anlegg, then General by place – only sorted ones go in the report (JP 2026-12-02) */
  function fotoDoc(r, n) {
    if (!RP.photos || !r.id) return ''; var all = pics(r.id).filter(function (p) { return p.to; }); if (!all.length) return '';
    var rr = rec(r.id) || { d: r }, nm = phNames(rr, all), groups = [], seen = {};
    all.forEach(function (p) { var key = p.to === 'gen' ? 'gen|' + (p.pl || '') : p.to; if (!seen[key]) { seen[key] = { key: key, to: p.to, pl: p.pl, ps: [] }; groups.push(seen[key]); } seen[key].ps.push(p); });
    groups.sort(function (a, b) { return (a.to === 'gen') - (b.to === 'gen') || String(a.to).localeCompare(String(b.to)) || String(a.pl || '').localeCompare(String(b.pl || '')); });
    if (!n) return 'x';
    return '<section class="rp-part rp-fdoc"><h3>3.' + n + ' ' + esc(I18N.k('ui.tb-ph-doc', 'Photo documentation')) + '</h3>' + groups.map(function (g) {
      return '<div class="rp-keep"><p class="rp-where"><b data-noi18n>' + esc(g.to === 'gen' ? I18N.k('ui.tb-ph-gen', 'General') + (g.pl ? ' · ' + g.pl : '') : phLabel(rr, g.to) + ' ' + partName(g.to, r)) + '</b></p><div class="rp-fph">' + g.ps.map(function (p) { return '<figure><img class="rp-ph" data-rph="' + esc(p.ph) + '" alt=""><figcaption data-noi18n>' + esc(nm[p.id].replace(/\.jpg$/, '')) + '</figcaption></figure>'; }).join('') + '</div></div>';
    }).join('') + '</section>';
  }
  function todoRows(todo, f) { var out = []; todo.forEach(function (x, i) { var tt = tiltak(x); if (tt.length) tt.forEach(function (q) { out.push({ x: x, q: q, i: i }); }); else out.push({ x: x, q: null, i: i }); });
    var pi = function (o) { var p = (o.q && o.q.p) || (priOf(o.x, f) || {}).p; return p ? PRI.indexOf(p) : 99; };
    return out.sort(function (a, b) { return pi(a) - pi(b) || a.i - b.i; }); }   /* one row per tiltak, by its priority (JP 2026-12-02) */
  /* a condition's tiltak in the report: a small table, the sum when more than one */
  function ttRp(x) { var tt = tiltak(x); if (!tt.length) return ''; var L = function (k, en) { return esc(I18N.k(k, en)); }, sum = tt.reduce(function (a, q) { return a + (+q.c || 0); }, 0);
    return '<table class="rp-grid rp-tt"><thead><tr><th>' + L('ui.tb-tts', 'Tiltak') + '</th><th>' + L('ui.tb-at', 'Kind of action') + '</th><th>' + L('ui.priority', 'Priority') + '</th><th class="n">' + L('ui.tb-cost-s', 'Cost') + '</th></tr></thead><tbody>' + tt.map(function (q) { return '<tr><td data-noi18n>' + esc(q.a || '–') + '</td><td>' + esc(q.typ ? actName(q.typ) : '') + '</td><td>' + (q.p ? '<span class="rp-pr" style="--c:' + RPC[q.p] + '">' + esc(priName(q.p)) + '</span>' : '') + '</td><td class="n">' + (+q.c ? nf.format(+q.c) + ' kr' : '–') + '</td></tr>'; }).join('') + '</tbody>' + (tt.length > 1 && sum ? '<tfoot><tr><td colspan="3">' + L('ui.tb-sum-x', 'Sum excl. VAT') + '</td><td class="n">' + nf.format(sum) + ' kr</td></tr></tfoot>' : '') + '</table>'; }
  function report0(r) {
    var f = (r.findings || []).slice().sort(byCode), me = meOf(r), L = function (k, en) { return esc(I18N.k(k, en)); };
    var by = function (t) { return f.filter(function (x) { return String(x.tg) === t; }); };
    var worst = ['3', '2', '1', '0'].filter(function (t) { return by(t).length; })[0];
    var tgb = function (t) { return '<span class="rp-tg" style="--c:' + RC[t] + ';--b:' + RCB[t] + '">' + TG[t][0] + '</span>'; };
    var kgb = function (x) { return x.kg != null && x.kg !== '' && KG[x.kg] ? '<span class="rp-tg rp-kg" style="--c:' + RC[x.kg] + '">' + KG[x.kg][0] + '</span>' : ''; };
    var prb = function (x) { var e = priOf(x, f); return !e.p ? '–' : '<span class="rp-pr" style="--c:' + RPC[e.p] + '">' + esc(priName(e.p)) + '</span>'; };
    var pI = function (x) { var e = priOf(x, f); return e.p ? PRI.indexOf(e.p) : 99; };
    var todo = f.filter(function (x) { var e = priOf(x, f); return e.p && e.p !== 'watch' && (x.tg === '3' || x.tg === '2' || e.own || e.up || drives(f, x.code).length); }).sort(function (a, b) { return pI(a) - pI(b) || (a.cz ? 1 : 0) - (b.cz ? 1 : 0) || byCode(a, b); });   /* the action plan: by priority, the cause before its damage */
    var cost = f.reduce(function (a, x) { return a + (+x.cost || 0); }, 0), dt = esc(fmt(r.date, { day: 'numeric', month: 'long', year: 'numeric' }));
    var nl = function (t) { return esc(t).replace(/\n/g, '<br>'); }, n4 = 0, nx = function () { return '4.' + (++n4) + ' '; }, n1 = 1, n1x = function () { return '1.' + (++n1) + ' '; };
    /* photos are numbered in the order they appear in the main report and shown in appendix 4.1 */
    var fno = {}; f.forEach(function (x, i) { fno[x.id] = x.code ? seqOf(x) : String(i + 1); });   /* findings are named by their code and number (235.000) */
    var npf = 0;   /* photos are numbered in the order they appear in their findings */
    var mains = NS.filter(function (q) { return q[0].length === 1; }).map(function (q) { return q[0]; }).concat(['']);
    var grid = mains.map(function (m) { var xs = f.filter(function (x) { return (x.code || '').slice(0, 1) === m; }); return xs.length ? '<tr><td>' + esc(m ? m + ' ' + nsName(m) : I18N.k('ui.ns-no-code', '– No code –')) + '</td>' + ['3', '2', '1', '0', 'iu'].map(function (t) { var n = xs.filter(function (x) { return String(x.tg) === t; }).length; return '<td class="n">' + (n || '') + '</td>'; }).join('') + '</tr>' : ''; }).join('');
    var secs = [], seen = {};
    f.forEach(function (x) { var k = x.code ? x.code.slice(0, 2) : ''; if (!seen[k]) { seen[k] = 1; secs.push(k); } });
    /* 1 – the assignment */
    var who = [me.name, me.role].filter(Boolean).join(', ');
    var a1 = [[L('ui.fdv-no', 'Report no.'), r.no], [L('ui.client', 'Client'), r.client], [L('ui.address', 'Address'), r.address], [L('ui.tb-pdate', 'Planned date'), dt ? fmt(r.date, { day: 'numeric', month: 'long', year: 'numeric' }) : ''], [L('ui.tb-done', 'Carried out'), doneTxt(r, f)], [L('ui.inspected-by', 'Inspected by'), [who, me.employer].filter(Boolean).join(' · ')],
      [L('ui.survey-level', 'Survey level (NS 3424)'), levelName(r.level || 1)], [L('ui.tb-scope', 'Scope'), I18N.k('ui.tb-scope-v', 'The common areas')], [L('ui.fdv-present', 'Present'), r.present], [L('ui.fdv-weather', 'Weather'), wxName(r.weather)]].filter(function (q) { return q[1]; });
    var b1 = [[L('ui.tb-bid', 'Building number'), r.bid], [L('ui.tb-bname', 'Building name'), r.bname], [L('ui.tb-eid', 'Property number'), r.eid], [L('ui.tb-ename', 'Property name'), r.ename], [L('ui.fdv-btype', 'Type of building'), btName(r.btype)], [L('ui.tb-bta', 'Gross area (BTA)'), r.bta ? nf.format(+r.bta) + ' m²' : ''], [L('ui.fdv-built', 'Year built'), r.built], [L('ui.fdv-renov', 'Last renovated'), r.renov], [L('ui.fdv-area', 'Usable area (BRA)'), r.area ? nf.format(+r.area) + ' m²' : ''], [L('ui.fdv-floors', 'Floors'), r.floors],
      [L('ui.fdv-structure', 'Load-bearing structure'), tyv(r.structure)], [L('ui.fdv-found', 'Foundation'), tyv(r.found)], [L('ui.fdv-roofc', 'Roof covering'), tyv(r.roofc)], [L('ui.fdv-heat', 'Heating and ventilation'), tyv(r.heat)], [L('ui.fdv-gnr', 'Gnr/bnr'), r.gnr], [L('ui.fdv-owner', 'Owner'), r.owner]].filter(function (q) { return q[1] !== '' && q[1] != null; });
    var app = false;   /* the appendix only repeated the conclusion's grade counts on a page of its own – left out (live check 2026-12-01 19:20) */   /* the appendix only when it has the grade table – photos sit in their findings (JP 2026-12-01) */
    var h = cover(r, f, me, worst, cost, app) +
      (revs(r).length ? '<div class="rp-revs"><h2 class="rp-toch">' + L('ui.fdv-revisions', 'Revisions') + '</h2><table class="rp-grid rp-revt"><thead><tr><th>Rev.</th><th>' + L('ui.date', 'Date') + '</th><th>' + L('ui.fdv-rev-change', 'What changed') + '</th></tr></thead><tbody>' + revs(r).map(function (v) { return '<tr><td>' + esc(v.n) + '</td><td>' + esc(fmt(v.date, { day: 'numeric', month: 'short', year: 'numeric' })) + '</td><td data-noi18n>' + esc(v.text || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
      '<section class="rp-sec"><h2>1 ' + L('ui.fdv-s1', 'Assignment') + '</h2><h3>1.1 ' + L('ui.fdv-the-inspection', 'The inspection') + '</h3><table class="rp-meta rp-kv">' + a1.map(function (q) { return '<tr><th>' + q[0] + '</th><td data-noi18n>' + esc(q[1]) + '</td></tr>'; }).join('') + '</table>' +
        (b1.length || r.bnotes ? '<h3>' + n1x() + L('ui.fdv-the-building', 'The building') + '</h3>' + (b1.length ? '<table class="rp-meta rp-kv">' + b1.map(function (q) { return '<tr><th>' + q[0] + '</th><td data-noi18n>' + esc(q[1]) + '</td></tr>'; }).join('') + '</table>' : '') + (r.bnotes ? '<p class="rp-p" data-noi18n>' + nl(r.bnotes) + '</p>' : '') : '') +
        [['ui.fdv-purpose', 'Purpose and scope', r.purpose], ['ui.fdv-background', 'Background', r.intro], ['ui.fdv-limits', 'Not examined', r.limits], ['ui.fdv-docs', 'Documents received', docsTxt(r)]].filter(function (q) { return q[2]; }).map(function (q) { return '<h3>' + n1x() + L(q[0], q[1]) + '</h3><p class="rp-p" data-noi18n>' + nl(q[2]) + '</p>'; }).join('') +
        (docsOf(r).length ? '<h3>' + n1x() + L('ui.tb-docs', 'Documents it rests on') + '</h3><table class="rp-grid"><thead><tr><th>' + L('ui.tb-dk-doc', 'Document') + '</th><th>' + L('ui.tb-dk', 'Kind') + '</th><th>' + L('ui.tb-dk-ok', 'Read') + '</th></tr></thead><tbody>' + docsOf(r).map(function (x) { return '<tr><td data-noi18n>' + esc(x.n) + '</td><td>' + esc(dkName(x.k)) + '</td><td>' + esc(x.ok ? I18N.k('ui.yes', 'Yes') : I18N.k('ui.no', 'No')) + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
        '<p class="rp-p rp-gintro">' + L('ui.fdv-grades-intro', 'Each finding is given a condition grade (TG) for what was seen, and a consequence grade (KG) for what it can lead to, after NS 3424.') + '</p><div class="rp-leg2"><div><h3>' + n1x() + L('ui.condition-grades', 'Condition grades') + '</h3>' + '</p><table class="rp-legend">' + ['0', '1', '2', '3', 'iu'].map(function (t) {
          return '<tr><td>' + tgb(t) + '</td><td>' + esc({ 0: I18N.k('ui.tg0-long', 'No symptoms – no signs of wear or damage.'), 1: I18N.k('ui.tg1-long', 'Small symptoms – normal wear, some maintenance may be needed.'), 2: I18N.k('ui.tg2-long', 'Medium symptoms – clear wear or damage, should be followed up.'), 3: I18N.k('ui.tg3-long', 'Large symptoms – serious damage or risk, needs action.'), iu: I18N.k('ui.tgiu-long', 'Not examined (no access).') }[t]) + '</td></tr>';
        }).join('') + '</table>' +
        '</div><div><h3>' + n1x() + L('ui.consequence-grades', 'Consequence grades') + '</h3><table class="rp-legend">' + ['0', '1', '2', '3'].map(function (k) {
          return '<tr><td>' + kgb({ kg: k }) + '</td><td>' + esc({ 0: I18N.k('ui.kg0-long', 'No consequences.'), 1: I18N.k('ui.kg1-long', 'Small consequences.'), 2: I18N.k('ui.kg2-long', 'Medium consequences.'), 3: I18N.k('ui.kg3-long', 'Large consequences – for safety, health, the environment, function or cost.') }[k]) + '</td></tr>';
        }).join('') + '</table></div></div><p class="rp-small">' + L('ui.tb-prio-expl', 'Priority is suggested from TG × KG – 6 or more immediate action, 4–5 within a year, 2–3 in 1–3 years, 1 in 3–5 years, 0 keep an eye on – and can be set by whoever assessed it. A part that causes damage elsewhere gets at least the priority of that damage.') + '</p>' + '</section>' +
      /* 2 – the conclusion */
      '<section class="rp-sec rp-newpage"><h2>2 ' + L('ui.fdv-s2', 'Conclusion') + '</h2>' +   /* each main section starts its own page (JP 2026-12-01: "some page structure looks messy") */
        (r.conclusion ? '<p class="rp-p rp-concl" data-noi18n>' + nl(r.conclusion) + '</p>' : '<p class="rp-p rp-muted">' + L('ui.fdv-no-conclusion', 'No conclusion written yet – add it with Conclusion above or in the inspection.') + '</p>') +
        '<h3>' + L('ui.fdv-findings-by-grade', 'Findings by condition grade') + '</h3><table class="rp-tgt"><thead><tr>' + ['3', '2', '1', '0', 'iu'].map(function (t) { return '<th>' + tgb(t) + '</th>'; }).join('') + '<th>' + L('ui.fdv-total', 'Total') + '</th></tr></thead><tbody><tr>' +
          ['3', '2', '1', '0', 'iu'].map(function (t) { return '<td><b>' + by(t).length + '</b><small>' + esc(tgName(t)) + '</small></td>'; }).join('') + '<td><b>' + f.length + '</b><small>' + L('ui.fdv-findings', 'findings') + '</small></td></tr></tbody></table>' +
        '<div class="rp-charts2">' + chartParts(f) + chartMatrix(f) + '</div>' +
        (todo.length ? '<h3>' + L('ui.tb-plan', 'Action plan') + '</h3><p class="rp-small">' + L('ui.tb-plan-s', 'By priority. A cause comes before the damage it leads to.') + '</p><table class="rp-todo"><thead><tr><th>' + L('ui.fdv-nr', 'No.') + '</th><th data-t="ui.grade">Grade</th><th>' + L('ui.priority', 'Priority') + '</th><th data-t="ui.building-part">Building part</th><th data-t="ui.action-2">Action</th><th>' + L('ui.tb-life-h', 'Remaining life') + '</th></tr></thead><tbody>' + todoRows(todo, f).map(function (o) { var x = o.x, q = o.q;
          var e = priOf(x, f);
          return '<tr><td class="rp-no">' + esc(fno[x.id]) + (tiOf(x) ? '<br><small>' + esc(tiOf(x)) + '</small>' : '') + '</td><td class="rp-grs">' + tgb(x.tg) + kgb(x) + '</td><td>' + (q && q.p ? '<span class="rp-pr" style="--c:' + RPC[q.p] + '">' + esc(priName(q.p)) + '</span>' : prb(x)) + (e.up ? '<br><small>' + esc(I18N.k('ui.tb-lifted', 'Lifted – the cause of TG{t} on {c}', { t: e.up.tg, c: e.up.code })) + '</small>' : '') + '</td><td data-noi18n>' + esc(partLabel(x)) + (x.cz ? '<br><small>' + esc(causeLine(x, r)) + '</small>' : '') + '</td><td data-noi18n>' + esc(q ? [q.typ ? actName(q.typ) : '', q.a].filter(Boolean).join(' – ') || '–' : '–') + (q && +q.c ? '<br><small>' + nf.format(+q.c) + ' kr ' + esc(I18N.k('ui.tb-exvat', 'excl. VAT')) + '</small>' : '') + '</td><td>' + esc(x.life !== '' && x.life != null ? (+x.life ? I18N.k('ui.tb-years', '{n} years', { n: x.life }) : I18N.k('ui.tb-now', 'Now')) : '–') + '</td></tr>';
        }).join('') + '</tbody></table>' : '') +
        (function () { var cz = []; f.forEach(function (x) { if (x.cz && cz.indexOf(x.cz) < 0) cz.push(x.cz); }); return cz.length ? '<h3>' + L('ui.tb-together', 'Done together – the cause first') + '</h3>' + cz.map(function (c) { return '<p class="rp-p rp-tog"><b>' + esc(c + ' ' + partName(c, r)) + ' →</b> ' + esc(drives(f, c).map(function (g) { return seqOf(g) + ' ' + partName(g.code, r) + ' (TG' + (g.tg === 'iu' ? ' IU' : g.tg) + ')' + (g.ev ? ' – ' + I18N.k('ui.tb-ev-line', 'Repeated {e} until the cause is fixed', { e: (EVL().filter(function (q) { return q[0] === g.ev; })[0] || [0, ''])[1].toLowerCase() }) : ''); }).join(', ')) + '</p>'; }).join('') : ''; })() +
        (function () { var c0 = (r.parts || []).filter(function (p) { return ((r.ps || {})[p.c] || {}).st === 'chg' && !findsOf(f, p.c).length; }); return c0.length ? '<h3>' + L('ui.tb-chg0-rh', 'Changed – no finding recorded') + '</h3><p class="rp-p">' + esc(c0.map(function (p) { return p.c + ' ' + partName(p.c, r); }).join(', ')) + '</p>' : ''; })() +
        (function () { var iu = (r.parts || []).filter(function (p) { return ((r.ps || {})[p.c] || {}).st === 'iu'; }); return iu.length ? '<h3>' + L('ui.tb-ps-iu', 'Not examined') + '</h3><ul class="rp-p">' + iu.map(function (p) { var w = ((r.ps || {})[p.c] || {}).why; return '<li data-noi18n>' + esc(p.c + ' ' + partName(p.c, r) + (w ? ' – ' + whyName(w) : '')) + '</li>'; }).join('') + '</ul>' : ''; })() +
        costSummary(f, cost) + '</section>' +
      /* 3 – the main report: one sub-section per two-digit code */
      '<section class="rp-sec rp-newpage"><h2>3 ' + L('ui.fdv-s3', 'Main report') + '</h2>' + partsTable(r, f) + '<p class="rp-small">' + L('ui.findings-by-ns-3451', 'Findings by building part (NS 3451)') + '</p>' + (secs.length ? secs.map(function (k, si) {
        return '<section class="rp-part"><h3>3.' + (si + 1) + ' ' + (k ? (nsName(k) ? esc(nsName(k)) + ' <span class="rp-nsc">(NS ' + esc(k) + ')</span>' : esc(k)) : esc(I18N.k('ui.ns-no-code', '– No code –'))) + '</h3>' + f.filter(function (x) { return (x.code ? x.code.slice(0, 2) : '') === k; }).map(function (x) {
          var sub = [x.code && x.code.length > 2 ? x.code + ' ' + partName(x.code, r) : '', x.pl ? x.pl + (x.fl ? ', ' + x.fl : '') : x.part].filter(Boolean).join(' · '), e = priOf(x, f), dr = drives(f, x.code || '-');
          var mt = [fdate(x) && !x.fx ? I18N.k('ui.tb-seen-on', 'Seen {d}', { d: fmt(fdate(x), { day: 'numeric', month: 'short', year: 'numeric' }) }) : '', x.kt ? I18N.k('ui.consequence-for', 'Consequence for') + ': ' + ktText(x.kt) : '', x.life !== '' && x.life != null ? I18N.k('ui.tb-life-n', 'Remaining life {n} years', { n: x.life }) : '', x.ev ? (EVL().filter(function (q) { return q[0] === x.ev; })[0] || [0, ''])[1] : '', x.fx ? I18N.k('ui.tb-fx', 'From the condition survey {y} – not inspected now', { y: x.fx }) : ''].filter(Boolean).join(' · ');
          return '<div class="rp-f"><div class="rp-gr"><span class="rp-no">' + esc(fno[x.id]) + '</span>' + (tiOf(x) ? '<small class="rp-ti">' + esc(tiOf(x)) + '</small>' : '') + '<span class="rp-grs">' + tgb(x.tg) + kgb(x) + '</span>' + (e.p ? prb(x) : '') + '</div><div class="rp-ft" data-noi18n>' + (sub ? '<p class="rp-where">' + esc(sub) + '</p>' : '') + '<p>' + esc(x.text) + '</p>' +
            (x.cz ? '<p class="rp-act rp-cz">' + esc(causeLine(x, r)) + '</p>' : '') + (dr.length ? '<p class="rp-act rp-cz">' + esc(I18N.k('ui.tb-leads2', 'Leads to {l} – fixed first', { l: dr.map(function (g) { return seqOf(g); }).join(', ') })) + '</p>' : '') + (e.up ? '<p class="rp-act rp-cz">' + esc(I18N.k('ui.tb-lifted', 'Lifted – the cause of TG{t} on {c}', { t: e.up.tg, c: e.up.code })) + '</p>' : '') +
            (x.cause ? '<p class="rp-act">' + L('ui.cause', 'Cause') + ': ' + esc(x.cause) + '</p>' : '') + ttRp(x) + (mt ? '<p class="rp-act">' + esc(mt) + '</p>' : '') +
            (RP.photos && photosOf(x).length ? '<div class="rp-fph">' + photosOf(x).map(function (q) { return '<figure><img class="rp-ph" data-rph="' + esc(q.ph) + '" alt=""><figcaption>' + esc(I18N.k('ui.fdv-photo-n', 'Photo {n}', { n: ++npf })) + '</figcaption></figure>'; }).join('') + '</div>' : '') + '</div></div>';
        }).join('') + '</section>';
      }).join('') : '<p data-t="ui.no-findings-were-recorded">No findings were recorded.</p>') +
        fotoDoc(r, secs.length + 1) +
        (r.notes ? '<section class="rp-part"><h3>3.' + (secs.length + 1 + (fotoDoc(r, 0) ? 1 : 0)) + ' ' + L('ui.notes', 'Notes') + '</h3><p class="rp-notes" data-noi18n>' + nl(r.notes) + '</p></section>' : '') + '</section>' +
      /* 4 – appendices: the grade table (photos are in their findings) */
      (app ? '<section class="rp-sec rp-newpage"><h2>4 ' + L('ui.fdv-s4', 'Appendices') + '</h2><h3>' + nx() + L('ui.fdv-grade-table', 'Grades per main group (table)') + '</h3><table class="rp-grid"><thead><tr><th>' + L('ui.building-part-ns-3451', 'Building part (NS 3451)') + '</th>' + ['3', '2', '1', '0', 'iu'].map(function (t) { return '<th class="n">' + TG[t][0] + '</th>'; }).join('') + '</tr></thead><tbody>' + grid + '</tbody></table></section>' : '') +
      '<footer class="rp-foot" data-noi18n>' + [esc([me.name, me.role].filter(Boolean).join(', ')), esc(me.employer || ''), r.no ? esc(I18N.k('ui.fdv-report-no', 'Report no. {n}', { n: r.no })) : '', esc(r.building || ''), esc(doneTxt(r, f)) || dt, esc(me.email || ''), esc(me.phone || '')].filter(Boolean).join(' · ') + '</footer>';
    return h;
  }
  /* ---------- the data ---------- */
  function rec(id) { var r = H.recs()[id]; return r && !r.del && r.d ? r : null; }
  function isNew(r) { return !!(r && r.d && r.d.v === 2); }
  function finds(id) {
    var ir = rec(id), PX = {}; ((ir && ir.d && ir.d.parts) || []).forEach(function (p) { if (p.src === 'x') PX[p.c] = anOf(p); });
    var f = H.list('inf').filter(function (r) { return r.d.pi === id; }).map(function (r) { var x = Object.assign({ id: r.id, by: r.by }, r.d); if (PX[x.code]) x.an = PX[x.code]; else delete x.an; return x; }).sort(byCode);
    var gr = {}; f.forEach(function (x) { if (x.an) (gr[x.code] = gr[x.code] || []).push(x); }); Object.keys(gr).forEach(function (c) { var g = gr[c]; if (g.length > 1) g.forEach(function (x, i) { x.ti = i + 1; x.tn = g.length; }); });
    return f;
  }
  /* a part from the survey file is an anlegg as in the FDV system: its number never changes and everything found on it hangs on it (JP 2026-12-02) */
  function anOf(p) { var c = String(p.c || ''); return p.an || (c.indexOf('.') > 0 ? c : c + '.000'); }
  function tiOf(x) { return x && x.tn > 1 ? k('ui.tb-tin', 'condition {i} of {n}', { i: x.ti, n: x.tn }) : ''; }
  /* the tiltak on a condition – several (JP 2026-12-02); older findings read their one action as one tiltak */
  function tiltak(x) { if (Array.isArray(x.tt)) return x.tt; return x.action || x.atp || +x.cost ? [{ typ: x.atp || '', a: x.action || '', c: +x.cost || 0, p: priOwn(x) }] : []; }
  function full(r) { return Object.assign({ id: r.id }, r.d, { building: r.d.name, by: r.d.by, findings: finds(r.id) }); }
  function gOf(r) { return r && r.d && r.d.pid ? H.gOfPid(r.d.pid) : ''; }
  function can(a, r) { return H.canG(a, gOf(r)); }
  function worstOf(f) { return ['3', '2', '1', '0'].filter(function (t) { return f.some(function (x) { return String(x.tg) === t; }); })[0]; }
  function nextNo() { var y = String(new Date().getFullYear()), hi = 0; H.list('insp').forEach(function (r) { var m = String(r.d.no || '').match(/^(\d{4})-(\d+)$/); if (m && m[1] === y) hi = Math.max(hi, +m[2]); }); return y + '-' + ('00' + (hi + 1)).slice(-3); }
  function tgChip(t) { return t != null && TG[t] ? '<span class="stt ' + ({ 0: 'stt-ok', 1: 'stt-plan', 2: 'stt-soon', 3: 'stt-bad', iu: 'stt-na' })[t] + '">' + TG[t][0] + '</span>' : ''; }
  /* ---------- the list: its own menu item, Befaringer (JP 2026-11-30 17:34), an overview with status (17:53) ---------- */
  var ST = [['', 'ui.tb-st-0', 'Not started', 'ne', 'stt-na'], ['go', 'ui.tb-st-go', 'In progress', 'wa', 'stt-soon'], ['done', 'ui.tb-st-done', 'Completed', 'ok', 'stt-ok']];
  function stOf(d) { return ST.filter(function (q) { return q[0] === ((d && d.st) || ''); })[0] || ST[0]; }
  function stTag(d) { var q = stOf(d); return '<span class="stt ' + q[4] + '">' + esc(k(q[1], q[2])) + '</span>'; }
  function locked(r) { return !!(r && r.d && r.d.lk && r.d.lk.at); }
  function canUnlock(r) { return locked(r) && (r.d.lk.by === (H.me() || {}).email || H.admin()); }
  function who(r, f) { var seen = {}, out = []; [r.d.by].concat(f.map(function (x) { return x.by; })).forEach(function (em) { if (em && !seen[em]) { seen[em] = 1; var n = H.realName(em), wr = H.workRole ? H.workRole(em) : ''; if (n) out.push(wr ? n + ' (' + wr + ')' : n); } }); return out; }
  function siteOf(d) { return [d.bid ? k('ui.tb-bid-s', 'Building {v}', { v: d.bid }) : '', d.eid ? k('ui.tb-eid-s', 'Property {v}', { v: d.eid }) : ''].filter(Boolean).join(' · '); }
  function listHtml(old) {
    var all = H.list('insp').filter(isNew).sort(function (a, b) { return (b.d.date || '').localeCompare(a.d.date || ''); });
    var n = function (st) { return all.filter(function (r) { return (r.d.st || '') === st; }).length; };
    var flt = ST.some(function (q) { return q[0] === IS.flt; }) ? IS.flt : 'all', mine = flt === 'all' ? all : all.filter(function (r) { return (r.d.st || '') === flt; });
    var acts = (H.canG('insp', '') ? '<div class="head-actions"><button type="button" class="pill-btn ghost sm" data-iquick><i class="bi bi-camera"></i> ' + esc(k('ui.tb-ph-quick', 'Start a photo round')) + '</button><button type="button" class="pill-btn sm" data-inew><i class="bi bi-plus-lg"></i> ' + esc(k('ui.ti-new', 'New inspection')) + '</button></div>' : '');
    var filt = !all.length ? '' : '<div class="t-pick t-ifilt t-noprint" role="group" aria-label="' + esc(k('ui.tb-filter', 'Show')) + '">' + [['all', k('ui.tb-all', 'All'), all.length]].concat(ST.map(function (q) { return [q[0] || 'none', k(q[1], q[2]), n(q[0])]; })).map(function (q) { var v = q[0] === 'none' ? '' : q[0], on = q[0] === 'all' ? flt === 'all' : flt === v; return '<label><input type="radio" name="iflt" data-iflt="' + q[0] + '"' + (on ? ' checked' : '') + '>' + esc(q[1]) + ' <span class="t-n">' + q[2] + '</span></label>'; }).join('') + '</div>';
    /* one row like Documentation's lists: the status filter on the left, New inspection on the right (JP 21:47) */
    var out = '<div class="t-ilhead">' + filt + '<span class="spacer"></span>' + acts + '</div>';
    var twin = function (r) { var o = all.filter(function (x) { return x.id !== r.id && normN(x.d.name) === normN(r.d.name); })[0]; return o ? '<span class="stt stt-na" title="' + esc(k('ui.tb-twin-t', 'Two inspections have this name')) + '">' + esc(k('ui.tb-twin', 'Same name as {no}', { no: o.d.no || fmt(o.d.date) })) + '</span>' : ''; };
    var rows = mine.map(function (r) { var f = finds(r.id), w = worstOf(f), t3 = f.filter(function (x) { return String(x.tg) === '3'; }).length, pn = r.d.pid ? H.projName(r.d.pid) : '', wh = who(r, f);
      return '<li class="kit-item dx-row t-irow2"><button type="button" class="kit-main" data-iopen="' + esc(r.id) + '"><span class="kit-ic" style="--c:var(--acc)"><i class="bi bi-clipboard2-check"></i></span>' +
        '<span class="kit-x"><b>' + esc(r.d.name) + '</b><small>' + esc([r.d.no, siteOf(r.d), r.d.date ? fmt(r.d.date) : '', pn].filter(Boolean).join(' · ')) + '</small>' +
        '<span class="t-itags">' + stTag(r.d) + twin(r) + (function () { var np = pile(r.id).length; return np ? '<span class="stt stt-soon">' + esc(phN(np)) + '</span>' : ''; })() + (locked(r) ? '<span class="stt stt-na"><i class="bi bi-lock-fill"></i> ' + esc(k('ui.tb-locked', 'Locked')) + '</span>' : '') + '<span class="stt stt-na">' + esc(f.length === 1 ? k('ui.tb-nf1', '1 finding') : k('ui.ti-nf', '{n} findings', { n: f.length })) + '</span>' + (t3 ? '<span class="stt stt-bad">' + t3 + ' TG3</span>' : w ? tgChip(w) : '') + '</span>' +
        (wh.length ? '<small class="t-iwho"><i class="bi bi-people"></i> ' + esc(wh.join(', ')) + '</small>' : '') + '</span><i class="bi bi-chevron-right fdv-go"></i></button></li>'; }).join('');
    if (rows) out += '<ul class="kit-list dx-list">' + rows + '</ul>';
    else if (all.length) out += '<div class="t-inone"><i class="bi bi-funnel"></i><span>' + esc(k('ui.tb-none-st', 'None with this status.')) + '</span><button type="button" class="pill-btn ghost sm" data-iflt="all">' + esc(k('ui.tb-show-all', 'Show all')) + '</button></div>';
    else out += '<p class="empty kit-empty">' + esc(k('ui.tb-empty', 'No inspections yet. Start with the building, then go through its parts by NS 3451 – from the last condition survey or from the list – and the report is made for you.')) + '</p>';
    if (old) out += '<p class="t-h">' + esc(k('ui.tb-old', 'Reports sent from /cmd')) + '</p><ul class="t-list">' + old + '</ul>';
    return '<div class="dc-host t-insp2"><section class="card kit-card kit-wide dc-card t-icard">' + out + '</section></div>';
  }
  /* ---------- one befaring: laid out like a project in Documentation – back, title, status, ⋯, the steps (JP 17:11 / 17:37) ---------- */
  var STEPS = [['b', 'ui.tb-s-b', 'Building'], ['p', 'ui.tb-s-p', 'Building parts'], ['r', 'ui.tb-s-r', 'Report']];
  function stepsOf(d) { return d && d.phtab ? [STEPS[0], ['i', 'ui.tb-s-i', 'Photos'], STEPS[1], STEPS[2]] : STEPS; }   /* the photos get a tab of their own when someone opens it (JP 2026-12-02) */
  function stepOf(d) { var ss = stepsOf(d); return { f: 'p', c: 'r' }[IS.tab] || (ss.some(function (s) { return s[0] === IS.tab; }) ? IS.tab : IS.tab === 'i' ? 'p' : 'b'); }
  function view(id) {
    var r = rec(id); if (!r) return '<div class="dc-host t-insp2"><section class="card kit-card kit-wide dc-card t-icard"><p class="empty kit-empty">' + esc(k('ui.ti-gone', 'This inspection is not here (any more).')) + '</p></section></div>';
    var d = r.d, f = finds(id), lk = locked(r), ed = can('insp', r) && !lk, step = stepOf(d), q = stOf(d), npl = pile(id).length;
    var menu = '<span class="dc-addm dc-pmenu t-imenu"><button type="button" class="icon-btn sm" data-imenu aria-expanded="' + (IS.menu === id) + '" aria-label="' + esc(k('ui.ti-kick', 'Inspection')) + '"><i class="bi bi-three-dots"></i></button><span class="dc-addlist" role="menu"' + (IS.menu === id ? '' : ' hidden') + '>' +
      (ed ? '<button type="button" class="dc-additem" role="menuitem" data-iedit="' + esc(id) + '"><i class="bi bi-pencil"></i><span>' + esc(k('ui.ti-edit-h', 'Edit the inspection')) + '<small>' + esc(k('ui.tb-edit-s', 'Name, numbers, the building, date')) + '</small></span></button>' : '') +
      (can('insp', r) && !lk ? ST.map(function (s) { return '<button type="button" class="dc-additem" role="menuitemradio" aria-checked="' + (s[0] === (d.st || '')) + '" data-ist="' + esc(id) + ':' + s[0] + '"><i class="bi bi-' + (s[0] === (d.st || '') ? 'check-circle' : 'circle') + '"></i><span>' + esc(k(s[1], s[2])) + '</span></button>'; }).join('') : '') +
      (can('insp', r) && !lk ? '<button type="button" class="dc-additem" role="menuitem" data-ilock="' + esc(id) + '"><i class="bi bi-lock"></i><span>' + esc(k('ui.tb-lock', 'Lock')) + '<small>' + esc(k('ui.tb-lock-s', 'Nothing can be changed – the report stays as it is')) + '</small></span></button>' : '') +
      (canUnlock(r) ? '<button type="button" class="dc-additem" role="menuitem" data-iunlock="' + esc(id) + '"><i class="bi bi-unlock"></i><span>' + esc(k('ui.tb-unlock', 'Unlock')) + '</span></button>' : '') +
      (H.canG('delinsp', gOf(r), [id]) ? '<button type="button" class="dc-additem" role="menuitem" data-idel="' + esc(id) + '"><i class="bi bi-trash3"></i><span>' + esc(k('ui.tb-del', 'Delete the inspection')) + '</span></button>' : '') + '</span></span>';
    var head = '<div class="fdv-top"><button type="button" class="fdv-back" data-iback><i class="bi bi-chevron-left"></i> ' + esc(k('ui.ti-list', 'Inspections')) + '</button>' +
      '<div class="fdv-title"><h2>' + esc(d.name) + '</h2><small>' + esc([d.no, siteOf(d), d.date ? fmt(d.date, { day: 'numeric', month: 'long', year: 'numeric' }) : ''].filter(Boolean).join(' · ')) + '</small>' + (function () { var wh = who(r, finds(r.id)); return wh.length ? '<small class="t-iwho t-iwho2"><i class="bi bi-people"></i> ' + esc(wh.join(', ')) + '</small>' : ''; })() + '</div>' +
      '<span class="dc-verdict dc-v-' + q[3] + '">' + (lk ? '<i class="bi bi-lock-fill"></i> ' : '') + esc(k(q[1], q[2])) + '</span>' + menu + '</div>';
    var sub = { b: [siteOf(d) || d.address || [btName(d.btype), d.built ? k('ui.tx-built', 'Built {y}', { y: d.built }) : '', d.bta ? 'BTA ' + d.bta + ' m²' : ''].filter(Boolean).join(' · '), k('ui.tb-s-b0', 'Fill in the building')]   /* any building fact counts, not only the address (audit 2026-11-30) */, p: [f.length === 1 ? k('ui.tb-nf1', '1 finding') : k('ui.ti-nf', '{n} findings', { n: f.length }), k('ui.tb-s-p0', 'Nothing yet')], r: [d.conclusion ? k('ui.tb-s-r1', 'Conclusion written') : '', k('ui.tb-s-r0', 'PDF and Excel')], i: [npl ? phN(npl) : '', k('ui.tb-ph-nall', '{n} photos', { n: pics(id).length })] };
    var pp = partsOf(r, f), pdone = pp.filter(function (x) { return x.c && (pstate(d, x.c).st || findsOf(f, x.c).length); }).length;
    if (pp.length) sub.p[0] = k('ui.tb-s-pchk', '{a} of {b} checked', { a: pdone, b: pp.length });   /* how far you are, also while photos wait (JP 17:38) */
    var pwait = !d.phtab && npl ? (npl === 1 ? k('ui.dcn-bk-ph1', '1 photo') : k('ui.tb-ph-nall', '{n} photos', { n: npl })) : '';
    var nav = '<nav class="dc-fsteps" role="tablist" aria-label="' + esc(k('ui.dx-steps', 'Steps')) + '">' + stepsOf(d).map(function (s, i) { var sm = sub[s[0]]; return '<button type="button" role="tab" aria-selected="' + (s[0] === step) + '" data-istep="' + s[0] + '"' + (s[0] === 'i' && npl ? ' class="t-phwait"' : '') + '><b><span class="dc-fn">' + (i + 1) + '</span><span class="dc-fname">' + esc(k(s[1], s[2])) + '</span></b><small>' + (s[0] === 'p' ? esc((pp.length || f.length ? sm[0] : '') || (pwait ? '' : sm[1])) + (pwait ? ((pp.length || f.length) ? ' · ' : '') + '<span class="t-phw">' + esc(pwait) + '</span>' : '') : esc(sm[0] || sm[1])) + '</small></button>'; }).join('') + '</nav>';
    /* four numbers under the steps, the same tiles as a Documentation project (JP 2026-12-01: "bland and inconsistent") */
    var tiles = '';
    if ((f.length || (d.parts || []).length) && IS.pick !== id && !(IS.part && IS.part.id === id)) {
      var t3 = f.filter(function (x) { return String(x.tg) === '3'; }).length, kr = f.reduce(function (a, x) { return a + (+x.cost || 0); }, 0);
      tiles = '<div class="kit-tiles dc-tiles t-itiles">' + [[k('ui.tb-s-p', 'Building parts'), partsOf(r, f).length], [k('ui.tb-findings', 'Findings'), f.length], ['TG 3', t3, t3 ? 'bad' : ''], [k('ui.tb-c-kr', 'kr excl. VAT'), nf.format(Math.round(kr))]].map(function (q) { return '<div class="kit-tile' + (q[2] ? ' t-itbad' : '') + '"><span>' + esc(q[0]) + '</span><b class="tnum">' + esc(q[1]) + '</b></div>'; }).join('') + '</div>';
    }
    var body = (lk ? '<div class="dc-fverd dc-v-ne t-ilocked"><b><i class="bi bi-lock-fill"></i> ' + esc(k('ui.tb-locked-h', 'Locked')) + '</b><small>' + esc(k('ui.tb-locked-by', 'Locked by {n} {d} – nothing can be changed.', { n: H.realName(d.lk.by) || d.lk.by || '', d: fmt(new Date(d.lk.at).toISOString().slice(0, 10)) })) + '</small>' + (canUnlock(r) ? '<div class="dc-facts"><button type="button" class="pill-btn ghost" data-iunlock="' + esc(id) + '"><i class="bi bi-unlock"></i> ' + esc(k('ui.tb-unlock', 'Unlock')) + '</button></div>' : '') + '</div>' : '') +
      (ed && !d.st && f.length ? '<div class="t-istnote"><span>' + esc(k('ui.tb-st-offer', 'This inspection has findings but is still “Not started”.')) + '</span><button type="button" class="pill-btn ghost sm" data-ist="' + esc(id) + ':go">' + esc(k('ui.tb-st-set', 'Set to In progress')) + '</button></div>' : '') +
      (!lk && d.ul && d.ul.at ? '<p class="muted dc-help t-iul"><i class="bi bi-unlock"></i> ' + esc(k('ui.tb-unlocked-by', 'Unlocked by {n} {d}', { n: H.realName(d.ul.by) || d.ul.by || '', d: fmt(new Date(d.ul.at).toISOString().slice(0, 10)) })) + '</p>' : '');
    if (step === 'b') body += buildingHtml(r, ed) + fnext('p', k('ui.tb-next-p', 'Next: building parts'));
    else if (step === 'i') body += phTabHtml(r, ed) + fnext('p', k('ui.tb-next-p', 'Next: building parts'));
    else if (step === 'p') body += (IS.pick === id || (IS.part && IS.part.id === id) ? '' : phStrip(r, ed)) + findingsHtml(r, f, ed) + (IS.pick === id || (IS.part && IS.part.id === id) ? '' : fnext('r', k('ui.tb-next-r', 'Next: report')));
    else body += reportHtml(r, conclusionHtml(r, ed));   /* the download bar first, then the conclusion and revisions, then the pages (audit 2026-11-30) */
    return '<div class="dc-host t-insp2"><section class="card kit-card kit-wide dc-card t-icard"><div class="fdv-page dc-page dc-flow" data-insp="' + esc(id) + '">' + head + nav + tiles + '<div class="fdv-body' + (IS.enter ? ' t-ienter t-ienter-' + IS.enter : '') + '">' + body + '</div></div></section></div>';
  }
  function fnext(s, label) { return '<div class="dc-fnext"><button type="button" class="pill-btn" data-istep="' + s + '">' + esc(label) + ' <i class="bi bi-chevron-right"></i></button></div>'; }
  /* ---------- step 2 – the building parts by NS 3451 (JP 2026-11-30 16:26–18:09, plan claude/plan-befaring-forhandsliste-2026-11-30.md) ----------
     The list comes from the last condition survey (Excel: one line per NS code, the first row of each code) or from the NS picker
     (main groups 2–7 → two-digit groups → parts), plus the team's own parts. Each part is gone through in order: unchanged, changed
     (findings) or not examined (with why). Findings are numbered per code (235.000, 235.001 …); a finding can name the part that
     causes it (cz) – the cause is lifted to at least the priority of what it causes, and the plan puts it first. */
  var NS3 = { '211': 'Klargjøring av tomt', '212': 'Byggegrop', '213': 'Grunnforsterkning', '214': 'Støttekonstruksjoner', '215': 'Pelefundamentering', '216': 'Direkte fundamentering', '217': 'Drenering', '218': 'Radonsikring', '219': 'Andre deler for grunn og fundamenter', '221': 'Rammer', '222': 'Søyler', '223': 'Bjelker', '224': 'Avstivende konstruksjoner', '225': 'Brannbeskyttelse av bærende konstruksjoner', '226': 'Kledning og overflate på bæresystemer', '227': 'Utstøpninger', '229': 'Andre deler for bæresystemer', '231': 'Bærende yttervegger', '232': 'Ikke-bærende yttervegger', '233': 'Glassfasader', '234': 'Vinduer, dører, porter', '235': 'Utvendig kledning og overflate', '236': 'Innvendig overflate på yttervegg', '237': 'Solavskjerming', '238': 'Utvendige fasadeinnretninger', '239': 'Andre deler for yttervegger', '2341': 'Utvendige vinduer', '2342': 'Dører i yttervegger', '2343': 'Porter', '241': 'Bærende innervegger', '242': 'Ikke-bærende innervegger', '243': 'Systemvegger, glassfelt', '244': 'Vinduer, dører, foldevegger', '245': 'Skjørt', '246': 'Kledning og overflate', '249': 'Andre deler for innervegger', '2441': 'Innvendige vinduer', '2442': 'Innvendige dører', '251': 'Frittbærende dekker', '252': 'Gulv på grunn', '253': 'Oppforet gulv, påstøp', '254': 'Gulvsystemer', '255': 'Gulvoverflate', '256': 'Faste himlinger og overflatebehandling', '257': 'Systemhimlinger', '259': 'Andre deler for dekker', '261': 'Primærkonstruksjon for yttertak', '262': 'Taktekning', '263': 'Glasstak, overlys, takluker', '264': 'Takoppbygg', '265': 'Gesimser, takrenner og nedløp', '266': 'Himling og innvendig overflate', '267': 'Prefabrikkerte takelementer', '269': 'Andre deler for yttertak', '271': 'Murte piper og ildsteder', '272': 'Monteringsferdige ildsteder', '273': 'Kjøkkeninnredning', '274': 'Innredning og garnityr for våtrom', '275': 'Skap og reoler', '276': 'Sittebenker, stolrader, bord', '277': 'Skilt og tavler', '279': 'Annet fast inventar', '281': 'Innvendige trapper', '282': 'Utvendige trapper', '283': 'Ramper', '284': 'Balkonger og verandaer', '285': 'Tribuner og amfier', '286': 'Baldakiner og skjermtak', '287': 'Rekkverk, håndlister og avskjerminger', '288': 'Rister og matter', '289': 'Andre deler for trapper og balkonger', '291': 'Andre bygningsmessige deler', '311': 'Bunnledninger for sanitærinstallasjoner', '312': 'Ledningsnett for sanitærinstallasjoner', '313': 'Armaturer for sanitærinstallasjoner', '314': 'Utstyr for sanitærinstallasjoner', '315': 'Sanitærutstyr', '316': 'Isolasjon av sanitærinstallasjoner', '319': 'Andre deler for sanitærinstallasjoner', '321': 'Bunnledninger for varmeinstallasjoner', '322': 'Ledningsnett for varmeinstallasjoner', '323': 'Armaturer for varmeinstallasjoner', '324': 'Utstyr for varmeinstallasjoner', '325': 'Varmeelementer', '326': 'Isolasjon av varmeinstallasjoner', '329': 'Andre deler for varmeinstallasjoner', '331': 'Installasjon for brannslokking med vann', '332': 'Installasjon for brannslokking med sprinkler', '333': 'Installasjon for brannslokking med vannspray', '334': 'Installasjon for brannslokking med pulver', '335': 'Installasjon for brannslokking med gass', '336': 'Installasjon for manuell brannslokking (slangetromler, apparater)', '339': 'Andre deler for brannslokking', '341': 'Bunnledninger for gass og trykkluft', '342': 'Ledningsnett for gass og trykkluft', '343': 'Armaturer for gass og trykkluft', '344': 'Utstyr for gass og trykkluft', '349': 'Andre deler for gass og trykkluft', '351': 'Bunnledninger for varmepumpe- og kuldeinstallasjoner', '352': 'Ledningsnett for varmepumpe- og kuldeinstallasjoner', '353': 'Armaturer for varmepumpe- og kuldeinstallasjoner', '354': 'Varmepumper og kuldeaggregater', '355': 'Kjøle- og fryserom', '356': 'Isolasjon av varmepumpe- og kuldeinstallasjoner', '359': 'Andre deler for varmepumpe- og kuldeinstallasjoner', '361': 'Kanaler i grunnen for luftbehandling', '362': 'Kanalnett for luftbehandling', '363': 'Utstyr for luftfordeling', '364': 'Utstyr for luftbehandling (aggregater)', '365': 'Kanalnett og utstyr for avtrekk (kjøkken, avsug)', '366': 'Isolasjon av luftbehandlingsinstallasjoner', '367': 'Brannspjeld og røykventilasjon', '369': 'Andre deler for luftbehandling', '371': 'Bunnledninger for komfortkjøling', '372': 'Ledningsnett for komfortkjøling', '373': 'Armaturer for komfortkjøling', '374': 'Utstyr for komfortkjøling', '375': 'Kjøleelementer', '376': 'Isolasjon av komfortkjøling', '379': 'Andre deler for komfortkjøling', '381': 'Bunnledninger for vannbehandling', '382': 'Ledningsnett for vannbehandling', '383': 'Armaturer for vannbehandling', '384': 'Utstyr for vannbehandling', '389': 'Andre deler for vannbehandling', '391': 'Andre VVS-installasjoner', '411': 'Systemer for kabelføring', '412': 'Jording for elkraftinstallasjoner', '413': 'Lynvern', '414': 'Elektrotekniske tilpasninger for andre installasjoner', '419': 'Andre basisinstallasjoner for elkraft', '421': 'Høyspent kabler og ledninger', '422': 'Høyspent tavler og koblingsanlegg', '423': 'Transformatorer', '429': 'Andre deler for høyspent forsyning', '431': 'Systemer for elkraftinntak', '432': 'Installasjoner for hovedfordeling', '433': 'Elkraftfordeling til alminnelig forbruk', '434': 'Elkraftfordeling til driftstekniske installasjoner', '435': 'Elkraftfordeling til virksomhetsavhengige installasjoner', '436': 'Lading av elbil', '439': 'Andre deler for lavspent forsyning', '441': 'Installasjoner for belysning', '442': 'Belysningsutstyr', '443': 'Nødlys', '444': 'Ledelys', '449': 'Andre deler for lys', '451': 'Elvarmeovner', '452': 'Varmekabler og varmefolier', '453': 'Elkjeler og varmtvannsberedere', '454': 'Snøsmelteanlegg', '459': 'Andre deler for elvarme', '461': 'Elkraftaggregater', '462': 'UPS (avbruddsfri strømforsyning)', '463': 'Batterianlegg', '469': 'Andre deler for reservekraft', '471': 'Solcelleanlegg', '472': 'Vindkraft', '473': 'Energilagring', '479': 'Annen lokal elkraftproduksjon', '481': 'Overspenningsvern', '482': 'Jordfeilvern og vern mot elektrisk støt', '489': 'Annen elektrisk beskyttelse', '491': 'Andre elkraftinstallasjoner', '511': 'Systemer for kabelføring (ekom)', '512': 'Jording for ekom', '519': 'Andre basisinstallasjoner for ekom og automatisering', '521': 'Kabling for ekom', '522': 'Nettverk og trådløst', '523': 'Fiber og bredbåndsinntak', '529': 'Annen integrert kommunikasjon', '531': 'Telefonsentral', '532': 'Telefonapparater', '533': 'Personsøking', '539': 'Annen telefoni og personsøking', '541': 'Brannalarm', '542': 'Adgangskontroll', '543': 'Innbrudds- og overfallsalarm', '544': 'Pasientsignal og nødanrop', '545': 'Uranlegg og tidsregistrering', '546': 'Porttelefon og callinganlegg', '547': 'Kameraovervåking', '548': 'Talevarsling', '549': 'Andre alarm- og signalsystemer', '551': 'Lydanlegg', '552': 'TV- og antenneanlegg', '553': 'Bildeanlegg og storskjerm', '554': 'Teleslynge', '559': 'Annet lyd og bilde', '561': 'Sentral driftskontroll (SD-anlegg)', '562': 'Lokal automatisering', '563': 'Buss-systemer', '564': 'Energimåling', '569': 'Annen automatisering', '571': 'Instrumentering', '591': 'Andre installasjoner for ekom og automatisering', '611': 'Prefabrikkerte kjøle- og fryserom', '612': 'Prefabrikkerte våtrom', '613': 'Prefabrikkerte tekniske rom', '619': 'Andre prefabrikkerte rom', '621': 'Heiser', '622': 'Rulletrapper', '623': 'Rullebånd', '624': 'Løfteplattformer og trappeheiser', '625': 'Kraner og løfteutstyr', '626': 'Fasade- og vedlikeholdsutstyr', '629': 'Annen person- og varetransport', '631': 'Rørpost og dokumenttransport', '632': 'Avfallssug', '633': 'Tøy- og varetransport', '639': 'Andre transportanlegg', '641': 'Fjernvarme (inntak og sentral)', '642': 'Kjeler', '643': 'Varmepumper for oppvarming', '644': 'Solfangere', '649': 'Annen lokal varmeproduksjon', '651': 'Avfallsbehandling og komprimering', '652': 'Sentralstøvsuger', '653': 'Avfallsbeholdere og nedgravde containere', '659': 'Annet for avfall og støvsuging', '661': 'Fastmontert spesialutrustning for virksomhet', '671': 'Løs spesialutrustning for virksomhet', '681': 'Løst inventar', '682': 'Postkasser og skilt', '683': 'Utstyr i fellesrom', '689': 'Annet inventar', '691': 'Andre tekniske installasjoner', '711': 'Grovplanert terreng', '712': 'Drenering', '713': 'Forsterket grunn', '714': 'Fylling og masseutskifting', '719': 'Annet bearbeidet terreng', '721': 'Støttemurer og andre murer', '722': 'Trapper og ramper i terreng', '723': 'Frittstående bygninger og skur', '724': 'Svømmebasseng og fontener', '725': 'Gjerder, porter og bommer', '726': 'Utendørs rekkverk og håndlister', '727': 'Kulverter og tunneler', '728': 'Leskur og overbygg', '729': 'Andre utendørs konstruksjoner', '731': 'Utendørs vann og avløp', '732': 'Overvann og utvendig drenering', '733': 'Utendørs varme (rør)', '734': 'Utendørs brannvann og hydranter', '735': 'Utendørs gass', '736': 'Utendørs kjøling', '737': 'Kummer, tanker og separatorer', '739': 'Andre utendørs røranlegg', '741': 'Utendørs kabelføring og jording', '742': 'Utendørs høyspent forsyning', '743': 'Utendørs lavspent forsyning', '744': 'Utendørs lys', '745': 'Utendørs elvarme og snøsmelting', '746': 'Lading av elbil utendørs', '749': 'Annen utendørs elkraft', '751': 'Utendørs kabling for ekom', '752': 'Utendørs alarm og adgangskontroll', '753': 'Utendørs kameraovervåking', '759': 'Annen utendørs ekom og automatisering', '761': 'Veier', '762': 'Plasser og parkering', '763': 'Gang- og sykkelveier', '764': 'Idretts- og lekeplasser', '765': 'Kantstein og belegg', '769': 'Andre veier og plasser', '771': 'Gressarealer', '772': 'Beplantning', '773': 'Utstyr i park og hage (benker, lekeapparater)', '779': 'Annet park og grøntanlegg', '781': 'Utendørs infrastruktur', '791': 'Andre utendørs anlegg' };
  var NS3EN = {"211": "Site preparation", "212": "Excavation", "213": "Ground reinforcement", "214": "Retaining structures", "215": "Pile foundations", "216": "Direct foundations", "217": "Drainage", "218": "Radon protection", "219": "Other ground and foundation parts", "221": "Frames", "222": "Columns", "223": "Beams", "224": "Bracing structures", "225": "Fire protection of load-bearing structures", "226": "Cladding and surface of load-bearing structures", "227": "Infills", "229": "Other load-bearing parts", "231": "Load-bearing external walls", "232": "Non-load-bearing external walls", "233": "Glass facades", "234": "Windows, doors, gates", "235": "External cladding and surface", "236": "Internal surface of external walls", "237": "Sun shading", "238": "Facade fittings", "239": "Other external wall parts", "2341": "External windows", "2342": "Doors in external walls", "2343": "Gates", "241": "Load-bearing internal walls", "242": "Non-load-bearing internal walls", "243": "System walls, glass partitions", "244": "Windows, doors, folding walls", "245": "Skirts", "246": "Cladding and surface", "249": "Other internal wall parts", "2441": "Internal windows", "2442": "Internal doors", "251": "Suspended floors", "252": "Ground-bearing floors", "253": "Raised floors, screed", "254": "Floor systems", "255": "Floor finishes", "256": "Fixed ceilings and surface treatment", "257": "System ceilings", "259": "Other floor parts", "261": "Primary roof structure", "262": "Roofing", "263": "Glass roofs, skylights, roof hatches", "264": "Roof structures", "265": "Eaves, gutters and downpipes", "266": "Ceiling and internal surface", "267": "Prefabricated roof elements", "269": "Other roof parts", "271": "Masonry chimneys and fireplaces", "272": "Prefabricated fireplaces", "273": "Kitchen fittings", "274": "Fittings for wet rooms", "275": "Cupboards and shelving", "276": "Benches, seating rows, tables", "277": "Signs and boards", "279": "Other fixed fittings", "281": "Internal stairs", "282": "External stairs", "283": "Ramps", "284": "Balconies and verandas", "285": "Stands and amphitheatres", "286": "Canopies and shelters", "287": "Railings, handrails and screens", "288": "Gratings and mats", "289": "Other stair and balcony parts", "291": "Other building parts", "311": "Underground pipes for sanitary installations", "312": "Pipework for sanitary installations", "313": "Valves and fittings for sanitary installations", "314": "Equipment for sanitary installations", "315": "Sanitary fixtures", "316": "Insulation of sanitary installations", "319": "Other sanitary parts", "321": "Underground pipes for heating", "322": "Pipework for heating", "323": "Valves and fittings for heating", "324": "Equipment for heating", "325": "Radiators and heat emitters", "326": "Insulation of heating installations", "329": "Other heating parts", "331": "Water fire extinguishing", "332": "Sprinkler installation", "333": "Water mist installation", "334": "Powder extinguishing", "335": "Gas extinguishing", "336": "Manual fire fighting (hose reels, extinguishers)", "339": "Other fire extinguishing parts", "341": "Underground pipes for gas and compressed air", "342": "Pipework for gas and compressed air", "343": "Valves for gas and compressed air", "344": "Equipment for gas and compressed air", "349": "Other gas and compressed air parts", "351": "Underground pipes for heat pump and cooling", "352": "Pipework for heat pump and cooling", "353": "Valves for heat pump and cooling", "354": "Heat pumps and chillers", "355": "Cold and freezer rooms", "356": "Insulation of heat pump and cooling", "359": "Other heat pump and cooling parts", "361": "Ducts in the ground", "362": "Ductwork for ventilation", "363": "Air distribution equipment", "364": "Air handling units", "365": "Extract ducts and equipment (kitchen hoods)", "366": "Insulation of ventilation", "367": "Fire dampers and smoke ventilation", "369": "Other ventilation parts", "371": "Underground pipes for comfort cooling", "372": "Pipework for comfort cooling", "373": "Valves for comfort cooling", "374": "Equipment for comfort cooling", "375": "Cooling units", "376": "Insulation of comfort cooling", "379": "Other comfort cooling parts", "381": "Underground pipes for water treatment", "382": "Pipework for water treatment", "383": "Valves for water treatment", "384": "Water treatment equipment", "389": "Other water treatment parts", "391": "Other HVAC installations", "411": "Cable routing systems", "412": "Earthing for electrical installations", "413": "Lightning protection", "414": "Electrical adaptations for other installations", "419": "Other basic electrical installations", "421": "High-voltage cables and lines", "422": "High-voltage switchgear", "423": "Transformers", "429": "Other high-voltage supply parts", "431": "Power intake", "432": "Main distribution", "433": "Distribution to general consumption", "434": "Distribution to building services", "435": "Distribution to business installations", "436": "EV charging", "439": "Other low-voltage supply parts", "441": "Lighting installations", "442": "Light fittings", "443": "Emergency lighting", "444": "Exit signs", "449": "Other lighting parts", "451": "Electric heaters", "452": "Heating cables and foils", "453": "Electric boilers and water heaters", "454": "Snow melting", "459": "Other electric heating parts", "461": "Generators", "462": "UPS (uninterruptible power supply)", "463": "Battery systems", "469": "Other backup power parts", "471": "Solar panels", "472": "Wind power", "473": "Energy storage", "479": "Other local power generation", "481": "Surge protection", "482": "Earth-fault and shock protection", "489": "Other electrical protection", "491": "Other electrical installations", "511": "Cable routing (telecom)", "512": "Earthing for telecom", "519": "Other basic telecom and automation installations", "521": "Telecom cabling", "522": "Network and Wi-Fi", "523": "Fibre and broadband intake", "529": "Other integrated communication", "531": "Telephone exchange", "532": "Telephones", "533": "Paging", "539": "Other telephony and paging", "541": "Fire alarm", "542": "Access control", "543": "Burglar and panic alarm", "544": "Patient call and emergency alarm", "545": "Clocks and time recording", "546": "Door entry phones", "547": "CCTV", "548": "Voice alarm", "549": "Other alarm and signal systems", "551": "Sound systems", "552": "TV and aerial systems", "553": "Video and large screens", "554": "Induction loops", "559": "Other sound and video", "561": "Building management system (BMS)", "562": "Local automation", "563": "Bus systems", "564": "Energy metering", "569": "Other automation", "571": "Instrumentation", "591": "Other telecom and automation installations", "611": "Prefabricated cold and freezer rooms", "612": "Prefabricated wet rooms", "613": "Prefabricated technical rooms", "619": "Other prefabricated rooms", "621": "Lifts", "622": "Escalators", "623": "Moving walkways", "624": "Lifting platforms and stair lifts", "625": "Cranes and lifting equipment", "626": "Facade access equipment", "629": "Other passenger and goods transport", "631": "Pneumatic tube systems", "632": "Waste suction", "633": "Laundry and goods transport", "639": "Other transport systems", "641": "District heating (intake and substation)", "642": "Boilers", "643": "Heat pumps for heating", "644": "Solar collectors", "649": "Other local heat production", "651": "Waste handling and compaction", "652": "Central vacuum", "653": "Waste bins and underground containers", "659": "Other waste and vacuum", "661": "Fixed special equipment for the business", "671": "Loose special equipment for the business", "681": "Loose furniture", "682": "Mailboxes and signs", "683": "Equipment in common rooms", "689": "Other furnishing", "691": "Other technical installations", "711": "Rough-graded terrain", "712": "Drainage", "713": "Reinforced ground", "714": "Fill and soil replacement", "719": "Other worked terrain", "721": "Retaining and other walls", "722": "Stairs and ramps in the terrain", "723": "Free-standing buildings and sheds", "724": "Pools and fountains", "725": "Fences, gates and barriers", "726": "Outdoor railings and handrails", "727": "Culverts and tunnels", "728": "Shelters and canopies", "729": "Other outdoor structures", "731": "Outdoor water and sewage", "732": "Surface water and outdoor drainage", "733": "Outdoor heating pipes", "734": "Outdoor fire water and hydrants", "735": "Outdoor gas", "736": "Outdoor cooling", "737": "Manholes, tanks and separators", "739": "Other outdoor pipework", "741": "Outdoor cable routing and earthing", "742": "Outdoor high-voltage supply", "743": "Outdoor low-voltage supply", "744": "Outdoor lighting", "745": "Outdoor electric heating and snow melting", "746": "Outdoor EV charging", "749": "Other outdoor electrical", "751": "Outdoor telecom cabling", "752": "Outdoor alarm and access control", "753": "Outdoor CCTV", "759": "Other outdoor telecom and automation", "761": "Roads", "762": "Squares and parking", "763": "Footpaths and cycle paths", "764": "Sports and play areas", "765": "Kerbs and paving", "769": "Other roads and squares", "771": "Lawns", "772": "Planting", "773": "Park and garden equipment (benches, play equipment)", "779": "Other parks and green areas", "781": "Outdoor infrastructure", "791": "Other outdoor facilities"};   /* English names for the English Team (audit 2026-11-30); Norwegian stays the standard's own words */
  /* the team's imported NS 3451 names win over the built-in list – names, the picker and the checks (JP 2026-12-07 #17: the built-in one is off in places) */
  function NSU() { return window.__teamNs ? window.__teamNs() : null; }
  function ns3Keys() { var u = NSU(); return u ? Object.keys(u).filter(function (c) { return /^\d{4}$/.test(c) || (/^\d{3}$/.test(c) && !/0$/.test(c)); }) : Object.keys(NS3); }
  function ns3Name(c) { var u = NSU(); if (u) { if (!u[c]) return ''; var bw = String(NS3[c] || '').toLowerCase().split(/[^a-zæøå]+/)[0]; return !nb() && NS3EN[c] && bw && u[c].toLowerCase().indexOf(bw.slice(0, 5)) === 0 ? NS3EN[c] : u[c]; } return !nb() && NS3EN[c] ? NS3EN[c] : NS3[c] || ''; }
  function inList(c) { var u = NSU(); c = String(c || '').split('.')[0]; return !u || !/^\d{3}$/.test(c) || !!u[c]; }
  /* the usual causes of damage on a part (first in "What causes it?") */
  var USUAL = { '231': ['217', '265', '711'], '235': ['2341', '265', '262'], '236': ['2341', '231'], '246': ['217', '231', '312'], '252': ['217', '311'], '255': ['252', '312'], '256': ['262', '312'], '261': ['262', '265'], '2341': ['262', '265'], '281': ['2342'], '282': ['711'], '711': ['217'], '312': ['311'] };
  function nsTeam() { var r = H.recs().cfginspns; return r && !r.del && r.d && r.d.c && typeof r.d.c === 'object' ? r.d.c : {}; }
  /* the old free-text field for documents received: "Nei", "Ingen", "–" means none – not a document (live audit 2026-11-30) */
  /* the team and the client written two ways (BoligBygg KF / Boligbygg KF) are one company – shown once (audit 2026-11-30) */
  /* the worst condition grade and the most urgent priority among a part's findings – the parts list's right side (audit 2026-11-30) */
  function nowChips(fs, all) { if (!fs.length) return ''; var o = ['3', '2', '1', '0', 'iu'], w = fs.map(function (x) { return String(x.tg); }).filter(function (t) { return o.indexOf(t) >= 0; }).sort(function (a, b) { return o.indexOf(a) - o.indexOf(b); })[0];
    var e = fs.map(function (x) { return priOf(x, all); }).filter(function (x) { return x && x.p; }).sort(function (a, b) { return PRI.indexOf(a.p) - PRI.indexOf(b.p); })[0];
    return (w ? tgChip(w) : '') + (e ? priTag(e) : ''); }
  function sameCo(a, b) { var n = function (x) { return String(x || '').toLowerCase().replace(/[^a-z0-9æøå]/g, ''); }; return !!a && n(a) === n(b); }
  function docsTxt(d) { var t = String((d && d.docs) || '').trim(); return /^(nei|ingen|no|none|n\/a|-|–|—|0)\.?$/i.test(t) ? '' : t; }
  function isNs(c) { return /^[2-7]\d{0,3}$/.test(String(c || '')); }
  function partName(code, d) { code = String(code || ''); var p = d && (d.parts || []).filter(function (x) { return x.c === code; })[0]; if (p && p.n) return p.n; code = code.split('.')[0]; var t = nsTeam()[code]; if (t) return t; var n3 = ns3Name(code); if (n3) return n3; if (/^[2-7]\d0$/.test(code)) return nsName(code.slice(0, 2)) + (nb() ? ', generelt' : ', general'); return nsName(code); }   /* 210 = Grunn og fundamenter, generelt (JP 21:50) */
  function partsOf(r, f) {
    var d = r.d, seen = {}, out = [];
    (d.parts || []).forEach(function (p) { if (p && p.c && !seen[p.c]) { seen[p.c] = 1; out.push(p); } });
    (f || []).forEach(function (x) { var c = String(x.code || ''); if (!seen[c]) { seen[c] = 1; out.push({ c: c, src: 'f' }); } });
    return out.sort(function (a, b) { return !a.c ? 1 : !b.c ? -1 : a.c < b.c ? -1 : a.c > b.c ? 1 : 0; });
  }
  function seqOf(x) { return x.an ? x.an : String(x.code || '') + '.' + ('00' + (+x.seq || 0)).slice(-3); }
  function findsOf(f, c) { return f.filter(function (x) { return String(x.code || '') === c; }).sort(function (a, b) { return (+a.seq || 0) - (+b.seq || 0) || (a.at || 0) - (b.at || 0); }); }
  function nextSeq(f, c) { return findsOf(f, c).reduce(function (a, x) { return Math.max(a, (+x.seq || 0) + 1); }, 0); }
  /* "type and year" fields: a year on its own reads "from 1990" – "Taktekking 2026" looked like a mistake (live check 2026-12-01) */
  function tyv(v) { v = v == null ? '' : String(v).trim(); return /^(1[89]|20)\d\d$/.test(v) ? k('ui.tb-from-y', 'from {y}', { y: v }) : v; }
  function pstate(d, c) { return ((d.ps || {})[c]) || {}; }
  /* the part's state today: a finding always means changed – "Unchanged" with a finding contradicted itself (live check 2026-12-01: 360 TG 3 marked Uendret) */
  function partSt(d, f, c) { var st = pstate(d, c).st, n = findsOf(f, c).length; if (n && st === 'ok') st = 'chg'; return st || (n ? 'chg' : ''); }
  /* priority: suggested from TG × KG (≥6 now, 4–5 within a year, 2–3 1–3 years, 1 3–5 years, 0 watch), or chosen; a cause gets at least what it causes */
  var PRI = ['now', 'y1', 'y3', 'y5', 'y10', 'watch'];
  function priName(p) { return { now: k('ui.tb-p-now', 'Immediate action'), y1: k('ui.tb-p-y1', 'Within 1 year'), y3: k('ui.tb-p-y3', '1–3 years'), y5: k('ui.tb-p-y5', '3–5 years'), y10: k('ui.tb-p-y10', '5–10 years'), watch: k('ui.tb-p-watch', 'Keep an eye on') }[p] || ''; }
  function priSug(x) { if (x.tg === 'iu' || x.tg === '' || x.tg == null || x.kg === '' || x.kg == null) return null; var s = (+x.tg) * (+x.kg); return s >= 6 ? 'now' : s >= 4 ? 'y1' : s >= 2 ? 'y3' : s >= 1 ? 'y5' : 'watch'; }
  function priOwn(x) { if (x.pri !== undefined) return PRI.indexOf(x.pri) >= 0 ? x.pri : null; return { now: 'now', y1: 'y1', y5: 'y5', y10: 'y10' }[x.when] || null; }
  function priOf(x, f, depth) {
    var own0 = priOwn(x); if (own0) return { p: own0, own: true };
    var p = priSug(x), up = null; if ((depth || 0) > 4) return { p: p };
    (f || []).forEach(function (g) { if (g.id === x.id || !g.cz || String(g.cz) !== String(x.code || '')) return; var e = priOf(g, f, (depth || 0) + 1); if (e.p && (p == null || PRI.indexOf(e.p) < PRI.indexOf(p))) { p = e.p; up = g; } });
    return { p: p, up: up };
  }
  function priTag(e) { if (!e || !e.p) return ''; var c = { now: 'stt-bad', y1: 'stt-cmt', y3: 'stt-soon', y5: 'stt-plan', y10: 'stt-plan', watch: 'stt-na' }[e.p]; return '<span class="stt ' + c + '">' + esc(priName(e.p)) + '</span>'; }
  var ACTT = function () { return [['maint', k('ui.tb-a-maint', 'Maintenance')], ['fix', k('ui.tb-a-fix', 'Repair')], ['repl', k('ui.tb-a-repl', 'Replace')], ['upg', k('ui.tb-a-upg', 'Upgrade')], ['exam', k('ui.tb-a-exam', 'Closer examination')]]; };
  var EVL = function () { return [['', k('ui.tb-ev-0', 'No')], ['1', k('ui.tb-ev-1', 'Every year')], ['2', k('ui.tb-ev-2', 'Every 2–3 years')], ['5', k('ui.tb-ev-5', 'Every 5 years')]]; };
  var WHYL = function () { return [['locked', k('ui.tb-why-locked', 'Locked')], ['access', k('ui.tb-why-access', 'Not accessible')], ['ground', k('ui.tb-why-ground', 'Only seen from the ground')], ['other', k('ui.tb-why-other', 'Other')]]; };
  var KTL = function () { return [['safety', 'S – ' + ktName('safety')], ['health', 'H – ' + ktName('health')], ['env', 'M – ' + ktName('env')], ['cost', 'Ø – ' + ktName('cost')], ['look', 'E – ' + ktName('look')], ['order', 'P – ' + k('ui.tb-kt-order', 'Order from the authorities')], ['uu', 'U – ' + k('ui.tb-kt-uu', 'Universal design')]]; };
  function ktText(v) { var q = KTL().filter(function (x) { return x[0] === v; })[0]; return q ? q[1] : v === 'use' ? ktName('use') : ''; }
  /* places – the team's list (yours to set, JP 18:08) and the building's own; only the common areas (JP 18:07) */
  var PL0 = ['Trapperom', 'Oppgang', 'Kjeller', 'Loft', 'Tekniske rom', 'Vaskeri', 'Sykkelbod', 'Barnevognbod', 'Boder', 'Fasade', 'Tak', 'Utomhus'];
  function placesTeam() { var r = H.recs().cfginspplaces; return r && !r.del && r.d && Array.isArray(r.d.l) ? r.d.l : PL0; }
  /* the building's rooms are places too (bld.fl, JP 2026-12-06): «U1-03 Fyrrom» – and a photo or finding there knows its floor */
  function bldRooms(d) { var b = d && d.bld && H.recs()[d.bld], F = b && !b.del && b.d && Array.isArray(b.d.fl) ? b.d.fl : [], out = []; F.forEach(function (f) { (f.r || []).forEach(function (x) { var v = [x.n, x.t].filter(Boolean).join(' '); if (v) out.push({ v: v, f: f.n }); }); }); return out; }
  function flOf(d, pl) { if (!pl) return ''; var m = bldRooms(d).filter(function (x) { return x.v === pl; })[0]; return m ? m.f : ''; }
  function placesOf(d) { var a = Array.isArray(d.pl) ? d.pl : [], out = a.slice(); bldRooms(d).forEach(function (x) { if (out.indexOf(x.v) < 0) out.push(x.v); }); placesTeam().forEach(function (p) { if (out.indexOf(p) < 0) out.push(p); }); return out; }
  function photosOf(x) { var l = Array.isArray(x.photos) ? x.photos.filter(function (p) { return p && p.ph; }) : []; if (!l.length && x.photo) l = [{ ph: x.photo, pf: x.pf || null, pq: x.pq }]; return l; }
  function causeLine(x, d) { return x.cz ? k('ui.tb-sym', 'Caused by {c} – fixed after the cause', { c: x.cz + ' ' + partName(x.cz, d) }) : ''; }
  function drives(f, c) { return f.filter(function (g) { return g.cz && String(g.cz) === String(c); }); }
  /* on a PC the parts list and the NS 3451 picker stand side by side (JP 2026-12-01 11:30 "build it this way"); a phone keeps one column */
  function isWide() { var de = document.documentElement; return de.classList.contains('tz-wide') || !!(window.matchMedia && matchMedia('(min-width: 1000px)').matches); }
  function findingsHtml(r, f, ed) {
    var wide = ed && isWide(), parts = partsOf(r, f);
    /* adding parts is a Team sheet in the middle, on every screen (JP 2026-12-01 17:44 – the side panel didn't fit Team) */
    var pk = IS.pick === r.id && ed ? pickSheet(r) : ''; IS.panIn = false;
    if (IS.part && IS.part.id === r.id && parts.some(function (p) { return p.c === IS.part.c; })) return partHtml(r, f, ed, IS.part.c, parts) + pk;
    if (!parts.length) return ed ? '<p class="muted dc-help">' + esc(k('ui.tb-choose', 'How do you want to make the list of what to look at?')) + '</p><div class="dx-tools t-ichoose">' +
      '<label class="dx-tool"><i class="bi bi-file-earmark-spreadsheet"></i><span><b>' + esc(k('ui.tb-from-x', 'From the last condition survey')) + '</b><small>' + esc(k('ui.tb-from-x-s', 'Excel – one line per NS code, with the TG, KG and what was said last time')) + '</small></span><input type="file" accept=".xlsx,.xlsm,.csv,.txt" data-iximp="' + esc(r.id) + '" hidden></label>' +
      '<button type="button" class="dx-tool" data-ipick="' + esc(r.id) + '"><i class="bi bi-list-check"></i><span><b>' + esc(k('ui.tb-from-ns', 'Start from NS 3451')) + '</b><small>' + esc(k('ui.tb-from-ns-s', 'Choose the building parts yourself – for a first inspection')) + '</small></span></button></div>' + pk
      : '<p class="empty kit-empty">' + esc(k('ui.tb-s-p0', 'Nothing yet')) + '</p>';
    var list = partsList(r, f, ed, parts, wide);
    /* on a PC the list has the whole width; the NS 3451 picker opens beside it only while adding (JP 2026-12-01 13:59 "still overflows, maybe rework it") */
    if (!wide) return list + pk;
    var picking = IS.pick === r.id, head = '<div class="t-icolh"><span class="fdv-h">' + esc(k('ui.tb-s-p', 'Building parts')) + '</span><span class="t-icolb">' +
      '<label class="pill-btn ghost sm dc-file"><i class="bi bi-file-earmark-spreadsheet"></i> ' + esc(r.d.src ? k('ui.tb-from-x2', 'Import the last survey again') : k('ui.tb-from-x', 'From the last condition survey')) + '<input type="file" accept=".xlsx,.xlsm,.csv,.txt" data-iximp="' + esc(r.id) + '" hidden></label>' +
      (picking ? '' : '<button type="button" class="pill-btn sm" data-ipick="' + esc(r.id) + '"><i class="bi bi-plus-lg"></i> ' + esc(k('ui.tb-addparts', 'Add building parts')) + '</button>') + '</span></div>';
    /* the picker is a side panel over the page – the list never moves (JP 2026-12-01 14:40, preview "side panel") */
    return '<section class="t-icol t-ilistcol t-ilistonly">' + head + list + '</section>' + pk;
  }
  /* the list with many parts (JP 2026-12-01 12:17): filters (not checked / changed / with findings / all), each group folds and shows done/total,
     and "Rest unchanged" marks a group's unchecked parts as unchanged in one tap (Undo) */
  function pkind(d, f, c) { var fs = findsOf(f, c), st = partSt(d, f, c); return { todo: !!c && !st && !fs.length, chg: st === 'chg' || fs.length > 0, f: fs.length > 0 }; }
  function partsList(r, f, ed, parts, wide) {
    var d = r.d, done = parts.filter(function (p) { return p.c && (pstate(d, p.c).st || findsOf(f, p.c).length); }).length, pf = IS.pf || '';
    var cnt = { '': parts.length, todo: 0, chg: 0, f: 0 }; parts.forEach(function (p) { var q = pkind(d, f, p.c); if (q.todo) cnt.todo++; if (q.chg) cnt.chg++; if (q.f) cnt.f++; });
    var keep = function (p) { return !pf || pkind(d, f, p.c)[pf]; };
    var out = '<div class="t-iprog"><span style="width:' + Math.round(done / parts.length * 100) + '%"></span></div><p class="muted dc-help">' + esc(k('ui.tb-prog', '{a} of {b} building parts checked · {n} findings', { a: done, b: parts.length, n: f.length })) + (d.src && d.src.n ? ' · ' + esc(k('ui.tb-src', 'From {n}', { n: d.src.n })) : '') + '</p>';
    if (parts.length > 5) out += '<div class="t-ipf" role="group" aria-label="' + esc(k('ui.tb-pf', 'Show')) + '">' + [['', k('ui.tb-pf-all', 'All')], ['todo', k('ui.tb-pf-todo', 'Not checked')], ['chg', k('ui.tb-pf-chg', 'Changed')], ['f', k('ui.tb-pf-f', 'With findings')]].map(function (q) { return '<button type="button" class="dc-chip" aria-pressed="' + (pf === q[0]) + '" data-ipf="' + q[0] + '">' + esc(q[1]) + ' <span class="tnum">' + cnt[q[0]] + '</span></button>'; }).join('') + '</div>';
    var groups = {}; parts.forEach(function (p) { var g = !p.c ? '' : isNs(p.c) ? p.c.charAt(0) : '?'; (groups[g] = groups[g] || []).push(p); });
    var shown = 0, FO = IS.pfold || (IS.pfold = {});
    Object.keys(groups).sort(function (a, b) { var o = function (x) { return !x ? 'z' : x === '?' ? 'y' : x; }; return o(a) < o(b) ? -1 : 1; }).forEach(function (g) {
      var all = groups[g], rows = all.filter(keep); if (!rows.length) return; shown += rows.length;
      var gd = all.filter(function (p) { return p.c && (pstate(d, p.c).st || findsOf(f, p.c).length); }).length, left = all.filter(function (p) { return pkind(d, f, p.c).todo; }).length, fk = r.id + ':' + g, folded = FO[fk] !== undefined ? !!FO[fk] : (!pf && all.length > 3 && gd === all.length);   /* a group that is all checked starts folded (JP 12:40 – the list got very long) */
      out += '<div class="t-ipgh"><button type="button" class="t-ipfold" aria-expanded="' + !folded + '" data-ipfold="' + esc(fk) + '"><i class="bi bi-chevron-' + (folded ? 'right' : 'down') + '" aria-hidden="true"></i><span class="fdv-h">' + esc(g === '?' ? k('ui.tb-notns', 'Other codes – not in NS 3451') : g ? g + ' ' + nsName(g) : k('ui.ns-no-code', '– No code –')) + '</span><span class="t-ipgn tnum">' + gd + '/' + all.length + '</span></button>' +
        (ed && left && !d.lk ? '<button type="button" class="text-btn t-irest" data-irest="' + esc(r.id) + ':' + esc(g) + '">' + esc(k('ui.tb-rest', 'Rest unchanged ({n})', { n: left })) + '</button>' : '') + '</div>';
      if (folded) return;
      out += '<ul class="kit-list dx-list t-iparts">' + rows.map(function (p) {
        var fs = findsOf(f, p.c), st = partSt(d, f, p.c), isC = drives(f, p.c).length, isS = fs.some(function (x) { return x.cz; });
        var tag = { ok: ['stt-ok', k('ui.tb-ps-ok', 'Unchanged')], chg: ['stt-soon', k('ui.tb-ps-chg', 'Changed')], iu: ['stt-na', k('ui.tb-ps-iu', 'Not examined')] }[st] || ['stt-na', k('ui.tb-ps-0', 'Not checked')];
        return '<li class="kit-item dx-row' + (st ? ' t-ichk' : '') + '"><button type="button" class="kit-main" data-ipart="' + esc(r.id) + ':' + esc(p.c || '~') + '"><span class="t-icode">' + esc(p.src === 'x' ? anOf(p) : (p.c || '–')) + '</span><span class="kit-x"><b>' + esc(p.c ? partName(p.c, d) || (fs[0] && fs[0].part) || k('ui.tb-notns1', 'Not an NS 3451 code – change it on the finding') : k('ui.ns-no-code', '– No code –')) + '</b><span class="t-itags"><span class="stt ' + (st === 'chg' && !fs.length ? 'stt-bad' : tag[0]) + (st ? '' : ' t-ist0') + '">' + esc(st === 'chg' && !fs.length ? k('ui.tb-chg0', 'Changed – no finding yet') : tag[1]) + (st === 'iu' && pstate(d, p.c).why ? ' – ' + esc(whyName(pstate(d, p.c).why)) : '') + '</span>' +
          (fs.length ? '<span class="stt stt-na">' + esc(fs.length === 1 ? k('ui.tb-nf1', '1 finding') : k('ui.ti-nf', '{n} findings', { n: fs.length })) + '</span>' : '') + (isC ? '<span class="stt stt-cmt">' + esc(k('ui.tb-cause', 'Cause')) + '</span>' : '') + (isS ? '<span class="stt stt-na">' + esc(k('ui.tb-symt', 'Damage from another part')) + '</span>' : '') + (p.c && !inList(p.c) ? '<span class="stt stt-soon" title="' + esc(k('ui.tb-notlist-t', 'The code is not in the team’s NS 3451 list – check that it is the right one')) + '">' + esc(k('ui.tb-notlist', 'Not in your code list')) + '</span>' : '') + '</span></span>' +
          '<span class="t-ilast">' + nowChips(fs, f) + (p.last && p.last.tg !== undefined && p.last.tg !== '' ? '<small class="t-ilastw">' + esc(k('ui.tb-last-s', 'Last')) + ' ' + tgChip(p.last.tg) + '</small>' : p.src === 'x' ? '<span class="stt stt-na">' + esc(k('ui.tb-new', 'New')) + '</span>' : '') + '</span><i class="bi bi-chevron-right fdv-go"></i></button></li>';
      }).join('') + '</ul>';
    });
    if (!shown) out += '<p class="muted dc-help t-ipf0">' + esc(pf === 'todo' ? k('ui.tb-pf-0todo', 'Every building part is checked.') : k('ui.tb-pf-0', 'No building parts here.')) + '</p>';
    if (ed && !wide) out += '<div class="dc-facts t-iaddp"><button type="button" class="pill-btn ghost" data-ipick="' + esc(r.id) + '"><i class="bi bi-plus-lg"></i> ' + esc(k('ui.tb-addpart', 'Add building part (NS 3451)')) + '</button>' +
      '<label class="pill-btn ghost dc-file"><i class="bi bi-file-earmark-spreadsheet"></i> ' + esc(d.src ? k('ui.tb-from-x2', 'Import the last survey again') : k('ui.tb-from-x', 'From the last condition survey')) + '<input type="file" accept=".xlsx,.xlsm,.csv,.txt" data-iximp="' + esc(r.id) + '" hidden></label></div>';
    return out;
  }
  function whyName(v) { var q = WHYL().filter(function (x) { return x[0] === v; })[0]; return q ? q[1] : ''; }
  /* take a part out of the befaring again – also one from the last survey (JP 2026-12-01 17:45 "when it's already added I cannot remove it");
     a part with findings keeps its place until they are deleted, so no finding is ever left without its part. Angre puts it back as it was. */
  function rmPart(id, c) {
    var r = rec(id); if (!r || !r.d || (r.d.lk && r.d.lk.at)) return false;
    var n = findsOf(finds(id), c).length; if (n) { H.toast(k('ui.tb-rm-has', '{c} has {n} findings – delete them first.', { c: c, n: n })); return false; }
    var was = (r.d.parts || []).filter(function (x) { return x.c === c; })[0], wps = r.d.ps && r.d.ps[c]; if (!was) return false;
    var at = (r.d.parts || []).indexOf(was), keep = JSON.parse(JSON.stringify(was)), kps = wps ? JSON.parse(JSON.stringify(wps)) : null;
    if (IS.part && IS.part.id === id && IS.part.c === c) IS.part = null;
    patch(id, function (d) { if (d.lk && d.lk.at) return false; d.parts = (d.parts || []).filter(function (x) { return x.c !== c; }); if (d.ps) delete d.ps[c]; }).then(function (ok) { if (!ok) return;
      H.undo(k('ui.tb-rm-done', '{c} removed from the inspection', { c: c + ' ' + partName(c, r.d) }), function () { patch(id, function (d) { d.parts = Array.isArray(d.parts) ? d.parts : []; if (!d.parts.some(function (x) { return x.c === c; })) d.parts.splice(Math.min(at, d.parts.length), 0, keep); if (kps) { d.ps = d.ps || {}; d.ps[c] = kps; } }); }); });
    return true;
  }
  /* Dokumentasjon i ringen (JP 2026-12-04 10:56): what was delivered in Documentation for this code on this building – product, year, the documents with their status */
  function dcBld(d) { return d.bld || d.bid || ''; }
  function dcBox(d, c) { if (!H.docFor || !dcBld(d)) return ''; var x = H.docFor(dcBld(d), c), ST = x.st || {};
    if (!x.lines.length) return H.docProjects && H.docProjects(dcBld(d)).length ? '<p class="muted dc-help t-idc0"><i class="bi bi-folder2"></i> ' + esc(k('ui.tb-dc0', 'No FDV in Documentation for {c} on this building.', { c: String(c).split('.')[0] })) + '</p>' : '';
    var L0 = x.lines.slice().sort(function (a, b) { var o = { ok: 0, recv: 1, cmt: 2, rej: 3, missing: 4, na: 5 }; return (o[a.st] - o[b.st]) || String(a.code).localeCompare(String(b.code)); });
    return '<div class="t-idcbox"><div class="t-idch"><span class="grow"><b>' + esc(k('ui.tb-dc-from', 'From Documentation')) + '</b> <span class="muted">· ' + esc(k('ui.tb-dc-proj', 'project «{p}»', { p: x.pname })) + (x.yr ? ' · ' + esc(k('ui.tb-dc-yr', 'delivered {y}', { y: x.yr })) : '') + '</span></span><a class="text-btn" href="#dc=' + esc(x.pid) + '">' + esc(k('ui.tb-dc-open', 'Open the project ›')) + '</a></div>' +
      (x.mp ? '<p class="t-idcmp">' + esc(k('ui.tb-dc-prod', 'Product')) + ': <b>' + esc(x.mp) + '</b></p>' : '') +
      '<ul class="t-idcl">' + L0.slice(0, 8).map(function (l) { var q = ST[l.st] || ['', 'na']; return '<li><i class="bi bi-file-earmark-text" aria-hidden="true"></i><span class="grow"><span>' + esc(l.type || l.sys || l.code) + '</span>' + (l.files.length ? '<small>' + esc(l.files.map(function (f) { return f.name; }).join(', ')) + '</small>' : '') + '</span><span class="stt stt-' + q[1] + '">' + esc(q[0]) + '</span><a class="text-btn" href="' + esc(l.href) + '">' + esc(k('ui.tb-dc-o', 'Open')) + '</a></li>'; }).join('') + '</ul>' +
      (L0.length > 8 ? '<p class="muted dc-help">' + esc(k('ui.tb-dc-more', '{n} more in the project', { n: L0.length - 8 })) + '</p>' : '') + '</div>'; }
  function dcPick(id) { var r = rec(id); if (!r || !H.docProjects) return; var ps = H.docProjects(dcBld(r.d)), have = {}; docsOf(r.d).forEach(function (x) { if (x.dc) have[x.dc] = 1; });
    H.sheet('<h2>' + esc(k('ui.tb-dc-pick-h', 'Documents from Documentation')) + '</h2><p class="muted">' + esc(k('ui.tb-dc-pick-s', 'The building’s projects in Documentation. A project you tick is listed as a document the inspection rests on.')) + '</p><form class="t-form" data-idcpick="' + esc(id) + '"><div class="t-idcpk">' +
      ps.map(function (p) { return '<label class="t-idcpi"><input type="checkbox" name="p" value="' + esc(p.id) + '"' + (have[p.id] ? ' checked disabled' : '') + '><span class="grow"><b>' + esc(p.name) + '</b><small>' + esc(k('ui.tb-dc-pick-n', '{a} of {n} lines approved', { a: p.ok, n: p.n }) + (p.made ? ' · ' + String(p.made).slice(0, 4) : '')) + '</small></span>' + (have[p.id] ? '<span class="stt stt-ok">' + esc(k('ui.tb-dc-pick-in', 'In the list')) + '</span>' : '') + '</label>'; }).join('') +
      '</div><div class="t-sheetbtns"><button type="button" class="t-btn ghost" data-act="close">' + esc(k('ui.cancel', 'Cancel')) + '</button><button type="submit" class="t-btn">' + esc(k('ui.tb-dc-pick-ok', 'Use the ticked ones')) + '</button></div></form>', 't-isheet'); }
  function partHtml(r, f, ed, c, parts) {
    var d = r.d, p = parts.filter(function (x) { return x.c === c; })[0] || { c: c }, fs = findsOf(f, c), ps = pstate(d, c), st = partSt(d, f, c);
    var i = parts.indexOf(p), nx = parts[i + 1], pv = i > 0 ? parts[i - 1] : null;
    var out = '<button type="button" class="text-btn t-iback2" data-ipart="' + esc(r.id) + ':"><i class="bi bi-chevron-left"></i> ' + esc(k('ui.tb-s-p', 'Building parts')) + '</button><h3 class="t-iph"><span class="t-icode">' + esc(p.src === 'x' ? anOf(p) : (c || '–')) + '</span> ' + esc(c ? partName(c, d) : k('ui.ns-no-code', '– No code –')) + (c && can('insp', r) && !locked(r) ? ' <button type="button" class="t-icon t-ipren" data-ipren="' + esc(r.id + ':' + c) + '" aria-label="' + esc(k('ui.tb-pren', 'Change the name')) + '" title="' + esc(k('ui.tb-pren', 'Change the name')) + '"><i class="bi bi-pencil"></i></button>' : '') + '</h3>' + (d.src && c ? '<p class="t-iptags">' + (p.src === 'x' ? '<span class="stt stt-ok">' + esc(k('ui.tb-an-x', 'Anlegg from import')) + '</span>' : '<span class="stt stt-plan">' + esc(k('ui.tb-an-new', 'New – not in the import')) + '</span>') + '</p>' : '');
    if (p.last) out += '<div class="t-ilastbox"><p class="fdv-h">' + esc(k('ui.tb-last', 'Last time')) + (p.last.dt ? ' (' + esc(String(p.last.dt).slice(0, 4)) + ')' : '') + '</p><div class="t-itags">' + (p.last.tg !== '' && p.last.tg != null ? tgChip(p.last.tg) : '') + (p.last.kg !== '' && p.last.kg != null ? '<span class="stt stt-na">KG ' + esc(p.last.kg) + '</span>' : '') + (p.last.kt ? '<span class="stt stt-na">' + esc(ktText(p.last.kt)) + '</span>' : '') + '</div>' +
      (p.last.t || (p.last.more || []).length ? '<details class="t-ilastd"><summary>' + esc(k('ui.tb-last-show', 'Show what was said')) + '</summary>' + (p.last.t ? '<p>' + esc(p.last.t) + '</p>' : '') + (p.last.a ? '<p><b>' + esc(k('ui.action-2', 'Action')) + ':</b> ' + esc(p.last.a) + '</p>' : '') + (p.last.more || []).map(function (m) { return '<p class="t-ilmore">' + (m.tg !== '' && m.tg != null ? tgChip(m.tg) + ' ' : '') + esc(m.t || '') + '</p>'; }).join('') + '</details>' : '') + '</div>';
    if (c) out += dcBox(d, c);
    /* the state is one line with a small menu (JP 2026-12-02: "number 4", no boxes) and keeps the day it was checked and who */
    var PSL = [['ok', k('ui.tb-ps-ok', 'Unchanged'), 'check-circle'], ['chg', k('ui.tb-ps-chg', 'Changed'), 'exclamation-circle'], ['iu', k('ui.tb-ps-iu', 'Not examined'), 'dash-circle']], key = r.id + ':' + c, pdt = st ? psDate(d, f, c) : '', pby = st && ps.by ? H.realName(ps.by) : '';
    if (c) out += '<div class="t-ipsl"><span class="dc-addm t-ipsm"><button type="button" class="t-ipsb" data-ipsm="' + esc(key) + '" aria-haspopup="menu" aria-expanded="' + (IS.psm === key) + '"' + (ed ? '' : ' disabled') + '>' + esc(k('ui.tb-st-today', 'Condition today')) + ': <b>' + esc(st ? (PSL.filter(function (q) { return q[0] === st; })[0] || [0, ''])[1] : k('ui.tb-nck', 'Not checked')) + '</b>' + (ed ? ' <i class="bi bi-chevron-down"></i>' : '') + '</button>' +
      (ed ? '<span class="dc-addlist" role="menu"' + (IS.psm === key ? '' : ' hidden') + '>' + PSL.map(function (q) { return '<button type="button" class="dc-additem" role="menuitemradio" aria-checked="' + (st === q[0]) + '" data-ips="' + esc(key) + ':' + q[0] + '"><i class="bi bi-' + (st === q[0] ? 'check-circle-fill' : 'circle') + '"></i><span>' + esc(q[1]) + '</span></button>'; }).join('') + '</span>' : '') + '</span>' +
      (pdt ? '<span class="t-ipsdt">' + esc(k('ui.tb-checked', 'checked {d}', { d: fmt(pdt, { day: 'numeric', month: 'short', year: 'numeric' }) }) + (pby ? ' ' + k('ui.tb-by-n', 'by {n}', { n: pby }) : '')) + (ed ? ' <button type="button" class="text-btn" data-ipsdt="' + esc(key) + '">' + esc(k('ui.tb-chdate', 'Change date')) + '</button>' : '') + '</span>' : '') + '</div>' +

      (st === 'iu' ? '<label class="t-lbl t-iwhy">' + esc(k('ui.tb-why', 'Why not examined')) + '<select' + (ed ? ' data-iwhy="' + esc(r.id) + ':' + esc(c) + '"' : ' disabled') + '><option value="">' + esc(k('ui.ti-notset', '– Not set –')) + '</option>' + WHYL().map(function (q) { return '<option value="' + q[0] + '"' + (ps.why === q[0] ? ' selected' : '') + '>' + esc(q[1]) + '</option>'; }).join('') + '</select></label>' : '');
    if (st === 'chg' && !findsOf(f, c).length) out += '<p class="t-ichg0"><i class="bi bi-exclamation-circle"></i> ' + esc(k('ui.tb-chg0-h', 'Marked as changed, but no finding yet – add the finding below, or choose Unchanged.')) + '</p>';
    var dr = drives(f, c);
    if (dr.length) out += '<div class="t-idrives"><p class="fdv-h">' + esc(k('ui.tb-leads', 'Leads to – fixed after {c}', { c: c })) + '</p>' + dr.map(function (g) { return '<div class="t-idrv"><button type="button" class="text-btn" data-ipart="' + esc(r.id) + ':' + esc(g.code || '~') + '">' + esc(seqOf(g) + ' ' + partName(g.code, d)) + ' ' + (g.tg !== undefined ? '(TG' + esc(g.tg === 'iu' ? ' IU' : g.tg) + ')' : '') + ' ›</button>' + (ed ? '<button type="button" class="icon-btn sm" data-iunlink="' + esc(g.id) + '" aria-label="' + esc(k('ui.tb-unlink', 'Remove the link')) + '"><i class="bi bi-x-lg"></i></button>' : '') + '</div>'; }).join('') + '</div>';
    if (ed && c) out += '<label class="t-lbl t-ilead">' + esc(k('ui.tb-leadq', 'Is this the cause of damage somewhere else?')) + '<select data-ilead="' + esc(r.id) + ':' + esc(c) + '"><option value="">' + esc(k('ui.tb-leadpick', '+ Leads to …')) + '</option>' + causeOpts(d, parts, c, '', true) + '</select><small>' + esc(k('ui.tb-lead-s', 'Choose the part that got the damage. It becomes damage from {c}, and {c} is fixed first.', { c: c })) + '</small></label>';
    var pp = c ? pics(r.id).filter(function (x) { return x.to === c; }) : [];   /* the photos laid on this anlegg from the photo round (JP 2026-12-02) */
    if (pp.length) out += '<p class="fdv-h">' + esc(k('ui.tb-photos', 'Photos')) + ' · ' + pp.length + '</p><button type="button" class="t-phmini" data-iphsort="' + esc(r.id) + ':' + esc(c) + '">' + pp.slice(0, 6).map(function (x) { return '<img data-iph="' + esc(x.ph) + '" alt="">'; }).join('') + (pp.length > 6 ? '<span>+' + (pp.length - 6) + '</span>' : '') + '</button>';
    out += '<p class="fdv-h">' + esc(k('ui.tb-findings', 'Findings')) + '</p>' + (fs.length ? '<ul class="t-ifl">' + fs.map(function (x) { return findRow(r, f, x, ed); }).join('') + '</ul>' : '');
    if (ed) out += '<div class="dc-facts"><button type="button" class="pill-btn ghost" data-ifind="' + esc(r.id) + '" data-icode="' + esc(c) + '"><i class="bi bi-plus-lg"></i> ' + esc(p.src === 'x' ? k('ui.tb-newt', 'New condition on {a}', { a: anOf(p) }) : k('ui.tb-newf', 'New finding on {c} ({s})', { c: c || '–', s: seqOf({ code: c, seq: nextSeq(f, c) }) })) + '</button></div>';
    /* back and forth between the parts – the buttons, ← / →, and a swipe on a phone (audit 2026-11-30) */
    var pvB = pv ? '<button type="button" class="pill-btn ghost t-iprev" data-ipart="' + esc(r.id) + ':' + esc(pv.c || '~') + '" data-iswipe="prev"><i class="bi bi-chevron-left"></i> ' + esc(k('ui.tb-prevpart', 'Previous: {c}', { c: (pv.c || '–') })) + '</button>' : '<span></span>';
    var nxB = nx ? '<button type="button" class="pill-btn" data-ipart="' + esc(r.id) + ':' + esc(nx.c || '~') + '" data-iswipe="next">' + esc(k('ui.tb-nextpart', 'Next: {c}', { c: (nx.c ? nx.c + ' ' : '') + (nx.c ? partName(nx.c, d) : '') })) + ' <i class="bi bi-chevron-right"></i></button>' : '<button type="button" class="pill-btn" data-istep="r">' + esc(k('ui.tb-next-r', 'Next: report')) + ' <i class="bi bi-chevron-right"></i></button>';
    var nu = null; for (var j = 1; j < parts.length && !nu; j++) { var cand = parts[(i + j) % parts.length]; if (cand && cand.c && cand.c !== c && pkind(d, f, cand.c).todo) nu = cand; }
    /* Remove sits on the same line as Previous / Next (JP 18:50) */
    var rmB = ed && c && !d.lk && !fs.length ? '<button type="button" class="text-btn t-irmpart" data-irmpart="' + esc(r.id) + ':' + esc(c) + '"><i class="bi bi-x-lg"></i> ' + esc(k('ui.tb-rm', 'Remove {c} from the inspection', { c: c })) + '</button>' : '';
    out += '<div class="dc-fnext t-ipnav">' + rmB + '<span class="t-ipnavb">' + pvB + nxB + '</span></div>' + (nu && nu !== nx ? '<div class="t-inext0"><button type="button" class="text-btn" data-ipart="' + esc(r.id) + ':' + esc(nu.c) + '">' + esc(k('ui.tb-next0', 'Next not checked: {c}', { c: nu.c + ' ' + partName(nu.c, d) })) + ' <i class="bi bi-chevron-right"></i></button></div>' : '');
    return '<div class="t-ipartv">' + out + '</div>';
  }
  function actName(v) { return (ACTT().filter(function (q) { return q[0] === v; })[0] || [0, ''])[1]; }
  function ttList(x) { var tt = tiltak(x); if (!tt.length) return ''; var sum = tt.reduce(function (a, q) { return a + (+q.c || 0); }, 0);
    return '<ul class="t-ittl">' + tt.map(function (q) { return '<li><span>' + esc([q.typ ? actName(q.typ) : '', q.a].filter(Boolean).join(' – ') || k('ui.tb-cost-s', 'Cost')) + '</span>' + (q.p ? priTag({ p: q.p, own: 1 }) : '') + (+q.c ? '<b class="tnum">' + nf.format(+q.c) + ' kr</b>' : '') + '</li>'; }).join('') + (tt.length > 1 && sum ? '<li class="t-ittls"><span>' + esc(k('ui.tb-sum-x', 'Sum excl. VAT')) + '</span><b class="tnum">' + nf.format(sum) + ' kr</b></li>' : '') + '</ul>'; }
  function findRow(r, f, x, ed) {
    var e = priOf(x, f), ph = photosOf(x), sub = [x.pl ? x.pl + (x.fl ? ', ' + x.fl : '') : x.part, x.kg !== '' && x.kg != null && KG[x.kg] ? KG[x.kg][0] : '', x.kt ? ktText(x.kt) : '', fdate(x) ? k('ui.tb-seen-on', 'Seen {d}', { d: fmt(fdate(x), { day: 'numeric', month: 'short', year: 'numeric' }) }) : '', x.life !== undefined && x.life !== '' ? k('ui.tb-life-n', 'Remaining life {n} years', { n: x.life }) : ''].filter(Boolean).join(' · ');
    return '<li class="t-if"><span class="t-ifn">' + esc(seqOf(x)) + '</span>' + (ph.length ? '<button type="button" class="t-ifph" data-iphoto="' + esc(x.id) + '" aria-label="' + esc(k('ui.photo', 'Photo')) + '"><img data-iph="' + esc(ph[0].ph) + '" alt="">' + (ph.length > 1 ? '<span class="t-ifpn">+' + (ph.length - 1) + '</span>' : '') + '</button>' : '') +
      '<span class="grow"><span class="t-ifh">' + (tiOf(x) ? '<span class="stt stt-na">' + esc(tiOf(x)) + '</span>' : '') + tgChip(x.tg) + priTag(e) + '</span><span class="t-ift">' + esc(x.text) + '</span>' +
      (x.cz ? '<button type="button" class="text-btn t-ifz" data-ipart="' + esc(r.id) + ':' + esc(x.cz) + '">' + esc(causeLine(x, r.d)) + ' ›</button>' : '') + (e.up ? '<small class="t-ifup">' + esc(k('ui.tb-lifted', 'Lifted – the cause of TG{t} on {c}', { t: e.up.tg, c: e.up.code })) + '</small>' : '') +
      ttList(x) + (x.ev ? '<small>' + esc(k('ui.tb-ev-line', 'Repeated {e} until the cause is fixed', { e: (EVL().filter(function (q) { return q[0] === x.ev; })[0] || [0, ''])[1].toLowerCase() })) + '</small>' : '') +
      (sub ? '<small>' + esc(sub) + '</small>' : '') + (function () { var tg = (x.tags || []).filter(function (t) { var n = function (v) { return String(v || '').trim().toLowerCase(); }; return n(t) && n(t) !== n(x.pl) && n(t) !== n(x.part); }); return tg.length ? '<span class="t-itags">' + tg.map(function (t) { return '<span class="stt stt-na">' + esc(t) + '</span>'; }).join('') + '</span>' : ''; })()   /* a tag that only repeats the place is not shown twice (audit 2026-11-30) */ + (ph.some(function (p) { return p.pq; }) || x.pq ? '<small class="t-ifq">' + esc(k('ui.ti-phwait', 'The photo waits for signal')) + '</small>' : '') + '</span>' +
      (ed ? '<span class="t-ifa"><button type="button" class="t-icon" data-ifind="' + esc(r.id) + '" data-fid="' + esc(x.id) + '" aria-label="' + esc(k('ui.edit-finding', 'Edit finding')) + '">' + H.ic('pen') + '</button><button type="button" class="t-icon" data-ifdel="' + esc(x.id) + '" aria-label="' + esc(k('ui.ti-rmf', 'Remove finding')) + '">' + H.ic('x') + '</button></span>' : '') + '</li>';
  }
  /* the cause list: the usual causes for this part first, then the parts on the list, then the rest of NS 3451 */
  function causeOpts(d, parts, c, cur, noUsualMark) {
    var u = (USUAL[c] || []).filter(function (x) { return x !== c; }), seen = {}, out = '';
    var opt = function (code, pre) { if (!code || code === c || seen[code]) return ''; seen[code] = 1; return '<option value="' + esc(code) + '"' + (code === cur ? ' selected' : '') + '>' + esc((pre || '') + code + ' ' + partName(code, d)) + '</option>'; };
    if (u.length) out += '<optgroup label="' + esc(k('ui.tb-usual', 'Usual causes')) + '">' + u.map(function (x) { return opt(x, ''); }).join('') + '</optgroup>';
    var onList = parts.map(function (p) { return p.c; }).filter(Boolean);
    var a = onList.map(function (x) { return opt(x); }).join(''); if (a) out += '<optgroup label="' + esc(k('ui.tb-onlist', 'On this inspection')) + '">' + a + '</optgroup>';
    var b = ns3Keys().concat(Object.keys(nsTeam())).sort().map(function (x) { return opt(x); }).join(''); if (b) out += '<optgroup label="NS 3451">' + b + '</optgroup>';
    if (cur && !seen[cur]) out += opt(cur);
    return out;
  }
  /* the picker: 2–7, then the two-digit groups, then the parts (JP 17:01); own parts beside NS (JP 17:04–17:06) */
  function ownSheet(id) {
    var m = IS.pm || '2';
    H.sheet('<h2>' + esc(k('ui.tb-own-add', '+ Own building part in {g}', { g: m + ' ' + nsName(m) })) + '</h2><form class="t-form t-iownf" data-iownns="' + esc(id) + '"><div class="t-iownrow"><label><span>' + esc(k('ui.tb-own-code', 'Code')) + '</span><input name="c" inputmode="numeric" maxlength="6" placeholder="' + esc(m + '…') + '"></label><label class="grow"><span>' + esc(k('ui.tb-own-name', 'Name')) + '</span><input name="n" maxlength="80" placeholder="' + esc(k('ui.tb-own-name-ph', 'Name, e.g. Light wells')) + '"></label></div><p class="t-err" data-iownerr></p><p class="t-small">' + esc(k('ui.tb-own-s', 'Kept in the team’s own building parts, so it is there next time too.')) + '</p><div class="t-irow"><button type="submit" class="t-btn">' + esc(k('ui.tb-own-go', 'Add and choose')) + '</button></div></form>', 't-isheet');
    setTimeout(function () { var i0 = document.querySelector('form[data-iownns] input[name=c]'); if (i0 && !i0.form.contains(document.activeElement)) i0.focus(); }, 60);
  }
  /* search the whole of NS 3451 and the team's own parts by code or word (JP 2026-12-01 12:17 – with many parts, clicking through the groups was slow) */
  function fold(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function pqHtml(r, q) {
    var d = r.d, on = {}, team = nsTeam(), qq = fold(q).trim(); (d.parts || []).forEach(function (p) { on[p.c] = p.src || 'ns'; });
    if (!qq) return '';
    var all = ns3Keys().concat(Object.keys(team)).concat(NS.filter(function (x) { return x[0].length === 2; }).map(function (x) { return x[0] + '0'; })).filter(function (c, i, a) { return a.indexOf(c) === i; }).sort();
    var num = /^\d+$/.test(qq), hits = all.filter(function (c) { return num ? c.indexOf(qq) === 0 : [partName(c, d), NS3[c], NS3EN[c], team[c], nsName(c.slice(0, 2))].some(function (t) { return t && fold(t).indexOf(qq) >= 0; }); });
    if (!hits.length) return '<p class="muted dc-help">' + esc(k('ui.tb-pq-none', 'Nothing matches “{q}”.', { q: q })) + '</p>';
    return '<p class="fdv-h">' + esc(hits.length > 40 ? k('ui.tb-pq-n40', 'The first 40 of {n} matches', { n: hits.length }) : k('ui.tb-pq-n', '{n} matches', { n: hits.length })) + '</p><ul class="t-ileaves t-ipqres">' + hits.slice(0, 40).map(function (c) { var x = on[c], imp = x === 'x';
      return '<li><label class="t-ileaf"><input type="checkbox" data-ileaf="' + esc(r.id) + ':' + esc(c) + '"' + (x ? ' checked' : '') + '><span class="t-icode">' + esc(c) + '</span><span class="grow">' + esc(team[c] || partName(c, d)) + '<small class="t-ipqg">' + esc(c.slice(0, 2) + ' ' + nsName(c.slice(0, 2))) + '</small></span>' + (team[c] ? '<span class="stt stt-na">' + esc(k('ui.tb-own', 'Own')) + '</span>' : '') + '</label></li>'; }).join('') + '</ul>';
  }
  document.addEventListener('input', function (e) { var t = e.target; if (!H || !t.matches || !t.matches('[data-ipq]')) return; var r = rec(t.dataset.ipq); if (!r) return; IS.pq = t.value; var box = t.closest('.t-ipickcol, .fdv-body') || document, res = box.querySelector('.t-ipres'), body = box.querySelector('.t-ipbody'); if (!res || !body) return; res.innerHTML = pqHtml(r, IS.pq); res.hidden = !IS.pq.trim(); body.hidden = !!IS.pq.trim(); });
  function pickSheet(r) {
    var n = (r.d.parts || []).length;
    return '<div class="t-ipanbg' + (IS.panIn ? ' t-ipanin' : '') + '" data-ipickx="' + esc(r.id) + '"></div><div class="t-ipanel t-ipickcol dc-host t-insp2' + (IS.panIn ? ' t-ipanin' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(k('ui.tb-addparts', 'Add building parts')) + '">' +
      '<div class="t-iptop"><h2>' + esc(k('ui.tb-addparts', 'Add building parts')) + '</h2><button type="button" class="t-ipx" data-ipickx="' + esc(r.id) + '" aria-label="' + esc(k('ui.tb-pick-close', 'Close')) + '"><i class="bi bi-x-lg"></i></button></div>' +
      pickerHtml(r, true) + '<button type="button" class="t-btn t-ipdone" data-ipickx="' + esc(r.id) + '">' + esc(k('ui.tb-pick-done', 'Done · {n} chosen', { n: n })) + '</button></div>';
  }
  function pickerHtml(r, side) {
    var d = r.d, on = {}; (d.parts || []).forEach(function (p) { on[p.c] = p.src || 'ns'; });
    var m = IS.pm || '2', g0 = IS.pg || '', team = nsTeam(), mains = ['2', '3', '4', '5', '6', '7'];
    var leaves = ns3Keys().concat(Object.keys(team)).filter(function (c, i, a) { return a.indexOf(c) === i; }).sort();
    var out = (side ? '<div class="t-ipickhead">' : '<button type="button" class="text-btn t-iback2" data-ipickx="' + esc(r.id) + '"><i class="bi bi-chevron-left"></i> ' + esc(k('ui.tb-s-p', 'Building parts')) + '</button><h3 class="t-iph">' + esc(k('ui.tb-pick-h', 'Choose from NS 3451')) + '</h3>') +
      '<label class="t-ipq"><i class="bi bi-search" aria-hidden="true"></i><input type="search" data-ipq="' + esc(r.id) + '" value="' + esc(IS.pq || '') + '" placeholder="' + esc(k('ui.tb-pq-ph', 'Search code or word, e.g. 362 or ventilation')) + '" aria-label="' + esc(k('ui.tb-pq', 'Search NS 3451')) + '" autocomplete="off"></label>' +
      '<div class="t-imains" role="group">' + mains.map(function (x) { return '<button type="button" class="t-imain' + (x === m ? ' on' : '') + '" aria-pressed="' + (x === m) + '" data-ipm="' + x + '"><b>' + x + '</b><small>' + esc(nsName(x)) + '</small></button>'; }).join('') + '</div>' + '\u0002';
    var subs = NS.filter(function (q) { return q[0].length === 2 && q[0].charAt(0) === m; }).map(function (q) { return q[0]; });
    out += (side ? '<div class="t-ipscroll">' : '') + '<div class="t-ipres"' + (IS.pq ? '' : ' hidden') + '>' + (IS.pq ? pqHtml(r, IS.pq) : '') + '</div><div class="t-ipbody"' + (IS.pq ? ' hidden' : '') + '>';
    out += '<p class="fdv-h">' + esc(m + ' ' + nsName(m)) + '</p><ul class="t-ipick">' + subs.map(function (s2) {
      var ls = leaves.filter(function (c) { return c.length > 2 && c.slice(0, 2) === s2 && !team[c]; }), n = ls.filter(function (c) { return on[c]; }).length + (on[s2] ? 1 : 0), open = g0 === s2;
      return '<li><button type="button" class="t-ipg" aria-expanded="' + open + '" data-ipg="' + s2 + '"><i class="bi bi-chevron-' + (open ? 'down' : 'right') + '"></i><span class="t-icode">' + s2 + '</span><span class="grow">' + esc(nsName(s2)) + '</span>' + (n ? '<span class="stt stt-plan">' + esc(k('ui.tb-n-chosen', '{n} chosen', { n: n })) + '</span>' : '') + '</button>' +
        (open ? '<div class="t-ipgall"><button type="button" class="text-btn" data-ipgall="' + esc(r.id) + ':' + s2 + '">' + esc([s2 + '0'].concat(ls).every(function (c) { return on[c]; }) ? k('ui.tb-none-all', 'Choose none') : k('ui.tb-all-pick', 'Choose all')) + '</button></div><ul class="t-ileaves">' + (on[s2] ? [s2] : []).concat([s2 + '0']).concat(ls).map(function (c) { var x = on[c], imp = x === 'x'; return '<li><label class="t-ileaf"><input type="checkbox" data-ileaf="' + esc(r.id) + ':' + esc(c) + '"' + (x ? ' checked' : '') + '><span class="t-icode">' + esc(c) + '</span><span class="grow">' + esc(c.length === 2 ? k('ui.tb-whole', 'The whole group') : partName(c, d)) + '</span>' + (imp ? '<small>' + esc(k('ui.tb-fromx', 'from Excel')) + '</small>' : '') + '</label></li>'; }).join('') + '</ul>' : '') + '</li>';
    }).join('') + '</ul>';
    var mine = Object.keys(team).filter(function (c) { return c.charAt(0) === m; }).sort();
    if (mine.length) out += '<p class="fdv-h">' + esc(k('ui.tb-own-in', 'Own in {g}', { g: m + ' ' + nsName(m) })) + '</p><ul class="t-ileaves t-iown">' + mine.map(function (c) { return '<li><label class="t-ileaf"><input type="checkbox" data-ileaf="' + esc(r.id) + ':' + esc(c) + '"' + (on[c] ? ' checked' : '') + '><span class="t-icode">' + esc(c) + '</span><span class="grow">' + esc(team[c]) + '</span><span class="stt stt-na">' + esc(k('ui.tb-own', 'Own')) + '</span></label></li>'; }).join('') + '</ul>';
    out += '</div>';
    var n = (d.parts || []).length;
    /* a calm line under the main groups (JP 2026-12-01: the big own-part form sat between the groups and the list): how many are
       chosen, and "+ Own part" opens a small sheet */
    var ownF = '<div class="t-ipline"><span class="t-small">' + esc(k('ui.tb-n-chosen', '{n} chosen', { n: n })) + '</span>' + (H.canG('inspns', gOf(r)) ? '<button type="button" class="text-btn t-iownb" data-iownopen="' + esc(r.id) + '"><i class="bi bi-plus-lg"></i> ' + esc(k('ui.tb-own-b', 'Own part')) + '</button>' : '') + '</div>';
    /* Done always in view – no scrolling to the bottom (JP 21:45) */
    if (side) return out.replace('\u0002', ownF + '</div>') + '</div>';   /* the head (title, main groups, count, + Own part) sticks while the codes scroll */
    return out.replace('\u0002', ownF) + '<div class="dc-fnext t-ipickbar"><button type="button" class="pill-btn" data-ipickx="' + esc(r.id) + '">' + esc(k('ui.tb-pick-done', 'Done · {n} chosen', { n: n })) + '</button></div>';
  }
  function kv(rows, id) { rows = rows.filter(function (q) { return q[1] !== '' && q[1] != null; }); return rows.length ? '<table class="fdv-kv">' + rows.map(function (q) { return '<tr><th>' + esc(q[0]) + '</th><td>' + (q[1] === '\u0001' ? '<span class="muted">' + esc(k('ui.tb-notset', 'Not set')) + '</span>' + (KVID ? ' <button type="button" class="t-ilink" data-iedit="' + esc(KVID) + '">' + esc(k('ui.tb-addit', 'Add')) + '</button>' : '') : esc(q[1])) + '</td></tr>'; }).join('') + '</table>' : ''; }
  var KVID = '';
  /* step 1 – the building: the cover photo, the same numbers as a project (byggnummer, eiendomsnummer – JP 18:09), the inspection and the documents it rests on */
  var WX = function () { return [['', k('ui.ti-notset', '– Not set –')], ['dry', k('ui.tb-wx-dry', 'Dry')], ['sun', k('ui.tb-wx-sun', 'Sunny')], ['cloud', k('ui.tb-wx-cloud', 'Overcast')], ['rain', k('ui.tb-wx-rain', 'Rain')], ['snow', k('ui.tb-wx-snow', 'Snow')], ['frost', k('ui.tb-wx-frost', 'Frost')]]; };
  function wxName(v) { var q = WX().filter(function (x) { return x[0] === v; })[0]; return q && v ? q[1] : v || ''; }
  var DK = function () { return [['dwg', k('ui.tb-dk-dwg', 'Drawings')], ['fdv', 'FDV'], ['prev', k('ui.tb-dk-prev', 'Earlier report')], ['fire', k('ui.tb-dk-fire', 'Fire')], ['el', k('ui.tb-dk-el', 'Electrical')], ['vvs', k('ui.tb-dk-vvs', 'Plumbing and ventilation')], ['other', k('ui.tb-dk-other', 'Other')]]; };
  function dkName(v) { var q = DK().filter(function (x) { return x[0] === v; })[0]; return q ? q[1] : ''; }
  function dkGuess(n) { n = String(n || '').toLowerCase(); return /tegn|plan|snitt|fasade|\.dwg|drawing/.test(n) ? 'dwg' : /fdv/.test(n) ? 'fdv' : /tilstand|analyse|rapport|report/.test(n) ? 'prev' : /brann|fire/.test(n) ? 'fire' : /elektr|\bel\b|samsvar/.test(n) ? 'el' : /vvs|ventil|r[øo]r|sanit/.test(n) ? 'vvs' : 'other'; }
  function docsOf(d) { return Array.isArray(d.dl) ? d.dl : []; }
  /* a befaring whose building is not in the register (audit 2026-12-05: «Testveien 123» was on no building's page and got no components) – offered, never done by itself */
  function regHint(r, ed) { var d = r.d, R = H.recs() || {}; if (!ed || !H.bldAdd || !H.canBld || !H.canBld() || (d.bld && R[d.bld] && !R[d.bld].del)) return '';
    if (d.bid && bldRecs().some(function (x) { return String(x.d.bid) === String(d.bid); })) return '';
    return '<p class="t-ireg"><span>' + esc(k('ui.ti-noreg', 'This building is not in the building register – so it has no page of its own, no components and no maintenance plan.')) + '</span><button type="button" class="t-btn ghost sm" data-iregadd="' + esc(r.id) + '">' + esc(k('ui.ti-noreg-add', 'Add it to the register')) + '</button></p>'; }
  function coverHtml(r, ed) {
    var cv = r.d.cv && r.d.cv.ph ? r.d.cv : null, y = cv && isFinite(+cv.y) ? +cv.y : 50;
    var pics = finds(r.id).filter(function (x) { return x.photo; });
    return '<h3 class="fdv-h">' + esc(k('ui.tb-cover', 'Cover photo')) + '</h3><div class="t-icover">' +
      (cv ? '<span class="t-icovf t-icovfr"' + (ed ? ' data-icovpan="' + esc(r.id) + '" title="' + esc(k('ui.tb-cover-drag', 'Drag to move · pinch or scroll to zoom')) + '"' : '') + '><img data-iph="' + esc(cv.ph) + '" data-x="' + (isFinite(+cv.x) ? +cv.x : 50) + '" data-y="' + y + '" data-z="' + (+cv.z || 1) + '" alt="" draggable="false"></span>' : '<span class="t-icovf t-icov0"><small>' + esc(k('ui.tb-cover0', 'No photo – the cover shows the address on a coloured field')) + '</small></span>') +
      (ed ? '<div class="dc-facts"><label class="pill-btn ghost dc-file"><i class="bi bi-camera"></i> ' + esc(k('ui.tb-cover-cam', 'Take photo')) + '<input type="file" accept="image/*" capture="environment" data-icover="' + esc(r.id) + '" hidden></label>' +
        '<label class="pill-btn ghost dc-file"><i class="bi bi-image"></i> ' + esc(k('ui.tb-cover-pick', 'Choose photo')) + '<input type="file" accept="image/*" data-icover="' + esc(r.id) + '" hidden></label>' +
        (pics.length ? '<button type="button" class="pill-btn ghost" data-icovfrom="' + esc(r.id) + '"><i class="bi bi-images"></i> ' + esc(k('ui.tb-cover-from', 'From the inspection')) + '</button>' : '') +
        (cv ? '<button type="button" class="text-btn" data-icovrm="' + esc(r.id) + '"><i class="bi bi-x-lg"></i> ' + esc(k('ui.tb-cover-rm', 'Remove')) + '</button>' : '') + '</div>' +
        (cv ? '<div class="t-icovz"><button type="button" class="icon-btn sm" data-icovzb="-1" aria-label="' + esc(k('ui.tb-zoom-out', 'Zoom out')) + '"><i class="bi bi-zoom-out"></i></button><input type="range" min="1" max="4" step="0.05" value="' + (+cv.z || 1) + '" data-icovz="' + esc(r.id) + '" aria-label="' + esc(k('ui.tb-zoom', 'Zoom')) + '"><button type="button" class="icon-btn sm" data-icovzb="1" aria-label="' + esc(k('ui.tb-zoom-in', 'Zoom in')) + '"><i class="bi bi-zoom-in"></i></button><button type="button" class="text-btn" data-icovreset="' + esc(r.id) + '">' + esc(k('ui.tb-cover-reset', 'Reset')) + '</button></div><p class="muted dc-help">' + esc(k('ui.tb-cover-drag', 'Drag to move · pinch or scroll to zoom')) + ' – ' + esc(k('ui.tb-cover-same', 'the report shows exactly this frame.')) + '</p>' : '') : '') + '</div>';
  }
  function docsHtml(r, ed) {
    var L = docsOf(r.d);
    var rows = L.map(function (x) {
      return '<li class="t-idoc"><span class="grow">' + (x.dc ? '<a class="text-btn t-idocn" href="#dc=' + esc(x.dc) + '"><i class="bi bi-folder2"></i> ' + esc(x.n) + '</a>' : x.pf ? '<button type="button" class="text-btn t-idocn" data-idocopen="' + esc(r.id) + ':' + esc(x.id) + '"><i class="bi bi-file-earmark-text"></i> ' + esc(x.n) + '</button>' : '<span class="t-idocn">' + esc(x.n) + '</span>') + '</span>' +
        (ed ? '<select data-idock="' + esc(r.id) + ':' + esc(x.id) + '" aria-label="' + esc(k('ui.tb-dk', 'Kind')) + '">' + DK().map(function (q) { return '<option value="' + q[0] + '"' + (q[0] === x.k ? ' selected' : '') + '>' + esc(q[1]) + '</option>'; }).join('') + '</select>' +
          '<label class="t-idocok"><input type="checkbox" data-idocok="' + esc(r.id) + ':' + esc(x.id) + '"' + (x.ok ? ' checked' : '') + '> ' + esc(k('ui.tb-dk-ok', 'Read')) + '</label>' +
          '<button type="button" class="icon-btn sm" data-idocrm="' + esc(r.id) + ':' + esc(x.id) + '" aria-label="' + esc(k('ui.tb-dk-rm', 'Remove {n}', { n: x.n })) + '"><i class="bi bi-x-lg"></i></button>'
          : '<span class="stt stt-na">' + esc(dkName(x.k)) + '</span><span class="stt ' + (x.ok ? 'stt-ok' : 'stt-na') + '">' + esc(x.ok ? k('ui.tb-dk-ok', 'Read') : k('ui.tb-dk-no', 'Not read')) + '</span>') + '</li>';
    }).join('');
    return '<h3 class="fdv-h">' + esc(k('ui.tb-docs', 'Documents it rests on')) + ' <small class="t-iopt">' + esc(k('ui.tb-opt', 'Optional')) + '</small></h3>' +
      (rows ? '<ul class="t-idocs">' + rows + '</ul>' + '<p class="muted dc-help">' + esc(k('ui.tb-docs-n', '{n} documents · {a} read', { n: L.length, a: L.filter(function (x) { return x.ok; }).length })) + '</p>' : '<p class="muted dc-help">' + esc(k('ui.tb-docs0', 'Drawings, FDV, earlier reports – what the inspection is based on. They are listed in the report.')) + '</p>') +
      (docsTxt(r.d) ? '<p class="t-ipre">' + esc(docsTxt(r.d)) + '</p>' : '') +
      (ed ? '<div class="dc-facts"><label class="pill-btn ghost dc-file"><i class="bi bi-upload"></i> ' + esc(k('ui.tb-docs-up', 'Upload files')) + '<input type="file" multiple data-idocup="' + esc(r.id) + '" hidden></label>' +
        '<label class="pill-btn ghost dc-file"><i class="bi bi-list-ul"></i> ' + esc(k('ui.tb-docs-list', 'Document list')) + '<input type="file" accept=".xlsx,.xlsm,.csv,.txt" data-idoclist="' + esc(r.id) + '" hidden></label>' + (H.docProjects && H.docProjects(dcBld(r.d)).length ? '<button type="button" class="pill-btn ghost" data-idcopen="' + esc(r.id) + '"><i class="bi bi-folder2-open"></i> ' + esc(k('ui.tb-dc-pick', 'From Documentation')) + '</button>' : '') + '</div>' : '');
  }
  function buildingHtml(r, ed) {
    KVID = ed ? r.id : '';
    var d = r.d, pn = d.pid ? H.projName(d.pid) : '';
    var miss = '\u0001', bl = kv([[k('ui.tb-bid', 'Building number'), d.bid || miss], [k('ui.tb-bname', 'Building name'), d.bname], [k('ui.tb-eid', 'Property number'), d.eid || miss], [k('ui.tb-ename', 'Property name'), d.ename], [k('ui.fdv-gnr', 'Gnr/bnr'), d.gnr], [k('ui.address', 'Address'), d.address],
      [k('ui.fdv-btype', 'Type of building'), btName(d.btype)], [k('ui.fdv-built', 'Year built'), d.built], [k('ui.fdv-renov', 'Last renovated'), d.renov], [k('ui.tb-bta', 'Gross area (BTA)'), d.bta ? nf.format(+d.bta) + ' m²' : ''], [k('ui.fdv-area', 'Usable area (BRA)'), d.area ? nf.format(+d.area) + ' m²' : ''], [k('ui.fdv-floors', 'Floors'), d.floors],
      [k('ui.fdv-structure', 'Load-bearing structure'), tyv(d.structure)], [k('ui.fdv-found', 'Foundation'), tyv(d.found)], [k('ui.fdv-roofc', 'Roof covering'), tyv(d.roofc)], [k('ui.fdv-heat', 'Heating and ventilation'), tyv(d.heat)], [k('ui.fdv-owner', 'Owner'), d.owner]]);
    var il = kv([[k('ui.fdv-no', 'Report no.'), d.no], [k('ui.tb-pdate', 'Planned date'), fmt(d.date, { day: 'numeric', month: 'long', year: 'numeric' })], [k('ui.tb-done', 'Carried out'), doneTxt(d, finds(r.id))], [k('ui.survey-level', 'Survey level (NS 3424)'), levelName(d.level || 1)], [k('ui.tb-scope', 'Scope'), k('ui.tb-scope-v', 'The common areas')], [k('ui.client', 'Client'), d.client], [k('ui.fdv-present', 'Present'), d.present], [k('ui.fdv-weather', 'Weather'), wxName(d.weather)], [k('ui.ti-by', 'Done by'), d.by ? H.realName(d.by) : ''], [k('ui.tb-co', 'Company (carried out by)'), d.co || H.teamName()], [k('ui.ti-proj', 'Project (optional)').replace(/ \(.*\)$/, ''), pn]]);
    /* the building and the inspection side by side on a PC (live check 2026-12-01: one long column with the values in the middle of the screen) */
    var out = regHint(r, ed) + coverHtml(r, ed) + '<div class="t-ib2"><div><h3 class="fdv-h">' + esc(k('ui.fdv-the-building', 'The building')) + '</h3>' + (bl || '<p class="muted dc-help">' + esc(k('ui.ti-nob', 'Nothing about the building yet.')) + '</p>') + '</div>' +
      '<div><h3 class="fdv-h">' + esc(k('ui.fdv-the-inspection', 'The inspection')) + '</h3>' + il + '</div></div>';
    [['ui.fdv-bnotes', 'About the building', d.bnotes], ['ui.fdv-purpose', 'Purpose and scope', d.purpose], ['ui.fdv-limits', 'Not examined', d.limits], ['ui.notes', 'Notes', d.notes]].forEach(function (q) { if (q[2]) out += '<h3 class="fdv-h">' + esc(k(q[0], q[1])) + '</h3><p class="t-ipre">' + esc(q[2]) + '</p>'; });
    if (ed) out += '<div class="fdv-acts"><button type="button" class="pill-btn ghost" data-iedit="' + esc(r.id) + '"><i class="bi bi-pencil"></i> ' + esc(k('ui.tb-edit-b', 'Edit the building and the inspection')) + '</button></div>';
    return out + docsHtml(r, ed);
  }
  function conclusionHtml(r, ed) {
    var d = r.d, rv = revs(d);
    var con = '<div class="t-icon2"><div class="t-icon2h"><p class="fdv-h">' + esc(k('ui.fdv-conclusion', 'Conclusion')) + '</p>' + (ed ? '<button type="button" class="pill-btn ghost sm" data-icon="' + esc(r.id) + '"><i class="bi bi-pencil"></i> ' + esc(d.conclusion ? k('ui.ti-edit', 'Edit') : k('ui.ti-write', 'Write the conclusion')) + '</button>' : '') + '</div>' +
      (d.conclusion ? '<p class="t-icontx">' + esc(d.conclusion) + '</p>' : '<p class="t-small">' + esc(k('ui.ti-nocon2', 'No conclusion yet – Write the conclusion offers a suggestion made from the findings.')) + '</p>') + '</div>';
    var rvh = '<div class="t-icon2"><div class="t-icon2h"><p class="fdv-h">' + esc(k('ui.fdv-revisions', 'Revisions')) + '</p>' + (ed ? '<button type="button" class="pill-btn ghost sm" data-irevnew="' + esc(r.id) + '"><i class="bi bi-plus-lg"></i> ' + esc(k('ui.tb-revnew2', 'New revision {n}', { n: nextRev(d) })) + '</button>' : '') + '</div>' +
      (rv.length ? '<ul class="t-irevl">' + rv.map(function (v) { return '<li><b>Rev. ' + esc(v.n) + '</b><span>' + esc(fmt(v.date)) + '</span><span class="grow">' + esc(v.text) + '</span>' + (ed ? '<button type="button" class="icon-btn sm" data-irevdel="' + esc(r.id) + ':' + esc(v.id) + '" aria-label="' + esc(k('ui.tb-revdel-a', 'Remove revision {n}', { n: v.n })) + '"><i class="bi bi-x-lg"></i></button>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="t-small">' + esc(k('ui.ti-norev', 'No revisions – the report is the first version.')) + '</p>') + '</div>';
    return '<div class="t-icons">' + con + rvh + '</div>';
  }
  /* a starting point for the conclusion, made from the findings – offered, never put in by itself (audit 2026-11-30) */
  function conSuggest(r) {
    var x = full(r), f = x.findings || [], by = function (t) { return f.filter(function (y) { return String(y.tg) === t; }); }, t3 = by('3'), t2 = by('2');
    var now = f.filter(function (y) { var p = priOf(y, f).p; return p === 'now' || p === 'y1'; }).sort(function (a, b) { return PRI.indexOf(priOf(a, f).p) - PRI.indexOf(priOf(b, f).p); });
    var cost = f.reduce(function (a, y) { return a + (+y.cost || 0); }, 0), cz = []; f.forEach(function (y) { if (y.cz && cz.indexOf(y.cz) < 0) cz.push(y.cz); });
    var w = t3.length ? k('ui.tb-cs-3', 'The common areas have significant faults: {n} findings with TG3.', { n: t3.length }) : t2.length ? k('ui.tb-cs-2', 'The common areas are in fair condition, with {n} findings with TG2 that should be followed up.', { n: t2.length }) : f.length ? k('ui.tb-cs-1', 'The common areas are in good condition – only minor wear was found.') : k('ui.tb-cs-0', 'No faults were recorded in the common areas.');
    var out = [w];
    if (now.length) out.push(k('ui.tb-cs-now', 'Most important: {l}.', { l: now.slice(0, 4).map(function (y) { return partName(y.code, x) + ' (' + priName(priOf(y, f).p).toLowerCase() + ')'; }).join(', ') }));
    if (cz.length) out.push(k('ui.tb-cs-cz', 'Fix the cause first: {l}.', { l: cz.map(function (c) { return partName(c, x) + ' → ' + drives(f, c).map(function (g) { return partName(g.code, x); }).join(', '); }).join('; ') }));
    if (cost) out.push(k('ui.tb-cs-cost', 'Estimated cost of the actions: {c} kr excl. VAT.', { c: nf.format(cost) }));
    return out.join(' ');
  }

  var RPC = { key: '', html: '' }, PV = { id: '', sig: '', imgs: null, file: null, busy: '', err: '' };
  /* step 3 – the report, laid out like a project's report step: the download menu on the right, Rapport | Excel, and the real A4 pages –
     the preview is the PDF itself (its page pictures), so what you see is what you get (JP 17:15–17:37) */
  function reportHtml(r, cards) {
    var x = full(r), sig = JSON.stringify([x, RP.photos, nb(), H.teamName(), accOf()]);
    if (RPC.key !== sig) { RPC.key = sig; RPC.html = report(x); }
    var tab = IS.rtab === 'x' ? 'x' : 'p';
    var out = '<div class="fdv-rbar dc-rbar t-irbar t-noprint"><label class="t-small t-irph"><input type="checkbox" data-irph' + (RP.photos ? ' checked' : '') + '> ' + esc(k('ui.ti-rpph', 'Photos in the report')) + '</label><span class="spacer"></span>' + dlMenu(r) + '</div>' + (cards || '') +
      '<div class="dc-pvtabs t-irtabs" role="tablist">' + [['p', k('ui.tb-s-r', 'Report')], ['x', 'Excel']].map(function (q) { return '<button type="button" role="tab" aria-selected="' + (tab === q[0]) + '" data-irtab="' + q[0] + '">' + esc(q[1]) + '</button>'; }).join('') + '</div>';
    if (tab === 'x') return out + xlInfo(x) + '<article class="rp-doc rp-inline dc-host t-insp t-irsrc" aria-hidden="true">' + RPC.html + '</article>';
    var fresh = PV.id === r.id && PV.sig === sig && PV.imgs;
    if (!fresh && PV.want !== sig && !PV.busy) { PV.want = sig; setTimeout(function () { previewNow(r.id, sig); }, 300); }
    var imgs = PV.id === r.id && PV.imgs ? PV.imgs : null;
    out += '<div class="t-ipages' + (fresh ? '' : ' t-iold') + '">' + (imgs ? '' : '<p class="t-ipwait">' + esc(PV.err && PV.err === sig ? k('ui.fdv-pdf-failed', 'The PDF could not be made – check the connection the first time (the PDF tool is fetched once).') : k('ui.tb-pv-making', 'Making the A4 pages …')) + '</p>') +
      (imgs && !fresh ? '<p class="t-ipwait t-ipupd">' + esc(k('ui.tb-pv-upd', 'Updating …')) + '</p>' : '') +
      (imgs || []).map(function (u, i) { return '<figure class="t-ia4"><button type="button" class="t-ia4b" data-ipview aria-label="' + esc(k('ui.tb-pv-page', 'Page {n} of {m}', { n: i + 1, m: imgs.length })) + '"><img src="' + u + '" alt=""></button><figcaption>' + esc(k('ui.tb-pv-page', 'Page {n} of {m}', { n: i + 1, m: imgs.length })) + '</figcaption></figure>'; }).join('') + '</div>';
    return out + '<article class="rp-doc rp-inline dc-host t-insp t-irsrc" aria-hidden="true">' + RPC.html + '</article>';
  }
  function xlInfo(x) {
    var n = (x.findings || []).length, ph = (x.findings || []).reduce(function (a, y) { return a + photosOf(y).length; }, 0);
    return '<div class="t-ixopen"><button type="button" class="t-btn ghost sm" data-ixsheet="1">' + esc(k('ui.tb-xl-open', 'Open')) + '</button></div><ul class="kit-list dx-list t-ixl">' + [['1', k('ui.tx-dash', 'Dashboard'), k('ui.tb-xl-1', 'Key numbers, condition grade and priority per main group, the most important actions, done together, cost per NS code – with charts')], ['2', k('ui.tx-parts', 'Building parts'), (n === 1 ? k('ui.tb-xl-2one', '1 row – one per finding, with its photo, cause, leads to, action, priority, remaining life and cost') : k('ui.tb-xl-2', '{n} rows – one per finding, with its photo, cause, leads to, action, priority, remaining life and cost', { n: n }))], ['3', k('ui.tx-sum', 'Summary'), k('ui.tb-xl-3', 'The conclusion, per main group, done together, the action plan, not examined, the documents')], ['4', k('ui.tb-photos', 'Photos'), (ph === 1 ? k('ui.tb-xl-4one', '1 photo, in the same 4:3 frame as the report') : k('ui.tb-xl-4', '{n} photos, each in the same 4:3 frame', { n: ph }))], ['5', k('ui.tx-forimp', 'For import'), k('ui.tb-xl-5', 'The import file\'s own columns, one row per tiltak – can be imported straight back')]].map(function (q) {
      return '<li class="kit-item dx-row"><button type="button" class="kit-main" data-ixsheet="' + q[0] + '"><span class="kit-ic" style="--c:var(--ok)"><b>' + q[0] + '</b></span><span class="kit-x"><b>' + esc(q[1]) + '</b><small>' + esc(q[2]) + '</small></span><i class="bi bi-chevron-right fdv-go"></i></button></li>'; }).join('') + '</ul><p class="muted dc-help">' + esc(k('ui.tb-xl-note', 'The numbers on the Dashboard are worked out from Building parts, so they follow if someone changes a row in Excel.')) + '</p>';
  }
  /* a report with findings but no conclusion: ask once per inspection before it is downloaded (JP 17:38) – write it now, or download anyway */
  function conFirst(id, what) { var r = rec(id); if (!r || !what.pdf || r.d.conclusion || !finds(id).length || !window.Ask || !can('insp', r) || locked(r)) return Promise.resolve(true);
    IS.conAsk = IS.conAsk || {}; if (IS.conAsk[id]) return Promise.resolve(true);
    return window.Ask.confirm(k('ui.tb-con-q', 'The report has {n} findings but no conclusion yet. The conclusion is what most people read first.', { n: finds(id).length }), { title: k('ui.tb-con-qt', 'No conclusion yet'), ok: k('ui.tb-con-dl', 'Download anyway'), cancel: k('ui.tb-con-write', 'Write it now'), dismiss: null })
      .then(function (yes) { if (yes === true) { IS.conAsk[id] = 1; return true; } if (yes === false) conSheet(id); return false; }); }
  function dlMenu(r) {
    var sel = IS.dls || { pdf: 1, x: 1 }, nph = pics(r.id).length, n = (sel.pdf ? 1 : 0) + (sel.x ? 1 : 0) + (sel.ph && nph ? 1 : 0), open = IS.dlm === r.id;
    var it = function (key, icon, label, sub) { return '<label class="dc-dlit"><input type="checkbox" data-idls="' + key + '"' + (sel[key] ? ' checked' : '') + '><i class="bi bi-' + icon + '"></i><span><b>' + esc(label) + '</b><small>' + esc(sub) + '</small></span></label>'; };
    return '<span class="dc-addm dc-dlm t-idlm"><button type="button" class="pill-btn" data-idlm="' + esc(r.id) + '" aria-expanded="' + open + '"><i class="bi bi-download"></i> ' + esc(k('ui.dc-dl', 'Download')) + ' <i class="bi bi-chevron-down"></i></button>' +
      '<span class="dc-addlist dc-dllist" role="menu"' + (open ? '' : ' hidden') + '><span class="dc-dlall"><i class="bi bi-box-seam"></i><span><b>' + esc(k('ui.tb-dl-all', 'All in one')) + '</b><small>' + esc(k('ui.tb-dl-all-s', 'The report (PDF), the Excel and the photos in one .zip')) + '</small></span><button type="button" class="pill-btn sm" data-idlall="' + esc(r.id) + '"><span>' + esc(k('ui.dc-dl', 'Download')) + '</span></button></span>' +
      '<small class="dc-dlor">' + esc(k('ui.dc-dl-or', '… or choose yourself:')) + '</small>' + it('pdf', 'file-earmark-pdf', k('ui.tb-s-r', 'Report'), k('ui.tb-dl-pdf-s', 'PDF, A4 – what you see below')) + it('x', 'file-earmark-excel', k('ui.tb-dl-x', 'Excel with photos'), k('ui.tb-dl-x-s', 'Dashboard, Building parts, Summary and Photos')) + (nph ? it('ph', 'images', k('ui.tb-dl-ph', 'Photos (.zip)'), k('ui.tb-dl-ph-all', 'All {n} photos – a folder per anlegg, the unsorted ones in their own, named by the team\'s rule', { n: nph })) : '') +
      '<span class="dc-dlgo"><button type="button" class="pill-btn ghost" data-idlgo="' + esc(r.id) + '"' + (n ? '' : ' disabled') + '>' + esc(k('ui.dc-dl-go', 'Download the chosen ({n})', { n: n })) + '</button></span></span></span>';
  }
  /* every photo in one 4:3 frame, cropped to fill (JP 17:28) – from the middle, or where the cover's slider says */
  /* the part of a photo a frame of ratio tr shows: x, y 0–100 (where), z ≥ 1 (zoom) – the editor, the PDF and the Excel use the same sum (JP 21:45) */
  function frameOf(sw, sh, tr, f) { f = f || {}; var z = Math.max(1, Math.min(4, +f.z || 1)), x = isFinite(+f.x) ? +f.x : 50, y = isFinite(+f.y) ? +f.y : 50;
    var cw = Math.min(sw, sh * tr) / z, ch = cw / tr; return { cw: cw, ch: ch, cx: (sw - cw) * x / 100, cy: (sh - ch) * y / 100, z: z, x: x, y: y }; }
  function crop(blob, w, h, f) {
    if (typeof f === 'number') f = { y: f };
    return new Promise(function (res, rej) {
      var img = new Image(), u = URL.createObjectURL(blob);
      img.onload = function () { var q = frameOf(img.width, img.height, w / h, f);
        var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, q.cx, q.cy, q.cw, q.ch, 0, 0, w, h); URL.revokeObjectURL(u); c.toBlob(function (b) { b ? res(b) : rej(new Error('crop')); }, 'image/jpeg', .85); };
      img.onerror = function () { URL.revokeObjectURL(u); rej(new Error('crop')); }; img.src = u;
    });
  }
  /* lays a photo inside its 4:3 frame the way frameOf() cuts it */
  function placeCov(im) { var fr = im.parentNode, f = { x: +im.dataset.x, y: +im.dataset.y, z: +im.dataset.z }; if (!im.naturalWidth) return; var q = frameOf(im.naturalWidth, im.naturalHeight, 4 / 3, f);
    im.style.width = (im.naturalWidth / q.cw * 100) + '%'; im.style.left = (-q.cx / q.cw * 100) + '%'; im.style.top = (-q.cy / q.ch * 100) + '%'; fr.classList.add('t-icovset'); }
  function names(x) { var me = meOf(x); return { foot: [me.name, me.employer, x.no ? k('ui.fdv-report-no', 'Report no. {n}', { n: x.no }) + (curRev(x) ? ' Rev. ' + curRev(x).n : '') : '', x.name].filter(Boolean).join(' · '), base: ((x.no ? x.no + ' ' : '') + k('ui.fdv-file-name', 'Condition report') + ' ' + (x.name || '')).replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim() }; }
  function buildPdf(id) {
    var r = rec(id); if (!r) return Promise.reject(new Error('gone')); var x = full(r), nm = names(x), map = allFinds(), cy = {};
    if (x.cv && x.cv.ph) cy[x.cv.ph] = { x: x.cv.x, y: isFinite(+x.cv.y) ? +x.cv.y : 50, z: x.cv.z };
    window.PagedPdf.photo = function (ph) { return photoBlob(map[ph]).then(function (b) { return b ? crop(b, 1200, 900, cy[ph]).catch(function () { return b; }) : b; }); };
    return window.FdvPdf.html(report(x), nm.foot, nm.base + '.pdf', { bar: accOf(), head: [x.address || x.building || x.name, k('ui.fdv-condition-report', 'Condition survey report'), curRev(x) ? 'Rev. ' + curRev(x).n : ''].filter(Boolean).join(' · ') });
  }
  /* the PDF's own page pictures laid on a whole A4 sheet the way the PDF does it (14 mm margins, the line and the footer with the page number) */
  function a4(file) {
    var imgs = file._imgs || [], foot = String(file._foot || '').replace(/\u00ad/g, ''), P = 1240 / 210;
    return imgs.reduce(function (pr, u, i) { return pr.then(function (out) { return new Promise(function (ok) {
      var im = new Image(); im.onload = function () {
        var c = document.createElement('canvas'); c.width = 1240; c.height = 1754; var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        if (!i && file._bleed) { g.drawImage(im, 0, 0, c.width, c.height); out.push(c.toDataURL('image/jpeg', .82)); ok(out); return; }   /* the cover: the whole sheet */
        g.drawImage(im, 14 * P, 14 * P, 182 * P, im.height / im.width * 182 * P);
        if (file._bar) { g.fillStyle = file._bar; g.fillRect(0, 0, c.width, 3 * P); }
        if (file._head) { g.fillStyle = 'rgb(110,118,128)'; g.font = Math.round(2.65 * P) + 'px Helvetica, Arial, sans-serif'; g.textAlign = 'left'; g.fillText(String(file._head).replace(/\u00ad/g, ''), 14 * P, 9.5 * P); }
        g.strokeStyle = 'rgb(213,218,224)'; g.lineWidth = .2 * P; g.beginPath(); g.moveTo(14 * P, 284 * P); g.lineTo(196 * P, 284 * P); g.stroke();
        g.fillStyle = 'rgb(110,118,128)'; g.font = Math.round(2.65 * P) + 'px Helvetica, Arial, sans-serif'; g.textBaseline = 'alphabetic';
        var ft = foot; while (ft && g.measureText(ft).width > 160 * P) ft = ft.slice(0, -2); g.textAlign = 'left'; g.fillText(ft, 14 * P, 288.5 * P);
        g.textAlign = 'right'; g.fillText((i + 1) + ' / ' + imgs.length, 196 * P, 288.5 * P);
        out.push(c.toDataURL('image/jpeg', .82)); ok(out); };
      im.onerror = function () { ok(out); }; im.src = u; }); }); }, Promise.resolve([]));
  }
  function previewNow(id, sig) {
    if (PV.busy || !rec(id) || !window.FdvPdf) return; if (stepOf((rec(id) || {}).d) !== 'r' || IS.rtab === 'x') { PV.want = ''; return; }
    PV.busy = sig;
    buildPdf(id).then(function (file) { return a4(file).then(function (imgs) { PV = { id: id, sig: sig, imgs: imgs, file: file, busy: '', err: '', want: '' }; }); }, function () { PV.busy = ''; PV.err = sig; if (PV.want !== sig) PV.want = ''; }).then(function () { if (document.querySelector('.t-ipages')) H.draw(); });
  }
  function makePdf(id) {
    var r = rec(id); if (!r) return Promise.resolve(null); var sig = JSON.stringify([full(r), RP.photos, nb(), H.teamName(), accOf()]);
    if (PV.id === id && PV.sig === sig && PV.file) return Promise.resolve(PV.file);
    H.toast(k('ui.fdv-making-pdf', 'Making the PDF …'));
    return buildPdf(id).then(function (file) { var tt = document.getElementById('toast'); if (tt) tt.classList.remove('on'); return a4(file).then(function (imgs) { PV = { id: id, sig: sig, imgs: imgs, file: file, busy: '', err: '' }; return file; }); }, function () { H.toast(k('ui.fdv-pdf-failed', 'The PDF could not be made – check the connection the first time (the PDF tool is fetched once).')); return null; });
  }
  /* the Excel: made on the device by insp-x.js (loaded the first time), photos cropped to 4:3 in two sizes */
  function makeXlsx(id) {
    var r = rec(id); if (!r) return Promise.resolve(null); var x = full(r), f = x.findings, nm = names(x), map = {};
    H.toast(k('ui.tb-xl-making', 'Making the Excel …'));
    return (window.InspX ? Promise.resolve() : H.load('/insp-x.js')).then(function () {
      return f.reduce(function (p, y) { return p.then(function () { return photosOf(y).reduce(function (p2, q) { return p2.then(function () { return photoBlob(Object.assign({}, y, { photo: q.ph, pf: q.pf })).then(function (b) { if (!b) return; return Promise.all([crop(b, 720, 540), crop(b, 240, 180)]).then(function (bb) { return Promise.all(bb.map(function (z) { return z.arrayBuffer(); })); }).then(function (ab) { (map[y.id] = map[y.id] || []).push({ big: new Uint8Array(ab[0]), thumb: new Uint8Array(ab[1]) }); }); }).catch(function () {}); }); }, Promise.resolve()); }); }, Promise.resolve());
    }).then(function () {
      var P = { priOf: priOf, priName: priName, PRI: PRI, seqOf: seqOf, partName: partName, nsName: nsName, drives: drives, ktText: ktText, whyName: whyName, actName: function (v) { return (ACTT().filter(function (q) { return q[0] === v; })[0] || [0, ''])[1]; }, evName: function (v) { return (EVL().filter(function (q) { return q[0] === v; })[0] || [0, ''])[1]; }, dkName: dkName, fdate: fdate, fmt: fmt, tiltak: tiltak, anOf: anOf, nf: function (n) { return nf.format(n); }, phList: (function () { var all = pics(id).filter(function (p) { return p.to; }), nm = phNames(r, all); return all.map(function (p) { return { f: phDir(r, p) + '/' + nm[p.id], an: p.to === 'gen' ? '' : phLabel(r, p.to), part: p.to === 'gen' ? k('ui.tb-ph-gen', 'General') : partName(p.to, r.d), pl: p.pl || '', dt: String(p.dt || '').replace('T', ' ').slice(0, 16), by: p.by ? H.realName(p.by) : '' }; }); })() };
      return window.InspX.build({ d: x, f: f, ph: map, ctx: P, team: H.teamName(), accent: H.accent(), nb: nb(), date: doneTxt(x, f) || fmt(x.date, { day: 'numeric', month: 'long', year: 'numeric' }), foot: nm.foot, XZ: (window.DocCtl || {}).XZ });
    }).then(function (b) { var tt = document.getElementById('toast'); if (tt) tt.classList.remove('on'); return new File([b], nm.base + '.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }); }, function (e) { try { console.warn('[insp] xlsx', e); } catch (x2) {} H.toast(k('ui.tb-xl-fail', 'The Excel could not be made.')); return null; });
  }
  var XC = { sig: '', file: null }, xvP = null;
  function xlFile(id) { var r = rec(id); if (!r) return Promise.resolve(null); var sig = JSON.stringify([full(r), nb(), H.teamName(), accOf()]); if (XC.sig === sig && XC.file) return Promise.resolve(XC.file); return makeXlsx(id).then(function (f) { if (f) XC = { sig: sig, file: f }; return f; }); }
  function xlView(id, n) {
    xvP = xvP || (window.XlsxView ? Promise.resolve() : H.load('/dc/xlsx-view.js'));
    Promise.all([xlFile(id), xvP]).then(function (a) { var f = a[0]; if (!f || !window.XlsxView) return;
      window.XlsxView.open({ blob: f, title: f.name, edits: {}, Z: (window.DocCtl || {}).XZ, start: 'xl/worksheets/sheet' + (n || 1) + '.xml', cls: 'dc-host', download: function () { window.PagedPdf.share(f); } }); }, function () { xvP = null; });
  }
  function download(id, what) {
    var r = rec(id); if (!r) return; var nm = names(full(r));
    var jobs = [what.pdf ? makePdf(id) : null, what.x ? xlFile(id) : null].filter(Boolean);
    if (what.ph && pics(id).length) { if (!jobs.length) { phZip(id); return; } jobs.push(phEntries(id)); }
    Promise.all(jobs).then(function (files) {
      files = files.filter(Boolean); if (!files.length) return;
      var phs = files.filter(Array.isArray)[0] || []; files = files.filter(function (x) { return !Array.isArray(x); });
      if (phs.length) return Promise.all(files.map(function (fl) { return fl.arrayBuffer().then(function (ab) { return { name: fl.name, text: new Uint8Array(ab) }; }); })).then(function (es) { return window.DocCtl.XZ.packAll(es.concat(phs.map(function (e) { return { name: clean(k('ui.tb-photos', 'Photos')) + '/' + e.name, text: e.text }; }))); }).then(function (z) { window.PagedPdf.share(new File([z], nm.base + '.zip', { type: 'application/zip' })); });
      if (files.length === 1 && !what.zip) { window.PagedPdf.share(files[0]); return; }
      return Promise.all(files.map(function (fl) { return fl.arrayBuffer().then(function (ab) { return { name: fl.name, text: new Uint8Array(ab) }; }); })).then(function (es) { return window.DocCtl.XZ.packAll(es); }).then(function (z) { window.PagedPdf.share(new File([z], nm.base + '.zip', { type: 'application/zip' })); });
    });
  }
  /* the person on the report: who made the befaring, in the team's name (JP 2026-11-30: the team's name at the top) */
  /* the company on the report is yours to choose per befaring (JP 2026-12-02) – empty = the team's name; a new befaring starts with the last one you chose on this device */
  function coLast() { try { return localStorage.getItem('team.inspCo') || ''; } catch (e) { return ''; } }
  function meOf(r) { return { name: r.by ? H.realName(r.by) : '', role: '', employer: r.co || H.teamName(), email: '', phone: '' }; }
  /* ---------- photos: shrunk on the phone, sent as Team files; one without signal waits on the phone ---------- */
  function shrink(file) {
    return new Promise(function (res, rej) {
      var img = new Image(); img.onload = function () { var s = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src); c.toBlob(function (b) { b ? res(b) : rej(new Error('photo')); }, 'image/jpeg', .85); };
      img.onerror = function () { rej(new Error('photo')); }; img.src = URL.createObjectURL(file);
    });
  }
  function qGet() { return H.kget('inspq').then(function (q) { return Array.isArray(q) ? q : []; }, function () { return []; }); }
  function qSet(q) { return H.kset('inspq', q); }
  function photoBlob(x) {
    if (!x || !x.photo) return Promise.resolve(null);
    if (PHP[x.photo]) return PHP[x.photo];
    var p = (x.pf && x.pf.fid ? H.getFile({ fid: x.pf.fid, n: x.pf.n, e: x.pf.e, name: 'photo.jpg', type: 'image/jpeg' }) : Promise.reject(new Error('none'))).catch(function () {
      return qGet().then(function (q) { var e = q.filter(function (y) { return y.ph === x.photo; })[0]; return e ? e.b : null; }); });
    PHP[x.photo] = p; p.then(function (b) { if (!b) delete PHP[x.photo]; }, function () { delete PHP[x.photo]; }); return p;
  }
  document.addEventListener('scroll', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('t-ipscroll')) IS.panTop = t.scrollTop; }, true);
  /* the side panel lives on <body>, so no card's transform or stacking can hold it (it was drawn under the page and not at the edge) */
  function panelOut() { [].slice.call(document.querySelectorAll('body > .t-ipanbg, body > .t-ipanel')).forEach(function (x) { x.remove(); }); var bg = document.querySelector('.t-insp2 .t-ipanbg'), pn = document.querySelector('.t-insp2 .t-ipanel'); if (bg && pn) { document.body.appendChild(bg); document.body.appendChild(pn); var sc = pn.querySelector('.t-ipscroll'); if (sc && IS.panTop) sc.scrollTop = IS.panTop; } }
  window.addEventListener('hashchange', function () { if (!document.querySelector('body > .t-ipanel')) return; IS.pick = ''; [].slice.call(document.querySelectorAll('body > .t-ipanbg, body > .t-ipanel')).forEach(function (x) { x.remove(); }); });   /* leaving the page takes the panel with it */
  function fill(root) {
    panelOut();
    [].forEach.call((root || document).querySelectorAll('img[data-iph]'), function (im) {
      if (im.parentNode && im.parentNode.classList.contains('t-icovfr') && !im.__pc) { im.__pc = 1; im.addEventListener('load', function () { placeCov(im); }); if (im.complete && im.naturalWidth) placeCov(im); }
      var id = im.dataset.iph; if (PH[id]) { if (im.src !== PH[id]) im.src = PH[id]; return; }
      var x = allFinds()[id]; if (!x) return; photoBlob(x).then(function (b) { if (!b) return; PH[id] = PH[id] || URL.createObjectURL(b); [].forEach.call(document.querySelectorAll('img[data-iph="' + id + '"]'), function (y) { y.src = PH[id]; }); });
    });
    [].forEach.call((root || document).querySelectorAll('img[data-rph]'), function (im) {
      var x = allFinds()[im.dataset.rph]; if (!x) return; photoBlob(x).then(function (b) { if (!b) return; var id = im.dataset.rph; PH[id] = PH[id] || URL.createObjectURL(b); im.src = PH[id]; });
    });
  }
  function allFinds() { var m = {}; H.list('inf').forEach(function (r) { photosOf(r.d).forEach(function (q) { m[q.ph] = Object.assign({ id: r.id }, r.d, { photo: q.ph, pf: q.pf, pq: q.pq }); }); }); H.list('insp').forEach(function (r) { var cv = r.d && r.d.cv; if (cv && cv.ph && !m[cv.ph]) m[cv.ph] = { id: r.id, photo: cv.ph, pf: cv.pf }; }); H.list('iph').forEach(function (r) { if (r.d.ph && !m[r.d.ph]) m[r.d.ph] = { id: r.id, photo: r.d.ph, pf: r.d.pf }; }); return m; }   /* the cover photos too */
  /* send what waited: each photo, then its finding gets the file */
  var flushing = false;
  function flush() {
    if (flushing || !navigator.onLine) return Promise.resolve(); flushing = true;
    return qGet().then(function (q) {
      return q.reduce(function (pr, e) { return pr.then(function (left) {
        if (e.ci) { var rc = rec(e.ci); if (!rc) return left; return H.send(e.b, e.g || '').then(function (c) { var dc = JSON.parse(JSON.stringify(rc.d)); if (!dc.cv || dc.cv.ph !== e.ph) return left; dc.cv.pf = { fid: c.fid, n: c.n, e: c.e }; delete dc.cv.pq; return H.put('insp', e.ci, dc, e.g || '').then(function () { return left; }); }, function () { return left.concat([e]); }); }   /* a cover photo that waited */
        if (e.pr) { var rp = H.recs()[e.pr]; if (!rp || rp.del || !rp.d) return left; return H.send(e.b, e.g || '').then(function (c) { var dp = JSON.parse(JSON.stringify(rp.d)); dp.pf = { fid: c.fid, n: c.n, e: c.e }; delete dp.pq; return H.put('iph', e.pr, dp, e.g || '').then(function () { return left; }); }, function () { return left.concat([e]); }); }   /* a photo from the round that waited */
        var r = rec(e.fi) || H.recs()[e.fi]; if (!r || r.del || !r.d) return left;
        return H.send(e.b, e.g || '').then(function (c) { var d = JSON.parse(JSON.stringify(r.d)), pf = { fid: c.fid, n: c.n, e: c.e }; if (Array.isArray(d.photos) && d.photos.some(function (q) { return q.ph === e.ph; })) d.photos = d.photos.map(function (q) { return q.ph === e.ph ? { ph: q.ph, pf: pf } : q; }); else { d.pf = pf; delete d.pq; } return H.put('inf', e.fi, d, e.g || '').then(function () { return left; }); }, function () { return left.concat([e]); });   /* several photos per finding (JP 17:53) */
      }); }, Promise.resolve([])).then(function (left) { return qSet(left).then(function () { if (left.length !== q.length) H.draw(); }); });
    }).catch(function () {}).then(function () { flushing = false; });
  }
  window.addEventListener('online', function () { setTimeout(flush, 1500); });
  /* ---------- the photo round (JP 2026-12-02, preview approved 10:18): shoot or upload, then lay each photo on an anlegg ----------
     Each photo is its own `iph` record { pi, ph, pf, pq?, dt, pl, by, to } so two people sort the same pile at once; to = '' (the pile),
     a part's code, or 'gen' (the report's photo documentation). Every photo is a JPEG of at most 1600 px, made on the device; dt is
     the camera's own date (EXIF) or the file's date, a photo taken in Team's camera gets the moment. Names follow the team's rule. */
  function pics(pi) { return H.list('iph').filter(function (r) { return r.d.pi === pi; }).map(function (r) { return Object.assign({ id: r.id, by0: r.by }, r.d); }).sort(function (a, b) { return String(a.dt || '').localeCompare(String(b.dt || '')) || String(a.id).localeCompare(String(b.id)); }); }
  function phN(o) { var n = typeof o === 'number' ? o : o.n; return n === 1 ? k('ui.tb-ph-n1', '1 photo to sort') : k('ui.tb-ph-todo', '{n} photos to sort', { n: n }); }
  function pile(pi) { return pics(pi).filter(function (p) { return !p.to; }); }
  function exifDate(buf) { try { var v = new DataView(buf); if (v.getUint16(0) !== 0xFFD8) return ''; var o = 2; while (o < v.byteLength - 4) { var m = v.getUint16(o), len = v.getUint16(o + 2);
    if (m === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) { var t = o + 10, le = v.getUint16(t) === 0x4949, g16 = function (p) { return v.getUint16(p, le); }, g32 = function (p) { return v.getUint32(p, le); };
      var tag = function (ifd, want) { var n = g16(t + ifd); for (var i = 0; i < n; i++) { var e = t + ifd + 2 + i * 12; if (g16(e) === want) return e; } return 0; };
      var e = tag(g32(t + 4), 0x8769); if (!e) return ''; e = tag(g32(e + 8), 0x9003); if (!e) return ''; var p = t + g32(e + 8), s = ''; for (var i = 0; i < 19; i++) s += String.fromCharCode(v.getUint8(p + i));
      var mm = s.match(/(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2})(?::(\d{2}))?/); return mm ? mm[1] + '-' + mm[2] + '-' + mm[3] + 'T' + mm[4] + ':' + mm[5] + ':' + (mm[6] || '00') : ''; }
    if ((m & 0xFF00) !== 0xFF00) break; o += 2 + len; } } catch (x) {} return ''; }
  function isoNow(ms) { var d = new Date(ms || Date.now()), p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); }
  /* one photo into the pile: JPEG on the device, sent as a Team file – without signal it waits on the phone like a finding's photo */
  function addPic(pi, blob, dt, pl) {
    var r = rec(pi); if (!r || locked(r)) return Promise.resolve(false); var g = gOf(r), ph = uid('ph'), id = uid('pp'); PHP[ph] = Promise.resolve(blob);
    var d = { pi: pi, ph: ph, dt: dt || isoNow(), pl: pl || '', to: '', by: (H.me() || {}).email || '' };
    return H.send(blob, g).then(function (c) { d.pf = { fid: c.fid, n: c.n, e: c.e }; return H.put('iph', id, d, g); },
      function () { d.pq = 1; return qGet().then(function (q) { return qSet(q.concat([{ pr: id, ph: ph, g: g, b: blob }])); }).then(function () { return H.put('iph', id, d, g); }); }).then(function () { return { id: id, b: blob }; });
  }
  function addFiles(pi, files, pl, quiet) {
    var fs = [].slice.call(files || []).filter(function (f) { return /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name); }).slice(0, 300); if (!fs.length) return Promise.resolve([]);
    var ok = 0, bad = 0, got = []; IS.phup = { n: 0, of: fs.length }; if (!quiet) H.draw();
    return fs.reduce(function (pr, f) { return pr.then(function () {
      return f.slice(0, 262144).arrayBuffer().then(function (buf) { return exifDate(buf); }, function () { return ''; }).then(function (dt) {
        return shrink(f).then(function (b) { return addPic(pi, b, dt || isoNow(f.lastModified), pl).then(function (x) { ok++; if (x) got.push(x); }); }, function () { bad++; });
      }).then(function () { IS.phup.n++; var el = document.querySelector('.t-phprog'); if (el) el.textContent = k('ui.tb-ph-making', 'Making JPG … {n} of {m}', { n: IS.phup.n, m: IS.phup.of }); });
    }); }, Promise.resolve()).then(function () { IS.phup = null; var r0 = rec(pi); if (ok && r0 && !r0.d.st && !locked(r0)) patch(pi, function (d) { d.st = 'go'; });   /* and so does the first photo */
      H.draw(); if (!quiet || bad) H.toast(k('ui.tb-ph-added', '{n} photos added to the pile', { n: ok }) + (bad ? ' – ' + k('ui.tb-ph-bad', '{n} could not be read', { n: bad }) : '')); return got; });
  }
  /* the name a photo gets: the team's rule (Settings → The team → Photo names); empty pieces are skipped */
  /* the standard is the photo rule of the FDVU specification JP works to (4.5.3, table 3: forvaltningsenhetsnummer–etasje–leilighets-/romnummer–fritekst–dato, JP 2026-12-02 23:20):
     property number (forvaltningsenhetsnummer = eiendomsnummer, JP 23:38) – place – anlegg and its name (the free text) – date, joined with "–"; a running number only when two would get the same name */
  /* floor (etasje) comes before the room since the building has floors and rooms (JP 2026-12-06 22:40 – the spec's eiendom–etasje–rom–fritekst–dato); a rule saved before that gets it right before the place */
  var PHN = ['eno', 'bno', 'fl', 'pl', 'an', 'pn', 'dt', 'n'], PHN0 = { eno: 1, bno: 0, fl: 2, pl: 3, an: 4, pn: 5, dt: 6, n: 0 };
  function phRule() { var r = H.recs().cfginspphname, d = r && !r.del && r.d ? r.d : {}, p = d.p && typeof d.p === 'object' ? Object.assign({}, d.p) : PHN0; if (p.fl === undefined) p.fl = +p.pl > 0 ? +p.pl - 0.5 : 0;
    return { keys: PHN.filter(function (x) { return +p[x] > 0; }).sort(function (a, b) { return p[a] - p[b]; }), sep: d.sep === '-' || d.sep === '_' || d.sep === ' ' ? d.sep : '–' }; }
  function clean(s) { return String(s || '').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s*[,;]\s*/g, ' ').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, ''); }   /* commas and semicolons out of file and folder names (JP 2026-12-02 22:22 – "Dører,-yttervegger") */
  function phNames(r, list) {
    var d = r.d, rule = phRule(), parts = d.parts || [], cnt = {}, out = {};
    list.forEach(function (p) { var key = p.to || '~'; cnt[key] = (cnt[key] || 0) + 1; var pt = parts.filter(function (x) { return x.c === p.to; })[0];
      var an = p.to === 'gen' ? k('ui.tb-ph-gen', 'General') : !p.to ? k('ui.tb-ph-pile', 'Unsorted') : pt && pt.src === 'x' ? anOf(pt) : p.to;
      var v = { eno: d.eid || '', bno: d.bid || '', fl: flOf(d, p.pl), an: an, pn: p.to && p.to !== 'gen' ? partName(p.to, d) : '', pl: p.pl || '', dt: String(p.dt || '').slice(0, 10), n: ('00' + cnt[key]).slice(-3) };
      var cl = function (x) { var t = clean(v[x]); return rule.sep === '–' ? t.replace(/-/g, x === 'dt' ? '-' : ' ').replace(/^ +| +$/g, '') : t; };   /* with "–" between the pieces, words inside a piece keep their spaces (the dates their hyphens) */
      out[p.id] = rule.keys.map(cl).filter(Boolean).join(rule.sep); });
    var used = {}; Object.keys(out).forEach(function (id) { var b = out[id], nm = b, i = 1; while (used[nm.toLowerCase()]) nm = b + rule.sep + (++i); used[nm.toLowerCase()] = 1; out[id] = nm + '.jpg'; });   /* never two with the same name */
    return out;
  }
  function phDir(r, p) { var pt = (r.d.parts || []).filter(function (x) { return x.c === p.to; })[0]; return p.to === 'gen' ? clean(k('ui.tb-ph-gen', 'General')) + (p.pl ? '/' + clean(p.pl) : '') : !p.to ? clean(k('ui.tb-ph-pile', 'Unsorted')) : clean((pt && pt.src === 'x' ? anOf(pt) : p.to) + ' ' + partName(p.to, r.d)); }
  /* the zip for the FDV system: a folder per anlegg, the names by the rule – only sorted photos, or the ones chosen */
  function phEntries(pi) { var r = rec(pi); if (!r) return Promise.resolve([]); var all = pics(pi), list = all, nm = phNames(r, list);   /* every photo – the unsorted ones in their own folder (JP 15:48) */
    return list.reduce(function (pr, p) { return pr.then(function (es) { return photoBlob({ photo: p.ph, pf: p.pf }).then(function (b) { if (!b) return es; return b.arrayBuffer().then(function (ab) { es.push({ name: phDir(r, p) + '/' + nm[p.id], text: new Uint8Array(ab) }); return es; }); }); }); }, Promise.resolve([])); }
  function phZip(pi, ids) {
    var r = rec(pi); if (!r) return; var all = pics(pi), list = ids ? all.filter(function (p) { return ids.indexOf(p.id) >= 0; }) : all;
    if (!list.length) { H.toast(k('ui.tb-ph-none0', 'No photos yet.')); return; }
    var nm = phNames(r, all.filter(function (p) { return list.indexOf(p) >= 0; })); H.toast(k('ui.tb-ph-zip', 'Making the zip …'));
    return list.reduce(function (pr, p) { return pr.then(function (es) { return photoBlob({ photo: p.ph, pf: p.pf }).then(function (b) { if (!b) return es; return b.arrayBuffer().then(function (ab) { es.push({ name: phDir(r, p) + '/' + nm[p.id], text: new Uint8Array(ab) }); return es; }); }); }); }, Promise.resolve([]))
      .then(function (es) { if (!es.length) return; return window.DocCtl.XZ.packAll(es).then(function (z) { window.PagedPdf.share(new File([z], clean((r.d.no ? r.d.no + ' ' : '') + r.d.name) + '_' + clean(k('ui.tb-photos', 'Photos')) + '.zip', { type: 'application/zip' })); }); });
  }
  function phTime(p) { return String(p.dt || '').slice(11, 16); }
  function phDay(p) { var s = String(p.dt || '').slice(0, 10); if (!s) return ''; var d = new Date(s + 'T12:00:00'); return isNaN(d) ? s : d.toLocaleDateString(nb() ? 'nb-NO' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
  function phLabel(r, to) { if (to === 'gen') return k('ui.tb-ph-gen', 'General'); var pt = (r.d.parts || []).filter(function (x) { return x.c === to; })[0]; return pt && pt.src === 'x' ? anOf(pt) : to; }
  /* the strip on top of Bygningsdeler (no tab): the pile, take, upload, all photos */
  function phStrip(r, ed) {
    var all = pics(r.id), pl = all.filter(function (p) { return !p.to; }); if (r.d.phtab) return '';
    var out = pl.length ? '<div class="t-phpile"><span class="t-phstack">' + pl.slice(0, 4).map(function (p) { return '<img data-iph="' + esc(p.ph) + '" alt="">'; }).join('') + '</span><span class="grow"><b>' + esc(phN(pl.length)) + '</b><small>' + esc(k('ui.tb-ph-n-s', 'Lay each photo on an anlegg – or as general')) + '</small></span><button type="button" class="pill-btn" data-iphsort="' + esc(r.id) + ':todo">' + esc(k('ui.tb-ph-sort', 'Sort')) + '</button></div>' : '';
    return out + phButtons(r, ed, all.length);
  }
  function phButtons(r, ed, n, tab) {
    var all = pics(r.id), out = '', nq = all.filter(function (p) { return p.pq; }).length; finds(r.id).forEach(function (x) { photosOf(x).forEach(function (q) { if (q.pq) nq++; }); }); if (r.d.cv && r.d.cv.pq) nq++;
    if (nq) out = '<p class="t-phwaitq"><i class="bi bi-cloud-arrow-up"></i> ' + esc(nq === 1 ? k('ui.tb-ph-q1', '1 photo is waiting to upload – it goes by itself when the phone it was taken on has signal') : k('ui.tb-ph-qn', '{n} photos are waiting to upload – they go by themselves when the phone they were taken on has signal', { n: nq })) + '</p>';   /* JP 17:38 */
    return out + '<div class="dc-facts t-phbtns">' + (ed ? '<button type="button" class="pill-btn" data-iphcam="' + esc(r.id) + '"><i class="bi bi-camera"></i> ' + esc(k('ui.tb-ph-take', 'Take photos')) + '</button><label class="pill-btn ghost"><i class="bi bi-upload"></i> ' + esc(k('ui.tb-ph-up', 'Upload photos')) + '<input type="file" accept="image/*,.heic,.heif" multiple hidden data-iphup="' + esc(r.id) + '"></label>' : '') +
      (!tab && n ? '<button type="button" class="pill-btn ghost" data-iphsort="' + esc(r.id) + ':all"><i class="bi bi-images"></i> ' + esc(k('ui.tb-ph-all', 'All photos ({n})', { n: n })) + '</button>' : '') + (IS.phup ? '<small class="t-phprog">' + esc(k('ui.tb-ph-making', 'Making JPG … {n} of {m}', { n: IS.phup.n, m: IS.phup.of })) + '</small>' : '') + '</div>';
  }
  /* the grid, grouped by the day it was taken – the same in the sheet and the tab */
  function phGrid(r, list) {
    var day = '', out = '';
    list.forEach(function (p) { var dd = phDay(p); if (dd !== day) { out += (day ? '</div>' : '') + '<p class="fdv-h t-phday">' + esc(dd) + '</p><div class="t-phgrid">'; day = dd; }
      var on = IS.ps && IS.ps.sel[p.id];
      out += '<button type="button" class="t-ph' + (on ? ' on' : '') + '" data-iphsel="' + esc(p.id) + '" aria-pressed="' + !!on + '"><img data-iph="' + esc(p.ph) + '" alt="">' + (p.to ? '<span class="t-phto">' + esc(phLabel(r, p.to)) + '</span>' : p.pl ? '<span class="t-phpl">' + esc(p.pl) + '</span>' : '') + '<span class="t-phtm">' + esc(phTime(p)) + '</span><span class="t-phzoom" data-iphview="' + esc(p.id) + '" role="button" aria-label="' + esc(k('ui.tb-ph-view', 'Show the photo large')) + '"><i class="bi bi-eye"></i></span>' + (p.pq ? '<span class="t-phq" title="' + esc(k('ui.ti-phwait', 'The photo waits for signal')) + '"><i class="bi bi-cloud-arrow-up"></i></span>' : '') + '<span class="t-phck">' + (on ? '✓' : '') + '</span></button>'; });
    return out + (day ? '</div>' : '');
  }
  /* a photo large (JP 15:48 "a preview of my upload"): ‹ › and the arrow keys or a swipe go through the photos shown, Choose marks it like a tap on the tile */
  var PV0 = null;
  function phView(id) {
    var p0 = (H.recs()[id] || {}).d; if (!p0) return; var pi = p0.pi, r = rec(pi); if (!r) return;
    var flt = IS.ps && IS.ps.flt === 'todo' ? function (p) { return !p.to; } : function () { return true; }, list = pics(pi).filter(flt), i = Math.max(0, list.map(function (p) { return p.id; }).indexOf(id));
    if (!PV0) { var el = document.createElement('div'); el.className = 't-phview'; el.setAttribute('role', 'dialog'); document.body.appendChild(el); PV0 = { el: el, url: '' };
      pvGestures(el); }
    PV0.list = list; PV0.i = i; phViewDraw();
  }
  /* zoom in the large view (JP 17:38 "all"): double-tap / double-click zooms in where you tap (2.5×) and back, pinch and the mouse wheel zoom
     round the fingers or the pointer (1–5×), one finger or the mouse moves a zoomed photo; a swipe goes to the next photo only when not zoomed */
  function pvZ() { return PV0 && PV0.z ? PV0.z : (PV0.z = { s: 1, x: 0, y: 0 }); }
  function pvApply() { var im = PV0 && PV0.el.querySelector('.t-pvimg img'), z = pvZ(); if (!im) return; var bx = PV0.el.querySelector('.t-pvimg').getBoundingClientRect(), mx = bx.width * (z.s - 1) / 2, my = bx.height * (z.s - 1) / 2;
    z.x = Math.max(-mx, Math.min(mx, z.x)); z.y = Math.max(-my, Math.min(my, z.y)); im.style.transform = z.s > 1 ? 'translate(' + z.x + 'px,' + z.y + 'px) scale(' + z.s + ')' : ''; PV0.el.classList.toggle('t-pvzoomed', z.s > 1); }
  function pvZoomAt(ns, cx, cy) { var z = pvZ(), bx = PV0.el.querySelector('.t-pvimg').getBoundingClientRect(); ns = Math.max(1, Math.min(5, ns)); var px = cx - (bx.left + bx.width / 2), py = cy - (bx.top + bx.height / 2);
    z.x = px - (px - z.x) * ns / z.s; z.y = py - (py - z.y) * ns / z.s; z.s = ns; if (ns === 1) { z.x = 0; z.y = 0; } pvApply(); }
  function pvGestures(el) {
    var pts = {}, last = { t: 0, x: 0, y: 0 }, st = null, moved = false;
    var n = function () { return Object.keys(pts).length; }, two = function () { var a = Object.keys(pts).map(function (k0) { return pts[k0]; }); return { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 }; };
    el.addEventListener('pointerdown', function (e) { if (!e.target.closest('.t-pvimg')) return; pts[e.pointerId] = { x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch (x) {}
      var z = pvZ(); moved = false; st = n() === 2 ? Object.assign(two(), { s: z.s }) : { x: e.clientX, y: e.clientY, zx: z.x, zy: z.y, s: z.s }; });
    el.addEventListener('pointermove', function (e) { if (!pts[e.pointerId] || !st) return; pts[e.pointerId] = { x: e.clientX, y: e.clientY }; var z = pvZ();
      if (n() === 2 && st.d) { var t = two(); pvZoomAt(st.s * t.d / st.d, t.x, t.y); moved = true; return; }
      var dx = e.clientX - st.x, dy = e.clientY - st.y; if (Math.abs(dx) + Math.abs(dy) > 6) moved = true; if (z.s > 1) { z.x = st.zx + dx; z.y = st.zy + dy; pvApply(); } });
    var up = function (e) { if (!pts[e.pointerId]) return; var one = n() === 1, p0 = st; delete pts[e.pointerId];
      if (n() === 1) { var k1 = Object.keys(pts)[0], z1 = pvZ(); st = { x: pts[k1].x, y: pts[k1].y, zx: z1.x, zy: z1.y, s: z1.s }; return; }
      st = null; if (!one || !p0 || e.type === 'pointercancel') return; var dx = e.clientX - p0.x, now = Date.now();
      if (!moved) { if (now - last.t < 320 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 30) { last.t = 0; var z = pvZ(); if (z.s > 1) pvZoomAt(1, e.clientX, e.clientY); else pvZoomAt(2.5, e.clientX, e.clientY); } else last = { t: now, x: e.clientX, y: e.clientY }; return; }
      if (pvZ().s === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - p0.y)) phViewGo(dx < 0 ? 1 : -1); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', function (e) { if (!e.target.closest('.t-pvimg')) return; e.preventDefault(); pvZoomAt(pvZ().s * Math.exp(-e.deltaY * .002), e.clientX, e.clientY); }, { passive: false });
    el.addEventListener('click', function (e) { if (moved || pvZ().s > 1 || Date.now() - last.t < 320) { if (e.target.classList && e.target.classList.contains('t-pvimg')) e.stopPropagation(); } }, true);
  }
  function phViewGo(d) { if (!PV0) return; var n = PV0.list.length; if (!n) return; PV0.i = (PV0.i + d + n) % n; PV0.z = null; phViewDraw(); }
  function phViewClose() { if (!PV0) return; if (PV0.url) URL.revokeObjectURL(PV0.url); PV0.el.remove(); PV0 = null; }
  function phViewDraw() {
    var p = PV0.list[PV0.i], r = rec(p.pi), n = PV0.list.length;
    PV0.el.innerHTML = '<div class="t-pvtop"><span>' + esc((PV0.i + 1) + ' / ' + n) + '</span><button type="button" class="t-pvx" data-pvx aria-label="' + esc(k('ui.close', 'Close')) + '">✕</button></div>' +
      '<div class="t-pvimg"><img alt=""></div>' + (n > 1 ? '<button type="button" class="t-pvnav l" data-pvgo="-1" aria-label="‹">‹</button><button type="button" class="t-pvnav r" data-pvgo="1" aria-label="›">›</button>' : '') +
      '<div class="t-pvbot"><span>' + esc([phDay(p) + ' ' + phTime(p), p.pl, p.to ? phLabel(r, p.to) : k('ui.tb-ph-pile', 'Unsorted')].filter(Boolean).join(' · ')) + '</span><small class="t-pvhint">' + esc(k('ui.tb-pv-hint', 'Double-tap or pinch to zoom')) + '</small></div>';
    var me = PV0; photoBlob({ photo: p.ph, pf: p.pf }).then(function (b) { if (!b || PV0 !== me || me.list[me.i] !== p) return; if (me.url) URL.revokeObjectURL(me.url); me.url = URL.createObjectURL(b); var im = me.el.querySelector('.t-pvimg img'); if (im) im.src = me.url; });
  }
  document.addEventListener('click', function (e) {
    if (!PV0 || !PV0.el.contains(e.target)) return; var b = e.target.closest('button');
    if (!b) { if (e.target.classList.contains('t-pvimg')) phViewClose(); return; }
    if (b.hasAttribute('data-pvx')) phViewClose();
    else if (b.dataset.pvgo) phViewGo(+b.dataset.pvgo);
  });
  document.addEventListener('keydown', function (e) { if (!PV0) return; if (e.key === 'Escape') { e.stopPropagation(); phViewClose(); } else if (e.key === 'ArrowRight') phViewGo(1); else if (e.key === 'ArrowLeft') phViewGo(-1); else if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '0') { var bx = PV0.el.querySelector('.t-pvimg').getBoundingClientRect(), z = pvZ(); pvZoomAt(e.key === '0' ? 1 : e.key === '-' ? z.s / 1.5 : z.s * 1.5, bx.left + bx.width / 2, bx.top + bx.height / 2); } }, true);
  function phWhere(r, ed) {
    var S0 = IS.ps, ids = Object.keys(S0.sel).filter(function (x) { return S0.sel[x]; }); if (!ids.length) return '<p class="muted dc-help">' + esc(k('ui.tb-ph-tap', 'Tap the photos you want to sort or move.')) + '</p>' + (pics(r.id).length ? '<p><button type="button" class="text-btn" data-iphdlall="' + esc(r.id) + '"><i class="bi bi-download"></i> ' + esc(k('ui.tb-ph-dlall', 'Download all {n} photos (.zip)', { n: pics(r.id).length })) + '</button></p>' : '');
    var all = pics(r.id), moved = all.some(function (p) { return S0.sel[p.id] && p.to; }), parts = partsOf(r, finds(r.id)), q = (S0.q || '').toLowerCase();
    var hits = parts.filter(function (p) { return !q || ((p.src === 'x' ? anOf(p) : p.c) + ' ' + partName(p.c, r.d)).toLowerCase().indexOf(q) >= 0; });
    var out = '<p class="t-phq2"><b>' + esc(k('ui.tb-ph-sel', '{n} chosen', { n: ids.length })) + '</b> – ' + esc(moved ? k('ui.tb-ph-moveto', 'move to') : k('ui.tb-ph-which', 'which anlegg?')) + '</p>';
    if (!ed) return out + '<div class="dc-facts"><button type="button" class="pill-btn ghost" data-iphdl="' + esc(r.id) + '"><i class="bi bi-download"></i> ' + esc(k('ui.dc-dl', 'Download')) + '</button></div>';
    out += '<input class="t-phsearch" data-iphq placeholder="' + esc(k('ui.tb-ph-q', 'Search, e.g. 360 or windows')) + '" value="' + esc(S0.q || '') + '"><div class="t-phparts">' + hits.map(function (p) { var n = all.filter(function (x) { return x.to === p.c; }).length; return '<button type="button" class="t-phprow" data-iphto="' + esc(p.c) + '"><b>' + esc(p.src === 'x' ? anOf(p) : p.c) + '</b><span>' + esc(partName(p.c, r.d)) + '</span>' + (n ? '<small>' + n + '</small>' : '') + '</button>'; }).join('') + '</div>';
    out += S0.add ? phAddHtml(r) : '<button type="button" class="t-phprow t-phadd" data-iphadd><b>+</b><span>' + esc(k('ui.tb-ph-addpart', 'Add building part …')) + '</span></button>';
    return out + '<div class="dc-facts"><button type="button" class="pill-btn ghost" data-iphto="gen">' + esc(k('ui.tb-ph-genb', 'General – no particular part')) + '</button>' + (moved ? '<button type="button" class="pill-btn ghost" data-iphto="">' + esc(k('ui.tb-ph-back', 'Back to unsorted')) + '</button>' : '') + '<button type="button" class="pill-btn ghost" data-iphdl="' + esc(r.id) + '"><i class="bi bi-download"></i> ' + esc(k('ui.dc-dl', 'Download')) + '</button><button type="button" class="pill-btn ghost" data-iphdel><i class="bi bi-trash3"></i> ' + esc(k('ui.delete', 'Delete')) + '</button></div>';
  }
  function phAddHtml(r) {
    var S0 = IS.ps, q = (S0.nq || '').toLowerCase(), have = {}, team = nsTeam(); (r.d.parts || []).forEach(function (p) { have[p.c] = 1; });
    var cand = ns3Keys().concat(Object.keys(team)).filter(function (c, i, a) { return a.indexOf(c) === i && c.length > 2 && !have[c]; });
    var hits = q ? cand.filter(function (c) { return (c + ' ' + (team[c] || partName(c, r.d))).toLowerCase().indexOf(q) >= 0; }).slice(0, 8) : [];
    return '<div class="t-phaddbox"><p class="fdv-h">' + esc(k('ui.tb-ph-addh', 'Add building part (NS 3451)')) + '</p><input class="t-phsearch" data-iphnq placeholder="' + esc(k('ui.tb-ph-nq', 'Search code or word, e.g. 332 or sprinkler')) + '" value="' + esc(S0.nq || '') + '"><div class="t-phnhits">' + phNHits(r, hits, q) + '</div><button type="button" class="text-btn" data-iphaddx>' + esc(k('ui.cancel', 'Cancel')) + '</button></div>';
  }
  function phNHits(r, hits, q) { var team = nsTeam(); return hits.map(function (c) { return '<button type="button" class="t-phprow" data-iphnew="' + esc(c) + '"><b>' + esc(c) + '</b><span>' + esc(team[c] || partName(c, r.d)) + '</span><small>' + esc(k('ui.tb-ph-addput', '+ add and put the photos here')) + '</small></button>'; }).join('') + (q && !hits.length ? '<p class="muted dc-help">' + esc(k('ui.tb-ph-nohit', 'No match in NS 3451 – own parts are made in “Add building parts”.')) + '</p>' : ''); }
  function phBody(r, ed, tab) {
    var S0 = IS.ps, all = pics(r.id), pl = all.filter(function (p) { return !p.to; }), list = all.filter(function (p) { return S0.flt === 'todo' ? !p.to : S0.flt === 'all' ? true : p.to === S0.flt; });
    var flt = '<div class="t-pick t-phflt" role="group">' + [['todo', k('ui.tb-ph-unsorted', 'Unsorted'), pl.length], ['all', k('ui.tb-all', 'All'), all.length]].map(function (q) { return '<label><input type="radio" name="iphflt" data-iphflt="' + q[0] + '"' + (S0.flt === q[0] ? ' checked' : '') + '>' + esc(q[1]) + ' <span class="t-n">' + q[2] + '</span></label>'; }).join('') + (S0.flt !== 'todo' && S0.flt !== 'all' ? '<label><input type="radio" name="iphflt" checked>' + esc(phLabel(r, S0.flt)) + ' <span class="t-n">' + list.length + '</span></label>' : '') + '</div>';
    return (tab ? phButtons(r, ed, all.length, true) : '') + flt + (list.length ? '<p class="muted dc-help">' + esc(k('ui.tb-ph-help', 'Sorted by when the photo was taken – the camera\'s own date. Every photo is a JPG.')) + '</p>' + phGrid(r, list) : '<p class="muted dc-help">' + esc(S0.flt === 'todo' ? k('ui.tb-ph-done', 'Everything is sorted. Sorted photos go in the report.') : k('ui.tb-ph-empty', 'No photos yet – take them or upload them.')) + '</p>') + '<div class="t-phwhere">' + phWhere(r, ed) + '</div>';
  }
  function phOpen(pi, flt) {
    var r = rec(pi); if (!r) return; IS.ps = { pi: pi, flt: flt || 'todo', sel: {}, q: '', add: false, nq: '' };
    var ttl = flt === 'all' ? k('ui.tb-ph-allh', 'All photos') : flt === 'todo' ? k('ui.tb-ph-sorth', 'Photos to sort') : phLabel(r, flt);
    H.sheet('<div class="t-phsheet" data-iphbox="' + esc(pi) + '"><div class="t-phshh"><h2>' + esc(ttl) + '</h2>' + (can('insp', r) && !locked(r) ? '<button type="button" class="pill-btn ghost sm" data-iphtab="' + esc(pi) + ':1">' + esc(k('ui.tb-ph-astab', 'Open as a tab')) + ' <i class="bi bi-box-arrow-up-right"></i></button>' : '') + '</div><div class="t-phin">' + phBody(r, can('insp', r) && !locked(r), false) + '</div></div>', 't-isheet t-phsh');
    fill(document.querySelector('.t-sheet'));
  }
  /* redraws only the photo box – in the sheet or the tab – never the page, so the search keeps what you type */
  function phRedraw(part) {
    var S0 = IS.ps; if (!S0) return; var r = rec(S0.pi); if (!r) return; var ed = can('insp', r) && !locked(r);
    var box = document.querySelector('.t-sheet [data-iphbox] .t-phin') || document.querySelector('.t-insp2 .t-phtab'); if (!box) return;
    if (part === 'where') { var w = box.querySelector('.t-phwhere'); if (w) w.innerHTML = phWhere(r, ed); }
    else if (part === 'hits') { var h = box.querySelector('.t-phnhits'); if (h) { var q = (S0.nq || '').toLowerCase(), have = {}, team = nsTeam(); (r.d.parts || []).forEach(function (p) { have[p.c] = 1; }); var cand = ns3Keys().concat(Object.keys(team)).filter(function (c, i, a) { return a.indexOf(c) === i && c.length > 2 && !have[c]; }); h.innerHTML = phNHits(r, q ? cand.filter(function (c) { return (c + ' ' + (team[c] || partName(c, r.d))).toLowerCase().indexOf(q) >= 0; }).slice(0, 8) : [], q); } }
    else if (part === 'parts') { var pp = box.querySelector('.t-phparts'); if (pp) { var tmp = document.createElement('div'); tmp.innerHTML = phWhere(r, ed); var np = tmp.querySelector('.t-phparts'); if (np) pp.innerHTML = np.innerHTML; } }
    else box.innerHTML = phBody(r, ed, !!box.classList.contains('t-phtab'));
    fill(box);
  }
  function phTabHtml(r, ed) { if (!IS.ps || IS.ps.pi !== r.id) IS.ps = { pi: r.id, flt: 'todo', sel: {}, q: '', add: false, nq: '' };
    return '<div class="t-phtabh"><p class="muted dc-help">' + esc(k('ui.tb-ph-tabs', 'The tab belongs to this inspection – everyone who opens it sees it.')) + '</p>' + (ed ? '<button type="button" class="pill-btn ghost sm" data-iphtab="' + esc(r.id) + ':0">' + esc(k('ui.tb-ph-closetab', 'Close the tab')) + '</button>' : '') + '</div><div class="t-phtab">' + phBody(r, ed, true) + '</div>'; }
  function phSel() { var S0 = IS.ps; return S0 ? pics(S0.pi).filter(function (p) { return S0.sel[p.id]; }) : []; }
  function phMove(to) {
    var S0 = IS.ps, r = rec(S0.pi); if (!r || locked(r)) return; var ps = phSel(); if (!ps.length) return; var g = gOf(r), me = (H.me() || {}).email || '';
    var was = ps.map(function (p) { return [p.id, (H.recs()[p.id] || {}).d]; });
    var jobs = ps.map(function (p) { var d0 = (H.recs()[p.id] || {}).d; return d0 ? H.put('iph', p.id, Object.assign({}, d0, { to: to, sb: me, st: Date.now() }), g) : null; }).filter(Boolean);
    if (to && to !== 'gen' && !(r.d.parts || []).some(function (x) { return x.c === to; })) jobs.push(patch(S0.pi, function (d) { addPart(d, to); }));
    S0.sel = {}; S0.add = false; S0.nq = '';
    Promise.all(jobs).then(function () { phRedraw(); H.draw(); H.undo(to ? k('ui.tb-ph-put', '{n} photos put on {a}', { n: ps.length, a: phLabel(rec(S0.pi) || r, to) }) : k('ui.tb-ph-backd', '{n} photos back to unsorted', { n: ps.length }), function () { Promise.all(was.map(function (w) { return w[1] ? H.put('iph', w[0], w[1], g) : null; })).then(function () { phRedraw(); H.draw(); }); }); });
  }
  function phDel() {
    var S0 = IS.ps, r = rec(S0.pi); if (!r || locked(r)) return; var ps = phSel(); if (!ps.length) return; var g = gOf(r), keep = ps.map(function (p) { return [p.id, (H.recs()[p.id] || {}).d]; });
    S0.sel = {}; Promise.all(ps.map(function (p) { return H.del(p.id); })).then(function () { phRedraw(); H.draw(); H.undo(k('ui.tb-ph-deld', '{n} photos deleted', { n: ps.length }), function () { Promise.all(keep.map(function (w) { return w[1] ? H.put('iph', w[0], w[1], g) : null; })).then(function () { phRedraw(); H.draw(); }); }); });
  }
  /* Taking photos uses the phone's own camera (JP 2026-12-02 11:18 – Team's live camera felt heavy): one photo per trip, and back in
     Team a light bar shows it with the place chips – a chip puts that place on the last photo and the next ones – and "Take next". */
  var CAM = null;
  function camOpen(pi, shoot) {
    var r = rec(pi); if (!r || locked(r)) return; camClose(true);
    var places = placesOf(r.d), pl = IS.camPl && places.indexOf(IS.camPl) >= 0 ? IS.camPl : '';   /* no place unless one was chosen (JP 12:41 – photos without a tag) */
    var bg = document.createElement('div'); bg.className = 't-cambg'; document.body.appendChild(bg);
    var el = document.createElement('div'); el.className = 't-cam'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', k('ui.tb-ph-take', 'Take photos'));
    el.innerHTML = '<div class="t-camhead"><b>' + esc(k('ui.tb-ph-take', 'Take photos') + ' · ' + r.d.name) + '</b><button type="button" class="t-btn ghost sm" data-camdone>' + esc(k('ui.done', 'Done')) + '</button></div>' +
      '<div class="t-camlast" hidden><span class="t-camth"></span><span class="t-camcnt"></span></div>' +
      '<p class="t-camq">' + esc(k('ui.tb-ph-where', 'Where are you? The place goes on the last photo and the next ones.')) + '</p><div class="t-camchips"></div><div class="t-camaddrow" hidden></div>' +
      '<label class="t-camgo"><i class="bi bi-camera"></i> <span>' + esc(k('ui.tb-ph-shoot', 'Take photo')) + '</span><input type="file" accept="image/*" capture="environment" hidden data-camnat></label>';
    document.body.appendChild(el); CAM = { el: el, bg: bg, pi: pi, pl: pl, n: 0, last: [] }; document.documentElement.classList.add('t-camon'); [].forEach.call(document.querySelectorAll('.t-toast.on'), function (t) { t.classList.remove('on'); });
    camChips(); if (shoot) el.querySelector('[data-camnat]').click();   /* from a tap: straight to the phone's camera, in the same tap */
  }
  function camChips() { if (!CAM) return; var r = rec(CAM.pi); if (!r) return; var places = placesOf(r.d), el = CAM.el;
    el.querySelector('.t-camchips').innerHTML = [''].concat(places).map(function (p) { return '<button type="button" class="t-camchip' + (p === CAM.pl ? ' on' : '') + (p ? '' : ' t-camnone') + '" data-campl="' + esc(p) + '">' + esc(p || k('ui.tb-ph-nopl', 'No place')) + '</button>'; }).join('') + (can('insp', r) && !CAM.addPl ? '<button type="button" class="t-camchip t-camplus" data-camplus>' + esc(k('ui.tb-pl-new', '+ New place …')) + '</button>' : '');
    var ar = el.querySelector('.t-camaddrow'); ar.hidden = !CAM.addPl; if (CAM.addPl && !ar.querySelector('[data-camnew]')) ar.innerHTML = '<input class="t-camnew" data-camnew maxlength="60" enterkeyhint="done" placeholder="' + esc(k('ui.tb-ph-plph', 'e.g. Oppgang C')) + '"><button type="button" class="t-btn sm" data-camaddok>' + esc(k('ui.add', 'Add')) + '</button><button type="button" class="t-btn ghost sm" data-camaddx>' + esc(k('ui.cancel', 'Cancel')) + '</button>'; else if (!CAM.addPl) ar.innerHTML = '';
    el.querySelector('.t-camlast').hidden = !CAM.n; el.querySelector('.t-camcnt').textContent = !CAM.n ? '' : CAM.pl ? k('ui.tb-ph-lastat', '{n} taken · the last one in {p}', { n: CAM.n, p: CAM.pl }) : k('ui.tb-ph-lastno', '{n} taken · the last one without a place', { n: CAM.n });
    el.querySelector('.t-camgo span').textContent = CAM.n ? k('ui.tb-ph-next', 'Take next') : k('ui.tb-ph-shoot', 'Take photo');
    var ni = el.querySelector('[data-camnew]'); if (ni && document.activeElement !== ni) ni.focus();
    var on = el.querySelector('.t-camchip.on'), row = el.querySelector('.t-camchips'); if (on && row) { var l = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; if (row.scrollTo) row.scrollTo({ left: Math.max(0, l), behavior: CAM.scrolled ? 'smooth' : 'auto' }); else row.scrollLeft = l; CAM.scrolled = 1; } }
  function camPlace(v) {   /* the chosen place goes on the last photo(s) too – tagging after the shot */
    if (!CAM) return; CAM.pl = v; IS.camPl = v; var r = rec(CAM.pi), g = r ? gOf(r) : '';
    CAM.last.forEach(function (id) { var x = H.recs()[id]; if (x && !x.del && x.d && x.d.pl !== v && !x.d.to) H.put('iph', id, Object.assign({}, x.d, { pl: v }), g); }); camChips();
  }
  function camAddPl(val) { if (!CAM) return; var v = String(val || '').trim().slice(0, 60); CAM.addPl = false; if (!v) { camChips(); return; } var pi = CAM.pi; patch(pi, function (d) { d.pl = Array.isArray(d.pl) ? d.pl : []; if (d.pl.indexOf(v) < 0) d.pl.push(v); }).then(camChips); camPlace(v); }
  function camClose(quiet) { if (!CAM) return; var c = CAM; CAM = null; document.documentElement.classList.remove('t-camon'); if (c.th) URL.revokeObjectURL(c.th); c.el.remove(); if (c.bg) c.bg.remove(); if (c.n && !quiet) { H.toast(k('ui.tb-ph-added', '{n} photos added to the pile', { n: c.n })); } H.draw(); }
  document.addEventListener('click', function (e) {
    if (!CAM) return; var b = e.target.closest('button'); if (!b || !CAM.el.contains(b)) return;
    if (b.hasAttribute('data-camdone')) camClose();
    else if (b.dataset.campl != null) camPlace(b.dataset.campl);
    else if (b.hasAttribute('data-camplus')) { CAM.addPl = true; camChips(); }
    else if (b.hasAttribute('data-camaddok')) { var ni = CAM.el.querySelector('[data-camnew]'); camAddPl(ni ? ni.value : ''); }
    else if (b.hasAttribute('data-camaddx')) { CAM.addPl = false; camChips(); }
  });
  document.addEventListener('keydown', function (e) {
    if (!CAM) return; var t = e.target;
    if (t && t.hasAttribute && t.hasAttribute('data-camnew') && e.key === 'Enter') { e.preventDefault(); camAddPl(t.value); return; }
    if (e.key === 'Escape') camClose();
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.hasAttribute) return;
    if (t.hasAttribute('data-camnat') && CAM) { var cm = CAM, fl = [].slice.call(t.files || []); t.value = ''; if (!fl || !fl.length) return; cm.el.classList.add('t-cambusy');
      addFiles(cm.pi, fl, cm.pl, true).then(function (got) { cm.el.classList.remove('t-cambusy'); if (CAM !== cm || !got.length) return; cm.n += got.length; cm.last = got.map(function (x) { return x.id; });
        if (cm.th) URL.revokeObjectURL(cm.th); cm.th = URL.createObjectURL(got[got.length - 1].b); var th = cm.el.querySelector('.t-camth'); th.style.backgroundImage = 'url(' + cm.th + ')'; camChips(); }); return; }
    if (t.dataset && t.dataset.iphup) { addFiles(t.dataset.iphup, t.files, ''); t.value = ''; return; }
    if (t.dataset && t.dataset.iphflt != null && IS.ps) { IS.ps.flt = t.dataset.iphflt; IS.ps.sel = {}; phRedraw(); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t || !t.hasAttribute || !IS.ps) return;
    if (t.hasAttribute('data-iphq')) { IS.ps.q = t.value; phRedraw('parts'); }
    else if (t.hasAttribute('data-iphnq')) { IS.ps.nq = t.value; phRedraw('hits'); }
  });
  document.addEventListener('click', function (e) {
    var zv = e.target.closest && e.target.closest('[data-iphview]'); if (zv) { e.preventDefault(); e.stopPropagation(); phView(zv.dataset.iphview); return; }
    var dla = e.target.closest && e.target.closest('[data-iphdlall]'); if (dla) { phZip(dla.dataset.iphdlall); return; }
    var b = e.target.closest && e.target.closest('[data-iphsort],[data-iphcam],[data-iphsel],[data-iphto],[data-iphadd],[data-iphaddx],[data-iphnew],[data-iphdel],[data-iphdl],[data-iphtab],[data-iphall]'); if (!b || !H) return;
    if (b.dataset.iphsort) { var q = b.dataset.iphsort.split(':'); phOpen(q[0], q[1]); return; }
    if (b.dataset.iphcam) { camOpen(b.dataset.iphcam, true); return; }
    if (b.dataset.iphtab) { var tq = b.dataset.iphtab.split(':'), on = tq[1] === '1'; H.closeSheet(); patch(tq[0], function (d) { if (d.lk && d.lk.at) return false; if (on) d.phtab = 1; else delete d.phtab; }).then(function () { IS.tab = on ? 'i' : 'p'; IS.part = null; H.draw(); window.scrollTo(0, 0); if (on) H.toast(k('ui.tb-ph-tabon', 'Photos is now a tab of its own in this inspection')); else H.undo(k('ui.tb-ph-taboff', 'The tab is closed – the photos are behind “All photos”'), function () { patch(tq[0], function (d) { d.phtab = 1; }).then(function () { IS.tab = 'i'; H.draw(); }); }); }); return; }
    if (!IS.ps) return;
    if (b.dataset.iphsel) { var id = b.dataset.iphsel; IS.ps.sel[id] = !IS.ps.sel[id]; b.classList.toggle('on', IS.ps.sel[id]); b.setAttribute('aria-pressed', String(!!IS.ps.sel[id])); var ck = b.querySelector('.t-phck'); if (ck) ck.textContent = IS.ps.sel[id] ? '✓' : ''; phRedraw('where'); return; }
    if (b.dataset.iphto != null) { phMove(b.dataset.iphto); return; }
    if (b.hasAttribute('data-iphadd')) { IS.ps.add = true; phRedraw('where'); var ni = document.querySelector('[data-iphnq]'); if (ni) ni.focus(); return; }
    if (b.hasAttribute('data-iphaddx')) { IS.ps.add = false; IS.ps.nq = ''; phRedraw('where'); return; }
    if (b.dataset.iphnew) { phMove(b.dataset.iphnew); return; }
    if (b.hasAttribute('data-iphdel')) { phDel(); return; }
    if (b.dataset.iphdl) { phZip(b.dataset.iphdl, phSel().map(function (p) { return p.id; })); return; }
  });
  /* ---------- the forms (sheets, so a redraw never takes what you are typing) ---------- */
  function sel(name, list, cur, first) { return '<select name="' + name + '">' + (first != null ? '<option value="">' + esc(first) + '</option>' : '') + list.map(function (q) { return '<option value="' + esc(q[0]) + '"' + (String(q[0]) === String(cur == null ? '' : cur) ? ' selected' : '') + '>' + esc(q[1]) + '</option>'; }).join('') + '</select>'; }
  function inp(name, label, v, o) { o = o || {}; return '<label class="t-lbl">' + esc(label) + (o.area ? '<textarea name="' + name + '" rows="' + (o.rows || 3) + '" maxlength="4000"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + esc(v || '') + '</textarea>' : '<input name="' + name + '"' + (o.type ? ' type="' + o.type + '"' : '') + (o.num ? ' inputmode="decimal"' : '') + (o.list ? ' list="' + o.list + '"' : '') + ' maxlength="200" value="' + esc(v || '') + '"' + (o.req ? ' required' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>') + '</label>'; }
  function editSheet(id, preBld) {
    var r = id ? rec(id) : null, d = r ? r.d : { no: nextNo(), date: today(), level: '1' };
    var pick = H.projects(), pdis = r && r.d.pid;
    var wx = WX(); if (d.weather && !wx.some(function (q) { return q[0] === d.weather; })) wx.push([d.weather, d.weather]);
    H.sheet('<h2>' + esc(r ? k('ui.ti-edit-h', 'Edit the inspection') : k('ui.ti-new', 'New inspection')) + '</h2><form class="t-form t-iform" data-iform="' + esc(id || '') + '">' +
      (H.bldPick ? '<label class="t-lbl">' + esc(k('ui.ti-bld', 'Building')) + '<span class="t-bkfield"><input name="name" maxlength="200" required autocomplete="off" data-ibk value="' + esc(d.name || '') + '" placeholder="' + esc(k('ui.ti-bld-pick', 'Search the building register – address, building number, property …')) + '"></span><input type="hidden" name="bld" value="' + esc(d.bld || '') + '"><span class="t-bknote" data-ibknote>' + bkNote(d.bld) + '</span></label>'
        : inp('name', k('ui.ti-bld', 'Building'), d.name, { req: 1, ph: k('ui.ti-bld-ph', 'Building or property, e.g. Storgata 12') })) +
      '<label class="t-lbl">' + esc(k('ui.ti-proj', 'Project (optional)')) + '<select name="pid"' + (pdis ? ' disabled' : '') + '><option value="">' + esc(k('ui.ti-noproj', 'No project – the whole team')) + '</option>' + pick.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === d.pid ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select>' + (pdis ? '<small>' + esc(k('ui.ti-projfix', 'Who sees it follows this project.')) + '</small>' : '<small>' + esc(k('ui.tb-projhelp', 'With a project, only those with access to it see the inspection – and its building and property numbers are filled in.')) + '</small>') + '</label>' +
      '<p class="t-h">' + esc(k('ui.fdv-the-building', 'The building')) + '</p><div class="t-igrid">' +
      inp('bid', k('ui.tb-bid', 'Building number'), d.bid, { num: 1, list: 'ibldList' }) + bldList() + inp('bname', k('ui.tb-bname', 'Building name'), d.bname) + inp('eid', k('ui.tb-eid', 'Property number'), d.eid) + inp('ename', k('ui.tb-ename', 'Property name'), d.ename) +
      inp('gnr', k('ui.fdv-gnr', 'Gnr/bnr'), d.gnr) + inp('address', k('ui.address', 'Address'), d.address) +
      '<label class="t-lbl">' + esc(k('ui.fdv-btype', 'Type of building')) + sel('btype', btOpts(d.btype || ''), d.btype || '') + '</label>' + inp('built', k('ui.fdv-built', 'Year built'), d.built, { num: 1 }) + inp('renov', k('ui.fdv-renov', 'Last renovated'), d.renov) +
      inp('bta', k('ui.tb-bta', 'Gross area (BTA)'), d.bta, { num: 1 }) + inp('area', k('ui.fdv-area', 'Usable area (BRA)'), d.area, { num: 1 }) + inp('floors', k('ui.fdv-floors', 'Floors'), d.floors) +
      inp('structure', k('ui.tb-structure2', 'Load-bearing structure – type and year'), d.structure, { ph: k('ui.tb-ph-structure', 'e.g. Brick, 1925') }) + inp('found', k('ui.tb-found2', 'Foundation – type and year'), d.found, { ph: k('ui.tb-ph-found', 'e.g. Concrete on rock, 1925') }) + inp('roofc', k('ui.tb-roofc2', 'Roof covering – type and year'), d.roofc, { ph: k('ui.tb-ph-roofc', 'e.g. Slate, replaced 2010') }) + inp('heat', k('ui.tb-heat2', 'Heating and ventilation – type and year'), d.heat, { ph: k('ui.tb-ph-heat', 'e.g. District heating, natural ventilation, 2003') }) + inp('owner', k('ui.fdv-owner', 'Owner'), d.owner) + '</div>' +
      '<p class="t-h">' + esc(k('ui.fdv-the-inspection', 'The inspection')) + '</p><div class="t-igrid">' +
      inp('no', k('ui.fdv-no', 'Report no.'), d.no) + inp('date', k('ui.tb-pdate', 'Planned date'), d.date, { type: 'date', req: 1 }) + inp('client', k('ui.client', 'Client'), d.client) + inp('co', k('ui.tb-co', 'Company (carried out by)'), r ? d.co : (d.co || coLast()), { ph: H.teamName() }) +
      '<label class="t-lbl">' + esc(k('ui.survey-level', 'Survey level (NS 3424)')) + sel('level', [['1', levelName(1)], ['2', levelName(2)], ['3', levelName(3)]], d.level || '1') + '</label>' +
      inp('present', k('ui.fdv-present', 'Present'), d.present) + '<label class="t-lbl">' + esc(k('ui.fdv-weather', 'Weather')) + sel('weather', wx, d.weather || '') + '</label></div>' +
      inp('bnotes', k('ui.fdv-bnotes', 'About the building'), d.bnotes, { area: 1, rows: 2 }) + inp('purpose', k('ui.fdv-purpose', 'Purpose and scope'), d.purpose, { area: 1, rows: 2, ph: k('ui.tb-purpose-ph', 'The common areas of the building …') }) + inp('limits', k('ui.fdv-limits', 'Not examined'), d.limits, { area: 1, rows: 2 }) + inp('notes', k('ui.notes', 'Notes'), d.notes, { area: 1, rows: 2 }) +
      (!r && H.regParts ? '<label class="t-switch"><span><b>' + esc(k('ui.ti-freg', 'Start from the component register')) + '</b><small>' + esc(k('ui.ti-freg-s', 'The building’s components with last time’s condition and open deviations – you check and correct')) + '</small></span><input type="checkbox" name="freg" checked></label>' : '') +   /* FDVU E (2026-12-04) */
      '<div class="t-irow"><button class="t-btn ghost" type="button" data-act="close">' + esc(k('ui.cancel', 'Cancel')) + '</button><button class="t-btn" type="submit">' + esc(k('ui.save', 'Save')) + '</button></div></form>', 't-isheet');
    if (preBld) { var f0 = document.querySelector('form[data-iform=""]'); if (f0) bkFill(f0, preBld); }
  }
  /* the building from the register (JP 2026-12-03 13:31, preview approved): the Building field searches the register; a choice fills in the building's fields
     (green), puts its projects first and keeps the link (d.bld); a name that isn't there can be added to the register when you save */
  function bkNote(id) { var r = id && (H.recs() || {})[id]; if (r && !r.del && r.d) return esc(k('ui.ti-bk-from', 'From the building register: {b}', { b: (r.d.bn || '') + (r.d.bid ? ' · ' + r.d.bid : '') })) + ' · <button type="button" class="t-inlink" data-ibkoff>' + esc(k('ui.ti-bk-off', 'Not this one')) + '</button>'; return bldRecs().length ? esc(k('ui.ti-bk-help', 'Pick it from the register and the rest is filled in.')) : ''; }
  function bkFill(f, id) { var r = (H.recs() || {})[id]; if (!r || !r.d) return; var d = r.d, n = 0;
    f.bld.value = id; f.removeAttribute('data-newbld'); f.name.value = d.adr || d.en || d.bn || f.name.value;   /* what was typed to search becomes the building's address */
    [['bid', d.bid], ['bname', d.bn], ['eid', d.eid], ['ename', d.en], ['gnr', d.gb], ['address', d.adr], ['built', d.year], ['bta', d.bta || ''], ['area', d.bra || '']].forEach(function (q) { var el = f[q[0]]; if (!el || q[1] == null || q[1] === '') return; el.value = q[1]; el.classList.remove('t-bkfill'); setTimeout(function () { el.classList.add('t-bkfill'); }, 30 * n++); });
    var bt = d.ns || d.type; if (bt && f.btype) { if (![].some.call(f.btype.options, function (o) { return o.value === bt; })) f.btype.insertAdjacentHTML('beforeend', '<option value="' + esc(bt) + '">' + esc(d.ns ? btName(d.ns) : bt) + '</option>'); f.btype.value = bt; f.btype.classList.add('t-bkfill'); }   /* the register's NS 3457-3 code */
    var ps = f.pid; if (ps && !ps.disabled && d.bid) { var mine = H.projects().filter(function (p) { return String(p.bid || '') === String(d.bid) || String(p.bx || '').split(/\s*,\s*/).indexOf(String(d.bid)) >= 0; }); if (mine.length) { var cur = ps.value, rest = H.projects().filter(function (p) { return mine.indexOf(p) < 0; }), opt = function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>'; };
      ps.innerHTML = '<option value="">' + esc(k('ui.ti-noproj', 'No project – the whole team')) + '</option><optgroup label="' + esc(k('ui.ti-bk-projs', 'The building’s projects')) + '">' + mine.map(opt).join('') + '</optgroup>' + (rest.length ? '<optgroup label="' + esc(k('ui.ti-bk-other', 'Other projects')) + '">' + rest.map(opt).join('') + '</optgroup>' : ''); ps.value = cur; } }
    var no = f.querySelector('[data-ibknote]'); if (no) no.innerHTML = bkNote(id); }
  document.addEventListener('focusin', function (e) { var t = e.target; if (!t || !t.matches || !t.matches('input[data-ibk]') || !H || !H.bldPick) return; var f = t.form; if (f.bld.value) return;
    H.bldPick(t.parentNode, { input: t, allowNew: true, onPick: function (id) { bkFill(f, id); }, onNewName: function (q) { var old = function () { f.name.value = q; f.bld.value = ''; f.setAttribute('data-newbld', '1'); var no = f.querySelector('[data-ibknote]'); if (no) no.textContent = k('ui.ti-bk-new', 'A new building – fill in what you know. Save adds it to the building register.'); };
      if (H.bldOver) H.bldOver({ bn: q, adr: q }, function (id) { if (id) { bkFill(f, id); t.__auto = 1; } else old(); }); else old(); } }); });
  document.addEventListener('input', function (e) { var t = e.target; if (t && t.matches && t.matches('input[data-ibk]')) t.__auto = 0; });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-ibkoff]'); if (!b) return; var f = b.closest('form'); f.bld.value = ''; [].forEach.call(f.querySelectorAll('.t-bkfill'), function (x) { x.classList.remove('t-bkfill'); }); var no = f.querySelector('[data-ibknote]'); if (no) no.innerHTML = bkNote(''); f.name.focus(); });
  var FK = ['name', 'no', 'date', 'address', 'client', 'level', 'present', 'weather', 'btype', 'built', 'renov', 'bta', 'area', 'floors', 'structure', 'found', 'roofc', 'heat', 'gnr', 'owner', 'bnotes', 'purpose', 'limits', 'docs', 'notes', 'bid', 'bname', 'eid', 'ename', 'co', 'bld'];
  /* the same building twice (JP 17:38): a new inspection with the name, address or building number of another one is asked first */
  function normN(v) { return String(v || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function sameIns(d, except) { return H.list('insp').filter(function (x) { return x.id !== except && x.d && x.d.v === 2 && !x.del && ((normN(x.d.name) && normN(x.d.name) === normN(d.name)) || (normN(d.address) && normN(x.d.address) === normN(d.address)) || (normN(d.bid) && normN(x.d.bid) === normN(d.bid))); })[0]; }
  function askTwin(d) { var o = sameIns(d, ''); if (!o || !window.Ask) return Promise.resolve(true);
    return window.Ask.confirm(k('ui.tb-twin-q', 'There is already an inspection of this building: “{n}” ({no}, {d}). Make a new one anyway?', { n: o.d.name, no: o.d.no || '–', d: o.d.date ? fmt(o.d.date) : '–' }), { ok: k('ui.tb-twin-new', 'Make a new one'), cancel: k('ui.tb-twin-open', 'Open the one there is'), dismiss: null })
      .then(function (yes) { if (yes === false) { H.closeSheet(); location.hash = '#in=' + o.id; } return yes === true; }); }
  function saveEdit(f) {
    var id = f.dataset.iform, r = id ? rec(id) : null, d = Object.assign({}, r ? r.d : { v: 2, by: H.me().email, revs: [], st: '' });
    if (r && locked(r)) return;
    FK.forEach(function (x) { if (f[x]) d[x] = String(f[x].value || '').trim().slice(0, /notes|purpose|limits|docs/.test(x) ? 4000 : 200); });
    if (!d.name) return; if (!r || !r.d.pid) d.pid = f.pid ? f.pid.value : '';
    try { localStorage.setItem('team.inspCo', d.co || ''); } catch (e) {}
    var nid = id || uid('in'), g = d.pid ? H.gOfPid(d.pid) : '';
    if (!H.canG('insp', g)) { H.toast(k('ui.ti-noacc', 'Your role does not allow this.')); return; }
    if (!d.bld && d.bid) { var kn = bldRecs().filter(function (x) { return String(x.d.bid) === String(d.bid); })[0]; if (kn) d.bld = kn.id; }   /* a known building number links it */
    (id ? Promise.resolve(true) : askTwin(d)).then(function (go) { if (!go) return; H.busy(f, true);
    return (f.getAttribute('data-newbld') && !d.bld && H.bldAdd ? H.bldAdd({ bid: d.bid, bn: d.bname || d.name, eid: d.eid, en: d.ename, adr: d.address || d.name, gb: d.gnr, bta: d.bta, bra: d.area, ns: /^\d{3}$/.test(d.btype || '') ? d.btype : '', type: /^\d{3}$/.test(d.btype || '') ? (H.btName ? H.btName(d.btype) : '') : '', year: d.built }).then(function (bid) { if (bid) d.bld = bid; }) : Promise.resolve()).then(function () { return !id && f.freg && f.freg.checked && d.bld && H.regParts && !(d.parts || []).length ? H.regParts(d.bld).then(function (ps) { if (ps && ps.length) { d.parts = ps; d.fromreg = ps.length; } }, function () {}) : 0; }).then(function () { return H.put('insp', nid, d, g); }).then(function (ok) { if (!ok) { H.busy(f, false); return; } H.closeSheet(); if (!id) { IS.tab = 'b'; location.hash = '#in=' + nid; } else H.draw(); }); });
  }
  /* the team's building register (Settings → Bygg, 2026-12-03): the building number offers the buildings there, and a known number fills in the rest (only empty fields) */
  function bldRecs() { var R = H.recs() || {}; return Object.keys(R).map(function (id) { return R[id]; }).filter(function (r) { return r && r.k === 'bld' && !r.del && r.d && r.d.bid; }); }
  function bldList() { var L = bldRecs(); return L.length ? '<datalist id="ibldList">' + L.map(function (r) { return '<option value="' + esc(r.d.bid) + '">' + esc((r.d.bn || '') + (r.d.en ? ' – ' + r.d.en : '')) + '</option>'; }).join('') + '</datalist>' : ''; }
  document.addEventListener('change', function (e) { var t = e.target; if (!t || t.name !== 'bid' || !t.form || !t.form.querySelector('[name=bname]')) return; var r = bldRecs().filter(function (x) { return String(x.d.bid) === t.value.trim(); })[0]; if (!r) return; var f = t.form;
    [['bname', r.d.bn], ['eid', r.d.eid], ['ename', r.d.en]].forEach(function (q) { if (q[1] && f[q[0]] && !String(f[q[0]].value || '').trim()) f[q[0]].value = q[1]; }); });
  /* a project chosen in the form fills in its building and property numbers (only the empty fields) */
  function fromProject(f) {
    var p = H.projects().filter(function (x) { return x.id === f.pid.value; })[0]; if (!p) return;
    [['bid', p.bid], ['bname', p.bname], ['eid', p.eid], ['ename', p.ename], ['no', ''], ['name', p.bname || p.name]].forEach(function (q) { if (q[1] && f[q[0]] && !String(f[q[0]].value || '').trim()) f[q[0]].value = q[1]; });
  }
  /* saving a befaring's own fields (status, lock, cover, documents) – the record as it is now plus the change */
  function patch(id, fn) { var r = rec(id); if (!r) return Promise.resolve(false); var d = JSON.parse(JSON.stringify(r.d)); if (fn(d) === false) return Promise.resolve(false); if (!d.st && d.ps && Object.keys(d.ps).some(function (c) { return d.ps[c] && d.ps[c].st; })) d.st = 'go';   /* the first checked part sets it In progress (live audit 2026-12-02) */ return H.put('insp', id, d, gOf(r)).then(function (ok) { H.draw(); return ok; }); }
  function setCover(id, file) {
    var r = rec(id); if (!r || locked(r) || !can('insp', r)) return; var g = gOf(r);
    shrink(file).then(function (b) {
      var ph = uid('ph'); PHP[ph] = Promise.resolve(b);
      return H.send(b, g).then(function (c) { return patch(id, function (d) { d.cv = { ph: ph, pf: { fid: c.fid, n: c.n, e: c.e }, y: 50 }; }); },
        function () { return qGet().then(function (q) { return qSet(q.concat([{ ph: ph, ci: id, g: g, b: b }])); }).then(function () { return patch(id, function (d) { d.cv = { ph: ph, pf: null, pq: 1, y: 50 }; }); }); });
    }, function () { H.toast(k('ui.ti-phbad', 'That photo could not be read.')); });
  }
  function coverFrom(id) {
    var r = rec(id); if (!r) return; var pics = finds(id).filter(function (x) { return x.photo; });
    H.sheet('<h2>' + esc(k('ui.tb-cover-from-h', 'A photo from the inspection')) + '</h2><div class="t-icovpick">' + pics.map(function (x) { return '<button type="button" data-icovuse="' + esc(id) + ':' + esc(x.id) + '"><img data-iph="' + esc(x.photo) + '" alt=""><small>' + esc(x.code ? nsLabel(x.code) : x.text || '') + '</small></button>'; }).join('') + '</div>', 't-isheet');
    fill(document.querySelector('.t-sheet'));
  }
  function docsUp(id, files) {
    var r = rec(id); if (!r || locked(r)) return; var g = gOf(r), list = [].slice.call(files || []).slice(0, 40);
    if (!list.length) return; if (!navigator.onLine) { H.toast(k('ui.tb-docs-off', 'Documents need signal – try again when you are online.')); return; }
    H.toast(k('ui.tb-docs-sending', 'Sending {n} …', { n: list.length }));
    list.reduce(function (p, fl) { return p.then(function (acc) { return H.send(fl, g).then(function (c) { acc.push({ id: uid('dl'), n: String(fl.name).slice(0, 200), k: dkGuess(fl.name), ok: false, pf: { fid: c.fid, n: c.n, e: c.e }, ty: fl.type || '', sz: fl.size || 0 }); return acc; }, function () { return acc; }); }); }, Promise.resolve([])).then(function (add) {
      if (!add.length) { H.toast(k('ui.tb-docs-fail', 'The files could not be sent.')); return; }
      patch(id, function (d) { d.dl = docsOf(d).concat(add); });
    });
  }
  function docsList(id, file) {
    var r = rec(id); if (!r || locked(r)) return; var X = window.DocCtl || {};
    var isX = /\.xls[xm]$/i.test(file.name);
    (isX && X.readBook ? file.arrayBuffer().then(X.readBook) : file.text().then(function (t) { return [{ rows: t.replace(/^﻿/, '').split(/\r?\n/).map(function (l) { return l.split(/[;\t]/); }) }]; })).then(function (sheets) {
      var seen = {}, out = [];
      docsOf(r.d).forEach(function (x) { seen[x.n.toLowerCase()] = 1; });
      (sheets[0] ? sheets[0].rows : []).forEach(function (row, i) { var c = (row || []).map(function (v) { return String(v || '').trim(); }).filter(function (v) { return v && !/^\d+([.,]\d+)?$/.test(v); })[0]; if (!c || (i === 0 && /^(dokument|navn|tittel|name|title|document)/i.test(c))) return; var key = c.toLowerCase(); if (seen[key]) return; seen[key] = 1; out.push({ id: uid('dl'), n: c.slice(0, 200), k: dkGuess(c), ok: false }); });
      if (!out.length) { H.toast(k('ui.tb-docs-none', 'No document names found in that file – one name per row.')); return; }
      patch(id, function (d) { d.dl = docsOf(d).concat(out.slice(0, 300)); }).then(function () { H.toast(k('ui.tb-docs-added', '{n} documents added', { n: Math.min(out.length, 300) })); });
    }, function () { H.toast(k('ui.tb-docs-bad', 'That file could not be read.')); });
  }
  function conSheet(id) {
    var r = rec(id); if (!r) return;
    var sg = conSuggest(r); H.sheet('<h2>' + esc(k('ui.fdv-conclusion', 'Conclusion')) + '</h2><form class="t-form t-ifform" data-icon="' + esc(id) + '">' + inp('conclusion', k('ui.ti-con-l', 'Your overall assessment – the state of the building and what matters most'), r.d.conclusion || '', { area: 1, rows: 8 }) + (sg ? '<div class="t-isugg"><p class="fdv-h">' + esc(k('ui.tb-cs-h', 'Suggestion from the findings')) + '</p><p>' + esc(sg) + '</p><button type="button" class="t-btn ghost sm" data-iconuse>' + esc(k('ui.tb-cs-use', 'Use the suggestion')) + '</button></div>' : '') + '<div class="t-irow"><button class="t-btn ghost" type="button" data-act="close">' + esc(k('ui.cancel', 'Cancel')) + '</button><button class="t-btn" type="submit">' + esc(k('ui.save', 'Save')) + '</button></div></form>', 't-isheet');
  }
  var TGL = function () { return [['3', 'TG 3 – ' + tgName('3')], ['2', 'TG 2 – ' + tgName('2')], ['1', 'TG 1 – ' + tgName('1')], ['0', 'TG 0 – ' + tgName('0')], ['iu', 'TG IU – ' + tgName('iu')]]; };
  /* the finding: dropdowns for most of it (JP 16:55), several photos (JP 17:53), cost without VAT */
  /* tiltak on a condition – as many as needed, each with its kind, text, cost and priority (JP 2026-12-02) */
  function ttRow(q, sugL) { return '<div class="t-itr"><label class="t-lbl">' + esc(k('ui.tb-at', 'Kind of action')) + sel('atp', ACTT(), q.typ, k('ui.ti-notset', '– Not set –')) + '</label><label class="t-lbl t-itra">' + esc(k('ui.tb-tt0', 'Tiltak')) + '<input name="action" maxlength="400" value="' + esc(q.a || '') + '" placeholder="' + esc(k('ui.tb-tt-ph', 'What should be done')) + '"></label>' +
    '<label class="t-lbl">' + esc(k('ui.tb-cost', 'Cost (kr, excl. VAT)')) + '<input name="cost" inputmode="numeric" maxlength="12" value="' + esc(+q.c ? nf.format(+q.c) : '') + '"></label><label class="t-lbl">' + esc(k('ui.tb-pri', 'Priority')) + '<select name="pri"><option value="">' + esc(sugL) + '</option>' + PRI.map(function (p) { return '<option value="' + p + '"' + (q.p === p ? ' selected' : '') + '>' + esc(priName(p)) + '</option>'; }).join('') + '</select></label>' +
    '<button type="button" class="icon-btn sm t-itrm" data-itrm aria-label="' + esc(k('ui.tb-tt-rm', 'Remove tiltak')) + '"><i class="bi bi-x-lg"></i></button></div>'; }
  function ttBox(x, sug) { var sugL = k('ui.tb-auto', 'Auto') + (sug ? ' – ' + priName(sug) : ''), tt = tiltak(x); if (!tt.length) tt = [{}];
    return '<div class="t-itbox" data-isug="' + esc(sugL) + '"><div class="t-itbh"><b>' + esc(k('ui.tb-tts', 'Tiltak')) + '</b><button type="button" class="t-btn ghost sm" data-itadd><i class="bi bi-plus-lg"></i> ' + esc(k('ui.tb-tt-add', 'Add tiltak')) + '</button></div><div class="t-itrows">' + tt.map(function (q) { return ttRow(q, sugL); }).join('') + '</div><small>' + esc(k('ui.tb-tt-s', 'Without a priority it is suggested from TG × KG.')) + '</small></div>'; }
  function findSheet(pi, fid, code) {
    var r = rec(pi); if (!r || locked(r)) return; var f = finds(pi), x = fid ? f.filter(function (y) { return y.id === fid; })[0] || {} : { code: code || '', tg: '' };
    var parts = partsOf(r, f), c = String(x.code || code || ''), p = parts.filter(function (q) { return q.c === c; })[0], d = r.d;
    if (!fid && p && p.last && p.last.tg !== '' && p.last.tg != null) { x.tg = String(p.last.tg); if (p.last.kg !== '' && p.last.kg != null) x.kg = String(p.last.kg); if (p.last.kt) x.kt = p.last.kt; }
    if (!fid && x.tg === '') x.tg = '2';
    var pl = placesOf(d), curPl = x.pl || ''; if (curPl && pl.indexOf(curPl) < 0) pl = [curPl].concat(pl);
    var sug = priSug(x), tags = {}; H.list('inf').forEach(function (q) { (q.d.tags || []).forEach(function (t) { tags[t] = 1; }); });
    var ph = photosOf(x);
    H.sheet('<h2>' + esc((fid ? k('ui.edit-finding', 'Edit finding') : k('ui.add-finding', 'Add finding')) + ' · ' + (p && p.src === 'x' ? anOf(p) : fid ? seqOf(x) : seqOf({ code: c, seq: nextSeq(f, c) }))) + '</h2><p class="t-small">' + esc(c ? c + ' ' + partName(c, d) : k('ui.ns-no-code', '– No code –')) + '</p><form class="t-form t-ifform" data-ifform="' + esc(pi) + '" data-fid="' + esc(fid || '') + '" data-code="' + esc(c) + '">' +
      '<div class="t-igrid"><label class="t-lbl">' + esc(k('ui.ti-tg', 'Condition grade (TG)')) + sel('tg', TGL(), x.tg) + '</label>' +
      '<label class="t-lbl">' + esc(k('ui.ti-kg', 'Consequence grade (KG)')) + sel('kg', [['3', kgName(3)], ['2', kgName(2)], ['1', kgName(1)], ['0', kgName(0)]], x.kg, k('ui.ti-notset', '– Not set –')) + '</label>' +
      '<label class="t-lbl">' + esc(k('ui.tb-kt', 'Consequence type')) + sel('kt', KTL().concat(x.kt === 'use' ? [['use', ktName('use')]] : []), x.kt, k('ui.ti-notset', '– Not set –')) + '</label>' +
      '<label class="t-lbl">' + esc(k('ui.tb-where', 'Where')) + '<select name="pl"><option value="">' + esc(k('ui.ti-notset', '– Not set –')) + '</option>' + pl.map(function (q) { return '<option' + (q === curPl ? ' selected' : '') + '>' + esc(q) + '</option>'; }).join('') + (H.canG('inspns', gOf(r)) ? '<option value="__new">' + esc(k('ui.tb-pl-new', '+ New place …')) + '</option>' : '') + '</select><input name="plnew" maxlength="60" placeholder="' + esc(k('ui.tb-pl-new-ph', 'The new place, e.g. Oppgang C')) + '" hidden></label>' +
      inp('fl', k('ui.tb-floor', 'Floor'), x.fl, { ph: k('ui.tb-floor-ph', 'e.g. 3rd floor') }) + '<label class="t-lbl">' + esc(k('ui.tb-fdate', 'Date seen')) + '<input type="date" name="dt" max="' + today() + '" value="' + esc(fdate(x) || today()) + '"></label></div>' +
      inp('text', k('ui.ti-seen', 'What was seen'), x.text, { area: 1, rows: 3 }) +
      '<label class="t-lbl">' + esc(k('ui.tb-causeq', 'What is the cause?')) + '<select name="cz"><option value="">' + esc(k('ui.tb-nocause', 'No known cause')) + '</option>' + causeOpts(d, parts, c, x.cz || '') + '</select><small>' + esc(k('ui.tb-cause-s', 'Damage from another part is fixed after that part – a finding there is made if it has none.')) + '</small></label>' +
      ttBox(x, sug) +
      '<div class="t-igrid"><label class="t-lbl">' + esc(k('ui.tb-life', 'Remaining life (years)')) + '<span class="t-istep"><button type="button" class="icon-btn sm" data-ilife="-1" aria-label="−">−</button><input name="life" inputmode="numeric" maxlength="3" value="' + esc(x.life === undefined ? '' : x.life) + '" placeholder="' + esc(k('ui.tb-life-ph', 'years')) + '"><button type="button" class="icon-btn sm" data-ilife="1" aria-label="+">+</button></span></label>' +
      '<label class="t-lbl">' + esc(k('ui.tb-ev', 'Repeated maintenance')) + sel('ev', EVL(), x.ev || '') + '</label></div>' +
      '<label class="t-lbl">' + esc(k('ui.tb-tags', 'Tags')) + '<input name="tags" maxlength="200" value="' + esc((x.tags || []).join(', ')) + '" placeholder="' + esc(k('ui.tb-tags-ph', 'Separate with commas, e.g. Våtromsrehab')) + '">' + (Object.keys(tags).length ? '<span class="t-itags">' + Object.keys(tags).filter(function (t) { return (x.tags || []).indexOf(t) < 0; }).sort().slice(0, 20).map(function (t) { return '<button type="button" class="stt stt-na t-itagb" data-itag="' + esc(t) + '">+ ' + esc(t) + '</button>'; }).join('') + '</span>' : '') + '</label>' +
      '<div class="t-lbl t-iphl"><span>' + esc(k('ui.tb-photos', 'Photos')) + '</span>' + (ph.length ? '<span class="t-iphs">' + ph.map(function (q) { return '<span class="t-iphk"><img data-iph="' + esc(q.ph) + '" alt=""><label class="t-iphx"><input type="checkbox" name="rmph" value="' + esc(q.ph) + '"> ' + esc(k('ui.tb-ph-rm', 'Remove')) + '</label></span>'; }).join('') + '</span>' : '') +
      '<span class="t-btns t-iphbtn"><label class="t-btn ghost sm"><i class="bi bi-camera"></i> ' + esc(k('ui.tb-cover-cam', 'Take photo')) + '<input type="file" name="photo" accept="image/*" capture="environment" multiple hidden></label><label class="t-btn ghost sm"><i class="bi bi-images"></i> ' + esc(k('ui.tb-ph-pick', 'Choose photos')) + '<input type="file" name="photo2" accept="image/*" multiple hidden></label></span><small data-iphn></small></div>' +
      '<div class="t-irow"><button class="t-btn ghost" type="button" data-act="close">' + esc(k('ui.cancel', 'Cancel')) + '</button><button class="t-btn" type="submit">' + esc(k('ui.save', 'Save')) + '</button></div></form>', 't-isheet');
    fill(document.querySelector('.t-sheet'));
  }
  function addPhotos(files, g, fi, list) {
    return [].slice.call(files || []).slice(0, 12).reduce(function (pr, file) { return pr.then(function () {
      return shrink(file).then(function (b) { var ph = uid('ph'); PHP[ph] = Promise.resolve(b);
        return H.send(b, g).then(function (c) { list.push({ ph: ph, pf: { fid: c.fid, n: c.n, e: c.e } }); },
          function () { list.push({ ph: ph, pf: null, pq: 1 }); return qGet().then(function (q) { return qSet(q.concat([{ ph: ph, fi: fi, g: g, b: b }])); }); });   /* no signal: the photo waits on this phone */
      }, function () { H.toast(k('ui.ti-phbad', 'That photo could not be read.')); });
    }); }, Promise.resolve());
  }
  function saveFind(f) {
    var pi = f.dataset.ifform, fid = f.dataset.fid, r = rec(pi); if (!r || locked(r)) return;
    var text = f.text.value.trim(); if (!text) { f.text.focus(); f.text.classList.add('t-need'); return; }
    var old = fid ? (H.recs()[fid] || {}).d || {} : {}, g = gOf(r), all = finds(pi), code = f.dataset.code || '';
    var life = parseInt(String(f.life.value || '').replace(/\D/g, ''), 10);
    var tt = [].slice.call(f.querySelectorAll('.t-itr')).map(function (rw) { var cv = numIn(rw.querySelector('[name=cost]').value); return { typ: rw.querySelector('[name=atp]').value, a: rw.querySelector('[name=action]').value.trim().slice(0, 400), c: isFinite(cv) && cv > 0 ? Math.round(cv) : 0, p: rw.querySelector('[name=pri]').value || null }; }).filter(function (q) { return q.a || q.c || q.typ || q.p; }).slice(0, 20);
    var tsum = tt.reduce(function (a, q) { return a + q.c; }, 0), tpri = tt.map(function (q) { return q.p; }).filter(Boolean).sort(function (a, b) { return PRI.indexOf(a) - PRI.indexOf(b); })[0] || null;
    var plv = f.pl.value === '__new' ? String(f.plnew.value || '').trim().slice(0, 60) : f.pl.value;
    var d = Object.assign({}, old, { pi: pi, code: code, seq: fid ? (+old.seq || 0) : nextSeq(all, code), tg: f.tg.value, kg: f.kg.value, kt: f.kt.value, pl: plv, fl: f.fl.value.trim().slice(0, 40), text: text.slice(0, 2000), cz: f.cz.value, tt: tt, pri: tpri, atp: (tt[0] || {}).typ || '', action: tt.map(function (q) { return q.a; }).filter(Boolean).join('; ').slice(0, 600), life: isFinite(life) ? Math.min(life, 200) : '', ev: f.ev.value, cost: tsum || '', tags: f.tags.value.split(',').map(function (t) { return t.trim().slice(0, 40); }).filter(Boolean).slice(0, 12), at: old.at || Date.now(), dt: /^\d{4}-\d{2}-\d{2}$/.test(f.dt.value) ? f.dt.value : today() });
    delete d.when;
    var rm = [].slice.call(f.querySelectorAll('input[name=rmph]:checked')).map(function (i) { return i.value; });
    var keep = photosOf(old).filter(function (q) { return rm.indexOf(q.ph) < 0; }), gone = photosOf(old).filter(function (q) { return rm.indexOf(q.ph) >= 0; });
    delete d.photo; delete d.pf; delete d.pq;
    var id = fid || uid('if'), list = keep.slice();
    H.busy(f, true);
    addPhotos([].slice.call(f.photo.files || []).concat([].slice.call(f.photo2.files || [])), g, id, list).then(function () {
      d.photos = list;
      return H.put('inf', id, d, g);
    }).then(function (ok) {
      H.busy(f, false); if (!ok) return;
      gone.forEach(function (q) { if (q.pf && !coverUses(q.ph)) H.fdel(q.pf); });
      H.closeSheet(); H.draw();   /* the finding shows at once, also without signal */
      var jobs = [];
      if (f.pl.value === '__new' && plv && H.canG('inspns', g)) { var L0 = placesTeam(); if (L0.indexOf(plv) < 0) jobs.push(H.put('cfg', 'cfginspplaces', { l: L0.concat([plv]) }, '')); }
      jobs.push(patch(pi, function (dd) { dd.ps = dd.ps || {}; var o0 = dd.ps[code] || {}; dd.ps[code] = Object.assign({}, o0, { st: 'chg' }, o0.st === 'chg' && o0.dt ? {} : { dt: d.dt, by: (H.me() || {}).email || '' }); if (code) addPart(dd, code);   /* a finding's part is in the list – the counts agree everywhere (live check 2026-12-01) */ if (d.cz) { addPart(dd, d.cz); } if (dd.st === '' || dd.st == null) dd.st = 'go'; }));
      if (d.cz && !finds(pi).some(function (y) { return String(y.code || '') === d.cz; })) jobs.push(H.put('inf', uid('if'), { pi: pi, code: d.cz, seq: 0, tg: lastTg(r, d.cz), kg: '', text: k('ui.tb-mayb', 'Possible cause of damage on {c}. To be checked.', { c: seqOf(d) }), atp: 'exam', photos: [], at: Date.now() }, g));
      return Promise.all(jobs).then(function () { H.draw(); });
    });
  }
  function coverUses(ph) { return H.list('insp').some(function (q) { return q.d && q.d.cv && q.d.cv.ph === ph; }); }
  function lastTg(r, c) { var p = (r.d.parts || []).filter(function (x) { return x.c === c; })[0]; return p && p.last && p.last.tg !== '' && p.last.tg != null ? String(p.last.tg) : '2'; }
  function addPart(d, c, src, extra) { d.parts = Array.isArray(d.parts) ? d.parts : []; var p = d.parts.filter(function (x) { return x.c === c; })[0]; if (!p) { p = Object.assign({ c: c, src: src || 'ns' }, extra || {}); d.parts.push(p); } else if (extra) Object.assign(p, extra); return p; }
  /* "Leads to …" from the cause's side (JP 16:56): the damaged part gets a finding caused by this one (or its free finding is linked) */
  function leadTo(pi, c, target) {
    var r = rec(pi); if (!r || locked(r) || !target || target === c) return; var g = gOf(r), all = finds(pi), jobs = [];
    var free = findsOf(all, target).filter(function (y) { return !y.cz; })[0];
    if (free) { var dv = Object.assign({}, (H.recs()[free.id] || {}).d, { cz: c }); jobs.push(H.put('inf', free.id, dv, g)); }
    else jobs.push(H.put('inf', uid('if'), { pi: pi, code: target, seq: nextSeq(all, target), tg: lastTg(r, target), kg: '', cz: c, text: k('ui.tb-symtext', 'Damage from {c}. Describe the damage.', { c: c + ' ' + partName(c, r.d) }), atp: 'maint', photos: [], at: Date.now() }, g));
    if (!findsOf(all, c).length) jobs.push(H.put('inf', uid('if'), { pi: pi, code: c, seq: 0, tg: lastTg(r, c), kg: '', text: k('ui.tb-causetext', 'Cause of damage on {c}.', { c: target }), atp: 'fix', photos: [], at: Date.now() }, g));
    Promise.all(jobs).then(function () { return patch(pi, function (d) { addPart(d, target); d.ps = d.ps || {}; d.ps[c] = Object.assign({}, d.ps[c] || {}, { st: 'chg' }); d.ps[target] = Object.assign({}, d.ps[target] || {}, { st: (d.ps[target] || {}).st || 'chg' }); }); });
  }
  /* the last condition survey from Excel: one line per NS code (the first row of each code), the other rows under "Last time";
     rows about the flats are left out unless ticked – a befaring covers the common areas only (JP 18:07) */
  var XCOL = { c: /^(anlegg\s*nr\.?|ns(\s*3451)?|kode|bygningsdel\s*(nr|kode)|nr\.?)$/i, n: /^(anleggsnavn|bygningsdel|navn)$/i, tg: /^(tilstandsgrad|tg)$/i, kg: /^(kg|konsekvensgrad)$/i, kt: /^(kt|konsekvenstype)$/i, dt: /dato/i, t: /^(tilstandsbeskr|beskrivelse)/i, a: /^tiltak/i, bno: /^bygg\s*nr/i, bname: /^byggnavn/i, cost: /kostnad|bel[øo]p/i };
  var FLAT = /\bleilighet|\bv[åa]trom|\bbaderom|\bbad(ene|et)?\b|\bkj[øo]kken|\bboligseksjon/i;
  function ktOfX(v) { var c = String(v || '').trim().charAt(0).toUpperCase(); return { S: 'safety', H: 'health', M: 'env', 'Ø': 'cost', O: 'cost', E: 'look', P: 'order', U: 'uu' }[c] || ''; }
  function surveyRows(data, col) {   /* the rows of a survey file with its columns known: one entry per row, the anlegg number worked out */
    var out = [], v = function (row, key) { return col[key] == null ? '' : String(row[col[key]] == null ? '' : row[col[key]]).trim(); };
    data.forEach(function (row) {
      if (!row || !row.length) return; var raw = v(row, 'c'); if (!raw) return;
      var rq = raw.replace(/\s/g, '').split(/[.,]/), c = rq[0].replace(/\D/g, '').slice(0, 6), sx = String(rq[1] || '').replace(/\D/g, '').slice(0, 3); if (!c) return;
      var an = c + '.' + (sx ? ('00' + sx).slice(-3) : '000'); if (sx && +sx > 0) c = c + '.' + ('00' + sx).slice(-3);   /* the import's anlegg number: 360.000 is the part 360, 360.001 a second anlegg of its own */
      var tg = v(row, 'tg').toLowerCase(); tg = /^iu/.test(tg) ? 'iu' : /^[0-3]$/.test(tg) ? tg : '';
      var kg = v(row, 'kg'); kg = /^[0-3]$/.test(kg) ? kg : '';
      var dt = v(row, 'dt'); if (/^\d{5}(\.\d+)?$/.test(dt)) { var dd = new Date(Math.round((+dt - 25569) * 864e5)); dt = isNaN(dd) ? '' : dd.toISOString().slice(0, 10); } else dt = (dt.match(/\d{4}-\d{2}-\d{2}/) || [''])[0] || ((dt.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/) || []).slice(1).reverse().map(function (x) { return ('0' + x).slice(-2); }).join('-').replace(/^0(\d{4})/, '$1'));
      var cost = parseFloat(v(row, 'cost').replace(/\s/g, '').replace(',', '.'));
      var t = v(row, 't');
      out.push({ c: c, an: an, n: v(row, 'n'), tg: tg, kg: kg, kt: ktOfX(v(row, 'kt')), dt: dt, t: t.slice(0, 2000), a: v(row, 'a').replace(/^Importert fra Excel$/i, '').slice(0, 600), bno: v(row, 'bno'), bname: v(row, 'bname'), cost: isFinite(cost) && cost > 0 ? Math.round(cost) : 0, flat: FLAT.test(t) });
    });
    return out;
  }
  function parseSurvey(rows) {
    var hi = -1, col = {};
    for (var i = 0; i < Math.min(rows.length, 15) && hi < 0; i++) { var m = {}; (rows[i] || []).forEach(function (v, j) { v = String(v || '').trim(); Object.keys(XCOL).forEach(function (key) { if (m[key] == null && XCOL[key].test(v)) m[key] = j; }); }); if (m.c != null && (m.tg != null || m.n != null)) { hi = i; col = m; } }
    if (hi < 0) return null;
    return surveyRows(rows.slice(hi + 1), col);
  }
  /* the file goes through the same import as every list (JP 2026-12-05 18:46): Fil → Kolonner, and then this sheet is its Kontroll –
     the first row per NS code, the flats left out, «Lag rapport fra fila» stay as they were */
  function importSurvey(pi, file) {
    var r = rec(pi); if (!r || locked(r)) return; var en = function (a, b) { return nb() ? b : a; };
    var F = [['c', en('Component no. / NS code', 'Anlegg nr / NS-kode'), 1], ['n', en('Building part', 'Bygningsdel')], ['tg', en('Condition grade (TG)', 'Tilstandsgrad (TG)')], ['kg', en('Consequence grade (KG)', 'Konsekvensgrad (KG)')], ['kt', en('Consequence type', 'Konsekvenstype')], ['dt', en('Date', 'Dato')], ['t', en('Condition described', 'Tilstandsbeskrivelse')], ['a', 'Tiltak'], ['cost', en('Cost', 'Kostnad')], ['bno', en('Building no.', 'Bygg nr')], ['bname', en('Building name', 'Byggnavn')]];
    H.impOpen({ id: 'survey', title: en('The last condition survey', 'Siste tilstandsanalyse'), file: en('Condition survey', 'Tilstandsanalyse'), one: function (n) { return n + ' ' + en('rows', 'rader'); }, have: function () { return []; },
      fields: F.map(function (f) { return { k: f[0], n: f[1], req: f[2] || 0, rx: XCOL[f[0]] }; }),
      handoff: function (o) { var rows = surveyRows(o.rows, o.col); if (!rows.length) { H.toast(k('ui.tb-x-none', 'No NS codes found – the file needs a column for the code (Anlegg nr / NS) and one for the condition grade or the name.')); return; }
        IS.xi = { pi: pi, name: o.name, rows: rows, keep: {} }; xiSheet(); } }, file);
  }
  function xiGroups(x) { var by = {}, order = []; x.rows.forEach(function (q, i) { if (q.flat && !x.keep[i]) return; if (!by[q.c]) { by[q.c] = []; order.push(q.c); } by[q.c].push(q); }); return order.map(function (c) { return [c, by[c]]; }); }
  function xiSheet() {
    var x = IS.xi; if (!x) return; var gs = xiGroups(x), flats = x.rows.map(function (q, i) { return [q, i]; }).filter(function (z) { return z[0].flat; });
    var yrs = x.rows.map(function (q) { return q.dt.slice(0, 4); }).filter(Boolean).sort(), yr = yrs[yrs.length - 1] || '';
    H.sheet('<h2>' + esc(k('ui.tb-x-h', 'The last condition survey')) + '</h2><p class="t-small">' + esc(x.name) + '</p>' + (H.impSteps ? H.impSteps(2) : '') +
      '<table class="fdv-kv"><tr><th>' + esc(k('ui.tb-x-rows', 'Rows in the file')) + '</th><td>' + x.rows.length + '</td></tr><tr><th>' + esc(k('ui.tb-x-parts', 'Building parts (the first row per code)')) + '</th><td>' + gs.length + '</td></tr>' + (yr ? '<tr><th>' + esc(k('ui.tb-x-last', 'Last assessed')) + '</th><td>' + esc(yr) + '</td></tr>' : '') + '</table>' +
      (flats.length ? '<p class="fdv-h">' + esc(k('ui.tb-x-flats', 'About the flats – left out')) + '</p><p class="muted dc-help">' + esc(k('ui.tb-x-flats-s', 'The inspection covers the common areas. Tick a row to take it in anyway.')) + '</p><ul class="t-ixflat">' + flats.map(function (z) { return '<li><label class="t-ileaf"><input type="checkbox" data-ixkeep="' + z[1] + '"' + (x.keep[z[1]] ? ' checked' : '') + '><span class="t-icode">' + esc(z[0].c) + '</span><span class="grow">' + esc((z[0].n ? z[0].n + ' – ' : '') + z[0].t.slice(0, 120)) + '</span></label></li>'; }).join('') + '</ul>' : '') +
      '<div class="t-irow t-ixbtns"><button class="t-btn ghost" type="button" data-ixgo="rep">' + esc(k('ui.tb-x-rep', 'Make a report from the file')) + '</button><button class="t-btn" type="button" data-ixgo>' + esc(k('ui.tb-x-go', 'Make the list ({n} building parts)', { n: gs.length })) + '</button></div><p class="t-small">' + esc(k('ui.tb-x-rep-s', 'A report from the file takes every row in as a finding, marked as not inspected now – ready for the report at once.')) + '</p>', 't-isheet');
  }
  function xiGo(asRep) {
    var x = IS.xi; if (!x) return; var gs = xiGroups(x), r = rec(x.pi); if (!r) return;
    var yrs = x.rows.map(function (q) { return q.dt.slice(0, 4); }).filter(Boolean).sort();
    H.closeSheet(); IS.xi = null;
    patch(x.pi, function (d) {
      gs.forEach(function (gq) { var c = gq[0], q0 = gq[1][0]; addPart(d, c, 'x', { an: q0.an || '', n: q0.n || '', last: { tg: q0.tg, kg: q0.kg, kt: q0.kt, t: q0.t, a: q0.a, dt: q0.dt, cost: q0.cost || 0, more: gq[1].slice(1, 8).map(function (q) { return { tg: q.tg, t: q.t.slice(0, 600), a: q.a.slice(0, 300), dt: q.dt }; }) } }); });
      var b0 = x.rows.filter(function (q) { return q.bno || q.bname; })[0]; if (b0) { if (!d.bid && b0.bno) d.bid = b0.bno; if (!d.bname && b0.bname) d.bname = b0.bname; }
      d.src = { n: String(x.name).slice(0, 120), at: Date.now(), rows: x.rows.length, yr: yrs[yrs.length - 1] || '' };
      if (asRep) { d.fromx = yrs[yrs.length - 1] || ''; d.ps = d.ps || {}; gs.forEach(function (gq) { d.ps[gq[0]] = Object.assign({}, d.ps[gq[0]] || {}, { st: 'chg' }); }); }
      if (!d.st) d.st = 'go';
    }).then(function (ok) {
      if (!ok) return; if (!asRep) { H.toast(k('ui.tb-x-done', '{n} building parts on the list', { n: gs.length })); return; }
      /* a report straight from the file (JP 17:53): every row a finding, marked as from the survey and not inspected now */
      var g = gOf(r), all = finds(x.pi), seq = {}, jobs = [], yr = yrs[yrs.length - 1] || '';
      gs.forEach(function (gq) { gq[1].forEach(function (q) { var n0 = seq[q.c] != null ? seq[q.c] : nextSeq(all, q.c); seq[q.c] = n0 + 1; jobs.push(H.put('inf', uid('if'), { pi: x.pi, code: q.c, seq: n0, tg: q.tg, kg: q.kg, kt: q.kt, text: q.t || q.n || '', action: q.a || '', cost: q.cost || '', fx: (q.dt || '').slice(0, 4) || yr, photos: [], at: Date.now() }, g)); }); });
      return Promise.all(jobs).then(function () { IS.tab = 'r'; H.toast(k('ui.tb-x-repdone', 'The report is made from {n} rows', { n: jobs.length })); H.draw(); });
    });
  }
  /* ---------- the PDF ---------- */
  document.addEventListener('focusout', function (e) { var t = e.target; if (!t.matches || !t.matches('.t-ifform input[name=cost]')) return; var v = numIn(t.value); if (isFinite(v)) t.value = nf.format(v); }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return; var m = document.querySelector('.t-insp2 .dc-addlist:not([hidden])');
    if (!m && IS.pick && document.querySelector('.t-ipanel') && !document.querySelector('.t-sheetbg:not(.ov-ghost)')) { IS.pick = ''; H.draw(); e.stopPropagation(); return; }   /* Esc closes the side panel */
    if (!m) return;
    m.hidden = true; IS.dlm = ''; IS.menu = ''; var bt = m.parentNode.querySelector('[aria-expanded]'); if (bt) { bt.setAttribute('aria-expanded', 'false'); bt.focus(); } e.stopPropagation();
  }, true);
  /* ---------- taps ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target, b;
    if (!H) return;
    var mo = document.querySelector('.t-imenu .dc-addlist:not([hidden])'); if (mo && !t.closest('.t-imenu')) { IS.menu = ''; mo.hidden = true; var mb = document.querySelector('.t-imenu [data-imenu]'); if (mb) mb.setAttribute('aria-expanded', 'false'); }   /* a tap elsewhere closes ⋯ */
    var pm = document.querySelector('.t-ipsm .dc-addlist:not([hidden])'); if (pm && !t.closest('.t-ipsm')) { IS.psm = ''; pm.hidden = true; var pmb = document.querySelector('.t-ipsm [data-ipsm]'); if (pmb) pmb.setAttribute('aria-expanded', 'false'); }
    if ((b = t.closest('[data-ipsm]'))) { var pk = b.dataset.ipsm; IS.psm = IS.psm === pk ? '' : pk; var pl0 = b.parentNode.querySelector('.dc-addlist'); if (pl0) pl0.hidden = IS.psm !== pk; b.setAttribute('aria-expanded', String(IS.psm === pk)); return; }
    if ((b = t.closest('[data-ipsdt]'))) { var dq = b.dataset.ipsdt.split(':'), dr0 = rec(dq[0]); if (!dr0 || locked(dr0)) return; var cur = psDate(dr0.d, finds(dq[0]), dq[1]) || today();
      H.sheet('<h2>' + esc(k('ui.tb-chdate-h', 'When was {c} checked?', { c: dq[1] + ' ' + partName(dq[1], dr0.d) })) + '</h2><form class="t-form" data-ipsdtf="' + esc(b.dataset.ipsdt) + '"><label class="t-lbl">' + esc(k('ui.date', 'Date')) + '<input type="date" name="dt" required max="' + today() + '" value="' + esc(cur) + '"></label><div class="t-irow"><button class="t-btn ghost" type="button" data-act="close">' + esc(k('ui.cancel', 'Cancel')) + '</button><button class="t-btn" type="submit">' + esc(k('ui.save', 'Save')) + '</button></div></form>', 't-isheet'); return; }
    if ((b = t.closest('[data-iopen]'))) { IS.part = null; IS.pick = ''; location.hash = '#in=' + b.dataset.iopen; return; }
    if ((b = t.closest('[data-iback]'))) { IS.menu = ''; location.hash = '#insp'; return; }
    if ((b = t.closest('[data-imenu]'))) { var pid0 = (b.closest('[data-insp]') || {}).dataset; pid0 = pid0 && pid0.insp; IS.menu = IS.menu === pid0 ? '' : pid0; var lst = b.parentNode.querySelector('.dc-addlist'); if (lst) lst.hidden = IS.menu !== pid0; b.setAttribute('aria-expanded', String(IS.menu === pid0)); return; }
    if ((b = t.closest('[data-istep]'))) { enter(IS.tab && b.dataset.istep < IS.tab ? 'b' : 'f'); IS.tab = b.dataset.istep; IS.menu = ''; IS.pick = ''; IS.part = null; try { sessionStorage.setItem('team.inspTab', IS.tab); } catch (x) {} H.draw(); window.scrollTo(0, 0); return; }
    if ((b = t.closest('[data-ist]'))) { var sq = b.dataset.ist.split(':'); IS.menu = ''; patch(sq[0], function (d) { if (d.lk && d.lk.at) return false; d.st = sq[1]; }); return; }
    if ((b = t.closest('[data-ilock]'))) { IS.menu = ''; var lid = b.dataset.ilock; patch(lid, function (d) { d.lk = { by: H.me().email, at: Date.now() }; }).then(function (ok) { if (ok) H.toast(k('ui.tb-locked-t', 'Locked – nothing can be changed until it is unlocked.')); }); return; }
    if ((b = t.closest('[data-iunlock]'))) { IS.menu = ''; var ur = rec(b.dataset.iunlock); if (!ur || !canUnlock(ur)) return; patch(ur.id, function (d) { delete d.lk; d.ul = { by: H.me().email, at: Date.now() }; }); return; }
    if ((b = t.closest('[data-icovfrom]'))) { coverFrom(b.dataset.icovfrom); return; }
    if ((b = t.closest('[data-icovuse]'))) { var cu = b.dataset.icovuse.split(':'), cx = finds(cu[0]).filter(function (y) { return y.id === cu[1]; })[0]; if (!cx) return; H.closeSheet(); patch(cu[0], function (d) { d.cv = { ph: cx.photo, pf: cx.pf || null, y: 50, fi: cx.id }; }); return; }
    if ((b = t.closest('[data-icovrm]'))) { var cr = rec(b.dataset.icovrm); if (!cr || !cr.d.cv) return; var keepC = cr.d.cv; patch(cr.id, function (d) { delete d.cv; }).then(function (ok) { if (!ok) return; var back0 = false; H.undo(k('ui.tb-cover-gone', 'Cover photo removed'), function () { back0 = true; patch(cr.id, function (d) { d.cv = keepC; }); }); setTimeout(function () { if (!back0 && keepC.pf && !keepC.fi) H.fdel(keepC.pf); }, 12000); }); return; }
    if ((b = t.closest('[data-idocopen]'))) { var dq = b.dataset.idocopen.split(':'), dr = rec(dq[0]), dx = dr && docsOf(dr.d).filter(function (y) { return y.id === dq[1]; })[0]; if (!dx || !dx.pf) return; H.getFile({ fid: dx.pf.fid, n: dx.pf.n, e: dx.pf.e, name: dx.n, type: dx.ty || '' }).then(function (bl) { H.view(bl instanceof File ? bl : new File([bl], dx.n, { type: dx.ty || bl.type || '' }), dkName(dx.k)); }, function () { H.toast(k('ui.tb-docs-bad', 'That file could not be read.')); }); return; }
    if ((b = t.closest('[data-idcopen]'))) { dcPick(b.dataset.idcopen); return; }
    if ((b = t.closest('[data-idocrm]'))) { var rq = b.dataset.idocrm.split(':'), rr0 = rec(rq[0]); if (!rr0) return; var gone = docsOf(rr0.d).filter(function (y) { return y.id === rq[1]; })[0]; if (!gone) return; patch(rq[0], function (d) { d.dl = docsOf(d).filter(function (y) { return y.id !== rq[1]; }); }).then(function (ok) { if (!ok) return; var back1 = false; H.undo(k('ui.tb-dk-gone', 'Document removed'), function () { back1 = true; patch(rq[0], function (d) { d.dl = docsOf(d).concat([gone]); }); }); setTimeout(function () { if (!back1 && gone.pf) H.fdel(gone.pf); }, 12000); }); return; }
    if ((b = t.closest('[data-inew]'))) { editSheet(''); return; }
    if ((b = t.closest('[data-iquick]'))) { H.sheet('<h2>' + esc(k('ui.tb-ph-quick', 'Start a photo round')) + '</h2><p class="t-small">' + esc(k('ui.tb-ph-quick-s', 'Only the name now – the rest can be filled in afterwards. The camera opens at once.')) + '</p><form class="t-form" data-iquickf><label class="t-lbl">' + esc(k('ui.ti-bld', 'Building')) + '<input name="name" required maxlength="200" placeholder="' + esc(k('ui.ti-bld-ph', 'Building or property, e.g. Storgata 12')) + '"></label><div class="t-irow"><button class="t-btn ghost" type="button" data-act="close">' + esc(k('ui.cancel', 'Cancel')) + '</button><button class="t-btn" type="submit">' + esc(k('ui.tb-ph-start', 'Start')) + '</button></div></form>', 't-isheet'); var qi = document.querySelector('form[data-iquickf] input[name=name]'); if (qi) qi.focus(); return; }
    if ((b = t.closest('[data-iedit]'))) { editSheet(b.dataset.iedit); return; }
    if ((b = t.closest('button[data-icon]'))) { conSheet(b.dataset.icon); return; }
    /* a part's name (JP 2026-12-02 23:19 – a typo from the survey file, "ytttervegger"): changed here, empty = the standard's own name; it follows into the report, the Excel and the photo names */
    if ((b = t.closest('[data-ipren]'))) { var pr0 = b.dataset.ipren.split(':'), rr0 = rec(pr0[0]); if (!rr0) return; var pp0 = (rr0.d.parts || []).filter(function (x) { return x.c === pr0[1]; })[0];
      H.sheet('<h2>' + esc(k('ui.tb-pren', 'Change the name')) + '</h2><form class="t-form" data-iprenf="' + esc(b.dataset.ipren) + '">' + inp('n', pr0[1].split('.')[0] + ' – ' + k('ui.tb-pren-l', 'Name'), pp0 && pp0.n || partName(pr0[1], rr0.d)) + '<p class="t-small">' + esc(k('ui.tb-pren-s', 'Empty = the name in NS 3451.')) + '</p><div class="t-actions"><button type="button" class="t-btn ghost" data-close>' + esc(k('ui.cancel', 'Cancel')) + '</button><button class="t-btn">' + esc(k('ui.save', 'Save')) + '</button></div></form>', 't-isheet'); return; }
    if ((b = t.closest('[data-iconuse]'))) { var ta = b.closest('form').conclusion, sgx = b.closest('.t-isugg').querySelector('p:not(.fdv-h)').textContent; ta.value = ta.value.trim() ? ta.value.trim() + '\n\n' + sgx : sgx; ta.focus(); return; }
    if ((b = t.closest('[data-irevnew]'))) { var rq = rec(b.dataset.irevnew); if (!rq) return; H.sheet('<h2>' + esc(k('ui.tb-revnew2', 'New revision {n}', { n: nextRev(rq.d) })) + '</h2><form class="t-form t-ifform" data-irev="' + esc(rq.id) + '">' + inp('text', k('ui.tb-rev-what', 'What changed in the report'), '', { req: 1, ph: k('ui.tb-rev-ph', 'e.g. Photos added for 235, cost updated') }) + '<div class="t-irow"><button class="t-btn" type="submit">' + esc(k('ui.ti-revadd', 'Add the revision')) + '</button></div></form>', 't-isheet'); setTimeout(function () { var i0 = document.querySelector('form[data-irev] input'); if (i0) i0.focus(); }, 60); return; }
    if ((b = t.closest('[data-ifind]'))) { findSheet(b.dataset.ifind, b.dataset.fid || '', b.dataset.icode || ''); return; }
    if ((b = t.closest('[data-ipart]'))) { enter(b.dataset.iswipe === 'prev' || /:$/.test(b.dataset.ipart) ? 'b' : 'f'); var pv = b.dataset.ipart, pi0 = pv.indexOf(':'), pc = pv.slice(pi0 + 1); IS.part = pc === '' ? null : { id: pv.slice(0, pi0), c: pc === '~' ? '' : pc }; H.draw(); window.scrollTo(0, 0); return; }
    if ((b = t.closest('[data-ipick]'))) { IS.pick = b.dataset.ipick; IS.part = null; IS.panIn = true; IS.panTop = 0; H.draw(); return; }   /* a sheet over the page – the page stays where it was */
    if ((b = t.closest('[data-ipickx]'))) { IS.pick = ''; H.draw(); window.scrollTo(0, 0); return; }
    if ((b = t.closest('[data-ipm]'))) { IS.pm = b.dataset.ipm; IS.pg = ''; H.draw(); return; }
    if ((b = t.closest('[data-ipg]'))) { IS.pg = IS.pg === b.dataset.ipg ? '' : b.dataset.ipg; H.draw(); return; }
    if ((b = t.closest('[data-ips]'))) { var sq2 = b.dataset.ips.split(':'); if (sq2[2] === 'ok' && findsOf(finds(sq2[0]), sq2[1]).length) { H.toast(k('ui.tb-ok-has', '{c} has findings, so it isn’t unchanged.', { c: sq2[1] })); return; } IS.psm = ''; patch(sq2[0], function (d) { if (d.lk && d.lk.at) return false; d.ps = d.ps || {}; var o = d.ps[sq2[1]] || {}; d.ps[sq2[1]] = Object.assign({}, o, { st: sq2[2] }, o.st === sq2[2] && o.dt ? {} : { dt: today(), by: (H.me() || {}).email || '' }); if (sq2[2] !== 'iu') delete d.ps[sq2[1]].why; if (!d.st) d.st = 'go'; }); return; }   /* choosing only sets the state (JP 2026-12-02) – a new state keeps today's date and who */
    if ((b = t.closest('[data-iunlink]'))) { var ul0 = H.recs()[b.dataset.iunlink]; if (!ul0 || !ul0.d) return; var pr0 = rec(ul0.d.pi); if (!pr0 || locked(pr0)) return; var keepCz = ul0.d.cz;
      /* asks first and has Angre (audit 2026-11-30) */
      H.sure(k('ui.tb-unlink-q', 'Remove the link: {a} is no longer caused by {b}?', { a: seqOf(ul0.d), b: keepCz + ' ' + partName(keepCz, pr0.d) })).then(function (yes) { if (!yes) return;
        H.put('inf', ul0.id, Object.assign({}, ul0.d, { cz: '' }), gOf(pr0)).then(function () { H.draw(); H.undo(k('ui.tb-unlinked', 'Link removed'), function () { var u1 = H.recs()[ul0.id]; if (u1 && u1.d) H.put('inf', ul0.id, Object.assign({}, u1.d, { cz: keepCz }), gOf(pr0)).then(function () { H.draw(); }); }); }); }); return; }
    if ((b = t.closest('[data-ixgo]'))) { xiGo(b.dataset.ixgo === 'rep'); return; }
    if ((b = t.closest('[data-itadd]'))) { var bx = b.closest('.t-itbox'); bx.querySelector('.t-itrows').insertAdjacentHTML('beforeend', ttRow({}, bx.dataset.isug)); var ins = bx.querySelectorAll('.t-itr [name=action]'); ins[ins.length - 1].focus(); return; }
    if ((b = t.closest('[data-itrm]'))) { var rw0 = b.closest('.t-itr'), rs = rw0.parentNode; if (rs.children.length > 1) rw0.remove(); else [].forEach.call(rw0.querySelectorAll('input,select'), function (i) { i.value = ''; }); return; }
    if ((b = t.closest('[data-ilife]'))) { var lf0 = b.closest('form').life, lv = parseInt(lf0.value, 10); lv = (isFinite(lv) ? lv : 0) + (+b.dataset.ilife); lf0.value = String(Math.max(0, Math.min(200, lv))); return; }
    if ((b = t.closest('[data-itag]'))) { var ti = b.closest('form').tags, cur = ti.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean); if (cur.indexOf(b.dataset.itag) < 0) cur.push(b.dataset.itag); ti.value = cur.join(', '); return; }
    if ((b = t.closest('[data-iphoto]'))) { var x = (H.recs()[b.dataset.iphoto] || {}).d; if (x) photoBlob(x).then(function (bl) { if (bl) H.view(new File([bl], (x.code || 'photo') + '.jpg', { type: 'image/jpeg' }), partLabel(x)); }); return; }
    if ((b = t.closest('[data-ipdf]'))) { makePdf(b.dataset.ipdf).then(function (fl) { if (fl) window.PagedPdf.view(fl); }); return; }
    var dm = document.querySelector('.t-idlm .dc-addlist:not([hidden])'); if (dm && !t.closest('.t-idlm')) { IS.dlm = ''; dm.hidden = true; }
    if ((b = t.closest('[data-iregadd]'))) { var rr = rec(b.dataset.iregadd); if (!rr) return; var dd = rr.d; b.disabled = true;
      H.bldAdd({ bid: dd.bid, bn: dd.bname || dd.name, eid: dd.eid, en: dd.ename, adr: dd.address || dd.name, gb: dd.gnr, bta: dd.bta, bra: dd.area, ns: /^\d{3}$/.test(dd.btype || '') ? dd.btype : '', type: /^\d{3}$/.test(dd.btype || '') ? (H.btName ? H.btName(dd.btype) : '') : '', year: dd.built }).then(function (bid) { if (!bid) { b.disabled = false; return; } patch(rr.id, function (d) { d.bld = bid; }).then(function () { H.toast(k('ui.ti-noreg-ok', 'The building is in the register')); }); }); return; }
    if ((b = t.closest('[data-iownopen]'))) { ownSheet(b.dataset.iownopen); return; }
    if ((b = t.closest('[data-ipf]'))) { IS.pf = b.dataset.ipf; H.draw(); return; }
    if ((b = t.closest('[data-ipfold]'))) { var FO = IS.pfold || (IS.pfold = {}); FO[b.dataset.ipfold] = b.getAttribute('aria-expanded') === 'true'; H.draw(); return; }
    if ((b = t.closest('[data-irmpart]'))) { var rp = b.dataset.irmpart, rpi = rp.indexOf(':'); rmPart(rp.slice(0, rpi), rp.slice(rpi + 1)); return; }
    if ((b = t.closest('[data-irest]'))) { var rs = b.dataset.irest.split(':'), rr = rec(rs[0]); if (!rr) return; var ff = finds(rr.id), codes = partsOf(rr, ff).filter(function (p) { var g = !p.c ? '' : isNs(p.c) ? p.c.charAt(0) : '?'; return g === rs[1] && pkind(rr.d, ff, p.c).todo; }).map(function (p) { return p.c; });
      if (!codes.length) return; patch(rr.id, function (d) { if (d.lk && d.lk.at) return false; d.ps = d.ps || {}; codes.forEach(function (c) { d.ps[c] = Object.assign({}, d.ps[c] || {}, { st: 'ok', dt: today(), by: (H.me() || {}).email || '' }); }); if (!d.st) d.st = 'go'; }).then(function (ok) { if (!ok) return;
        H.undo(k('ui.tb-rest-done', '{n} marked unchanged', { n: codes.length }), function () { patch(rr.id, function (d) { codes.forEach(function (c) { if (d.ps && d.ps[c] && d.ps[c].st === 'ok') delete d.ps[c].st; }); }); }); }); return; }
    if ((b = t.closest('[data-ipgall]'))) { var ga = b.dataset.ipgall.split(':'), gs2 = ga[1], gr = rec(ga[0]); if (!gr) return; var team0 = nsTeam();
      var codes = [gs2 + '0'].concat(ns3Keys().filter(function (c) { return c.length > 2 && c.slice(0, 2) === gs2; })).filter(function (c, i, a) { return a.indexOf(c) === i; }), have = {}; (gr.d.parts || []).forEach(function (p) { have[p.c] = p.src || 'ns'; });
      var all = codes.every(function (c) { return have[c]; });
      patch(ga[0], function (d) { if (d.lk && d.lk.at) return false; if (all) d.parts = (d.parts || []).filter(function (x) { return codes.indexOf(x.c) < 0 || x.src === 'x' || findsOf(finds(ga[0]), x.c).length; }); else codes.forEach(function (c) { if (!have[c]) addPart(d, c, team0[c] ? 'own' : 'ns'); }); }); return; }
    if ((b = t.closest('[data-icovzb]'))) { var cim = b.closest('.t-icover').querySelector('.t-icovfr img'); if (cim) { covZoom(cim, (+cim.dataset.z || 1) * (+b.dataset.icovzb > 0 ? 1.25 : 0.8)); covSave(cim.closest('[data-icovpan]').dataset.icovpan, cim); } return; }
    if ((b = t.closest('[data-icovreset]'))) { var rim = b.closest('.t-icover').querySelector('.t-icovfr img'); if (rim) { rim.dataset.x = rim.dataset.y = '50'; rim.dataset.z = '1'; covZoom(rim, 1); covSave(b.dataset.icovreset, rim); } return; }
    if ((b = t.closest('[data-ixsheet]'))) { var ir0 = t.closest('[data-insp]'); if (ir0) xlView(ir0.dataset.insp, +b.dataset.ixsheet); return; }
    if ((b = t.closest('button[data-iflt]'))) { IS.flt = 'all'; try { sessionStorage.setItem('team.inspFlt', 'all'); } catch (x) {} H.draw(); return; }
    if ((b = t.closest('[data-idlm]'))) { IS.dlm = IS.dlm === b.dataset.idlm ? '' : b.dataset.idlm; var dl0 = b.parentNode.querySelector('.dc-addlist'); if (dl0) dl0.hidden = IS.dlm !== b.dataset.idlm; b.setAttribute('aria-expanded', String(IS.dlm === b.dataset.idlm)); return; }
    if ((b = t.closest('[data-idlall]'))) { IS.dlm = ''; H.draw(); conFirst(b.dataset.idlall, { pdf: 1 }).then(function (go) { if (go) download(b.dataset.idlall, { pdf: 1, x: 1, zip: 1, ph: 1 }); }); return; }
    if ((b = t.closest('[data-idlgo]'))) { IS.dlm = ''; var wh = IS.dls || { pdf: 1, x: 1 }; H.draw(); conFirst(b.dataset.idlgo, wh).then(function (go) { if (go) download(b.dataset.idlgo, wh); }); return; }
    if ((b = t.closest('[data-irtab]'))) { IS.rtab = b.dataset.irtab; H.draw(); return; }
    if ((b = t.closest('[data-ipview]'))) { if (PV.file) window.PagedPdf.view(PV.file); return; }
    if ((b = t.closest('[data-ifdel]'))) { var fr = H.recs()[b.dataset.ifdel]; if (!fr || !fr.d) return; var keep = Object.assign({}, fr.d), pr = rec(fr.d.pi), g0 = gOf(pr);
      Promise.resolve(H.sure(k('ui.tb-rmf-q', 'Remove finding {s}? Its photos go with it.', { s: seqOf(keep) }))).then(function (yes) { if (!yes) return false; return H.del(fr.id); }).then(function (ok) { if (!ok) return; H.draw(); H.undo(k('ui.ti-frm', 'Finding removed'), function () { H.put('inf', fr.id, keep, g0).then(function () { H.draw(); }); }); }); return; }
    if ((b = t.closest('[data-idel]'))) { var ir = rec(b.dataset.idel); if (!ir) return;
      /* deleting a befaring has Angre (JP 2026-11-30 21:24): the records go at once, the photo and document pieces only once the Undo has run out */
      H.sure(k('ui.ti-delq2', 'Delete the inspection “{n}” with its findings and photos? You can undo it right after.', { n: ir.d.name })).then(function (yes) { if (!yes) return;
        var g0 = gOf(ir), keepI = JSON.parse(JSON.stringify(ir.d)), keepF = H.list('inf').filter(function (r) { return r.d && r.d.pi === ir.id; }).map(function (r) { return { id: r.id, k: 'inf', d: JSON.parse(JSON.stringify(r.d)) }; }).concat(H.list('iph').filter(function (r) { return r.d && r.d.pi === ir.id; }).map(function (r) { return { id: r.id, k: 'iph', d: JSON.parse(JSON.stringify(r.d)) }; })), undone = false;   /* the photo round's photos go with it (live audit 2026-12-02: they were left behind) */
        var pieces = []; keepF.forEach(function (x) { if (x.k === 'iph') { if (x.d.pf) pieces.push(x.d.pf); return; } photosOf(x.d).forEach(function (q) { if (q.pf) pieces.push(q.pf); }); }); if (keepI.cv && keepI.cv.pf && !keepI.cv.fi) pieces.push(keepI.cv.pf); docsOf(keepI).forEach(function (x) { if (x.pf) pieces.push(x.pf); });
        keepF.reduce(function (p, x) { return p.then(function () { return H.del(x.id, ir.id); }); }, Promise.resolve()).then(function () { return H.del(ir.id); }).then(function () {   /* the findings and photos follow the befaring into the papirkurv (ir.id) */
          IS.menu = ''; location.hash = '#insp'; H.draw();
          H.undo(k('ui.ti-deleted', 'Inspection deleted'), function () { undone = true; H.put('insp', ir.id, keepI, g0).then(function () { return keepF.reduce(function (p, x) { return p.then(function () { return H.put(x.k, x.id, x.d, g0); }); }, Promise.resolve()); }).then(function () { H.draw(); }); });
          /* the photo pieces stay while the befaring is in the papirkurv (30 days) – «Slett for godt» there removes them (was: gone after 20 s) */
        }); }); return; }
    if ((b = t.closest('[data-irevdel]'))) { var q = b.dataset.irevdel.split(':'), rr = rec(q[0]); if (!rr) return; var oldRevs = revs(rr.d).slice(), gone = oldRevs.filter(function (v) { return v.id === q[1]; })[0]; if (!gone) return;
      H.sure(k('ui.tb-revdel-q', 'Remove revision {n} from the report?', { n: gone.n })).then(function (yes) { if (!yes) return;
        H.put('insp', rr.id, Object.assign({}, rr.d, { revs: oldRevs.filter(function (v) { return v.id !== q[1]; }) }), gOf(rr)).then(function () { H.draw(); H.undo(k('ui.tb-revdel', 'Revision removed'), function () { var r1 = rec(q[0]); if (r1) H.put('insp', r1.id, Object.assign({}, r1.d, { revs: oldRevs }), gOf(r1)).then(function () { H.draw(); }); }); }); }); return; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!H) return;
    if (t.matches('[data-itab]')) { IS.tab = t.dataset.itab; try { sessionStorage.setItem('team.inspTab', IS.tab); } catch (x) {} H.draw(); return; }
    if (t.matches('[data-iflt]')) { IS.flt = t.dataset.iflt === 'none' ? '' : t.dataset.iflt; try { sessionStorage.setItem('team.inspFlt', IS.flt); } catch (x) {} H.draw(); return; }
    if (t.matches('[data-icover]')) { var cf = t.files && t.files[0]; if (cf) setCover(t.dataset.icover, cf); t.value = ''; return; }
    if (t.matches('[data-icovz]')) { covSave(t.dataset.icovz, t.closest('.t-icover').querySelector('.t-icovfr img')); return; }
    if (t.matches('[data-idock]')) { var kq = t.dataset.idock.split(':'), kv0 = t.value; patch(kq[0], function (d) { d.dl = docsOf(d).map(function (y) { return y.id === kq[1] ? Object.assign({}, y, { k: kv0 }) : y; }); }); return; }
    if (t.matches('[data-idocok]')) { var oq = t.dataset.idocok.split(':'), ov = t.checked; patch(oq[0], function (d) { d.dl = docsOf(d).map(function (y) { return y.id === oq[1] ? Object.assign({}, y, { ok: ov }) : y; }); }); return; }
    if (t.matches('[data-idocup]')) { docsUp(t.dataset.idocup, t.files); t.value = ''; return; }
    if (t.matches('[data-idoclist]')) { var lf = t.files && t.files[0]; if (lf) docsList(t.dataset.idoclist, lf); t.value = ''; return; }
    if (t.matches('form[data-iform] select[name=pid]')) { fromProject(t.form); return; }
    if (t.matches('form[data-ifform] select[name=pl]')) { t.form.plnew.hidden = t.value !== '__new'; if (t.value === '__new') t.form.plnew.focus(); return; }
    if (t.matches('form[data-ifform] input[type=file]')) { var nph = [].slice.call(t.form.photo.files || []).length + [].slice.call(t.form.photo2.files || []).length, sm0 = t.form.querySelector('[data-iphn]'); if (sm0) sm0.textContent = nph ? k('ui.tb-ph-n', '{n} new photos are added when you save', { n: nph }) : ''; return; }
    if (t.matches('[data-ileaf]')) { var lq = t.dataset.ileaf.split(':'), lon = t.checked; if (!lon) { if (!rmPart(lq[0], lq[1])) t.checked = true; return; } patch(lq[0], function (d) { if (d.lk && d.lk.at) return false; addPart(d, lq[1], nsTeam()[lq[1]] ? 'own' : 'ns'); }); return; }
    if (t.matches('[data-iwhy]')) { var wq = t.dataset.iwhy.split(':'), wv = t.value; patch(wq[0], function (d) { d.ps = d.ps || {}; d.ps[wq[1]] = Object.assign({}, d.ps[wq[1]] || {}, { st: 'iu', why: wv }); }); return; }
    if (t.matches('[data-ilead]')) { var lq2 = t.dataset.ilead.split(':'), tv = t.value; if (tv) leadTo(lq2[0], lq2[1], tv); return; }
    if (t.matches('[data-iximp]')) { var xf = t.files && t.files[0]; if (xf) importSurvey(t.dataset.iximp, xf); t.value = ''; return; }
    if (t.matches('[data-ixkeep]')) { if (IS.xi) { IS.xi.keep[t.dataset.ixkeep] = t.checked; xiSheet(); } return; }
    if (t.matches('[data-irph]')) { RP.photos = t.checked; H.draw(); return; }
    if (t.matches('[data-idls]')) { IS.dls = Object.assign({ pdf: 1, x: 1 }, IS.dls || {}); IS.dls[t.dataset.idls] = t.checked ? 1 : 0; var gb = t.closest('.dc-dllist').querySelector('[data-idlgo]'), nn = (IS.dls.pdf ? 1 : 0) + (IS.dls.x ? 1 : 0) + (IS.dls.ph ? 1 : 0); gb.disabled = !nn; gb.textContent = k('ui.dc-dl-go', 'Download the chosen ({n})', { n: nn }); return; }
  });
  /* the cover's frame: drag to move, pinch / scroll / the slider to zoom; saved when you let go (JP 21:45) */
  function covSave(id, im) { if (!im) return; var x = Math.round(+im.dataset.x * 10) / 10, y = Math.round(+im.dataset.y * 10) / 10, z = Math.round(+im.dataset.z * 100) / 100; patch(id, function (d) { if (!d.cv) return false; if (d.cv.x === x && d.cv.y === y && (d.cv.z || 1) === z) return false; d.cv.x = x; d.cv.y = y; d.cv.z = z; }); }
  function covZoom(im, z) { im.dataset.z = String(Math.max(1, Math.min(4, z))); placeCov(im); var rg = im.closest('.t-icover').querySelector('[data-icovz]'); if (rg) rg.value = im.dataset.z; }
  document.addEventListener('input', function (e) { var t = e.target; if (!H || !t.matches || !t.matches('[data-icovz]')) return; var im = t.closest('.t-icover').querySelector('.t-icovfr img'); if (im) covZoom(im, +t.value); });
  /* the fade-in class is drawn once, then taken off so a later redraw never replays it */
  function enter(dir) { IS.enter = dir; clearTimeout(IS.enterT); IS.enterT = setTimeout(function () { IS.enter = ''; var b = document.querySelector('.t-insp2 .t-ienter'); if (b) b.classList.remove('t-ienter', 't-ienter-f', 't-ienter-b'); }, 400); }
  var SW = null;
  document.addEventListener('touchstart', function (e) { if (!e.target.closest || !e.target.closest('.t-insp2 .t-ipartv') || e.touches.length !== 1 || e.target.closest('input, textarea, select, .t-icovfr, .t-ifl button')) { SW = null; return; } SW = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() }; }, { passive: true });
  document.addEventListener('touchend', function (e) { if (!SW) return; var t = e.changedTouches[0], dx = t.clientX - SW.x, dy = t.clientY - SW.y, quick = Date.now() - SW.t < 600; SW = null;
    if (!quick || Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * .6 || document.querySelector('.t-sheetbg:not(.ov-ghost)')) return;
    var b = document.querySelector('.t-insp2 [data-iswipe="' + (dx < 0 ? 'next' : 'prev') + '"]'); if (b) b.click(); }, { passive: true });
  document.addEventListener('keydown', function (e) { if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey || !document.querySelector('.t-insp2 .t-ipartv')) return; var a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; if (document.querySelector('.t-sheetbg:not(.ov-ghost), .dc-addlist:not([hidden])')) return;
    var b = document.querySelector('.t-insp2 [data-iswipe="' + (e.key === 'ArrowRight' ? 'next' : 'prev') + '"]'); if (b) { e.preventDefault(); b.click(); } });
  var PAN = null;
  document.addEventListener('pointerdown', function (e) { var fr = e.target.closest && e.target.closest('[data-icovpan]'); if (!fr) return; var im = fr.querySelector('img'); if (!im || !im.naturalWidth) return; e.preventDefault();
    if (PAN && PAN.fr === fr) { PAN.pts[e.pointerId] = { x: e.clientX, y: e.clientY }; PAN.d0 = null; return; }
    PAN = { fr: fr, im: im, pts: {}, d0: null, z0: +im.dataset.z || 1 }; PAN.pts[e.pointerId] = { x: e.clientX, y: e.clientY }; try { fr.setPointerCapture(e.pointerId); } catch (x) {} fr.classList.add('t-icovdrag'); });
  document.addEventListener('pointermove', function (e) { if (!PAN || !PAN.pts[e.pointerId]) return; var im = PAN.im, fr = PAN.fr, ids = Object.keys(PAN.pts), p0 = PAN.pts[e.pointerId], W = fr.clientWidth, Hh = fr.clientHeight;
    if (ids.length > 1) { PAN.pts[e.pointerId] = { x: e.clientX, y: e.clientY }; var a = PAN.pts[ids[0]], b = PAN.pts[ids[1]], dd = Math.hypot(a.x - b.x, a.y - b.y); if (!PAN.d0) { PAN.d0 = dd; PAN.z0 = +im.dataset.z || 1; } covZoom(im, PAN.z0 * dd / PAN.d0); return; }
    var q = frameOf(im.naturalWidth, im.naturalHeight, 4 / 3, { x: +im.dataset.x, y: +im.dataset.y, z: +im.dataset.z }), dx = e.clientX - p0.x, dy = e.clientY - p0.y;
    if (im.naturalWidth > q.cw + .5) im.dataset.x = String(Math.max(0, Math.min(100, +im.dataset.x - dx / W * q.cw / (im.naturalWidth - q.cw) * 100)));
    if (im.naturalHeight > q.ch + .5) im.dataset.y = String(Math.max(0, Math.min(100, +im.dataset.y - dy / Hh * q.ch / (im.naturalHeight - q.ch) * 100)));
    PAN.pts[e.pointerId] = { x: e.clientX, y: e.clientY }; placeCov(im); });
  var panEnd = function (e) { if (!PAN || !PAN.pts[e.pointerId]) return; delete PAN.pts[e.pointerId]; PAN.d0 = null; if (Object.keys(PAN.pts).length) return; PAN.fr.classList.remove('t-icovdrag'); covSave(PAN.fr.dataset.icovpan, PAN.im); PAN = null; };
  document.addEventListener('pointerup', panEnd); document.addEventListener('pointercancel', panEnd);
  var wheelT = 0;
  document.addEventListener('wheel', function (e) { var fr = e.target.closest && e.target.closest('[data-icovpan]'); if (!fr) return; var im = fr.querySelector('img'); if (!im) return; e.preventDefault(); covZoom(im, (+im.dataset.z || 1) * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); clearTimeout(wheelT); wheelT = setTimeout(function () { covSave(fr.dataset.icovpan, im); }, 500); }, { passive: false });
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!H || !f.matches) return;
    if (f.matches('[data-iform]')) { e.preventDefault(); saveEdit(f); return; }
    if (f.matches('[data-ifform]')) { e.preventDefault(); saveFind(f); return; }
    if (f.matches('[data-iquickf]')) { e.preventDefault(); var qn = f.name.value.trim().slice(0, 200); if (!qn) return; var qid = uid('in'); askTwin({ name: qn }).then(function (go) { if (!go) return; H.busy(f, true); H.put('insp', qid, { v: 2, by: H.me().email, revs: [], st: 'go', name: qn, no: nextNo(), date: today(), level: '1', co: coLast() }, '').then(function (ok) { H.busy(f, false); if (!ok) return; H.closeSheet(); IS.tab = 'p'; IS.part = null; location.hash = '#in=' + qid; setTimeout(function () { camOpen(qid); }, 300); }); }); return; }   /* a photo round without preparation (JP 2026-12-02) */
    if (f.matches('[data-ipsdtf]')) { e.preventDefault(); var dq2 = f.dataset.ipsdtf.split(':'), v = f.dt.value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return; H.busy(f, true); patch(dq2[0], function (d) { if (d.lk && d.lk.at) return false; d.ps = d.ps || {}; d.ps[dq2[1]] = Object.assign({}, d.ps[dq2[1]] || {}, { dt: v }); }).then(function (ok) { H.busy(f, false); if (ok !== false) H.closeSheet(); }); return; }
    if (f.matches('[data-idcpick]')) { e.preventDefault(); var dpi = f.dataset.idcpick, ps0 = H.docProjects ? H.docProjects(dcBld((rec(dpi) || { d: {} }).d)) : [], pick = [].slice.call(f.querySelectorAll('input[name=p]:checked:not(:disabled)')).map(function (i) { return i.value; });
      var add = ps0.filter(function (p) { return pick.indexOf(p.id) >= 0; }).map(function (p) { return { id: uid('dl'), n: ('FDV – ' + p.name).slice(0, 200), k: 'fdv', ok: false, dc: p.id }; });
      H.closeSheet(); if (add.length) patch(dpi, function (d) { d.dl = docsOf(d).concat(add); }).then(function () { H.toast(k('ui.tb-docs-added', '{n} documents added', { n: add.length })); }); return; }
    if (f.matches('[data-iownns]')) { e.preventDefault(); var oc = String(f.c.value || '').replace(/\D/g, ''), on0 = String(f.n.value || '').trim().slice(0, 80), er = f.querySelector('[data-iownerr]'), m0 = IS.pm || '2', T0 = nsTeam();
      var bad = !oc || !on0 ? k('ui.tb-own-e1', 'Write both a code and a name.') : oc.charAt(0) !== m0 ? k('ui.tb-own-e2', 'The code must start with {g}.', { g: m0 }) : oc.length < 2 ? k('ui.tb-own-e3', 'At least two digits, e.g. {g}9.', { g: m0 }) : (ns3Name(oc) || T0[oc] || NS.some(function (q) { return q[0] === oc; })) ? k('ui.tb-own-e4', '{c} is already there.', { c: oc }) : '';
      if (bad) { er.textContent = bad; return; }
      var nc = Object.assign({}, T0); nc[oc] = on0; H.busy(f, true);
      H.put('cfg', 'cfginspns', { c: nc }, '').then(function (ok) { H.busy(f, false); if (!ok) return; H.closeSheet(); patch(f.dataset.iownns, function (d) { addPart(d, oc, 'own'); }); }); return; }
    if (f.matches('form[data-iprenf]')) { e.preventDefault(); var pr1 = f.dataset.iprenf.split(':'), nv = f.n.value.trim().slice(0, 120);
      patch(pr1[0], function (d) { var pp = (d.parts || []).filter(function (x) { return x.c === pr1[1]; })[0]; if (!pp) { d.parts = (d.parts || []).concat([pp = { c: pr1[1], src: 'ns' }]); } if (nv) pp.n = nv; else delete pp.n; }).then(function (ok) { if (ok) { H.closeSheet(); H.draw(); } }); return; }
    if (f.matches('form[data-icon]')) { e.preventDefault(); var r = rec(f.dataset.icon); if (!r) return; H.busy(f, true); H.put('insp', r.id, Object.assign({}, r.d, { conclusion: f.conclusion.value.trim().slice(0, 8000) }), gOf(r)).then(function (ok) { H.busy(f, false); if (ok) { H.closeSheet(); H.draw(); } }); return; }
    if (f.matches('[data-irev]')) { e.preventDefault(); var r2 = rec(f.dataset.irev); var tx = f.text.value.trim(); if (!r2 || !tx) return; H.busy(f, true); var d2 = Object.assign({}, r2.d, { revs: revs(r2.d).concat([{ id: uid('rv'), n: nextRev(r2.d), date: today(), text: tx.slice(0, 160) }]) }); H.put('insp', r2.id, d2, gOf(r2)).then(function () { H.busy(f, false); H.closeSheet(); H.draw(); }); return; }
  }, true);
  /* photos and findings whose befaring is gone (deleted before 2026-12-02 took its photo round with it) are cleared once a session by someone who may – after an hour, so a befaring still on its way is never mistaken for gone */
  var SWEPT = false;
  function sweep() { if (SWEPT || !H || !H.recs) return; SWEPT = true; var all = H.recs(), now = Date.now(), gone = Object.keys(all).map(function (id) { return all[id]; }).filter(function (r) { return r && !r.del && r.d && (r.k === 'iph' || r.k === 'inf') && r.d.pi && !rec(r.d.pi) && all[r.d.pi] && all[r.d.pi].del && now - (r.t || now) > 36e5 && H.canG('insp', ''); });
    gone.reduce(function (p, r) { return p.then(function () { return H.del(r.id); }).then(function () { if (r.k === 'iph' && r.d.pf) H.fdel(r.d.pf); }); }, Promise.resolve()).then(function () { if (gone.length) H.draw(); }, function () {}); }
  /* the maintenance plan reads a befaring's tiltak (Vedlikehold, JP 2026-12-03 22:23): one line per tiltak with its part, cost, priority and why */
  function planOf(id) { var ir = rec(id); if (!ir || !ir.d) return []; var f = finds(id), out = [];
    f.forEach(function (x) { if (x.fx) return; var pr = priOf(x, f).p; tiltak(x).forEach(function (t) { if (!(+t.c) && !t.a) return; out.push({ code: x.code, part: partName(x.code, ir.d), a: t.a || x.action || '', kr: +t.c || 0, p: t.p || pr || 'y5', tg: x.tg, why: x.text || '', fid: x.id, cz: x.cz || '' }); }); });
    return out; }
  window.TeamInsp = { newFor: function (bid) { editSheet('', bid); }, planOf: planOf, ns3: function (c) { c = String(c || '').split('.')[0]; return ns3Name(c); }, inList: inList, init: function (h) { H = h; setTimeout(flush, 2000); setTimeout(sweep, 8000); }, sweep: function () { SWEPT = false; sweep(); }, list: listHtml, view: view, isNew: isNew, after: function (root) { fill(root); var ae = document.activeElement; if (document.querySelector('.t-sheet [data-iphbox]') && !(ae && ae.closest && ae.closest('.t-sheet') && /INPUT|TEXTAREA/.test(ae.tagName))) phRedraw(); },
    /* moving a befaring from cmd (B5): the inspection, its findings and photos in one file */
    importCmd: function (j) { return importCmd(j); }, report: function (id) { var r = rec(id); return r ? report(full(r)) : ''; }, flush: flush };
  /* ---------- moving from cmd: { team: 'insp2', v: 1, r: {inspection}, f: [findings], ph: { photoId: dataURL } } ---------- */
  function dataBlob(u) { var m = /^data:([^;,]+);base64,(.*)$/.exec(String(u)); if (!m) throw new Error('photo'); var bs = atob(m[2]), a = new Uint8Array(bs.length); for (var i = 0; i < bs.length; i++) a[i] = bs.charCodeAt(i); return new Blob([a], { type: m[1] }); }   /* not fetch(): Team's CSP keeps data: out of connect-src */
  function importCmd(j) {
    if (!j || !j.r || !Array.isArray(j.f)) return Promise.resolve(false);
    if (!H.canG('insp', '')) { H.toast(k('ui.ti-noacc', 'Your role does not allow this.')); return Promise.resolve(false); }
    var d = { v: 2, by: H.me().email, revs: Array.isArray(j.r.revs) ? j.r.revs.slice(0, 40) : [] }, id = uid('in');
    FK.forEach(function (x) { if (j.r[x] != null) d[x] = String(j.r[x]).slice(0, 4000); }); d.name = String(j.r.building || j.r.name || k('ui.ti-kick', 'Inspection')).slice(0, 200); if (j.r.conclusion) d.conclusion = String(j.r.conclusion).slice(0, 8000);
    return H.put('insp', id, d, '').then(function (ok) {
      if (!ok) return false;
      return j.f.reduce(function (p, x) { return p.then(function () {
        var fd = { pi: id, code: String(x.code || '').slice(0, 6), part: String(x.part || '').slice(0, 160), tg: String(x.tg == null ? '' : x.tg), kg: String(x.kg == null ? '' : x.kg), kt: x.kt || '', text: String(x.text || '').slice(0, 2000), cause: String(x.cause || '').slice(0, 400), action: String(x.action || '').slice(0, 400), when: x.when || '', cost: +x.cost > 0 ? Math.round(+x.cost) : '', at: Date.now() };
        var src = x.photo && j.ph && j.ph[x.photo];
        var ph = src ? Promise.resolve().then(function () { return dataBlob(src); }).then(function (b) { return H.send(b, '').then(function (c) { fd.photo = uid('ph'); fd.pf = { fid: c.fid, n: c.n, e: c.e }; }); }).catch(function () {}) : Promise.resolve();
        return ph.then(function () { return H.put('inf', uid('if'), fd, ''); });
      }); }, Promise.resolve()).then(function () { location.hash = '#in=' + id; H.draw(); return true; });
    });
  }
})();
