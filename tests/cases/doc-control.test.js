/* Work → Document control (2026-11-14): a project, its document plan (an Excel file like Boligbygg's Dokumentplan –
   one sheet per main group, a header row with Anleggsnummer / Anleggsnavn / Brannbok / document type / planned name),
   the delivered files matched by name, the naming checks, statuses with comments, the overview and the report (PDF).
   Made-up data only. */
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
const { open, go, sl } = require('../lib/browser'); const { check, done } = require('../lib/check');
/* a tiny .xlsx (a stored zip of XML with inline strings) */
function crc(b) { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } c = 0xFFFFFFFF; for (const x of b) c = t[(c ^ x) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zip(files, deflate) {
  const parts = [], cen = []; let off = 0;
  for (const [name, text] of files) {
    const raw = Buffer.from(text), data = deflate ? zlib.deflateRawSync(raw) : raw, nm = Buffer.from(name), h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(deflate ? 8 : 0, 8); h.writeUInt32LE(crc(raw), 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(nm.length, 26);
    parts.push(h, nm, data);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x800, 8); c.writeUInt16LE(deflate ? 8 : 0, 10); c.writeUInt32LE(crc(raw), 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(off, 42);
    cen.push(c, nm); off += 30 + nm.length + data.length;
  }
  const cs = cen.reduce((a, b) => a + b.length, 0), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(cs, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat(parts.concat(cen, [e]));
}
const X = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function sheet(rows) { return '<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + rows.map((r, i) => '<row r="' + (i + 1) + '">' + r.map((v, j) => v === '' ? '' : '<c r="' + String.fromCharCode(65 + j) + (i + 1) + '" t="inlineStr"><is><t>' + X(v) + '</t></is></c>').join('') + '</row>').join('') + '</sheetData></worksheet>'; }
const H = ['', 'Anleggsnummer', 'Anleggsnavn', 'Kategori anlegg', 'Brannbok', 'Velg dokument type/informasjonstype', 'Planlagt navngivning', 'Kommentar'];
const S1 = [['Generelt'], ['', 'Hvordan bruke planen?'], ['', 'Kode', 'Type', 'Beskrivelse']];
const S3 = [['3 - VVS'], H,
  ['3', '300.000', 'VVS generelt', '3 VVS', 'Nei', '', 'Navngivning ref. Mal for FDVU kap. 3.6. Dokumentnavnet skal bestå av …', ''],
  ['3', '310.000', 'Sanitær', '3 VVS', 'Nei', '', '', ''],
  ['3', '332.101', 'Brannslukking med sprinkler', '332 Sprinkelanlegg', 'Ja', 'Kravoppnåelse', '332 SE Sprinkleranlegg', 'Made-up note'],
  ['', '', '', '', '', 'Drift, Vedlikehold', '332 DV Sprinkleranlegg', ''],
  ['', '', '', '', '', 'Tegning', '', ''],
  ['3', '336.000', 'Brannslokking med skum', '330 Brannslokking', 'Ja', 'Produktinformasjon', '', '']];
const S2 = [['2 - Bygning'], H, ['1', '111.000', 'Kjøpskontrakter', '1 Øvrig dokumentasjon', 'Nei', 'Kjøpskontrakter', '', ''], ['2', '234.000', 'Vinduer, dører, porter', '2 Bygg', 'Nei', 'Produktinformasjon', 'Eksempel: 234 DA Vindu', ''], ['2', '235.000', 'Utvendig kledning', '2 Bygg', 'Nei', 'Drift, Vedlikehold', '', '']];
const book = zip([
  ['[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>'],
  ['xl/workbook.xml', '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Generelt" sheetId="1" r:id="rId1"/><sheet name="3 - VVS" sheetId="2" r:id="rId2"/><sheet name="2 - Bygning" sheetId="3" r:id="rId3"/></sheets></workbook>'],
  ['xl/_rels/workbook.xml.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Target="worksheets/sheet3.xml"/></Relationships>'],
  ['xl/styles.xml', '<?xml version="1.0"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font/></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellXfs count="1"><xf fontId="0" fillId="0"/></cellXfs></styleSheet>'],
  ['xl/worksheets/sheet1.xml', sheet(S1)], ['xl/worksheets/sheet2.xml', sheet(S3)], ['xl/worksheets/sheet3.xml', sheet(S2)]], true);
/* a second plan for "Check a plan": a code the checklist wants with no type, and a planned name without a code */
const S3b = S3.concat([['3', '331.000', 'Made-up hose reels', '331', 'Ja', '', '', ''], ['3', '333.000', 'Made-up thing', '333', 'Nei', 'Produktinformasjon', 'Sprinkler doc', '']]);
const book2 = zip([
  ['[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>'],
  ['xl/workbook.xml', '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Generelt" sheetId="1" r:id="rId1"/><sheet name="3 - VVS" sheetId="2" r:id="rId2"/><sheet name="2 - Bygning" sheetId="3" r:id="rId3"/></sheets></workbook>'],
  ['xl/_rels/workbook.xml.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Target="worksheets/sheet3.xml"/></Relationships>'],
  ['xl/styles.xml', '<?xml version="1.0"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font/></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellXfs count="1"><xf fontId="0" fillId="0"/></cellXfs></styleSheet>'],
  ['xl/worksheets/sheet1.xml', sheet(S1)], ['xl/worksheets/sheet2.xml', sheet(S3b)], ['xl/worksheets/sheet3.xml', sheet(S2)]], true);
const RH = ['', '', '', 'NS3451:2022', 'Levert?', 'A - Kravoppnåelse', 'B - Drift ', 'C - Vedlikehold ', 'D - Identifikasjon', 'E - Produktinformasjon', 'F - Attestasjon', 'G - Bruksanvisning', 'H - Beskrivelse', 'I - Protokoll', 'K - Tegning', 'L - Bilde', 'Ansvarlig', 'Eksempler på dokumentasjon'];
const RQ = [['3 VVS'], RH, ['3', '33', '330', 'Made-up fire general', '', '', '', '', '', '', '', 'x', 'x', '', '', '', '', '•G: Made-up user text \n•H: Made-up description'],
  ['3', '33', '331', 'Made-up hose reels', '', 'x', '', '', '', '', '', '', '', '', '', '', '', ''], ['3', '33', '332', 'Made-up sprinkler', '', 'x', 'x', 'x ', '', '', '', '', '', '', '', '', '', '•A: Made-up coverage and marking \n•B: Made-up routines'],
  ['3', '33', '338', '(skal ikke benyttes)', '', '', '', '', '', '', '', '', '', '', '', '', '', '']];
const reqBook = zip([['xl/workbook.xml', '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="3 VVS" sheetId="1" r:id="rId1"/></sheets></workbook>'],
  ['xl/_rels/workbook.xml.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>'], ['xl/worksheets/sheet1.xml', sheet(RQ.map(r => r.concat([]).slice(0, 18)))]], true);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-')), planF = path.join(dir, 'Made-up plan.xlsx'); fs.writeFileSync(planF, book); const reqF = path.join(dir, 'Made-up checklist.xlsx'); fs.writeFileSync(reqF, reqBook);
/* delivered files: two loose, three in a zip (one in a folder) */
const f1 = path.join(dir, '332 SE Sprinkleranlegg.pdf'), f2 = path.join(dir, 'random scan 7.pdf'); fs.writeFileSync(f1, '%PDF-1.4 made up'); fs.writeFileSync(f2, '%PDF-1.4 made up');
const zf = path.join(dir, 'Made-up delivery.zip');
fs.writeFileSync(zf, zip([['FDV/332 DV Sprinkleranlegg.pdf', '%PDF made up'], ['FDV/99999-H02-V-332-P-01 – Rørplan rev 2.pdf', '%PDF made up'], ['FDV/234 DA Vindu sørfasade modell X fra Made-up.pdf', '%PDF made up'], ['__MACOSX/._x', 'x']], true));
(async () => {
  const { b, p } = await open(393);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const tap = async sel => { await p.waitForSelector(sel, { timeout: 8000 }); await p.evaluate(q => document.querySelector(q).click(), sel); };
  const until = async (fn, ms = 10000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn).catch(() => false)) return true; await sl(120); } return false; };
  await p.evaluate(() => { localStorage.setItem('dash.dcOldView', '1');   /* these test the old project view */ const t = Features.tools(); t.dctl = []; Features.saveTools(t); });
  await go(p, 'work/', 2500);
  /* names on their own */
  const nm = await p.evaluate(() => ['442 DA taklampe korridor C20 Glamox.pdf', '11621-H02-V-332-P-01 – Rørplan.dwg', '11621-H02-V-332-P-01 – Rørplan rev B.pdf', 'Rørplan.pdf', '332 XX Sprinkler.pdf', '332.101 SE Sprinkler.pdf', 'IMG_0001.jpg', '364 DV Lindab_DIRU irisspjeld – Kopi.pdf', '365 DA Kanalvifte (1).pdf'].map(n => { const r = DocCtl.parseName(n); return [r.code, r.abbr, r.kind, r.issues.map(i => i[1]).join('+')]; }));
  check(JSON.stringify(nm) === JSON.stringify([['442', 'DA', 'doc', ''], ['332', 'K', 'drawing', ''], ['332', 'K', 'drawing', 'version'], ['', '', 'doc', 'nocode'], ['332', 'XX', 'doc', 'abbr'], ['332.101', 'SE', 'doc', ''], ['', '', 'doc', ''], ['364', 'DV', 'doc', 'copy+under'], ['365', 'DA', 'doc', 'copy']]), 'file names: code, document code, drawings, and the problems (long, version, no code, unknown code) ' + JSON.stringify(nm));
  check((await p.evaluate(() => ['Drift, Vedlikehold', 'E', 'Kravoppnåelse', 'Tegning', 'A, F'].map(DocCtl.letters).join())) === 'BC,E,A,K,AF', 'document types become NS 3456 letters');
  /* the Team card shows under Today only (JP 20:38: Team links on every Work tab) */
  const tmv = await p.evaluate(async () => { const out = {}; for (const t of ['today', 'doc', 'req', 'insp']) { PageTabs.show(t); await new Promise(r => setTimeout(r, 60)); const el = document.getElementById('wkTeam'); out[t] = !!el && !el.hidden && el.offsetHeight > 0; } PageTabs.show('doc'); return out; });
  check(tmv.today && !tmv.doc && !tmv.req && !tmv.insp, 'the Team card is only under Today ' + JSON.stringify(tmv));
  /* a new project */
  /* one Documentation tab (JP 2026-11-16): New project starts at Requirements; "Start at Received" makes a control project from a plan */
  await tap('[data-drnew]'); await sl(200); await tap('[data-dcnew]'); await sl(200);
  await p.evaluate(() => { const f = document.querySelector('form[data-dcpform]'); f.name.value = 'Made-up school'; f.no.value = 'P-123'; f.who.value = 'Made-up Sprinkler AS'; f.trade.value = 'Sprinkler'; f.requestSubmit(); }); await sl(500);
  const pr = await p.evaluate(() => ({ n: Features.list('dctl').length, full: document.body.classList.contains('dc-full'), hash: location.hash }));
  check(pr.n === 1 && pr.full && /^#dc=/.test(pr.hash), 'a new project opens on its own page (#dc=…) ' + JSON.stringify(pr));
  /* the plan */
  await (await p.$('input[data-dcplan]')).uploadFile(planF); await sl(1200);
  const pl = await p.evaluate(() => { const r = Features.list('dctl')[0]; return { n: r.lines.length, lines: r.lines.map(l => [l.code, l.t, l.planned, l.fire ? 1 : 0, l.st].join('|')), name: r.planName }; });
  check(pl.n === 6 && pl.lines.join(';') === '332.101|A|332 SE Sprinkleranlegg|1|missing;332.101|BC|332 DV Sprinkleranlegg|1|missing;332.101|K||1|missing;336|E||1|missing;234|E|234 DA Vindu|0|missing;235|BC||0|missing' && pl.name === 'Made-up plan.xlsx',
    'the plan: lines with a type or a planned name (the next rows under a code belong to it), fire book, the template\'s naming note left out ' + JSON.stringify(pl));
  /* before anything is delivered (JP 2026-11-23): Dokumenter shows the plan and one button – no filters, quick check or search;
     Filer asks one question with two ways in, instead of three equal buttons and two help texts */
  await tap('[data-dctab="docs"]'); await sl(300);
  const e0 = await p.evaluate(() => ({ empty: !!document.querySelector('.dc-empty [data-dcfiles]'), chips: !!document.querySelector('.dc-chips'), quick: !!document.querySelector('[data-dcquick]'), search: !!document.querySelector('[data-dcq]') }));
  check(e0.empty && !e0.chips && !e0.quick && !e0.search, 'Dokumenter before delivery: the plan and one import button, no filters ' + JSON.stringify(e0));
  await tap('[data-dctab="files"]'); await sl(300);
  const e1 = await p.evaluate(() => ({ box: document.querySelectorAll('.dc-drop').length, files: !!document.querySelector('.dc-drop .pill-btn [data-dcfiles]'), names: !!document.querySelector('.dc-drop .dc-droprow [data-dcnames]'), paste: !!document.querySelector('.dc-drop .dc-droprow [data-dcpastebtn]'), help: document.querySelectorAll('.dc-help').length }));
  check(e1.box === 1 && e1.files && e1.names && e1.paste && e1.help === 0, 'Filer before delivery: one box to drop on, Choose files as the main button, the other ways under it (JP 2026-11-24) ' + JSON.stringify(e1));
  await tap('[data-dctab="over"]'); await sl(300);
  /* the files */
  await (await p.$('input[data-dcfiles]')).uploadFile(f1, f2, zf); await sl(1500);
  const fl = await p.evaluate(() => { const r = Features.list('dctl')[0], L = {}; r.lines.forEach(l => L[l.id] = l); return { n: r.files.length, m: r.files.map(f => [f.name, f.line ? L[f.line].t : '-', (f.iss || []).map(i => i[1]).join('+')].join('|')).sort(), st: r.lines.map(l => l.st).join(), tab: document.querySelector('.fdv-tabs [aria-selected="true"]').dataset.dctab, loose: document.querySelectorAll('.dc-files li.loose').length }; });
  check(fl.n === 5 && fl.m.join(';') === '234 DA Vindu sørfasade modell X fra Made-up.pdf|E|;332 DV Sprinkleranlegg.pdf|BC|;332 SE Sprinkleranlegg.pdf|A|;99999-H02-V-332-P-01 – Rørplan rev 2.pdf|K|version+nodwg;random scan 7.pdf|-|nocode'
    && fl.st === 'recv,recv,recv,missing,recv,missing' && fl.tab === 'files' && fl.loose === 1, 'files (also from a .zip, without __MACOSX) are matched by code + document code, checked by name, and their lines become Received ' + JSON.stringify(fl));
  /* link the loose one by hand to 336 */
  /* linking by hand is a small link that opens the list (JP 2026-11-24 19:12) */
  check(await p.evaluate(() => !document.querySelector('.dc-files select[data-dcflink]') && !!document.querySelector('.dc-files [data-dclinkopen]')), 'a file outside the plan shows "Link to a line", not a big box');
  await p.evaluate(() => document.querySelector('.dc-files [data-dclinkopen]').click()); await sl(300);
  await p.evaluate(() => { const r = Features.list('dctl')[0], s = document.querySelector('select[data-dcflink]'); s.value = r.lines[3].id; s.dispatchEvent(new Event('change', { bubbles: true })); }); await sl(400);
  check(await p.evaluate(() => { const r = Features.list('dctl')[0]; return r.lines[3].st === 'recv' && r.lines[3].files.length === 1 && r.files.every(f => f.line); }), 'a file that wasn\'t matched can be linked to a line by hand');
  /* statuses and a comment */
  await tap('[data-dctab="docs"]'); await sl(300);
  const ids = await p.evaluate(() => Features.list('dctl')[0].lines.map(l => l.id));
  await p.evaluate(id => document.querySelector('[data-dcline="' + id + '"]').click(), ids[0]); await sl(250);
  await p.evaluate(id => document.querySelector('[data-dcst="' + id + ':ok"]').click(), ids[0]); await sl(250);
  await p.evaluate(id => document.querySelector('[data-dcline="' + id + '"]').click(), ids[2]); await sl(250);
  await p.evaluate(id => { document.querySelector('[data-dcst="' + id + ':rej"]').click(); }, ids[2]); await sl(250);
  await p.evaluate(id => { const t = document.querySelector('textarea[data-dccmt="' + id + '"]'); t.focus(); t.value = 'Made-up: version number in the name'; t.blur(); }, ids[2]); await sl(600);
  const sts = await p.evaluate(() => { const r = Features.list('dctl')[0]; return { st: r.lines.map(l => l.st).join(), cmt: r.lines[2].cmt, wide: [...document.querySelectorAll('#wkDocCtl *')].filter(e => !e.closest('.dc-chips') && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className).slice(0, 4) }; });
  check(sts.st === 'ok,recv,rej,recv,recv,missing' && /version number/.test(sts.cmt), 'a line gets a status and a comment ' + JSON.stringify(sts));
  check(!sts.wide.length, 'nothing is wider than the phone ' + JSON.stringify(sts.wide));
  /* filters */
  await tap('[data-dcfilt="missing"]'); await sl(250);
  check((await p.evaluate(() => document.querySelectorAll('.dc-line').length)) === 1, 'the Missing filter shows only the missing line');
  /* overview */
  await tap('[data-dctab="over"]'); await sl(300);
  const ov = await p.evaluate(() => ({ grp: [...document.querySelectorAll('.dc-grp .dc-gn')].map(e => e.textContent.trim()), fire: (document.querySelector('.dc-note') || {}).textContent || '', bar: document.querySelectorAll('.dc-bar i').length }));
  check(ov.grp.length === 2 && /^2/.test(ov.grp[0]) && /^3/.test(ov.grp[1]) && /Fire book: 1 of 4/.test(ov.fire) && ov.bar > 2, 'the overview shows each NS 3451 group with a bar and the fire book ' + JSON.stringify(ov));
  /* report + PDF */
  await tap('[data-dxrap]'); await sl(300);
  const rp = await p.evaluate(() => { const d = document.querySelector('#wkDocCtl .rp-doc'); return { h2: [...d.querySelectorAll('h2')].map(h => h.textContent).join('|'), t: d.textContent }; });
  check(rp.h2 === '1 Summary|2 Missing documents|3 Not approved and comments|4 File names' && /235/.test(rp.t) && /Made-up: version number/.test(rp.t) && /random scan 7\.pdf/.test(rp.t), 'the report: summary, missing, not approved with the comment, and the file-name problems ' + JSON.stringify(rp.h2));
  const pdf = await p.evaluate(async () => { const r = Features.list('dctl')[0], f = await window.FdvPdf.html(document.querySelector('#wkDocCtl .rp-doc').innerHTML, 'Made-up foot', 'x.pdf'); const t = new TextDecoder().decode(new Uint8Array(await f.slice(0, 8).arrayBuffer())); return { pdf: t.slice(0, 5), pages: f._pages }; });
  check(pdf.pdf === '%PDF-' && pdf.pages >= 1, 'the report becomes a PDF on the device ' + JSON.stringify(pdf));
  /* the handover package (2026-11-20): approved lines with a file → folders per code, the report, the plan, a contents list */
  await p.evaluate(() => { const r = Features.list('dctl')[0], l = r.lines.find(x => (x.files || []).length); const t = Features.tools(); t.dctl.find(x => x.id === r.id).lines.find(x => x.id === l.id).st = 'ok'; Features.saveTools(t); });
  await sl(600);
  const hz = await p.evaluate(async () => {
    let got = null; const old = FdvPdf.share; FdvPdf.share = f => { got = f; };
    document.querySelector('[data-dchand]').click();
    for (let i = 0; i < 60 && !got; i++) await new Promise(r => setTimeout(r, 250));
    FdvPdf.share = old; if (!got) return null;
    const u = new Uint8Array(await got.arrayBuffer()), names = []; let i = 0;
    while (i < u.length - 46) { if (u[i] === 0x50 && u[i + 1] === 0x4b && u[i + 2] === 1 && u[i + 3] === 2) { const n = u[i + 28] | (u[i + 29] << 8); names.push(new TextDecoder().decode(u.slice(i + 46, i + 46 + n))); i += 46 + n; } else i++; }
    return { name: got.name, names };
  });
  check(hz && /\.zip$/.test(hz.name) && hz.names.some(n => /^Contents\.txt$/.test(n)) && hz.names.some(n => /^\d{3}[^/]*\/.+/.test(n)) && hz.names.some(n => /\.pdf$/.test(n) && /^Report/.test(n)) && hz.names.some(n => /^Document plan.*\.xlsx$/.test(n)), 'the handover package: contents, a folder per code with the approved file, the report and the plan ' + JSON.stringify(hz));
  /* Excel with colours opens the file to see and edit (JP 21:47): sheet tabs, the colours, systems with no document type in grey, any cell changed, kept and downloaded */
  await p.evaluate(() => { const t = document.querySelector('[data-dcrtab="plan"]'); if (t) t.click(); }); await sl(300);   /* the coloured plan is on the report's Document plan tab (JP 2026-11-24) */
  await tap('[data-dcxcol]');
  check(await until(() => !!document.querySelector('.xv .xv-t td')), 'the coloured plan opens in the viewer');
  check(await p.evaluate(() => { const t = document.querySelector('.xv .xv-t'), th = t.querySelector('tbody th'); return getComputedStyle(t).borderCollapse === 'separate' && getComputedStyle(th).position === 'sticky'; }), 'the viewer table keeps its borders on the sticky row numbers (no text peeking past them when scrolled sideways)');
  const zm = await p.evaluate(async () => { const t = document.querySelector('.xv .xv-t'), w0 = t.getBoundingClientRect().width; document.querySelector('.xv [data-xv=zin]').click(); await new Promise(r => setTimeout(r, 80)); const w1 = t.getBoundingClientRect().width, lab = document.querySelector('.xv .xv-zv').textContent; document.querySelector('.xv [data-xv=z100]').click(); return { grew: w1 > w0 * 1.05, lab }; });
  check(zm.grew && /110 %/.test(zm.lab), 'the sheet zooms by itself, not the page (JP 2026-11-18 07:21) ' + JSON.stringify(zm));
  /* JP 2026-12-02 22:22: zoomed in, the text grew inside columns that stayed narrow (CSS zoom in Safari) – columns, letters and rows now grow together, and Fit the width puts the whole sheet across */
  const zc = await p.evaluate(async () => { const td = document.querySelector('.xv .xv-t td'), w0 = td.getBoundingClientRect().width, f0 = parseFloat(getComputedStyle(td).fontSize);
    for (let i = 0; i < 3; i++) document.querySelector('.xv [data-xv=zin]').click(); await new Promise(r => setTimeout(r, 80));
    const w1 = td.getBoundingClientRect().width, f1 = parseFloat(getComputedStyle(td).fontSize), z = parseInt(document.querySelector('.xv .xv-zv').textContent, 10) / 100, css = getComputedStyle(document.querySelector('.xv .xv-t')).zoom;
    document.querySelector('.xv [data-xv=zfit]').click(); await new Promise(r => setTimeout(r, 80));
    const g = document.querySelector('.xv .xv-grid'), t = document.querySelector('.xv .xv-t'), fits = t.getBoundingClientRect().width <= g.clientWidth + 2 || /50 %/.test(document.querySelector('.xv .xv-zv').textContent);
    document.querySelector('.xv [data-xv=z100]').click();
    return { col: +(w1 / w0).toFixed(2), font: +(f1 / f0).toFixed(2), z, css, fits }; });
  check(Math.abs(zc.col - zc.z) < .08 && Math.abs(zc.font - zc.z) < .08 && (!zc.css || zc.css === '1' || zc.css === 'normal') && zc.fits, 'zooming grows the columns with the letters (no CSS zoom), and Fit the width fits ' + JSON.stringify(zc));
  check(await p.evaluate(() => { if (innerWidth < 760) return true; const r = document.querySelector('.xv').getBoundingClientRect(), m = document.querySelector('.mbar'), side = document.documentElement.classList.contains('side-nav') && m; return r.top >= 10 && r.right <= innerWidth - 10 && (!side || r.left >= m.getBoundingClientRect().right); }), 'the plan check is a popup beside the menu, not over the whole page (JP 2026-11-18 07:08)');
  const xv = await p.evaluate(() => {
    const tabs = [...document.querySelectorAll('.xv-tabs button')].map(b => b.textContent + (b.getAttribute('aria-selected') === 'true' ? '*' : '')).join('|');
    const bg = ref => getComputedStyle(document.querySelector('[data-xvr="' + ref + '"]')).backgroundColor, tx = ref => (document.querySelector('[data-xvr="' + ref + '"]') || {}).textContent;
    return { tabs, b5: bg('B5'), b3: bg('B3'), i3: tx('I3'), i5: tx('I5'), wide: document.querySelector('.xv').scrollWidth <= innerWidth + 1 };
  });
  check(xv.tabs === 'Generelt|3 - VVS*|2 - Bygning' && xv.b5 === 'rgb(199, 253, 233)' && xv.b3 === 'rgb(232, 223, 214)' && xv.i3 === 'No document type chosen' && /^Approved/.test(xv.i5) && xv.wide,
    'the viewer: the plan\'s sheets, approved green, a system with no document type grey with a note, nothing wider than the phone ' + JSON.stringify(xv));
  await p.click('[data-xvr="H5"]'); await p.evaluate(() => { const t = document.querySelector('.xv-in'); t.value = 'Made-up edit ÆØÅ'; t.dispatchEvent(new Event('input', { bubbles: true })); }); await sl(700);
  check(/1 change of your own/.test(await p.$eval('.xv-foot', e => e.textContent)) && (await p.$eval('[data-xvr="H5"]', e => e.textContent)) === 'Made-up edit ÆØÅ', 'a cell is changed by typing in the bar');
  /* a status colour on a line's row sets the line's status (JP 23:46) – green, then yellow again */
  const fs8 = await p.evaluate(async () => { const S = ms => new Promise(r => setTimeout(r, ms)), c = r => document.querySelector('[data-xvr="' + r + '"]');
    c('B8').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }));
    document.querySelector('[data-xv="fill"]').click(); document.querySelector('[data-xvfill="#C7FDE9"]').click(); await S(400); const a = Features.list('dctl')[0].lines[3].st, said = document.querySelector('.xv-foot').textContent;
    document.querySelector('[data-xv="fill"]').click(); document.querySelector('[data-xvfill="#FFE7BC"]').click(); await S(400); return { a, said, b: Features.list('dctl')[0].lines[3].st }; });
  check(fs8.a === 'ok' && /1 line is now: Approved/.test(fs8.said) && fs8.b === 'recv', 'a status colour on a row sets that line\'s status ' + JSON.stringify(fs8));
  const dl = await p.evaluate(async () => {
    let got = null; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) got = this; };
    const cs = navigator.canShare, sh = navigator.share; navigator.canShare = () => true; navigator.share = () => Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' }));
    document.querySelector('[data-xv="dl"]').click();
    for (let i = 0; i < 60 && !got; i++) await new Promise(r => setTimeout(r, 100));
    navigator.canShare = cs; navigator.share = sh; HTMLAnchorElement.prototype.click = oc;
    if (!got) return null; const sh2 = await DocCtl.readBook(await (await fetch(got.href)).arrayBuffer()), v = sh2.find(x => x.name === '3 - VVS');
    return { name: got.download, h5: v.rows[4][7], i5: v.rows[4][8] };
  });
  check(dl && /\.xlsx$/.test(dl.name) && dl.h5 === 'Made-up edit ÆØÅ' && /^Approved/.test(dl.i5), 'Download: the coloured file with your change in it (saved when the browser won\'t share) ' + JSON.stringify(dl));
  await p.click('[data-xv="close"]'); await sl(300);
  const kept = await p.evaluate(async () => { const f = await DocCtl.planXlsx(Features.list('dctl')[0]); const v = (await DocCtl.readBook(await f.arrayBuffer())).find(x => x.name === '3 - VVS'); return { closed: !document.querySelector('.xv'), h5: v.rows[4][7] }; });
  check(kept.closed && kept.h5 === 'Made-up edit ÆØÅ', 'your change is kept on this device and goes into the next file too');
  /* importing the plan again keeps the statuses */
  await tap('[data-dxmot]'); await sl(300); await tap('[data-dctab="over"]'); await sl(300);
  await (await p.$('input[data-dcplan]')).uploadFile(planF); await sl(1200);
  check((await p.evaluate(() => Features.list('dctl')[0].lines.map(l => l.st).join())) === 'ok,recv,rej,recv,recv,missing', 'importing the plan again keeps the statuses');
  /* Send to Team (work.jplundberg.com): a file with the plan and statuses, never the files themselves */
  const sent = await p.evaluate(async () => {
    let got = null; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { got = this; };
    document.querySelector('[data-dcteam]').click(); HTMLAnchorElement.prototype.click = oc;
    if (!got) return null; const j = JSON.parse(await (await fetch(got.href)).text());
    return { name: got.download, team: j.team, lines: j.p.lines.length, files: 'files' in j.p, lineFiles: j.p.lines.some(l => 'files' in l), st: j.p.lines.map(l => l.st).join() };
  });
  check(sent && sent.team === 'dctl' && sent.lines === 6 && !sent.files && !sent.lineFiles && sent.st === 'ok,recv,rej,recv,recv,missing' && /\.json$/.test(sent.name), 'Send to Team makes a file with the plan and the statuses, without the files ' + JSON.stringify(sent));
  /* Excel with colours (JP 20:14): your own plan back with each line's row coloured by status and a Check column; a new workbook when the original isn't on this device */
  const xc = await p.evaluate(async () => {
    const pr = Features.list('dctl')[0], f = await DocCtl.planXlsx(pr), buf = await f.arrayBuffer();
    const sh = await DocCtl.readBook(buf), vvs = sh.find(x => x.name === '3 - VVS'), byg = sh.find(x => x.name === '2 - Bygning');
    /* the colours: read the raw sheet and styles back */
    const z = new Uint8Array(buf), txt = new TextDecoder().decode(z);
    const pr2 = Object.assign({}, pr, { planSheets: undefined }), f2 = await DocCtl.planXlsx(pr2), sh2 = await DocCtl.readBook(await f2.arrayBuffer());
    return { own: f._own, name: f.name, sheets: sh.map(x => x.name).join('|'), head: vvs.rows[1][8], c332: vvs.rows[4][8], c234: byg.rows[2][8], code: vvs.rows[4][1], kept: vvs.rows[4][6],
      reread: DocCtl.parsePlan(sh).lines.length, fresh: f2._own, freshRows: sh2[0].rows.length, freshHead: sh2[0].rows[2].join('|') };
  });
  check(xc.own && /\.xlsx$/.test(xc.name) && xc.sheets === 'Generelt|3 - VVS|2 - Bygning' && xc.head === 'Check' && /^Approved/.test(xc.c332) && /^Not approved – send back: /.test(xc.c234 || '') === false && xc.code === '332.101' && xc.kept === '332 SE Sprinkleranlegg' && xc.reread === 6,
    'Excel with colours: the same file and sheets back, a Check column with each line\'s status, the cells kept, and it still reads as a plan ' + JSON.stringify(xc));
  check(xc.fresh === false && xc.freshRows === 9 && /Code\|System\|Document type\|Planned name\|Check/.test(xc.freshHead), 'without the original on this device: a new workbook with the lines and the check');
  const xfill = await p.evaluate(async () => {
    const pr = Features.list('dctl')[0], buf = new Uint8Array(await (await DocCtl.planXlsx(pr)).arrayBuffer());
    const unz = async name => { const t = new TextDecoder('latin1').decode(buf); let i = t.indexOf(name); while (i > 0 && !(buf[i - 30] === 0x50 && buf[i - 29] === 0x4b && buf[i - 28] === 3)) i = t.indexOf(name, i + 1); const o = i - 30, dv = new DataView(buf.buffer), m = dv.getUint16(o + 8, true), cs = dv.getUint32(o + 18, true), d = buf.subarray(o + 30 + dv.getUint16(o + 26, true), o + 30 + dv.getUint16(o + 26, true) + cs); return new TextDecoder().decode(m ? new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : d); };
    const st = await unz('xl/styles.xml'), s2 = await unz('xl/worksheets/sheet2.xml');
    const fills = [...st.matchAll(/rgb="(FF[0-9A-F]{6})"/g)].map(m => m[1]), xfs = [...st.matchAll(/<xf [^>]*fillId="(\d+)"/g)].map(m => +m[1]);
    const sOf = ref => +((s2.match(new RegExp('<c r="' + ref + '"[^>]*s="(\\d+)"')) || [])[1]);
    return { fills: fills.join(), green: xfs[sOf('B5')], red: xfs[sOf('B8')], hdrCount: /<cellXfs count="(\d+)"/.exec(st)[1], n: xfs.length };
  });
  check(/FFC7FDE9/.test(xfill.fills) && /FFFFDFDC/.test(xfill.fills) && xfill.green !== xfill.red && xfill.green >= 2 && +xfill.hdrCount === xfill.n, 'the rows get fills (approved green, others their colour) and the style list stays consistent ' + JSON.stringify(xfill));
  /* names from the FDV system instead of files (2026-11-14): pasted, matched and checked the same way */
  check(JSON.stringify(await p.evaluate(() => DocCtl.namesText('Documents\n1. 336 DA Skumanlegg Made-up\n336 DA Skumanlegg Made-up\nnot a name\n235\tDV Kledning\n235 DV Kledning Made-up.pdf'))) === JSON.stringify(['336 DA Skumanlegg Made-up', '235 DV Kledning Made-up.pdf']), 'a pasted list keeps the document names (numbering and doubles removed)');
  await tap('[data-dctab="files"]'); await sl(300);
  await tap('[data-dcpastebtn]'); await sl(200);
  await p.evaluate(() => { const f = document.querySelector('form[data-dcpaste]'); f.t.value = '235 DV Kledning Made-up\n999 Unknown thing'; f.requestSubmit(); }); await sl(800);
  const nmz = await p.evaluate(() => { const r = Features.list('dctl')[0]; return { st: r.lines[5].st, nf: r.files.filter(f => f.nf).map(f => f.name + '|' + (f.line ? 'in' : 'out')).join(), shown: document.querySelectorAll('.dc-nf').length }; });
  check(nmz.st === 'recv' && nmz.nf === '235 DV Kledning Made-up|in,999 Unknown thing|out' && nmz.shown === 2, 'pasted names are matched to the plan (235 becomes Received) and shown as "In the FDV system" ' + JSON.stringify(nmz));
  /* quick check: buttons on each line, a second tap undoes */
  await tap('[data-dctab="docs"]'); await sl(300);
  await tap('[data-dcfilt="all"]'); await sl(200);
  await p.evaluate(() => { const c = document.querySelector('[data-dcquick]'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }); await sl(300);
  const lid = await p.evaluate(() => Features.list('dctl')[0].lines[5].id);
  const qk = await p.evaluate(async id => { const w = ms => new Promise(r => setTimeout(r, ms)), n = document.querySelectorAll('.dc-qk').length;
    document.querySelector('.dc-qk [data-dcst="' + id + ':ok"]').click(); await w(300); const a = Features.list('dctl')[0].lines[5].st;
    document.querySelector('.dc-qk [data-dcst="' + id + ':ok"]').click(); await w(300); const b = Features.list('dctl')[0].lines[5].st;
    const wide = [...document.querySelectorAll('.dc-qk *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).length; return { n, a, b, wide }; }, lid);
  check(qk.n === 6 && qk.a === 'ok' && qk.b === 'recv' && !qk.wide, 'Quick check puts Approved / Not approved / Not relevant on every line; tapping again undoes it ' + JSON.stringify(qk));
  await p.evaluate(() => { const c = document.querySelector('[data-dcquick]'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); }); await sl(200);
  /* Document requirements (2026-11-14): at the start – a project type ticks its systems from the client's checklist, one line per NS 3456 type
     (B and C together), the examples as hints; shared as PDF / Excel (a document plan that reads back), and "Start document control" copies it */
  await tap('[data-dcback]'); await sl(500);
  await tap('[data-drnew]'); await sl(200);
  /* number on the left, name on the right – building, then property (JP 2026-11-24 09:11) */
  check(await p.evaluate(() => [...document.querySelectorAll('form[data-drform] .dc-site input')].map(i => i.name).join(',')) === 'bid,bname,pid,pname', 'the building and property fields go number | name, number | name');
  await p.evaluate(() => { const f = document.querySelector('form[data-drform]'); f.name.value = 'Made-up bathroom'; f.no.value = 'P-9'; f.bid.value = '99901'; f.bname.value = 'Made-up block A'; f.pname.value = 'Made-up estate'; f.pid.value = '1/2'; f.requestSubmit(); }); await sl(500);
  check(await p.evaluate(() => document.body.classList.contains('dr-full') && /^#dr=/.test(location.hash) && !!document.querySelector('.dc-pick')), 'new requirements open on their own page (#dr=…) with the system picker');
  const df = await p.evaluate(() => DocCtl.linesFor(['211', '330', '442']).map(l => l.code + ' ' + l.t + ' ' + (l.hint ? 1 : 0)).join());
  const one = await p.evaluate(() => ({ chip: !!document.querySelector('[data-dcptype="one"]'), grp: !!document.querySelector('li[data-dcpc="163"]'), lines: DocCtl.linesFor(['115', '163']).map(l => l.code + ' ' + l.t + ' ' + l.sys).join() }));
  check(one.chip && one.grp && one.lines === '115  Warranty documents (by law or agreed),163 K As-built drawings', 'NS 3456\'s 1 series (general documents) can be picked, with its own type chip (12:09) ' + JSON.stringify(one));
  check(df === '211 A 1,211 E 1,211 K 1,330 H 1,330 K 1,442 A 1,442 C 1,442 D 1,442 E 1,442 G 1,442 K 1', 'without a checklist each system still gets its suggested document types with a description (11:15) ' + df);
  await (await p.$('input[data-dcreq]')).uploadFile(reqF); await sl(1000);
  const rq = await p.evaluate(() => { const r = Features.tools().dcreq; return { n: Object.keys(r.codes).join(), t332: r.codes['332'].t, ex: r.codes['332'].ex, chips: document.querySelectorAll('[data-dcptype]').length }; });
  check(rq.n === '330,331,332' && rq.t332 === 'ABC' && rq.ex.A === 'Made-up coverage and marking' && rq.chips >= 30, 'the checklist is read: codes, their NS 3456 types and the examples ("skal ikke benyttes" left out); the project types are offered ' + JSON.stringify(rq));
  /* 4-digit codes from your own NS 3451 list show under their 3-digit code and take its types (11:49) */
  await p.evaluate(() => { const t = Features.tools(); t.fdvcodes = [{ c: '3321', n: 'Made-up sprinkler central' }]; Features.saveTools(t); }); await sl(700);
  const k4 = await p.evaluate(() => ({ nested: !!document.querySelector('li[data-dcpc="332"] .dc-k4 [data-dctick="3321"]'), lines: DocCtl.linesFor(['3321']).map(l => l.code + ' ' + l.t + ' ' + l.sys).join() }));
  check(k4.nested && k4.lines === '3321 A Made-up sprinkler central,3321 BC Made-up sprinkler central', 'a 4-digit code shows under its 3-digit code and gets its document types ' + JSON.stringify(k4));
  await p.evaluate(() => { const t = Features.tools(); t.fdvcodes = []; Features.saveTools(t); }); await sl(700);
  await tap('.dc-ptg [data-dcptype="sprinkler"]'); await sl(300);
  await p.evaluate(() => document.querySelectorAll('[data-dcxtick]').forEach(c => { c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); })); await sl(100);   /* the type's specific documents are tested below */
  const pk = await p.evaluate(() => ({ ticked: [...document.querySelectorAll('[data-dctick]:checked')].map(c => c.dataset.dctick).join(), count: document.querySelector('[data-dcpcount]').textContent }));
  check(pk.ticked === '330,331,332' && /3 systems · 5 documents/.test(pk.count), 'the Sprinkler type ticks its systems ' + JSON.stringify(pk));
  await p.evaluate(() => { const c = document.querySelector('[data-dctick="331"]'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); }); await sl(100);
  await p.evaluate(() => { const f = document.querySelector('form[data-dctsave]'); f.n.value = 'Made-up type'; f.requestSubmit(); }); await sl(300);
  await tap('[data-dcmake="req"]'); await sl(500);
  const kr = await p.evaluate(() => { const r = Features.list('dckrav')[0]; return { lines: r.lines.map(l => l.code + ' ' + l.t).join(), hint: r.lines.filter(l => l.code === '332' && l.t === 'BC')[0].hint, type: r.type, types: Features.tools().dctypes.map(t => t.name + ':' + t.codes.join(' ')).join(), shown: document.querySelectorAll('.dr-line').length, sys: document.querySelectorAll('.dr-sys').length, hints: document.querySelectorAll('.dr-hint').length,
    wide: [...document.querySelectorAll('#wkDocReq *')].filter(e => !e.closest('.dc-chips') && e.getBoundingClientRect().right > innerWidth + 1).length }; });
  check(kr.lines === '330 G,330 H,332 A,332 BC' && /^B: Made-up routines\nC: Maintenance instructions/.test(kr.hint) && kr.type === 'Sprinkler' && kr.types === 'Made-up type:330 332' && kr.shown === 4 && kr.hints === 4 && kr.sys === 2 && !kr.wide, 'Make the list: one line per type (B and C together), the example as the hint, the ticks saved as your own type ' + JSON.stringify(kr));
  /* a line added later sorts into its place, and the description has no letters (12:35) */
  await p.evaluate(() => document.querySelector('#wkDocReq [data-drpen]').click()); await sl(300);   /* the list is changed with the pen on (JP 15:03) */
  await p.evaluate(() => { const f = document.querySelector('#wkDocReq form[data-dcaddl]'); f.code.value = '330'; f.t.value = 'A'; f.requestSubmit(); }); await sl(400);
  const ord = await p.evaluate(() => ({ codes: [...document.querySelectorAll('.dr-sys .dr-sh .dc-code')].map(e => e.textContent).join(), first: [...document.querySelectorAll('.dr-sys')][0].querySelectorAll('.dr-line b')[0].textContent, hint: [...document.querySelectorAll('.dr-hint')].map(e => e.textContent).find(t => /routines/.test(t)) }));
  check(ord.codes === '330,332' && /^Compliance/.test(ord.first) && /^Operation: Made-up routines/.test(ord.hint), 'a line added later sorts into its code and type order; Drift/Vedlikehold descriptions are named, not lettered ' + JSON.stringify(ord));
  await p.evaluate(() => { const r = Features.list('dckrav')[0], l = r.lines.filter(x => x.code === '330' && x.t === 'A')[0]; document.querySelector('[data-drldel="' + l.id + '"]').click(); }); await sl(400);
  await p.evaluate(() => { const y = document.querySelector('.ask-ov .ask-ok'); if (y) y.click(); }); await sl(500);   /* deletes are asked first (JP 2026-11-24 21:56) */
  /* the Excel reads back as a document plan */
  await p.evaluate(() => document.querySelector('#wkDocReq [data-drsend]').click()); await sl(300);   /* PDF and Excel are in the Send sheet (JP 14:52) */
  const back = await p.evaluate(async () => { let got = null; const old = FdvPdf.share; FdvPdf.share = f => { got = f; }; document.querySelector('[data-drxlsx]').click(); FdvPdf.share = old; if (!got) return null;
    const sh = await DocCtl.readBook(await got.arrayBuffer()); const res = DocCtl.parsePlan(sh); return { name: got.name, lines: res.lines.map(l => l.code + ' ' + l.t).join() }; });
  check(back && /P-9 Dokumentkrav Made-up bathroom\.xlsx$/.test(back.name) && back.lines === '330 G,330 H,332 A,332 BC', 'the Excel for the contractor is a document plan that Document control reads back ' + JSON.stringify(back));
  const kpdf = await p.evaluate(async () => { const b = document.querySelector('[data-drpdf]'); b.click(); for (let i = 0; i < 60 && !b._pdf; i++) await new Promise(r => setTimeout(r, 200)); return b._pdf ? b._pdf._pages : 0; });
  check(kpdf >= 1, 'the requirements become a PDF ' + kpdf);
  /* the PDF is shown first – its pages, Share/Save/Close – nothing is shared or saved by itself (JP 2026-11-16) */
  const pv = await p.evaluate(() => { const v = document.getElementById('ppView'); return v ? { imgs: v.querySelectorAll('img').length, save: !!v.querySelector('[data-ppsave]'), close: !!v.querySelector('[data-ppclose]') } : null; });
  check(pv && pv.imgs === kpdf && pv.save && pv.close, 'the PDF opens in a viewer with its pages and Save / Close ' + JSON.stringify(pv));
  await p.evaluate(() => document.querySelector('#ppView [data-ppclose]').click()); await sl(200);
  check(await p.evaluate(() => !document.getElementById('ppView')), 'Close shuts the viewer');
  await p.evaluate(() => document.querySelector('[data-drpdf]').click()); await sl(300);
  check(await p.evaluate(() => !!document.getElementById('ppView')), 'tapping the button again shows it again');
  await p.evaluate(() => document.querySelector('#ppView [data-ppclose]').click()); await sl(200);
  /* specific documents for a kind of project (13:05): the Facade type adds the completion certificate and more, on top of the NS 3456 types */
  await tap('[data-drpick]'); await sl(300);
  await tap('.dc-ptg [data-dcptype="facade"]'); await sl(300);
  const xs = await p.evaluate(() => ({ list: [...document.querySelectorAll('[data-dcxtick]')].map(c => c.closest('li').textContent.trim()), pressed: document.querySelector('.dc-ptg [data-dcptype="facade"]').getAttribute('aria-pressed') }));
  check(xs.pressed === 'true' && xs.list.some(t => /^124 Completion certificate/.test(t)) && xs.list.some(t => /^155 Environmental survey/.test(t)), 'the Facade type lists its specific documents (completion certificate, environmental survey …) ' + JSON.stringify(xs.list.slice(0, 4)));
  await p.evaluate(() => { const c = [...document.querySelectorAll('[data-dcxtick]')].find(x => /^155/.test(x.closest('li').textContent.trim())); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); }); await sl(100);
  await tap('[data-dcmake="req"]'); await sl(500);
  const sp = await p.evaluate(() => { const r = Features.list('dckrav')[0]; return { names: r.lines.filter(l => l.spec).map(l => l.code + ' ' + l.name).join('|'), shown: [...document.querySelectorAll('.dr-line b')].some(b => /Completion certificate/.test(b.textContent)) }; });
  check(/124 Completion certificate \/ temporary use permit/.test(sp.names) && !/155/.test(sp.names) && sp.shown, 'the specific documents are added as named lines (an unticked one is left out) ' + sp.names);
  /* Reset the list (15:18): empties it and opens the picker; Undo brings it back */
  const before = await p.evaluate(() => Features.list('dckrav')[0].lines.length);
  await tap('[data-drreset]'); await sl(400);
  const rs = await p.evaluate(() => ({ n: Features.list('dckrav')[0].lines.length, name: Features.list('dckrav')[0].name, pick: !!document.querySelector('#wkDocReq .dc-pick') }));
  await p.evaluate(() => { const u = document.querySelector('[data-undo]'); if (u) u.click(); }); await sl(500);
  const back2 = await p.evaluate(() => Features.list('dckrav')[0].lines.length);
  check(rs.n === 0 && rs.name === 'Made-up bathroom' && rs.pick && back2 === before, 'Reset empties the list (the project stays) and opens the picker; Undo brings it back ' + JSON.stringify({ rs, before, back2 }));
  /* Start document control: a project in Document control with the same lines, all missing */
  /* the requirements list can go to Team too */
  const sentR = await p.evaluate(async () => {
    let got = null; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { got = this; };
    const btn = document.querySelector('[data-dcteam^="r:"]'); if (btn) btn.click(); HTMLAnchorElement.prototype.click = oc;
    if (!got) return null; const j = JSON.parse(await (await fetch(got.href)).text()); return { team: j.team, lines: j.p.lines.length };
  });
  check(sentR && sentR.team === 'dckrav' && sentR.lines > 0, 'Send to Team on document requirements makes a requirements file ' + JSON.stringify(sentR));
  await tap('[data-drstart]'); await sl(700);
  const st0 = await p.evaluate(() => { const r = Features.list('dctl').filter(x => x.name === 'Made-up bathroom')[0]; return { lines: r && r.lines.filter(l => !l.spec && /^33/.test(l.code)).map(l => l.code + ' ' + l.t + ' ' + l.st).join(), full: document.body.classList.contains('dc-full'), dr: document.body.classList.contains('dr-full'), tab: (document.querySelector('#wkDocCtl .fdv-tabs [aria-selected="true"]') || {}).textContent }; });
  const site = await p.evaluate(() => { const r = Features.list('dctl').filter(x => x.name === 'Made-up bathroom')[0]; return [r.no, r.bid, r.bname, r.pname, r.pid].join('|'); });
  check(site === 'P-9|99901|Made-up block A|Made-up estate|1/2', 'the project number, building and property go with it into Document control ' + site);
  await p.goBack(); await sl(700);
  const bk = await p.evaluate(() => ({ dr: document.body.classList.contains('dr-full'), tab: PageTabs.current() }));
  await tap('[data-drstart]'); await sl(700);
  const n2 = await p.evaluate(() => Features.list('dctl').filter(x => x.name === 'Made-up bathroom').length);
  check(bk.dr && bk.tab === 'doc' && n2 === 1, 'Back returns to the requirements; starting again opens the same control project, not a second one (13:05) ' + JSON.stringify({ bk, n2 }));
  check(st0.lines === '330 G missing,330 H missing,332 A missing,332 BC missing' && st0.full && !st0.dr && /Documents/.test(st0.tab), 'Start document control copies the list into a control project and opens it ' + JSON.stringify(st0));
  /* a line by hand, and removing one */
  /* adding a line by hand opens from a small link (JP 2026-11-23) */
  check(await p.evaluate(() => !document.querySelector('form[data-dcaddl]') && !!document.querySelector('[data-dcaddopen]')), 'Add a line is a small link until you tap it');
  await p.evaluate(() => document.querySelector('[data-dcaddopen]').click()); await sl(250);
  await p.evaluate(() => { const f = document.querySelector('form[data-dcaddl]'); f.code.value = '274'; f.t.value = 'A'; f.name.value = 'Made-up membrane declaration'; f.requestSubmit(); }); await sl(400);
  const id0 = await p.evaluate(() => Features.list('dctl').filter(x => x.name === 'Made-up bathroom')[0].lines[0].id);
  await tap('[data-dcline="' + id0 + '"]'); await sl(250);
  const hintShown = await p.evaluate(() => (document.querySelector('.dc-hint') || {}).textContent || '');
  await tap('[data-dcldel="' + id0 + '"]'); await sl(400);
  await p.evaluate(() => { const y = document.querySelector('.ask-ov .ask-ok'); if (y) y.click(); }); await sl(500);   /* deletes are asked first (JP 2026-11-24 21:56) */
  const ed = await p.evaluate(() => Features.list('dctl').filter(x => x.name === 'Made-up bathroom')[0].lines.filter(l => !l.spec).map(l => l.code + ' ' + l.t + (l.sys ? ' ' + l.sys : '')).join());
  check(/Made-up user text/.test(hintShown) && ed === '330 H Made-up fire general,332 A Made-up sprinkler,332 BC Made-up sprinkler,274 A Made-up membrane declaration', 'the hint shows on the line; a line is added by hand and one removed ' + JSON.stringify({ hintShown, ed }));
  /* back closes the project page */
  await tap('[data-dcback]'); await sl(500);
  check(await p.evaluate(() => !document.body.classList.contains('dc-full') && document.querySelectorAll('[data-dcopen]').length === 2), 'Back goes to the list of projects');
  /* drawing names after BBY's template (JP 23:13): a correct one passes, a broken one says which part is wrong */
  const tg = await p.evaluate(() => ['11624-T01-A-261-P-01-Plantegning', '11624-H04-234-P-01-Plantegning', '11624-000-A261-D-01-Detaljer', '11624-H09-Z-261-P-01-Plan', '11624-X01-A-261-P-01-Plan'].map(n => { const r = DocCtl.parseName(n + '.pdf'); return r.kind + ':' + r.issues.map(i => i[1]).join('+') + ':' + (r.why || ''); }));
  check(tg[0] === 'drawing::' && /^drawing:drawing:discipline “234”/.test(tg[1]) && /^drawing:drawing:discipline “A261”/.test(tg[2]) && tg[3] === 'drawing:fag:' && /^drawing:drawing:floor “X01”/.test(tg[4]), 'drawing names: the template from Coda passes, a broken one names the wrong part, an unknown discipline letter is flagged ' + JSON.stringify(tg));
  /* BBY wants drawings as DWG and PDF, documents as PDF (JP 23:46) */
  const pr16 = await p.evaluate(() => { const pp = { files: ['11624-T01-A-261-P-01-Plan.pdf', '11624-T01-A-261-P-01-Plan.dwg', '11624-H01-A-232-F-01-Fasade.dwg', '332 DA Datablad.docx', '332 DA Datablad 2.pdf'].map((n, i) => ({ id: 'f' + i, name: n, iss: [] })) }; DocCtl.pairs(pp); return pp.files.map(f => f.iss.map(x => x[1]).join('+')).join(','); });
  check(pr16 === ',,nopdf,notpdf,', 'a drawing needs both DWG and PDF; a document that isn\'t a PDF is flagged ' + pr16);
  /* reminders before a document deadline (JP 23:46): a week before and on the day, while documents are open */
  const nt = await p.evaluate(() => { const at = n => { const t = Features.tools(), d = new Date(); d.setDate(d.getDate() + n); t.dctl[0].due = d.toISOString().slice(0, 10); Features.saveTools(t); return (window.Notify ? Notify.plan() : []).filter(x => /^dc:/.test(x.id)).map(x => x.id.replace(/^dc:[^:]+/, 'dc') + '|' + x.url.replace(/=.*/, '=')).join(','); };
    const r = { ten: at(10), three: at(3) }; const t = Features.tools(); delete t.dctl[0].due; Features.saveTools(t); return r; });
  check(nt.ten === 'dc:7|/cmd/work/#dc=' && nt.three === 'dc:0|/cmd/work/#dc=', 'a document deadline gives a reminder a week before and on the day (planned a week ahead) ' + JSON.stringify(nt));
  /* /cmd's search hands a search over to Team (cmd never reads Team's data) */
  const srt = await p.evaluate(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })); await new Promise(r => setTimeout(r, 200)); const i = document.getElementById('srIn'); i.value = 'made-up meeting'; i.dispatchEvent(new Event('input', { bubbles: true }));
    const a = [...document.querySelectorAll('#srRes .sr-item')].find(x => /Search Team for/.test(x.textContent)); const out = a ? a.getAttribute('href') : ''; document.querySelector('[data-srclose]').click(); return out; });
  check(srt === 'https://work.jplundberg.com/#search=made-up%20meeting', 'search offers "Search Team for …", which opens Team\'s own search ' + srt);
  /* checklists per client (JP 23:46): a second client's checklist, picked for Check a plan and per project */
  const rq2 = await p.evaluate(() => { const t = Features.tools(); t.dcreqs = [{ id: 'cl2', name: 'Made-up client 2', at: '2026-11-15', codes: { '333': { n: 'Made-up', t: 'E' } } }]; Features.saveTools(t); return true; });
  await sl(500);
  const rq2b = await p.evaluate(() => { const sel = document.querySelector('#wkDocCtl [data-dcreqpick]'); return { opts: sel ? [...sel.options].map(o => o.textContent).join('|') : '' }; });
  check(rq2 && rq2b.opts === 'Made-up checklist.xlsx|Made-up client 2', 'with two client checklists, the list offers which one to check against ' + JSON.stringify(rq2b));
  /* Check a plan (JP 22:30): no project – the plan against the checklist and the naming rules, coloured, in the editor */
  const nproj = await p.evaluate(() => Features.list('dctl').length);
  await p.evaluate(b64 => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); DocCtl.checkPlan(new File([u], 'Made-up plan B.xlsx')); }, book2.toString('base64'));
  check(await until(() => !!document.querySelector('.xv .xv-t td')), 'Check a plan opens the plan in the editor');
  const ck = await p.evaluate(() => { const tx = r => (document.querySelector('[data-xvr="' + r + '"]') || {}).textContent, bg = r => getComputedStyle(document.querySelector('[data-xvr="' + r + '"]')).backgroundColor;
    return { title: document.querySelector('.xv-title').textContent, note: document.querySelector('.xv-note').textContent, tab: (document.querySelector('.xv-tabs [aria-selected="true"]') || {}).textContent,
      r3: tx('I3'), r5: tx('I5'), r7: tx('I7'), r8: tx('I8'), r9: tx('I9'), r10: tx('I10'), bg9: bg('B9'), bg5: bg('B5'), bg7: bg('B7'), n: Features.list('dctl').length }; });
  check(/^Check: Made-up plan B\.xlsx/.test(ck.title) && /^2 to fix · 4 to look at · 2 OK · 2 with no document type/.test(ck.note) && /Checked against Made-up checklist/.test(ck.note) && ck.tab === '3 - VVS',
    'the check sums up what to fix and what it was checked against ' + JSON.stringify(ck));
  check(ck.r3 === 'No document type chosen' && ck.r5 === 'OK' && /Not in the checklist for 332: Drawing/.test(ck.r7) && /336 is not in the checklist/.test(ck.r8) && /No document type chosen · The checklist asks for: Compliance/.test(ck.r9) && /3-digit NS 3451 code/.test(ck.r10)
    && ck.bg9 === 'rgb(255, 223, 220)' && ck.bg5 === 'rgb(199, 253, 233)' && ck.bg7 === 'rgb(255, 231, 188)' && ck.n === nproj, 'each line says what is wrong: missing types the checklist asks for, types it doesn\'t, codes not in it, names without a code – and no project was made');
  /* send to the contractor: the checked file and a message with what to fix */
  const snd = await p.evaluate(async () => { let got = null, txt = ''; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) got = this.download; };
    const cs = navigator.canShare; navigator.canShare = () => false; const cw = navigator.clipboard.writeText; navigator.clipboard.writeText = t => { txt = t; return Promise.resolve(); };
    [...document.querySelectorAll('[data-xva]')].find(b => /Send to the contractor/.test(b.textContent)).click();
    for (let i = 0; i < 40 && !got; i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 200));
    navigator.canShare = cs; navigator.clipboard.writeText = cw; HTMLAnchorElement.prototype.click = oc; return { got, txt }; });
  check(/Made-up plan B – checked\.xlsx$/.test(snd.got || '') && /^Check of the document plan Made-up plan B\.xlsx/.test(snd.txt) && /2 to fix/.test(snd.txt) && /• 333 Sprinkler doc: /.test(snd.txt) && /Check column/.test(snd.txt), 'Send to the contractor: the checked file and a message listing what to fix ' + JSON.stringify(snd).slice(0, 300));
  /* the editor: keys, start typing, undo/redo, a range, bold, fill, clear, paste from Excel */
  const xe = await p.evaluate(async () => {
    const S = ms => new Promise(r => setTimeout(r, ms)), g = document.querySelector('.xv-grid'), key = (k, o) => document.dispatchEvent(new KeyboardEvent('keydown', Object.assign({ key: k, bubbles: true, cancelable: true }, o || {})));
    const down = (ref, o) => document.querySelector('[data-xvr="' + ref + '"]').dispatchEvent(new PointerEvent('pointerdown', Object.assign({ bubbles: true, button: 0, pointerType: 'mouse' }, o || {})));
    const tx = r => document.querySelector('[data-xvr="' + r + '"]').textContent, st = r => getComputedStyle(document.querySelector('[data-xvr="' + r + '"]'));
    const out = {};
    down('H5'); g.focus(); key('ArrowDown'); out.ref1 = document.querySelector('.xv-ref').textContent;
    key('Z'); const inp = document.querySelector('.xv-in'); inp.value = 'Zed'; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    out.h6 = tx('H6'); out.ref2 = document.querySelector('.xv-ref').textContent;
    key('z', { ctrlKey: true }); out.undone = tx('H6'); key('y', { ctrlKey: true }); out.redone = tx('H6');
    down('B5'); down('C6', { shiftKey: true }); out.range = document.querySelector('.xv-ref').textContent; out.inRange = document.querySelectorAll('.xv-t td.in').length;
    document.querySelector('[data-xv="bold"]').click(); out.bold = [st('B5').fontWeight, st('C6').fontWeight].join();
    document.querySelector('[data-xv="fill"]').click(); { const m = document.querySelector('.xv-sw'), r = m.getBoundingClientRect(), tb = document.querySelector('.xv-tools').getBoundingClientRect(); out.swVisible = !m.hidden && getComputedStyle(m).position === 'fixed' && r.width > 100 && r.top >= tb.top + 30 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }   /* fixed, below the toolbar, on screen (the toolbar scrolls, so it can't clip it) */ document.querySelector('[data-xvfill="#B3F5FF"]').click(); out.fill = st('C5').backgroundColor; out.temp = /nothing is saved here/i.test(document.querySelector('.xv-foot').textContent);
    key('Delete'); out.cleared = tx('B5') + '|' + tx('C6');
    key('z', { ctrlKey: true }); out.back = tx('B5');
    down('F11'); g.focus(); const dt = new DataTransfer(); dt.setData('text/plain', 'Made-up a\tMade-up b\nMade-up c\t"two\nlines"');
    document.querySelector('.xv').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    out.paste = [tx('F11'), tx('G11'), tx('F12'), tx('G12')].join('|');
    out.undoOn = !document.querySelector('[data-xv="undo"]').disabled;
    /* a phone: hold a cell, drag to another – the cells between are selected */
    const tch = (type, ref) => { const el = document.querySelector('[data-xvr="' + ref + '"]'), r = el.getBoundingClientRect(), t = new Touch({ identifier: 1, target: el, clientX: r.left + 5, clientY: r.top + 5 }); el.dispatchEvent(new TouchEvent(type, { touches: type === 'touchend' ? [] : [t], targetTouches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true, cancelable: true })); };
    tch('touchstart', 'B8'); await S(550); const orig = document.elementFromPoint; const c9 = document.querySelector('[data-xvr="C9"]'); document.elementFromPoint = () => c9; tch('touchmove', 'B8'); document.elementFromPoint = orig; tch('touchend', 'C9');
    out.touch = document.querySelector('.xv-ref').textContent;
    /* the download has the bold, the fill and the pasted text */
    let got = null; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) got = this; };
    const cs = navigator.canShare; navigator.canShare = () => false; document.querySelector('[data-xv="dl"]').click();
    for (let i = 0; i < 60 && !got; i++) await S(100);
    navigator.canShare = cs; HTMLAnchorElement.prototype.click = oc;
    const bk = await XlsxView.read(await (await fetch(got.href)).arrayBuffer(), DocCtl.XZ), v = bk.sheets.find(x => x.name === '3 - VVS'), X = bk.X;
    out.file = got.download; out.fb = X[v.cells.C6.s].b; out.fbg = X[v.cells.C5.s].bg; out.fv = v.cells.G12.v; out.fh = v.cells.H6.v;
    document.querySelector('[data-xv="close"]').click();
    return out;
  });
  check(xe.ref1 === 'H6' && xe.h6 === 'Zed' && xe.ref2 === 'H7' && xe.undone !== 'Zed' && xe.redone === 'Zed', 'the editor: arrow keys, start typing to replace, Enter moves down, undo and redo ' + JSON.stringify(xe));
  check(xe.swVisible && xe.temp && xe.range === 'B5:C6' && xe.inRange === 4 && xe.bold === '700,700' && xe.fill === 'rgb(179, 245, 255)' && xe.cleared === '|' && xe.back !== '', 'a range with Shift: bold, fill colour, Delete clears, undo brings it back ' + JSON.stringify(xe));
  check(xe.paste === 'Made-up a|Made-up b|Made-up c|two\nlines' && xe.undoOn && xe.touch === 'B8:C9', 'paste from Excel fills the cells (tabs and lines, quoted line breaks)');
  check(/Made-up plan B – checked\.xlsx$/.test(xe.file) && xe.fb === true && /^#b3f5ff$/i.test(xe.fbg) && xe.fv === 'two\nlines' && xe.fh === 'Zed', 'the downloaded file has the bold, the fill and the text');
  /* checked against the second client's checklist: 333 is in it now */
  await p.evaluate(() => { const sel = document.querySelector('#wkDocCtl [data-dcreqpick]'); sel.value = 'cl2'; sel.dispatchEvent(new Event('change', { bubbles: true })); });
  await p.evaluate(b64 => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); DocCtl.checkPlan(new File([u], 'Made-up plan C.xlsx')); }, book2.toString('base64'));
  check(await until(() => /Checked against Made-up client 2/.test((document.querySelector('.xv-note') || {}).textContent || '')), 'Check a plan uses the checklist picked in the list');
  await p.evaluate(() => { document.querySelector('[data-xv="close"]').click(); const sel = document.querySelector('#wkDocCtl [data-dcreqpick]'); sel.value = ''; sel.dispatchEvent(new Event('change', { bubbles: true })); });
  /* the same plan checked again: compared with the last check */
  await p.evaluate(b64 => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); DocCtl.checkPlan(new File([u], 'Made-up plan B.xlsx')); }, book2.toString('base64'));
  check(await until(() => /Since the check on .*: 0 fixed, 0 new/.test((document.querySelector('.xv-note') || {}).textContent || '')), 'checking the same plan again compares it with the last check');
  await p.evaluate(() => document.querySelector('[data-xv="close"]').click());
  /* Document plans that stay (JP 2026-11-17 15:25): several at once, the summary in the list, the viewer only when asked, deleted when you say so */
  await p.evaluate(() => { PageTabs.show('doc'); }); await sl(300);
  for (let i = 0; i < 3 && await p.evaluate(() => !!document.querySelector('#wkDocCtl [data-dcback]')); i++) { await p.evaluate(() => document.querySelector('#wkDocCtl [data-dcback]').click()); await sl(300); }
  await p.evaluate(() => document.querySelector('#wkDocCtl [data-dxtool="plan"]').click()); await sl(400);
  await p.evaluate(() => document.querySelector('.dx-plans [data-dxplanadd]').click()); await sl(150);
  check(await p.evaluate(() => !!document.querySelector('.dx-drop .dx-dz input[accept*="xlsx"]') && getComputedStyle(document.querySelector('.dx-plans [data-dxplanadd]')).minHeight === '44px'), 'the plans box is like the rename box: a big button that opens the drop popup');
  await p.evaluate(b64 => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), i = document.querySelector('.dx-drop input[type=file]'), dt = new DataTransfer();
    dt.items.add(new File([u], 'Made-up plan D.xlsx')); dt.items.add(new File([u], 'Made-up plan E.xlsx')); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); }, book2.toString('base64'));
  check(await until(() => document.querySelectorAll('.dx-plans .dx-pli').length === 2 && !document.querySelector('.xv-note')), 'two plans added at once – listed, no viewer taking the screen');
  const plS = await p.evaluate(() => [...document.querySelectorAll('.dx-plans .dx-pli')].map(li => li.querySelector('.dx-pls').textContent.replace(/\s+/g, ' ')));
  check(plS.every(x => /2 to fix/.test(x) && /4 to look at/.test(x) && /2 OK/.test(x) && /2 with no document type/.test(x) && !/checklist/i.test(x) && !/Since the check/.test(x)), 'each plan shows its summary in the list – no note about the client checklist, no "since the check: 0 fixed, 0 new" (JP 2026-11-30) ' + JSON.stringify(plS));
  check(await p.evaluate(() => !document.querySelector('.dx-plans .dc-help')), 'the plans box has no intro text (JP 2026-11-30)');
  await p.reload({ waitUntil: 'domcontentloaded' }); await sl(2500); await p.evaluate(() => PageTabs.show('doc')); await sl(300);
  await p.evaluate(() => document.querySelector('#wkDocCtl [data-dxtool="plan"]').click());
  check(await until(() => document.querySelectorAll('.dx-plans .dx-pli').length === 2), 'they are still there after a reload');
  await p.evaluate(() => document.querySelector('[data-dxplopen]').click());
  check(await until(() => /^Check: Made-up plan [DE]\.xlsx/.test((document.querySelector('.xv-title, .xv-head b, .xv-h b') || {}).textContent || document.title) || !!document.querySelector('.xv-note')), 'Open the check opens the viewer');
  await p.evaluate(() => { const c = document.querySelector('[data-xv="close"]'); if (c) c.click(); }); await sl(300);
  await p.evaluate(() => document.querySelector('[data-dxpldel]').click()); await sl(150);
  check(await p.evaluate(() => document.querySelectorAll('.dx-plans .dx-pli').length === 2), 'delete asks first');
  /* the row goes at once, before the save is back, and Undo puts it back (JP 2026-11-30 06:48: deleting looked slow) */
  const gone = await p.evaluate(() => { window.__plUndo = null; const q = window.Quick || (window.Quick = {}), was = q.toast; q.toast = (h, u) => { window.__plUndo = u; if (was) was.call(q, h, u); };
    document.querySelector('[data-dxpldel]').click(); return document.querySelectorAll('.dx-plans .dx-pli').length; });
  check(gone === 1, 'a second tap deletes it at once ' + gone);
  check(await p.evaluate(() => typeof window.__plUndo === 'function'), 'the message has Undo');
  await sl(400); await p.evaluate(() => window.__plUndo());
  check(await until(() => document.querySelectorAll('.dx-plans .dx-pli').length === 2), 'Undo puts the plan back');
  await p.evaluate(() => document.querySelector('[data-dxpldel]').click()); await sl(150); await p.evaluate(() => document.querySelector('[data-dxpldel]').click());
  check(await until(() => document.querySelectorAll('.dx-plans .dx-pli').length === 1), 'deleting again keeps it deleted');
  await p.evaluate(() => document.querySelector('#wkDocCtl [data-dxtool="plan"]').click()); await sl(200);
  /* Team is the home for document requirements (JP 2026-11-16): one file takes every list, the checklists and your project types;
     afterwards the card points to Team and new lists are made there */
  await p.evaluate(() => { PageTabs.show('req'); }); await sl(300);
  for (let i = 0; i < 3 && await p.evaluate(() => !!document.querySelector('#wkDocReq [data-drback], #wkDocCtl [data-dcback]')); i++) { await p.evaluate(() => { const bk = document.querySelector('#wkDocReq [data-drback]') || document.querySelector('#wkDocCtl [data-dcback]'); bk.click(); }); await sl(500); }
  await p.evaluate(() => { PageTabs.show('req'); }); await sl(300);
  const mv = await p.evaluate(async () => {
    const btn = document.querySelector('#wkDocCtl [data-drmove]'); if (!btn) return { btn: false };
    let got = null; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { got = this; };
    btn.click(); HTMLAnchorElement.prototype.click = oc; await new Promise(r => setTimeout(r, 400));
    const j = got ? JSON.parse(await (await fetch(got.href)).text()) : null;
    return { btn: true, team: j && j.team, lists: j && j.krav.length, types: j && j.dctypes.length, req: !!(j && j.dcreq && j.dcreq.codes), noFiles: j && j.krav.every(x => !x.files && (x.lines || []).every(l => !l.files)),
      have: Features.list('dckrav').length, link: !!document.querySelector('#wkDocCtl a.dc-teamlink[href*="work.jplundberg.com"]'), noNew: !document.querySelector('#wkDocCtl [data-drnew]'), flag: !!Features.tools().dcTeamAt };
  });
  check(mv.btn && mv.team === 'dcbundle' && mv.lists === mv.have && mv.have > 0 && mv.types >= 1 && mv.req && mv.noFiles, 'Move to Team makes one file with every list, the checklist and the project types (no files) ' + JSON.stringify(mv));
  check(mv.link && mv.noNew && mv.flag, 'afterwards the card points to Team and has no New button');
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  fs.rmSync(dir, { recursive: true, force: true });
  await b.close(); done();
})();
