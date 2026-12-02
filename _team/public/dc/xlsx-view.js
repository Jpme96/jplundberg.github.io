/* Copied from cmd/xlsx-view.js by _team/build.py – edit it there, not here. */
/* See and edit an Excel file on the device (JP 2026-11-14: "preview the file and edit it myself – any cell, like Excel").
   Used by Document control (Excel with colours) in cmd and in Team (copied there by _team/build.py).
   XlsxView.read(buf, Z)        → Promise<book>: the sheets with their cells, colours, bold, widths and merged cells
   XlsxView.apply(buf, edits, Z) → Promise<Blob>: the same file with your edits written in ({ sheetPath: { A5: 'text' or
                                   { v, bg, b } } }); cell styles stay (a fill or bold makes a copy of the style), a formula
                                   you typed over becomes your text
   XlsxView.open(opt)            → shows the file full screen: sheet tabs, the cells, a bar to type in, select with Shift or
                                   by dragging, arrow keys, start typing to replace, Delete, undo/redo, copy/paste (also to and
                                   from Excel), bold, fill colours, Download
   Z = { zipEntries, inflate, packAll } from Document control (the zip is read and written without a library). */
(function () {
  function zoomOf() { var z = parseFloat(getComputedStyle(document.documentElement).zoom); return z > 0 ? z : 1; }   /* Team on a PC scales the page (CSS zoom): mouse and box positions come in screen px, lengths are set in page px */
  'use strict';
  if (window.XlsxView) return;
  function k(key, en, o) { return window.I18N && I18N.k ? I18N.k(key, en, o) : en; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function colName(n) { var x = ''; while (n > 0) { var m = (n - 1) % 26; x = String.fromCharCode(65 + m) + x; n = Math.floor((n - 1) / 26); } return x; }
  function colNum(ref) { var m = String(ref || '').match(/^[A-Z]+/), n = 0; if (!m) return 0; for (var i = 0; i < m[0].length; i++) n = n * 26 + m[0].charCodeAt(i) - 64; return n; }
  function kids(el, tag) { return el ? [].filter.call(el.childNodes, function (x) { return x.nodeType === 1 && x.localName === tag; }) : []; }
  function one(el, tag) { return el ? el.getElementsByTagNameNS('*', tag)[0] : null; }
  function all(el, tag) { return el ? [].slice.call(el.getElementsByTagNameNS('*', tag)) : []; }
  var XDECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  var xp = new DOMParser();

  /* ---------- colours: rgb, theme (with tint) or the old indexed palette ---------- */
  var IDX = ['000000', 'FFFFFF', 'FF0000', '00FF00', '0000FF', 'FFFF00', 'FF00FF', '00FFFF', '000000', 'FFFFFF', 'FF0000', '00FF00', '0000FF', 'FFFF00', 'FF00FF', '00FFFF', '800000', '008000', '000080', '808000', '800080', '008080', 'C0C0C0', '808080', '9999FF', '993366', 'FFFFCC', 'CCFFFF', '660066', 'FF8080', '0066CC', 'CCCCFF', '000080', 'FF00FF', 'FFFF00', '00FFFF', '800080', '800000', '008080', '0000FF', '00CCFF', 'CCFFFF', 'CCFFCC', 'FFFF99', '99CCFF', 'FF99CC', 'CC99FF', 'FFCC99', '3366FF', '33CCCC', '99CC00', 'FFCC00', 'FF9900', 'FF6600', '666699', '969696', '003366', '339966', '003300', '333300', '993300', '993366', '333399', '333333'];
  function tint(hex, t) {
    if (!t) return hex; var r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
    var f = function (c) { return Math.round(t < 0 ? c * (1 + t) : c + (255 - c) * t); };
    return [f(r), f(g), f(b)].map(function (c) { return ('0' + c.toString(16)).slice(-2); }).join('');
  }
  function colour(el, theme) {
    if (!el) return '';
    var rgb = el.getAttribute('rgb'), th = el.getAttribute('theme'), ix = el.getAttribute('indexed'), t = +el.getAttribute('tint') || 0;
    if (rgb) return '#' + tint(rgb.slice(-6), t);
    if (th != null && theme[+th]) return '#' + tint(theme[+th], t);
    if (ix != null && IDX[+ix]) return '#' + tint(IDX[+ix], t);
    return '';
  }

  /* ---------- reading ---------- */
  function read(buf, Z) {
    var E = {}; Z.zipEntries(buf).forEach(function (z) { E[z.name] = z; });
    function text(nm) { return E[nm] ? Z.inflate(E[nm]).then(function (u) { return new TextDecoder('utf-8').decode(u); }) : Promise.resolve(''); }
    function bin(nm) { return E[nm] ? Z.inflate(E[nm]) : Promise.resolve(null); }
    function relsOf(path) { var d = path.replace(/[^/]+$/, ''), f = path.slice(d.length); return text(d + '_rels/' + f + '.rels').then(function (x) { var m = {}; if (x) all(xp.parseFromString(x, 'application/xml'), 'Relationship').forEach(function (q) { m[q.getAttribute('Id')] = abs(d, q.getAttribute('Target') || ''); }); return m; }); }
    function abs(dir, t) { if (t.charAt(0) === '/') return t.slice(1); var p = (dir + t).split('/'), o = []; p.forEach(function (x) { if (x === '..') o.pop(); else if (x && x !== '.') o.push(x); }); return o.join('/'); }
    /* pictures and charts on a sheet (audit 2026-11-30 – the Befaring Dashboard showed none of its charts): each with the cell it starts in and its size */
    function drawings(path, out) {
      return relsOf(path).then(function (sr) {
        var dp = Object.keys(sr).map(function (k0) { return sr[k0]; }).filter(function (t) { return /drawings\/drawing\d+\.xml$/.test(t); })[0]; if (!dp) return;
        return Promise.all([text(dp), relsOf(dp)]).then(function (a) {
          var dd = xp.parseFromString(a[0] || '<x/>', 'application/xml'), dr = a[1], jobs = [];
          all(dd, 'oneCellAnchor').concat(all(dd, 'twoCellAnchor')).forEach(function (an) {
            var fr = one(an, 'from'), ext = one(an, 'ext'), to = one(an, 'to'), c0 = +(one(fr, 'col') || {}).textContent || 0, r0 = +(one(fr, 'row') || {}).textContent || 0;
            var w = ext ? +ext.getAttribute('cx') / 9525 : 0, h = ext ? +ext.getAttribute('cy') / 9525 : 0, it = { c: c0 + 1, r: r0 + 1, w: w, h: h };
            if (!w && to) { it.c2 = +(one(to, 'col') || {}).textContent + 1; it.r2 = +(one(to, 'row') || {}).textContent + 1; }
            var bl = one(an, 'blip'), ch = one(an, 'chart'), rid = bl ? (bl.getAttribute('r:embed') || bl.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed')) : ch ? (ch.getAttribute('r:id') || ch.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')) : '';
            if (!rid || !dr[rid]) return;
            if (bl) jobs.push(bin(dr[rid]).then(function (u) { if (u) { it.img = URL.createObjectURL(new Blob([u], { type: /\.png$/i.test(dr[rid]) ? 'image/png' : 'image/jpeg' })); out.draw.push(it); } }));
            else jobs.push(text(dr[rid]).then(function (x) { if (x) { it.chart = chartOf(xp.parseFromString(x, 'application/xml')); if (it.chart) out.draw.push(it); } }));
          });
          return Promise.all(jobs);
        });
      });
    }
    return Promise.all([text('xl/workbook.xml'), text('xl/_rels/workbook.xml.rels'), text('xl/sharedStrings.xml'), text('xl/styles.xml'), text('xl/theme/theme1.xml')]).then(function (r) {
      var rel = {}, ss = [], list = [], theme = [];
      if (r[1]) all(xp.parseFromString(r[1], 'application/xml'), 'Relationship').forEach(function (x) { rel[x.getAttribute('Id')] = x.getAttribute('Target'); });
      if (r[2]) all(xp.parseFromString(r[2], 'application/xml'), 'si').forEach(function (si) { ss.push(all(si, 't').map(function (t) { return t.textContent; }).join('')); });
      if (r[4]) { var cs = one(xp.parseFromString(r[4], 'application/xml'), 'clrScheme'), ord = ['lt1', 'dk1', 'lt2', 'dk2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'];
        ord.forEach(function (nm, i) { var n = cs && one(cs, nm), c = n && (one(n, 'srgbClr') || one(n, 'sysClr')); theme[i] = c ? (c.getAttribute('val') && c.localName === 'srgbClr' ? c.getAttribute('val') : c.getAttribute('lastClr') || (i % 2 ? '000000' : 'FFFFFF')) : ''; }); }
      var X = [];   /* one entry per cell style: background, text colour, bold, italic, alignment, wrap, date */
      if (r[3]) {
        var sd = xp.parseFromString(r[3], 'application/xml'), fills = kids(one(sd, 'fills'), 'fill'), fonts = kids(one(sd, 'fonts'), 'font'), nf = {};
        kids(one(sd, 'numFmts'), 'numFmt').forEach(function (n) { nf[n.getAttribute('numFmtId')] = n.getAttribute('formatCode') || ''; });
        kids(one(sd, 'cellXfs'), 'xf').forEach(function (x) {
          var f = fills[+x.getAttribute('fillId') || 0], pf = f && one(f, 'patternFill'), fo = fonts[+x.getAttribute('fontId') || 0], al = one(x, 'alignment'), id = x.getAttribute('numFmtId') || '0';
          X.push({ bg: pf && pf.getAttribute('patternType') === 'solid' ? colour(one(pf, 'fgColor'), theme) : '', fg: fo ? colour(one(fo, 'color'), theme) : '', b: !!(fo && one(fo, 'b') && one(fo, 'b').getAttribute('val') !== '0'), i: !!(fo && one(fo, 'i')),
            al: al ? al.getAttribute('horizontal') || '' : '', wrap: !!(al && al.getAttribute('wrapText') === '1'), date: (+id >= 14 && +id <= 22) || /[dy]/i.test((nf[id] || '').replace(/"[^"]*"|\[[^\]]*\]/g, '')) });
        });
      }
      if (r[0]) all(xp.parseFromString(r[0], 'application/xml'), 'sheet').forEach(function (s) {
        var id = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'), t = rel[id];
        if (t && s.getAttribute('state') !== 'hidden' && s.getAttribute('state') !== 'veryHidden') list.push({ name: s.getAttribute('name') || '', path: t.charAt(0) === '/' ? t.slice(1) : 'xl/' + t.replace(/^\.\//, '') });
      });
      return Promise.all(list.map(function (sh) {
        return text(sh.path).then(function (x) {
          var doc = xp.parseFromString(x || '<worksheet/>', 'application/xml'), cells = {}, maxR = 0, maxC = 0, cols = {}, hideC = {}, rows = {}, merges = [];
          kids(one(doc, 'cols'), 'col').forEach(function (c) { for (var i = +c.getAttribute('min'); i <= Math.min(+c.getAttribute('max'), 200); i++) { cols[i] = +c.getAttribute('width') || 0; if (c.getAttribute('hidden') === '1') hideC[i] = 1; } });
          all(doc, 'row').forEach(function (row) {
            var rn = +row.getAttribute('r'); if (!rn) return;
            rows[rn] = { ht: +row.getAttribute('ht') || 0, hidden: row.getAttribute('hidden') === '1' };
            kids(row, 'c').forEach(function (c) {
              var ref = c.getAttribute('r'); if (!ref) return;
              var t = c.getAttribute('t'), v = one(c, 'v'), is = one(c, 'is'), s = +c.getAttribute('s') || 0, val = '';
              if (t === 's' && v) val = ss[+v.textContent] || ''; else if (t === 'inlineStr' && is) val = all(is, 't').map(function (q) { return q.textContent; }).join(''); else if (t === 'b' && v) val = v.textContent === '1' ? 'TRUE' : 'FALSE'; else if (v) val = v.textContent;
              var num = !t || t === 'n';
              if (num && val !== '' && X[s] && X[s].date && isFinite(+val)) { var d = new Date(Math.round((+val - 25569) * 864e5)); val = d.getUTCDate() + '.' + (d.getUTCMonth() + 1) + '.' + d.getUTCFullYear(); }
              else if (num && val !== '' && isFinite(+val) && /\.\d{6,}/.test(val)) val = String(Math.round(+val * 1e6) / 1e6);
              var cn = colNum(ref);
              cells[ref] = { v: val, s: s, f: !!one(c, 'f'), num: num };
              if (val !== '' || (X[s] && X[s].bg)) { maxR = Math.max(maxR, rn); maxC = Math.max(maxC, cn); }
            });
          });
          all(doc, 'mergeCell').forEach(function (m) { var p = String(m.getAttribute('ref') || '').split(':'); if (p.length === 2) merges.push([colNum(p[0]), +p[0].replace(/^[A-Z]+/, ''), colNum(p[1]), +p[1].replace(/^[A-Z]+/, '')]); });
          var out = { name: sh.name, path: sh.path, cells: cells, maxR: Math.min(maxR, 3000), maxC: Math.min(maxC, 60), cols: cols, hideC: hideC, rows: rows, merges: merges, draw: [] };
          return drawings(sh.path, out).then(function () { return out; }, function () { return out; });
        });
      })).then(function (sheets) { return { sheets: sheets, X: X }; });
    });
  }

  function chartOf(doc) {
    var pa = one(doc, 'plotArea'); if (!pa) return null; var bar = one(pa, 'barChart'), line = one(pa, 'lineChart'), ct = bar || line; if (!ct) return null;
    var tt = one(one(doc, 'chart'), 'title'), title = tt ? all(tt, 't').map(function (t) { return t.textContent; }).join('') : '';
    var ser = kids(ct, 'ser').map(function (se) {
      var tx = one(se, 'tx'), cat = one(se, 'cat'), val = one(se, 'val'), pts = function (n) { return n ? all(n, 'pt').map(function (p) { return (one(p, 'v') || {}).textContent || ''; }) : []; };
      var sp = kids(se, 'spPr')[0], clr = function (n) { var c = n && (one(n, 'srgbClr')); return c ? '#' + c.getAttribute('val') : ''; };
      return { name: tx ? pts(tx).join('') : '', cats: pts(cat), vals: pts(val).map(Number), color: clr(sp && (one(sp, 'solidFill') || one(sp, 'ln'))), pts: kids(se, 'dPt').map(function (d) { return clr(one(d, 'solidFill')); }) };
    });
    var gr = one(ct, 'grouping'), dir = one(ct, 'barDir');
    return { type: line ? 'line' : 'bar', horiz: !!(dir && dir.getAttribute('val') === 'bar'), stacked: !!(gr && /stacked/.test(gr.getAttribute('val'))), title: title, ser: ser, legend: !!one(one(doc, 'chart'), 'legend') };
  }
  function chartSvg(ch, W, H) {
    var e = function (v) { return esc(String(v)); }, cats = (ch.ser[0] || {}).cats || [], n = cats.length, P = { t: ch.title ? 30 : 10, b: ch.legend ? 34 : 14, l: 12, r: 14 }, o = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" font-family="Arial, sans-serif"><rect width="' + W + '" height="' + H + '" fill="#fff" stroke="#e4e4e8"/>';
    if (ch.title) o += '<text x="' + W / 2 + '" y="20" text-anchor="middle" font-size="13" font-weight="700" fill="#18181b">' + e(ch.title) + '</text>';
    if (!n) return o + '</svg>';
    var tot = cats.map(function (c, i) { return ch.ser.reduce(function (a, s) { return a + (ch.stacked ? (s.vals[i] || 0) : 0); }, 0); }), mx = Math.max(1, ch.stacked ? Math.max.apply(null, tot) : Math.max.apply(null, ch.ser.map(function (s) { return Math.max.apply(null, s.vals.concat([0])); })));
    if (ch.type === 'bar' && ch.horiz) {
      var lw = Math.min(150, Math.max.apply(null, cats.map(function (c) { return String(c).length; })) * 6.2 + 10), x0 = P.l + lw, iw = W - x0 - P.r, ih = H - P.t - P.b, bh = ih / n;
      cats.forEach(function (c, i) { var y = P.t + i * bh; o += '<text x="' + (x0 - 6) + '" y="' + (y + bh / 2 + 4) + '" text-anchor="end" font-size="10" fill="#575762">' + e(c) + '</text>'; var acc = 0;
        ch.ser.forEach(function (s, j) { var v = s.vals[i] || 0, w = v / mx * iw, hh = ch.stacked ? bh * .6 : bh * .6 / ch.ser.length, yy = ch.stacked ? y + bh * .2 : y + bh * .2 + j * hh; if (v) o += '<rect x="' + (x0 + acc) + '" y="' + yy + '" width="' + w + '" height="' + hh + '" fill="' + (s.pts[i] || s.color || '#2a2859') + '"/>'; if (ch.stacked) acc += w; }); });
    } else {
      var x1 = P.l + 40, iw2 = W - x1 - P.r, ih2 = H - P.t - P.b - 16, y1 = P.t + ih2, step = iw2 / n;
      [0, .5, 1].forEach(function (g) { var y = y1 - g * ih2; o += '<line x1="' + x1 + '" x2="' + (W - P.r) + '" y1="' + y + '" y2="' + y + '" stroke="#e4e4e8"/><text x="' + (x1 - 4) + '" y="' + (y + 3) + '" text-anchor="end" font-size="9" fill="#575762">' + e(Math.round(mx * g).toLocaleString('nb-NO')) + '</text>'; });
      cats.forEach(function (c, i) { o += '<text x="' + (x1 + step * (i + .5)) + '" y="' + (y1 + 13) + '" text-anchor="middle" font-size="9" fill="#575762">' + e(c) + '</text>'; });
      ch.ser.forEach(function (s, j) {
        if (ch.type === 'line') { var pts = s.vals.map(function (v, i) { return (x1 + step * (i + .5)) + ',' + (y1 - (v || 0) / mx * ih2); }); o += '<polyline fill="none" stroke="' + (s.color || '#2a2859') + '" stroke-width="2.5" points="' + pts.join(' ') + '"/>' + pts.map(function (p) { var q = p.split(','); return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="3.5" fill="' + (s.color || '#2a2859') + '"/>'; }).join(''); }
        else s.vals.forEach(function (v, i) { var bw = step * .6 / ch.ser.length, h = (v || 0) / mx * ih2; o += '<rect x="' + (x1 + step * i + step * .2 + j * bw) + '" y="' + (y1 - h) + '" width="' + bw + '" height="' + h + '" fill="' + (s.pts[i] || s.color || '#2a2859') + '"/>'; });
      });
    }
    if (ch.legend && ch.ser.length > 1) { var lx = P.l; ch.ser.forEach(function (s) { o += '<rect x="' + lx + '" y="' + (H - 18) + '" width="10" height="10" fill="' + (s.color || '#999') + '"/><text x="' + (lx + 14) + '" y="' + (H - 9) + '" font-size="10" fill="#575762">' + e(s.name) + '</text>'; lx += 26 + String(s.name).length * 6; }); }
    return o + '</svg>';
  }
  /* lays the pictures and charts over the cells they start in (not while the rows are filtered or sorted) */
  /* the zoom (JP 2026-12-02 22:22 "when I zoom I cannot see all the row"): the columns, rows, letters and pictures are sized from it –
     never CSS zoom, which Safari left the columns out of, so text grew inside narrow columns */
  var ZZ = 1;
  function placeDraw(grid, sh, vw) {
    var old = grid.querySelector('.xv-draw'); if (old) old.remove();
    var t = grid.querySelector('.xv-t'); if (!t || !sh.draw || !sh.draw.length || (vw && (vw.q || vw.c))) return;
    var lay = document.createElement('div'); lay.className = 'xv-draw'; lay.style.left = t.offsetLeft + 'px'; lay.style.top = t.offsetTop + 'px'; lay.style.width = t.offsetWidth + 'px'; lay.style.height = t.offsetHeight + 'px'; t.parentNode.insertBefore(lay, t); grid.classList.add('xv-hasdraw');
    sh.draw.forEach(function (d) { var td = t.querySelector('[data-xvr="' + colName(d.c) + d.r + '"]') || cellAt(t, d.c, d.r); if (!td) return;
      var el = document.createElement('div'); el.className = 'xv-obj'; el.style.left = td.offsetLeft + 'px'; el.style.top = td.offsetTop + 'px';
      var w = (d.w || 200) * ZZ, h = (d.h || 150) * ZZ; if (d.img) el.innerHTML = '<img src="' + d.img + '" alt="" style="width:' + w + 'px;height:' + h + 'px">'; else el.innerHTML = chartSvg(d.chart, Math.round(w), Math.round(h));
      lay.appendChild(el); });
  }
  function cellAt(t, c, r) { var row = t.querySelector('[data-xvr$="' + r + '"]'); if (!row) return null; var tr = row.parentNode, x = 0; for (var i = 1; i < c; i++) { var q = tr.querySelector('[data-xvr="' + colName(i) + r + '"]'); if (q) x = q; } return x || row; }
  /* ---------- writing your edits back ----------
     an edit is text (the old shape) or { v: text, bg: '#rrggbb' or '' (no fill), b: true/false (bold) } */
  function norm(e) { return e == null ? null : typeof e === 'object' ? e : { v: String(e) }; }
  /* rows put in or taken out: edits[path]['@rows'] = [{ op: 'ins' | 'del', r }], in order; the cell edits use the rows as they are after them */
  function rowOps(ed) { return ed && Array.isArray(ed['@rows']) ? ed['@rows'] : []; }
  function mapRow(n, op) { return op.op === 'ins' ? (n >= op.r ? n + 1 : n) : (n === op.r ? null : n > op.r ? n - 1 : n); }
  function origRow(ops, n) { for (var i = (ops || []).length - 1; i >= 0 && n != null; i--) { var op = ops[i]; n = op.op === 'ins' ? (n === op.r ? null : n > op.r ? n - 1 : n) : (n >= op.r ? n + 1 : n); } return n; }
  /* a cell reference text (A1, $B$7, C3:D9) with its rows moved – for formulas and ranges in the same sheet */
  function shiftRefs(txt, op) {
    return String(txt).replace(/(^|[^A-Za-z0-9_!.'"])(\$?)([A-Z]{1,3})(\$?)(\d{1,7})(?![\d(A-Za-z_])/g, function (m0, pre, d1, col, d2, row) { var n = mapRow(+row, op); return pre + d1 + col + d2 + (n == null ? (op.r > 1 ? op.r - 1 : 1) : n); });
  }
  function shiftModel(sh, op) {
    var cells = {}, rows = {};
    Object.keys(sh.cells).forEach(function (ref) { var m = ref.match(/^([A-Z]+)(\d+)$/); if (!m) return; var n = mapRow(+m[2], op); if (n != null) cells[m[1] + n] = sh.cells[ref]; });
    Object.keys(sh.rows).forEach(function (r) { var n = mapRow(+r, op); if (n != null) rows[n] = sh.rows[r]; });
    sh.merges = sh.merges.map(function (g) { var a = mapRow(g[1], op), b = mapRow(g[3], op); if (op.op === 'del') { if (a == null && b == null) return null; if (a == null) a = op.r; if (b == null) b = op.r - 1; } return b >= a ? [g[0], a, g[2], b] : null; }).filter(Boolean);
    sh.cells = cells; sh.rows = rows; sh.maxR = Math.max(1, sh.maxR + (op.op === 'ins' ? 1 : -1));
  }
  function apply(buf, edits, Z) {
    var paths = Object.keys(edits || {}).filter(function (p) { return Object.keys(edits[p] || {}).length; });
    if (!paths.length) return Promise.resolve(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    var ents = Z.zipEntries(buf), E = {}, xs = new XMLSerializer(), dropCalc = false, fmt = false;
    ents.forEach(function (z) { E[z.name] = z; });
    paths = paths.filter(function (p) { return E[p]; });
    paths.forEach(function (p) { Object.keys(edits[p]).forEach(function (r) { var e = norm(edits[p][r]); if (e && ('bg' in e || 'b' in e)) fmt = true; }); });
    var names = paths.concat(fmt && E['xl/styles.xml'] ? ['xl/styles.xml'] : []);
    return Promise.all(names.map(function (p) { return Z.inflate(E[p]).then(function (u) { return new TextDecoder('utf-8').decode(u); }); })).then(function (xml) {
      var out = {}, sd = null, SN = '', xfFor = null;
      if (fmt && E['xl/styles.xml']) {
        sd = xp.parseFromString(xml[xml.length - 1], 'application/xml'); SN = sd.documentElement.namespaceURI;
        var fills = one(sd, 'fills'), fonts = one(sd, 'fonts'), xfs = one(sd, 'cellXfs'), memo = {}, fillMemo = {}, fontMemo = {};
        xfFor = function (old, e) {
          var key = old + '|' + ('bg' in e ? e.bg : '~') + '|' + ('b' in e ? e.b : '~'); if (key in memo) return memo[key];
          var list = kids(xfs, 'xf'), x = (list[old] || list[0]).cloneNode(true);
          if ('bg' in e) {
            var fid = 0;
            if (e.bg) { if (!(e.bg in fillMemo)) { var f = sd.createElementNS(SN, 'fill'), pf = sd.createElementNS(SN, 'patternFill'), fg = sd.createElementNS(SN, 'fgColor'), bgc = sd.createElementNS(SN, 'bgColor'); pf.setAttribute('patternType', 'solid'); fg.setAttribute('rgb', 'FF' + e.bg.replace('#', '').toUpperCase()); bgc.setAttribute('indexed', '64'); pf.appendChild(fg); pf.appendChild(bgc); f.appendChild(pf); fills.appendChild(f); fills.setAttribute('count', kids(fills, 'fill').length); fillMemo[e.bg] = kids(fills, 'fill').length - 1; } fid = fillMemo[e.bg]; }
            x.setAttribute('fillId', fid); x.setAttribute('applyFill', '1');
          }
          if ('b' in e && fonts) {
            var fk = (+x.getAttribute('fontId') || 0) + '|' + e.b;
            if (!(fk in fontMemo)) { var fl = kids(fonts, 'font'), fo = (fl[+x.getAttribute('fontId') || 0] || fl[0]).cloneNode(true); kids(fo, 'b').forEach(function (b) { fo.removeChild(b); }); if (e.b) fo.insertBefore(sd.createElementNS(SN, 'b'), fo.firstChild); fonts.appendChild(fo); fonts.setAttribute('count', kids(fonts, 'font').length); fontMemo[fk] = kids(fonts, 'font').length - 1; }
            x.setAttribute('fontId', fontMemo[fk]); x.setAttribute('applyFont', '1');
          }
          xfs.appendChild(x); xfs.setAttribute('count', list.length + 1); return (memo[key] = list.length);
        };
      }
      paths.forEach(function (p, i) {
        var doc = xp.parseFromString(xml[i], 'application/xml'), NS = doc.documentElement.namespaceURI, data = one(doc, 'sheetData'); if (!data) return;
        rowOps(edits[p]).forEach(function (op) {
          kids(data, 'row').forEach(function (r) {
            var n = mapRow(+r.getAttribute('r'), op);
            if (n == null) { kids(r, 'c').forEach(function (c) { if (one(c, 'f')) dropCalc = true; }); data.removeChild(r); return; }
            r.setAttribute('r', n); kids(r, 'c').forEach(function (c) { var cr = c.getAttribute('r'); if (cr) c.setAttribute('r', cr.replace(/\d+$/, n)); });
          });
          all(doc, 'f').forEach(function (fe) { var t0 = fe.textContent; if (t0) { var t1 = shiftRefs(t0, op); if (t1 !== t0) { fe.textContent = t1; dropCalc = true; } } if (fe.getAttribute('ref')) fe.setAttribute('ref', shiftRefs(fe.getAttribute('ref'), op)); });
          all(doc, 'mergeCell').forEach(function (m) { var g = String(m.getAttribute('ref') || '').split(':'); if (g.length !== 2) return; var a = mapRow(+g[0].replace(/^[A-Z$]+/, ''), op), b = mapRow(+g[1].replace(/^[A-Z$]+/, ''), op); if (op.op === 'del') { if (a == null && b == null) { m.parentNode.removeChild(m); return; } if (a == null) a = op.r; if (b == null) b = op.r - 1; } if (b < a) { m.parentNode.removeChild(m); return; } m.setAttribute('ref', g[0].replace(/\d+$/, a) + ':' + g[1].replace(/\d+$/, b)); });
          var mc = one(doc, 'mergeCells'); if (mc) { var nmc = kids(mc, 'mergeCell').length; if (nmc) mc.setAttribute('count', nmc); else mc.parentNode.removeChild(mc); }
          ['conditionalFormatting', 'dataValidation', 'selection'].forEach(function (tag) { all(doc, tag).forEach(function (x) { if (x.getAttribute('sqref')) x.setAttribute('sqref', shiftRefs(x.getAttribute('sqref'), op)); }); });
          all(doc, 'hyperlink').forEach(function (x) { if (x.getAttribute('ref')) x.setAttribute('ref', shiftRefs(x.getAttribute('ref'), op)); });
          var dim = one(doc, 'dimension'); if (dim && dim.getAttribute('ref')) dim.setAttribute('ref', shiftRefs(dim.getAttribute('ref'), op));
        });
        var rows = {}; kids(data, 'row').forEach(function (r) { rows[+r.getAttribute('r')] = r; });
        Object.keys(edits[p]).forEach(function (ref) {
          var m = ref.match(/^([A-Z]+)(\d+)$/), e = norm(edits[p][ref]); if (!m || !e) return;
          var n = +m[2], col = colNum(m[1]), r = rows[n];
          if (!r) { r = doc.createElementNS(NS, 'row'); r.setAttribute('r', n); var after = kids(data, 'row').filter(function (x) { return +x.getAttribute('r') > n; })[0]; data.insertBefore(r, after || null); rows[n] = r; }
          var c = null, cs = kids(r, 'c');
          for (var j = 0; j < cs.length && !c; j++) { var c0 = colNum(cs[j].getAttribute('r')); if (c0 === col) c = cs[j]; else if (c0 > col) { c = doc.createElementNS(NS, 'c'); c.setAttribute('r', ref); r.insertBefore(c, cs[j]); } }
          if (!c) { c = doc.createElementNS(NS, 'c'); c.setAttribute('r', ref); r.appendChild(c); }
          if (xfFor && ('bg' in e || 'b' in e)) c.setAttribute('s', xfFor(+c.getAttribute('s') || 0, e));
          if (!('v' in e)) return;
          var v = String(e.v), wasNum = !c.getAttribute('t') || c.getAttribute('t') === 'n';
          if (one(c, 'f')) dropCalc = true;
          while (c.firstChild) c.removeChild(c.firstChild); c.removeAttribute('t');
          if (v === '') return;
          if (wasNum && /^-?\d+([.,]\d+)?$/.test(v.trim()) && !/^0\d/.test(v.trim())) { var vv = doc.createElementNS(NS, 'v'); vv.textContent = v.trim().replace(',', '.'); c.appendChild(vv); return; }
          c.setAttribute('t', 'inlineStr'); var is = doc.createElementNS(NS, 'is'), t = doc.createElementNS(NS, 't'); t.setAttribute('xml:space', 'preserve'); t.textContent = v; is.appendChild(t); c.appendChild(is);
        });
        out[p] = XDECL + xs.serializeToString(doc).replace(/^<\?xml[^>]*\?>\s*/, '');
      });
      if (sd) out['xl/styles.xml'] = XDECL + xs.serializeToString(sd).replace(/^<\?xml[^>]*\?>\s*/, '');
      /* a formula typed over: Excel's list of formulas (calcChain) is dropped, Excel rebuilds it */
      var list = ents.filter(function (z) { return !(dropCalc && z.name === 'xl/calcChain.xml'); });
      var fix = dropCalc && E['xl/calcChain.xml'] ? ['[Content_Types].xml', 'xl/_rels/workbook.xml.rels'].filter(function (x) { return E[x]; }) : [];
      return Promise.all(fix.map(function (x) { return Z.inflate(E[x]).then(function (u) { return new TextDecoder('utf-8').decode(u); }); })).then(function (fx) {
        fix.forEach(function (x, i) { out[x] = fx[i].replace(/<Override[^>]*calcChain[^>]*\/>/g, '').replace(/<Relationship[^>]*calcChain[^>]*\/>/g, ''); });
        return Z.packAll(list.map(function (z) { return z.name in out ? { name: z.name, text: out[z.name] } : { keep: z }; }));
      });
    });
  }

  /* ---------- the view ---------- */
  var SW = [['', 'ui.xv-nofill', 'No fill'], ['#C7FDE9', 'ui.xv-green', 'Green'], ['#FFE7BC', 'ui.xv-yellow', 'Yellow'], ['#F2DEFF', 'ui.xv-orange', 'Orange'], ['#FFDFDC', 'ui.xv-red', 'Red'], ['#E8DFD6', 'ui.xv-grey', 'Grey'], ['#B3F5FF', 'ui.xv-blue', 'Blue']];   /* Oslo kommune's light tints, the same as the status fills (JP 2026-11-24) */
  function look(sh, X, edits, ref) {
    var c = sh.cells[ref], x = c ? X[c.s] || {} : {}, e = norm((edits[sh.path] || {})[ref]) || {};
    var v = 'v' in e ? e.v : c ? c.v : '', bg = 'bg' in e ? e.bg : x.bg, b = 'b' in e ? e.b : x.b, st = [];
    if (bg) st.push('background:' + bg); if (x.fg && x.fg.toLowerCase() !== '#000000') st.push('color:' + x.fg);
    if (b) st.push('font-weight:700'); if (x.i) st.push('font-style:italic');
    var al = x.al || (c && c.num && v !== '' && isFinite(+v) && !('v' in e) ? 'right' : ''); if (al === 'center' || al === 'right' || al === 'left') st.push('text-align:' + al);
    return { v: v, b: !!b, bg: bg || '', st: st.join(';'), wrap: !!x.wrap, f: !!(c && c.f && !('v' in e)) };
  }
  /* the rows to show: all of them, or (sorting / filtering – the view only, the file keeps its order) the header first, then the rest */
  function viewRows(sh, X, edits, vw) {
    var R = Math.max(sh.maxR, 1) + 3, l = [], r;
    for (r = 1; r <= R; r++) if (!(sh.rows[r] || {}).hidden) l.push(r);
    if (!vw || (!vw.q && !vw.c)) return l;
    var C = Math.max(sh.maxC, 1) + 1, text = function (r0) { var t = []; for (var c = 1; c <= C; c++) t.push(look(sh, X, edits, colName(c) + r0).v); return t; };
    var head = l.filter(function (r0) { return text(r0).join('').trim(); })[0] || 1, body = l.filter(function (r0) { return r0 > head; });
    if (vw.q) { var q = vw.q.toLowerCase(); body = body.filter(function (r0) { return text(r0).join(' ').toLowerCase().indexOf(q) > -1; }); }
    else body = body.filter(function (r0) { return text(r0).join('').trim(); });
    if (vw.c) body.sort(function (a, b) { var x = look(sh, X, edits, colName(vw.c) + a).v, y = look(sh, X, edits, colName(vw.c) + b).v, nx = parseFloat(String(x).replace(',', '.')), ny = parseFloat(String(y).replace(',', '.'));
      var d = isFinite(nx) && isFinite(ny) && /^[\d\s.,-]+$/.test(x + y) ? nx - ny : String(x).localeCompare(String(y), 'nb', { numeric: true }); return (vw.dir || 1) * d || a - b; });
    return l.filter(function (r0) { return r0 <= head; }).concat(body);
  }
  function sheetHtml(sh, X, edits, vw) {
    var R = Math.max(sh.maxR, 1) + 3, C = Math.max(sh.maxC, 1) + 1, skip = {}, span = {}, rowsShown = viewRows(sh, X, edits, vw), plain = vw && (vw.q || vw.c);
    if (!plain) sh.merges.forEach(function (m) { span[colName(m[0]) + m[1]] = ' colspan="' + (m[2] - m[0] + 1) + '" rowspan="' + (m[3] - m[1] + 1) + '"'; for (var r = m[1]; r <= m[3]; r++) for (var c = m[0]; c <= m[2]; c++) if (r !== m[1] || c !== m[0]) skip[colName(c) + r] = 1; });
    var h = '<table class="xv-t"><colgroup><col data-w="38" style="width:' + Math.round(38 * ZZ) + 'px">';
    for (var c = 1; c <= C; c++) if (!sh.hideC[c]) { var w0 = Math.round(Math.max(28, Math.min(480, (sh.cols[c] || 8.43) * 7 + 5))); h += '<col data-w="' + w0 + '" style="width:' + Math.round(w0 * ZZ) + 'px">'; }
    h += '</colgroup><thead><tr><th></th>';
    for (c = 1; c <= C; c++) if (!sh.hideC[c]) h += '<th data-xvc="' + c + '" title="' + esc(k('ui.xv-sort', 'Sort by this column (only the view)')) + '">' + colName(c) + (vw && vw.c === c ? ' <i class="bi bi-sort-' + (vw.dir < 0 ? 'down' : 'up') + '"></i>' : '') + '</th>';
    h += '</tr></thead><tbody>';
    for (var ri = 0; ri < rowsShown.length; ri++) {
      var r = rowsShown[ri], row = sh.rows[r] || {};
      h += '<tr' + (row.ht ? ' data-h="' + Math.round(row.ht * 1.333) + '" style="height:' + Math.round(row.ht * 1.333 * ZZ) + 'px"' : '') + '><th>' + r + '</th>';
      for (c = 1; c <= C; c++) {
        if (sh.hideC[c]) continue; var ref = colName(c) + r; if (skip[ref]) continue;
        var L = look(sh, X, edits, ref);
        h += '<td data-xvr="' + ref + '"' + (span[ref] || '') + (L.wrap ? ' class="w"' : '') + (L.st ? ' style="' + L.st + '"' : '') + '>' + esc(L.v) + '</td>';
      }
      h += '</tr>';
    }
    return h + '</tbody></table>';
  }
  function tsv(text) {   /* what Excel puts on the clipboard: rows by line, cells by tab, "quoted" when they hold a line break */
    var rows = [[]], cur = '', q = false, s = String(text || '').replace(/\r\n?/g, '\n').replace(/\n$/, '');
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (q) { if (ch === '"' && s[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"' && cur === '') q = true; else if (ch === '\t') { rows[rows.length - 1].push(cur); cur = ''; } else if (ch === '\n') { rows[rows.length - 1].push(cur); rows.push([]); cur = ''; } else cur += ch;
    }
    rows[rows.length - 1].push(cur); return rows;
  }
  function open(opt) {
    /* opt: { blob, title, edits, Z, start, cls, note, actions: [{ icon, label, run(close) }], onEdits(edits), onFill(path, refs, bg) → text, download(blob) } */
    var box = document.createElement('div'); box.className = 'xv' + (opt.cls ? ' ' + opt.cls : '');   /* Team: dc-host, so its colours apply */
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    var tb = function (a, icon, label, more) { return '<button type="button" class="xv-tb" data-xv="' + a + '" title="' + esc(label) + '" aria-label="' + esc(label) + '"' + (more || '') + '><i class="bi bi-' + icon + '"></i></button>'; };
    box.innerHTML = '<div class="xv-top"><button type="button" class="xv-x" data-xv="close" aria-label="' + esc(k('ui.close', 'Close')) + '"><i class="bi bi-x-lg"></i></button><b class="xv-title">' + esc(opt.title || '') + '</b>' +
      (opt.actions || []).map(function (a, i) { return '<button type="button" class="text-btn xv-act" data-xva="' + i + '"><i class="bi bi-' + a.icon + '"></i> <span>' + esc(a.label) + '</span></button>'; }).join('') +
      '<button type="button" class="pill-btn xv-dl" data-xv="dl"><i class="bi bi-download"></i> <span>' + esc(k('ui.xv-download', 'Download')) + '</span></button></div>' +
      (opt.note ? '<p class="xv-note">' + opt.note + '</p>' : '') +
      '<div class="xv-tabs" role="tablist"></div>' +
      '<div class="xv-tools" role="toolbar">' + tb('undo', 'arrow-counterclockwise', k('ui.xv-undo', 'Undo'), ' disabled') + tb('redo', 'arrow-clockwise', k('ui.xv-redo', 'Redo'), ' disabled') + '<span class="xv-sep"></span>' +
        tb('bold', 'type-bold', k('ui.xv-bold', 'Bold')) + tb('fill', 'paint-bucket', k('ui.xv-fill', 'Fill colour'), ' aria-haspopup="true"') + tb('clear', 'backspace', k('ui.xv-clear', 'Clear the cells')) + '<span class="xv-sep"></span>' +
        tb('copy', 'copy', k('ui.xv-copy', 'Copy')) + tb('paste', 'clipboard', k('ui.xv-paste', 'Paste')) + '<span class="xv-sep"></span>' +
        tb('rowins', 'plus-square', k('ui.xv-row-ins', 'Insert a row above')) + tb('rowdel', 'dash-square', k('ui.xv-row-del', 'Delete the rows')) + '<span class="xv-sep"></span>' +
        '<span class="xv-zoom" role="group" aria-label="' + esc(k('ui.xv-zoom', 'Zoom')) + '">' + tb('zout', 'zoom-out', k('ui.xv-zoom-out', 'Zoom out')) + '<button type="button" class="xv-tb xv-zv" data-xv="z100" title="' + esc(k('ui.xv-zoom-100', 'Back to 100 %')) + '">100 %</button>' + tb('zin', 'zoom-in', k('ui.xv-zoom-in', 'Zoom in')) + tb('zfit', 'arrows-angle-expand', k('ui.xv-zoom-fit', 'Fit the width')) + '</span><span class="xv-sep"></span>' +
        '<label class="xv-find"><i class="bi bi-funnel"></i><input type="search" data-xvq placeholder="' + esc(k('ui.xv-filter', 'Filter rows')) + '" aria-label="' + esc(k('ui.xv-filter', 'Filter rows')) + '"></label>' +
        '<div class="xv-sw" hidden>' + SW.map(function (w) { return '<button type="button" data-xvfill="' + w[0] + '" title="' + esc(k(w[1], w[2])) + '" aria-label="' + esc(k(w[1], w[2])) + '" style="--sw:' + (w[0] || 'transparent') + '"></button>'; }).join('') + '</div></div>' +
      '<div class="xv-bar"><span class="xv-ref">–</span><textarea class="xv-in" rows="1" disabled placeholder="' + esc(k('ui.xv-tap', 'Tap a cell to change it')) + '"></textarea></div>' +
      '<div class="xv-grid" tabindex="0"><p class="xv-wait">' + esc(k('ui.xv-reading', 'Reading the file …')) + '</p></div><p class="xv-foot"></p>';
    document.body.appendChild(box); document.documentElement.classList.add('xv-on');
    var edits = JSON.parse(JSON.stringify(opt.edits || {})), book = null, cur = 0, vw = { q: '', c: 0, dir: 1 }, saveT = 0, undo = [], redo = [], A = null, F = null, typing = null, drag = false;
    var grid = box.querySelector('.xv-grid'), inp = box.querySelector('.xv-in'), refEl = box.querySelector('.xv-ref'), foot = box.querySelector('.xv-foot'), tabs = box.querySelector('.xv-tabs'), sw = box.querySelector('.xv-sw');
    var touch = matchMedia('(pointer: coarse)').matches;
    function sh() { return book.sheets[cur]; }
    function td(ref) { return grid.querySelector('[data-xvr="' + ref + '"]'); }
    function nEdits() { return Object.keys(edits).reduce(function (a, p) { return a + Object.keys(edits[p] || {}).filter(function (r) { return r !== '@rows'; }).length + rowOps(edits[p]).length; }, 0); }
    function showFoot() {
      var n = nEdits();
      if (!opt.onEdits) { foot.innerHTML = esc(n ? k(n === 1 ? 'ui.xv-n-temp1' : 'ui.xv-n-temp', n === 1 ? '1 change – it goes into the download, nothing is saved here' : '{n} changes – they go into the download, nothing is saved here', { n: n }) : k('ui.xv-temp', 'Nothing is saved here – your changes go into the download.')) + (n ? ' <button type="button" class="text-btn" data-xv="reset">' + esc(k('ui.xv-reset', 'Undo all')) + '</button>' : ''); return; }   /* a plan check keeps nothing */
      if (opt.shared) { foot.innerHTML = n ? esc(k(n === 1 ? 'ui.xv-n-team1' : 'ui.xv-n-team', n === 1 ? '1 change – shared with the team and in every download' : '{n} changes – shared with the team and in every download', { n: n })) + ' <button type="button" class="text-btn" data-xv="reset">' + esc(k('ui.xv-reset', 'Undo all')) + '</button>' : esc(k('ui.xv-team-hint', 'Changes here are shared with the team (encrypted) and go into every download.')); return; }   /* Team keeps edits for everyone */
      foot.innerHTML = n ? esc(k(n === 1 ? 'ui.xv-n-edits1' : 'ui.xv-n-edits', n === 1 ? '1 change of your own – kept on this device and in every download' : '{n} changes of your own – kept on this device and in every download', { n: n })) + ' <button type="button" class="text-btn" data-xv="reset">' + esc(k('ui.xv-reset', 'Undo all')) + '</button>' : esc(k('ui.xv-hint', 'Your changes are kept on this device and go into every download.'));
    }
    function save() { clearTimeout(saveT); saveT = setTimeout(function () { if (opt.onEdits) opt.onEdits(edits); if (!(flash.until > Date.now())) showFoot(); }, 400); box.querySelector('[data-xv="undo"]').disabled = !undo.length; box.querySelector('[data-xv="redo"]').disabled = !redo.length; }
    function paint(ref) { var t = td(ref); if (!t) return; var L = look(sh(), book.X, edits, ref); t.textContent = L.v; t.setAttribute('style', L.st); }
    /* every change goes through here: a list of { ref, e } with the new edit for each cell; one step on the undo list */
    function change(list, keep) {
      var p = sh().path, ed = edits[p] || (edits[p] = {}), step = { p: p, cells: [] };
      list.forEach(function (x) {
        var before = ed[x.ref] === undefined ? undefined : JSON.parse(JSON.stringify(ed[x.ref])), now = Object.assign({}, norm(ed[x.ref]) || {}, x.e);
        step.cells.push({ ref: x.ref, before: before, after: now }); ed[x.ref] = now; paint(x.ref);
      });
      if (keep && undo.length && undo[undo.length - 1].p === p && undo[undo.length - 1].keep === keep) {   /* typing in one cell = one step */
        var last = undo[undo.length - 1]; step.cells.forEach(function (c) { var o = last.cells.filter(function (q) { return q.ref === c.ref; })[0]; if (o) o.after = c.after; else last.cells.push(c); });
      } else { step.keep = keep; undo.push(step); if (undo.length > 200) undo.shift(); }
      redo = []; save();
    }
    function back(fromList, toList, side) {
      var step = fromList.pop(); if (!step) return; toList.push(step);
      var si = book.sheets.map(function (s) { return s.path; }).indexOf(step.p); if (si >= 0 && si !== cur) { cur = si; drawTabs(); drawSheet(); }
      if (step.rows) { var snap = step.rows[side]; edits[step.p] = JSON.parse(JSON.stringify(snap.ed)); book.sheets[si] = JSON.parse(JSON.stringify(snap.sh)); drawSheet(); save(); return; }
      var ed = edits[step.p] || (edits[step.p] = {});
      step.cells.forEach(function (c) { var v = c[side]; if (v === undefined) delete ed[c.ref]; else ed[c.ref] = JSON.parse(JSON.stringify(v)); paint(c.ref); });
      typing = null; pickRef(step.cells[0].ref); save();
    }
    function rng() { if (!A) return null; var a = A.match(/^([A-Z]+)(\d+)$/), f = (F || A).match(/^([A-Z]+)(\d+)$/); return { c0: Math.min(colNum(a[1]), colNum(f[1])), c1: Math.max(colNum(a[1]), colNum(f[1])), r0: Math.min(+a[2], +f[2]), r1: Math.max(+a[2], +f[2]) }; }
    function refs() { var g = rng(), out = []; if (!g) return out; for (var r = g.r0; r <= g.r1; r++) for (var c = g.c0; c <= g.c1; c++) { var ref = colName(c) + r; if (td(ref)) out.push(ref); } return out; }
    function showSel() {
      [].forEach.call(grid.querySelectorAll('td.on, td.in'), function (t) { t.classList.remove('on', 'in'); });
      if (!A) return; var g = rng();
      if (g.r1 - g.r0 < 400 && g.c1 - g.c0 < 60) for (var r = g.r0; r <= g.r1; r++) for (var c = g.c0; c <= g.c1; c++) { var t = td(colName(c) + r); if (t) t.classList.add('in'); }
      var a = td(A); if (a) a.classList.add('on');
      var L = look(sh(), book.X, edits, A), n = refs().length;
      refEl.textContent = n > 1 ? A + ':' + (F || A) : A; inp.disabled = false; inp.value = L.v;
      inp.title = L.f ? k('ui.xv-formula', 'This cell has a formula – what you type replaces it') : '';
      box.querySelector('[data-xv="bold"]').setAttribute('aria-pressed', L.b);
    }
    function pickRef(ref, extend) { typing = null; if (extend && A) F = ref; else { A = ref; F = null; } showSel(); var t = td(F || A); if (t) t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    function move(dr, dc, extend) {
      var from = extend ? (F || A) : A; if (!from) return; var m = from.match(/^([A-Z]+)(\d+)$/), c = colNum(m[1]), r = +m[2], s0 = sh(), R = Math.max(s0.maxR, 1) + 3, C = Math.max(s0.maxC, 1) + 1;
      for (var i = 0; i < 400; i++) { c = Math.min(C, Math.max(1, c + dc)); r = Math.min(R, Math.max(1, r + dr)); if (td(colName(c) + r) || (dr === 0 && dc === 0)) break; if ((dc && (c === 1 || c === C)) || (dr && (r === 1 || r === R))) break; }
      if (td(colName(c) + r)) pickRef(colName(c) + r, extend);
    }
    function drawTabs() { tabs.innerHTML = book.sheets.map(function (s, i) { return '<button type="button" role="tab" data-xvs="' + i + '" aria-selected="' + (i === cur) + '">' + esc(s.name) + '</button>'; }).join(''); }
    function drawSheet(keepScroll) { var st0 = grid.scrollTop, sl0 = grid.scrollLeft; grid.innerHTML = sheetHtml(sh(), book.X, edits, vw); placeDraw(grid, sh(), vw); grid.scrollTop = keepScroll ? st0 : 0; grid.scrollLeft = keepScroll ? sl0 : 0; A = F = null; typing = null; refEl.textContent = '–'; inp.value = ''; inp.disabled = true; }
    function copyText() { var g = rng(); if (!g) return ''; var out = []; for (var r = g.r0; r <= g.r1; r++) { var row = []; for (var c = g.c0; c <= g.c1; c++) { var v = look(sh(), book.X, edits, colName(c) + r).v; row.push(/[\t\n"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v); } out.push(row.join('\t')); } return out.join('\n'); }
    function pasteText(text) {
      if (!A) return; var rows = tsv(text), g = rng(), list = [];
      if (rows.length === 1 && rows[0].length === 1) refs().forEach(function (ref) { list.push({ ref: ref, e: { v: rows[0][0] } }); });   /* one value into every selected cell */
      else rows.forEach(function (row, i) { row.forEach(function (v, j) { var ref = colName(g.c0 + j) + (g.r0 + i); if (td(ref)) list.push({ ref: ref, e: { v: v } }); }); });
      if (list.length) change(list); showSel();
    }
    function flash(t) { foot.textContent = t; flash.until = Date.now() + 2500; clearTimeout(flash.t); flash.t = setTimeout(showFoot, 2500); }
    function close() { clearTimeout(saveT); if (opt.onEdits) opt.onEdits(edits); box.remove(); document.documentElement.classList.remove('xv-on'); document.removeEventListener('keydown', onKey, true); }
    function onKey(e) {
      if (!book) return; var mod = e.ctrlKey || e.metaKey, inBar = document.activeElement === inp;
      if (e.key === 'Escape') { if (!sw.hidden) { sw.hidden = true; e.preventDefault(); return; } if (!inBar) { e.preventDefault(); close(); } return; }
      if (mod && (e.key === 'z' || e.key === 'Z') && !inBar) { e.preventDefault(); if (e.shiftKey) back(redo, undo, 'after'); else back(undo, redo, 'before'); return; }
      if (mod && (e.key === 'y' || e.key === 'Y') && !inBar) { e.preventDefault(); back(redo, undo, 'after'); return; }
      if (mod && (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '0')) { e.preventDefault(); if (e.key === '0') setZoom(1); else stepZoom(e.key === '-' ? -1 : 1); return; }   /* the sheet zooms, not the page */
      if (inBar || !A || !box.contains(document.activeElement)) return;
      if (mod && (e.key === 'b' || e.key === 'B')) { e.preventDefault(); act('bold'); return; }
      if (mod) return;   /* copy and paste come as events */
      var keys = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      if (keys[e.key]) { e.preventDefault(); move(keys[e.key][0], keys[e.key][1], e.shiftKey); return; }
      if (e.key === 'Tab') { e.preventDefault(); move(0, e.shiftKey ? -1 : 1); return; }
      if (e.key === 'Enter' || e.key === 'F2') { e.preventDefault(); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); act('clear'); return; }
      if (e.key.length === 1 && !e.altKey) { e.preventDefault(); inp.focus(); inp.value = e.key; typed(); }   /* start typing = replace the cell, as in Excel */
    }
    function typed() { if (!A) return; change([{ ref: A, e: { v: inp.value } }], 'type:' + A + ':' + (typing || (typing = Date.now()))); }
    /* zoom the sheet itself, not the page (JP 2026-11-18 07:21): the buttons, Ctrl/⌘ + wheel and Ctrl/⌘ + − / + / 0 */
    var ZS = [.5, .67, .75, .9, 1, 1.1, 1.25, 1.5, 1.75, 2], zoom = 1;
    try { zoom = +localStorage.getItem('dash.xvZoom') || 1; } catch (e) {}
    function setZoom(z) {
      zoom = Math.max(.5, Math.min(2, Math.round(z * 100) / 100));
      ZZ = zoom; grid.style.setProperty('--xvz', zoom);
      [].forEach.call(grid.querySelectorAll('.xv-t col[data-w]'), function (c) { c.style.width = Math.round(c.dataset.w * zoom) + 'px'; });
      [].forEach.call(grid.querySelectorAll('.xv-t tr[data-h]'), function (r) { r.style.height = Math.round(r.dataset.h * zoom) + 'px'; });
      if (grid.querySelector('.xv-t') && book) placeDraw(grid, sh(), vw);
      var zv = box.querySelector('.xv-zv'); if (zv) zv.textContent = Math.round(zoom * 100) + ' %';
      try { localStorage.setItem('dash.xvZoom', String(zoom)); } catch (e) {}
    }
    /* fit the width: the whole sheet across the window, never so small it can't be read (50 % at least) */
    function fitZoom() { var cs = grid.querySelectorAll('.xv-t col[data-w]'), w = 0; [].forEach.call(cs, function (c) { w += +c.dataset.w; }); if (w) setZoom(Math.min(1.5, (grid.clientWidth - 4) / w)); }
    function stepZoom(d) { var i = 0; while (i < ZS.length - 1 && ZS[i] < zoom - .001) i++; if (d > 0) setZoom(ZS[Math.min(ZS.length - 1, ZS[i] > zoom + .001 ? i : i + 1)]); else setZoom(ZS[Math.max(0, i - 1)]); }
    setZoom(zoom);
    /* Ctrl/⌘ + wheel (and a trackpad pinch) zooms towards the mouse, not the corner; Shift + wheel goes side to side – a Windows mouse
       has no sideways wheel (JP 2026-11-24 21:55) */
    grid.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); var r = grid.getBoundingClientRect(), zq = zoomOf(), x = (e.clientX - r.left) / zq, y = (e.clientY - r.top) / zq, z0 = zoom, cx = grid.scrollLeft + x, cy = grid.scrollTop + y;
        stepZoom(e.deltaY < 0 ? 1 : -1); var q = zoom / z0; if (q !== 1) { grid.scrollLeft = cx * q - x; grid.scrollTop = cy * q - y; } return; }
      if (e.shiftKey && !e.deltaX && e.deltaY && grid.scrollWidth > grid.clientWidth) { e.preventDefault(); grid.scrollLeft += e.deltaY; }
    }, { passive: false });
    function act(a) {
      if (a === 'zin') return stepZoom(1);
      if (a === 'zout') return stepZoom(-1);
      if (a === 'z100') return setZoom(1);
      if (a === 'zfit') return fitZoom();
      if (a === 'undo') return back(undo, redo, 'before');
      if (a === 'redo') return back(redo, undo, 'after');
      if (!A) { flash(k('ui.xv-pick', 'Pick a cell first')); return; }
      if (a === 'rowins' || a === 'rowdel') {
        if (vw.q || vw.c) { flash(k('ui.xv-rows-view', 'Clear the filter and sorting first')); return; }
        var g0 = rng(), p0 = sh().path, before = { ed: JSON.parse(JSON.stringify(edits[p0] || {})), sh: JSON.parse(JSON.stringify(sh())) }, ed0 = edits[p0] || (edits[p0] = {});
        var ops = a === 'rowins' ? [{ op: 'ins', r: g0.r0 }] : []; if (a === 'rowdel') for (var rr = g0.r1; rr >= g0.r0; rr--) ops.push({ op: 'del', r: rr });
        ops.forEach(function (op) {
          var moved = {}; Object.keys(ed0).forEach(function (ref) { if (ref === '@rows') return; var m = ref.match(/^([A-Z]+)(\d+)$/); if (!m) return; var n = mapRow(+m[2], op); if (n != null) moved[m[1] + n] = ed0[ref]; });
          moved['@rows'] = rowOps(ed0).concat([op]); Object.keys(ed0).forEach(function (x) { delete ed0[x]; }); Object.assign(ed0, moved); shiftModel(sh(), op);
        });
        undo.push({ p: p0, cells: [], rows: { before: before, after: { ed: JSON.parse(JSON.stringify(ed0)), sh: JSON.parse(JSON.stringify(sh())) } } }); redo = [];
        drawSheet(true); pickRef(colName(g0.c0) + g0.r0); save();
        flash(a === 'rowins' ? k('ui.xv-row-added', 'A row was put in above') : k(ops.length === 1 ? 'ui.xv-row-gone1' : 'ui.xv-row-gone', ops.length === 1 ? '1 row deleted' : '{n} rows deleted', { n: ops.length }));
        return;
      }
      if (a === 'bold') { var b = !look(sh(), book.X, edits, A).b; change(refs().map(function (r) { return { ref: r, e: { b: b } }; })); showSel(); return; }
      if (a === 'clear') { change(refs().map(function (r) { return { ref: r, e: { v: '' } }; })); showSel(); return; }
      if (a === 'fill') { if (sw.hidden) { var rb = box.querySelector('[data-xv="fill"]').getBoundingClientRect(), zq = zoomOf(); sw.style.top = Math.round(rb.bottom / zq + 6) + 'px'; sw.style.left = Math.round(Math.max(8, Math.min(innerWidth / zq - 290, rb.left / zq - 8))) + 'px'; } sw.hidden = !sw.hidden; return; }   /* fixed, so the scrolling toolbar doesn't cut it off */
      if (a === 'copy') { var t = copyText(); (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { flash(k('ui.xv-copied', 'Copied')); }, function () { flash(k('ui.xv-no-clip', 'The browser did not allow it – use Ctrl+C / Ctrl+V')); }); return; }
      if (a === 'paste') { (navigator.clipboard && navigator.clipboard.readText ? navigator.clipboard.readText() : Promise.reject()).then(pasteText, function () { flash(k('ui.xv-no-clip', 'The browser did not allow it – use Ctrl+C / Ctrl+V')); }); }
    }
    document.addEventListener('keydown', onKey, true);
    box.addEventListener('copy', function (e) { if (document.activeElement === inp || !A) return; e.preventDefault(); e.clipboardData.setData('text/plain', copyText()); flash(k('ui.xv-copied', 'Copied')); });
    box.addEventListener('cut', function (e) { if (document.activeElement === inp || !A) return; e.preventDefault(); e.clipboardData.setData('text/plain', copyText()); act('clear'); });
    box.addEventListener('paste', function (e) { if (document.activeElement === inp || !A) return; e.preventDefault(); pasteText(e.clipboardData.getData('text/plain')); });
    inp.addEventListener('input', typed);
    var qT = 0; box.querySelector('[data-xvq]').addEventListener('input', function (e) { var v = e.target.value.trim(); clearTimeout(qT); qT = setTimeout(function () { vw.q = v; if (book) drawSheet(); }, 150); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.altKey) { e.preventDefault(); typing = null; grid.focus({ preventScroll: true }); move(1, 0); }
      else if (e.key === 'Tab') { e.preventDefault(); typing = null; grid.focus({ preventScroll: true }); move(0, e.shiftKey ? -1 : 1); }
      else if (e.key === 'Escape') { e.preventDefault(); if (typing) back(undo, redo, 'before'); typing = null; grid.focus({ preventScroll: true }); }
    });
    grid.addEventListener('pointerdown', function (e) { var t = e.target.closest('[data-xvr]'); if (!t || e.button) return; pickRef(t.dataset.xvr, e.shiftKey); if (!touch) { drag = e.pointerType === 'mouse'; grid.focus({ preventScroll: true }); e.preventDefault(); } sw.hidden = true; });
    grid.addEventListener('pointermove', function (e) { if (!drag) return; var t = document.elementFromPoint(e.clientX, e.clientY); t = t && t.closest && t.closest('[data-xvr]'); if (t && t.dataset.xvr !== (F || A)) { F = t.dataset.xvr; showSel(); } });
    document.addEventListener('pointerup', function () { drag = false; });
    /* on a phone: hold a cell, then drag to select more (scrolling is held while you select) */
    var lp = 0, lp0 = null, lpSel = false;
    grid.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return; var t = e.target.closest('[data-xvr]'); if (!t) return;
      lp0 = { x: e.touches[0].clientX, y: e.touches[0].clientY }; clearTimeout(lp);
      lp = setTimeout(function () { lp = 0; lpSel = true; pickRef(t.dataset.xvr); box.classList.add('xv-picking'); if (navigator.vibrate) try { navigator.vibrate(10); } catch (x) {} flash(k('ui.xv-drag', 'Drag to select more cells')); }, 450);
    }, { passive: true });
    grid.addEventListener('touchmove', function (e) {
      var t0 = e.touches[0];
      if (!lpSel) { if (lp && lp0 && (Math.abs(t0.clientX - lp0.x) > 8 || Math.abs(t0.clientY - lp0.y) > 8)) { clearTimeout(lp); lp = 0; } return; }
      e.preventDefault(); var el = document.elementFromPoint(t0.clientX, t0.clientY); el = el && el.closest && el.closest('[data-xvr]');
      if (el && el.dataset.xvr !== (F || A)) { F = el.dataset.xvr; showSel(); }
    }, { passive: false });
    grid.addEventListener('touchend', function () { clearTimeout(lp); lp = 0; if (lpSel) { lpSel = false; box.classList.remove('xv-picking'); } });
    grid.addEventListener('contextmenu', function (e) { if (e.target.closest('[data-xvr]')) e.preventDefault(); });
    box.addEventListener('click', function (e) {
      var t = e.target, b;
      if ((b = t.closest('[data-xvs]'))) { cur = +b.dataset.xvs; vw.q = ''; vw.c = 0; var qi = box.querySelector('[data-xvq]'); if (qi) qi.value = ''; drawTabs(); drawSheet(); return; }
      if ((b = t.closest('[data-xvc]'))) { var cc = +b.dataset.xvc; if (vw.c !== cc) { vw.c = cc; vw.dir = 1; } else if (vw.dir > 0) vw.dir = -1; else vw.c = 0; drawSheet(true); flash(vw.c ? k('ui.xv-sorted', 'Sorted – only the view, the file keeps its order') : k('ui.xv-unsorted', 'Back to the file’s order')); return; }
      if ((b = t.closest('[data-xvfill]'))) { var bg = b.dataset.xvfill; sw.hidden = true; if (A) { var rs = refs(); change(rs.map(function (r) { return { ref: r, e: { bg: bg } }; })); showSel(); if (opt.onFill) { var said = opt.onFill(sh().path, rs, bg, edits); if (said) flash(said); } } return; }   /* a status colour on a line's row can set its status (opt.onFill) */
      if ((b = t.closest('[data-xva]'))) { var ac = (opt.actions || [])[+b.dataset.xva]; if (ac) ac.run(close, edits); return; }
      if ((b = t.closest('[data-xv]'))) {
        var a = b.dataset.xv;
        if (a === 'close') return close();
        if (a === 'reset') { window.Ask.confirm(k('ui.xv-reset-q', 'Undo all your own changes in this file?'), { danger: true }).then(function (ok) { if (!ok) return; edits = {}; undo = []; redo = []; if (opt.onEdits) opt.onEdits(edits); save(); drawSheet(); showFoot(); }); return; }
        if (a === 'dl') { clearTimeout(saveT); if (opt.onEdits) opt.onEdits(edits); b.disabled = true; opt.blob.arrayBuffer().then(function (buf) { return apply(buf, edits, opt.Z); }).then(function (bl) { b.disabled = false; opt.download(bl); }, function (er) { b.disabled = false; foot.textContent = k('ui.dc-x-failed', 'The Excel file could not be made.'); try { console.warn('[xv]', er); } catch (e2) {} }); return; }
        act(a);
      }
    });
    opt.blob.arrayBuffer().then(function (buf) { return read(buf, opt.Z); }).then(function (bk) {
      book = bk; book.sheets.forEach(function (s0) { rowOps(edits[s0.path]).forEach(function (op) { shiftModel(s0, op); }); });
      if (!book.sheets.length) { grid.innerHTML = '<p class="xv-wait">' + esc(k('ui.dc-x-failed', 'The Excel file could not be made.')) + '</p>'; return; }
      var st = book.sheets.map(function (s) { return s.path; }).indexOf(opt.start); cur = st >= 0 ? st : 0; drawTabs(); drawSheet(); showFoot();
    }).catch(function (er) { grid.innerHTML = '<p class="xv-wait">' + esc(k('ui.dc-x-failed', 'The Excel file could not be made.')) + '</p>'; try { console.warn('[xv]', er); } catch (e2) {} });
    return { close: close, box: box, edits: function () { return edits; } };
  }
  window.XlsxView = { read: read, apply: apply, open: open, origRow: function (ed, n) { return origRow(rowOps(ed), n); }, rowOps: rowOps };
})();
