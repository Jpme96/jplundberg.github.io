/* Befaring → Excel (JP 2026-11-30 17:00–17:34, plan claude/plan-befaring-forhandsliste-2026-11-30.md): made on the device, nothing leaves it.
   Four sheets: Dashboard (key numbers, TG per main group, priority, the most important actions, done together, cost per NS code with
   three charts), Bygningsdeler (one row per finding, a photo on the row and a link to its photos), Oppsummering, Bilder (every photo,
   cropped to fill one 4:3 frame). Every number on the Dashboard is a formula on Bygningsdeler – with its value stored too, and the charts
   carry their values, because Excel on a phone only draws what is stored (JP 17:32). The team's accent colour on bands and headings;
   the colours that mean something (TG, priority) never change. Loaded by insp.js the first time an Excel is made. */
(function () {
  'use strict';
  if (window.InspX) return;
  function k(key, en, o) { return window.I18N ? window.I18N.k(key, en, o) : en; }
  function X(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ''); }
  function col(n) { var s = ''; n++; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
  function ref(c, r) { return col(c) + (r + 1); }
  function aref(sh, c1, r1, c2, r2) { return "'" + sh + "'!$" + col(c1) + '$' + (r1 + 1) + (c2 == null ? '' : ':$' + col(c2) + '$' + (r2 + 1)); }
  var NS_ = { m: 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', r: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', a: 'http://schemas.openxmlformats.org/drawingml/2006/main', c: 'http://schemas.openxmlformats.org/drawingml/2006/chart', x: 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing', pr: 'http://schemas.openxmlformats.org/package/2006/relationships' };
  var DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  /* ---------- styles: each look is asked for by what it is, and given a number once ---------- */
  function Styles() { this.fonts = ['<font><sz val="10"/><color rgb="FF18181B"/><name val="Arial"/></font>']; this.fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>']; this.borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>']; this.nf = []; this.xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>']; this.m = { f: {}, fl: {}, b: {}, n: {}, x: {} }; }
  Styles.prototype.id = function (o) {
    o = o || {}; var self = this, key = JSON.stringify(o); if (this.m.x[key] != null) return this.m.x[key];
    var get = function (tab, list, k0, xml) { if (tab[k0] == null) { tab[k0] = list.length; list.push(xml); } return tab[k0]; };
    var fo = o.font || {}, fk = JSON.stringify(fo), fid = get(this.m.f, this.fonts, fk, '<font>' + (fo.b ? '<b/>' : '') + (fo.i ? '<i/>' : '') + (fo.u ? '<u/>' : '') + '<sz val="' + (fo.sz || 10) + '"/><color rgb="FF' + (fo.c || '18181B') + '"/><name val="Arial"/></font>');
    var flid = o.fill ? get(this.m.fl, this.fills, o.fill, '<fill><patternFill patternType="solid"><fgColor rgb="FF' + o.fill + '"/><bgColor indexed="64"/></patternFill></fill>') : 0;
    var bd = o.border || '', bid = bd ? get(this.m.b, this.borders, bd, (function () { var p = bd.split(':'), side = p[0], st = p[1] || 'thin', c = p[2] || 'D5D5DC', e = function (s) { return s === side ? '<' + s + ' style="' + st + '"><color rgb="FF' + c + '"/></' + s + '>' : '<' + s + '/>'; }; return '<border>' + e('left') + e('right') + e('top') + e('bottom') + '<diagonal/></border>'; })()) : 0;
    var nid = 0; if (o.nf) { if (this.m.n[o.nf] == null) { this.m.n[o.nf] = 164 + this.nf.length; this.nf.push('<numFmt numFmtId="' + this.m.n[o.nf] + '" formatCode="' + X(o.nf) + '"/>'); } nid = this.m.n[o.nf]; }
    var al = o.al || {}, alx = '<alignment' + (al.h ? ' horizontal="' + al.h + '"' : '') + ' vertical="' + (al.v || 'center') + '"' + (al.wrap ? ' wrapText="1"' : '') + '/>';   /* centred in the row unless told otherwise – the key numbers sat at the bottom of tall rows (live check 2026-12-01) */
    this.m.x[key] = this.xfs.length;
    this.xfs.push('<xf numFmtId="' + nid + '" fontId="' + fid + '" fillId="' + flid + '" borderId="' + bid + '" xfId="0"' + (nid ? ' applyNumberFormat="1"' : '') + (fid ? ' applyFont="1"' : '') + (flid ? ' applyFill="1"' : '') + (bid ? ' applyBorder="1"' : '') + (alx ? ' applyAlignment="1">' + alx + '</xf>' : '/>'));
    return this.m.x[key];
  };
  Styles.prototype.xml = function () {
    return DECL + '<styleSheet xmlns="' + NS_.m + '">' + (this.nf.length ? '<numFmts count="' + this.nf.length + '">' + this.nf.join('') + '</numFmts>' : '') + '<fonts count="' + this.fonts.length + '">' + this.fonts.join('') + '</fonts><fills count="' + this.fills.length + '">' + this.fills.join('') + '</fills><borders count="' + this.borders.length + '">' + this.borders.join('') + '</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="' + this.xfs.length + '">' + this.xfs.join('') + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  };
  /* ---------- a sheet ---------- */
  function Sheet(name) { this.name = name; this.rows = {}; this.cols = {}; this.merges = []; this.h = {}; this.links = []; this.pics = []; this.charts = []; this.freeze = null; this.filter = ''; this.land = false; this.grid = true; this.fitH = 1; this.port = false; }
  Sheet.prototype.set = function (c, r, v, st, f) { (this.rows[r] = this.rows[r] || {})[c] = { v: v, s: st || 0, f: f || '' }; return this; };
  Sheet.prototype.xml = function () {
    var self = this, rs = Object.keys(this.rows).map(Number).concat(Object.keys(this.h).map(Number)).filter(function (x, i, a) { return a.indexOf(x) === i; }).sort(function (a, b) { return a - b; });
    var cols = Object.keys(this.cols).map(Number).sort(function (a, b) { return a - b; });
    var data = rs.map(function (r) {
      var row = self.rows[r] || {}, cs = Object.keys(row).map(Number).sort(function (a, b) { return a - b; });
      return '<row r="' + (r + 1) + '"' + (self.h[r] ? ' ht="' + self.h[r] + '" customHeight="1"' : '') + '>' + cs.map(function (c) {
        var x = row[c], at = ' r="' + ref(c, r) + '"' + (x.s ? ' s="' + x.s + '"' : ''), fv = x.f ? '<f>' + X(x.f) + '</f>' : '';
        if (x.v == null || x.v === '') return x.f ? '<c' + at + ' t="str">' + fv + '<v></v></c>' : '<c' + at + '/>';
        if (typeof x.v === 'number' && isFinite(x.v)) return '<c' + at + '>' + fv + '<v>' + x.v + '</v></c>';
        return x.f ? '<c' + at + ' t="str">' + fv + '<v>' + X(x.v) + '</v></c>' : '<c' + at + ' t="inlineStr"><is><t xml:space="preserve">' + X(x.v) + '</t></is></c>';
      }).join('') + '</row>';
    }).join('');
    return DECL + '<worksheet xmlns="' + NS_.m + '" xmlns:r="' + NS_.r + '">' + (this.land || this.port ? '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' : '') +
      '<sheetViews><sheetView workbookViewId="0"' + (this.grid ? '' : ' showGridLines="0"') + '>' + (this.freeze ? '<pane xSplit="' + this.freeze[0] + '" ySplit="' + this.freeze[1] + '" topLeftCell="' + ref(this.freeze[0], this.freeze[1]) + '" activePane="bottomRight" state="frozen"/>' : '') + '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>' +
      (cols.length ? '<cols>' + cols.map(function (c) { return '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + self.cols[c] + '" customWidth="1"/>'; }).join('') + '</cols>' : '') +
      '<sheetData>' + data + '</sheetData>' + (this.filter ? '<autoFilter ref="' + this.filter + '"/>' : '') + (this.merges.length ? '<mergeCells count="' + this.merges.length + '">' + this.merges.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join('') + '</mergeCells>' : '') +
      (this.links.length ? '<hyperlinks>' + this.links.map(function (l) { return '<hyperlink ref="' + l[0] + '" location="' + X(l[1]) + '" display="' + X(l[2]) + '"/>'; }).join('') + '</hyperlinks>' : '') +
      '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>' + (this.land || this.port ? '<pageSetup paperSize="9" orientation="' + (this.land ? 'landscape' : 'portrait') + '" fitToWidth="1" fitToHeight="' + this.fitH + '"/>' : '<pageSetup paperSize="9" orientation="portrait"/>') +
      (this.pics.length || this.charts.length ? '<drawing r:id="rId1"/>' : '') + '</worksheet>';
  };
  /* ---------- charts (their values stored with them) ---------- */
  function strCache(list) { return '<c:strCache><c:ptCount val="' + list.length + '"/>' + list.map(function (v, i) { return '<c:pt idx="' + i + '"><c:v>' + X(v) + '</c:v></c:pt>'; }).join('') + '</c:strCache>'; }
  function numCache(list, fmt) { return '<c:numCache><c:formatCode>' + (fmt || 'General') + '</c:formatCode><c:ptCount val="' + list.length + '"/>' + list.map(function (v, i) { return '<c:pt idx="' + i + '"><c:v>' + (+v || 0) + '</c:v></c:pt>'; }).join('') + '</c:numCache>'; }
  function fill(c) { return '<c:spPr><a:solidFill><a:srgbClr val="' + c + '"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr>'; }
  function title(t) { return '<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr><a:r><a:rPr lang="nb-NO" sz="1200" b="1"/><a:t>' + X(t) + '</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>'; }
  function axes(catPos, valPos, catRev, unit, fmt, grid) {
    return '<c:catAx><c:axId val="10"/><c:scaling><c:orientation val="' + (catRev ? 'maxMin' : 'minMax') + '"/></c:scaling><c:delete val="0"/><c:axPos val="' + catPos + '"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="900"/></a:pPr><a:endParaRPr lang="nb-NO"/></a:p></c:txPr><c:crossAx val="100"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>' +
      '<c:valAx><c:axId val="100"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="' + valPos + '"/>' + (grid ? '<c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E4E4E8"/></a:solidFill></a:ln></c:spPr></c:majorGridlines>' : '') + '<c:numFmt formatCode="' + X(fmt || '0') + '" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="900"/></a:pPr><a:endParaRPr lang="nb-NO"/></a:p></c:txPr><c:crossAx val="10"/><c:crosses val="autoZero"/><c:crossBetween val="between"/>' + (unit ? '<c:majorUnit val="' + unit + '"/>' : '') + '</c:valAx>';
  }
  function chartXml(o) {
    var ser = o.series.map(function (s, i) {
      return '<c:ser><c:idx val="' + i + '"/><c:order val="' + i + '"/>' + (s.tf ? '<c:tx><c:strRef><c:f>' + X(s.tf) + '</c:f>' + strCache([s.name]) + '</c:strRef></c:tx>' : '') + (o.type === 'line' ? '<c:spPr><a:ln w="28575" cap="rnd"><a:solidFill><a:srgbClr val="' + s.color + '"/></a:solidFill><a:round/></a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:size val="7"/><c:spPr><a:solidFill><a:srgbClr val="' + s.color + '"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr></c:marker>' : fill(s.color) + '<c:invertIfNegative val="0"/>') +
        (s.pts ? s.pts.map(function (c2, j) { return '<c:dPt><c:idx val="' + j + '"/><c:invertIfNegative val="0"/><c:bubble3D val="0"/>' + fill(c2) + '</c:dPt>'; }).join('') : '') +
        '<c:cat><c:strRef><c:f>' + X(o.catF) + '</c:f>' + strCache(o.cats) + '</c:strRef></c:cat><c:val><c:numRef><c:f>' + X(s.f) + '</c:f>' + numCache(s.vals) + '</c:numRef></c:val>' + (o.type === 'line' ? '<c:smooth val="0"/>' : '') + '</c:ser>';
    }).join('');
    var plot = o.type === 'line' ? '<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>' + ser + '<c:marker val="1"/><c:axId val="10"/><c:axId val="100"/></c:lineChart>' + axes('b', 'l', false, o.unit, o.fmt, true)
      : '<c:barChart><c:barDir val="bar"/><c:grouping val="' + (o.stacked ? 'stacked' : 'clustered') + '"/><c:varyColors val="0"/>' + ser + '<c:gapWidth val="60"/>' + (o.stacked ? '<c:overlap val="100"/>' : '') + '<c:axId val="10"/><c:axId val="100"/></c:barChart>' + axes('l', 'b', true, o.unit || 1, '0', false);
    return DECL + '<c:chartSpace xmlns:c="' + NS_.c + '" xmlns:a="' + NS_.a + '" xmlns:r="' + NS_.r + '"><c:roundedCorners val="0"/><c:chart>' + title(o.title) + '<c:plotArea><c:layout/>' + plot + '</c:plotArea>' +
      (o.legend ? '<c:legend><c:legendPos val="b"/><c:overlay val="0"/><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="900"/></a:pPr><a:endParaRPr lang="nb-NO"/></a:p></c:txPr></c:legend>' : '') + '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln w="6350"><a:solidFill><a:srgbClr val="E4E4E8"/></a:solidFill></a:ln></c:spPr></c:chartSpace>';
  }
  /* ---------- the workbook ---------- */
  var EMU = 9525;
  function anchor(c, r, w, h, inner) { return '<xdr:oneCellAnchor><xdr:from><xdr:col>' + c + '</xdr:col><xdr:colOff>' + (EMU * 4) + '</xdr:colOff><xdr:row>' + r + '</xdr:row><xdr:rowOff>' + (EMU * 4) + '</xdr:rowOff></xdr:from><xdr:ext cx="' + w * EMU + '" cy="' + h * EMU + '"/>' + inner + '<xdr:clientData/></xdr:oneCellAnchor>'; }
  function pack(sheets, st, media, XZ) {
    var files = [], ct = ['<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>', '<Default Extension="xml" ContentType="application/xml"/>', '<Default Extension="jpeg" ContentType="image/jpeg"/>', '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>', '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'];
    var chartN = 0, drawN = 0, picId = 1;
    sheets.forEach(function (sh, i) {
      var n = i + 1; ct.push('<Override PartName="/xl/worksheets/sheet' + n + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>');
      files.push({ name: 'xl/worksheets/sheet' + n + '.xml', text: sh.xml() });
      if (!sh.pics.length && !sh.charts.length) return;
      drawN++; ct.push('<Override PartName="/xl/drawings/drawing' + drawN + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>');
      files.push({ name: 'xl/worksheets/_rels/sheet' + n + '.xml.rels', text: DECL + '<Relationships xmlns="' + NS_.pr + '"><Relationship Id="rId1" Type="' + NS_.r + '/drawing" Target="../drawings/drawing' + drawN + '.xml"/></Relationships>' });
      var rels = [], parts = [];
      sh.pics.forEach(function (p, j) { var rid = 'rId' + (rels.length + 1); rels.push('<Relationship Id="' + rid + '" Type="' + NS_.r + '/image" Target="../media/' + p.m + '"/>'); picId++;
        parts.push(anchor(p.c, p.r, p.w, p.h, '<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="' + picId + '" name="' + X(k('ui.photo', 'Photo')) + ' ' + picId + '"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + p.w * EMU + '" cy="' + p.h * EMU + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic>')); });
      sh.charts.forEach(function (ch) { chartN++; var rid = 'rId' + (rels.length + 1); rels.push('<Relationship Id="' + rid + '" Type="' + NS_.r + '/chart" Target="../charts/chart' + chartN + '.xml"/>'); picId++;
        ct.push('<Override PartName="/xl/charts/chart' + chartN + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>'); files.push({ name: 'xl/charts/chart' + chartN + '.xml', text: chartXml(ch) });
        parts.push(anchor(ch.c, ch.r, ch.w, ch.h, '<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="' + picId + '" name="Chart ' + chartN + '"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="' + NS_.c + '"><c:chart xmlns:c="' + NS_.c + '" r:id="' + rid + '"/></a:graphicData></a:graphic></xdr:graphicFrame>')); });
      files.push({ name: 'xl/drawings/drawing' + drawN + '.xml', text: DECL + '<xdr:wsDr xmlns:xdr="' + NS_.x + '" xmlns:a="' + NS_.a + '" xmlns:r="' + NS_.r + '">' + parts.join('') + '</xdr:wsDr>' });
      files.push({ name: 'xl/drawings/_rels/drawing' + drawN + '.xml.rels', text: DECL + '<Relationships xmlns="' + NS_.pr + '">' + rels.join('') + '</Relationships>' });
    });
    media.forEach(function (m) { files.push({ name: 'xl/media/' + m.name, text: m.data }); });
    files.unshift({ name: '[Content_Types].xml', text: DECL + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' + ct.join('') + '</Types>' },
      { name: '_rels/.rels', text: DECL + '<Relationships xmlns="' + NS_.pr + '"><Relationship Id="rId1" Type="' + NS_.r + '/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', text: DECL + '<workbook xmlns="' + NS_.m + '" xmlns:r="' + NS_.r + '"><bookViews><workbookView activeTab="0"/></bookViews><sheets>' + sheets.map(function (sh, i) { return '<sheet name="' + X(sh.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets>' + (sheets.some(function (sh) { return sh.titles; }) ? '<definedNames>' + sheets.map(function (sh, i) { return sh.titles ? '<definedName name="_xlnm.Print_Titles" localSheetId="' + i + '">' + X("'" + sh.name + "'!$1:$" + sh.titles) + '</definedName>' : ''; }).join('') + '</definedNames>' : '') + '<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', text: DECL + '<Relationships xmlns="' + NS_.pr + '">' + sheets.map(function (sh, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + NS_.r + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + NS_.r + '/styles" Target="styles.xml"/></Relationships>' },
      { name: 'xl/styles.xml', text: st.xml() });
    return XZ.packAll(files);
  }
  /* ---------- the befaring in it ---------- */
  function lum(hex) { var n = parseInt(hex, 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255; return .2126 * r + .7152 * g + .0722 * b; }
  var TGC = { 0: ['E5FFE6', '0B5A3D'], 1: ['C7FDE9', '0B5A3D'], 2: ['FFF1D1', '8A5A00'], 3: ['FFE1DC', '9A2F05'], iu: ['ECECF2', '575762'] };   /* soft grade chips – they never follow the accent */
  var TGBAR = { 0: '43F8B6', 1: '2FB98A', 2: 'F2B544', 3: 'C4441F', iu: '8A89A6' };
  var PRC = { now: 'C4441F', y1: 'E08A1E' };
  function build(D) {
    var st = new Styles(), A = String(D.accent || '#2a2859').replace('#', '').toUpperCase(), AF = lum(A) > .6 ? '18181B' : 'FFFFFF';
    var S = {
      h: st.id({ font: { b: 1, c: AF }, fill: A, al: { v: 'center', wrap: 1 } }), td: st.id({ al: { v: 'top', wrap: 1 } }), tdB: st.id({ font: { b: 1 }, al: { v: 'top', wrap: 1 } }), tdC: st.id({ al: { h: 'center', v: 'top' } }),
      kr: st.id({ nf: '#,##0" kr"', al: { v: 'top' } }), link: st.id({ font: { u: 1, c: A }, al: { v: 'top' } }), mut: st.id({ font: { sz: 9, c: '575762' } }), sec: st.id({ font: { b: 1, sz: 9, c: A } }),
      th: st.id({ font: { b: 1, sz: 9, c: '575762' }, border: 'bottom' }), thC: st.id({ font: { b: 1, sz: 9, c: '575762' }, border: 'bottom', al: { h: 'center' } }), thR: st.id({ font: { b: 1, sz: 9, c: '575762' }, border: 'bottom', al: { h: 'right' } }),
      n: st.id({ al: { h: 'center' } }), nB: st.id({ font: { b: 1 }, al: { h: 'center' }, border: 'top' }), sumL: st.id({ font: { b: 1 }, border: 'top' }), krB: st.id({ font: { b: 1, c: A }, nf: '#,##0" kr"', border: 'top' }), krR: st.id({ nf: '#,##0" kr"' }),
      title: st.id({ font: { b: 1, sz: 16 } }), h2: st.id({ font: { b: 1, sz: 13 } }), b10: st.id({ font: { b: 1 }, al: { v: 'top' } }), wrap: st.id({ al: { v: 'top', wrap: 1 } })
    };
    var f = D.f, P = D.ctx, nb = D.nb;
    /* ---- Bygningsdeler ---- */
    var B = new Sheet(k('ui.tx-parts', 'Building parts')), H0 = [[k('ui.tx-id', 'ID (NS 3451)'), 12], [k('ui.photo', 'Photo'), 17], [k('ui.tb-photos', 'Photos'), 9], [k('ui.tx-main', 'Main group'), 14], [k('ui.tx-part', 'Building part'), 24], [k('ui.tx-status', 'Status'), 13], [k('ui.tb-where', 'Where'), 14], ['TG', 6], ['KG', 6], [k('ui.tb-kt', 'Consequence type'), 16], [k('ui.tx-desc', 'Description'), 48], [k('ui.tx-cause', 'Cause (fixed first)'), 22], [k('ui.tx-leads', 'Leads to'), 18], [k('ui.tb-at', 'Kind of action'), 16], [k('ui.action-2', 'Action'), 28], [k('ui.tb-pri', 'Priority'), 15], [k('ui.tx-priset', 'Priority set'), 17], [k('ui.tb-life', 'Remaining life (years)'), 10], [k('ui.tb-ev', 'Repeated maintenance'), 16], [k('ui.tb-cost', 'Cost (kr, excl. VAT)'), 14], [k('ui.tb-tags', 'Tags'), 16], [k('ui.tx-lasttg', 'TG last time'), 10], [k('ui.tb-fdate', 'Date seen'), 12]];
    H0.forEach(function (h, c) { B.set(c, 0, h[0], S.h); B.cols[c] = h[1]; });
    B.h[0] = 30; B.freeze = [5, 1]; B.land = true; B.fitH = 0; B.titles = 1;   /* printed: one page wide, the heading on every page (audit 2026-11-30) */
    var N = f.length, last = N; B.filter = 'A1:' + col(H0.length - 1) + Math.max(2, N + 1);
    var tgS = {}, priS = {};
    ['0', '1', '2', '3', 'iu'].forEach(function (t) { tgS[t] = st.id({ font: { b: 1, c: TGC[t][1] }, fill: TGC[t][0], al: { h: 'center', v: 'top' } }); });
    Object.keys(PRC).forEach(function (p) { priS[p] = st.id({ font: { b: 1, c: 'FFFFFF' }, fill: PRC[p], al: { v: 'top' } }); });
    var rowOf = {};
    f.forEach(function (x, i) {
      var r = i + 1, e = P.priOf(x, f), dr = P.drives(f, x.code || '-'), ps = ((D.d.ps || {})[x.code] || {}).st;
      rowOf[x.id] = r;
      B.set(0, r, x.code ? P.seqOf(x) : String(i + 1), S.tdB); B.set(3, r, x.code ? x.code.charAt(0) + ' ' + P.nsName(x.code.charAt(0)) : '', S.td); B.set(4, r, x.code ? P.partName(x.code, D.d) : k('ui.ns-no-code', '– No code –'), S.td);
      B.set(5, r, { ok: k('ui.tb-ps-ok', 'Unchanged'), chg: k('ui.tb-ps-chg', 'Changed'), iu: k('ui.tb-ps-iu', 'Not examined') }[ps] || k('ui.tb-ps-chg', 'Changed'), S.td); B.set(6, r, [x.pl || x.part, x.fl].filter(Boolean).join(', '), S.td);
      var tgv = x.tg === 'iu' ? 'IU' : x.tg === '' || x.tg == null ? '' : +x.tg; B.set(7, r, tgv, tgS[String(x.tg)] || S.tdC); B.set(8, r, x.kg === '' || x.kg == null ? '' : +x.kg, S.tdC);
      B.set(9, r, x.kt ? P.ktText(x.kt) : '', S.td); B.set(10, r, x.text || '', S.wrap); B.set(11, r, x.cz ? x.cz + ' ' + P.partName(x.cz, D.d) : '', S.td); B.set(12, r, dr.map(function (g) { return P.seqOf(g); }).join(', '), S.td);
      B.set(13, r, x.atp ? P.actName(x.atp) : '', S.td); B.set(14, r, x.action || '', S.wrap); B.set(15, r, e.p ? P.priName(e.p) : '', priS[e.p] || S.td); B.set(16, r, e.own ? k('ui.tx-own', 'Set by hand') : e.up ? k('ui.tx-lift', 'Lifted (cause)') : e.p ? k('ui.tx-sug', 'Suggested (TG × KG)') : '', S.td);
      B.set(17, r, x.life === '' || x.life == null ? '' : +x.life, S.tdC); B.set(18, r, x.ev ? P.evName(x.ev) : '', S.td); B.set(19, r, +x.cost || '', S.kr); B.set(20, r, (x.tags || []).join(', '), S.td);
      var pl0 = (D.d.parts || []).filter(function (p) { return p.c === x.code; })[0]; B.set(21, r, pl0 && pl0.last && pl0.last.tg !== '' && pl0.last.tg != null ? (pl0.last.tg === 'iu' ? 'IU' : +pl0.last.tg) : '', S.tdC);
      B.set(22, r, P.fdate && !x.fx ? (P.fdate(x) ? P.fmt(P.fdate(x), { day: 'numeric', month: 'short', year: 'numeric' }) : '') : '', S.tdC);   /* the day it was seen (JP 2026-12-02) */
    });
    if (!N) B.set(0, 1, k('ui.tx-none', 'No findings yet.'), S.mut);
    /* ---- Bilder ---- */
    var G = new Sheet(k('ui.tb-photos', 'Photos')); G.grid = false; G.port = true; G.fitH = 0; G.cols = { 0: 2, 1: 52, 2: 2, 3: 52 };
    G.set(1, 1, k('ui.tx-photos-h', 'Photos from the inspection'), S.title); G.set(1, 2, k('ui.tx-photos-s', 'In NS 3451 order. Click the ID to go back to its row in Building parts.'), S.mut);
    var media = [], gr = 4, lnk = st.id({ font: { b: 1, sz: 11, c: A, u: 1 } });
    f.forEach(function (x) {
      var ph = (D.ph[x.id] || []); if (!ph.length) return;
      var r = rowOf[x.id];
      G.set(1, gr, (x.code ? P.seqOf(x) + '  ' + P.partName(x.code, D.d) : '') + '  ·  TG' + (x.tg === 'iu' ? ' IU' : x.tg), lnk); G.links.push([ref(1, gr), "'" + B.name + "'!A" + (r + 1), P.seqOf(x)]);
      G.set(1, gr + 1, String(x.text || '').slice(0, 160), S.mut);
      ph.forEach(function (q, j) { var m = 'p' + (media.length + 1) + '.jpeg'; media.push({ name: m, data: q.big }); G.pics.push({ m: m, c: j % 2 ? 3 : 1, r: gr + 2 + Math.floor(j / 2) * 15, w: 360, h: 270 }); });
      B.links.push([ref(2, r), "'" + G.name + "'!B" + (gr + 1), ph.length > 1 ? k('ui.tx-see-n', 'See {n} ›', { n: ph.length }) : k('ui.tx-see', 'See ›')]);
      B.set(2, r, ph.length > 1 ? k('ui.tx-see-n', 'See {n} ›', { n: ph.length }) : k('ui.tx-see', 'See ›'), S.link);
      var tm = 't' + (media.length + 1) + '.jpeg'; media.push({ name: tm, data: ph[0].thumb }); B.pics.push({ m: tm, c: 1, r: r, w: 112, h: 84 }); B.h[r] = 68;
      for (var q = 0; q < Math.ceil(ph.length / 2) * 15; q++) G.h[gr + 2 + q] = 15;
      gr += 3 + Math.ceil(ph.length / 2) * 15;
    });
    if (gr === 4) G.set(1, 4, k('ui.tx-nophotos', 'No photos in this inspection.'), S.mut);
    /* ---- Dashboard ---- */
    var W = new Sheet(k('ui.tx-dash', 'Dashboard')); W.grid = false; W.land = true; for (var c0 = 1; c0 <= 12; c0++) W.cols[c0] = 11; W.cols[0] = 2; W.cols[13] = 2;
    var band = st.id({ fill: A }), bandK = st.id({ fill: A, font: { b: 1, sz: 8, c: AF } }), bandT = st.id({ fill: A, font: { b: 1, sz: 18, c: AF } }), bandS = st.id({ fill: A, font: { sz: 9, c: AF } });
    for (var rr = 1; rr <= 3; rr++) for (var cc = 1; cc <= 12; cc++) W.set(cc, rr, '', band);
    W.set(1, 1, String(D.team || '').toUpperCase(), bandK); W.set(1, 2, k('ui.tx-dtitle', 'Condition survey – {n}', { n: D.d.name || '' }), bandT);
    W.set(1, 3, [D.d.date ? k('ui.tx-on', 'Inspection {d}', { d: D.date }) : '', 'NS 3424 ' + k('ui.level-n', 'level {n}', { n: D.d.level || 1 }), D.d.bid ? k('ui.tb-bid-s', 'Building {v}', { v: D.d.bid }) : '', D.d.eid ? k('ui.tb-eid-s', 'Property {v}', { v: D.d.eid }) : '', D.d.built ? k('ui.tx-built', 'Built {y}', { y: D.d.built }) : '', D.d.bta ? 'BTA ' + D.d.bta + ' m²' : '', k('ui.tb-scope-v', 'The common areas')].filter(Boolean).join('  ·  '), bandS);
    W.h[1] = 16; W.h[2] = 30; W.h[3] = 20; W.merges.push('B2:M2', 'B3:M3', 'B4:M4');   /* long band text stays in its band in any viewer (audit 2026-11-30) */
    var R = function (c) { return aref(B.name, c, 1, c, Math.max(1, last)); };
    var cnt = function (pred) { return f.filter(pred).length; };
    var uniq = {}; f.forEach(function (x) { uniq[x.code || ''] = 1; }); var pc = {}; (D.d.parts || []).forEach(function (p) { if (p && p.c) pc[p.c] = 1; }); Object.keys(uniq).forEach(function (q) { pc[q] = 1; }); var nParts = Object.keys(pc).length;   /* the list's parts and every finding's part – as the app counts them */
    var tg3 = cnt(function (x) { return String(x.tg) === '3'; }), pNow = cnt(function (x) { return P.priOf(x, f).p === 'now'; }), pY1 = cnt(function (x) { return P.priOf(x, f).p === 'y1'; }), nIu = (D.d.parts || []).filter(function (p) { return ((D.d.ps || {})[p.c] || {}).st === 'iu'; }).length;
    var cards = [[k('ui.tb-s-p', 'Building parts'), nParts, '', k('ui.tx-c-parts', 'on the list'), '18181B'], [k('ui.tb-findings', 'Findings'), N, N ? 'COUNTA(' + R(0) + ')' : '', k('ui.tx-c-f', 'recorded'), '18181B'], ['TG3', tg3, N ? 'COUNTIF(' + R(7) + ',3)' : '', N ? k('ui.tx-c-share', '{p} % of the findings', { p: Math.round(tg3 / N * 100) }) : '', 'C4441F'], [k('ui.tb-p-now', 'Immediate action'), pNow, N ? 'COUNTIF(' + R(15) + ',"' + P.priName('now').replace(/"/g, '') + '")' : '', k('ui.tx-c-now', 'to do now'), 'C4441F'], [k('ui.tb-p-y1', 'Within 1 year'), pY1, N ? 'COUNTIF(' + R(15) + ',"' + P.priName('y1').replace(/"/g, '') + '")' : '', k('ui.tx-c-y1', 'the next 12 months'), 'B26A00'], [k('ui.tb-ps-iu', 'Not examined'), nIu, '', k('ui.tx-c-iu', 'to check later'), '5B4B8A']];
    cards.forEach(function (q, i) {
      var c = 1 + i * 2, top = st.id({ fill: 'F5F5F7', font: { b: 1, sz: 8, c: '575762' }, border: 'top:thick:' + (q[4] === '18181B' ? A : q[4]) }), mid = st.id({ fill: 'F5F5F7', font: { b: 1, sz: 24, c: q[4] }, al: { h: 'left', v: 'center' } }), bot = st.id({ fill: 'F5F5F7', font: { sz: 8, c: '575762' } });
      W.set(c, 5, String(q[0]).toUpperCase(), top); W.set(c + 1, 5, '', top); W.set(c, 6, q[1], mid, q[2]); W.set(c + 1, 6, '', mid); W.set(c, 7, q[3], bot); W.set(c + 1, 7, '', bot); W.merges.push(ref(c, 5) + ':' + ref(c + 1, 5), ref(c, 6) + ':' + ref(c + 1, 6), ref(c, 7) + ':' + ref(c + 1, 7));
    });
    W.h[6] = 38;
    /* TG per main group */
    var TGS = ['0', '1', '2', '3', 'iu'], mains = ['2', '3', '4', '5', '6', '7'].filter(function (m) { return f.some(function (x) { return (x.code || '').charAt(0) === m; }); });
    W.merges.push('B10:I10', 'K10:M10'); W.set(1, 9, k('ui.tx-tg-main', 'Condition grade per main group').toUpperCase(), S.sec);
    W.set(1, 10, k('ui.tx-main', 'Main group'), S.th); W.set(2, 10, '', S.th); TGS.forEach(function (t, j) { W.set(3 + j, 10, t === 'iu' ? 'IU' : 'TG' + t, S.thC); }); W.set(8, 10, k('ui.fdv-total', 'Total'), S.thC);
    mains.forEach(function (m, i) { var r = 11 + i, nm = m + ' ' + P.nsName(m); W.set(1, r, nm, 0); W.merges.push(ref(1, r) + ':' + ref(2, r));
      TGS.forEach(function (t, j) { var v = cnt(function (x) { return (x.code || '').charAt(0) === m && String(x.tg) === t; }); W.set(3 + j, r, v, v ? st.id({ font: { b: 1, c: TGC[t][1] }, fill: TGC[t][0], al: { h: 'center' } }) : S.n, N ? 'COUNTIFS(' + R(3) + ',' + ref(1, r) + ',' + R(7) + ',' + (t === 'iu' ? '"IU"' : t) + ')' : ''); });
      W.set(8, r, cnt(function (x) { return (x.code || '').charAt(0) === m; }), st.id({ font: { b: 1 }, al: { h: 'center' } }), 'SUM(' + ref(3, r) + ':' + ref(7, r) + ')'); });
    var rT = 11 + mains.length; W.set(1, rT, k('ui.fdv-total', 'Total'), S.sumL); W.set(2, rT, '', S.sumL);
    for (var cj = 3; cj <= 8; cj++) { var tot = cj === 8 ? N : cnt(function (x) { return String(x.tg) === TGS[cj - 3]; }); W.set(cj, rT, tot, S.nB, mains.length ? 'SUM(' + ref(cj, 11) + ':' + ref(cj, rT - 1) + ')' : ''); }
    /* priority */
    var PRI = P.PRI;
    W.set(10, 9, k('ui.tx-pri-h', 'Priority – when').toUpperCase(), S.sec); W.set(10, 10, k('ui.tx-when', 'When'), S.th); W.set(11, 10, '', S.th); W.set(12, 10, k('ui.tb-findings', 'Findings'), S.thC);
    PRI.forEach(function (p, i) { var r = 11 + i; W.set(10, r, P.priName(p), 0); W.merges.push(ref(10, r) + ':' + ref(11, r)); W.set(12, r, cnt(function (x) { return P.priOf(x, f).p === p; }), st.id({ font: { b: 1 }, al: { h: 'center' } }), N ? 'COUNTIF(' + R(15) + ',' + ref(10, r) + ')' : ''); });
    var rC = Math.max(rT, 11 + PRI.length) + 2;
    if (N && mains.length) W.charts.push({ type: 'bar', stacked: 1, legend: 1, title: k('ui.tx-tg-main', 'Condition grade per main group'), c: 1, r: rC, w: 560, h: 260, catF: aref(W.name, 1, 11, 1, rT - 1), cats: mains.map(function (m) { return m + ' ' + P.nsName(m); }),
      series: TGS.map(function (t, j) { return { name: t === 'iu' ? 'IU' : 'TG' + t, tf: aref(W.name, 3 + j, 10), f: aref(W.name, 3 + j, 11, 3 + j, rT - 1), vals: mains.map(function (m) { return cnt(function (x) { return (x.code || '').charAt(0) === m && String(x.tg) === t; }); }), color: TGBAR[t] }; }) });
    if (N) W.charts.push({ type: 'bar', title: k('ui.tx-f-pri', 'Findings per priority'), c: 9, r: rC, w: 300, h: 260, catF: aref(W.name, 10, 11, 10, 10 + PRI.length), cats: PRI.map(P.priName),
      series: [{ name: '', f: aref(W.name, 12, 11, 12, 10 + PRI.length), vals: PRI.map(function (p) { return cnt(function (x) { return P.priOf(x, f).p === p; }); }), color: A, pts: PRI.map(function (p) { return PRC[p] || (p === 'watch' ? 'A7A7B0' : A); }) }] });
    var r0 = rC + 19;
    /* the most important actions (formulas pointing at the rows) */
    var top = f.filter(function (x) { var p = P.priOf(x, f).p; return p === 'now' || p === 'y1'; }).sort(function (a, b) { return P.PRI.indexOf(P.priOf(a, f).p) - P.PRI.indexOf(P.priOf(b, f).p) || (a.cz ? 1 : 0) - (b.cz ? 1 : 0); }).slice(0, 8);
    W.merges.push(ref(1, r0) + ':' + ref(12, r0)); W.set(1, r0, k('ui.tx-top', 'Most important actions').toUpperCase(), S.sec);
    if (top.length) {
      [[1, 'ID'], [2, k('ui.tx-part', 'Building part')], [4, 'TG'], [5, k('ui.tb-pri', 'Priority')], [7, k('ui.action-2', 'Action')]].forEach(function (q) { W.set(q[0], r0 + 1, q[1], q[1] === 'TG' ? S.thC : S.th); });
      [3, 6, 8, 9, 10, 11, 12].forEach(function (c) { W.set(c, r0 + 1, '', S.th); });
      top.forEach(function (x, i) { var r = r0 + 2 + i, br = rowOf[x.id] + 1, e = P.priOf(x, f), bs = st.id({ border: 'bottom:hair', al: { v: 'top' } });
        W.set(1, r, P.seqOf(x), st.id({ font: { b: 1 }, border: 'bottom:hair', al: { v: 'top' } }), "'" + B.name + "'!A" + br); W.set(2, r, P.partName(x.code, D.d), bs, "'" + B.name + "'!E" + br); W.set(3, r, '', bs);
        W.set(4, r, x.tg === 'iu' ? 'IU' : x.tg === '' || x.tg == null ? '' : +x.tg, st.id({ font: { b: 1, c: TGC[String(x.tg)] ? TGC[String(x.tg)][1] : '18181B' }, border: 'bottom:hair', al: { h: 'center', v: 'top' } }), "IF('" + B.name + "'!H" + br + "=\"\",\"\",'" + B.name + "'!H" + br + ")");
        W.set(5, r, P.priName(e.p), st.id({ font: { b: 1, c: PRC[e.p] || A }, border: 'bottom:hair', al: { v: 'top' } }), "'" + B.name + "'!P" + br); W.set(6, r, '', bs);
        var act = [x.atp ? P.actName(x.atp) : '', x.action].filter(Boolean).join(' – '); var bq = "'" + B.name + "'!", nq = bq + 'N' + br, oq = bq + 'O' + br;   /* kind of action – action, never a 0 when one of them is empty (JP 21:43) */
        W.set(7, r, act, bs, 'IF(AND(' + nq + '="",' + oq + '=""),"",' + nq + '&IF(AND(' + nq + '<>"",' + oq + '<>"")," – ","")&' + oq + ')'); for (var cx = 8; cx <= 12; cx++) W.set(cx, r, '', bs);
        W.merges.push(ref(2, r) + ':' + ref(3, r)); W.merges.push(ref(5, r) + ':' + ref(6, r)); W.merges.push(ref(7, r) + ':' + ref(12, r)); });
    } else { W.merges.push(ref(1, r0 + 1) + ':' + ref(12, r0 + 1)); } if (!top.length) W.set(1, r0 + 1, k('ui.tx-top0', 'Nothing needs doing within a year.'), S.mut);
    var r1 = r0 + 3 + Math.max(1, top.length);
    /* done together */
    var cz = []; f.forEach(function (x) { if (x.cz && cz.indexOf(x.cz) < 0) cz.push(x.cz); });
    W.merges.push(ref(1, r1) + ':' + ref(12, r1)); W.set(1, r1, k('ui.tb-together', 'Done together – the cause first').toUpperCase(), S.sec);
    var tog = st.id({ fill: 'FDF3DD', font: { c: '18181B' } });
    if (cz.length) cz.forEach(function (c, i) { var r = r1 + 1 + i; for (var cx = 1; cx <= 12; cx++) W.set(cx, r, '', tog); W.merges.push(ref(1, r) + ':' + ref(12, r)); W.set(1, r, P.partName(c, D.d) + '  →  ' + P.drives(f, c).map(function (g) { return P.partName(g.code, D.d) + ' (TG' + (g.tg === 'iu' ? ' IU' : g.tg) + ')'; }).join(', '), tog); });
    else { W.merges.push(ref(1, r1 + 1) + ':' + ref(12, r1 + 1)); W.set(1, r1 + 1, k('ui.tx-tog0', 'No damage is linked to a cause.'), S.mut); }
    var r2 = r1 + 2 + Math.max(1, cz.length);
    /* cost per NS code */
    var codes = []; f.forEach(function (x) { if (x.code && codes.indexOf(x.code) < 0) codes.push(x.code); }); codes.sort();
    var costOf = function (c) { return f.filter(function (x) { return x.code === c; }).reduce(function (a, x) { return a + (+x.cost || 0); }, 0); };
    W.merges.push(ref(1, r2) + ':' + ref(4, r2)); W.set(1, r2, k('ui.tx-cost-h', 'Cost per NS code (excl. VAT)').toUpperCase(), S.sec);
    W.set(1, r2 + 1, k('ui.tx-code', 'NS code'), S.th); W.set(2, r2 + 1, k('ui.tx-part', 'Building part'), S.th); W.set(3, r2 + 1, '', S.th); W.set(4, r2 + 1, k('ui.tx-cost', 'Cost'), S.thR);
    codes.forEach(function (c, i) { var r = r2 + 2 + i, hb = st.id({ border: 'bottom:hair' }); W.set(1, r, c, st.id({ font: { b: 1 }, border: 'bottom:hair', al: { h: 'left' } })); W.set(2, r, P.partName(c, D.d), hb); W.set(3, r, '', hb); W.merges.push(ref(2, r) + ':' + ref(3, r));
      W.set(4, r, costOf(c), st.id({ nf: '#,##0" kr"', border: 'bottom:hair' }), N ? 'SUMIFS(' + R(19) + ',' + R(0) + ',"' + c + '.*")' : ''); });
    var rS = r2 + 2 + codes.length, total = f.reduce(function (a, x) { return a + (+x.cost || 0); }, 0);
    W.set(1, rS, k('ui.fdv-total', 'Total'), S.sumL); W.set(2, rS, '', S.sumL); W.set(3, rS, '', S.sumL); W.set(4, rS, total, S.krB, codes.length ? 'SUM(' + ref(4, r2 + 2) + ':' + ref(4, rS - 1) + ')' : '');
    if (codes.length > 1 && total) W.charts.push({ type: 'line', title: k('ui.tx-cost-c', 'Cost per NS code'), c: 6, r: r2, w: 470, h: 260, catF: aref(W.name, 1, r2 + 2, 1, rS - 1), cats: codes, unit: 0, fmt: '#,##0', series: [{ name: '', f: aref(W.name, 4, r2 + 2, 4, rS - 1), vals: codes.map(costOf), color: A }] });
    W.merges.push(ref(1, Math.max(rS + 2, r2 + 16)) + ':' + ref(12, Math.max(rS + 2, r2 + 16))); W.set(1, Math.max(rS + 2, r2 + 16), k('ui.tx-dash-note', 'Every number is worked out from the sheet Building parts and follows it when it changes.'), S.mut);
    /* ---- Oppsummering ---- */
    var O = new Sheet(k('ui.tx-sum', 'Summary')); O.grid = false; O.cols = { 0: 2, 1: 26, 2: 84 }; O.port = true; O.fitH = 0;
    var orow = 1, line = function (a, b2) { O.set(1, orow, a, S.b10); O.set(2, orow, b2, S.wrap); orow++; }, head = function (t) { orow++; O.set(1, orow, t, S.h2); orow++; };
    O.set(1, orow, k('ui.tx-sum-t', 'Summary – {n}', { n: D.d.name || '' }), S.title); orow++;
    head(k('ui.fdv-conclusion', 'Conclusion'));
    line(k('ui.tx-building', 'The building'), D.d.conclusion || k('ui.tx-nocon', 'No conclusion written yet.'));
    line(k('ui.tx-mostnow', 'Most important now'), top.length ? top.slice(0, 4).map(function (x) { return P.seqOf(x) + ' ' + P.partName(x.code, D.d) + ' – ' + P.priName(P.priOf(x, f).p).toLowerCase(); }).join('; ') : k('ui.tx-top0', 'Nothing needs doing within a year.'));
    if (mains.length) { head(k('ui.tx-per-main', 'Per main group')); mains.forEach(function (m) { var xs = f.filter(function (x) { return (x.code || '').charAt(0) === m; }), w3 = xs.filter(function (x) { return String(x.tg) === '3'; }); line(m + ' ' + P.nsName(m), k('ui.tx-main-line', '{n} findings, {t} with TG3.', { n: xs.length, t: w3.length }) + (w3.length ? ' ' + w3.map(function (x) { return P.partName(x.code, D.d); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ') + '.' : '')); }); }
    if (cz.length) { head(k('ui.tb-together', 'Done together – the cause first')); cz.forEach(function (c) { line(c + ' ' + P.partName(c, D.d), '→ ' + P.drives(f, c).map(function (g) { return P.seqOf(g) + ' ' + P.partName(g.code, D.d) + ' (TG' + (g.tg === 'iu' ? ' IU' : g.tg) + ')' + (g.ev ? ' – ' + k('ui.tb-ev-line', 'Repeated {e} until the cause is fixed', { e: P.evName(g.ev).toLowerCase() }) : ''); }).join(', ')); }); }
    head(k('ui.tb-plan', 'Action plan')); O.set(1, orow, k('ui.tb-pri', 'Priority'), S.th); O.set(2, orow, k('ui.tx-nf', 'Number of findings'), S.th); orow++;
    PRI.forEach(function (p) { O.set(1, orow, P.priName(p), 0); O.set(2, orow, cnt(function (x) { return P.priOf(x, f).p === p; }), st.id({ al: { h: 'left' } }), N ? 'COUNTIF(' + R(15) + ',' + ref(1, orow) + ')' : ''); orow++; });
    var iu = (D.d.parts || []).filter(function (p) { return ((D.d.ps || {})[p.c] || {}).st === 'iu'; });
    if (iu.length) { head(k('ui.tb-ps-iu', 'Not examined')); iu.forEach(function (p) { var w = ((D.d.ps || {})[p.c] || {}).why; line(p.c + ' ' + P.partName(p.c, D.d), w ? P.whyName(w) : '–'); }); }
    var dl = Array.isArray(D.d.dl) ? D.d.dl : [];
    if (dl.length) { head(k('ui.tb-docs', 'Documents it rests on')); dl.forEach(function (x) { line(P.dkName(x.k), x.n + ' – ' + (x.ok ? k('ui.tb-dk-ok', 'Read') : k('ui.tb-dk-no', 'Not read'))); }); }
    orow++; O.set(1, orow, D.foot || '', S.mut);
    /* ---- Til import: the import's own columns, one row per tiltak (JP 2026-12-02) – the befaring goes straight back into the FDV system ---- */
    var TP = new Sheet(k('ui.tx-forimp', 'For import')); TP.freeze = [0, 1]; TP.land = true; TP.fitH = 0; TP.titles = 1;
    var PH = [['Anlegg nr', 12], ['Anleggsnavn', 34], ['Tilstandsgrad', 12], ['KG', 6], ['KT', 16], ['Tilstandsdato', 13], ['Tilstandsbeskrivelse', 60], ['Bygg nr.', 10], ['Byggnavn', 24], ['Tiltaksbeskr.', 44]];
    PH.forEach(function (h, c) { TP.set(c, 0, h[0], S.h); TP.cols[c] = h[1]; });
    var KTP = { safety: 'S - Sikkerhet', health: 'H - Helse', env: 'M - Miljø', cost: 'Ø - Økonomi', look: 'E - Estetikk', order: 'P - Pålegg', uu: 'U - Universell utforming' }, tr = 1;
    var prow = function (no, nm, tg, kg, kt, dt, tx, ta) { [no, nm, tg === 'iu' ? 'IU' : tg === '' || tg == null ? '' : +tg, kg === '' || kg == null ? '' : +kg, KTP[kt] || '', dt || '', tx || '', D.d.bid || '', D.d.bname || D.d.name || '', ta || ''].forEach(function (v, c) { TP.set(c, tr, v, c === 6 || c === 9 ? S.wrap : S.td); }); tr++; };
    f.forEach(function (x) { if (x.fx) return; var tt = P.tiltak(x), nm = x.code ? P.partName(x.code, D.d) : '', dt = P.fdate(x);
      if (tt.length) tt.forEach(function (q) { prow(P.seqOf(x), nm, x.tg, x.kg, x.kt, dt, x.text, [q.a, +q.c ? P.nf(+q.c) + ' kr' : ''].filter(Boolean).join(' – ')); });
      else prow(P.seqOf(x), nm, x.tg, x.kg, x.kt, dt, x.text, ''); });
    /* an anlegg checked and unchanged gets a row too, so the FDV system sees it was checked (JP 2026-12-02) */
    (D.d.parts || []).forEach(function (p) { var q = (D.d.ps || {})[p.c] || {}; if (q.st !== 'ok' || f.some(function (x) { return x.code === p.c && !x.fx; })) return; var L = p.last || {};
      prow(P.anOf(p), P.partName(p.c, D.d), L.tg, L.kg, L.kt, q.dt || '', k('ui.tx-pl-ok', 'Unchanged since {y} – checked {d}', { y: String(L.dt || '').slice(0, 4) || '–', d: q.dt ? P.fmt(q.dt, { day: 'numeric', month: 'short', year: 'numeric' }) : '' }), ''); });
    if (tr === 1) TP.set(0, 1, k('ui.tx-none', 'No findings yet.'), S.mut);
    TP.filter = 'A1:J' + Math.max(2, tr);
    /* ---- Photo list: every sorted photo of the photo round with the name it has in the zip (JP 2026-12-02) ---- */
    var PL = P.phList || [], sheets = [W, B, O, G, TP];
    if (PL.length) { var BL = new Sheet(k('ui.tx-phlist', 'Photo list')); BL.freeze = [0, 1]; BL.land = true; BL.fitH = 0;
      [[k('ui.tx-phfile', 'File name'), 56], ['Anlegg nr', 12], [k('ui.tx-part', 'Building part'), 30], [k('ui.tb-where', 'Where'), 16], [k('ui.tx-phtaken', 'Taken'), 17], [k('ui.tx-phby', 'Taken by'), 18]].forEach(function (h, c) { BL.set(c, 0, h[0], S.h); BL.cols[c] = h[1]; });
      PL.forEach(function (q, i) { [q.f, q.an, q.part, q.pl, q.dt, q.by].forEach(function (v, c) { BL.set(c, i + 1, v, S.td); }); }); BL.filter = 'A1:F' + (PL.length + 1); sheets.push(BL); }
    return pack(sheets, st, media, D.XZ);
  }
  window.InspX = { build: build };
})();
