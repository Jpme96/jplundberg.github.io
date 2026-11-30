/* Befaring in Team (JP 2026-11-30 14:48 "Move the whole befaring on team"; plan claude/plan-befaring-to-team-2026-11-30.md).
   A befaring is one record ('insp', d.v === 2: the inspection and the building) and each finding its own record ('inf', d.pi = the
   befaring's id) – two people can add findings at the same time. Photos are Team files (encrypted 1 MB pieces), shrunk on the phone.
   A befaring may belong to a Documentation project (its group g – access follows that project). Who may do what: the access
   matrix's 'insp' (Kan redigere and up) and 'delinsp' (admins) – the Worker checks the same. The report and its PDF are made here,
   on the device, after NS 3424's order (moved from cmd's Work → Befaring). Loaded by app.js the first time a befaring is shown. */
(function () {
  'use strict';
  var H = null, IS = { tab: 'f', edit: '', busy: 0 }, PH = {}, PHP = {};
  try { IS.tab = sessionStorage.getItem('team.inspTab') || 'f'; } catch (e) {}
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
      [L('ui.survey-level', 'Survey level (NS 3424)'), levelName(r.level || 1)], [L('ui.fdv-present', 'Present'), r.present], [L('ui.fdv-weather', 'Weather'), r.weather]].filter(function (q) { return q[1]; });
    var b1 = [[L('ui.fdv-btype', 'Type of building'), btName(r.btype)], [L('ui.fdv-built', 'Year built'), r.built], [L('ui.fdv-renov', 'Last renovated'), r.renov], [L('ui.fdv-area', 'Usable area (BRA)'), r.area ? nf.format(+r.area) + ' m²' : ''], [L('ui.fdv-floors', 'Floors'), r.floors],
      [L('ui.fdv-structure', 'Load-bearing structure'), r.structure], [L('ui.fdv-found', 'Foundation'), r.found], [L('ui.fdv-roofc', 'Roof covering'), r.roofc], [L('ui.fdv-heat', 'Heating and ventilation'), r.heat], [L('ui.fdv-gnr', 'Gnr/bnr'), r.gnr], [L('ui.fdv-owner', 'Owner'), r.owner]].filter(function (q) { return q[1] !== '' && q[1] != null; });
    var h = '<div class="rp-cover"><header class="rp-head"><div><p class="rp-kick">' + L('ui.fdv-condition-report', 'Condition survey report') + (r.no ? ' · ' + esc(I18N.k('ui.fdv-report-no', 'Report no. {n}', { n: r.no })) : '') + (curRev(r) ? ' · Rev. ' + esc(curRev(r).n) : '') + '</p><h1>' + esc(r.building || 'Inspection') + '</h1>' +
      (r.address ? '<p class="rp-addr">' + esc(r.address) + '</p>' : '') + '</div>' +
      (worst ? '<div class="rp-worst" style="--c:' + RC[worst] + '"><small data-t="ui.worst-grade">Worst grade</small><b>' + TG[worst][0] + '</b></div>' : '') + '</header>' +
      '<table class="rp-cvt">' + [[L('ui.client', 'Client'), r.client], [L('ui.date', 'Date'), dt ? fmt(r.date, { day: 'numeric', month: 'long', year: 'numeric' }) : ''], [L('ui.fdv-no', 'Report no.'), r.no], [L('ui.fdv-revision', 'Revision'), curRev(r) ? 'Rev. ' + curRev(r).n + ' – ' + fmt(curRev(r).date, { day: 'numeric', month: 'long', year: 'numeric' }) : ''], [L('ui.inspected-by', 'Inspected by'), who], [L('ui.company', 'Company'), me.employer], [L('ui.survey-level', 'Survey level (NS 3424)'), levelName(r.level || 1)]].filter(function (q) { return q[1]; }).map(function (q) { return '<tr><th>' + q[0] + '</th><td data-noi18n>' + esc(q[1]) + '</td></tr>'; }).join('') + '</table>' +
      '<p class="rp-std">' + L('ui.fdv-std-line', 'Building parts after NS 3451, condition and consequence grades after NS 3424.') + '</p>' +
      (revs(r).length ? '<h2 class="rp-toch">' + L('ui.fdv-revisions', 'Revisions') + '</h2><table class="rp-grid rp-revt"><thead><tr><th>Rev.</th><th>' + L('ui.date', 'Date') + '</th><th>' + L('ui.fdv-rev-change', 'What changed') + '</th></tr></thead><tbody>' + revs(r).map(function (v) { return '<tr><td>' + esc(v.n) + '</td><td>' + esc(fmt(v.date, { day: 'numeric', month: 'short', year: 'numeric' })) + '</td><td data-noi18n>' + esc(v.text || '') + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
      '<h2 class="rp-toch">' + L('ui.fdv-contents', 'Contents') + '</h2><ol class="rp-toc"><li>' + L('ui.fdv-s1', 'Assignment') + '</li><li>' + L('ui.fdv-s2', 'Conclusion') + '</li><li>' + L('ui.fdv-s3', 'Main report') + '</li><li>' + L('ui.fdv-s4', 'Appendices') + '</li></ol></div>' +
      '<section class="rp-sec"><h2>1 ' + L('ui.fdv-s1', 'Assignment') + '</h2><h3>1.1 ' + L('ui.fdv-the-inspection', 'The inspection') + '</h3><table class="rp-meta rp-kv">' + a1.map(function (q) { return '<tr><th>' + q[0] + '</th><td data-noi18n>' + esc(q[1]) + '</td></tr>'; }).join('') + '</table>' +
        (b1.length || r.bnotes ? '<h3>' + n1x() + L('ui.fdv-the-building', 'The building') + '</h3>' + (b1.length ? '<table class="rp-meta rp-kv">' + b1.map(function (q) { return '<tr><th>' + q[0] + '</th><td data-noi18n>' + esc(q[1]) + '</td></tr>'; }).join('') + '</table>' : '') + (r.bnotes ? '<p class="rp-p" data-noi18n>' + nl(r.bnotes) + '</p>' : '') : '') +
        [['ui.fdv-purpose', 'Purpose and scope', r.purpose], ['ui.fdv-background', 'Background', r.intro], ['ui.fdv-limits', 'Not examined', r.limits], ['ui.fdv-docs', 'Documents received', r.docs]].filter(function (q) { return q[2]; }).map(function (q) { return '<h3>' + n1x() + L(q[0], q[1]) + '</h3><p class="rp-p" data-noi18n>' + nl(q[2]) + '</p>'; }).join('') +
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
  /* ---------- the list (Dokumentasjon → Befaringer) ---------- */
  function listHtml(old) {
    var mine = H.list('insp').filter(isNew).sort(function (a, b) { return (b.d.date || '').localeCompare(a.d.date || ''); });
    var head = H.canG('insp', '') ? '<p class="t-inew"><button type="button" class="t-btn" data-inew>' + H.ic('plus') + esc(k('ui.ti-new', 'New inspection')) + '</button></p>' : '';
    var rows = mine.map(function (r) { var f = finds(r.id), w = worstOf(f), pn = r.d.pid ? H.projName(r.d.pid) : '';
      return '<li><a class="t-row" href="#in=' + esc(r.id) + '"><span class="grow"><span>' + esc(r.d.name) + '</span><small>' + esc([r.d.no, r.d.date ? fmt(r.d.date) : '', r.d.address, pn, k('ui.ti-nf', '{n} findings', { n: f.length })].filter(Boolean).join(' · ')) + '</small></span>' + tgChip(w) + '</a></li>'; }).join('');
    return head + (rows || old ? '<ul class="t-list">' + rows + (old || '') + '</ul>' : '<p class="t-empty">' + esc(k('ui.ti-empty', 'No inspections yet. Walk a building, note each finding with its condition grade (TG) and a photo – the report and PDF are made for you.')) + '</p>');
  }
  /* ---------- one befaring ---------- */
  var TABS = [['f', 'ui.ti-t-f', 'Findings'], ['b', 'ui.ti-t-b', 'Building'], ['c', 'ui.ti-t-c', 'Conclusion'], ['r', 'ui.ti-t-r', 'Report']];
  function view(id) {
    var r = rec(id); if (!r) return '<p class="t-empty">' + esc(k('ui.ti-gone', 'This inspection is not here (any more).')) + '</p>';
    var d = r.d, f = finds(id), ed = can('insp', r), pn = d.pid ? H.projName(d.pid) : '';
    var out = '<div class="t-top t-noprint"><a class="t-back" href="#docs">' + H.ic('back') + esc(k('ui.ti-list', 'Inspections')) + '</a><span class="t-topr">' +
      (ed ? '<button class="t-btn ghost sm" type="button" data-iedit="' + esc(id) + '">' + esc(k('ui.ti-edit', 'Edit')) + '</button>' : '') +
      (can('delinsp', r) ? '<button class="t-btn ghost sm" type="button" data-idel="' + esc(id) + '">' + esc(k('ui.delete', 'Delete')) + '</button>' : '') + '</span></div>';
    out += '<div class="t-ihead"><p class="t-kick">' + esc(k('ui.ti-kick', 'Inspection')) + (d.no ? ' · ' + esc(d.no) : '') + '</p><h1>' + esc(d.name) + '</h1><p class="t-small">' + esc([d.date ? fmt(d.date, { day: 'numeric', month: 'long', year: 'numeric' }) : '', d.address, pn, d.level ? 'NS 3424 ' + k('ui.level-n', 'level {n}', { n: d.level }) : ''].filter(Boolean).join(' · ')) + '</p></div>';
    var tab = TABS.some(function (t) { return t[0] === IS.tab; }) ? IS.tab : 'f';
    out += '<div class="t-pick t-itabs t-noprint" role="group">' + TABS.map(function (t) { return '<label><input type="radio" name="itab" data-itab="' + t[0] + '"' + (tab === t[0] ? ' checked' : '') + '>' + esc(k(t[1], t[2])) + (t[0] === 'f' ? ' <span class="t-n">' + f.length + '</span>' : '') + '</label>'; }).join('') + '</div>';
    if (tab === 'f') out += findingsHtml(r, f, ed);
    else if (tab === 'b') out += buildingHtml(r, ed);
    else if (tab === 'c') out += conclusionHtml(r, ed);
    else out += reportHtml(r);
    return '<div class="t-insp2 dc-host" data-insp="' + esc(id) + '">' + out + '</div>';
  }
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
  function kv(rows) { rows = rows.filter(function (q) { return q[1] !== '' && q[1] != null; }); return rows.length ? '<table class="t-kv">' + rows.map(function (q) { return '<tr><th>' + esc(q[0]) + '</th><td>' + esc(q[1]) + '</td></tr>'; }).join('') + '</table>' : ''; }
  function buildingHtml(r, ed) {
    var d = r.d, out = '<p class="t-h">' + esc(k('ui.fdv-the-inspection', 'The inspection')) + '</p>' + kv([[k('ui.fdv-no', 'Report no.'), d.no], [k('ui.client', 'Client'), d.client], [k('ui.address', 'Address'), d.address], [k('ui.date', 'Date'), fmt(d.date, { day: 'numeric', month: 'long', year: 'numeric' })], [k('ui.survey-level', 'Survey level (NS 3424)'), levelName(d.level || 1)], [k('ui.fdv-present', 'Present'), d.present], [k('ui.fdv-weather', 'Weather'), d.weather], [k('ui.ti-by', 'Done by'), d.by ? H.realName(d.by) : '']]);
    var b = kv([[k('ui.fdv-btype', 'Type of building'), btName(d.btype)], [k('ui.fdv-built', 'Year built'), d.built], [k('ui.fdv-renov', 'Last renovated'), d.renov], [k('ui.fdv-area', 'Usable area (BRA)'), d.area ? nf.format(+d.area) + ' m²' : ''], [k('ui.fdv-floors', 'Floors'), d.floors], [k('ui.fdv-structure', 'Load-bearing structure'), d.structure], [k('ui.fdv-found', 'Foundation'), d.found], [k('ui.fdv-roofc', 'Roof covering'), d.roofc], [k('ui.fdv-heat', 'Heating and ventilation'), d.heat], [k('ui.fdv-gnr', 'Gnr/bnr'), d.gnr], [k('ui.fdv-owner', 'Owner'), d.owner]]);
    out += '<p class="t-h">' + esc(k('ui.fdv-the-building', 'The building')) + '</p>' + (b || '<p class="t-small">' + esc(k('ui.ti-nob', 'Nothing about the building yet.')) + '</p>');
    [['ui.fdv-bnotes', 'About the building', d.bnotes], ['ui.fdv-purpose', 'Purpose and scope', d.purpose], ['ui.fdv-limits', 'Not examined', d.limits], ['ui.fdv-docs', 'Documents received', d.docs], ['ui.notes', 'Notes', d.notes]].forEach(function (q) { if (q[2]) out += '<p class="t-h">' + esc(k(q[0], q[1])) + '</p><p class="t-ipre">' + esc(q[2]) + '</p>'; });
    return out + (ed ? '<p><button type="button" class="t-btn ghost" data-iedit="' + esc(r.id) + '">' + esc(k('ui.ti-edit', 'Edit')) + '</button></p>' : '');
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
  function allFinds() { var m = {}; H.list('inf').forEach(function (r) { if (r.d.photo) m[r.d.photo] = Object.assign({ id: r.id }, r.d); }); return m; }
  /* send what waited: each photo, then its finding gets the file */
  var flushing = false;
  function flush() {
    if (flushing || !navigator.onLine) return Promise.resolve(); flushing = true;
    return qGet().then(function (q) {
      return q.reduce(function (pr, e) { return pr.then(function (left) {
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
    H.sheet('<h2>' + esc(r ? k('ui.ti-edit-h', 'Edit the inspection') : k('ui.ti-new', 'New inspection')) + '</h2><form class="t-form t-iform" data-iform="' + esc(id || '') + '">' +
      inp('name', k('ui.ti-bld', 'Building'), d.name, { req: 1, ph: k('ui.ti-bld-ph', 'Building or property, e.g. Storgata 12') }) +
      '<label class="t-lbl">' + esc(k('ui.ti-proj', 'Project (optional)')) + '<select name="pid"' + (pdis ? ' disabled' : '') + '><option value="">' + esc(k('ui.ti-noproj', 'No project – the whole team')) + '</option>' + pick.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === d.pid ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select>' + (pdis ? '<small>' + esc(k('ui.ti-projfix', 'Who sees it follows this project.')) + '</small>' : '<small>' + esc(k('ui.ti-projhelp', 'With a project, only those with access to it see the inspection.')) + '</small>') + '</label>' +
      '<p class="t-h">' + esc(k('ui.fdv-the-inspection', 'The inspection')) + '</p><div class="t-igrid">' +
      inp('no', k('ui.fdv-no', 'Report no.'), d.no) + inp('date', k('ui.date', 'Date'), d.date, { type: 'date', req: 1 }) + inp('address', k('ui.address', 'Address'), d.address) + inp('client', k('ui.client', 'Client'), d.client) +
      '<label class="t-lbl">' + esc(k('ui.survey-level', 'Survey level (NS 3424)')) + sel('level', [['1', levelName(1)], ['2', levelName(2)], ['3', levelName(3)]], d.level || '1') + '</label>' +
      inp('present', k('ui.fdv-present', 'Present'), d.present) + inp('weather', k('ui.fdv-weather', 'Weather'), d.weather) + '</div>' +
      '<p class="t-h">' + esc(k('ui.fdv-the-building', 'The building')) + '</p><div class="t-igrid">' +
      '<label class="t-lbl">' + esc(k('ui.fdv-btype', 'Type of building')) + sel('btype', BTYPES(), d.btype || '') + '</label>' + inp('built', k('ui.fdv-built', 'Year built'), d.built, { num: 1 }) + inp('renov', k('ui.fdv-renov', 'Last renovated'), d.renov) + inp('area', k('ui.fdv-area', 'Usable area (BRA)'), d.area, { num: 1 }) +
      inp('floors', k('ui.fdv-floors', 'Floors'), d.floors) + inp('structure', k('ui.fdv-structure', 'Load-bearing structure'), d.structure) + inp('found', k('ui.fdv-found', 'Foundation'), d.found) + inp('roofc', k('ui.fdv-roofc', 'Roof covering'), d.roofc) +
      inp('heat', k('ui.fdv-heat', 'Heating and ventilation'), d.heat) + inp('gnr', k('ui.fdv-gnr', 'Gnr/bnr'), d.gnr) + inp('owner', k('ui.fdv-owner', 'Owner'), d.owner) + '</div>' +
      inp('bnotes', k('ui.fdv-bnotes', 'About the building'), d.bnotes, { area: 1, rows: 2 }) + inp('purpose', k('ui.fdv-purpose', 'Purpose and scope'), d.purpose, { area: 1, rows: 2 }) + inp('limits', k('ui.fdv-limits', 'Not examined'), d.limits, { area: 1, rows: 2 }) + inp('docs', k('ui.fdv-docs', 'Documents received'), d.docs, { area: 1, rows: 2 }) + inp('notes', k('ui.notes', 'Notes'), d.notes, { area: 1, rows: 2 }) +
      '<div class="t-irow"><button class="t-btn" type="submit">' + esc(k('ui.save', 'Save')) + '</button></div></form>', 't-isheet');
  }
  var FK = ['name', 'no', 'date', 'address', 'client', 'level', 'present', 'weather', 'btype', 'built', 'renov', 'area', 'floors', 'structure', 'found', 'roofc', 'heat', 'gnr', 'owner', 'bnotes', 'purpose', 'limits', 'docs', 'notes'];
  function saveEdit(f) {
    var id = f.dataset.iform, r = id ? rec(id) : null, d = Object.assign({}, r ? r.d : { v: 2, by: H.me().email, revs: [] });
    FK.forEach(function (x) { if (f[x]) d[x] = String(f[x].value || '').trim().slice(0, /notes|purpose|limits|docs/.test(x) ? 4000 : 200); });
    if (!d.name) return; if (!r || !r.d.pid) d.pid = f.pid ? f.pid.value : '';
    var nid = id || uid('in'), g = d.pid ? H.gOfPid(d.pid) : '';
    if (!H.canG('insp', g)) { H.toast(k('ui.ti-noacc', 'Your role does not allow this.')); return; }
    H.busy(f, true);
    H.put('insp', nid, d, g).then(function (ok) { if (!ok) { H.busy(f, false); return; } H.closeSheet(); if (!id) { IS.tab = 'f'; location.hash = '#in=' + nid; } else H.draw(); });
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
        var fs = finds(ir.id); fs.reduce(function (p, x) { return p.then(function () { if (x.pf && x.pf.fid) H.fdel(x.pf); return H.del(x.id); }); }, Promise.resolve()).then(function () { return H.del(ir.id); }).then(function () { location.hash = '#docs'; H.draw(); }); }); return; }
    if ((b = t.closest('[data-irevdel]'))) { var q = b.dataset.irevdel.split(':'), rr = rec(q[0]); if (!rr) return; var d0 = Object.assign({}, rr.d, { revs: revs(rr.d).filter(function (v) { return v.id !== q[1]; }) }); H.put('insp', rr.id, d0, gOf(rr)).then(function () { H.draw(); }); return; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!H) return;
    if (t.matches('[data-itab]')) { IS.tab = t.dataset.itab; try { sessionStorage.setItem('team.inspTab', IS.tab); } catch (x) {} H.draw(); return; }
    if (t.matches('[data-irph]')) { RP.photos = t.checked; H.draw(); return; }
  });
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
