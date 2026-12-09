/* Realistic made-up FDV documents (JP 2026-12-09 «so many issues lately»): the reading's own rules (DocReadCore.analyze – the same code the
   worker runs) are tried on texts written the way real deliveries read – a fire instruction that says «lukk vinduer», an English panel guide
   full of «window», a datasheet, an FDV binder, a declaration of conformity, a test protocol, a drawing's title block, a scan with no text.
   Each must get the right NS 3451 code and document type, or no guess at all – never a wrong one. Every name, firm and product here is made up. */
const fs = require('fs'), path = require('path');
const { check, done } = require('../lib/check');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'cmd', 'doc-naming.js'), 'utf8').split('\n');
const a = src.findIndex(l => l.startsWith('/* DCR-START')), b = src.findIndex(l => l.startsWith('/* DCR-END'));
const D = new Function(src.slice(a, b).join('\n') + '\n;return DocReadCore;')();

/* c: the code it must get ('' = no code may be suggested), t: the type ('' = none), no: codes it must never get */
const DOCS = [
  { n: 'Branninstruks (fellesareal)', c: ['542', ''], no: ['234'], pages: ['Branninstruks\nFIRESAFE\nVARSLE – REDDE – SLOKKE\nNår alarmen går\nAlt arbeid avsluttes\nForlat lokalene rolig\nSjekk ditt område\nLukk dører og vinduer\nStill på møteplass\nVed brann i egne lokaler\nUtløs alarmen og evt. ring 110\nForsøk å slokke\nLukk dører og vinduer\nForlat bygningen\nStill på møteplass\nTa ansvar for din egen og andres sikkerhet\nMøteplass ved brann/brannalarm er:\nBrann 110 Politi 112 Ambulanse 113'] },
  { n: 'Generell branninstruks', c: ['542', ''], no: ['234'], pages: ['GENERELL BRANNINSTRUKS\nVed oppdagelse av brann eller røyk:\n1. Varsle alle i nærheten\n2. Ring brannvesenet 110\n3. Lukk vinduer og dører for å hindre spredning\n4. Forsøk slokking med håndslukker hvis det er trygt\n5. Gå til oppsamlingsplass\nHeisen skal ikke brukes ved brann.'] },
  { n: 'Panel user guide (English)', c: ['542', ''], no: ['234'], t: ['DV', ''], pages: ['PROFILE Panels\nShort User Guide\nThe main window shows the status of the fire alarm panel.\nPress MENU to open the settings window.\nThe event window lists active alarms and faults.\nClose the window with ESC.\nSilence the buzzer before resetting the fire alarm.\nUser manual – keep this guide next to the panel.'] },
  { n: 'Datablad røykdetektor', c: ['542'], t: ['DA'], pages: ['Produktdatablad\nOptisk røykdetektor RD-200 (oppdiktet)\nProdusent: Testlarm AS\nTekniske data\nSpenning: 17–28 V DC\nRøykdetektor for adresserbart brannalarmanlegg\nGodkjent etter EN 54-7\nMontering i sokkel B501'] },
  { n: 'Ettersyn brannalarm', c: ['542'], t: ['DV'], pages: ['Ettersyn, kontroll og vedlikehold av brannalarmanlegg\nDrift og vedlikehold\nBrannalarmanlegget skal kontrolleres månedlig av eier.\nBrannsentral: kontroller at driftslampe lyser.\nRøykdetektorer testes årlig med testgass.\nVedlikehold utføres av sertifisert firma.'] },
  { n: 'Funksjonsbeskrivelse brannalarm', c: ['542'], t: ['FB'], pages: ['Funksjonsbeskrivelse\nBrannalarmanlegg – Testveien 1 (oppdiktet)\nBrannsentralen er plassert i hovedinngang.\nVed alarm fra røykdetektor aktiveres sirener i hele bygget.\nBrannalarm overføres til 110-sentral etter 3 minutter.\nHeiser kjøres til hovedetasje ved brannalarm.'] },
  { n: 'Datablad nødlys', c: ['443'], t: ['DA'], pages: ['Datablad\nNødlysarmatur Prøvelys LED 3 W (oppdiktet)\nProdusent: Lysfabrikken AS\nTekniske data\nBatteri: NiMH 3,6 V, 3 timer drift\nNødlys for markering av rømningsvei\nLedelys med piktogram\nTest: automatisk ukentlig funksjonstest'] },
  { n: 'Datablad lysarmatur', c: ['442'], t: ['DA'], pages: ['Produktdatablad\nOrion LED downlight (oppdiktet)\nTekniske data\nLysfluks 1200 lm, 3000 K\nArmatur for innfelt montering i himling\nLuminaire IP44\nArmaturen leveres med driver.'] },
  { n: 'FDV ventilasjonsaggregat', c: ['365'], t: ['DV'], pages: ['FDV-dokumentasjon\nVentilasjonsaggregat VX-200 (oppdiktet)\nProdusent: Eksempel Luft AS\nDrift og vedlikehold\nAggregatet har roterende varmegjenvinner.\nFilter i aggregatet byttes hver 6. måned.\nVifte og gjenvinner rengjøres årlig.'] },
  { n: 'Monteringsanvisning bereder', c: ['315'], t: ['DV'], pages: ['Monteringsanvisning\nVarmtvannsbereder Prøve 200 L (oppdiktet)\nProdusent: Fiktiv Varme AS\nBerederen skal stå på et gulv med sluk.\nSikkerhetsventil monteres på kaldtvannsinntaket.\nVarmtvannsberederen fylles før strøm settes på.'] },
  { n: 'Samsvarserklæring heis', c: ['621'], t: ['SE'], pages: ['EU-samsvarserklæring\nVi erklærer at personheis Modell Test (oppdiktet)\nProdusent: Oppdiktet Heis AS\noppfyller kravene i heisdirektivet 2014/33/EU.\nHeisen er kontrollert før levering.\nSamsvar med EN 81-20 og EN 81-50.'] },
  { n: 'Testprotokoll sprinkler', c: ['332'], t: ['PK'], pages: ['Testprotokoll\nSprinkleranlegg – igangkjøring (oppdiktet prosjekt)\nSprinklersentral kontrollert og trykkprøvd.\nAlle sprinklerhoder er montert iht. tegning.\nProtokoll signert av utførende.'] },
  { n: 'Brukerveiledning varmepumpe', c: ['325'], t: ['DV'], pages: ['Brukerveiledning\nLuft-vann varmepumpe Demo 8 kW (oppdiktet)\nVarmepumpen styres fra panelet på innedelen.\nRengjør filteret i varmepumpen hver tredje måned.\nRadiatorer og gulvvarme kobles på samme krets.'] },
  { n: 'Vinduer og ytterdører', c: ['234'], pages: ['Monteringsanvisning\nVinduer og ytterdører (oppdiktet produsent)\nMontering av vindu i yttervegg\nBalkongdør og ytterdør leveres med karm og terskel.\nVinduer justeres etter montering.'] },
  { n: 'Garantibevis gulvbelegg', c: ['255'], t: ['PK'], pages: ['Garantibevis\nVinylbelegg Testgulv (oppdiktet)\nGarantien gjelder i 10 år for gulvbelegg lagt etter leggeanvisning.\nVinylbelegg rengjøres med nøytralt middel.'] },
  { n: 'Tegningsliste (ingen produkt)', c: [''], t: ['LI', ''], pages: ['Tegningsliste\nProsjekt: Oppdiktet skole\nTegningsnr  Tittel  Rev\nA-10-001  Plan 1. etasje  B\nA-10-002  Plan 2. etasje  A\nA-20-001  Snitt A-A  A'] },
  { n: 'Følgebrev (generelt)', c: [''], t: [''], pages: ['Følgebrev\nVedlagt oversendes dokumentasjon for prosjektet.\nTa kontakt ved spørsmål.\nMed vennlig hilsen\nOla Oppdiktet\nProsjektleder'] },
  { n: 'Skannet side (ingen tekst)', c: [''], t: [''], pages: [''] },
  { n: 'Datablad brannalarmsentral (ett ord)', c: ['542'], t: ['DA'], pages: ['Datablad\nBrannalarmsentral Testsentral 3000 (oppdiktet)\nProdusent: Demo Sikring AS\nProsjekt: Testprosjekt (oppdiktet)\nDrift og vedlikehold: kontroller filter hver 6. måned.\nBrannalarmsentralen har 4 sløyfer.'] },
  { n: 'Risikovurdering brannalarm og nødlys', no: ['234'], pages: ['Risikovurdering\nBrannalarmanlegg og nødlys – oppdiktet bygg\nRisiko: brannalarm ute av drift ved strømbrudd.\nTiltak: nødlys med batteri, brannalarm med reservestrøm.\nNødlys kontrolleres årlig.'] },
];

let wrong = [];
for (const d of DOCS) {
  const r = { pages: d.pages, title: '', n: d.pages.length };
  let o; try { o = D.analyze(r, {}); } catch (e) { wrong.push(d.n + ': crashed ' + e.message); continue; }
  const code = o.sc ? String(o.sc.k) : '', type = o.st ? String(o.st.k) : '';
  if (d.c && d.c.indexOf(code) < 0) wrong.push(d.n + ': code ' + (code || '–') + ', expected ' + d.c.map(x => x || 'none').join(' or '));
  if (d.no && d.no.indexOf(code) >= 0) wrong.push(d.n + ': must never get ' + code);
  if (d.t && d.t.indexOf(type) < 0) wrong.push(d.n + ': type ' + (type || '–') + ', expected ' + d.t.map(x => x || 'none').join(' or '));
  check(!(d.c && d.c.indexOf(code) < 0) && !(d.no && d.no.indexOf(code) >= 0) && !(d.t && d.t.indexOf(type) < 0), d.n + ' → ' + (code || 'no code') + ' / ' + (type || 'no type'));
}
if (wrong.length) console.log('WRONG:\n  ' + wrong.join('\n  '));
done();
