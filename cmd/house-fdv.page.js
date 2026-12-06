/* FDV review (Dec 2026, JP 2026-12-06 "go for it" after the preview): what a read-through of the building's FDV
   documentation found – what to follow up and how often, a step-by-step instruction where the documents give one,
   and what the delivery lacks. House → Docs, under the FDV binder.
   The reading itself is done outside cmd (a review file, .json, made from the documents); cmd imports the file,
   shows it, and nothing counts before you approve it: an approved line with a fixed interval becomes an Upkeep task
   (dash.tools.hmaint – so it comes round with the reminders Upkeep already has), a line without one is only marked.
   Every line keeps its document, page and the sentence it was read from. A tag says whose it is: your own home or
   the board's (the common areas). A report (PDF) of the whole thing, or of one side.
   Data: dash.tools.hfdv = [{ id, home, name, at, made, stats: {files, pages, docs}, items: [{ id, part, what, often,
     months, who: 'me'|'board', file, page, quote, how?: { need, warn, steps: [], note, src } }], gaps: [{ id, t, d }],
     unsure: [..], st: { itemId: 'y'|'n' }, mid: { itemId: hmaint id }, gs: { gapId: 1 } }] – its own tool list, so it
   is saved as its own piece. A page-only module (no everywhere part): nothing here is needed on other pages. */
(function () {
  "use strict";
  if (!window.Vault || !window.Features) return;
  var Fe = window.Features, K = I18N.k;
  function $t() { return document.querySelector('[data-tool="hfdvrev"]'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function toast(h, undo) { if (window.Quick && window.Quick.toast) window.Quick.toast(h, undo); }
  function home() { return window.Homes ? window.Homes.view() || window.Homes.current() : 'h1'; }
  function all() { var l = Fe.tools().hfdv; return Array.isArray(l) ? l : []; }
  function cur() { var h = home(), l = all().filter(function (r) { return (r.home || 'h1') === h; }); return l[l.length - 1] || null; }
  function save(fn, msg) {
    var t = Fe.tools(), old = JSON.stringify(t.hfdv || []), oldM = JSON.stringify(t.hmaint || []);
    t.hfdv = (Array.isArray(t.hfdv) ? t.hfdv : []).map(function (r) { return Object.assign({}, r); }); fn(t); Fe.saveTools(t); draw();
    if (msg) toast(msg, function () { var t2 = Fe.tools(); t2.hfdv = JSON.parse(old); t2.hmaint = JSON.parse(oldM); Fe.saveTools(t2); draw(); });
  }
  var WHO = { me: ['stt-plan', K('ui.hf-me', 'My home')], board: ['stt-cmt', K('ui.hf-board', 'The board')] };
  function tag(w) { var x = WHO[w] || WHO.board; return '<span class="stt ' + x[0] + '">' + esc(x[1]) + '</span>'; }
  var OPEN = '', SHOW = 'todo';   /* which instruction is open, which lines show – only looks, so module state is enough */

  /* ---- the file: checked before anything is kept; text only, cut to sane lengths ---- */
  function s(v, n) { return String(v == null ? '' : v).slice(0, n || 300); }
  function clean(j) {
    if (!j || j.cmdFdv !== 1 || !Array.isArray(j.items)) return null;
    var ids = {};
    var items = j.items.slice(0, 400).map(function (x, i) {
      var id = s(x.id || 'i' + i, 24).replace(/[^a-z0-9_-]/gi, '') || 'i' + i; if (ids[id]) id += '_' + i; ids[id] = 1;
      var h = x.how && typeof x.how === 'object' ? { need: s(x.how.need, 400), warn: s(x.how.warn, 400), steps: (Array.isArray(x.how.steps) ? x.how.steps : []).slice(0, 20).map(function (y) { return s(y, 400); }), note: s(x.how.note, 600), src: s(x.how.src, 200) } : null;
      return { id: id, part: s(x.part, 60), what: s(x.what, 200), often: s(x.often, 120), months: Math.max(0, Math.min(240, Math.round(+x.months || 0))), who: x.who === 'me' ? 'me' : 'board', file: s(x.file, 200), page: Math.max(0, Math.round(+x.page || 0)), quote: s(x.quote, 300), how: h };
    }).filter(function (x) { return x.what; });
    if (!items.length) return null;
    var st = j.stats || {};
    return { name: s(j.name, 120), made: s(j.made, 10), stats: { files: +st.files || 0, pages: +st.pages || 0, docs: +st.docs || 0 }, items: items,
      gaps: (Array.isArray(j.gaps) ? j.gaps : []).slice(0, 60).map(function (g, i) { return { id: 'g' + i, t: s(g.t, 120), d: s(g.d, 400) }; }).filter(function (g) { return g.t; }),
      unsure: (Array.isArray(j.unsure) ? j.unsure : []).slice(0, 30).map(function (u) { return s(u, 500); }) };
  }
  function take(file) {
    var fr = new FileReader();
    fr.onload = function () {
      var j = null; try { j = clean(JSON.parse(String(fr.result))); } catch (e) { j = null; }
      if (!j) { toast('<i class="bi bi-exclamation-triangle"></i> ' + esc(K('ui.hf-bad', 'That is not an FDV review file.'))); return; }
      var h = home(), was = cur();
      save(function (t) {
        var rec = Object.assign({ id: was ? was.id : uid(), home: h, at: Date.now(), st: {}, mid: {}, gs: {} }, j);
        if (was) {   /* a newer file for the same home: what you already approved, and its Upkeep tasks, stay with the lines that are still there */
          var keep = {}; j.items.forEach(function (x) { keep[x.id] = 1; });
          Object.keys(was.st || {}).forEach(function (k) { if (keep[k]) rec.st[k] = was.st[k]; });
          Object.keys(was.mid || {}).forEach(function (k) { if (keep[k]) rec.mid[k] = was.mid[k]; });
          rec.gs = Object.assign({}, was.gs || {});
          t.hfdv = t.hfdv.map(function (r) { return r.id === was.id ? rec : r; });
        } else t.hfdv.push(rec);
      }, '<i class="bi bi-journal-check"></i> ' + esc(K('ui.hf-in', '{n} lines read in – nothing counts before you approve it', { n: j.items.length })));
    };
    fr.readAsText(file);
  }

  /* ---- approve / not for us ---- */
  function setSt(id, v) {
    var r = cur(), it = r && r.items.filter(function (x) { return x.id === id; })[0]; if (!it) return;
    save(function (t) {
      var rec = t.hfdv.filter(function (x) { return x.id === r.id; })[0]; rec.st = Object.assign({}, rec.st); rec.mid = Object.assign({}, rec.mid);
      var mid = rec.mid[id];
      if (mid) { t.hmaint = (t.hmaint || []).filter(function (m) { return m.id !== mid; }); delete rec.mid[id]; }   /* its Upkeep task goes with the approval */
      if (v) rec.st[id] = v; else delete rec.st[id];
      if (v === 'y' && it.months > 0) {
        var m = { id: uid(), title: it.what, every: it.months, last: '', notes: (it.who === 'board' ? K('ui.hf-board', 'The board') + ' · ' : '') + it.file + (it.page ? ', ' + K('ui.hf-p', 'p. {n}', { n: it.page }) : ''), fdv: id };
        t.hmaint = (Array.isArray(t.hmaint) ? t.hmaint : []).concat([m]); rec.mid[id] = m.id;
      }
    }, v === 'y' ? '<i class="bi bi-check2"></i> ' + esc(it.months > 0 ? K('ui.hf-ok-up', 'Approved – added to Upkeep') : K('ui.hf-ok-no', 'Approved – no reminder: the document gives no fixed interval')) : v === 'n' ? esc(K('ui.hf-no', 'Marked as not for us')) : '');
  }

  /* ---- drawing ---- */
  function howHtml(h) {
    if (!h) return '';
    return '<div class="hf-how">' + (h.warn ? '<p class="hf-warn"><i class="bi bi-exclamation-triangle"></i> ' + esc(h.warn) + '</p>' : '') +
      (h.need ? '<p class="hl-small"><b>' + esc(K('ui.hf-need', 'You need:')) + '</b> ' + esc(h.need) + '</p>' : '') +
      (h.steps.length ? '<ol>' + h.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' : '') +
      (h.note ? '<p class="hl-small">' + esc(h.note) + '</p>' : '') + (h.src ? '<p class="muted hl-small">' + esc(K('ui.hf-from', 'From {s}', { s: h.src })) + '</p>' : '') + '</div>';
  }
  function line(r, x) {
    var st = (r.st || {})[x.id], open = OPEN === x.id;
    return '<li class="hf-li' + (st === 'n' ? ' off' : '') + '"><div class="hf-main"><b>' + esc(x.what) + '</b> ' + tag(x.who) + ' <span class="stt stt-na">' + esc(x.often) + '</span>' +
      '<p class="hf-q">«' + esc(x.quote) + '» – ' + esc(x.file) + (x.page ? ', ' + esc(K('ui.hf-p', 'p. {n}', { n: x.page })) : '') + '</p>' +
      (x.how ? '<button type="button" class="text-btn hf-howb" data-hfhow="' + x.id + '" aria-expanded="' + open + '">' + esc(open ? K('ui.hf-hide', 'Hide the instruction') : K('ui.hf-show', 'How to do it')) + ' <i class="bi bi-chevron-' + (open ? 'up' : 'down') + '"></i></button><button type="button" class="text-btn hf-oneb" data-hfone="' + x.id + '"><i class="bi bi-file-earmark-pdf"></i> ' + esc(K('ui.hf-one', 'Download (PDF)')) + '</button>' + (open ? howHtml(x.how) : '') : '') + '</div>' +
      '<div class="hf-acts">' + (st === 'y' ? '<span class="stt stt-ok">' + esc((r.mid || {})[x.id] ? K('ui.hf-in-up', 'In Upkeep') : K('ui.hf-appr', 'Approved')) + '</span><button type="button" class="text-btn" data-hfst="' + x.id + '|">' + esc(K('ui.undo', 'Undo')) + '</button>' :
        st === 'n' ? '<span class="stt stt-na">' + esc(K('ui.hf-not', 'Not for us')) + '</span><button type="button" class="text-btn" data-hfst="' + x.id + '|">' + esc(K('ui.undo', 'Undo')) + '</button>' :
        '<button type="button" class="pill-btn sm" data-hfst="' + x.id + '|y">' + esc(K('ui.hf-approve', 'Approve')) + '</button><button type="button" class="pill-btn ghost sm" data-hfst="' + x.id + '|n">' + esc(K('ui.hf-not', 'Not for us')) + '</button>') + '</div></li>';
  }
  function pick() {
    return '<label class="pill-btn ghost sm"><i class="bi bi-upload"></i> ' + esc(K('ui.hf-imp', 'Import a review (.json)')) + '<input type="file" accept=".json,application/json" data-hfin hidden></label>';
  }
  function draw() {
    var el = $t(); if (!el) return;
    var r = cur();
    el.hidden = false;
    if (!r) {
      el.innerHTML = '<section class="card kit-card" id="hfdvrev"><div class="card-head"><h2><i class="bi bi-journal-check"></i> ' + esc(K('ui.hf-title', 'FDV review')) + '</h2></div>' +
        '<p class="muted hl-small">' + esc(K('ui.hf-empty', 'A read-through of the building’s FDV documentation: what to follow up and how often, how to do it, and what the delivery lacks. The reading is done outside cmd and comes as a review file.')) + '</p>' + pick() + '</section>';
      return;
    }
    var st = r.st || {}, todo = r.items.filter(function (x) { return !st[x.id]; }), ok = r.items.filter(function (x) { return st[x.id] === 'y'; }), gs = r.gs || {};
    var show = SHOW === 'todo' ? todo : SHOW === 'ok' ? ok : r.items, parts = [];
    show.forEach(function (x) { if (parts.indexOf(x.part) < 0) parts.push(x.part); });
    var chip = function (k, t, n) { return '<button type="button" class="hf-chip" data-hfshow="' + k + '" aria-pressed="' + (SHOW === k) + '">' + esc(t) + ' <span class="tnum">' + n + '</span></button>'; };
    el.innerHTML = '<section class="card kit-card" id="hfdvrev"><div class="card-head"><h2><i class="bi bi-journal-check"></i> ' + esc(K('ui.hf-title', 'FDV review')) + '</h2><div class="head-actions">' +
        '<button type="button" class="text-btn" data-hfpdf><i class="bi bi-file-earmark-pdf"></i> ' + esc(K('ui.hf-pdf', 'Report (PDF)')) + '</button></div></div>' +
      '<p class="muted hl-small">' + esc((r.name ? r.name + ' · ' : '') + K('ui.hf-stat', '{f} files and {p} pages read · {d} documents', { f: r.stats.files, p: r.stats.pages, d: r.stats.docs })) + '</p>' +
      '<div class="hf-tiles"><div><small>' + esc(K('ui.hf-t-todo', 'To go through')) + '</small><b class="tnum">' + todo.length + '</b></div><div><small>' + esc(K('ui.hf-t-ok', 'Approved')) + '</small><b class="tnum">' + ok.length + '</b></div><div><small>' + esc(K('ui.hf-t-up', 'In Upkeep')) + '</small><b class="tnum">' + Object.keys(r.mid || {}).length + '</b></div><div class="' + (r.gaps.length ? 'bad' : '') + '"><small>' + esc(K('ui.hf-t-gap', 'Missing from the delivery')) + '</small><b class="tnum">' + r.gaps.length + '</b></div></div>' +
      '<div class="hf-chips">' + chip('todo', K('ui.hf-t-todo', 'To go through'), todo.length) + chip('ok', K('ui.hf-t-ok', 'Approved'), ok.length) + chip('all', K('ui.all', 'All'), r.items.length) + '</div>' +
      (show.length ? parts.map(function (p) { return '<h3 class="hf-h">' + esc(p) + '</h3><ul class="hf-list">' + show.filter(function (x) { return x.part === p; }).map(function (x) { return line(r, x); }).join('') + '</ul>'; }).join('') : '<p class="muted hl-small">' + esc(K('ui.hf-none', 'Nothing here.')) + '</p>') +
      (r.gaps.length ? '<h3 class="hf-h">' + esc(K('ui.hf-t-gap', 'Missing from the delivery')) + '</h3><p class="muted hl-small">' + esc(K('ui.hf-gap-s', 'Ask the builder for these while they still answer for the building. Tick one when you have asked.')) + '</p><ul class="hf-list">' + r.gaps.map(function (g) {
        return '<li class="hf-li"><div class="hf-main"><b>' + esc(g.t) + '</b><p class="hf-q">' + esc(g.d) + '</p></div><div class="hf-acts"><label class="hf-ask"><input type="checkbox" data-hfgap="' + g.id + '"' + (gs[g.id] ? ' checked' : '') + '> ' + esc(K('ui.hf-asked', 'Asked for')) + '</label></div></li>'; }).join('') + '</ul>' : '') +
      (r.unsure.length ? '<details class="hf-uns"><summary>' + esc(K('ui.hf-unsure', 'What the review is unsure about ({n})', { n: r.unsure.length })) + '</summary><ul>' + r.unsure.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul></details>' : '') +
      '<div class="hf-foot">' + pick() + '<button type="button" class="text-btn danger" data-hfdel>' + esc(K('ui.hf-del', 'Remove the review')) + '</button></div></section>';
  }

  /* ---- the report: built here, made a PDF by paged-pdf.js (loaded the first time) ---- */
  var PP = null;
  function pdfLib() {
    if (window.PagedPdf) return Promise.resolve();
    return PP || (PP = new Promise(function (ok, no) { var v = ((document.querySelector('script[src*="/cmd/dist/"]') || {}).src || '').split('v=')[1] || '', sc = document.createElement('script'); sc.src = '/cmd/paged-pdf.js' + (v ? '?v=' + v : ''); sc.onload = ok; sc.onerror = function () { PP = null; no(new Error('load')); }; document.head.appendChild(sc); }));
  }
  function report(who) {
    var r = cur(); if (!r) return '';
    var only = who === 'how'; if (only) who = '';   /* every instruction in one PDF, nothing else (JP 2026-12-06 14:35) */
    var st = r.st || {}, L = r.items.filter(function (x) { return st[x.id] !== 'n' && (!who || x.who === who); }), parts = [];
    L.forEach(function (x) { if (parts.indexOf(x.part) < 0) parts.push(x.part); });
    var hn = window.Homes && window.Homes.get && window.Homes.get(home()), title = (hn && (hn.name || hn.addr)) || r.name || K('ui.hf-title', 'FDV review');
    var wn = function (w) { return (WHO[w] || WHO.board)[1]; };
    if (only) return '<div class="hfr"><p class="hfr-k">' + esc(K('ui.hf-r2', 'Instructions')) + '</p><h1>' + esc(title) + '</h1>' +
      parts.map(function (p) { var I = L.filter(function (x) { return x.part === p && x.how; }); return I.length ? '<h2>' + esc(p) + '</h2>' + I.map(function (x) { return '<div class="hfr-in"><h3>' + esc(x.what) + ' <span>· ' + esc(wn(x.who)) + ' · ' + esc(x.often) + '</span></h3>' + howHtml(x.how) + '</div>'; }).join('') : ''; }).join('') +
      '<p class="hfr-m">' + esc(K('ui.hf-r-note', 'Made from the FDV documentation as it was delivered. The intervals are the suppliers’ own. It does not replace the documents – if in doubt, the original applies.')) + '</p></div>';
    return '<div class="hfr"><p class="hfr-k">' + esc(K('ui.hf-title', 'FDV review')) + (who ? ' · ' + esc(wn(who)) : '') + '</p><h1>' + esc(title) + '</h1><p class="hfr-m">' + esc(K('ui.hf-stat', '{f} files and {p} pages read · {d} documents', { f: r.stats.files, p: r.stats.pages, d: r.stats.docs })) + (r.made ? ' · ' + esc(r.made) : '') + '</p>' +
      '<h2>1 ' + esc(K('ui.hf-r1', 'To follow up')) + '</h2>' + parts.map(function (p) { return '<h3>' + esc(p) + '</h3><table><tr><th>' + esc(K('ui.hf-what', 'What')) + '</th><th>' + esc(K('ui.hf-often', 'How often')) + '</th>' + (who ? '' : '<th>' + esc(K('ui.hf-who', 'Who')) + '</th>') + '<th>' + esc(K('ui.hf-src', 'Source')) + '</th></tr>' +
        L.filter(function (x) { return x.part === p; }).map(function (x) { return '<tr><td><b>' + esc(x.what) + '</b>' + (st[x.id] === 'y' ? '' : ' <i>(' + esc(K('ui.hf-notyet', 'not approved yet')) + ')</i>') + '</td><td>' + esc(x.often) + '</td>' + (who ? '' : '<td>' + esc(wn(x.who)) + '</td>') + '<td>' + esc(x.file) + (x.page ? ', ' + esc(K('ui.hf-p', 'p. {n}', { n: x.page })) : '') + '</td></tr>'; }).join('') + '</table>'; }).join('') +
      (L.some(function (x) { return x.how; }) ? '<h2>2 ' + esc(K('ui.hf-r2', 'Instructions')) + '</h2>' + L.filter(function (x) { return x.how; }).map(function (x) { return '<div class="hfr-in"><h3>' + esc(x.what) + (who ? '' : ' <span>· ' + esc(wn(x.who)) + '</span>') + '</h3>' + howHtml(x.how) + '</div>'; }).join('') : '') +
      (!who || who === 'board' ? (r.gaps.length ? '<h2>3 ' + esc(K('ui.hf-t-gap', 'Missing from the delivery')) + '</h2><table>' + r.gaps.map(function (g) { return '<tr><td><b>' + esc(g.t) + '</b></td><td>' + esc(g.d) + '</td><td>' + ((r.gs || {})[g.id] ? esc(K('ui.hf-asked', 'Asked for')) : '') + '</td></tr>'; }).join('') + '</table>' : '') : '') +
      '<p class="hfr-m">' + esc(K('ui.hf-r-note', 'Made from the FDV documentation as it was delivered. The intervals are the suppliers’ own. It does not replace the documents – if in doubt, the original applies.')) + '</p></div>';
  }
  /* one instruction as its own PDF (JP 2026-12-06 14:33) */
  function oneRep(id) {
    var r = cur(), x = r && r.items.filter(function (y) { return y.id === id; })[0]; if (!x || !x.how) return null;
    var hn = window.Homes && window.Homes.get && window.Homes.get(home()), title = (hn && (hn.name || hn.addr)) || r.name || '';
    return { name: (x.what.replace(/[^0-9A-Za-zÀ-ɏ .-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Instruks') + '.pdf',
      html: '<div class="hfr"><p class="hfr-k">' + esc(K('ui.hf-r-one', 'Instruction')) + (title ? ' · ' + esc(title) : '') + '</p><h1>' + esc(x.what) + '</h1><p class="hfr-m">' + esc(x.part) + ' · ' + esc((WHO[x.who] || WHO.board)[1]) + ' · ' + esc(x.often) + '</p>' +
        '<div class="hfr-in">' + howHtml(x.how) + '</div><p class="hfr-m">«' + esc(x.quote) + '» – ' + esc(x.file) + (x.page ? ', ' + esc(K('ui.hf-p', 'p. {n}', { n: x.page })) : '') + '</p>' +
        '<p class="hfr-m">' + esc(K('ui.hf-r-note', 'Made from the FDV documentation as it was delivered. The intervals are the suppliers’ own. It does not replace the documents – if in doubt, the original applies.')) + '</p></div>' };
  }
  function pdf(who, one) {
    var o = one ? oneRep(one) : null, html = one ? o && o.html : report(who); if (!html) return;
    toast('<i class="bi bi-hourglass-split"></i> ' + esc(K('ui.hf-making', 'Making the PDF …')));
    pdfLib().then(function () { return window.PagedPdf.html(html, K('ui.hf-title', 'FDV review'), o ? o.name : 'FDV ' + (who === 'how' ? 'instrukser' : who === 'me' ? 'min bolig' : who === 'board' ? 'styret' : 'oversikt') + '.pdf'); })
      .then(function (f) { var q = document.getElementById('qaToast'); if (q) q.classList.remove('show'); if (f && window.PagedPdf.view) window.PagedPdf.view(f); }, function () { toast('<i class="bi bi-exclamation-triangle"></i> ' + esc(K('ui.hf-pdf-no', 'The PDF could not be made – try again.'))); });
  }

  /* delegation on document: softnav takes these away when you leave the page */
  document.addEventListener('click', function (e) {
    var b, el = $t(); if (!el) return;
    if ((b = e.target.closest('[data-hfst]'))) { var p = b.dataset.hfst.split('|'); setSt(p[0], p[1]); }
    else if ((b = e.target.closest('[data-hfhow]'))) { OPEN = OPEN === b.dataset.hfhow ? '' : b.dataset.hfhow; draw(); }
    else if ((b = e.target.closest('[data-hfone]'))) pdf('', b.dataset.hfone);
    else if ((b = e.target.closest('[data-hfshow]'))) { SHOW = b.dataset.hfshow; draw(); }
    else if ((b = e.target.closest('[data-hfpdf]'))) {
      var m = b.parentNode.querySelector('.hf-menu'); if (m) { m.remove(); return; }
      b.insertAdjacentHTML('afterend', '<span class="hf-menu"><button type="button" data-hfpdfgo="">' + esc(K('ui.hf-r-all', 'The whole building')) + '</button><button type="button" data-hfpdfgo="me">' + esc(K('ui.hf-r-me', 'Only my home')) + '</button><button type="button" data-hfpdfgo="board">' + esc(K('ui.hf-r-board', 'Only the board')) + '</button>' + (cur() && cur().items.some(function (x) { return x.how; }) ? '<button type="button" data-hfpdfgo="how">' + esc(K('ui.hf-r-how', 'Only the instructions')) + '</button>' : '') + '</span>');
    }
    else if ((b = e.target.closest('[data-hfpdfgo]'))) { var w = b.dataset.hfpdfgo; b.parentNode.remove(); pdf(w); }
    else if (e.target.closest('[data-hfdel]')) {
      var r = cur(); if (!r) return;
      var go = function () { save(function (t) { var ids = Object.keys(r.mid || {}).map(function (k) { return r.mid[k]; }); t.hfdv = t.hfdv.filter(function (x) { return x.id !== r.id; }); t.hmaint = (t.hmaint || []).filter(function (m) { return ids.indexOf(m.id) < 0; }); }, esc(K('ui.hf-gone', 'The review is removed – with the Upkeep tasks it made'))); };
      if (window.Ask && window.Ask.confirm) window.Ask.confirm(K('ui.hf-del-q', 'Remove the review and the Upkeep tasks it made?'), { ok: K('ui.remove', 'Remove') }).then(function (y) { if (y) go(); }); else go();
    }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.matches) return;
    if (t.matches('[data-hfin]')) { if (t.files && t.files[0]) take(t.files[0]); t.value = ''; }
    else if (t.matches('[data-hfgap]')) { var r = cur(), id = t.dataset.hfgap, on = t.checked; if (r) save(function (tt) { var rec = tt.hfdv.filter(function (x) { return x.id === r.id; })[0]; rec.gs = Object.assign({}, rec.gs); if (on) rec.gs[id] = 1; else delete rec.gs[id]; }); }
  });
  function later() { clearTimeout(later.t); later.t = setTimeout(function () { if (!document.querySelector('.hf-menu')) draw(); }, 60); }
  ['tools:change', 'features:change'].forEach(function (ev) { window.addEventListener(ev, later); });
  window.HouseFdv = { draw: draw, clean: clean };
  window.Vault.onUnlock(function () { setTimeout(draw, 130); });
})();
