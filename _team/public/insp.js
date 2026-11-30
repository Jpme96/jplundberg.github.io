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
  var nf = { format: function (n) { return new Intl.NumberFormat(nb() ? 'nb-NO' : 'en-GB', { maximumFractionDigits: 0 }).format(n); } };
  function fmt(s, o) { if (!s) return ''; var d = new Date(String(s).slice(0, 10) + 'T12:00:00'); return isNaN(d) ? '' : d.toLocaleDateString(nb() ? 'nb-NO' : 'en-GB', o || { day: 'numeric', month: 'short' }); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function uid(p) { return (p || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  /* the NS 3451 names (the team's own names first) and the grades – as in cmd */
  var NS = window.NS3451 || [], NSM = {}; NS.forEach(function (q) { NSM[q[0]] = q; });
  function own() { try { return (window.DocHost && window.DocHost.LP && window.DocHost.LP.ownMap && window.DocHost.LP.ownMap()) || {}; } catch (e) { return {}; } }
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
  function byCode(a, b) { var x = a.code || '~', y = b.code || '~'; return x < y ? -1 : x > y ? 1 : (String(b.tg) > String(a.tg) ? 1 : -1); }
  function BTYPES() { return [['', I18N.k('ui.fdv-btype-none', '– Not set –')], ['house', I18N.k('ui.fdv-bt-house', 'Detached house')], ['semi', I18N.k('ui.fdv-bt-semi', 'Semi-detached or terraced house')], ['flat', I18N.k('ui.fdv-bt-flat', 'Apartment building')], ['cabin', I18N.k('ui.fdv-bt-cabin', 'Cabin or holiday home')],
    ['office', I18N.k('ui.fdv-bt-office', 'Office or commercial')], ['school', I18N.k('ui.fdv-bt-school', 'School or kindergarten')], ['care', I18N.k('ui.fdv-bt-care', 'Health or care building')], ['industry', I18N.k('ui.fdv-bt-industry', 'Industry or warehouse')], ['other', I18N.k('ui.fdv-bt-other', 'Other')]]; }
  function btName(k) { var q = BTYPES().filter(function (x) { return x[0] === k; })[0]; return q && k ? q[1] : ''; }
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
    var tint = { 3: '#f6e3e3', 2: '#f7efdf', 1: '#f3f5f8', 0: '#fff' }, rows = '';
    for (var k = 3; k >= 0; k--) { rows += '<tr><th>KG ' + k + '</th>'; for (var t = 0; t <= 3; t++) { var n = xs.filter(function (x) { return +x.tg === t && +x.kg === k; }).length, pr = prio({ tg: String(t), kg: String(k) }); rows += '<td class="n" style="background:' + tint[pr] + '">' + (n || '') + '</td>'; } rows += '</tr>'; }
    return '<figure class="rp-chart rp-mx"><figcaption>' + esc(I18N.k('ui.fdv-chart-matrix', 'Condition × consequence')) + '</figcaption><table class="rp-mxt"><thead><tr><th></th><th class="n">TG 0</th><th class="n">TG 1</th><th class="n">TG 2</th><th class="n">TG 3</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="rp-key"><span><i style="background:' + tint[3] + '"></i>' + esc(prioName(3)) + '</span><span><i style="background:' + tint[2] + '"></i>' + esc(prioName(2)) + '</span></p></figure>';
  }
  /* the cost summary in the conclusion: a sentence, then the totals by when, by priority and by main group */
  function costSummary(f, cost) {
    var withC = f.filter(function (x) { return +x.cost > 0; }), noC = f.filter(function (x) { return (x.tg === '2' || x.tg === '3') && !(+x.cost > 0); }).length;
    if (!cost) return noC ? '<p class="rp-small">' + esc(I18N.k('ui.fdv-no-costs', 'No cost estimates yet – {n} findings with TG 2–3 have none.', { n: noC })) + '</p>' : '';
    var kr = function (n) { return nf.format(Math.round(n)) + ' kr'; }, sum = function (fn) { return withC.filter(fn).reduce(function (a, x) { return a + +x.cost; }, 0); };
    var soon = sum(function (x) { return x.when === 'now' || x.when === 'y1'; }), hi = sum(function (x) { return prio(x) === 3; });
    var row = function (lab, v) { return v ? '<tr><td>' + esc(lab) + '</td><td class="n">' + kr(v) + '</td><td class="n">' + Math.round(v / cost * 100) + ' %</td></tr>' : ''; };
    var when = [['now', 'now'], ['y1', 'y1'], ['y5', 'y5'], ['y10', 'y10']].map(function (q) { return row(whenName(q[0]), sum(function (x) { return x.when === q[0]; })); }).join('') + row(I18N.k('ui.fdv-when-unset', 'Not set'), sum(function (x) { return !x.when; }));
    var pri = [3, 2, 1, 0].map(function (p) { return row(prioName(p), sum(function (x) { return prio(x) === p; })); }).join('') + row(I18N.k('ui.fdv-prio-unset', 'No KG set'), sum(function (x) { return prio(x) == null; }));
    var grp = NS.filter(function (q) { return q[0].length === 1; }).map(function (q) { return row(q[0] + ' ' + nsName(q[0]), sum(function (x) { return (x.code || '')[0] === q[0]; })); }).join('') + row(I18N.k('ui.ns-no-code', '– No code –'), sum(function (x) { return !x.code; }));
    var head = function (t) { return '<table class="rp-ctab"><thead><tr><th>' + esc(t) + '</th><th class="n">kr</th><th class="n">%</th></tr></thead><tbody>'; };
    return '<h3>' + esc(I18N.k('ui.fdv-cost-summary', 'Cost summary')) + '</h3><p class="rp-p">' + esc([I18N.k('ui.fdv-cost-l1', 'Estimated cost of the measures: {t} in total.', { t: kr(cost) }), soon ? I18N.k('ui.fdv-cost-l2', '{s} of it now or within a year.', { s: kr(soon) }) : '', hi ? I18N.k('ui.fdv-cost-l3', '{h} for high-priority findings.', { h: kr(hi) }) : '', withC.length === 1 ? I18N.k('ui.fdv-cost-l4a', 'One finding carries an estimate.') : I18N.k('ui.fdv-cost-l4', '{n} findings carry an estimate.', { n: withC.length })].filter(Boolean).join(' '))   /* no "0 kr now" parts */ +
      (noC ? ' ' + esc(I18N.k('ui.fdv-cost-missing', '{n} findings with TG 2–3 have no estimate yet.', { n: noC })) : '') + '</p>' +
      (function () { var n = function (h) { return (h.match(/<tr>/g) || []).length; }, t = [[I18N.k('ui.when', 'When'), when], [I18N.k('ui.priority', 'Priority'), pri], [I18N.k('ui.building-part-ns-3451', 'Building part (NS 3451)'), grp]].filter(function (q) { return n(q[1]) >= 2; });   /* a table with one row says nothing the sentence doesn't */
        return t.length ? '<div class="rp-ctabs">' + t.map(function (q) { return head(q[0]) + q[1] + '</tbody></table>'; }).join('') : '<div>'; })() + '</div>' +
      '<p class="rp-cost">' + esc(I18N.k('ui.total-cost-estimate', 'Total cost estimate')) + ': <b>' + kr(cost) + '</b></p><p class="rp-small">' + esc(I18N.k('ui.fdv-cost-note', 'Estimates are rough and meant for planning; get prices before ordering work.')) + '</p>';
  }
  /* the report after NS 3424's order: 1 the assignment, 2 the conclusion, 3 the main report (by NS 3451 code), 4 appendices (photos, grades) */
  /* the report's own, muted colours (JP 2026-11-14: the bright app colours looked childish on paper) – the app keeps its own */
  var RC = { 3: '#8f2d2d', 2: '#9a6418', 1: '#3d5a80', 0: '#4a7356', iu: '#6b7280' }, RP_PRIO = { 3: '#8f2d2d', 2: '#9a6418', 1: '#3d5a80', 0: '#4a7356' };
  function report(r) { return tr(report0(r)); }
  function tr(h) { return String(h).replace(/data-t="(ui\.[\w.-]+)">([^<]*)</g, function (m, key, en) { return 'data-t="' + key + '">' + esc(k(key, en)) + '<'; }); }
  function report0(r) {
    var f = (r.findings || []).slice().sort(byCode), me = meOf(r), L = function (k, en) { return esc(I18N.k(k, en)); };
    var by = function (t) { return f.filter(function (x) { return String(x.tg) === t; }); };
    var worst = ['3', '2', '1', '0'].filter(function (t) { return by(t).length; })[0];
    var tgb = function (t) { return '<span class="rp-tg" style="--c:' + RC[t] + '">' + TG[t][0] + '</span>'; };
    var kgb = function (x) { return x.kg != null && x.kg !== '' && KG[x.kg] ? '<span class="rp-tg rp-kg" style="--c:' + RC[x.kg] + '">' + KG[x.kg][0] + '</span>' : ''; };
    var prb = function (x) { var p = prio(x); return p == null ? '–' : '<span class="rp-pr" style="--c:' + RP_PRIO[p] + '">' + esc(prioName(p)) + '</span>'; };
    var todo = f.filter(function (x) { return x.tg === '3' || x.tg === '2'; }).sort(function (a, b) { var pa = prio(a), pb = prio(b); pa = pa == null ? -1 : pa; pb = pb == null ? -1 : pb; return pb - pa || (String(b.tg) > String(a.tg) ? 1 : String(b.tg) < String(a.tg) ? -1 : byCode(a, b)); });
    var cost = f.reduce(function (a, x) { return a + (+x.cost || 0); }, 0), dt = esc(fmt(r.date, { day: 'numeric', month: 'long', year: 'numeric' }));
    var nl = function (t) { return esc(t).replace(/\n/g, '<br>'); }, n4 = 0, nx = function () { return '4.' + (++n4) + ' '; }, n1 = 1, n1x = function () { return '1.' + (++n1) + ' '; };
    /* photos are numbered in the order they appear in the main report and shown in appendix 4.1 */
    var fno = {}; f.forEach(function (x, i) { fno[x.id] = i + 1; });   /* findings numbered in the order of the main report */
    var ph = [], phn = {}; if (RP.photos) f.forEach(function (x) { if (x.photo) { ph.push(x); phn[x.id] = ph.length; } });
    var mains = NS.filter(function (q) { return q[0].length === 1; }).map(function (q) { return q[0]; }).concat(['']);
    var grid = mains.map(function (m) { var xs = f.filter(function (x) { return (x.code || '').slice(0, 1) === m; }); return xs.length ? '<tr><td>' + esc(m ? m + ' ' + nsName(m) : I18N.k('ui.ns-no-code', '– No code –')) + '</td>' + ['3', '2', '1', '0', 'iu'].map(function (t) { var n = xs.filter(function (x) { return String(x.tg) === t; }).length; return '<td class="n">' + (n || '') + '</td>'; }).join('') + '</tr>' : ''; }).join('');
    var secs = [], seen = {};
    f.forEach(function (x) { var k = x.code ? x.code.slice(0, 2) : ''; if (!seen[k]) { seen[k] = 1; secs.push(k); } });
    /* 1 – the assignment */
    var who = [me.name, me.role].filter(Boolean).join(', ');
    var a1 = [[L('ui.fdv-no', 'Report no.'), r.no], [L('ui.client', 'Client'), r.client], [L('ui.address', 'Address'), r.address], [L('ui.date', 'Date'), dt ? fmt(r.date, { day: 'numeric', month: 'long', year: 'numeric' }) : ''], [L('ui.inspected-by', 'Inspected by'), [who, me.employer].filter(Boolean).join(' · ')],
      [L('ui.survey-level', 'Survey level (NS 3424)'), levelName(r.level || 1)], [L('ui.fdv-present', 'Present'), r.present], [L('ui.fdv-weather', 'Weather'), wxName(r.weather)]].filter(function (q) { return q[1]; });
    var b1 = [[L('ui.tb-bid', 'Building number'), r.bid], [L('ui.tb-bname', 'Building name'), r.bname], [L('ui.tb-eid', 'Property number'), r.eid], [L('ui.tb-ename', 'Property name'), r.ename], [L('ui.fdv-btype', 'Type of building'), btName(r.btype)], [L('ui.tb-bta', 'Gross area (BTA)'), r.bta ? nf.format(+r.bta) + ' m²' : ''], [L('ui.fdv-built', 'Year built'), r.built], [L('ui.fdv-renov', 'Last renovated'), r.renov], [L('ui.fdv-area', 'Usable area (BRA)'), r.area ? nf.format(+r.area) + ' m²' : ''], [L('ui.fdv-floors', 'Floors'), r.floors],
      [L('ui.fdv-structure', 'Load-bearing structure'), r.structure], [L('ui.fdv-found', 'Foundation'), r.found], [L('ui.fdv-roofc', 'Roof covering'), r.roofc], [L('ui.fdv-heat', 'Heating and ventilation'), r.heat], [L('ui.fdv-gnr', 'Gnr/bnr'), r.gnr], [L('ui.fdv-owner', 'Owner'), r.owner]].filter(function (q) { return q[1] !== '' && q[1] != null; });
    var h = '<div class="rp-cover"><header class="rp-head"><div><p class="rp-kick">' + L('ui.fdv-condition-report', 'Condition survey report') + (r.no ? ' · ' + esc(I18N.k('ui.fdv-report-no', 'Report no. {n}', { n: r.no })) : '') + (curRev(r) ? ' · Rev. ' + esc(curRev(r).n) : '') + '</p><h1>' + esc(r.building || 'Inspection') + '</h1>' +
      (r.address ? '<p class="rp-addr">' + esc(r.address) + '</p>' : '') + (r.bid || r.eid ? '<p class="rp-addr">' + esc([r.bid ? I18N.k('ui.tb-bid-s', 'Building {v}', { v: r.bid }) : '', r.eid ? I18N.k('ui.tb-eid-s', 'Property {v}', { v: r.eid }) : ''].filter(Boolean).join(' · ')) + '</p>' : '') + '</div>' +
      (worst ? '<div class="rp-worst" style="--c:' + RC[worst] + '"><small data-t="ui.worst-grade">Worst grade</small><b>' + TG[worst][0] + '</b></div>' : '') + '</header>' +
      (r.cv && r.cv.ph ? '<figure class="rp-cover-ph"><img class="rp-ph" data-rph="' + esc(r.cv.ph) + '" alt="" style="object-position:50% ' + (isFinite(+r.cv.y) ? +r.cv.y : 50) + '%"></figure>' : '') + '<table class="rp-cvt">' + [[L('ui.client', 'Client'), r.client], [L('ui.date', 'Date'), dt ? fmt(r.date, { day: 'numeric', month: 'long', year: 'numeric' }) : ''], [L('ui.fdv-no', 'Report no.'), r.no], [L('ui.fdv-revision', 'Revision'), curRev(r) ? 'Rev. ' + curRev(r).n + ' – ' + fmt(curRev(r).date, { day: 'numeric', month: 'long', year: 'numeric' }) : ''], [L('ui.inspected-by', 'Inspected by'), who], [L('ui.company', 'Company'), me.employer], [L('ui.survey-level', 'Survey level (NS 3424)'), levelName(r.level || 1)]].filter(function (q) { return q[1]; }).map(function (q) { return '<tr><th>' + q[0] + '</th><td data-noi18n>' + esc(q[1]) + '</td></tr>'; }).join('') + '</table>' +
      '<p class="rp-std">' + L('ui.fdv-std-line', 'Building parts after NS 3451, condition and consequence grades after NS 3424.') + '</p>' +
      (revs(r).length ? '<h2 class="rp-toch">' + L('ui.fdv-revisions', 'Revisions') + '</h2><table class="rp-grid rp-revt"><thead><tr><th>Rev.</th><th>' + L('ui.date', 'Date') + '</th><th>' + L('ui.fdv-rev-change', 'What changed') + '</th></tr></thead><tbody>' + revs(r).map(function (v) { return '<tr><td>' + esc(v.n) + '</td><td>' + esc(fmt(v.date, { day: 'numeric', month: 'short', year: 'numeric' })) + '</td><td data-noi18n>' + esc(v.text || '') + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
      '<h2 class="rp-toch">' + L('ui.fdv-contents', 'Contents') + '</h2><ol class="rp-toc"><li>' + L('ui.fdv-s1', 'Assignment') + '</li><li>' + L('ui.fdv-s2', 'Conclusion') + '</li><li>' + L('ui.fdv-s3', 'Main report') + '</li><li>' + L('ui.fdv-s4', 'Appendices') + '</li></ol></div>' +
      '<section class="rp-sec"><h2>1 ' + L('ui.fdv-s1', 'Assignment') + '</h2><h3>1.1 ' + L('ui.fdv-the-inspection', 'The inspection') + '</h3><table class="rp-meta rp-kv">' + a1.map(function (q) { return '<tr><th>' + q[0] + '</th><td data-noi18n>' + esc(q[1]) + '</td></tr>'; }).join('') + '</table>' +
        (b1.length || r.bnotes ? '<h3>' + n1x() + L('ui.fdv-the-building', 'The building') + '</h3>' + (b1.length ? '<table class="rp-meta rp-kv">' + b1.map(function (q) { return '<tr><th>' + q[0] + '</th><td data-noi18n>' + esc(q[1]) + '</td></tr>'; }).join('') + '</table>' : '') + (r.bnotes ? '<p class="rp-p" data-noi18n>' + nl(r.bnotes) + '</p>' : '') : '') +
        [['ui.fdv-purpose', 'Purpose and scope', r.purpose], ['ui.fdv-background', 'Background', r.intro], ['ui.fdv-limits', 'Not examined', r.limits], ['ui.fdv-docs', 'Documents received', r.docs]].filter(function (q) { return q[2]; }).map(function (q) { return '<h3>' + n1x() + L(q[0], q[1]) + '</h3><p class="rp-p" data-noi18n>' + nl(q[2]) + '</p>'; }).join('') +
        (docsOf(r).length ? '<h3>' + n1x() + L('ui.tb-docs', 'Documents it rests on') + '</h3><table class="rp-grid"><thead><tr><th>' + L('ui.tb-dk-doc', 'Document') + '</th><th>' + L('ui.tb-dk', 'Kind') + '</th><th>' + L('ui.tb-dk-ok', 'Read') + '</th></tr></thead><tbody>' + docsOf(r).map(function (x) { return '<tr><td data-noi18n>' + esc(x.n) + '</td><td>' + esc(dkName(x.k)) + '</td><td>' + esc(x.ok ? I18N.k('ui.yes', 'Yes') : I18N.k('ui.no', 'No')) + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
        '<h3>' + n1x() + L('ui.condition-grades', 'Condition grades') + '</h3><p class="rp-p">' + L('ui.fdv-grades-intro', 'Each finding is given a condition grade (TG) for what was seen, and a consequence grade (KG) for what it can lead to, after NS 3424.') + '</p><table class="rp-legend">' + ['0', '1', '2', '3', 'iu'].map(function (t) {
          return '<tr><td>' + tgb(t) + '</td><td>' + esc({ 0: I18N.k('ui.tg0-long', 'No symptoms – no signs of wear or damage.'), 1: I18N.k('ui.tg1-long', 'Small symptoms – normal wear, some maintenance may be needed.'), 2: I18N.k('ui.tg2-long', 'Medium symptoms – clear wear or damage, should be followed up.'), 3: I18N.k('ui.tg3-long', 'Large symptoms – serious damage or risk, needs action.'), iu: I18N.k('ui.tgiu-long', 'Not examined (no access).') }[t]) + '</td></tr>';
        }).join('') + '</table>' +
        '<h3>' + n1x() + L('ui.consequence-grades', 'Consequence grades') + '</h3><table class="rp-legend">' + ['0', '1', '2', '3'].map(function (k) {
          return '<tr><td>' + kgb({ kg: k }) + '</td><td>' + esc({ 0: I18N.k('ui.kg0-long', 'No consequences.'), 1: I18N.k('ui.kg1-long', 'Small consequences.'), 2: I18N.k('ui.kg2-long', 'Medium consequences.'), 3: I18N.k('ui.kg3-long', 'Large consequences – for safety, health, the environment, function or cost.') }[k]) + '</td></tr>';
        }).join('') + '</table><p class="rp-small">' + L('ui.prio-explained', 'Priority is worked out from TG × KG: 6 or more high, 3–5 medium, 1–2 low.') + '</p>' + '</section>' +
      /* 2 – the conclusion */
      '<section class="rp-sec"><h2>2 ' + L('ui.fdv-s2', 'Conclusion') + '</h2>' +
        (r.conclusion ? '<p class="rp-p rp-concl" data-noi18n>' + nl(r.conclusion) + '</p>' : '<p class="rp-p rp-muted">' + L('ui.fdv-no-conclusion', 'No conclusion written yet – add it with Conclusion above or in the inspection.') + '</p>') +
        '<h3>' + L('ui.fdv-findings-by-grade', 'Findings by condition grade') + '</h3><table class="rp-tgt"><thead><tr>' + ['3', '2', '1', '0', 'iu'].map(function (t) { return '<th>' + tgb(t) + '</th>'; }).join('') + '<th>' + L('ui.fdv-total', 'Total') + '</th></tr></thead><tbody><tr>' +
          ['3', '2', '1', '0', 'iu'].map(function (t) { return '<td><b>' + by(t).length + '</b><small>' + esc(tgName(t)) + '</small></td>'; }).join('') + '<td><b>' + f.length + '</b><small>' + L('ui.fdv-findings', 'findings') + '</small></td></tr></tbody></table>' +
        chartParts(f) + chartMatrix(f) +
        (todo.length ? '<h3 data-t="ui.what-should-be-done">What should be done</h3><table class="rp-todo"><thead><tr><th>' + L('ui.fdv-nr', 'No.') + '</th><th data-t="ui.grade">Grade</th><th>' + L('ui.priority', 'Priority') + '</th><th data-t="ui.building-part">Building part</th><th data-t="ui.finding">Finding</th><th data-t="ui.action-2">Action</th><th>' + L('ui.when', 'When') + '</th></tr></thead><tbody>' + todo.map(function (x) {
          return '<tr><td class="rp-no">' + fno[x.id] + '</td><td class="rp-grs">' + tgb(x.tg) + kgb(x) + '</td><td>' + prb(x) + '</td><td data-noi18n>' + esc(partLabel(x)) + '</td><td data-noi18n>' + esc(x.text) + '</td><td data-noi18n>' + esc(x.action || '–') + (x.cost ? '<br><small>' + nf.format(+x.cost) + ' kr</small>' : '') + '</td><td>' + esc(whenName(x.when) || '–') + '</td></tr>';
        }).join('') + '</tbody></table>' : '') +
        costSummary(f, cost) + '</section>' +
      /* 3 – the main report: one sub-section per two-digit code */
      '<section class="rp-sec rp-newpage"><h2>3 ' + L('ui.fdv-s3', 'Main report') + '</h2><p class="rp-small">' + L('ui.findings-by-ns-3451', 'Findings by building part (NS 3451)') + '</p>' + (secs.length ? secs.map(function (k, si) {
        return '<section class="rp-part"><h3>3.' + (si + 1) + ' ' + esc(k ? nsLabel(k) : I18N.k('ui.ns-no-code', '– No code –')) + '</h3>' + f.filter(function (x) { return (x.code ? x.code.slice(0, 2) : '') === k; }).map(function (x) {
          var sub = [x.code && x.code.length > 2 ? nsLabel(x.code) : '', x.part].filter(Boolean).join(' · ');
          var mt = [x.kt ? I18N.k('ui.consequence-for', 'Consequence for') + ': ' + ktName(x.kt) : '', x.when ? I18N.k('ui.when', 'When') + ': ' + whenName(x.when) : '', x.cost ? nf.format(+x.cost) + ' kr' : ''].filter(Boolean).join(' · ');
          return '<div class="rp-f"><div class="rp-gr"><span class="rp-no">' + esc(I18N.k('ui.fdv-finding-n', 'Finding {n}', { n: fno[x.id] })) + '</span><span class="rp-grs">' + tgb(x.tg) + kgb(x) + '</span>' + (prio(x) != null ? prb(x) : '') + '</div><div class="rp-ft" data-noi18n>' + (sub ? '<p class="rp-where">' + esc(sub) + '</p>' : '') + '<p>' + esc(x.text) + '</p>' +
            (x.cause ? '<p class="rp-act">' + L('ui.cause', 'Cause') + ': ' + esc(x.cause) + '</p>' : '') + (x.action ? '<p class="rp-act">' + L('ui.action-2', 'Action') + ': ' + esc(x.action) + '</p>' : '') + (mt ? '<p class="rp-act">' + esc(mt) + '</p>' : '') +
            (phn[x.id] ? '<p class="rp-act rp-phref">' + esc(I18N.k('ui.fdv-see-photo', 'See photo {n}', { n: phn[x.id] })) + '</p>' : '') + '</div></div>';
        }).join('') + '</section>';
      }).join('') : '<p data-t="ui.no-findings-were-recorded">No findings were recorded.</p>') +
        (r.notes ? '<section class="rp-part"><h3>3.' + (secs.length + 1) + ' ' + L('ui.notes', 'Notes') + '</h3><p class="rp-notes" data-noi18n>' + nl(r.notes) + '</p></section>' : '') + '</section>' +
      /* 4 – appendices */
      '<section class="rp-sec rp-newpage"><h2>4 ' + L('ui.fdv-s4', 'Appendices') + '</h2>' +
        (ph.length ? '<h3>' + nx() + L('ui.photos', 'Photos') + '</h3><div class="rp-phs">' + ph.map(function (x, i) { return '<figure class="rp-fig"><img class="rp-ph" data-rph="' + esc(x.photo) + '" alt=""><figcaption data-noi18n><b>' + esc(I18N.k('ui.fdv-photo-n', 'Photo {n}', { n: i + 1 })) + '</b> · ' + esc(I18N.k('ui.fdv-finding-n', 'Finding {n}', { n: fno[x.id] })) + ' · ' + TG[x.tg][0] + ' · ' + esc(partLabel(x)) + ' – ' + esc(x.text) + '</figcaption></figure>'; }).join('') + '</div>' : '') +
        ((grid.match(/<tr>/g) || []).length >= 3 ? '<h3>' + nx() + L('ui.fdv-grade-table', 'Grades per main group (table)') + '</h3><table class="rp-grid"><thead><tr><th>' + L('ui.building-part-ns-3451', 'Building part (NS 3451)') + '</th>' + ['3', '2', '1', '0', 'iu'].map(function (t) { return '<th class="n">' + TG[t][0] + '</th>'; }).join('') + '</tr></thead><tbody>' + grid + '</tbody></table>' : '') +
        '</section>' +
      '<footer class="rp-foot" data-noi18n>' + [esc([me.name, me.role].filter(Boolean).join(', ')), esc(me.employer || ''), r.no ? esc(I18N.k('ui.fdv-report-no', 'Report no. {n}', { n: r.no })) : '', esc(r.building || ''), dt, esc(me.email || ''), esc(me.phone || '')].filter(Boolean).join(' · ') + '</footer>';
    return h;
  }
  /* ---------- the data ---------- */
  function rec(id) { var r = H.recs()[id]; return r && !r.del && r.d ? r : null; }
  function isNew(r) { return !!(r && r.d && r.d.v === 2); }
  function finds(id) { return H.list('inf').filter(function (r) { return r.d.pi === id; }).map(function (r) { return Object.assign({ id: r.id, by: r.by }, r.d); }).sort(byCode); }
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
  function who(r, f) { var seen = {}, out = []; [r.d.by].concat(f.map(function (x) { return x.by; })).forEach(function (em) { if (em && !seen[em]) { seen[em] = 1; var n = H.realName(em); if (n) out.push(n); } }); return out; }
  function siteOf(d) { return [d.bid ? k('ui.tb-bid-s', 'Building {v}', { v: d.bid }) : '', d.eid ? k('ui.tb-eid-s', 'Property {v}', { v: d.eid }) : ''].filter(Boolean).join(' · '); }
  function listHtml(old) {
    var all = H.list('insp').filter(isNew).sort(function (a, b) { return (b.d.date || '').localeCompare(a.d.date || ''); });
    var n = function (st) { return all.filter(function (r) { return (r.d.st || '') === st; }).length; };
    var flt = ST.some(function (q) { return q[0] === IS.flt; }) ? IS.flt : 'all', mine = flt === 'all' ? all : all.filter(function (r) { return (r.d.st || '') === flt; });
    var out = '<div class="card-head"><h2 class="dc-h2-tab"><i class="bi bi-clipboard2-check"></i> ' + esc(k('ui.ti-list', 'Inspections')) + '</h2>' + (H.canG('insp', '') ? '<div class="head-actions"><button type="button" class="pill-btn" data-inew><i class="bi bi-plus-lg"></i> ' + esc(k('ui.ti-new', 'New inspection')) + '</button></div>' : '') + '</div>';
    if (all.length) out += '<div class="t-pick t-ifilt t-noprint" role="group" aria-label="' + esc(k('ui.tb-filter', 'Show')) + '">' + [['all', k('ui.tb-all', 'All'), all.length]].concat(ST.map(function (q) { return [q[0] || 'none', k(q[1], q[2]), n(q[0])]; })).map(function (q) { var v = q[0] === 'none' ? '' : q[0], on = q[0] === 'all' ? flt === 'all' : flt === v; return '<label><input type="radio" name="iflt" data-iflt="' + q[0] + '"' + (on ? ' checked' : '') + '>' + esc(q[1]) + ' <span class="t-n">' + q[2] + '</span></label>'; }).join('') + '</div>';
    var rows = mine.map(function (r) { var f = finds(r.id), w = worstOf(f), t3 = f.filter(function (x) { return String(x.tg) === '3'; }).length, pn = r.d.pid ? H.projName(r.d.pid) : '', wh = who(r, f);
      return '<li class="kit-item dx-row t-irow2"><button type="button" class="kit-main" data-iopen="' + esc(r.id) + '"><span class="kit-ic" style="--c:var(--acc)"><i class="bi bi-clipboard2-check"></i></span>' +
        '<span class="kit-x"><b>' + esc(r.d.name) + '</b><small>' + esc([r.d.no, siteOf(r.d), r.d.date ? fmt(r.d.date) : '', pn].filter(Boolean).join(' · ')) + '</small>' +
        '<span class="t-itags">' + stTag(r.d) + (locked(r) ? '<span class="stt stt-na"><i class="bi bi-lock-fill"></i> ' + esc(k('ui.tb-locked', 'Locked')) + '</span>' : '') + '<span class="stt stt-na">' + esc(f.length === 1 ? k('ui.tb-nf1', '1 finding') : k('ui.ti-nf', '{n} findings', { n: f.length })) + '</span>' + (t3 ? '<span class="stt stt-bad">' + t3 + ' TG3</span>' : w ? tgChip(w) : '') + '</span>' +
        (wh.length ? '<small class="t-iwho"><i class="bi bi-people"></i> ' + esc(wh.join(', ')) + '</small>' : '') + '</span><i class="bi bi-chevron-right fdv-go"></i></button></li>'; }).join('');
    if (rows) out += '<ul class="kit-list dx-list">' + rows + '</ul>';
    else if (all.length) out += '<p class="empty kit-empty">' + esc(k('ui.tb-none-st', 'None with this status.')) + '</p>';
    else out += '<p class="empty kit-empty">' + esc(k('ui.tb-empty', 'No inspections yet. Start with the building, then go through its parts by NS 3451 – from the last condition survey or from the list – and the report is made for you.')) + '</p>';
    if (old) out += '<p class="t-h">' + esc(k('ui.tb-old', 'Reports sent from /cmd')) + '</p><ul class="t-list">' + old + '</ul>';
    return '<div class="dc-host t-insp2"><section class="card kit-card kit-wide dc-card t-icard">' + out + '</section></div>';
  }
  /* ---------- one befaring: laid out like a project in Documentation – back, title, status, ⋯, the steps (JP 17:11 / 17:37) ---------- */
  var STEPS = [['b', 'ui.tb-s-b', 'Building'], ['p', 'ui.tb-s-p', 'Building parts'], ['r', 'ui.tb-s-r', 'Report']];
  function stepOf() { return { f: 'p', c: 'r' }[IS.tab] || (STEPS.some(function (s) { return s[0] === IS.tab; }) ? IS.tab : 'b'); }
  function view(id) {
    var r = rec(id); if (!r) return '<div class="dc-host t-insp2"><section class="card kit-card kit-wide dc-card t-icard"><p class="empty kit-empty">' + esc(k('ui.ti-gone', 'This inspection is not here (any more).')) + '</p></section></div>';
    var d = r.d, f = finds(id), lk = locked(r), ed = can('insp', r) && !lk, step = stepOf(), q = stOf(d);
    var menu = '<span class="dc-addm dc-pmenu t-imenu"><button type="button" class="icon-btn sm" data-imenu aria-expanded="' + (IS.menu === id) + '" aria-label="' + esc(k('ui.ti-kick', 'Inspection')) + '"><i class="bi bi-three-dots"></i></button><span class="dc-addlist" role="menu"' + (IS.menu === id ? '' : ' hidden') + '>' +
      (ed ? '<button type="button" class="dc-additem" role="menuitem" data-iedit="' + esc(id) + '"><i class="bi bi-pencil"></i><span>' + esc(k('ui.ti-edit-h', 'Edit the inspection')) + '<small>' + esc(k('ui.tb-edit-s', 'Name, numbers, the building, date')) + '</small></span></button>' : '') +
      (can('insp', r) && !lk ? ST.map(function (s) { return '<button type="button" class="dc-additem" role="menuitemradio" aria-checked="' + (s[0] === (d.st || '')) + '" data-ist="' + esc(id) + ':' + s[0] + '"><i class="bi bi-' + (s[0] === (d.st || '') ? 'check-circle' : 'circle') + '"></i><span>' + esc(k(s[1], s[2])) + '</span></button>'; }).join('') : '') +
      (can('insp', r) && !lk ? '<button type="button" class="dc-additem" role="menuitem" data-ilock="' + esc(id) + '"><i class="bi bi-lock"></i><span>' + esc(k('ui.tb-lock', 'Lock')) + '<small>' + esc(k('ui.tb-lock-s', 'Nothing can be changed – the report stays as it is')) + '</small></span></button>' : '') +
      (canUnlock(r) ? '<button type="button" class="dc-additem" role="menuitem" data-iunlock="' + esc(id) + '"><i class="bi bi-unlock"></i><span>' + esc(k('ui.tb-unlock', 'Unlock')) + '</span></button>' : '') +
      (can('delinsp', r) ? '<button type="button" class="dc-additem" role="menuitem" data-idel="' + esc(id) + '"><i class="bi bi-trash3"></i><span>' + esc(k('ui.tb-del', 'Delete the inspection')) + '</span></button>' : '') + '</span></span>';
    var head = '<div class="fdv-top"><button type="button" class="fdv-back" data-iback><i class="bi bi-chevron-left"></i> ' + esc(k('ui.ti-list', 'Inspections')) + '</button>' +
      '<div class="fdv-title"><h2>' + esc(d.name) + '</h2><small>' + esc([d.no, siteOf(d), d.date ? fmt(d.date, { day: 'numeric', month: 'long', year: 'numeric' }) : ''].filter(Boolean).join(' · ')) + '</small></div>' +
      '<span class="dc-verdict dc-v-' + q[3] + '">' + (lk ? '<i class="bi bi-lock-fill"></i> ' : '') + esc(k(q[1], q[2])) + '</span>' + menu + '</div>';
    var sub = { b: [siteOf(d) || d.address, k('ui.tb-s-b0', 'Fill in the building')], p: [f.length === 1 ? k('ui.tb-nf1', '1 finding') : k('ui.ti-nf', '{n} findings', { n: f.length }), k('ui.tb-s-p0', 'Nothing yet')], r: [d.conclusion ? k('ui.tb-s-r1', 'Conclusion written') : '', k('ui.tb-s-r0', 'PDF and Excel')] };
    var nav = '<nav class="dc-fsteps" role="tablist" aria-label="' + esc(k('ui.dx-steps', 'Steps')) + '">' + STEPS.map(function (s, i) { var sm = sub[s[0]]; return '<button type="button" role="tab" aria-selected="' + (s[0] === step) + '" data-istep="' + s[0] + '"><b><span class="dc-fn">' + (i + 1) + '</span><span class="dc-fname">' + esc(k(s[1], s[2])) + '</span></b><small>' + esc((s[0] === 'p' ? (f.length ? sm[0] : '') : sm[0]) || sm[1]) + '</small></button>'; }).join('') + '</nav>';
    var body = (lk ? '<div class="dc-fverd dc-v-ne t-ilocked"><b><i class="bi bi-lock-fill"></i> ' + esc(k('ui.tb-locked-h', 'Locked')) + '</b><small>' + esc(k('ui.tb-locked-by', 'Locked by {n} {d} – nothing can be changed.', { n: H.realName(d.lk.by) || d.lk.by || '', d: fmt(new Date(d.lk.at).toISOString().slice(0, 10)) })) + '</small>' + (canUnlock(r) ? '<div class="dc-facts"><button type="button" class="pill-btn ghost" data-iunlock="' + esc(id) + '"><i class="bi bi-unlock"></i> ' + esc(k('ui.tb-unlock', 'Unlock')) + '</button></div>' : '') + '</div>' : '') +
      (!lk && d.ul && d.ul.at ? '<p class="muted dc-help t-iul"><i class="bi bi-unlock"></i> ' + esc(k('ui.tb-unlocked-by', 'Unlocked by {n} {d}', { n: H.realName(d.ul.by) || d.ul.by || '', d: fmt(new Date(d.ul.at).toISOString().slice(0, 10)) })) + '</p>' : '');
    if (step === 'b') body += buildingHtml(r, ed) + fnext('p', k('ui.tb-next-p', 'Next: building parts'));
    else if (step === 'p') body += findingsHtml(r, f, ed) + fnext('r', k('ui.tb-next-r', 'Next: report'));
    else body += conclusionHtml(r, ed) + reportHtml(r);
    return '<div class="dc-host t-insp2"><section class="card kit-card kit-wide dc-card t-icard"><div class="fdv-page dc-page dc-flow" data-insp="' + esc(id) + '">' + head + nav + '<div class="fdv-body">' + body + '</div></div></section></div>';
  }
  function fnext(s, label) { return '<div class="dc-fnext"><button type="button" class="pill-btn" data-istep="' + s + '">' + esc(label) + ' <i class="bi bi-chevron-right"></i></button></div>'; }
  function findingsHtml(r, f, ed) {
    var out = ed ? '<p class="t-inew"><button type="button" class="t-btn" data-ifind="' + esc(r.id) + '">' + H.ic('plus') + esc(k('ui.add-finding', 'Add finding')) + '</button></p>' : '';
    if (!f.length) return out + '<p class="t-empty">' + esc(k('ui.ti-nofind', 'No findings yet. Add one for each thing you see – with its grade, what should be done and a photo.')) + '</p>';
    return out + '<ul class="t-ifl">' + f.map(function (x, i) {
      var sub = [x.part, x.kg !== '' && x.kg != null && KG[x.kg] ? KG[x.kg][0] : '', x.when ? whenName(x.when) : '', +x.cost ? nf.format(+x.cost) + ' kr' : ''].filter(Boolean).join(' · ');
      return '<li class="t-if"><span class="t-ifn">' + (i + 1) + '</span>' + (x.photo ? '<button type="button" class="t-ifph" data-iphoto="' + esc(x.id) + '" aria-label="' + esc(k('ui.photo', 'Photo')) + '"><img data-iph="' + esc(x.photo) + '" alt=""></button>' : '') +
        '<span class="grow"><span class="t-ifh">' + tgChip(x.tg) + ' <b>' + esc(x.code ? nsLabel(x.code) : k('ui.ns-no-code', '– No code –')) + '</b></span><span class="t-ift">' + esc(x.text) + '</span>' + (x.action ? '<small>' + esc(k('ui.action-2', 'Action')) + ': ' + esc(x.action) + '</small>' : '') + (sub ? '<small>' + esc(sub) + '</small>' : '') + (x.pq ? '<small class="t-ifq">' + esc(k('ui.ti-phwait', 'The photo waits for signal')) + '</small>' : '') + '</span>' +
        (ed ? '<span class="t-ifa"><button type="button" class="t-icon" data-ifind="' + esc(r.id) + '" data-fid="' + esc(x.id) + '" aria-label="' + esc(k('ui.edit-finding', 'Edit finding')) + '">' + H.ic('pen') + '</button><button type="button" class="t-icon" data-ifdel="' + esc(x.id) + '" aria-label="' + esc(k('ui.ti-rmf', 'Remove finding')) + '">' + H.ic('x') + '</button></span>' : '') + '</li>';
    }).join('') + '</ul>';
  }
  function kv(rows) { rows = rows.filter(function (q) { return q[1] !== '' && q[1] != null; }); return rows.length ? '<table class="fdv-kv">' + rows.map(function (q) { return '<tr><th>' + esc(q[0]) + '</th><td>' + esc(q[1]) + '</td></tr>'; }).join('') + '</table>' : ''; }
  /* step 1 – the building: the cover photo, the same numbers as a project (byggnummer, eiendomsnummer – JP 18:09), the inspection and the documents it rests on */
  var WX = function () { return [['', k('ui.ti-notset', '– Not set –')], ['dry', k('ui.tb-wx-dry', 'Dry')], ['sun', k('ui.tb-wx-sun', 'Sunny')], ['cloud', k('ui.tb-wx-cloud', 'Overcast')], ['rain', k('ui.tb-wx-rain', 'Rain')], ['snow', k('ui.tb-wx-snow', 'Snow')], ['frost', k('ui.tb-wx-frost', 'Frost')]]; };
  function wxName(v) { var q = WX().filter(function (x) { return x[0] === v; })[0]; return q && v ? q[1] : v || ''; }
  var DK = function () { return [['dwg', k('ui.tb-dk-dwg', 'Drawings')], ['fdv', 'FDV'], ['prev', k('ui.tb-dk-prev', 'Earlier report')], ['fire', k('ui.tb-dk-fire', 'Fire')], ['el', k('ui.tb-dk-el', 'Electrical')], ['vvs', k('ui.tb-dk-vvs', 'Plumbing and ventilation')], ['other', k('ui.tb-dk-other', 'Other')]]; };
  function dkName(v) { var q = DK().filter(function (x) { return x[0] === v; })[0]; return q ? q[1] : ''; }
  function dkGuess(n) { n = String(n || '').toLowerCase(); return /tegn|plan|snitt|fasade|\.dwg|drawing/.test(n) ? 'dwg' : /fdv/.test(n) ? 'fdv' : /tilstand|analyse|rapport|report/.test(n) ? 'prev' : /brann|fire/.test(n) ? 'fire' : /elektr|\bel\b|samsvar/.test(n) ? 'el' : /vvs|ventil|r[øo]r|sanit/.test(n) ? 'vvs' : 'other'; }
  function docsOf(d) { return Array.isArray(d.dl) ? d.dl : []; }
  function coverHtml(r, ed) {
    var cv = r.d.cv && r.d.cv.ph ? r.d.cv : null, y = cv && isFinite(+cv.y) ? +cv.y : 50;
    var pics = finds(r.id).filter(function (x) { return x.photo; });
    return '<h3 class="fdv-h">' + esc(k('ui.tb-cover', 'Cover photo')) + '</h3><div class="t-icover">' +
      (cv ? '<span class="t-icovf"><img data-iph="' + esc(cv.ph) + '" alt="" style="object-position:50% ' + y + '%"></span>' : '<span class="t-icovf t-icov0"><small>' + esc(k('ui.tb-cover0', 'No photo – the cover shows the address on a coloured field')) + '</small></span>') +
      (ed ? '<div class="dc-facts"><label class="pill-btn ghost dc-file"><i class="bi bi-camera"></i> ' + esc(k('ui.tb-cover-cam', 'Take photo')) + '<input type="file" accept="image/*" capture="environment" data-icover="' + esc(r.id) + '" hidden></label>' +
        '<label class="pill-btn ghost dc-file"><i class="bi bi-image"></i> ' + esc(k('ui.tb-cover-pick', 'Choose photo')) + '<input type="file" accept="image/*" data-icover="' + esc(r.id) + '" hidden></label>' +
        (pics.length ? '<button type="button" class="pill-btn ghost" data-icovfrom="' + esc(r.id) + '"><i class="bi bi-images"></i> ' + esc(k('ui.tb-cover-from', 'From the inspection')) + '</button>' : '') +
        (cv ? '<button type="button" class="text-btn" data-icovrm="' + esc(r.id) + '"><i class="bi bi-x-lg"></i> ' + esc(k('ui.tb-cover-rm', 'Remove')) + '</button>' : '') + '</div>' +
        (cv ? '<label class="t-lbl t-icovy">' + esc(k('ui.tb-cover-y', 'What shows – drag up or down')) + '<input type="range" min="0" max="100" step="1" value="' + y + '" data-icovy="' + esc(r.id) + '"></label>' : '') : '') + '</div>';
  }
  function docsHtml(r, ed) {
    var L = docsOf(r.d);
    var rows = L.map(function (x) {
      return '<li class="t-idoc"><span class="grow">' + (x.pf ? '<button type="button" class="text-btn t-idocn" data-idocopen="' + esc(r.id) + ':' + esc(x.id) + '"><i class="bi bi-file-earmark-text"></i> ' + esc(x.n) + '</button>' : '<span class="t-idocn">' + esc(x.n) + '</span>') + '</span>' +
        (ed ? '<select data-idock="' + esc(r.id) + ':' + esc(x.id) + '" aria-label="' + esc(k('ui.tb-dk', 'Kind')) + '">' + DK().map(function (q) { return '<option value="' + q[0] + '"' + (q[0] === x.k ? ' selected' : '') + '>' + esc(q[1]) + '</option>'; }).join('') + '</select>' +
          '<label class="t-idocok"><input type="checkbox" data-idocok="' + esc(r.id) + ':' + esc(x.id) + '"' + (x.ok ? ' checked' : '') + '> ' + esc(k('ui.tb-dk-ok', 'Read')) + '</label>' +
          '<button type="button" class="icon-btn sm" data-idocrm="' + esc(r.id) + ':' + esc(x.id) + '" aria-label="' + esc(k('ui.tb-dk-rm', 'Remove {n}', { n: x.n })) + '"><i class="bi bi-x-lg"></i></button>'
          : '<span class="stt stt-na">' + esc(dkName(x.k)) + '</span><span class="stt ' + (x.ok ? 'stt-ok' : 'stt-na') + '">' + esc(x.ok ? k('ui.tb-dk-ok', 'Read') : k('ui.tb-dk-no', 'Not read')) + '</span>') + '</li>';
    }).join('');
    return '<h3 class="fdv-h">' + esc(k('ui.tb-docs', 'Documents it rests on')) + ' <small class="t-iopt">' + esc(k('ui.tb-opt', 'Optional')) + '</small></h3>' +
      (rows ? '<ul class="t-idocs">' + rows + '</ul>' + '<p class="muted dc-help">' + esc(k('ui.tb-docs-n', '{n} documents · {a} read', { n: L.length, a: L.filter(function (x) { return x.ok; }).length })) + '</p>' : '<p class="muted dc-help">' + esc(k('ui.tb-docs0', 'Drawings, FDV, earlier reports – what the inspection is based on. They are listed in the report.')) + '</p>') +
      (r.d.docs ? '<p class="t-ipre">' + esc(r.d.docs) + '</p>' : '') +
      (ed ? '<div class="dc-facts"><label class="pill-btn ghost dc-file"><i class="bi bi-upload"></i> ' + esc(k('ui.tb-docs-up', 'Upload files')) + '<input type="file" multiple data-idocup="' + esc(r.id) + '" hidden></label>' +
        '<label class="pill-btn ghost dc-file"><i class="bi bi-list-ul"></i> ' + esc(k('ui.tb-docs-list', 'Document list')) + '<input type="file" accept=".xlsx,.xlsm,.csv,.txt" data-idoclist="' + esc(r.id) + '" hidden></label></div>' : '');
  }
  function buildingHtml(r, ed) {
    var d = r.d, pn = d.pid ? H.projName(d.pid) : '';
    var bl = kv([[k('ui.tb-bid', 'Building number'), d.bid], [k('ui.tb-bname', 'Building name'), d.bname], [k('ui.tb-eid', 'Property number'), d.eid], [k('ui.tb-ename', 'Property name'), d.ename], [k('ui.fdv-gnr', 'Gnr/bnr'), d.gnr], [k('ui.address', 'Address'), d.address],
      [k('ui.fdv-btype', 'Type of building'), btName(d.btype)], [k('ui.fdv-built', 'Year built'), d.built], [k('ui.fdv-renov', 'Last renovated'), d.renov], [k('ui.tb-bta', 'Gross area (BTA)'), d.bta ? nf.format(+d.bta) + ' m²' : ''], [k('ui.fdv-area', 'Usable area (BRA)'), d.area ? nf.format(+d.area) + ' m²' : ''], [k('ui.fdv-floors', 'Floors'), d.floors],
      [k('ui.fdv-structure', 'Load-bearing structure'), d.structure], [k('ui.fdv-found', 'Foundation'), d.found], [k('ui.fdv-roofc', 'Roof covering'), d.roofc], [k('ui.fdv-heat', 'Heating and ventilation'), d.heat], [k('ui.fdv-owner', 'Owner'), d.owner]]);
    var il = kv([[k('ui.fdv-no', 'Report no.'), d.no], [k('ui.date', 'Date'), fmt(d.date, { day: 'numeric', month: 'long', year: 'numeric' })], [k('ui.survey-level', 'Survey level (NS 3424)'), levelName(d.level || 1)], [k('ui.tb-scope', 'Scope'), k('ui.tb-scope-v', 'The common areas')], [k('ui.client', 'Client'), d.client], [k('ui.fdv-present', 'Present'), d.present], [k('ui.fdv-weather', 'Weather'), wxName(d.weather)], [k('ui.ti-by', 'Done by'), d.by ? H.realName(d.by) : ''], [k('ui.ti-proj', 'Project (optional)').replace(/ \(.*\)$/, ''), pn]]);
    var out = coverHtml(r, ed) + '<h3 class="fdv-h">' + esc(k('ui.fdv-the-building', 'The building')) + '</h3>' + (bl || '<p class="muted dc-help">' + esc(k('ui.ti-nob', 'Nothing about the building yet.')) + '</p>') +
      '<h3 class="fdv-h">' + esc(k('ui.fdv-the-inspection', 'The inspection')) + '</h3>' + il;
    [['ui.fdv-bnotes', 'About the building', d.bnotes], ['ui.fdv-purpose', 'Purpose and scope', d.purpose], ['ui.fdv-limits', 'Not examined', d.limits], ['ui.notes', 'Notes', d.notes]].forEach(function (q) { if (q[2]) out += '<h3 class="fdv-h">' + esc(k(q[0], q[1])) + '</h3><p class="t-ipre">' + esc(q[2]) + '</p>'; });
    if (ed) out += '<div class="fdv-acts"><button type="button" class="pill-btn ghost" data-iedit="' + esc(r.id) + '"><i class="bi bi-pencil"></i> ' + esc(k('ui.tb-edit-b', 'Edit the building and the inspection')) + '</button></div>';
    return out + docsHtml(r, ed);
  }
  function conclusionHtml(r, ed) {
    var d = r.d, out = '<p class="t-h">' + esc(k('ui.fdv-conclusion', 'Conclusion')) + '</p>' + (d.conclusion ? '<p class="t-ipre">' + esc(d.conclusion) + '</p>' : '<p class="t-small">' + esc(k('ui.ti-nocon', 'No conclusion yet – your overall assessment: the state of the building and what matters most.')) + '</p>') +
      (ed ? '<p><button type="button" class="t-btn ghost" data-icon="' + esc(r.id) + '">' + esc(d.conclusion ? k('ui.ti-edit', 'Edit') : k('ui.ti-write', 'Write the conclusion')) + '</button></p>' : '');
    out += '<p class="t-h">' + esc(k('ui.fdv-revisions', 'Revisions')) + '</p>' + (revs(d).length ? '<ul class="t-list">' + revs(d).map(function (v) { return '<li><span class="grow"><span>Rev. ' + esc(v.n) + ' · ' + esc(fmt(v.date)) + '</span><small>' + esc(v.text) + '</small></span>' + (ed ? '<button type="button" class="t-icon" data-irevdel="' + esc(r.id) + ':' + esc(v.id) + '" aria-label="' + esc(k('ui.delete', 'Delete')) + '">' + H.ic('x') + '</button>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="t-small">' + esc(k('ui.ti-norev', 'No revisions – the report is the first version.')) + '</p>');
    if (ed) out += '<form class="t-form t-irev" data-irev="' + esc(r.id) + '"><label class="t-lbl">' + esc(k('ui.ti-revnew', 'New revision {n} – what changed', { n: nextRev(d) })) + '<input name="text" maxlength="160" required></label><button class="t-btn" type="submit">' + esc(k('ui.ti-revadd', 'Add the revision')) + '</button></form>';
    return out;
  }
  var RPC = { key: '', html: '' };
  function reportHtml(r) {
    var x = full(r), sig = JSON.stringify([x, RP.photos, nb()]);
    if (RPC.key !== sig) { RPC.key = sig; RPC.html = report(x); }
    return '<div class="t-irep t-noprint"><label class="t-small"><input type="checkbox" data-irph' + (RP.photos ? ' checked' : '') + '> ' + esc(k('ui.ti-rpph', 'Photos in the report')) + '</label><button type="button" class="t-btn" data-ipdf="' + esc(r.id) + '">' + esc(k('ui.fdv-make-pdf', 'Make PDF')) + '</button></div>' +
      '<article class="rp-doc rp-inline dc-host t-insp">' + RPC.html + '</article>';
  }
  /* the person on the report: who made the befaring, in the team's name (JP 2026-11-30: the team's name at the top) */
  function meOf(r) { return { name: r.by ? H.realName(r.by) : '', role: '', employer: H.teamName(), email: '', phone: '' }; }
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
  function fill(root) {
    [].forEach.call((root || document).querySelectorAll('img[data-iph]'), function (im) {
      var id = im.dataset.iph; if (PH[id]) { if (im.src !== PH[id]) im.src = PH[id]; return; }
      var x = allFinds()[id]; if (!x) return; photoBlob(x).then(function (b) { if (!b) return; PH[id] = PH[id] || URL.createObjectURL(b); [].forEach.call(document.querySelectorAll('img[data-iph="' + id + '"]'), function (y) { y.src = PH[id]; }); });
    });
    [].forEach.call((root || document).querySelectorAll('img[data-rph]'), function (im) {
      var x = allFinds()[im.dataset.rph]; if (!x) return; photoBlob(x).then(function (b) { if (!b) return; var id = im.dataset.rph; PH[id] = PH[id] || URL.createObjectURL(b); im.src = PH[id]; });
    });
  }
  function allFinds() { var m = {}; H.list('inf').forEach(function (r) { if (r.d.photo) m[r.d.photo] = Object.assign({ id: r.id }, r.d); }); H.list('insp').forEach(function (r) { var cv = r.d && r.d.cv; if (cv && cv.ph && !m[cv.ph]) m[cv.ph] = { id: r.id, photo: cv.ph, pf: cv.pf }; }); return m; }   /* the cover photos too */
  /* send what waited: each photo, then its finding gets the file */
  var flushing = false;
  function flush() {
    if (flushing || !navigator.onLine) return Promise.resolve(); flushing = true;
    return qGet().then(function (q) {
      return q.reduce(function (pr, e) { return pr.then(function (left) {
        if (e.ci) { var rc = rec(e.ci); if (!rc) return left; return H.send(e.b, e.g || '').then(function (c) { var dc = JSON.parse(JSON.stringify(rc.d)); if (!dc.cv || dc.cv.ph !== e.ph) return left; dc.cv.pf = { fid: c.fid, n: c.n, e: c.e }; delete dc.cv.pq; return H.put('insp', e.ci, dc, e.g || '').then(function () { return left; }); }, function () { return left.concat([e]); }); }   /* a cover photo that waited */
        var r = rec(e.fi) || H.recs()[e.fi]; if (!r || r.del || !r.d) return left;
        return H.send(e.b, e.g || '').then(function (c) { var d = Object.assign({}, r.d, { pf: { fid: c.fid, n: c.n, e: c.e } }); delete d.pq; return H.put('inf', e.fi, d, e.g || '').then(function () { return left; }); }, function () { return left.concat([e]); });
      }); }, Promise.resolve([])).then(function (left) { return qSet(left).then(function () { if (left.length !== q.length) H.draw(); }); });
    }).catch(function () {}).then(function () { flushing = false; });
  }
  window.addEventListener('online', function () { setTimeout(flush, 1500); });
  /* ---------- the forms (sheets, so a redraw never takes what you are typing) ---------- */
  function sel(name, list, cur, first) { return '<select name="' + name + '">' + (first != null ? '<option value="">' + esc(first) + '</option>' : '') + list.map(function (q) { return '<option value="' + esc(q[0]) + '"' + (String(q[0]) === String(cur == null ? '' : cur) ? ' selected' : '') + '>' + esc(q[1]) + '</option>'; }).join('') + '</select>'; }
  function inp(name, label, v, o) { o = o || {}; return '<label class="t-lbl">' + esc(label) + (o.area ? '<textarea name="' + name + '" rows="' + (o.rows || 3) + '" maxlength="4000"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + esc(v || '') + '</textarea>' : '<input name="' + name + '"' + (o.type ? ' type="' + o.type + '"' : '') + (o.num ? ' inputmode="decimal"' : '') + ' maxlength="200" value="' + esc(v || '') + '"' + (o.req ? ' required' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>') + '</label>'; }
  function editSheet(id) {
    var r = id ? rec(id) : null, d = r ? r.d : { no: nextNo(), date: today(), level: '1' };
    var pick = H.projects(), pdis = r && r.d.pid;
    var wx = WX(); if (d.weather && !wx.some(function (q) { return q[0] === d.weather; })) wx.push([d.weather, d.weather]);
    H.sheet('<h2>' + esc(r ? k('ui.ti-edit-h', 'Edit the inspection') : k('ui.ti-new', 'New inspection')) + '</h2><form class="t-form t-iform" data-iform="' + esc(id || '') + '">' +
      inp('name', k('ui.ti-bld', 'Building'), d.name, { req: 1, ph: k('ui.ti-bld-ph', 'Building or property, e.g. Storgata 12') }) +
      '<label class="t-lbl">' + esc(k('ui.ti-proj', 'Project (optional)')) + '<select name="pid"' + (pdis ? ' disabled' : '') + '><option value="">' + esc(k('ui.ti-noproj', 'No project – the whole team')) + '</option>' + pick.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === d.pid ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select>' + (pdis ? '<small>' + esc(k('ui.ti-projfix', 'Who sees it follows this project.')) + '</small>' : '<small>' + esc(k('ui.tb-projhelp', 'With a project, only those with access to it see the inspection – and its building and property numbers are filled in.')) + '</small>') + '</label>' +
      '<p class="t-h">' + esc(k('ui.fdv-the-building', 'The building')) + '</p><div class="t-igrid">' +
      inp('bid', k('ui.tb-bid', 'Building number'), d.bid, { num: 1 }) + inp('bname', k('ui.tb-bname', 'Building name'), d.bname) + inp('eid', k('ui.tb-eid', 'Property number'), d.eid) + inp('ename', k('ui.tb-ename', 'Property name'), d.ename) +
      inp('gnr', k('ui.fdv-gnr', 'Gnr/bnr'), d.gnr) + inp('address', k('ui.address', 'Address'), d.address) +
      '<label class="t-lbl">' + esc(k('ui.fdv-btype', 'Type of building')) + sel('btype', BTYPES(), d.btype || '') + '</label>' + inp('built', k('ui.fdv-built', 'Year built'), d.built, { num: 1 }) + inp('renov', k('ui.fdv-renov', 'Last renovated'), d.renov) +
      inp('bta', k('ui.tb-bta', 'Gross area (BTA)'), d.bta, { num: 1 }) + inp('area', k('ui.fdv-area', 'Usable area (BRA)'), d.area, { num: 1 }) + inp('floors', k('ui.fdv-floors', 'Floors'), d.floors) +
      inp('structure', k('ui.fdv-structure', 'Load-bearing structure'), d.structure) + inp('found', k('ui.fdv-found', 'Foundation'), d.found) + inp('roofc', k('ui.fdv-roofc', 'Roof covering'), d.roofc) + inp('heat', k('ui.fdv-heat', 'Heating and ventilation'), d.heat) + inp('owner', k('ui.fdv-owner', 'Owner'), d.owner) + '</div>' +
      '<p class="t-h">' + esc(k('ui.fdv-the-inspection', 'The inspection')) + '</p><div class="t-igrid">' +
      inp('no', k('ui.fdv-no', 'Report no.'), d.no) + inp('date', k('ui.date', 'Date'), d.date, { type: 'date', req: 1 }) + inp('client', k('ui.client', 'Client'), d.client) +
      '<label class="t-lbl">' + esc(k('ui.survey-level', 'Survey level (NS 3424)')) + sel('level', [['1', levelName(1)], ['2', levelName(2)], ['3', levelName(3)]], d.level || '1') + '</label>' +
      inp('present', k('ui.fdv-present', 'Present'), d.present) + '<label class="t-lbl">' + esc(k('ui.fdv-weather', 'Weather')) + sel('weather', wx, d.weather || '') + '</label></div>' +
      inp('bnotes', k('ui.fdv-bnotes', 'About the building'), d.bnotes, { area: 1, rows: 2 }) + inp('purpose', k('ui.fdv-purpose', 'Purpose and scope'), d.purpose, { area: 1, rows: 2, ph: k('ui.tb-purpose-ph', 'The common areas of the building …') }) + inp('limits', k('ui.fdv-limits', 'Not examined'), d.limits, { area: 1, rows: 2 }) + inp('notes', k('ui.notes', 'Notes'), d.notes, { area: 1, rows: 2 }) +
      '<div class="t-irow"><button class="t-btn" type="submit">' + esc(k('ui.save', 'Save')) + '</button></div></form>', 't-isheet');
  }
  var FK = ['name', 'no', 'date', 'address', 'client', 'level', 'present', 'weather', 'btype', 'built', 'renov', 'bta', 'area', 'floors', 'structure', 'found', 'roofc', 'heat', 'gnr', 'owner', 'bnotes', 'purpose', 'limits', 'docs', 'notes', 'bid', 'bname', 'eid', 'ename'];
  function saveEdit(f) {
    var id = f.dataset.iform, r = id ? rec(id) : null, d = Object.assign({}, r ? r.d : { v: 2, by: H.me().email, revs: [], st: '' });
    if (r && locked(r)) return;
    FK.forEach(function (x) { if (f[x]) d[x] = String(f[x].value || '').trim().slice(0, /notes|purpose|limits|docs/.test(x) ? 4000 : 200); });
    if (!d.name) return; if (!r || !r.d.pid) d.pid = f.pid ? f.pid.value : '';
    var nid = id || uid('in'), g = d.pid ? H.gOfPid(d.pid) : '';
    if (!H.canG('insp', g)) { H.toast(k('ui.ti-noacc', 'Your role does not allow this.')); return; }
    H.busy(f, true);
    H.put('insp', nid, d, g).then(function (ok) { if (!ok) { H.busy(f, false); return; } H.closeSheet(); if (!id) { IS.tab = 'b'; location.hash = '#in=' + nid; } else H.draw(); });
  }
  /* a project chosen in the form fills in its building and property numbers (only the empty fields) */
  function fromProject(f) {
    var p = H.projects().filter(function (x) { return x.id === f.pid.value; })[0]; if (!p) return;
    [['bid', p.bid], ['bname', p.bname], ['eid', p.eid], ['ename', p.ename], ['no', ''], ['name', p.bname || p.name]].forEach(function (q) { if (q[1] && f[q[0]] && !String(f[q[0]].value || '').trim()) f[q[0]].value = q[1]; });
  }
  /* saving a befaring's own fields (status, lock, cover, documents) – the record as it is now plus the change */
  function patch(id, fn) { var r = rec(id); if (!r) return Promise.resolve(false); var d = JSON.parse(JSON.stringify(r.d)); if (fn(d) === false) return Promise.resolve(false); return H.put('insp', id, d, gOf(r)).then(function (ok) { H.draw(); return ok; }); }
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
    H.sheet('<h2>' + esc(k('ui.fdv-conclusion', 'Conclusion')) + '</h2><form class="t-form" data-icon="' + esc(id) + '">' + inp('conclusion', k('ui.ti-con-l', 'Your overall assessment – the state of the building and what matters most'), r.d.conclusion, { area: 1, rows: 8 }) + '<div class="t-irow"><button class="t-btn" type="submit">' + esc(k('ui.save', 'Save')) + '</button></div></form>', 't-isheet');
  }
  var TGL = function () { return [['3', 'TG 3 – ' + tgName('3')], ['2', 'TG 2 – ' + tgName('2')], ['1', 'TG 1 – ' + tgName('1')], ['0', 'TG 0 – ' + tgName('0')], ['iu', 'TG IU – ' + tgName('iu')]]; };
  function codeList() { var o = own(), L0 = NS.filter(function (q) { return q[0].length === 2; }).map(function (q) { return [q[0], q[0] + ' ' + nsName(q[0])]; }); Object.keys(o).filter(function (c) { return c.length >= 3; }).sort().forEach(function (c) { L0.push([c, c + ' ' + o[c]]); }); return L0.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }); }
  function findSheet(pi, fid) {
    var r = rec(pi); if (!r) return; var x = fid ? finds(pi).filter(function (y) { return y.id === fid; })[0] || {} : { tg: '2' };
    var cl = codeList(), known = cl.some(function (q) { return q[0] === x.code; });
    H.sheet('<h2>' + esc(fid ? k('ui.edit-finding', 'Edit finding') : k('ui.add-finding', 'Add finding')) + '</h2><form class="t-form t-ifform" data-ifform="' + esc(pi) + '" data-fid="' + esc(fid || '') + '">' +
      '<div class="t-igrid"><label class="t-lbl">' + esc(k('ui.building-part-ns-3451', 'Building part (NS 3451)')) + sel('code', cl.concat(x.code && !known ? [[x.code, x.code + ' ' + nsName(x.code)]] : []), x.code || '', k('ui.ns-no-code', '– No code –')) + '</label>' +
      inp('code3', k('ui.ti-code3', 'Or type a code (e.g. 263)'), '', { num: 1 }) + inp('part', k('ui.ti-part', 'Where / which part'), x.part, { ph: k('ui.ti-part-ph', 'E.g. bathroom 2nd floor, north wall') }) +
      '<label class="t-lbl">' + esc(k('ui.ti-tg', 'Condition grade (TG)')) + sel('tg', TGL(), x.tg || '2') + '</label>' +
      '<label class="t-lbl">' + esc(k('ui.ti-kg', 'Consequence grade (KG)')) + sel('kg', [['3', kgName(3)], ['2', kgName(2)], ['1', kgName(1)], ['0', kgName(0)]], x.kg, k('ui.ti-notset', '– Not set –')) + '</label>' +
      '<label class="t-lbl">' + esc(k('ui.consequence-for', 'Consequence for')) + sel('kt', ['safety', 'health', 'env', 'cost', 'use', 'look'].map(function (q) { return [q, ktName(q)]; }), x.kt, k('ui.ti-notset', '– Not set –')) + '</label></div>' +
      inp('text', k('ui.ti-seen', 'What was seen'), x.text, { area: 1, rows: 3 }) + inp('cause', k('ui.cause', 'Cause'), x.cause) + inp('action', k('ui.action-2', 'Action'), x.action) +
      '<div class="t-igrid"><label class="t-lbl">' + esc(k('ui.when', 'When')) + sel('when', ['now', 'y1', 'y5', 'y10'].map(function (q) { return [q, whenName(q)]; }), x.when, k('ui.ti-notset', '– Not set –')) + '</label>' + inp('cost', k('ui.ti-cost', 'Cost estimate (kr)'), x.cost, { num: 1 }) + '</div>' +
      '<label class="t-lbl t-iphl">' + esc(k('ui.photo', 'Photo')) + (x.photo ? '<span class="t-iphnow"><img data-iph="' + esc(x.photo) + '" alt=""><small>' + esc(k('ui.ti-phkeep', 'A new photo replaces this one')) + '</small></span>' : '') + '<input type="file" name="photo" accept="image/*"></label>' +
      '<div class="t-irow"><button class="t-btn" type="submit">' + esc(k('ui.save', 'Save')) + '</button></div></form>', 't-isheet');
    fill(document.querySelector('.t-sheet'));
  }
  function saveFind(f) {
    var pi = f.dataset.ifform, fid = f.dataset.fid, r = rec(pi); if (!r) return;
    var text = f.text.value.trim(); if (!text) { f.text.focus(); f.text.classList.add('t-need'); return; }
    var old = fid ? (H.recs()[fid] || {}).d || {} : {}, g = gOf(r);
    var c3 = String(f.code3.value || '').replace(/\D/g, '').slice(0, 4), cost = parseFloat(String(f.cost.value || '').replace(/\s/g, '').replace(',', '.'));
    var d = Object.assign({}, old, { pi: pi, code: c3 || f.code.value, part: f.part.value.trim().slice(0, 160), tg: f.tg.value, kg: f.kg.value, kt: f.kt.value, text: text.slice(0, 2000), cause: f.cause.value.trim().slice(0, 400), action: f.action.value.trim().slice(0, 400), when: f.when.value, cost: isFinite(cost) && cost > 0 ? Math.round(cost) : '', at: old.at || Date.now() });
    var file = f.photo.files && f.photo.files[0], id = fid || uid('if');
    H.busy(f, true);
    var go = file ? shrink(file).then(function (b) {
      var ph = uid('ph');
      return H.send(b, g).then(function (c) { d.photo = ph; d.pf = { fid: c.fid, n: c.n, e: c.e }; delete d.pq; PHP[ph] = Promise.resolve(b); },
        function () { d.photo = ph; d.pf = null; d.pq = 1; PHP[ph] = Promise.resolve(b); return qGet().then(function (q) { return qSet(q.concat([{ ph: ph, fi: id, g: g, b: b }])); }); });   /* no signal: the photo waits on this phone */
    }, function () { H.toast(k('ui.ti-phbad', 'That photo could not be read.')); }) : Promise.resolve();
    go.then(function () { return H.put('inf', id, d, g); }).then(function (ok) { H.busy(f, false); if (ok) { H.closeSheet(); H.draw(); } });
  }
  /* ---------- the PDF ---------- */
  function makePdf(id) {
    var r = rec(id); if (!r) return; var x = full(r), me = meOf(r.d);
    var foot = [me.name, me.employer, x.no ? k('ui.fdv-report-no', 'Report no. {n}', { n: x.no }) + (curRev(x) ? ' Rev. ' + curRev(x).n : '') : '', x.name].filter(Boolean).join(' · ');
    var name = ((x.no ? x.no + ' ' : '') + k('ui.fdv-file-name', 'Condition report') + ' ' + (x.name || '')).replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim() + '.pdf';
    var map = allFinds(); window.PagedPdf.photo = function (ph) { return photoBlob(map[ph]); };
    H.toast(k('ui.fdv-making-pdf', 'Making the PDF …'));
    return window.FdvPdf.html(report(x), foot, name).then(function (file) { var tt = document.getElementById('toast'); if (tt) tt.classList.remove('on'); window.PagedPdf.view(file); }, function () { H.toast(k('ui.fdv-pdf-failed', 'The PDF could not be made – check the connection the first time (the PDF tool is fetched once).')); });
  }
  /* ---------- taps ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target, b;
    if (!H) return;
    var mo = document.querySelector('.t-imenu .dc-addlist:not([hidden])'); if (mo && !t.closest('.t-imenu')) { IS.menu = ''; mo.hidden = true; var mb = document.querySelector('.t-imenu [data-imenu]'); if (mb) mb.setAttribute('aria-expanded', 'false'); }   /* a tap elsewhere closes ⋯ */
    if ((b = t.closest('[data-iopen]'))) { location.hash = '#in=' + b.dataset.iopen; return; }
    if ((b = t.closest('[data-iback]'))) { IS.menu = ''; location.hash = '#insp'; return; }
    if ((b = t.closest('[data-imenu]'))) { var pid0 = (b.closest('[data-insp]') || {}).dataset; pid0 = pid0 && pid0.insp; IS.menu = IS.menu === pid0 ? '' : pid0; var lst = b.parentNode.querySelector('.dc-addlist'); if (lst) lst.hidden = IS.menu !== pid0; b.setAttribute('aria-expanded', String(IS.menu === pid0)); return; }
    if ((b = t.closest('[data-istep]'))) { IS.tab = b.dataset.istep; IS.menu = ''; try { sessionStorage.setItem('team.inspTab', IS.tab); } catch (x) {} H.draw(); window.scrollTo(0, 0); return; }
    if ((b = t.closest('[data-ist]'))) { var sq = b.dataset.ist.split(':'); IS.menu = ''; patch(sq[0], function (d) { if (d.lk && d.lk.at) return false; d.st = sq[1]; }); return; }
    if ((b = t.closest('[data-ilock]'))) { IS.menu = ''; var lid = b.dataset.ilock; patch(lid, function (d) { d.lk = { by: H.me().email, at: Date.now() }; }).then(function (ok) { if (ok) H.toast(k('ui.tb-locked-t', 'Locked – nothing can be changed until it is unlocked.')); }); return; }
    if ((b = t.closest('[data-iunlock]'))) { IS.menu = ''; var ur = rec(b.dataset.iunlock); if (!ur || !canUnlock(ur)) return; patch(ur.id, function (d) { delete d.lk; d.ul = { by: H.me().email, at: Date.now() }; }); return; }
    if ((b = t.closest('[data-icovfrom]'))) { coverFrom(b.dataset.icovfrom); return; }
    if ((b = t.closest('[data-icovuse]'))) { var cu = b.dataset.icovuse.split(':'), cx = finds(cu[0]).filter(function (y) { return y.id === cu[1]; })[0]; if (!cx) return; H.closeSheet(); patch(cu[0], function (d) { d.cv = { ph: cx.photo, pf: cx.pf || null, y: 50, fi: cx.id }; }); return; }
    if ((b = t.closest('[data-icovrm]'))) { var cr = rec(b.dataset.icovrm); if (!cr || !cr.d.cv) return; var keepC = cr.d.cv; patch(cr.id, function (d) { delete d.cv; }).then(function (ok) { if (!ok) return; var back0 = false; H.undo(k('ui.tb-cover-gone', 'Cover photo removed'), function () { back0 = true; patch(cr.id, function (d) { d.cv = keepC; }); }); setTimeout(function () { if (!back0 && keepC.pf && !keepC.fi) H.fdel(keepC.pf); }, 12000); }); return; }
    if ((b = t.closest('[data-idocopen]'))) { var dq = b.dataset.idocopen.split(':'), dr = rec(dq[0]), dx = dr && docsOf(dr.d).filter(function (y) { return y.id === dq[1]; })[0]; if (!dx || !dx.pf) return; H.getFile({ fid: dx.pf.fid, n: dx.pf.n, e: dx.pf.e, name: dx.n, type: dx.ty || '' }).then(function (bl) { H.view(bl instanceof File ? bl : new File([bl], dx.n, { type: dx.ty || bl.type || '' }), dkName(dx.k)); }, function () { H.toast(k('ui.tb-docs-bad', 'That file could not be read.')); }); return; }
    if ((b = t.closest('[data-idocrm]'))) { var rq = b.dataset.idocrm.split(':'), rr0 = rec(rq[0]); if (!rr0) return; var gone = docsOf(rr0.d).filter(function (y) { return y.id === rq[1]; })[0]; if (!gone) return; patch(rq[0], function (d) { d.dl = docsOf(d).filter(function (y) { return y.id !== rq[1]; }); }).then(function (ok) { if (!ok) return; var back1 = false; H.undo(k('ui.tb-dk-gone', 'Document removed'), function () { back1 = true; patch(rq[0], function (d) { d.dl = docsOf(d).concat([gone]); }); }); setTimeout(function () { if (!back1 && gone.pf) H.fdel(gone.pf); }, 12000); }); return; }
    if ((b = t.closest('[data-inew]'))) { editSheet(''); return; }
    if ((b = t.closest('[data-iedit]'))) { editSheet(b.dataset.iedit); return; }
    if ((b = t.closest('button[data-icon]'))) { conSheet(b.dataset.icon); return; }
    if ((b = t.closest('[data-ifind]'))) { findSheet(b.dataset.ifind, b.dataset.fid || ''); return; }
    if ((b = t.closest('[data-iphoto]'))) { var x = (H.recs()[b.dataset.iphoto] || {}).d; if (x) photoBlob(x).then(function (bl) { if (bl) H.view(new File([bl], (x.code || 'photo') + '.jpg', { type: 'image/jpeg' }), partLabel(x)); }); return; }
    if ((b = t.closest('[data-ipdf]'))) { makePdf(b.dataset.ipdf); return; }
    if ((b = t.closest('[data-ifdel]'))) { var fr = H.recs()[b.dataset.ifdel]; if (!fr || !fr.d) return; var keep = Object.assign({}, fr.d), pr = rec(fr.d.pi), g0 = gOf(pr);
      H.del(fr.id).then(function (ok) { if (!ok) return; H.draw(); H.undo(k('ui.ti-frm', 'Finding removed'), function () { H.put('inf', fr.id, keep, g0).then(function () { H.draw(); }); }); }); return; }
    if ((b = t.closest('[data-idel]'))) { var ir = rec(b.dataset.idel); if (!ir) return;
      H.sure(k('ui.ti-delq', 'Delete the inspection “{n}” with its findings and photos? This cannot be undone.', { n: ir.d.name })).then(function (yes) { if (!yes) return;
        var fs = finds(ir.id); fs.reduce(function (p, x) { return p.then(function () { if (x.pf && x.pf.fid) H.fdel(x.pf); return H.del(x.id); }); }, Promise.resolve()).then(function () { if (ir.d.cv && ir.d.cv.pf && !ir.d.cv.fi) H.fdel(ir.d.cv.pf); docsOf(ir.d).forEach(function (x) { if (x.pf) H.fdel(x.pf); }); return H.del(ir.id); }).then(function () { IS.menu = ''; location.hash = '#insp'; H.draw(); }); }); return; }
    if ((b = t.closest('[data-irevdel]'))) { var q = b.dataset.irevdel.split(':'), rr = rec(q[0]); if (!rr) return; var d0 = Object.assign({}, rr.d, { revs: revs(rr.d).filter(function (v) { return v.id !== q[1]; }) }); H.put('insp', rr.id, d0, gOf(rr)).then(function () { H.draw(); }); return; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!H) return;
    if (t.matches('[data-itab]')) { IS.tab = t.dataset.itab; try { sessionStorage.setItem('team.inspTab', IS.tab); } catch (x) {} H.draw(); return; }
    if (t.matches('[data-iflt]')) { IS.flt = t.dataset.iflt === 'none' ? '' : t.dataset.iflt; try { sessionStorage.setItem('team.inspFlt', IS.flt); } catch (x) {} H.draw(); return; }
    if (t.matches('[data-icover]')) { var cf = t.files && t.files[0]; if (cf) setCover(t.dataset.icover, cf); t.value = ''; return; }
    if (t.matches('[data-icovy]')) { var yv = Math.max(0, Math.min(100, Math.round(+t.value))); patch(t.dataset.icovy, function (d) { if (!d.cv) return false; d.cv.y = yv; }); return; }
    if (t.matches('[data-idock]')) { var kq = t.dataset.idock.split(':'), kv0 = t.value; patch(kq[0], function (d) { d.dl = docsOf(d).map(function (y) { return y.id === kq[1] ? Object.assign({}, y, { k: kv0 }) : y; }); }); return; }
    if (t.matches('[data-idocok]')) { var oq = t.dataset.idocok.split(':'), ov = t.checked; patch(oq[0], function (d) { d.dl = docsOf(d).map(function (y) { return y.id === oq[1] ? Object.assign({}, y, { ok: ov }) : y; }); }); return; }
    if (t.matches('[data-idocup]')) { docsUp(t.dataset.idocup, t.files); t.value = ''; return; }
    if (t.matches('[data-idoclist]')) { var lf = t.files && t.files[0]; if (lf) docsList(t.dataset.idoclist, lf); t.value = ''; return; }
    if (t.matches('form[data-iform] select[name=pid]')) { fromProject(t.form); return; }
    if (t.matches('[data-irph]')) { RP.photos = t.checked; H.draw(); return; }
  });
  document.addEventListener('input', function (e) { var t = e.target; if (!H || !t.matches || !t.matches('[data-icovy]')) return; var im = t.closest('.t-icover'); im = im && im.querySelector('img'); if (im) im.style.objectPosition = '50% ' + t.value + '%'; });   /* the cover follows the slider while you drag */
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!H || !f.matches) return;
    if (f.matches('[data-iform]')) { e.preventDefault(); saveEdit(f); return; }
    if (f.matches('[data-ifform]')) { e.preventDefault(); saveFind(f); return; }
    if (f.matches('form[data-icon]')) { e.preventDefault(); var r = rec(f.dataset.icon); if (!r) return; H.busy(f, true); H.put('insp', r.id, Object.assign({}, r.d, { conclusion: f.conclusion.value.trim().slice(0, 8000) }), gOf(r)).then(function (ok) { H.busy(f, false); if (ok) { H.closeSheet(); H.draw(); } }); return; }
    if (f.matches('[data-irev]')) { e.preventDefault(); var r2 = rec(f.dataset.irev); var tx = f.text.value.trim(); if (!r2 || !tx) return; H.busy(f, true); var d2 = Object.assign({}, r2.d, { revs: revs(r2.d).concat([{ id: uid('rv'), n: nextRev(r2.d), date: today(), text: tx.slice(0, 160) }]) }); H.put('insp', r2.id, d2, gOf(r2)).then(function () { H.busy(f, false); H.draw(); }); return; }
  }, true);
  window.TeamInsp = { init: function (h) { H = h; setTimeout(flush, 2000); }, list: listHtml, view: view, isNew: isNew, after: function (root) { fill(root); },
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
