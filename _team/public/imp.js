/* One import for every list in Team (JP 2026-12-05 17:07 "start building everything", preview «Én import, lik overalt»):
   the same four steps everywhere – File → Columns → Check → Done – with Angre, an empty template and a download in the columns the import reads.
   A list hands in a spec: { id, title, one(n), kind, idp, fields, have(), key(v), keyOf(rec), make(v, oldD), vals(rec), can(), to?, put?, after? }.
   A field: { k, n (label), req, rx (header words), t: text|bld|date|int|num|year|yn|pick|member, opts [[value, label, rx?]], max }.
   Nothing overwrites by itself: rows already there are skipped unless «Oppdater» is chosen. Team remembers only the header names of the last file
   per list (team.imp.<tid>.<id>), never its content. Loaded the first time someone opens an import (app.js host.imp()). */
(function () {
  'use strict';
  let H = null, I = null;
  const L = (en, nb) => H && H.nb ? nb : en;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' ');
  const MAX = 1000;   /* rows in one import (a spec may say another: max) */
  function hdr() { return I.hi < 0 ? (I.rows[0] || []).map((_, j) => L('Column ', 'Kolonne ') + (j + 1)) : I.rows[I.hi]; }   /* a file with no heading row (nohead): the columns by their place */
  function cap() { return I.spec.max || MAX; }

  /* ---------- reading the file ---------- */
  function csv(text) { const first = text.split(/\r?\n/)[0] || '', cnt = c => first.split(c).length - 1, sep = cnt(';') >= cnt(',') && cnt(';') >= cnt('\t') && cnt(';') ? ';' : cnt('\t') > cnt(',') ? '\t' : ',';
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) { const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"' && cell === '') q = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c; }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows; }
  async function read(f) { let rows;
    if (/\.xls[xm]$/i.test(f.name)) { if (H.docsReady) await H.docsReady(); const sheets = await window.DocCtl.readBook(await f.arrayBuffer()); const sh = (sheets || []).find(s => s.rows && s.rows.length > 1); rows = sh ? sh.rows : []; }
    else rows = csv((await f.text()).replace(/^﻿/, ''));
    rows = rows.map(r => (r || []).map(c => String(c == null ? '' : c).trim())).filter(r => r.some(c => c !== ''));
    if (rows.length < 2) throw new Error('empty'); return rows; }

  /* ---------- values ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dateOf(s) { s = String(s || '').trim(); if (!s) return '';
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]);
    m = s.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})$/); if (m) { const y = m[3].length === 2 ? 2000 + +m[3] : +m[3]; if (+m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31) return y + '-' + pad(+m[2]) + '-' + pad(+m[1]); return null; }
    if (/^\d{5}(\.\d+)?$/.test(s) && +s > 20000 && +s < 80000) { const d = new Date(Math.round((+s - 25569) * 864e5)); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }   /* Excel's day number */
    return null; }
  function showDate(d) { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '.' + m[2] + '.' + m[1] : ''; }
  function numOf(s) { const x = parseFloat(String(s).replace(/\s| /g, '').replace(/kr\.?|,-$/gi, '').replace(',', '.')); return isFinite(x) ? x : null; }
  function blds() { return H.list('bld'); }
  function bNames(r) { const d = r.d; return [d.bid, H.bTitle ? H.bTitle(d) : '', d.adr, d.bn, d.adr && d.bn ? d.adr + ' ' + d.bn : ''].map(norm).filter(Boolean); }
  function bldOf(s) { const n = norm(s); if (!n) return ''; const hit = blds().filter(r => bNames(r).indexOf(n) >= 0); return hit.length === 1 ? hit[0].id : null; }
  function bShow(id) { const r = (H.recs() || {})[id]; return r && r.d ? (H.bTitle ? H.bTitle(r.d) : r.d.adr || r.d.bn || '') : ''; }
  function memberOf(s) { const n = norm(s); if (!n) return ''; const M = H.members ? H.members() : []; const hit = M.filter(m => norm(m.email) === n || norm(H.nameOf(m.email)) === n || (H.fullName && norm(H.fullName(m.email)) === n)); return hit.length === 1 ? hit[0].email : ''; }
  function pickOf(f, s) { const n = norm(s); if (!n) return ''; const o = (f.opts || []).find(o => norm(o[0]) === n || norm(o[1]) === n || (o[2] && o[2].test(n))); return o ? o[0] : null; }
  /* one cell → the field's value; { v } or { err } */
  function conv(f, raw) { raw = String(raw == null ? '' : raw).trim(); if (raw === '') return { v: '' };
    if (f.t === 'bld') { if (f.all && f.all.test(raw)) return { v: '' }; const fx = I.fix[norm(raw)]; if (fx) return { v: fx }; const id = bldOf(raw); return id ? { v: id } : { nob: raw }; }
    if (f.t === 'date') { const d = dateOf(raw); return d == null ? { err: L('“' + raw + '” is not a date', '«' + raw + '» er ikke en dato') } : { v: d }; }
    if (f.t === 'year') { const m = raw.match(/\b(18|19|20)\d{2}\b/); return m ? { v: +m[0] } : { err: L('“' + raw + '” is not a year', '«' + raw + '» er ikke et årstall') }; }
    if (f.t === 'int' || f.t === 'num') { const w = f.words && f.words(norm(raw)); if (w != null) return { v: w }; const x = numOf(raw); return x == null ? { err: L('“' + raw + '” is not a number', '«' + raw + '» er ikke et tall') } : { v: f.t === 'int' ? Math.round(x) : x }; }
    if (f.t === 'yn') return { v: /^(ja|j|yes|y|x|1|true|sann)$/i.test(raw) ? 1 : 0 };
    if (f.t === 'pick') { const p = pickOf(f, raw); return p == null ? { err: L('“' + raw + '” is not one of the choices for ', '«' + raw + '» er ikke et av valgene for ') + f.n } : { v: p }; }
    if (f.t === 'member') return { v: memberOf(raw) };
    return { v: raw.slice(0, f.max || 200) }; }
  function show(f, v) { if (v == null || v === '') return ''; if (f.t === 'bld') return bShow(v); if (f.t === 'date') return showDate(v); if (f.t === 'yn') return v ? L('Yes', 'Ja') : '';
    if (f.t === 'pick') { const o = (f.opts || []).find(o => o[0] === v); return o ? o[1] : String(v); } if (f.t === 'member') return H.nameOf ? H.nameOf(v) : String(v); return v; }

  /* ---------- columns ---------- */
  function fields() { return I.spec.fields; }
  function fmatch(f, h) { const n = norm(h); return !!n && (n === norm(f.n) || n === norm(f.n).replace(/\s*\*$/, '') || (f.rx && f.rx.test(n))); }
  function memKey() { return 'team.imp.' + (H.tid ? H.tid() : '') + '.' + I.spec.id; }
  function guess() { const rows = I.rows, F = fields(); let best = 0, bi = 0;
    for (let i = 0; i < Math.min(rows.length, 15); i++) { let n = 0; rows[i].forEach(v => { if (F.some(f => fmatch(f, v))) n++; }); if (n > best) { best = n; bi = i; } }
    I.hi = bi; I.map = {}; I.mem = false;
    if (best < 2 && I.spec.nohead) { I.hi = -1; F.forEach((f, j) => { if (j < rows[0].length) I.map[j] = f.k; }); return; }
    const hd = rows[bi], used = {};
    let mem = null; try { mem = JSON.parse(localStorage.getItem(memKey()) || 'null'); } catch (e) {}
    if (mem && mem.sig === hd.map(norm).join('|') && mem.m) { hd.forEach((h, j) => { const k = mem.m[norm(h)]; if (k && !used[k] && F.some(f => f.k === k)) { I.map[j] = k; used[k] = 1; } }); I.mem = true; return; }
    const lab = f => norm(f.n);   /* the field's own name first (a file made from the template or the list), then the words a heading usually has */
    hd.forEach((h, j) => { const f = F.find(f => !used[f.k] && lab(f) === norm(h)); if (f) { I.map[j] = f.k; used[f.k] = 1; } });
    hd.forEach((h, j) => { if (I.map[j]) return; const f = F.find(f => !used[f.k] && fmatch(f, h)); if (f) { I.map[j] = f.k; used[f.k] = 1; } }); }
  function remember() { if (I.hi < 0) return; try { const hd = I.rows[I.hi], m = {}; hd.forEach((h, j) => { if (I.map[j]) m[norm(h)] = I.map[j]; }); localStorage.setItem(memKey(), JSON.stringify({ sig: hd.map(norm).join('|'), m })); } catch (e) {} }
  function colOf(k) { const j = Object.keys(I.map).find(j => I.map[j] === k); return j == null ? -1 : +j; }
  function req(f) { return f.req && !(f.t === 'bld' && I.spec.to); }
  function missing() { return fields().filter(f => req(f) && colOf(f.k) < 0).map(f => f.n); }

  /* ---------- the check ---------- */
  function check() { const sp = I.spec, F = fields(), have = {}, seen = {}, out = [], nob = {};
    sp.have().forEach(r => { const k = sp.keyOf ? sp.keyOf(r) : ''; if (k) have[k] = r; });
    I.rows.slice(I.hi + 1, I.hi + 1 + cap()).forEach((r, ri) => { const v = {}, errs = []; let nb = '';
      F.forEach(f => { const j = colOf(f.k), c = conv(f, j < 0 ? '' : r[j]);
        if (c.nob) { nb = c.nob; nob[norm(c.nob)] = { name: c.nob, n: ((nob[norm(c.nob)] || {}).n || 0) + 1 }; return; }
        if (c.err) { errs.push(c.err); return; }
        if (c.v !== '') v[f.k] = c.v; else if (f.t === 'bld' && sp.to && !(j >= 0 && r[j] && f.all && f.all.test(r[j]))) v[f.k] = sp.to;
        if (req(f) && (v[f.k] == null || v[f.k] === '') && !nb) errs.push(L('Lacks ', 'Mangler ') + f.n.toLowerCase()); });
      if (!nb && !errs.length && sp.valid) { const m = sp.valid(v); if (m) errs.push(m); }
      const x = { r, ri, v, s: 'new', msg: '' };
      if (nb) { x.s = 'nob'; x.msg = nb; }
      else if (errs.length) { x.s = 'err'; x.msg = errs.join(' · '); }
      else { const k = sp.key ? sp.key(v) : ''; if (k && seen[k]) { x.s = 'err'; x.msg = L('Twice in the file – the first one counts', 'Står to ganger i fila – den første gjelder'); } else { if (k) seen[k] = 1; if (k && have[k]) { x.s = 'same'; x.old = have[k]; } } }
      out.push(x); });
    return { rows: out, nob: Object.keys(nob).map(k => nob[k]), more: Math.max(0, I.rows.length - I.hi - 1 - cap()) }; }
  function counts(C) { const c = { neu: 0, same: 0, err: 0 }; C.rows.forEach(x => { if (x.s === 'new') c.neu++; else if (x.s === 'same') c.same++; else c.err++; }); return c; }
  function line(x) { const F = fields(), a = [], b = []; F.forEach((f, i) => { const s = show(f, x.v[f.k]); if (!s && s !== 0) return; (a.length < 2 ? a : b).push(String(s)); });
    if (!a.length) a.push(x.r.filter(Boolean).slice(0, 2).join(' · ')); return '<b>' + esc(a.join(' · ')) + '</b>' + (b.length ? '<small>' + esc(b.slice(0, 4).join(' · ')) + '</small>' : ''); }

  /* ---------- drawing ---------- */
  function stepsHtml(at) { const st = at != null ? at : I.st; return '<div class="im-steps">' + [L('File', 'Fil'), L('Columns', 'Kolonner'), L('Check', 'Kontroll'), L('Done', 'Ferdig')].map((n, i) => '<span class="' + (i === st ? 'on' : i < st ? 'done' : '') + '"><i>' + (i < st ? '✓' : i + 1) + '</i>' + n + '</span>').join('') + '</div>'; }
  /* a list whose check is its own (the befaring's condition survey: the first row per code, the flats) takes over after the columns: handoff({ rows, col, name }) */
  function goCheck() { const sp = I.spec; if (!sp.handoff) { I.st = 2; return draw(); } remember(); const col = {}; fields().forEach(f => { const j = colOf(f.k); col[f.k] = j < 0 ? null : j; }); const o = { rows: I.rows.slice(I.hi + 1), col, name: I.name }; I = null; H.closeSheet(); sp.handoff(o); }
  function tag(t, c) { return '<span class="t-atag' + (c ? ' ' + c : '') + '">' + esc(t) + '</span>'; }
  function draw() { if (!I) return; const sp = I.spec; let b = '', f = '';
    const back = '<button class="t-btn ghost" type="button" data-im="back">' + L('Back', 'Tilbake') + '</button>', sp0 = '<span class="im-sp"></span>';
    if (I.st === 0) {
      b = '<label class="im-drop" data-imdrop><b>' + L('Drop an Excel or CSV file here', 'Slipp en Excel- eller CSV-fil her') + '</b><span class="t-btn sm">' + L('Choose a file', 'Velg fil') + '</span><input type="file" accept=".xlsx,.xlsm,.csv,.txt" data-imfile hidden></label>' +
        '<p class="t-small">' + L('No file yet? ', 'Har du ingen fil? ') + '<button class="im-lnk" type="button" data-im="tpl">' + L('Download the template (.xlsx)', 'Last ned malen (.xlsx)') + '</button> ' + L('with the right columns.', 'med de riktige kolonnene.') + '</p>' +
        (sp.to ? '<p class="t-small">' + L('Rows without a building go to ', 'Rader uten bygg legges på ') + '<b>' + esc(bShow(sp.to)) + '</b>.</p>' : '') + (sp.note ? '<p class="t-small">' + esc(sp.note) + '</p>' : '');
      f = '<button class="t-btn ghost" type="button" data-act="close">' + L('Cancel', 'Avbryt') + '</button>' + sp0;
    } else if (I.st === 1) { const hd = hdr(), ex = I.rows[I.hi + 1] || [], miss = missing();
      const opts = sel => '<option value="">' + L('Leave out', 'Ikke ta med') + '</option>' + fields().map(x => '<option value="' + x.k + '"' + (x.k === sel ? ' selected' : '') + '>' + esc(x.n) + (req(x) ? ' *' : '') + '</option>').join('');
      b = '<p class="t-small">' + (I.hi < 0 ? L('The file has no headings, so the columns are taken in order. Change what is wrong. Fields with * must be there.', 'Fila har ingen overskrifter, så kolonnene er tatt i rekkefølge. Endre det som er feil. Felt med * må være med.') : L('Team has guessed from the headings. Change what is wrong. Fields with * must be there.', 'Team har gjettet ut fra overskriftene. Endre det som er feil. Felt med * må være med.')) + '</p><div class="im-map">' +
        hd.map((h, j) => '<div class="im-col"><b>' + esc(h || L('Column ', 'Kolonne ') + (j + 1)) + '</b><small>' + (ex[j] ? L('e.g. ', 'f.eks. ') + esc(String(ex[j]).slice(0, 60)) : '&nbsp;') + '</small></div><span class="im-arr" aria-hidden="true">→</span><select data-immap="' + j + '" aria-label="' + esc(L('Field for ', 'Felt for ') + h) + '">' + opts(I.map[j]) + '</select>').join('') + '</div>' +
        (miss.length ? '<p class="im-note bad">' + L('Missing: ', 'Mangler: ') + esc(miss.join(', ')) + L('. Choose which column it is in.', '. Velg hvilken kolonne det står i.') + '</p>' : '<p class="im-note ok">' + L('Every field that must be there is found.', 'Alle felt som må være med, er funnet.') + '</p>');
      f = back + sp0 + '<button class="t-btn" type="button" data-im="next"' + (miss.length ? ' disabled' : '') + '>' + L('Next', 'Neste') + '</button>';
    } else if (I.st === 2) { const C = I.chk = check(), c = counts(C), n = c.neu + (I.dup === 'upd' ? c.same : 0), few = sp.min && c.neu < sp.min;
      const ord = { nob: 0, err: 1, 'new': 2, same: 3 }, rows = C.rows.slice().sort((a, b2) => ord[a.s] - ord[b2.s] || a.ri - b2.ri);
      b = (I.mem ? '<p class="im-note">' + L('The columns are set as last time for a file like this. ', 'Kolonnene er satt som sist for en fil som denne. ') + '<button class="im-lnk" type="button" data-im="back">' + L('Change', 'Endre') + '</button></p>' : '') +
        '<div class="im-tiles"><div><b class="tnum">' + c.neu + '</b><small>' + (sp.bulk ? L('will be taken in', 'tas med') : L('new, will be added', 'nye legges inn')) + '</small></div><div><b class="tnum">' + c.same + '</b><small>' + L('already there', 'finnes fra før') + '</small></div><div><b class="tnum">' + c.err + '</b><small>' + L('lack something', 'mangler noe') + '</small></div></div>' +
        (C.nob.length ? '<div class="im-nob"><b>' + L('Buildings not found in the register', 'Bygg som ikke ble funnet i registeret') + '</b>' + C.nob.map(o => '<label><span>«' + esc(o.name) + '» · ' + o.n + ' ' + (o.n === 1 ? L('row', 'rad') : L('rows', 'rader')) + '</span><select data-imfix="' + esc(norm(o.name)) + '"><option value="">' + L('Choose the building …', 'Velg bygg …') + '</option>' + blds().filter(r => r.d.st !== 'rv').map(r => '<option value="' + r.id + '">' + esc(bShow(r.id)) + '</option>').join('') + '</select></label>').join('') + '</div>' : '') +
        (c.same ? '<div class="im-pick"><span>' + L('Those already there:', 'De som finnes fra før:') + '</span><label><input type="radio" name="imdup" value="skip"' + (I.dup === 'skip' ? ' checked' : '') + '>' + L('Skip', 'Hopp over') + '</label><label><input type="radio" name="imdup" value="upd"' + (I.dup === 'upd' ? ' checked' : '') + '>' + L('Update from the file', 'Oppdater med fila') + '</label></div>' : '') +
        '<ul class="im-rows">' + rows.slice(0, 60).map(x => '<li><span>' + line(x) + '</span>' + (x.s === 'new' ? tag(L('New', 'Ny'), 'ok') : x.s === 'same' ? tag(L('Already there', 'Finnes fra før'), '') : x.s === 'nob' ? tag(L('Building not found', 'Bygget finnes ikke'), 'bad') : '<span class="im-why">' + tag(x.msg, 'bad') + '</span>') + '</li>').join('') + (rows.length > 60 ? '<li class="t-small">' + L('… and ' + (rows.length - 60) + ' more', '… og ' + (rows.length - 60) + ' til') + '</li>' : '') + '</ul>' +
        (C.more ? '<p class="im-note bad">' + L('Only the first ' + cap() + ' rows are taken in one import – ' + C.more + ' are left out.', 'Bare de første ' + cap() + ' radene tas i én import – ' + C.more + ' blir ikke med.') + '</p>' : '') +
        (few ? '<p class="im-note bad">' + L('Found only ' + c.neu + ' – check the file.', 'Fant bare ' + c.neu + ' – sjekk fila.') + '</p>' : '') + (sp.bulk && sp.note2 ? '<p class="t-small">' + esc(sp.note2) + '</p>' : '') +
        (c.err ? '<p class="t-small">' + L('Rows that lack something are left out. You can download them afterwards, fix them and import again.', 'Rader som mangler noe, blir ikke med. Du kan laste dem ned etterpå, rette dem og importere på nytt.') + '</p>' : '');
      f = back + sp0 + '<button class="t-btn" type="button" data-im="run"' + (n && !few ? '' : ' disabled') + '>' + L('Import ', 'Importer ') + sp.one(n) + '</button>';
    } else { const R = I.res;
      b = R.undone ? '<div class="im-fin"><b>' + L('The import is undone', 'Importen er angret') + '</b><span class="t-small">' + L('The list is as before.', 'Lista er som før.') + '</span></div>'
        : '<div class="im-fin"><b>' + L(sp.one(R.made.length) + ' added', sp.one(R.made.length) + ' lagt inn') + '</b><span class="t-small">' + (sp.bulk ? '' : R.upd.length + ' ' + L('updated', 'oppdatert') + ' · ' + R.skip + ' ' + L('skipped', 'hoppet over') + ' · ') + R.left.length + ' ' + L('left out', 'ble ikke med') + (R.fail ? ' · ' + L('stopped – the rest could not be saved, check the connection', 'stoppet – resten kunne ikke lagres, sjekk nettet') : '') + '</span>' +
          '<div class="im-finb"><button class="t-btn ghost" type="button" data-im="undo">' + L('Undo', 'Angre') + '</button>' + (R.left.length ? '<button class="t-btn ghost" type="button" data-im="rest">' + L('Download the ' + R.left.length + ' left out', 'Last ned de ' + R.left.length + ' som ikke ble med') + '</button>' : '') + '</div></div>';
      f = sp0 + '<button class="t-btn" type="button" data-im="fin">' + L('Done', 'Ferdig') + '</button>';
    }
    const html = '<h2>' + esc(sp.title) + '</h2>' + (I.name ? '<p class="t-small im-file">' + esc(I.name) + '</p>' : '') + stepsHtml() + '<div class="im-body">' + b + '</div><div class="t-btns im-foot">' + f + '</div>';
    const cur = document.querySelector('.t-sheet.im-sh'); if (cur) { const x = cur.querySelector('.t-shx'); cur.innerHTML = html; if (x) cur.prepend(x); } else H.sheet(html, 't-isheet im-sh'); }

  /* ---------- doing it ---------- */
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  async function run(btn) { if (I.busy) return; I.busy = true; const sp = I.spec, C = I.chk || check(), put = sp.put || ((id, d) => H.putQ(sp.kind, id, d));
    const todo = C.rows.filter(x => x.s === 'new' || (x.s === 'same' && I.dup === 'upd')), R = { made: [], upd: [], skip: C.rows.filter(x => x.s === 'same').length - (I.dup === 'upd' ? C.rows.filter(x => x.s === 'same').length : 0), left: C.rows.filter(x => x.s === 'err' || x.s === 'nob'), fail: false, undone: false };
    if (sp.bulk) { if (btn) { btn.disabled = true; btn.textContent = L('Saving …', 'Lagrer …'); } let u = null; try { u = await sp.commit(todo.map(x => x.v), I.name); } catch (e) {}
      if (!u) { I.busy = false; if (btn) btn.disabled = false; H.toast(L('It could not be saved – check the connection and try again.', 'Det kunne ikke lagres – sjekk nettet og prøv igjen.')); draw(); return; }
      R.made = todo.map(() => ''); R.undoFn = u; remember(); I.res = R; I.busy = false; I.st = 3; draw(); if (sp.after) sp.after(); return; }
    for (let i = 0; i < todo.length; i++) { const x = todo[i]; if (btn) { btn.disabled = true; btn.textContent = L('Adding ' + (i + 1) + ' of ' + todo.length + ' …', 'Legger inn ' + (i + 1) + ' av ' + todo.length + ' …'); }
      if (x.s === 'new') { const id = sp.idp + H.rid(), d = sp.make(x.v, null); if (await put(id, d)) R.made.push(id); else { R.fail = true; break; } }
      else { const old = JSON.parse(JSON.stringify(x.old.d)), d = sp.make(x.v, JSON.parse(JSON.stringify(x.old.d))); if (same(old, d)) { R.skip++; continue; } if (await put(x.old.id, d)) R.upd.push([x.old.id, old]); else { R.fail = true; break; } } }
    remember(); I.res = R; I.busy = false; I.st = 3; draw(); if (sp.after) sp.after(); }
  async function undo() { const R = I && I.res, sp = I && I.spec; if (!R || R.undone) return; R.undone = true; const put = sp.put || ((id, d) => H.putQ(sp.kind, id, d));
    if (R.undoFn) await R.undoFn(); else { for (const id of R.made) await (H.delQ || H.del)(id);   /* quietly, like the import itself – its Angre told the others (live walk 2026-12-05) */ for (const u of R.upd) await put(u[0], u[1]); } if (sp.after) sp.after(); }
  async function sheetDl(name, rows, widths) { await H.lccReady(); if (!window.TeamLcc || !window.TeamLcc.xlsx) { H.toast(L('Excel could not be made.', 'Excel kunne ikke lages.')); return; }
    window.TeamLcc.dl(name, window.TeamLcc.xlsx([{ name: L('Import', 'Import'), cols: widths, freeze: [0, 1], rows }])); }
  function fname(s) { return String(s).replace(/[\\/:*?"<>|,;]/g, '').replace(/\s+/g, ' ').trim().slice(0, 100); }
  function head(sp) { return sp.fields.map(f => ({ v: f.n, s: 1 })); }
  function widths(sp) { return sp.fields.map(f => f.t === 'text' || !f.t ? 28 : f.t === 'bld' ? 30 : 16); }
  function template(sp, host) { if (host) H = host; return sheetDl(fname(sp.file || sp.title) + ' – ' + L('template', 'mal') + '.xlsx', [head(sp)], widths(sp)); }
  function exportList(sp, host, recs) { if (host) H = host; const rows = (recs || sp.have()).map(r => { const v = sp.vals(r); return sp.fields.map(f => { const s = show(f, v[f.k]); return s == null ? '' : s; }); });
    return sheetDl(fname(sp.file || sp.title) + '.xlsx', [head(sp)].concat(rows), widths(sp)); }
  function rest() { const R = I.res, hd = hdr(); return sheetDl(fname(I.spec.file || I.spec.title) + ' – ' + L('left out', 'ikke med') + '.xlsx', [hd.map(h => ({ v: h, s: 1 })).concat([{ v: L('What is missing', 'Hva mangler'), s: 1 }])].concat(R.left.map(x => x.r.concat(Array(Math.max(0, hd.length - x.r.length)).fill('')).slice(0, hd.length).concat([x.s === 'nob' ? L('The building «' + x.msg + '» is not in the register', 'Bygget «' + x.msg + '» finnes ikke i registeret') : x.msg]))), hd.map(() => 22).concat([40])); }

  async function take(f) { if (!f || !I) return; try { I.rows = await read(f); I.name = String(f.name).slice(0, 80); I.fix = {}; guess(); if (I.mem && !missing().length) return goCheck(); I.st = 1; draw(); }
    catch (e) { H.toast(L('The file could not be read – use Excel (.xlsx) or CSV.', 'Fila kunne ikke leses – bruk Excel (.xlsx) eller CSV.')); } }
  function open(spec, host, file) { H = host; if (spec.can && !spec.can()) return; I = { spec, st: 0, name: '', rows: null, hi: 0, map: {}, dup: 'skip', fix: {}, res: null, busy: false, mem: false }; draw(); if (file) take(file); }

  document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('[data-im]'); if (!t || !I || !t.closest('.im-sh')) return; const k = t.dataset.im;
    if (k === 'tpl') return void template(I.spec);
    if (k === 'back') { I.st = Math.max(0, I.st === 2 ? 1 : I.st - 1); I.mem = false; return draw(); }
    if (k === 'next') return goCheck();
    if (k === 'run') return void run(t);
    if (k === 'undo') { t.disabled = true; return void undo().then(draw); }
    if (k === 'rest') return void rest();
    if (k === 'fin') { const R = I.res, sp = I.spec; H.closeSheet(); if (R && !R.undone && (R.made.length || R.upd.length) && H.undo) H.undo(L(sp.one(R.made.length + R.upd.length) + ' imported', sp.one(R.made.length + R.upd.length) + ' importert'), () => undo().then(() => { if (sp.done) sp.done(); })); if (sp.after) sp.after(); if (sp.done) sp.done(); } });
  document.addEventListener('change', e => { const t = e.target; if (!I || !t || !t.closest || !t.closest('.im-sh')) return;
    if (t.hasAttribute('data-imfile')) return void take(t.files && t.files[0]);
    if (t.hasAttribute('data-immap')) { const v = t.value; Object.keys(I.map).forEach(j => { if (v && I.map[j] === v) delete I.map[j]; }); if (v) I.map[t.dataset.immap] = v; else delete I.map[t.dataset.immap]; return draw(); }
    if (t.hasAttribute('data-imfix')) { if (t.value) I.fix[t.dataset.imfix] = t.value; else delete I.fix[t.dataset.imfix]; return draw(); }
    if (t.name === 'imdup') { I.dup = t.value; return draw(); } });
  ['dragover', 'drop'].forEach(ev => document.addEventListener(ev, e => { const z = e.target && e.target.closest && e.target.closest('[data-imdrop]'); if (!z || !I) return; e.preventDefault(); if (ev === 'drop' && e.dataTransfer && e.dataTransfer.files[0]) take(e.dataTransfer.files[0]); }));

  window.TeamImp = { open, template, exportList, steps: (at, host) => { if (host) H = host; return stepsHtml(at); }, host: h => { H = h; }, _csv: csv, _date: dateOf };
})();
