/* Built by cmd/build.py from the DCR part of cmd/doc-naming.js – edit it there, not here. Reads a PDF's text and works out the
   content check off the page; pdf.js runs in here too (its own worker code is loaded first, so it needs no second worker). */
importScripts('vendor/pdf.worker.min.js?v=3.11.174', 'vendor/pdf.min.js?v=3.11.174');
var DocReadCore = (function () {
  "use strict";
  var FLOORS = ['K02', 'K01', 'U02', 'U01', 'H01', 'H02', 'H03', 'H04', 'H05', 'L01', 'T01', '000'];
  /* a maker's label is not part of the name – also in texts saved before 2026-11-28 ("… Produsent Testfirma" → "… Testfirma", JP's live check) */
  var LBL = /(^|\s)(?:[Pp]rodusent|[Ll]everandør|[Ll]everandor|[Mm]anufacturer|[Ss]upplier|[Tt]illverkare|[Ll]everantör|[Pp]roducent|[Ff]abrikant|[Ii]mportør|[Hh]ersteller)\s+(?=[A-ZÆØÅ])/g;
  function noLabel(s) { return String(s).replace(LBL, '$1'); }
  /* ---------- guesses: words that point to a type or an NS 3451 code (2022 numbers), in a file name or a PDF's text ---------- */
  var TKW = { SE: [['samsvarserklæring', 6], ['declaration of conformity', 6], ['eu declaration', 5], ['samsvar', 4], ['konformitet', 4], ['we hereby declare', 4], ['erklærer at', 3]],
    DA: [['produktdatablad', 6], ['datablad', 6], ['data sheet', 6], ['datasheet', 6], ['technical data', 4], ['tekniske data', 4], ['produktblad', 4]],
    DV: [['fdv', 4], ['drift og vedlikehold', 6], ['driftsinstruks', 6], ['vedlikeholdsinstruks', 6], ['brukerveiledning', 5], ['bruksanvisning', 5], ['monteringsanvisning', 3], ['installation manual', 3], ['user manual', 5], ['operating instructions', 5], ['maintenance', 2], ['vedlikehold', 2]],
    FB: [['funksjonsbeskrivelse', 7], ['systembeskrivelse', 6], ['function description', 6], ['functional description', 6]],
    PK: [['testprotokoll', 6], ['protokoll', 4], ['igangkjøring', 3], ['garantibevis', 5], ['garanti', 3], ['warranty', 3]],
    PL: [['opplæringsplan', 6], ['kvalitetsplan', 5], ['fremdriftsplan', 5]], PR: [['prosedyre', 4], ['rutinebeskrivelse', 4]], RA: [['beregning', 3], ['rapport', 2]], SK: [['skjema', 3]], LI: [['dokumentplan', 6], ['tegningsliste', 6]] };
  var CKW = { 332: ['sprinkler'], 337: ['håndslukker', 'brannslukker', 'brannslange'], 542: ['brannalarm', 'branndetektor', 'røykdetektor', 'brannsentral', 'brannalarmsentral', 'alarmsentral', 'fire alarm', 'smoke detector', 'fire alarm panel'],
    621: ['heis', 'elevator'], 625: ['trappeheis'], 365: ['ventilasjonsaggregat', 'aggregat', 'air handling', 'varmegjenvinner', 'gjenvinner', 'kanalvifte', 'takvifte', 'vifte'],
    364: ['tilluftsventil', 'avtrekksventil', 'luftfordeling', 'diffusor'], 362: ['kanalsystem', 'spjeld', 'damper', 'spirokanal'], 442: ['lysarmatur', 'armatur', 'belysning', 'luminaire', 'downlight', 'taklampe'],
    443: ['nødlys', 'ledelys', 'emergency light'], 433: ['sikringsskap', 'el-tavle', 'fordelingstavle', 'stikkontakt', 'jordfeilbryter'], 436: ['ladestasjon', 'elbillader', 'ladeboks'],
    314: ['blandebatteri', 'termostatventil'], 315: ['servant', 'toalett', 'klosett', 'dusj', 'varmtvannsbereder', 'bereder'], 312: ['vannrør', 'tappevann', 'rør-i-rør', 'avløpsrør'],
    322: ['gulvvarme', 'varmerør', 'vannbåren'], 325: ['radiator', 'varmepumpe'], 234: [['vindu', 1], ['fönster', 1], 'ytterdør', 'balkongdør'], 244: ['innerdør', 'innvendig dør'],
    235: ['utvendig treverk', 'oljemaling', 'dekkbeis', 'fasademaling', 'utvendig kledning', 'trekledning', 'utvendig overflate'], 262: ['takbelegg', 'taktekking', 'takpapp', 'roof membrane'], 263: ['røykluke', 'takluke', 'takvindu'], 273: ['kjøkkeninnredning'], 274: ['baderomsinnredning', 'våtromsinnredning'] };
  /* the product list (JP 2026-11-29 19:20 "do 1 and 2"): building products in Norwegian, Swedish, Danish and English → NS 3451 code, so a file
     Team has never seen gets a sensible code from its name or its PDF text (title, product line, the first pages, a scan's text). Only clear
     product words – generic ones (kanal, skap, kabel, panel, pumpe …) say too little in a long datasheet. Suggestions only, checked on the card. */
  var PKW = {
    214: ['støttemur', 'spunt', 'retaining wall'], 216: ['ringmur', 'fundamentsåle', 'punktfundament', 'stripefundament'], 217: ['drenering', 'drensrør', 'grunnmursplate', 'knotteplast', 'dränering', 'drainage pipe'],
    222: ['stålsøyle', 'søyle', 'pelare'], 223: ['limtrebjelke', 'stålbjelke', 'limtre', 'glulam', 'bjelke', 'balk'], 225: ['brannmaling', 'brannbeskyttelse av stål', 'intumescent', 'brandskyddsfärg'],
    231: ['vindsperre', 'dampsperre', 'vindtetting', 'vindskiva', 'ångspärr'], 232: ['sandwichelement', 'sandwichpanel', 'fasadeelement'], 233: ['glassfasade', 'curtain wall', 'fasadesystem', 'glasfasad'],
    234: ['ytterdør', 'balkongdør', 'terrassedør', 'garasjeport', 'leddport', 'industriport', 'karuselldør', 'inngangsparti', 'ytterdörr', 'hoveddør', 'entrédør'],
    235: ['fasadekledning', 'fasadeplate', 'fasadepuss', 'forblending', 'teglforblending', 'tømmermannskledning', 'dobbelfalset', 'fasadbeklädnad', 'cladding'],
    237: ['solavskjerming', 'solskjerming', 'utvendig persienne', 'markise', 'screens', 'zip-screen', 'solar shading', 'awning', 'solskydd', 'markis'],
    242: ['lettvegg', 'gipsvegg', 'stålstender', 'innervegg', 'partition wall', 'innervägg', 'gipsplate', 'gipsskive'], 243: ['systemvegg', 'glassvegg', 'glassfelt', 'glasvägg'],
    244: ['innerdør', 'innvendig dør', 'branndør', 'brannklassifisert dør', 'dørblad', 'dørkarm', 'dørlukker', 'dørpumpe', 'dørvrider', 'låskasse', 'foldevegg', 'skyvedør', 'innerdörr', 'branddörr', 'dörrstängare', 'door closer', 'fire door', 'dørautomatikk', 'dørautomat'],
    246: ['våtromsplate', 'baderomsplate', 'våtromsmembran', 'smøremembran', 'veggflis', 'våtrumsmembran', 'tätskikt'],
    251: ['hulldekke', 'hulldekkeelement', 'etasjeskiller', 'plasstøpt dekke', 'massivtredekke', 'bjelkelag', 'håldäck'], 252: ['gulv på grunn', 'radonsperre', 'radonmembran', 'radonduk'], 253: ['oppforet gulv', 'oppbygd gulv', 'datagulv', 'installasjonsgulv'],
    254: ['avrettingsmasse', 'flytsparkel', 'gulvsponplate', 'undergulv', 'trinnlydplate', 'avjämningsmassa', 'self-levelling'],
    255: ['parkett', 'laminatgulv', 'laminat', 'vinylbelegg', 'gulvbelegg', 'linoleum', 'teppefliser', 'gulvflis', 'klinker', 'epoksygulv', 'gulvmaling', 'gulvlist', 'golvmatta', 'parket', 'flooring', 'vinyl flooring', 'heltregulv', 'massivtregulv'],
    256: ['gipshimling', 'himlingsplate', 'takplate', 'innertak'], 257: ['systemhimling', 'nedforet himling', 'akustikkplate', 'akustikkhimling', 'undertak himling', 'suspended ceiling', 'akustikplatta', 'innertakssystem'],
    261: ['takstol', 'takelement', 'takstolar', 'roof truss'], 262: ['takbelegg', 'taktekking', 'takpapp', 'takstein', 'takpanne', 'takplater', 'takshingel', 'shingel', 'torvtak', 'sedumtak', 'grønt tak', 'takfolie', 'takduk', 'undertak', 'roof membrane', 'tagpap', 'takpannor', 'roofing'],
    263: ['røykluke', 'takluke', 'takvindu', 'overlys', 'glasstak', 'takkuppel', 'brandgasventilator', 'roof window', 'skylight', 'ovenlys'], 264: ['snøfanger', 'takstige', 'takgangbru', 'takhatt', 'snörasskydd', 'takskydd'],
    265: ['takrenne', 'nedløpsrør', 'nedløp', 'takbeslag', 'renne', 'hängränna', 'stuprör', 'tagrende', 'gutter', 'downpipe'],
    273: ['kjøkkeninnredning', 'kjøkkenskap', 'benkeplate', 'kjøkkenbenk', 'köksinredning', 'køkkenelement', 'kitchen cabinet', 'worktop'],
    274: ['baderomsinnredning', 'våtromsinnredning', 'baderomsmøbel', 'baderomsmøbler', 'speilskap', 'dusjvegg', 'dusjdør', 'servantskap', 'duschvägg', 'badrumsmöbel', 'bathroom furniture'],
    275: ['garderobeskap', 'skyvedørsgarderobe', 'garderobe', 'reol', 'wardrobe', 'garderob'], 281: ['innvendig trapp', 'trappetrinn', 'trappeløp', 'trapp', 'håndløper', 'trapperekkverk', 'trappa', 'staircase'],
    282: ['utvendig trapp', 'utetrapp', 'ytterstrapp'], 283: ['rampe', 'ramp'], 284: ['balkong', 'veranda', 'balkongrekkverk', 'glassrekkverk', 'balkongplate', 'altan', 'balcony'],
    312: ['vannrør', 'tappevann', 'rør-i-rør', 'avløpsrør', 'pexrør', 'pex-rør', 'kobberrør', 'vannfordeler', 'fordelerskap', 'rørsystem', 'tappvatten', 'tappevandsrør', 'pipe system'],
    314: ['blandebatteri', 'termostatventil', 'termostatbatteri', 'servantbatteri', 'kjøkkenbatteri', 'dusjbatteri', 'dusjsett', 'takdusj', 'stoppekran', 'vannmåler', 'tilbakeslagsventil', 'reduksjonsventil', 'lekkasjestopper', 'vannstopper', 'blandare', 'blandingsbatteri', 'mixer tap', 'faucet'],
    315: ['servant', 'toalett', 'klosett', 'vegghengt toalett', 'dusj', 'varmtvannsbereder', 'bereder', 'badekar', 'urinal', 'oppvaskkum', 'utslagsvask', 'gulvsluk', 'sluk', 'dusjrenne', 'avløpsrenne', 'tvättställ', 'wc-stol', 'golvbrunn', 'håndvask', 'gulvafløb', 'washbasin', 'toilet', 'floor drain', 'water heater', 'varmvattenberedare'],
    322: ['gulvvarme', 'varmerør', 'vannbåren', 'golvvärme', 'gulvvarmerør', 'underfloor heating'], 325: ['radiator', 'varmepumpe', 'konvektor', 'viftekonvektor', 'luft-vann', 'värmepump', 'heat pump', 'radiatorventil'],
    332: ['sprinkler', 'sprinklerhode', 'sprinklersentral', 'sprinkleranlegg', 'vanntåke', 'tåkeanlegg', 'sprinklerhuvud'], 337: ['håndslukker', 'brannslukker', 'brannslange', 'slangetrommel', 'pulverapparat', 'skumapparat', 'brannteppe', 'brandsläckare', 'ildslukker', 'fire extinguisher', 'brandpost'],
    362: ['kanalsystem', 'spjeld', 'damper', 'spirokanal', 'brannspjeld', 'lyddemper', 'ventilasjonskanal', 'spjäll', 'brandspjäll', 'fire damper', 'brandspjæld', 'sound attenuator'],
    364: ['tilluftsventil', 'avtrekksventil', 'luftfordeling', 'diffusor', 'overstrømningsventil', 'vav-spjeld', 'takventil', 'tilluftsdon', 'frånluftsdon', 'luftventil', 'diffuser', 'air valve'],
    365: ['ventilasjonsaggregat', 'aggregat', 'air handling', 'varmegjenvinner', 'gjenvinner', 'kanalvifte', 'takvifte', 'vifte', 'avtrekksvifte', 'luftbehandlingsaggregat', 'ventilationsaggregat', 'luftbehandlingsaggregat', 'fläkt', 'ventilasjonsanlegg', 'ventilationsanläggning', 'air handling unit', 'kjøkkenventilator', 'kjøkkenhette'],
    411: ['kabelbro', 'kabelstige', 'kabelkanal', 'kabelrenne', 'føringsvei', 'trekkerør', 'kabelstege', 'cable tray'], 412: ['jordelektrode', 'jordingsskinne', 'potensialutjevning', 'jordspyd', 'jordning'], 413: ['lynvern', 'lynavleder', 'åskskydd', 'lightning protection'],
    433: ['sikringsskap', 'el-tavle', 'eltavle', 'fordelingstavle', 'stikkontakt', 'jordfeilbryter', 'automatsikring', 'lysbryter', 'dimmer', 'overspenningsvern', 'koblingsboks', 'elcentral', 'eluttag', 'vägguttag', 'socket outlet', 'distribution board', 'circuit breaker', 'kontaktpunkt'],
    436: ['ladestasjon', 'elbillader', 'ladeboks', 'laderobot', 'wallbox', 'ev charger', 'laddbox', 'laddstation', 'ladestander'],
    442: ['lysarmatur', 'armatur', 'belysning', 'luminaire', 'downlight', 'taklampe', 'pendel', 'led-list', 'ledlist', 'led-stripe', 'lysrør', 'lysstoffrør', 'veggarmatur', 'utebelysning', 'mastearmatur', 'lyskaster', 'lysstyring', 'belysningsstyring', 'armaturer', 'ljusarmatur', 'belysningsarmatur', 'light fixture', 'spotlight'],
    443: ['nødlys', 'ledelys', 'emergency light', 'nødlysarmatur', 'markeringslys', 'sentralbatteri', 'nødbelysning', 'nödbelysning', 'nödljus', 'exit sign', 'emergency lighting'],
    542: ['brannalarm', 'branndetektor', 'røykdetektor', 'brannsentral', 'fire alarm', 'smoke detector', 'brannalarmanlegg', 'brannvarsling', 'røykvarsler', 'varmedetektor', 'manuell melder', 'brandlarm', 'rökdetektor', 'brandalarm', 'røgalarm', 'talevarsling'],
    543: ['adgangskontroll', 'kortleser', 'innbruddsalarm', 'adgangskontrollsystem', 'passersystem', 'inbrottslarm', 'access control'], 553: ['kameraovervåking', 'tv-overvåking', 'overvåkingskamera', 'videoovervåking', 'cctv', 'ip-kamera', 'kameraövervakning'],
    562: ['sd-anlegg', 'sentral driftskontroll', 'byggautomasjon', 'driftskontroll', 'building automation', 'fastighetsautomation'],
    621: ['heis', 'elevator', 'personheis', 'vareheis', 'hiss', 'lift', 'elevatoranlæg'], 622: ['rulletrapp', 'rullebånd', 'rulltrappa', 'escalator'], 625: ['trappeheis', 'løfteplattform', 'plattformheis', 'trapphiss', 'stairlift']
  };
  Object.keys(PKW).forEach(function (c) { var L = CKW[c] = CKW[c] || []; PKW[c].forEach(function (w) { if (L.indexOf(w) < 0) L.push(w); }); });
  /* the product words a text has – our own list's words only (for the learning's clues; never the text itself) */
  function prodWords(t) { var low = String(t || '').toLowerCase(), out = []; Object.keys(PKW).forEach(function (c) { PKW[c].forEach(function (w) { if (w.length >= 5 && out.indexOf(w) < 0 && cntW(low, w)) out.push(w); }); }); return out.sort(function (a, b) { return b.length - a.length; }).slice(0, 3); }
  function cnt(t, w) { var n = 0, i = 0; if (!t) return 0; while ((i = t.indexOf(w, i)) >= 0) { n++; i += w.length; } return n; }
  /* a code word counts as the whole word or the END of a compound, with Norwegian/English endings: "kanalvifte", "vifter" yes –
     "viftevinkel" (a spray gun's fan angle in a paint datasheet) no: in a compound the last part says what the thing is (JP 2026-11-19) */
  var RXC = {};
  function cntW(t, w) { if (!t || t.indexOf(w) < 0) return 0; var rx = RXC[w] || (RXC[w] = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:e|er|en|ene|et|a|s|ne|r|n|ar|ane)?(?![a-zæøåäöü])', 'g')), m = t.match(rx); return m ? m.length : 0; }
  function scoreKw(tab, text, first, words) {
    var out = []; Object.keys(tab).forEach(function (key) { var sc = 0, hits = [];
      tab[key].forEach(function (e) { var w = typeof e === 'string' ? e : e[0], wt = typeof e === 'string' ? 3 : e[1], f = words ? cntW : cnt, n = f(text, w), p1 = f(first, w); if (n) { sc += wt * Math.min(n, 4) + (p1 ? wt * 2 : 0); hits.push([w, n, p1 > 0]); } });
      if (sc) out.push({ k: key, s: sc, h: hits.sort(function (a, b) { return b[1] - a[1]; }) }); });
    return out.sort(function (a, b) { return b.s - a.s; });
  }
  function scoreCodes(text, first, nsk) {
    var s = scoreKw(CKW, text, first, 1), s2 = scoreKw(nsk || {}, text, first, 1), re = /(?:^|[\s=+])(\d{3})\.\d{3}\b/g, m, tf = {};   /* TFM tags (=332.001) */
    s2.forEach(function (y) { var e = s.filter(function (x) { return x.k === y.k; })[0]; if (e) { e.s += y.s; e.h = e.h.concat(y.h); } else s.push(y); });
    while ((m = re.exec(text))) tf[m[1]] = (tf[m[1]] || 0) + 1;
    Object.keys(tf).forEach(function (c) { var e = s.filter(function (x) { return x.k === c; })[0], hit = ['TFM ' + c + '.xxx', tf[c], false]; if (e) { e.s += 8 * Math.min(tf[c], 3); e.h.unshift(hit); } else s.push({ k: c, s: 8 * Math.min(tf[c], 3), h: [hit] }); });
    return s.sort(function (a, b) { return b.s - a.s; });
  }
  function strong(l) { return l[0] && l[0].s >= 5 && (!l[1] || l[0].s >= l[1].s * 1.5) ? l[0] : null; }
  /* the PDF's headline for the description – only offered, never filled in by itself (JP 2026-11-29 15:06). The biggest line on page 1
     that is clearly bigger than the rest of the text and looks like a product: document words ("Produktdatablad", "FDV", "Montering…"),
     company names, addresses, dates, numbers, web and mail addresses and the project's own name don't count; one line, or two of the
     same size right under each other, at most 70 characters. Nothing when there's no clear headline (a scan, all text one size). */
  var HDW = /^(?:produkt|product|teknisk|technical|tekniske|data|datablad|dataark|produktdatablad|produktblad|produktark|datasheet|data\s*sheet|sheet|fdv|fdv-dokumentasjon|dokumentasjon|documentation|drift|vedlikehold|drift-\s*og|og|and|och|og|for|til|of|the|monterings?anvisning|monterings?veiledning|monteringsinstruks|montering|monteringsanvisning|installasjon|installasjonsveiledning|installation|instructions?|instruksjoner|manual|brukerveiledning|bruksanvisning|brugsanvisning|user|guide|veiledning|anvisning|samsvarserklæring|samsvarserklaering|erklæring|declaration|conformity|ytelseserklæring|dop|eu|ce|side|page|sida|innhold|contents|rev|revisjon|versjon|version|utgave|dato|date|nr|no|art|artikkel|varenummer|elnummer|el-nr|nrf|vvs-nr|hms|sds|sikkerhetsdatablad|safety|vedlegg|forside|cover|prosjekt|project)$/i;
  function headOf(pname, r) {
    var H = r && r.heads; if (!H || !H.lines || !H.lines.length || !H.med) return '';
    var pn = String(pname || '').toLowerCase();
    var ok = function (t) {
      var x = t.replace(/[®™©]/g, '').replace(/\s+/g, ' ').trim(); if (x.length < 3 || x.length > 70) return '';
      if (/@|https?:|www\.|\.(no|com|se|dk)\b|\b\d{4}\s+[A-ZÆØÅ][a-zæøå]+\b|\b(gate|gata|vei|veien|vegen|gaten)\s+\d|\b(tlf|tel|phone|telefon|org\.?\s*nr)\b|\b\d{1,2}[./]\d{1,2}[./]\d{2,4}\b/i.test(x)) return '';
      if (/\b(AS|ASA|AB|A\/S|GmbH|Oy|Ltd|Inc)\.?$/.test(x) && x.split(' ').length <= 4) return '';   /* only a company name */
      if (pn && x.toLowerCase() === pn) return '';
      var W = x.split(' '), real = W.filter(function (w) { var c = w.replace(/[^\wÆØÅæøå-]/g, ''); return c && !HDW.test(c) && !/^\d+([.,]\d+)?$/.test(c); });
      if (!real.length || !real.some(function (w) { return /[A-Za-zÆØÅæøå]{3,}/.test(w); })) return '';   /* only document words or numbers */
      return x;
    };
    var L = H.lines.filter(function (l) { return l.h >= H.med * 1.25; }).sort(function (a, b) { return b.h - a.h || b.y - a.y; });
    for (var i = 0; i < L.length && i < 8; i++) {
      var a = L[i], t = ok(a.s); if (!t) continue;
      var nx = H.lines.filter(function (l) { return Math.abs(l.h - a.h) <= 0.6 && l.y < a.y && a.y - l.y <= a.h * 1.8; })[0];   /* the next line of a two-line headline */
      if (nx) { var t2 = ok(nx.s); if (t2 && (t + ' ' + t2).length <= 70) t = t + ' ' + t2; }
      return t;
    }
    return '';
  }
  /* a short fingerprint of the text on pages 1–3 – never the text itself: fp says "the same text", sh (16 numbers) says how alike two texts are (JP 2026-11-30) */
  function h32(s, seed) { var h = (2166136261 ^ seed) >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
  function tprint(pages) {
    var t = String((pages || []).slice(0, 3).join(' ')).toLowerCase().replace(/[^0-9a-zæøåäöüéè]+/g, ' ').trim(); if (t.replace(/ /g, '').length < 200) return null;
    var w = t.split(' '), sh = []; for (var s = 0; s < 16; s++) { var mn = 4294967295; for (var i = 0; i + 2 < w.length; i++) { var v = h32(w[i] + ' ' + w[i + 1] + ' ' + w[i + 2], s * 7919 + 1); if (v < mn) mn = v; } sh.push(mn.toString(36)); }
    return { fp: h32(t, 0).toString(36), sh: sh };
  }
  /* the text of the first pages: lines per page, page 1's title and its lines with their letter sizes (for the headline); src() gives the PDF's bytes afresh each time (pdf.js may hand them to its own worker) */
  function textOf(lib, src, upto) {
    return src().then(function (data) { return lib.getDocument({ data: data, isEvalSupported: false }).promise; }).then(function (pdf) {
      var n = Math.min(pdf.numPages, upto || 40), pages = [], title = '', th = 0, heads = null, chain = Promise.resolve(), pw = 0, ph = 0;
      for (var i = 1; i <= n; i++) (function (i) { chain = chain.then(function () { return pdf.getPage(i).then(function (pg) { if (i === 1) { var v = pg.getViewport({ scale: 1 }); pw = v.width; ph = v.height; } return pg.getTextContent(); }).then(function (tc) {
        var lines = [], cur = '', ly = null;
        tc.items.forEach(function (it) { if (!('str' in it)) return; var y = Math.round(it.transform[5]); if (ly !== null && Math.abs(y - ly) > 2) { lines.push(cur); cur = ''; } cur += (cur && !/\s$/.test(cur) ? ' ' : '') + it.str; ly = y; if (it.hasEOL) { lines.push(cur); cur = ''; ly = null; }
          if (i === 1) { var h = Math.abs(it.height || it.transform[3] || 0), s = it.str.trim(); if (s.length >= 3 && /[A-Za-zÆØÅæøå]/.test(s)) { if (h > th + 0.5) { th = h; title = s; } else if (Math.abs(h - th) <= 0.5 && title.length < 60 && title.indexOf(s) < 0) title += ' ' + s; } } });
        if (cur) lines.push(cur); pages.push(lines.map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean).join('\n'));
        if (i === 1) { var hl = [], hc = '', hh = 0, hy = null, hs0 = [];   /* page 1's lines with the size of their biggest letters – for the headline offer (JP 2026-11-29) */
          tc.items.forEach(function (it) { if (!('str' in it)) return; var y = Math.round(it.transform[5]), h = Math.abs(it.height || it.transform[3] || 0); if (hy !== null && Math.abs(y - hy) > 2) { if (hc.trim()) hl.push({ s: hc.replace(/\s+/g, ' ').trim(), h: hh, y: hy }); hc = ''; hh = 0; } hc += (hc && !/\s$/.test(hc) ? ' ' : '') + it.str; if (it.str.trim()) { hh = Math.max(hh, h); hs0.push([h, it.str.trim().length]); } hy = y; });
          if (hc.trim()) hl.push({ s: hc.replace(/\s+/g, ' ').trim(), h: hh, y: hy });
          hs0.sort(function (a, b) { return a[0] - b[0]; }); var tot = hs0.reduce(function (a, x) { return a + x[1]; }, 0), acc = 0, med = 0; for (var q = 0; q < hs0.length; q++) { acc += hs0[q][1]; if (acc >= tot / 2) { med = hs0[q][0]; break; } }   /* the size most of the letters have – the body text */
          heads = { med: med, lines: hl.slice(0, 40) }; }
      }); }); })(i);
      return chain.then(function () { return { n: pdf.numPages, pages: pages, title: title, w: pw, h: ph, heads: heads }; });
    });
  }
  function langOf(t) {
    var w = ' ' + t.replace(/[^a-zæøåäö]+/g, ' ') + ' ', sum = function (l) { return l.reduce(function (a, x) { return a + cnt(w, ' ' + x + ' '); }, 0); };
    var L = [['nb', sum(['og', 'ikke', 'skal', 'med', 'til', 'av', 'som', 'eller', 'må', 'ved'])], ['en', sum(['the', 'and', 'with', 'must', 'shall', 'of', 'or', 'to', 'be', 'is'])], ['sv', sum(['och', 'inte', 'ska', 'för', 'eller', 'med'])], ['de', sum(['und', 'die', 'der', 'nicht', 'mit', 'für', 'das'])]].sort(function (a, b) { return b[1] - a[1]; });
    return L[0][1] >= 5 ? L[0][0] : '';
  }
  /* a drawing sent as a PDF with an ordinary name (JP 2026-11-24): the title block gives it away – words like Tegningsnr., Målestokk, a scale 1:50,
     Tegnet/Kontrollert av – on a landscape or large first page. 2026-11-29 (JP 18:39, his A3 sales plan "A71-147_B0404" was named as a document):
     a scale bar (0m 1m 2m) and rooms with areas (Sov 1 10,4 m²) are strong signs too, and there are two levels – 'sure' switches to the drawing rule by
     itself, 'maybe' asks on the card. An A4 page needs more signs; A3 alone, or a long block of text, decides nothing. */
  var DWS = [/tegn(?:ings)?\.?\s*nr|tegningsnummer|drawing\s*(?:no|number|nr)/, /m[åa]lestokk|\bscale\b|\bm\s*1\s*:\s*\d{1,4}\b|\b1\s*:\s*(?:5|10|20|25|50|100|200|250|500|1000)\b/, /\b0\s*m\b[\s\S]{0,14}\b1\s*m\b[\s\S]{0,14}\b2\s*m\b/],
    DWW = [/tegnet\s*(?:av)?|\bdrawn\b|\btegn\.\b/, /kontr(?:ollert)?\.?\s*(?:av)?|\bchecked\b|\bkontr\b/, /\brev(?:isjon)?\.?\b|\brevision\b/, /\bfag\b|\bdiscipline\b/, /oppdragsgiver|byggherre|\bclient\b/, /plan\s*\d|\bsnitt\b|\bfasade|\bdetalj\b|situasjonsplan|plantegning/, /\boppriss\b|\belevation\b/, /\bnord\b|\bnorth\b/, /\d\s*\.\s*(?:etasje|etg)\b|\bunderetasje\b|\bkjeller\b/, /\barkitekt|\brib\b|\briv\b|\brie\b|\blark\b/];
  function rooms(t) { return (t.match(/\d+[.,]\d\s*m(?:2|²)/g) || []).length; }
  function looksDrawn(r) {
    var t = (r.pages[0] || '').toLowerCase(), sD = DWS.filter(function (x) { return x.test(t); }).length, s1 = sD + (rooms(t) >= 3 ? 1 : 0), s2 = DWW.filter(function (x) { return x.test(t); }).length;
    var shape = r.w > r.h * 1.15 || Math.max(r.w, r.h) > 1150;   /* landscape, or A3 and bigger */
    if (shape && sD >= 1 && s1 + s2 >= 2) return 'sure';   /* rooms with areas alone (a room schedule) only ask */
    if ((shape && (s1 >= 1 || s2 >= 3)) || (!shape && s1 >= 1 && s1 + s2 >= 3)) return 'maybe';
    return '';
  }
  /* the drawing's parts from its title block – floor, discipline and drawing type, only when the text says one clearly (offered in the fields) */
  function dwParts(t0) {
    var t = String(t0 || '').toLowerCase(), fl = {}, m, add = function (v) { if (v && FLOORS.indexOf(v) >= 0) fl[v] = 1; };
    var rx = [[/(\d)\s*\.\s*(?:hoved)?etasje\b|(\d)\s*\.\s*etg\b|\bplan\s+(\d)\b|\b(?:level|floor)\s+(\d)\b/g, 'H'], [/(\d)\s*\.\s*kjeller/g, 'K'], [/(\d)\s*\.\s*(?:underetasje|u\.?\s*etg)\b/g, 'U']];
    rx.forEach(function (x) { x[0].lastIndex = 0; while ((m = x[0].exec(t))) { var n = m[1] || m[2] || m[3] || m[4]; add(x[1] + '0' + n); } });
    if (!Object.keys(fl).length) { if (/\bkjeller(?:etasje)?\b/.test(t)) add('K01'); else if (/\bunderetasje\b/.test(t)) add('U01'); else if (/\bloft(?:setasje)?\b/.test(t)) add('L01'); else if (/\btakplan\b/.test(t)) add('T01'); }
    var flk = Object.keys(fl), out = { floor: flk.length === 1 ? flk[0] : '' };
    var D = { A: [[/\bark\b/, 3], [/arkitekt/g, 1]], I: [[/interiørarkitekt/, 3]], B: [[/\brib\b/, 3], [/byggteknikk|\bkonstruksjon/g, 1]], V: [[/\briv\b/, 3], [/ventilasjon|\bvvs\b|sanitær|rørlegger/g, 1]], E: [[/\brie\b/, 3], [/\belektro|elkraft/g, 1]],
      F: [[/\bribr\b/, 3], [/brannteknisk|brannrådgiv/g, 1]], L: [[/\blark\b/, 3], [/landskap/g, 1]], G: [[/\brig\b/, 3], [/geotekni/g, 1]], T: [[/\bautomasjon|\btele(?:anlegg)?\b/g, 1]] };
    var sc = Object.keys(D).map(function (d) { return [d, D[d].reduce(function (a, w) { return a + w[1] * ((t.match(w[0]) || []).length ? (w[0].global ? (t.match(w[0]) || []).length : 1) : 0); }, 0)]; }).sort(function (a, b) { return b[1] - a[1]; });
    out.disc = sc[0][1] >= 1 && sc[0][1] > sc[1][1] ? sc[0][0] : '';
    if (rooms(t) >= 3) out.dtype = 'P';   /* rooms with areas: a floor plan */
    else { var T = [['P', /\bplan(?:tegning)?\b/g], ['S', /\bsnitt\b/g], ['F', /\bfasader?\b/g], ['O', /\boppriss\b/g], ['D', /\bdetaljer?\b/g], ['U', /situasjonsplan|utomhus/g], ['T', /\bskjema\b|\bprinsipp/g]].map(function (x) { return [x[0], (t.match(x[1]) || []).length]; }).sort(function (a, b) { return b[1] - a[1]; });
      out.dtype = T[0][1] && T[0][1] > T[1][1] ? T[0][0] : ''; }
    var rv = /\brev(?:isjon)?\.?\s*:?\s*([a-z]|\d{1,2})\b/.exec(t); out.rev = rv ? rv[1].toUpperCase() : '';
    /* the drawing's own number from the title block: the last 1–3 digits of "Tegningsnr. …" (a whole drawing name gives its last part) */
    var tn = /tegn(?:ing)?s?\.?\s*(?:nr|nummer|no)\.?\s*:?\s*([a-z0-9][a-z0-9.\-_/]{0,40})/i.exec(String(t0 || '')), tm = tn && /(\d{1,3})$/.exec(tn[1]); out.run = tm ? tm[1] : '';   /* the revision letter or number */
    return out;
  }
  /* what the content check finds, from the text: the kind of document, the code, the maker and product, the headline, a drawing's title block, a fingerprint (JP 2026-12-08: worked out in a worker, so reading files never takes the screen) */
  function analyze(r, opt) {
    opt = opt || {};
    var all = r.pages.join('\n'), low = all.toLowerCase(), first = (r.pages[0] || '').toLowerCase(), chars = all.replace(/\s/g, '').length;
    var hd0 = headOf(opt.pn, r); first = first + '\n' + String(r.title || '').toLowerCase() + '\n' + String(hd0 || '').toLowerCase();   /* the title and the headline say the most – they count like page 1 */
    var top = (r.pages[0] || '').toLowerCase().split('\n').slice(0, 3).join('\n') + '\n' + String(r.title || '').toLowerCase() + '\n' + String(hd0 || '').toLowerCase();   /* what a document calls itself at the top («Datablad», «Monteringsanvisning») says its type – a line further down («Drift og vedlikehold: …») does not (JP 2026-12-09) */
    var ty = scoreKw(TKW, low, top), co = scoreCodes(low, first, opt.nsk).filter(function (x) { return x.h.reduce(function (a, h) { return a + h[1]; }, 0) >= 2 || /^TFM/.test(x.h[0][0]); }), st = strong(ty), sc = strong(co);   /* a code from the text needs the word at least twice (or a TFM tag) – one mention in a long datasheet is not what the document is about */
    var pl = /^(?:produkt(?:navn)?|product(?: name)?|modell?|model|typebetegnelse)\s*[:\-–]\s*(.{3,80})$/im.exec(all), d = (pl ? pl[1] : r.title || '').replace(/\s+/g, ' ').trim();
    [].concat(TKW.SE, TKW.DA, TKW.DV, TKW.FB).forEach(function (e) { d = d.replace(new RegExp('\\S*' + e[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\S*', 'ig'), '');   /* the whole word: EU-samsvarserklæring goes, not just its middle */ });
    d = d.replace(/[-–:|]+/g, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 6).join(' ');
    var mm = /\b([A-ZÆØÅ][\wÆØÅæøå&.-]{1,25}(?:[ \t][A-ZÆØÅ][\wÆØÅæøå&.-]{1,25})?)[ \t](AS|ASA|AB|GmbH|Oy|A\/S|Ltd|Inc)\b/.exec(all);   /* on one line – a model number on the line above is not part of the company (2026-11-29) */
    /* the label in front of a maker is not part of its name: "Produsent Testfirma AS" gives Testfirma (2026-11-28) */
    var mk = mm ? mm[1].replace(/^(?:produsent|produsert|produktet|leverandør|leverandor|leverandør\/produsent|manufacturer|manufactured|supplier|tillverkare|leverantör|producent|leverandør:|fabrikant|importør|importer|hersteller|firma|selskap|company)\s+/i, '').trim() : '';
    if (mk && d.toLowerCase().indexOf(mk.toLowerCase()) < 0) d = (d ? d + ' ' : '') + mk;
    var dw = looksDrawn(r), hk = function (x) { return { k: x.k, h: x.h }; };
    var o = { pg: r.n, ch: chars, st: st ? hk(st) : null, sc: sc ? hk(sc) : null, ca: !sc && co.length > 1 ? co.slice(0, 2).map(hk) : null, tt: ty.slice(0, 3).map(function (x) { return x.k; }), cs: co.slice(0, 3).map(function (x) { return x.k; }), d: d.slice(0, 80), h: hd0, mp: pl ? noLabel((pl[1].replace(/\s+/g, ' ').trim() + (mk && pl[1].toLowerCase().indexOf(mk.toLowerCase()) < 0 ? ' ' + mk : '')).slice(0, 70)) : '', pw: prodWords(first + '\n' + low.slice(0, 6000)),
      mf: (mk || ((/(?:^|\n)[ \t]*(?:produsent|leverandør|leverandor|manufacturer|tillverkare|leverantör|hersteller|fabrikant)[ \t]*:[ \t]*([A-ZÆØÅ][\wÆØÅæøå&.-]{1,25}(?:[ \t][A-ZÆØÅ][\wÆØÅæøå&.-]{1,25})?)/i.exec(all) || [])[1] || '')).slice(0, 40),   /* the maker for grouping and «Select similar» – also from a «Produsent:» line (live test 2026-12-07) */
      lang: chars > 200 ? langOf(low) : '', mk: ['Bruker', 'Drift', 'Prosjekt'].filter(function (w) { return new RegExp('(^|[^A-Za-zæøå])' + w + '([^a-zæøå]|$)').test(all); }), w: [], text: all.slice(0, 1500) };
    if (dw) { o.dw = dw; o.dp = dwParts(r.pages[0] || ''); }
    var tp = tprint(r.pages); if (tp) { o.fp = tp.fp; o.sh = tp.sh; }
    if (r.ocr) o.o = 1; else if (chars < 40 * Math.max(1, r.pages.length)) o.w.push(chars ? 'little' : 'notext');
    return o;
  }
  /* pages 1–3 first – that is where the title, maker and kind of document are; the rest only when still unsure (JP 2026-11-25).
     A scan (no text) comes back as { scan, r } – its page 1 is read as a picture on the page (tesseract has its own worker). */
  function read(lib, src, opt) {
    opt = opt || {};
    return textOf(lib, src, 3).then(function (r) { var low0 = r.pages.join('\n').toLowerCase(), f0 = (r.pages[0] || '').toLowerCase();
      if (low0.replace(/\s/g, '').length < 30) return { scan: 1, r: r };
      if (r.n <= 3 || (strong(scoreKw(TKW, low0, f0)) && strong(scoreCodes(low0, f0, opt.nsk)))) return r; return textOf(lib, src, 40); })
      .then(function (r) { return r.scan ? r : analyze(r, opt); });
  }
  /* a scan's page 1 as pictures for the text recognition – only in the worker (OffscreenCanvas): a drawing's title block corner, the top part, the whole page, in grey */
  function ocrPics(lib, src) {
    var CF = { create: function (w, h) { var c = new OffscreenCanvas(w, h); return { canvas: c, context: c.getContext('2d') }; }, reset: function (cc, w, h) { cc.canvas.width = w; cc.canvas.height = h; }, destroy: function (cc) { cc.canvas.width = 0; cc.canvas.height = 0; cc.canvas = null; cc.context = null; } };
    return src().then(function (data) { return lib.getDocument({ data: data, isEvalSupported: false, disableFontFace: true, canvasFactory: CF }).promise; }).then(function (pdf) { return pdf.getPage(1).then(function (pg) {
      var v0 = pg.getViewport({ scale: 1 }), sc = Math.min(2.2, 1700 / Math.max(1, v0.width)), v = pg.getViewport({ scale: sc }), cv = new OffscreenCanvas(Math.round(v.width), Math.round(v.height)), cx = cv.getContext('2d');
      cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
      return pg.render({ canvasContext: cx, viewport: v }).promise.then(function () {
        var crop = function (x0, y0, x1, y1) { var w = Math.round(cv.width * (x1 - x0)), h = Math.round(cv.height * (y1 - y0)), c2 = new OffscreenCanvas(w, h), x2 = c2.getContext('2d'); x2.filter = 'grayscale(1)'; x2.drawImage(cv, Math.round(cv.width * x0), Math.round(cv.height * y0), w, h, 0, 0, w, h); return c2.convertToBlob({ type: 'image/png' }); };
        var dw = v0.width > v0.height * 1.15 || Math.max(v0.width, v0.height) > 1150;   /* landscape or A3+: the title block is in the bottom-right corner */
        return Promise.all([dw ? crop(0.5, 0.6, 1, 1) : null, crop(0, 0, 1, 0.45), crop(0, 0, 1, 1)]).then(function (b) { try { pdf.destroy(); } catch (e) {} return { dw: dw, tb: b[0], top: b[1], all: b[2] }; });
      }); }); });
  }
  return { FLOORS: FLOORS, LBL: LBL, noLabel: noLabel, TKW: TKW, CKW: CKW, PKW: PKW, prodWords: prodWords, cnt: cnt, cntW: cntW, scoreKw: scoreKw, scoreCodes: scoreCodes, strong: strong, headOf: headOf, h32: h32, tprint: tprint, textOf: textOf, langOf: langOf, rooms: rooms, looksDrawn: looksDrawn, dwParts: dwParts, analyze: analyze, read: read, ocrPics: ocrPics };
})();
var NSK = null;
self.onmessage = function (e) {
  var m = e.data || {}, buf = m.buf; if (m.nsk) NSK = m.nsk;
  var src = function () { return Promise.resolve(new Uint8Array(buf.slice(0))); };
  (m.op === 'ocr' ? DocReadCore.ocrPics(self.pdfjsLib, src) : DocReadCore.read(self.pdfjsLib, src, { pn: m.pn, nsk: NSK }))
    .then(function (r) { self.postMessage({ id: m.id, r: r }); }, function (er) { self.postMessage({ id: m.id, e: { name: er && er.name, message: er && er.message } }); });
};
