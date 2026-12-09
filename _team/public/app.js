/* Team (work.jplundberg.com) – meetings, actions and the team, end-to-end encrypted.
   How the keys work:
   - The team key (AES-GCM) encrypts every record on the device. The server never sees it.
   - Each member has their own key pair (ECDH P-256). The private key is locked with their passcode before it is
     stored on the server (so a new device can unlock with the passcode); on this device it is kept in IndexedDB.
   - An admin's device wraps the team key for a new member's public key when it approves them. Removing someone
     makes a new team key (a new "epoch") that only the others get.
   No part of /cmd is loaded here. */
/* the look: light by default, dark or "like the device" as a choice (JP 2026-11-19) – set before anything is drawn */
/* switching team (JP 2026-11-19 21:41): a short transition – the team's initials in a ring that draws itself, its name coming in letter by letter –
   shown on the click, kept through the reload (sessionStorage, the name only) and faded out once the new team is on screen */
window.__teamSwitch = function (name) {
  var old = document.getElementById('tSwitch'); if (old) old.remove();
  var nm = String(name || 'Team').slice(0, 60), ini = nm.split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase() || 'T';
  var esc = function (x) { return String(x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var el = document.createElement('div'); el.id = 'tSwitch'; el.className = 't-sw'; el.setAttribute('role', 'status');
  el.innerHTML = '<div class="t-sw-mark" aria-hidden="true"><svg viewBox="0 0 120 120"><circle class="t-sw-bg" cx="60" cy="60" r="52"></circle><circle class="t-sw-ring" cx="60" cy="60" r="52"></circle></svg><b>' + esc(ini) + '</b></div>' +
    '<p class="t-sw-name">' + nm.split('').map(function (c, i) { return '<span style="--i:' + i + '">' + (c === ' ' ? '&nbsp;' : esc(c)) + '</span>'; }).join('') + '</p>';
  el._t0 = Date.now();
  el.addEventListener('click', function () { el._skip = true; window.__teamSwitchDone(); });   /* a tap skips it */
  document.body.appendChild(el);
  return el;
};
/* it stays a little while when the page opens (JP 2026-11-19 22:32/22:33) – a tap skips it; tests (webdriver) don't wait */
var SW_MIN = navigator.webdriver ? 0 : 1100;   /* JP 22:33 'or a proper amount'; shortened 2026-11-26 (JP 20:55 – it felt slow when showing Team to someone): the ring and the name in about .7 s, then a short pause */
window.__teamSwitchDone = function () { var el = document.getElementById('tSwitch'); if (!el) return;
  if (!el._skip && !el.classList.contains('out')) { var left = SW_MIN - (Date.now() - (el._t0 || 0)); if (left > 0) { clearTimeout(el._wait); el._wait = setTimeout(window.__teamSwitchDone, left); return; } } if (el.classList.contains('out')) { if (Date.now() - (el._out || 0) > 300) el.remove(); return; } el.classList.add('out'); el._out = Date.now(); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 270); };   /* never left behind: a second call removes it */
(function () { var n = null; try { n = sessionStorage.getItem('team.switch'); sessionStorage.removeItem('team.switch'); if (!n && !navigator.webdriver && !/[?&#](join|j)=/.test(location.href)) n = localStorage.getItem('team.lastName') || 'Team'; } catch (e) {}
  if (n) { var go = function () { window.__teamSwitch(n); setTimeout(window.__teamSwitchDone, 12000); }; if (document.body) go(); else document.addEventListener('DOMContentLoaded', go); } })();
/* Team fits the screen by itself (JP 2026-11-25 14:52 "fully visible on every screen so I don't have to zoom", 14:53 "and a big tv"): unless a finger is
   the pointer, the whole page is scaled as one (CSS zoom on <html>) from the window's width and height – a low laptop a step smaller, a monitor a little,
   a big TV larger; it follows the window live. Phones, tablets and narrow windows keep today's size. No setting. */
(function () { var de = document.documentElement, mq = window.matchMedia ? matchMedia('(pointer: coarse)') : null, raf = 0;
  function fit() { raf = 0; var w = window.innerWidth, h = window.innerHeight, z = 1;
    if (!(mq && mq.matches) && w >= 900) z = Math.max(.9, Math.min(1.5, Math.min(w / 1440, h / 900)));   /* .9 at the least (JP 2026-11-29 22:25: .78 made a MacBook's text about 10 px) – a 12 px label stays about 11 px, a MacBook is nearly 1:1 */
    z = Math.round(z * 100) / 100; var v = z === 1 ? '' : String(z); if (!de.__pdf && de.style.zoom !== v) de.style.zoom = v;
    de.style.setProperty('--tvh', z === 1 ? '' : (h / z / 100).toFixed(2) + 'px');   /* vh doesn't follow the zoom: 1 % of the real window height (review 15) */
    de.classList.toggle('tz-wide', z < 1 && w < 1000 && w / z >= 1000); }   /* room for the PC layout once scaled (JP 2026-11-25 18:37) */
  fit(); window.addEventListener('resize', function () { if (!raf) raf = requestAnimationFrame(fit); }); if (mq && mq.addEventListener) mq.addEventListener('change', fit);
  window.__teamFit = fit; })();
(function () { function theme() { var t = 'light'; try { t = localStorage.getItem('team.theme') || 'light'; } catch (e) {} var dk = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dk ? 'dark' : 'light'); var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', dk ? '#0e0f11' : '#f6f6f8'); }
  theme(); window.__teamTheme = theme;
  /* each team's colours (JP 2026-11-23): an admin picks a palette; built from Oslo kommune's public colours (Punkt) – dark blue
     #2a2859, warm blue #1f42aa, dark green #034b45, green #43f8b6, yellow #f9c66b, red #ff8274, purple #e0adff, beige #d0bfae, blue #6fe9ff.
     Light accents carry text in dark blue (the design manual's rule); in dark mode the bright colour is the accent. */
  /* the design manual's ten colours (JP 2026-12-02 14:25). l: [text colour, its rgb, text on the colour, chosen tint, page, the colour], d: [bright accent, rgb, text on it, tint] */
  var DB = '#2a2859', DG = '#034b45';
  var PAL = {
    std: null,
    blue: { n: ['Blue', 'Blå'], sw: '#6fe9ff', l: [DB, '42, 40, 89', DB, 'rgba(111, 233, 255, .22)', '#f6f6f8', '#6fe9ff'], d: ['#6fe9ff', '111, 233, 255', DB, 'rgba(111, 233, 255, .14)'] },
    lblue: { n: ['Light blue', 'Lys blå'], sw: '#b3f5ff', l: [DB, '42, 40, 89', DB, 'rgba(179, 245, 255, .45)', '#f6f6f8', '#b3f5ff'], d: ['#b3f5ff', '179, 245, 255', DB, 'rgba(179, 245, 255, .14)'] },
    dgreen: { n: ['Dark green', 'Mørkegrønn'], sw: DG, l: [DG, '3, 75, 69', '#ffffff', 'rgba(67, 248, 182, .2)', '#f6f6f8', DG], d: ['#43f8b6', '67, 248, 182', DG, 'rgba(67, 248, 182, .14)'] },
    green: { n: ['Green', 'Grønn'], sw: '#43f8b6', l: [DG, '3, 75, 69', DG, 'rgba(67, 248, 182, .2)', '#f6f6f8', '#43f8b6'], d: ['#43f8b6', '67, 248, 182', DG, 'rgba(67, 248, 182, .14)'] },
    lgreen: { n: ['Light green', 'Lys grønn'], sw: '#c7f6c9', l: [DG, '3, 75, 69', DG, 'rgba(199, 246, 201, .5)', '#f6f6f8', '#c7f6c9'], d: ['#c7f6c9', '199, 246, 201', DG, 'rgba(199, 246, 201, .14)'] },
    yellow: { n: ['Yellow', 'Gul'], sw: '#f9c66b', l: [DB, '42, 40, 89', DB, 'rgba(249, 198, 107, .3)', '#f6f6f8', '#f9c66b'], d: ['#f9c66b', '249, 198, 107', DB, 'rgba(249, 198, 107, .15)'] },
    red: { n: ['Red', 'Rød'], sw: '#ff8274', l: [DB, '42, 40, 89', DB, 'rgba(255, 130, 116, .2)', '#f6f6f8', '#ff8274'], d: ['#ff8274', '255, 130, 116', DB, 'rgba(255, 130, 116, .15)'] },
    dbeige: { n: ['Dark beige', 'Mørk beige'], sw: '#d0bfae', l: [DB, '42, 40, 89', DB, 'rgba(208, 191, 174, .35)', '#f6f6f8', '#d0bfae'], d: ['#d0bfae', '208, 191, 174', DB, 'rgba(208, 191, 174, .15)'] },
    lbeige: { n: ['Light beige', 'Lys beige'], sw: '#f8f0dd', l: [DB, '42, 40, 89', DB, 'rgba(208, 191, 174, .3)', '#f6f6f8', '#f8f0dd'], d: ['#f8f0dd', '248, 240, 221', DB, 'rgba(248, 240, 221, .12)'] }
  };
  window.__teamPals = PAL;
  window.__teamPal = function (id) {
    var p = PAL[id] || null, st = document.getElementById('tPal');
    if (!p) { if (st) st.remove(); document.documentElement.removeAttribute('data-pal'); return; }
    if (!st) { st = document.createElement('style'); st.id = 'tPal'; document.head.appendChild(st); }
    st.textContent = ':root { --acc: ' + p.l[0] + '; --acc-fill: ' + p.l[5] + '; --acc-rgb: ' + p.l[1] + '; --acc-ink: ' + p.l[2] + '; --acc-soft: ' + p.l[3] + '; --bg: ' + p.l[4] + '; }\n' +
      ':root[data-theme="dark"] { --acc: ' + p.d[0] + '; --acc-fill: ' + p.d[0] + '; --acc-rgb: ' + p.d[1] + '; --acc-ink: ' + p.d[2] + '; --acc-soft: ' + p.d[3] + '; }';
    document.documentElement.setAttribute('data-pal', id);
  };
  try { var t0 = localStorage.getItem('team.cur') || 'team'; window.__teamPal(localStorage.getItem('team.pal.' + t0) || ''); } catch (e) {} if (window.matchMedia) try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme); } catch (e) {} })();

/* errors into cmd's error list (2026-11-20, JP): Team's own script errors, masked here (no numbers, no emails, never
   who it was), are sent to Team's server every few seconds and when the page closes; cmd's error list shows them as "Team". */
(function () {
  var Q = {}, T = 0, V = (((document.querySelector('script[src*="app.js"]') || {}).src || '').split('v=')[1] || '?').slice(0, 16);
  function mask(x) { return String(x == null ? '' : x).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '@').replace(/\d/g, '#').replace(/\s+/g, ' ').trim().slice(0, 200); }
  function add(k, m, a) {
    m = mask(m); if (!m || /ResizeObserver loop/.test(m)) return;
    var key = k + '|' + m + '|' + (a || ''), x = Q[key] || (Q[key] = { k: k, m: m, a: mask(a), p: (location.hash.split('=')[0] || '#').slice(0, 20), v: V, n: 0, t: 0 });
    x.n++; x.t = Date.now(); clearTimeout(T); T = setTimeout(send, 8000);
  }
  function send(keep) {
    var l = Object.keys(Q).map(function (k) { return Q[k]; }); if (!l.length || navigator.onLine === false) return Promise.resolve(0);
    Q = {}; var ua = navigator.userAgent;
    var body = { os: /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : 'other', br: /CriOS|Chrome\//.test(ua) ? 'Chrome' : /Firefox/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : 'other', w: Math.round(innerWidth / 10) * 10, errs: l };
    try { return fetch('/api/errlog', { method: 'POST', headers: { 'x-team': '1', 'x-tid': (function () { try { return localStorage.getItem('team.cur') || 'team'; } catch (e) { return 'team'; } })(), 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body), keepalive: !!keep }).then(function (r) { return r.ok ? l.length : 0; }, function () { return 0; }); } catch (e) { return Promise.resolve(0); }
  }
  window.addEventListener('error', function (e) { if (e && e.message) add('js', e.message, String(e.filename || '').split('/').pop().split('?')[0] + ':' + (e.lineno || 0)); });
  window.addEventListener('unhandledrejection', function (e) { var r = e && e.reason; add('promise', (r && r.message) || String(r), ''); });
  window.addEventListener('pagehide', function () { if (Object.keys(Q).length) send(true); });
  window.TeamErr = { add: add, send: send };
})();
(function () {
  'use strict';
  var nb = (function () { try { var v = localStorage.getItem('team.lang'); if (v) return v === 'nb'; } catch (e) {} return true; })();   /* Norwegian unless someone picks English themselves (JP 2026-11-24 21:56) */
  function L(en, no) { return nb ? no : en; }
  /* the app's own popups instead of the browser's grey boxes (window.Ask from /dc/filedrop.js – 2026-11-19) */
  /* the button says what happens – "Delete", not "OK" – like Documentation's own questions (review 17) */
  var SURE_V = [[/^(Delete|Slette)\b/, 'Delete', 'Slett'], [/^(Remove|Fjerne)\b/, 'Remove', 'Fjern'], [/^(Switch off|Slå av)\b/, 'Switch off', 'Slå av'], [/^(Empty|Tømme)\b/, 'Empty', 'Tøm'], [/^(Decline|Avslå)\b/, 'Decline', 'Avslå'], [/^(Stop sharing|Slutte å dele)\b/, 'Stop sharing', 'Slutt å dele'], [/^(Make a shared|Lage et felles)\b/, 'Make it', 'Lag det']];
  function sure(msg) { var v = SURE_V.filter(function (x) { return x[0].test(msg); })[0]; return window.Ask ? window.Ask.confirm(msg, { danger: true, ok: v ? L(v[1], v[2]) : undefined }) : Promise.resolve(window.confirm(msg)); }   /* native-ok: only if Ask is missing */
  function showText(msg, val) { if (window.Ask) window.Ask.prompt(msg, val, { ok: L('Close', 'Lukk') }); else window.prompt(msg, val); }   /* native-ok */
  document.documentElement.lang = nb ? 'nb' : 'en';
  var $app = document.getElementById('app');
  var ROLES = ['read', 'edit', 'approve', 'admin'];
  function roleName(r) { return { read: L('Can read', 'Kan lese'), edit: L('Can edit', 'Kan redigere'), approve: L('Can approve', 'Kan godkjenne'), admin: L('Admin', 'Admin') }[r] || r; }
  var S = { me: null, keys: {}, priv: null, recs: {}, raw: {}, seq: 0, locks: {}, members: [], requests: [], invites: [], edit: null, sheet: null, timer: 0, hb: 0 };
  window.__team = S;   /* for the tests */
  window.__teamDoc = function (key, p) { var h = JSON.parse(JSON.stringify(p)), ls = h.lines || []; delete h.lines; return putRec('dcp', drid('p', key, p.id), { key: key, p: h }, '', undefined, false, true).then(function () { return Promise.all(ls.map(function (l, i) { return putRec('dcl', drid('l', key, p.id, l.id), { key: key, pid: p.id, l: l, o: i }, '', undefined, false, true); })); }).then(function () { S.docGen = (S.docGen || 0) + 1; S.lastHtml = ''; draw(); }); };   /* for the tests */
  window.__teamPut = function (k, id, d) { return putRec(k, id, d, '', undefined, false, true); };
  window.__teamDel = function (id, bn) { return delRec(id, '', bn); };   /* for the tests – the same save as the app's own */
  /* which team: ?t= in the link (invites carry it), else the last one used here, else the first team ('team') */
  var TID = /^(team|[a-z0-9]{12})$/;
  S.tid = (function () { var q = new URLSearchParams(location.search).get('t'), v = null; try { v = localStorage.getItem('team.cur'); } catch (e) {} return TID.test(q || '') ? q : TID.test(v || '') ? v : 'team'; })();
  S.newTeam = new URLSearchParams(location.search).get('new') === '1';
  S.teams = [];
  function useTeam(id) { S.tid = id; try { localStorage.setItem('team.cur', id); } catch (e) {} }
  function goTeam(id) {
    var t = (S.teams || []).filter(function (x) { return x.id === id; })[0], nm = (t && t.name) || 'Team';
    try { sessionStorage.setItem('team.switch', nm); } catch (e) {}
    useTeam(id); closeSheet(); window.__teamSwitch(nm);
    setTimeout(function () { location.href = '/?t=' + id; }, window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650);
  }

  /* ---------- icons (inline, so nothing is fetched from elsewhere) ---------- */
  var IC = {
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/>', bld: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    dots: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    lcc: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    house: '<path d="M3 10.5 12 3l9 7.5V21H3z"/><path d="M9 21v-6h6v6"/>', wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>', rise: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    check: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 12l3 3 5-6"/>',
    team: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.8.4 5 2.8 5 5.8"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    docs: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13l2 2 4-4"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    swap: '<path d="M7 4L3 8l4 4"/><path d="M3 8h14"/><path d="M17 20l4-4-4-4"/><path d="M21 16H7"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.5h6V4M9 10h6M9 14h6M9 18h3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>'; }

  /* ---------- small helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function fmtDate(s, long) { if (!s) return ''; var d = new Date(s + 'T12:00:00'); if (isNaN(d)) return ''; return d.toLocaleDateString(nb ? 'nb-NO' : 'en-GB', long ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'short' }); }
  function fmtTime(t) { if (!t) return ''; var d = new Date(t); return d.toLocaleString(nb ? 'nb-NO' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  function ago(t) { if (!t) return L('Not yet', 'Ikke ennå'); var m = Math.round((Date.now() - t) / 60000); if (m < 10) return L('Now', 'Nå'); if (m < 60 * 20) return L('Today', 'I dag'); var dd = Math.round(m / 1440); return dd <= 1 ? L('Yesterday', 'I går') : L(dd + ' days ago', 'for ' + dd + ' dager siden'); }
  function rid() { return [].map.call(crypto.getRandomValues(new Uint8Array(10)), function (b) { return ('0' + b.toString(36)).slice(-2); }).join('').slice(0, 16); }
  function lines(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function nMembers(n) { return n === 1 ? L('1 member', '1 medlem') : L(n + ' members', n + ' medlemmer'); }
  /* the id of your own code list: the same on every device, from your e-mail (FNV-1a, two halves) */
  function lrnId() { return 'ln' + mineId().slice(2); }
  function hereId() { return 'hr' + mineId().slice(2); }   /* where you left off in Documentation (JP 2026-11-29 15:46) – only yours, follows you between devices */
  function mineId() { var e = String((S.me && S.me.email) || '').toLowerCase(), a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995; for (var i = 0; i < e.length; i++) { a = Math.imul(a ^ e.charCodeAt(i), 0x01000193) >>> 0; b = Math.imul(b ^ e.charCodeAt(i), 0x5bd1e995) >>> 0; } return 'mn' + ('0000000' + a.toString(16)).slice(-8) + ('0000000' + b.toString(16)).slice(-8); }
  function rank() { return S.me && S.me.member ? ROLES.indexOf(S.me.member.role) : -1; }
  function nameOf(em) { if (!em) return '—'; if (S.me && em === S.me.email) return L('You', 'Deg'); for (var i = 0; i < S.members.length; i++) if (S.members[i].email === em) return S.members[i].name; return em.split('@')[0]; }
  var toastT = 0;
  function toastOff() { var el = document.getElementById('toast'); if (el) el.classList.remove('on'); clearTimeout(toastT); }   /* «Lager PDF-en …» lay over the finished PDF */
  function toast(t) { var el = document.getElementById('toast'); el.textContent = t; el.classList.remove('undo'); el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('on'); }, 3200); }
  /* a delete is asked first and can be undone right after (JP 2026-11-24 21:56): the message gets an Angre button for 8 s */
  function undoToast(t, fn) { var el = document.getElementById('toast'); el.innerHTML = ''; el.appendChild(document.createTextNode(t + ' '));
    var b = document.createElement('button'); b.type = 'button'; b.className = 't-undo'; b.textContent = L('Undo', 'Angre'); el.appendChild(b); el.classList.add('on', 'undo'); clearTimeout(toastT);
    b.onclick = function () { el.classList.remove('on', 'undo'); clearTimeout(toastT); Promise.resolve(fn()).then(function () { toast(L('Undone', 'Angret')); }); };
    toastT = setTimeout(function () { el.classList.remove('on', 'undo'); }, 8000); }
  function typing() { var a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); }

  /* ---------- the server ---------- */
  function api(path, opt) {
    opt = opt || {};
    var init = { method: opt.method || 'GET', headers: { 'x-team': '1', 'x-tid': opt.tid || S.tid }, credentials: 'same-origin', cache: 'no-store' };
    if (path === 'me' && joinCode()) init.headers['x-join'] = joinCode();   /* the invite shows which team you're joining */
    if (opt.body !== undefined) { init.headers['content-type'] = 'application/json'; init.body = JSON.stringify(opt.body); }
    return fetch('/api/' + path, init).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { if (r.status === 401 && S.me) authGone(); var er = new Error(j.error || ('HTTP ' + r.status)); er.status = r.status; er.data = j; throw er; }
        return j;
      });
    }, function () { var er = new Error('offline'); er.offline = true; authProbe(); throw er; });
  }
  /* a request that "fails" with signal is usually Cloudflare's sign-in having run out: it sends every call to the e-mail page,
     and Team looked open (its saved copy) while nothing reached the server (JP 2026-11-25 22:37). Ask once in a while; if so, say it */
  var authAt = 0;
  function authProbe() {
    if (!navigator.onLine || Date.now() - authAt < 30000) return; authAt = Date.now();
    fetch('/api/me', { headers: { 'x-team': '1' }, credentials: 'same-origin', cache: 'no-store', redirect: 'manual' }).then(function (r) { if (r.type === 'opaqueredirect' || r.status === 401) authGone(); }, function () {});
  }
  function authGone() {
    if (document.getElementById('tAuthBar')) return;
    var b = document.createElement('div'); b.id = 'tAuthBar'; b.className = 't-authbar'; b.setAttribute('role', 'alert');
    b.innerHTML = '<span>' + L('Your sign-in has run out – nothing reaches the server until you sign in again.', 'Innloggingen har gått ut – ingenting når serveren før du logger inn igjen.') + '</span><button class="t-btn sm" type="button" data-act="signin">' + L('Sign in again', 'Logg inn igjen') + '</button>';
    document.body.appendChild(b);
  }
  function failMsg(e) {
    if (e && e.offline) return navigator.onLine ? L('Could not reach Team. Reload the page to sign in again.', 'Fikk ikke kontakt med Team. Last inn siden på nytt for å logge inn igjen.') : L('No connection – nothing was saved.', 'Ingen forbindelse – ingenting ble lagret.');
    if (e && e.status === 409) return L('Someone changed this meanwhile. It has been updated – try again.', 'Noen endret dette i mellomtiden. Det er oppdatert – prøv igjen.');
    if (e && e.status === 423) return L(nameOf(e.data && e.data.by) + ' is writing here right now.', nameOf(e.data && e.data.by) + ' skriver her akkurat nå.');
    if (e && e.status === 403) return L('Your role does not allow this.', 'Rollen din tillater ikke dette.');
    return L('Something went wrong. Try again.', 'Noe gikk galt. Prøv igjen.');
  }

  /* ---------- crypto ---------- */
  var C = crypto.subtle, TE = new TextEncoder(), TD = new TextDecoder();
  var EC = { name: 'ECDH', namedCurve: 'P-256' }, AES = { name: 'AES-GCM', length: 256 };
  function rnd(n) { return crypto.getRandomValues(new Uint8Array(n)); }
  function b64(buf) { var u = new Uint8Array(buf), s = ''; for (var i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function ub64(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function passKey(pass, salt) { return C.importKey('raw', TE.encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (base) { return C.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 310000, hash: 'SHA-256' }, base, AES, false, ['encrypt', 'decrypt']); }); }
  async function sealPriv(privKey, pass) { var salt = rnd(16), iv = rnd(12), k = await passKey(pass, salt); var raw = await C.exportKey('pkcs8', privKey); var ct = await C.encrypt({ name: 'AES-GCM', iv: iv }, k, raw); return { salt: b64(salt), iv: b64(iv), ct: b64(ct) }; }
  async function openPriv(blob, pass, extractable) { var k = await passKey(pass, ub64(blob.salt)); var raw = await C.decrypt({ name: 'AES-GCM', iv: ub64(blob.iv) }, k, ub64(blob.ct)); return C.importKey('pkcs8', raw, EC, !!extractable, ['deriveBits']); }
  async function keepPriv(extractableKey) { var raw = await C.exportKey('pkcs8', extractableKey); return C.importKey('pkcs8', raw, EC, false, ['deriveBits']); }
  async function pubOf(kp) { var j = await C.exportKey('jwk', kp.publicKey); return { kty: j.kty, crv: j.crv, x: j.x, y: j.y }; }
  async function hk(bits, info) { var k = await C.importKey('raw', bits, 'HKDF', false, ['deriveKey']); return C.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: TE.encode(info) }, k, AES, false, ['encrypt', 'decrypt']); }
  async function wrapFor(pubJwk, teamKey, e) {
    var pub = await C.importKey('jwk', pubJwk, EC, false, []);
    var eph = await C.generateKey(EC, true, ['deriveBits']);
    var bits = await C.deriveBits({ name: 'ECDH', public: pub }, eph.privateKey, 256);
    var k = await hk(bits, 'team-key-' + e), iv = rnd(12);
    var ct = await C.encrypt({ name: 'AES-GCM', iv: iv }, k, await C.exportKey('raw', teamKey));
    var epk = await C.exportKey('jwk', eph.publicKey);
    return { epk: { kty: epk.kty, crv: epk.crv, x: epk.x, y: epk.y }, iv: b64(iv), ct: b64(ct) };
  }
  async function unwrapTeam(w, priv, e) {
    var epk = await C.importKey('jwk', w.epk, EC, false, []);
    var bits = await C.deriveBits({ name: 'ECDH', public: epk }, priv, 256);
    var raw = await C.decrypt({ name: 'AES-GCM', iv: ub64(w.iv) }, await hk(bits, 'team-key-' + e), ub64(w.ct));
    return C.importKey('raw', raw, { name: 'AES-GCM' }, true, ['encrypt', 'decrypt']);
  }
  async function seal(obj, aad, e) { var iv = rnd(12); var ct = await C.encrypt({ name: 'AES-GCM', iv: iv, additionalData: TE.encode(aad) }, S.keys[e], TE.encode(JSON.stringify(obj))); return { iv: b64(iv), ct: b64(ct) }; }
  async function unseal(blob, aad, e) { var k = S.keys[e]; if (!k) return null; try { var pt = await C.decrypt({ name: 'AES-GCM', iv: ub64(blob.iv), additionalData: TE.encode(aad) }, k, ub64(blob.ct)); return JSON.parse(TD.decode(pt)); } catch (x) { return null; } }
  /* a short code both people can compare, so nobody can slip in a different key */
  async function checkCode(pub) { var h = new Uint8Array(await C.digest('SHA-256', TE.encode(pub.x + '.' + pub.y))); var s = [].map.call(h.slice(0, 4), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('').toUpperCase(); return s.slice(0, 4) + '-' + s.slice(4); }

  /* ---------- this device's keys (IndexedDB) ---------- */
  var dbp = null;
  function db() { return dbp || (dbp = new Promise(function (res, rej) { var q = indexedDB.open('team-keys', 1); q.onupgradeneeded = function () { q.result.createObjectStore('k'); }; q.onsuccess = function () { res(q.result); }; q.onerror = function () { rej(q.error); }; })); }
  function kop(mode, fn) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction('k', mode), st = t.objectStore('k'), r = fn(st); t.oncomplete = function () { res(r && r.result); }; t.onerror = function () { rej(t.error); }; }); }); }
  /* each team's keys have their own names here: the first team keeps the old ones, others are 't/<id>/…' */
  function kn(k) { return S.tid === 'team' ? k : 't/' + S.tid + '/' + k; }
  function mine(k) { return S.tid === 'team' ? !/^t\//.test(k) : k.indexOf('t/' + S.tid + '/') === 0; }
  function kget(k) { return kop('readonly', function (st) { return st.get(kn(k)); }); }
  function kset(k, v) { return kop('readwrite', function (st) { st.put(v, kn(k)); }); }
  /* signing out: everything Team kept on this device goes – the saved copy and every team's keys (JP 2026-11-26 08:32: a wrong e-mail
     signed out and Team opened as him from the saved copy) */
  function kwipe() { return kop('readwrite', function (st) { st.clear(); }); }
  function kclear() { return kop('readwrite', function (st) { var r = st.getAllKeys(); r.onsuccess = function () { r.result.forEach(function (k) { if (mine(String(k))) st.delete(k); }); }; }); }

  async function loadKeys() {
    var em = await kget('email').catch(function () { return null; });
    if (em !== S.me.email) { await kclear().catch(function () {}); return false; }
    var priv = await kget('priv'); if (!priv) return false;
    S.priv = priv;
    var ks = S.me.member.keys || {};
    for (var e in ks) {
      var k = S.keys[e] || await kget('tk:' + e);
      if (!k) { try { k = await unwrapTeam(ks[e], priv, e); await kset('tk:' + e, k); } catch (x) { continue; } }
      S.keys[e] = k;
    }
    return !!S.keys[S.me.team.epoch];
  }

  /* ---------- start ---------- */
  async function boot() {
    var q = new URLSearchParams(location.search);
    if (/^[a-f0-9]{32}$/.test(q.get('join') || '')) { try { sessionStorage.setItem('team.join', q.get('join')); } catch (e) {} }
    if (q.get('t') || q.get('join') || q.get('new')) history.replaceState(null, '', '/' + location.hash);
    var cache = null;
    try { S.teams = (await api('teams')).teams || []; } catch (e) { S.teams = []; if (e.offline) { cache = await kget('cache').catch(function () { return null; }); if (cache) { S.teams = cache.teams || []; S.offline = true; } } }
    /* the team kept here may be gone or not yours: go to one you are in (an invite link always wins) */
    if (!joinCode() && !S.newTeam && S.teams.length && !S.teams.some(function (t) { return t.id === S.tid; })) useTeam(S.teams[0].id);
    useTeam(S.tid);
    if (S.offline && !cache) cache = await kget('cache').catch(function () { return null; });
    if (S.offline && cache && cache.me) { S.me = cache.me; S.cache = cache; return route(); }
    try { S.me = await api('me'); } catch (e) { if (e.offline) { cache = await kget('cache').catch(function () { return null; }); if (cache && cache.me) { S.me = cache.me; S.cache = cache; S.offline = true; return route(); } } return screen('<h1>' + esc(L('Team', 'Team')) + '</h1><p>' + esc(failMsg(e)) + '</p><button class="t-btn" type="button" data-act="reload">' + L('Try again', 'Prøv igjen') + '</button>'); }
    route();
  }
  function joinCode() { try { return sessionStorage.getItem('team.join'); } catch (e) { return null; } }
  async function route() {
    var me = S.me;
    if (stillSignedIn(me)) return;
    if (S.newTeam && me.isOwner) return screenSetup(true);
    if (!me.team) return me.isOwner ? screenSetup() : screen('<h1>' + L('No team yet', 'Ingen team ennå') + '</h1><p>' + L('The team has not been set up yet.', 'Teamet er ikke satt opp ennå.') + '</p>');
    if (me.member) {
      var over = idleOver(); if (over) { S.lockedAfter = over; try { await kclear(); } catch (x) {} }   /* unused for longer than the team allows: the passcode again */
      if (!(await loadKeys())) return screenUnlock();
      try { sessionStorage.removeItem('team.join'); } catch (e) {}
      if (xOver()) return screenExpired();   /* the time an admin gave has run out: ask for more (JP 2026-12-02) */
      return startApp();
    }
    if (me.pending) return screenWaiting();
    if (joinCode()) return screenJoin();
    screen('<h1>' + esc(me.team.name || 'Team') + '</h1><p>' + L('You are signed in as ', 'Du er logget inn som ') + '<b>' + esc(me.email) + '</b>.</p><p>' + L('You are not in this team. Ask an admin for an invite link.', 'Du er ikke med i dette teamet. Be en admin om en invitasjonslenke.') + '</p><button class="t-btn ghost t-alt" type="button" data-act="signout">' + L('Sign in with another e-mail', 'Logg inn med en annen e-post') + '</button>');
  }
  /* out of this address and the account's login both, so the e-mail page comes back and another e-mail can be tried (JP 2026-11-25 22:01) */
  async function signOut() {
    /* JP 2026-11-26 07:24: going straight to the account's logout page showed Cloudflare's "Failed to log out" – the app's logout had
       already ended the session. So: leave this address, then open Team again. Cloudflare asks for the e-mail if the session is gone;
       if it still knows the same e-mail, the account's logout is opened once (then there is a session for it to end). */
    var u = ''; try { u = (await api('signout')).u || ''; } catch (x) {}
    try { await kwipe(); } catch (x) {}
    try { Object.keys(localStorage).forEach(function (k) { if (/^team\.(act|idle|lastName|tid)/.test(k)) localStorage.removeItem(k); }); } catch (x) {}
    try { await fetch('/cdn-cgi/access/logout', { credentials: 'same-origin', redirect: 'manual', cache: 'no-store' }); } catch (x) {}
    try { localStorage.setItem('team.signedout', JSON.stringify({ t: Date.now(), e: (S.me && S.me.email) || '', u: /^https:\/\/[\w.-]+\.cloudflareaccess\.com\/cdn-cgi\/access\/logout$/.test(u) ? u : '' })); sessionStorage.removeItem('team.outtried'); } catch (x) {}
    location.replace('/');
  }
  /* right after signing out: still the same e-mail = Cloudflare kept the session – end it on the account's page (once) */
  function stillSignedIn(me) {
    var o = null; try { o = JSON.parse(localStorage.getItem('team.signedout') || 'null'); } catch (x) {}
    if (!o || typeof o !== 'object') return false;
    var fresh = Date.now() - (o.t || 0) < 180e3, same = me && me.email && o.e && me.email === o.e, tried = false;
    try { tried = sessionStorage.getItem('team.outtried') === '1'; } catch (x) {}
    if (!fresh || !same || tried) { try { localStorage.removeItem('team.signedout'); } catch (x) {} return false; }
    try { sessionStorage.setItem('team.outtried', '1'); } catch (x) {}
    /* JP 2026-11-26 08:21: Cloudflare's "You successfully logged out" was a dead end – ask it to come back to Team (the e-mail page then) */
    location.replace(o.u ? o.u + '?returnTo=' + encodeURIComponent(location.origin + '/') : '/cdn-cgi/access/logout');
    return true;
  }
  function screen(html) { stopPoll(); $app.innerHTML = '<div class="t-screen">' + html + '</div>'; if (window.__teamSwitchDone) setTimeout(window.__teamSwitchDone, 250); }
  function passFields() {
    return '<label class="t-lbl">' + L('Choose a passcode (at least 8 characters)', 'Velg en kode (minst 8 tegn)') + '<input name="pass" type="password" autocomplete="new-password" minlength="8" required></label>' +
      '<label class="t-lbl">' + L('Passcode again', 'Koden en gang til') + '<input name="pass2" type="password" autocomplete="new-password" minlength="8" required></label>' +
      '<p class="t-small">' + L('It unlocks Team on a new phone or computer. Nobody else can see it or get it back – keep it in your password manager.', 'Den låser opp Team på en ny telefon eller datamaskin. Ingen andre kan se den eller hente den tilbake – ta vare på den i passordbehandleren din.') + '</p>';
  }
  function checkPass(f) {
    if (f.pass.value.length < 8) return L('The passcode needs at least 8 characters.', 'Koden må ha minst 8 tegn.');
    if (f.pass.value !== f.pass2.value) return L('The two passcodes are not the same.', 'De to kodene er ikke like.');
    return '';
  }
  function screenSetup(isNew) {
    var others = S.teams.filter(function (t) { return t.ready && t.role; });
    screen((others.length ? '<div class="t-top"><button class="t-back" type="button" data-act="teams">' + ic('back') + L('Your teams', 'Teamene dine') + '</button></div>' : '') +
      '<h1>' + (isNew ? L('New team', 'Nytt team') : L('Set up your team', 'Sett opp teamet ditt')) + '</h1><p>' + (isNew ? L('A team of its own: its own members, invites, key and records. Nobody in your other teams sees it.', 'Et eget team: egne medlemmer, invitasjoner, nøkkel og innhold. Ingen i de andre teamene dine ser det.') : L('Only you can do this, once. Then you invite the others.', 'Bare du kan gjøre dette, én gang. Så inviterer du de andre.')) + '</p>' +
      '<form class="t-form" data-form="setup"><label class="t-lbl">' + L('Team name', 'Navn på teamet') + '<input name="team" required maxlength="60" value="' + (isNew ? '' : 'Team') + '" placeholder="' + L('e.g. Made-up school project', 'f.eks. Oppdiktet skoleprosjekt') + '"></label>' +
      '<label class="t-lbl">' + L('Your name as the team sees it', 'Navnet ditt slik teamet ser det') + '<input name="name" required maxlength="60" autocomplete="name"></label>' + passFields() +
      '<p class="t-err" id="err"></p><button class="t-btn wide" type="submit">' + L('Create the team', 'Lag teamet') + '</button></form>');
  }
  function screenJoin() {
    screen('<h1>' + L('Join ', 'Bli med i ') + esc(S.me.team.name) + '</h1><p>' + L('Signed in as ', 'Logget inn som ') + '<b>' + esc(S.me.email) + '</b></p>' +
      '<form class="t-form" data-form="join"><label class="t-lbl">' + L('Your name as the team sees it', 'Navnet ditt slik teamet ser det') + '<input name="name" required maxlength="60" autocomplete="name"></label>' + passFields() +
      '<p class="t-err" id="err"></p><button class="t-btn wide" type="submit">' + L('Ask to join', 'Be om å bli med') + '</button></form>');
  }
  async function screenWaiting() {
    var code = await checkCode(S.me.pending.pub);
    screen('<h1>' + L('Waiting for approval', 'Venter på godkjenning') + '</h1><p>' + L('An admin has been told. This page opens by itself when you are approved.', 'En admin har fått beskjed. Siden åpner seg selv når du er godkjent.') + '</p>' +
      '<p class="t-small">' + L('Your check code – the admin sees the same one:', 'Kontrollkoden din – admin ser den samme:') + '</p><p class="t-code" id="checkCode">' + code + '</p>' +
      '<button class="t-btn ghost sm" type="button" data-act="withdraw">' + L('Withdraw my request', 'Trekk tilbake forespørselen') + '</button>');
    S.timer = setInterval(async function () {
      try { var me = await api('me'); if (me.member) { stopPoll(); S.me = me; route(); } else if (!me.pending) { stopPoll(); S.me = me; route(); } } catch (e) {}
    }, 5000);
  }
  function teamsBack() { return S.teams.length > 1 ? '<div class="t-top"><button class="t-back" type="button" data-act="teams">' + ic('back') + L('Your teams', 'Teamene dine') + '</button></div>' : ''; }
  function screenUnlock() {
    var la = S.lockedAfter ? (LOCKS.filter(function (o) { return o[0] === S.lockedAfter; })[0] || null) : null;
    screen(teamsBack() + '<p class="t-small">' + esc(S.me.team.name) + '</p><h1>' + L('Unlock Team on this device', 'Lås opp Team på denne enheten') + '</h1>' + (la ? '<p class="t-locknote">' + L('Locked after ' + la[1] + ' without use – the team asks for the passcode again.', 'Låst etter ' + la[2] + ' uten bruk – teamet ber om koden igjen.') + '</p>' : '') + '<p>' + L('Type your Team passcode once. After that this device remembers it.', 'Skriv inn Team-koden din én gang. Etter det husker denne enheten den.') + '</p>' +
      '<form class="t-form" data-form="unlock"><label class="t-lbl">' + L('Passcode', 'Kode') + '<input name="pass" type="password" autocomplete="current-password" required></label>' +
      '<p class="t-err" id="err"></p><button class="t-btn wide" type="submit">' + L('Unlock', 'Lås opp') + '</button>' +
      '<p class="t-small">' + L('Forgot it? An admin can remove you and send a new invite.', 'Glemt den? En admin kan fjerne deg og sende en ny invitasjon.') + '</p></form>');
  }

  async function onSetup(f) {
    var err = checkPass(f); if (err) return setErr(err);
    busy(f, true);
    try {
      var kp = await C.generateKey(EC, true, ['deriveBits']), tk = await C.generateKey(AES, true, ['encrypt', 'decrypt']);
      var pub = await pubOf(kp);
      if (S.newTeam) { useTeam((await api('teams', { method: 'POST', body: {} })).id); S.newTeam = false; }
      await api('setup', { method: 'POST', body: { name: f.team.value.trim(), me: { name: f.name.value.trim(), pub: pub, priv: await sealPriv(kp.privateKey, f.pass.value), wrap: await wrapFor(pub, tk, 1) } } });
      await kset('email', S.me.email); await kset('priv', await keepPriv(kp.privateKey)); await kset('tk:1', tk);
      try { S.teams = (await api('teams')).teams || S.teams; } catch (x) {}
      S.me = await api('me'); route();
    } catch (e) { busy(f, false); setErr(failMsg(e)); }
  }
  async function onJoin(f) {
    var err = checkPass(f); if (err) return setErr(err);
    busy(f, true);
    try {
      var kp = await C.generateKey(EC, true, ['deriveBits']);
      await api('join', { method: 'POST', body: { code: joinCode(), name: f.name.value.trim(), pub: await pubOf(kp), priv: await sealPriv(kp.privateKey, f.pass.value) } });
      await kclear(); await kset('email', S.me.email); await kset('priv', await keepPriv(kp.privateKey));
      try { sessionStorage.removeItem('team.join'); } catch (x) {}
      S.me = await api('me'); route();
    } catch (e) {
      busy(f, false);
      if (e.status === 410) { try { sessionStorage.removeItem('team.join'); } catch (x) {} return setErr(L('This invite has run out or was already used. Ask for a new one.', 'Denne invitasjonen er utløpt eller allerede brukt. Be om en ny.')); }
      setErr(failMsg(e));
    }
  }
  async function onUnlock(f) {
    busy(f, true);
    try {
      var priv = await openPriv(S.me.member.priv, f.pass.value, false);
      await kclear(); await kset('email', S.me.email); await kset('priv', priv);
      try { localStorage.setItem('team.act.' + S.tid, String(Date.now())); } catch (x) {} S.lockedAfter = 0;
      if (await loadKeys()) return startApp();
      busy(f, false); setErr(L('Your key for the team is missing. Ask an admin.', 'Nøkkelen din til teamet mangler. Spør en admin.'));
    } catch (e) { busy(f, false); setErr(e && e.status ? failMsg(e) : L('Wrong passcode.', 'Feil kode.')); }
  }
  function setErr(t) { var el = document.getElementById('err') || document.querySelector('.t-sheet .t-err'); if (el) el.textContent = t; }
  function busy(f, on) { [].forEach.call(f.querySelectorAll('button, input, select, textarea'), function (x) { x.disabled = on; }); }

  /* ---------- the app ---------- */
  async function startApp() {
    document.documentElement.classList.add('unlocked'); S.unlocked = true; actAt = 0; usedNow(); waitChip(); flush().catch(function () {}); loadRq();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(function () {});
    /* start from the saved copy and ask only for what changed (audit 2026-11-29: every start downloaded the whole team) – everything again
       only when the key, your access or the copy's format changed, or the copy is older than 25 days (deleted marks are kept 30) */
    try { await Promise.all([loadAccess(), loadMembers()]); var c0 = S.cache || await kget('cache').catch(function () { return null; });
      if (c0 && c0.f === 2 && c0.seq && c0.raw && c0.me && c0.me.email === S.me.email && c0.me.team && c0.me.team.epoch === S.me.team.epoch && c0.acc === accStamp() && Date.now() - (c0.full || 0) < 25 * 864e5) {
        S.fullAt = c0.full; await fromRaw(c0.raw, c0.seq); await pull(false); } else await pull(true);
      S.offline = false; if (rank() >= 3 && !S.nsChk) { S.nsChk = 1; setTimeout(myNsLoad, 3000); }   /* your code list on the account (#17) */
      S.offline = false; if (rank() >= 3 && !S.tagged) { S.tagged = 1; setTimeout(function () { tagOld().catch(function () {}); }, 3000); } }
    catch (e) {
      var c = S.cache || await kget('cache').catch(function () { return null; });
      if (!c || !e.offline) throw e;
      S.offline = true; S.members = c.members || []; await fromRaw(c.raw || [], c.seq || 0);
      toast(L('No signal – showing what was here last. Changes wait and are sent later.', 'Ingen dekning – viser det som var her sist. Endringer venter og sendes senere.'));
    }
    draw();
    stopPoll();
    S.timer = setInterval(function () { if (document.visibilityState === 'visible') refresh(); }, 15000);
  }
  function stopPoll() { clearInterval(S.timer); S.timer = 0; }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && S.timer) refresh(); });
  async function refresh() {
    try {
      flush().catch(function () {});
      var before = S.seq, ep = S.me.team.epoch;
      await pull(false); if (S.offline) { S.offline = false; S.me = await api('me').catch(function () { return S.me; }); }
      if (xMe() && Date.now() - (S.meAt || 0) > 120000) { S.meAt = Date.now(); var me0 = await api('me').catch(function () { return null; }); if (me0 && me0.member) { var was = JSON.stringify([S.me.member.until, S.me.member.ask, S.me.member.xd]); S.me = me0; if (JSON.stringify([me0.member.until, me0.member.ask, me0.member.xd]) !== was) S.stale = true; } }   /* an admin's answer about your time shows without a reload */
      if (S.tab() === 'team' || rank() >= 3) await loadMembers();
      var st0 = accStamp(); await loadAccess();
      if (S.me.team.epoch !== ep) { S.me = await api('me'); await loadKeys(); await pull(true); }
      else if (accStamp() !== st0) await pull(true);   /* your access changed: what you may see is fetched again */
      if (S.docsDirty) autoDone().catch(function () {});
      if (S.tab() === 'docs' && !S.edit) { if (S.docsDirty) { S.docsDirty = false; window.dispatchEvent(new Event('tools:change')); } }
      else if (!typing() && !S.sheet && !S.edit) { if (S.seq !== before || S.stale || Date.now() - (S.pollDraw || 0) > 60000) { S.stale = false; S.pollDraw = Date.now(); draw(); } }   /* only when something changed – or once a minute for times like "5 min ago" (audit 2026-11-29) */ else if (S.seq !== before) S.stale = true;
    } catch (e) { if (e.status === 403) { S.me = await api('me').catch(function () { return S.me; }); if (!S.me.member || xOver()) { stopPoll(); route(); } } }
  }
  async function fromRaw(raw, seq) { await pull(true, { recs: raw, seq: seq, epoch: S.me.team.epoch, locks: {} }, true); }
  async function pull(all, given, quiet) {
    var j = given || await api('recs?since=' + (all ? 0 : S.seq)), keep = S.recs;
    LIX = null; if (all) { S.recs = {}; S.raw = {}; if (!given) S.fullAt = Date.now(); }
    /* a record this device is still sending keeps what was changed here – an answer to an earlier poll never puts the older copy back
       (2026-11-29: files added while a save was on its way vanished, and the next save sent the list without them) */
    var mine = function (id) { return S.pend && S.pend[id] > 0 && keep[id] && keep[id].d; };
    for (var i = 0; i < j.recs.length; i++) {
      var r = j.recs[i]; if (!all && keep[r.id] && keep[r.id].v > r.v) continue;   /* an answer to a poll asked before this device's own save came back: the older copy never goes over the newer one (2026-12-05 – a plan change showed, went away and the next save was turned down; the «Del i to» test failed now and then) */
      S.raw[r.id] = r.del ? { id: r.id, k: r.k, v: r.v, t: r.t, by: r.by, del: 1, seq: r.seq, g: r.g, cb: r.cb } : r;   /* a deleted one keeps only its mark, also on the device */
      if (DK[r.k]) { S.docsDirty = true; S.docGen++; }
      if (mine(r.id)) { LIX = null; S.recs[r.id] = keep[r.id]; continue; }
      if (r.del) { LIX = null; S.recs[r.id] = { id: r.id, k: r.k, v: r.v, t: r.t, by: r.by, del: 1 }; continue; }
      var d = await unseal(r, r.id + '|' + r.k + '|' + r.e, r.e);
      LIX = null; S.recs[r.id] = { id: r.id, k: r.k, v: r.v, t: r.t, by: r.by, e: r.e, d: d, locked: !d, seq: r.seq };
      if (!all && r.by !== S.me.email && r.k === 'action' && d && d.owner === S.me.email && !d.done) notifyMe(L('New action for you', 'Ny oppgave til deg'), d.text);
    }
    if (window.TeamLcc && j.recs.some(function (r) { return /^(bld|lcc|lpf|insp|inf)$/.test(r.k); })) setTimeout(function () { window.TeamLcc.refresh(); }, 0);   /* LCC reads the register, the LCCs and the befaringer again */
    S.seq = j.seq; S.locks = j.locks || {};
    if (j.epoch !== S.me.team.epoch) S.me.team.epoch = j.epoch;
    if (!given) saveCache();
    if (!given) await regPull(all).catch(function () {});   /* the shared building register, if this team has one */
    if (all && !given && rank() >= 3 && !S.tagged) { S.tagged = 1; setTimeout(function () { tagOld().catch(function () {}); }, 3000); }   /* an admin tags older files once */
  }
  /* ---------- access (JP 2026-11-16): what each role may do in Documentation, and someone's own role on one project. The Worker
     checks the same rules on every write and sends nobody a project they have no access to; this only draws the buttons. ---------- */
  var ACTS = [['newp', 'New projects', 'Lage nye prosjekter', 'edit'], ['delp', 'Delete projects', 'Slette prosjekter', 'admin'], ['edit', 'Choose types and change the list', 'Velge typer og endre listen', 'edit'],
    ['send', 'Send requirements to the contractor', 'Sende krav til entreprenør', 'edit'], ['import', 'Import delivered files', 'Importere leverte filer', 'edit'], ['na', 'Mark “Not relevant”', 'Merke «Ikke relevant»', 'edit'],
    ['approve', 'Approved / Not approved', 'Godkjent / Ikke godkjent', 'approve'],
    ['types', 'Own project types', 'Egne prosjekttyper', 'admin'], ['rules', 'Client checklists and naming rules', 'Sjekklister og navneregler', 'admin'],
    ['codes', 'The team’s code list in file naming', 'Teamets kodeliste i navngiving', 'admin'],
    ['insp', 'Make and change inspections', 'Lage og endre befaringer', 'edit'], ['delinsp', 'Delete an inspection', 'Slette en befaring', 'admin'], ['inspns', 'Own building parts and places in inspections', 'Egne bygningsdeler og steder i befaringer', 'edit'],
    ['lcc', 'Make and change LCC', 'Lage og endre LCC', 'edit'], ['dellcc', 'Delete an LCC', 'Slette en LCC', 'admin'], ['bld', 'Add and change buildings in the register', 'Legge til og endre bygg i registeret', 'edit'], ['delbld', 'Delete buildings from the register', 'Slette bygg fra registeret', 'admin'],
    ['drift', 'Components, inspections and checks – make, change, mark done', 'Anlegg, ettersyn og kontroller – lage, endre, merke utført', 'edit'], ['deldrift', 'Delete components and inspections', 'Slette anlegg og ettersyn', 'admin'], ['dd', 'Buying and selling (technical DD)', 'Kjøp og salg (teknisk DD)', 'approve'], ['deldd', 'Delete a buying or selling case', 'Slette en sak i Kjøp og salg', 'admin'], ['fdlist', 'The team’s lists: inspection types, lifetimes, the DD template', 'Teamets lister: ettersynstyper, levetider, DD-mal', 'admin']];   /* FDVU (JP 2026-12-04 22:40) */   /* LCC and the building register (JP 2026-12-03 12:29: shown on the Roles card) */
  S.acc = { m: {}, pp: {}, tr: {}, wr: { r: [], p: {} }, gr: {}, tp: [] };
  function accOf(j) { return { m: j.m || {}, pp: j.pp || {}, tr: j.tr || {}, wr: { r: (j.wr && j.wr.r) || [], p: (j.wr && j.wr.p) || {} }, lcc: j.lcc === 'open' ? 'open' : 'admin', gr: j.gr || {}, tp: j.tp || [], an: j.an || {}, gn: j.gn || null, reg: j.reg || '' }; }
  /* ---------- roles as one grid (JP 2026-12-07 21:02, preview https://claude.ai/artifact/DbqebCpSuoHmsCgb6kGTbg): a level per menu area and, opened, per tab.
     The same rules as the Worker's gKey/roleIn – someone with no grid yet keeps the rules from before, until an admin saves Roller. ---------- */
  var GLV = ['none', 'read', 'edit', 'approve', 'own'], GL2R = { none: 'none', read: 'read', edit: 'edit', approve: 'approve', own: 'admin' };
  var GAR = [['meet', 'Meetings', 'Møter', [], 'meeting templates', 'møtemaler'], ['act', 'Actions', 'Oppgaver', [], 'deleting others’ actions', 'slette andres oppgaver'],
    ['fo', 'Management', 'Forvaltning', [['fo.reg', 'Properties and buildings', 'Eiendommer og bygg'], ['fo.lov', 'Required by law', 'Lovpålagt'], ['fo.kost', 'Costs per year', 'Kostnader per år'], ['fo.ks', 'Buying and selling', 'Kjøp og salg'], ['fo.rap', 'Reports', 'Rapporter']], 'the DD template and deleting buildings', 'DD-malen og sletting av bygg'],
    ['drift', 'Operation', 'Drift', [['dr.et', 'Inspections and checks', 'Ettersyn og kontroller'], ['dr.av', 'Deviations', 'Avvik'], ['dr.ao', 'Work orders', 'Arbeidsordrer'], ['dr.an', 'Components', 'Anlegg'], ['dr.avt', 'Agreements', 'Avtaler'], ['dr.en', 'Energy', 'Energi']], 'check types, deviation types, lifetimes, contractors and energy norms', 'ettersynstyper, avvikstyper, levetider, leverandører og energinormer'],
    ['vh', 'Maintenance', 'Vedlikehold', [['vh.insp', 'Inspections', 'Befaringer'], ['vh.plan', 'Maintenance plan', 'Vedlikeholdsplan']], 'photo names, places and own building parts', 'bildenavn, steder og egne bygningsdeler'],
    ['ut', 'Development', 'Utvikling', [['ut.lcc', 'LCC', 'LCC'], ['ut.kal', 'Calculation NS 3453', 'Kalkyle NS 3453']], 'the LCC price list and deleting an LCC', 'prislista for LCC og sletting av LCC'],
    ['docs', 'Documentation', 'Dokumentasjon', [['dc.doc', 'Projects', 'Prosjekter'], ['dc.files', 'Uploads', 'Opplastinger']], 'document types, code lists, naming rules and checklists', 'dokumenttyper, kodelister, navneregler og sjekklister']];
  var GT = {}, GTAB = {}; GAR.forEach(function (a) { GT[a[0]] = a[3].map(function (t) { GTAB[t[0]] = a[0]; return t[0]; }); });
  var GAPP = { fo: 1, docs: 1 }, GPRJ = /^(docs|insp|dc\.doc|dc\.files|vh\.insp)$/;   /* Godkjenne means something only there; "only chosen projects" is for Dokumentasjon and Befaringer */
  function gMax(l) { return l.reduce(function (m, v) { return GLV.indexOf(v) > GLV.indexOf(m) ? v : m; }, 'none'); }
  function gTab(gr, t) { var v = gr.t && gr.t[t]; if (GLV.indexOf(v) >= 0) return v; var a = gr.a && gr.a[GTAB[t]]; return GLV.indexOf(a) >= 0 ? a : 'none'; }
  function gArea(gr, a) { return GT[a].length ? gMax(GT[a].map(function (t) { return gTab(gr, t); })) : (GLV.indexOf(gr.a && gr.a[a]) >= 0 ? gr.a[a] : 'none'); }
  function gKey(gr, k) {
    if (GTAB[k]) return gTab(gr, k); if (GT[k]) return gArea(gr, k);
    if (k === 'insp') return gTab(gr, 'vh.insp'); if (k === 'lcc') return gMax(['vh.plan', 'ut.lcc', 'ut.kal'].map(function (t) { return gTab(gr, t); }));
    if (k === 'reg') return gMax(Object.keys(GTAB).filter(function (t) { return t !== 'dc.files'; }).map(function (t) { return gTab(gr, t); }));
    var m = gMax(Object.keys(GT).map(function (a) { return gArea(gr, a); })); return m === 'own' ? 'approve' : m === 'none' ? 'read' : m;
  }
  function gLeg(k) { return GTAB[k] ? (GTAB[k] === 'vh' ? (k === 'vh.insp' ? 'insp' : 'lcc') : GTAB[k] === 'ut' ? 'lcc' : GTAB[k]) : k === 'reg' ? '-' : k; }
  function grOf(email, A) { A = A || S.acc; return (A.gr && A.gr[email]) || null; }
  function myGr() { var me = S.me && S.me.member; return me && me.role !== 'admin' && S.me.email ? grOf(S.me.email) : null; }
  /* LCC and Settings → Bygg (JP 2026-12-03 11:35): admins only until an admin opens them – the Worker sends and takes those records only then */
  function lccSees() { return rank() >= 3 || (!!S.acc && S.acc.lcc === 'open' && roleIn('', 'lcc') !== 'none'); }   /* open (Settings → Byggregisteret), and their level for the plan / LCC isn't Ingen */
  function regSees() { return myGr() ? S.acc.lcc === 'open' && roleIn('', 'reg') !== 'none' : lccSees(); }   /* the building register: everyone who works in an area that uses buildings */   /* open, and not No access on LCC in their work role (JP 2026-12-03 12:29) */
  async function loadAccess() { try { var j = await api('access'); S.acc = accOf(j); } catch (e) {} }
  /* work roles (JP 2026-11-30 17:53–17:55): a preset role from the team's list or one of a person's own; each gives a level in Documentation and in Befaringer */
  var WAREA = function (a) { return /^(drift|deldrift|fdlist)$/.test(a) ? 'drift' : /^(dd|deldd)$/.test(a) ? (myGr() ? 'fo.ks' : 'fo') : /^(insp|delinsp|inspns)$/.test(a) ? 'insp' : /^(lcc|dellcc)$/.test(a) ? 'lcc' : a === 'delbld' && myGr() ? 'fo.reg' : /^(bld|delbld)$/.test(a) ? 'reg' : 'docs'; }, WLV = ['read', 'edit', 'approve'], WLVN = ['none'].concat(WLV);
  /* the menu areas a work role gives a level in; 'none' (Ikke tilgang) takes the area out of their menu and the server sends nothing from it (JP 2026-12-01 15:19–15:29) */
  var WAREAS = [['meet', 'Meetings', 'Møter'], ['act', 'Actions', 'Oppgaver'], ['insp', 'Inspections', 'Befaringer'], ['docs', 'Documentation', 'Dokumentasjon'], ['lcc', 'Maintenance', 'Vedlikehold'], ['drift', 'Operation', 'Drift'], ['fo', 'Management', 'Forvaltning']];   /* FDVU (JP 2026-12-04): Drift and Forvaltning are areas of their own – Can read until a work role gives more */   /* LCC's level counts once LCC is opened (Settings → Bygg) */
  function wareasOn() { return WAREAS.filter(function (w) { return w[0] !== 'lcc' || (S.acc && S.acc.lcc === 'open'); }); }   /* LCC in an invite or a request only once it is open */
  function wrOf(email, A) { A = A || S.acc; var w = A.wr || {}, p = (w.p || {})[email]; if (!p) return null; return typeof p === 'string' ? (w.r || []).filter(function (x) { return x.id === p; })[0] || null : p; }
  function wlv(email, ar, A) { var r = wrOf(email, A), v = r && r.lv ? r.lv[ar] : ''; return WLVN.indexOf(v) >= 0 ? v : ''; }
  function wrName(email) { if (S.acc.an && S.acc.an[email]) return S.acc.an[email]; var g = grOf(email) || (S.acc.gn && S.acc.gn[email] !== undefined ? { n: S.acc.gn[email] } : null); if (g) return g.n || ''; var r = wrOf(email); return r ? r.n : ''; }
  /* what decides which records the server sends you: your role, your project roles and team access */
  function accStamp() { var e = S.me && S.me.email; if (grOf(e)) return JSON.stringify([S.me && S.me.member && S.me.member.role, grOf(e)]); return JSON.stringify([S.me && S.me.member && S.me.member.role, S.acc.pp[e] || {}, S.acc.tr[e] || ''].concat(WAREAS.some(function (w) { return wlv(e, w[0]) === 'none'; }) ? [WAREAS.map(function (w) { return wlv(e, w[0]) === 'none' ? 1 : 0; }).join('')] : [])); }   /* an area taken away or given back changes what the server sends */
  function accMin(a, A) { A = A || S.acc; var d = ACTS.filter(function (x) { return x[0] === a; })[0]; return (A.m && A.m[a]) || (d ? d[3] : 'edit'); }
  function gOfRaw(raw) { return raw ? drid('g', raw) : ''; }
  function roleIn(g, ar) { var me = S.me && S.me.member; if (!me) return 'none'; if (me.role === 'admin') return 'admin';
    var gr = myGr(); if (gr) { var k = ar || 'docs'; if (gr.lim && GPRJ.test(k) && !(g && (gr.pl || []).indexOf(g) >= 0)) return 'none'; return GL2R[gKey(gr, k)] || 'none'; }
    ar = gLeg(ar || 'docs'); var pp = S.acc.pp[S.me.email] || {}; if (g && pp[g]) return pp[g]; return S.acc.tr[S.me.email] === 'none' ? 'none' : wlv(S.me.email, ar || 'docs') || (/^(drift|fo)$/.test(ar || '') ? 'read' : me.role); }
  function canDo(a, raw, own, tk) { if (a === 'see' || a === 'tools') return true; var r = roleIn(gOfRaw(raw), tk && myGr() && !/^(fdlist|delbld)$/.test(a) ? tk : WAREA(a));   /* tk: the tab it happens in (Drift, Forvaltning) */ return r !== 'none' && (ROLES.indexOf(r) >= ROLES.indexOf(accMin(a)) || ownDel(a, r, own)); }
  /* deleting what you made yourself (JP 2026-12-02 22:22 "they should be able to delete what they have created themselves"): Kan redigere and up may delete a project or befaring they started,
     even when the matrix keeps deleting for admins – the Worker checks the same (`cb` on the record, the one who first saved it; an older record never changed since reads its writer) */
  function madeBy(id) { var w = S.raw[id]; return w ? w.cb || (w.v === 1 ? w.by : '') : ''; }
  function ownDel(a, r, own) { if (!/^(delp|delinsp|deldrift|deldd)$/.test(a) || !own || ROLES.indexOf(r) < 1) return false; var ids = [].concat(own).filter(Boolean); return ids.length > 0 && ids.every(function (id) { return !S.raw[id] || madeBy(id) === S.me.email; }) && ids.some(function (id) { return S.raw[id]; }); }
  /* may this person see a menu area? Admins always; 'Ikke tilgang' in their work role hides it – unless a project of their own lives there */
  function anyPP() { var pp = S.acc.pp[S.me.email] || {}; return Object.keys(pp).some(function (g) { return pp[g] && pp[g] !== 'none'; }); }
  function sees(ar) { var me = S.me && S.me.member; if (!me || me.role === 'admin') return true; var gr = myGr(); if (gr && gr.lim && (ar === 'docs' || ar === 'insp')) return (gr.pl || []).length > 0 && gKey(gr, ar) !== 'none'; if (roleIn('', ar) !== 'none') return true; return (ar === 'docs' || ar === 'insp') && anyPP(); }
  function canA(ar) { var r = roleIn('', ar); return r !== 'none' && ROLES.indexOf(r) >= 1; }   /* may write meetings / actions: the work role's level there, else the team role */
  function ownProjectRole() { var pp = S.acc.pp[S.me.email] || {}; return Object.keys(pp).some(function (g) { return ROLES.indexOf(pp[g]) >= 1; }); }
  /* the projects for the access card: one per group (requirements and their control project are one) */
  function accProjects() {
    var out = {}; Object.keys(S.recs).forEach(function (id) { var r = S.recs[id]; if (!r || r.del || r.k !== 'dcp' || !r.d || !r.d.p) return; var raw = r.d.key === 'dctl' && r.d.p.krav ? r.d.p.krav : r.d.p.id, g = gOfRaw(raw); if (!out[g] || r.d.key === 'dckrav') out[g] = { g: g, name: r.d.p.name || '—' }; });
    return Object.keys(out).map(function (g) { return out[g]; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
  }
  /* Settings → Roles (JP 2026-12-01 15:23–15:29, the tidied preview): 1 Work roles – a level per menu area, "No access" takes it out of the menu;
     2 People – access role, work role, the menu they get, and their projects (opened on their row); 3 what each access role can do, folded */
  function lvName(v) { return v === 'none' ? L('No access', 'Ikke tilgang') : roleName(v); }
  function lvSel(attr, v, lab, team) { return '<select ' + attr + ' class="t-lv' + (v ? ' t-lv-' + v : '') + '" aria-label="' + esc(lab) + '"><option value="">' + (team ? L('As in the team', 'Som i teamet') + ' (' + team + ')' : L('As in the team', 'Som i teamet')) + '</option>' + WLVN.map(function (r) { return '<option value="' + r + '"' + (v === r ? ' selected' : '') + '>' + lvName(r) + '</option>'; }).join('') + '</select>'; }
  function menuOf(lv, pp) { lv = lv || {}; var lo = (S.accEdit || S.acc).lcc === 'open'; return [L('Overview', 'Oversikt')].concat(WAREAS.filter(function (w) { return w[0] === 'lcc' ? lo && lv.lcc !== 'none' : lv[w[0]] !== 'none' || (pp && (w[0] === 'docs' || w[0] === 'insp')); }).map(function (w) { return L(w[1], w[2]); })).join(' · '); }
  /* ---------- Settings → Roller (JP 2026-12-07 21:02): people and templates, one grid each; the same editor is in the invite ---------- */
  var GN = { none: ['No access', 'Ingen'], read: ['See', 'Se'], edit: ['Edit', 'Redigere'], approve: ['Approve', 'Godkjenne'], own: ['Manage', 'Styre'] }, R2G = { none: 'none', read: 'read', edit: 'edit', approve: 'approve', admin: 'own' };
  function gName(l) { return L(GN[l][0], GN[l][1]); }
  function gBlank() { var g = { a: {}, t: {} }; GAR.forEach(function (a) { g.a[a[0]] = 'none'; }); return g; }
  function gFix(g) { g.a = g.a || {}; g.t = g.t || {}; GAR.forEach(function (a) { if (GLV.indexOf(g.a[a[0]]) < 0) g.a[a[0]] = 'none'; if (!GAPP[a[0]] && g.a[a[0]] === 'approve') g.a[a[0]] = 'edit';
    a[3].forEach(function (t) { if (GLV.indexOf(g.t[t[0]]) < 0) delete g.t[t[0]]; else if (!GAPP[a[0]] && g.t[t[0]] === 'approve') g.t[t[0]] = 'edit'; if (g.t[t[0]] === g.a[a[0]]) delete g.t[t[0]]; }); }); return g; }
  /* a work role's levels from before (meet, act, insp, docs, lcc, drift, fo) as a grid; base = what "as in the team" was */
  function gFromLv(lv, base) { lv = lv || {}; var b = function (ar) { return lv[ar] && R2G[lv[ar]] ? R2G[lv[ar]] : base(ar); };
    var g = { a: { meet: b('meet'), act: b('act'), fo: b('fo'), drift: b('drift'), docs: b('docs'), vh: b('insp'), ut: b('lcc') }, t: {} }; if (b('lcc') !== b('insp')) g.t['vh.plan'] = b('lcc'); return gFix(g); }
  /* someone's access from before as a grid – the same as the rules from before gave them (roleIn's second half) */
  function gFromOld(m, A) {
    var e = m.email, w = wrOf(e, A), pp = A.pp[e] || {}, on = Object.keys(pp).filter(function (k) { return pp[k] && pp[k] !== 'none'; });
    var g = gFromLv(w && w.lv, function (ar) { return /^(drift|fo)$/.test(ar) ? 'read' : R2G[m.role] || 'edit'; });
    if (A.tr[e] === 'none') { var top = gMax(on.map(function (k) { return R2G[pp[k]]; })); g = gBlank(); g.a.docs = top; g.t['vh.insp'] = top; g.lim = 1; g.pl = on; }
    else if (Object.keys(pp).length) g.chk = 1;   /* an own role on single projects is not kept – said on the person */
    if (w && w.n) g.n = w.n; if (A.wr && typeof (A.wr.p || {})[e] === 'string') g.tp = A.wr.p[e];
    return gFix(g);
  }
  function tpStd() { var z = function (n, a, t) { var g = gBlank(); Object.keys(a).forEach(function (k) { g.a[k] = a[k]; }); g.t = t || {}; g.n = n; g.id = wrId(); return gFix(g); };
    return [z(L('Inspector', 'Befarer'), {}, { 'vh.insp': 'edit' }), z(L('Maintenance planner', 'Vedlikeholdsplanlegger'), { meet: 'edit', act: 'edit', drift: 'read', vh: 'edit', ut: 'read' }), z(L('Operations', 'Driftsoperatør'), { meet: 'edit', act: 'edit', drift: 'edit', vh: 'read' }),
      z(L('FDV documentation', 'FDV-dokumentasjon'), { meet: 'edit', act: 'edit', docs: 'approve' }), z(L('Contractor', 'Entreprenør'), { docs: 'edit' }, { 'dc.files': 'none' }), z(L('Reader – sees everything', 'Leser – ser alt'), { meet: 'read', act: 'read', fo: 'read', drift: 'read', vh: 'read', ut: 'read', docs: 'read' })]; }
  function gSame(a, b) { var x = gFix({ a: Object.assign({}, a.a), t: Object.assign({}, a.t) }), y = gFix({ a: Object.assign({}, b.a), t: Object.assign({}, b.t) }); return JSON.stringify(x.a) === JSON.stringify(y.a) && GAR.every(function (r) { return r[3].every(function (t) { return gTab(x, t[0]) === gTab(y, t[0]); }); }); }
  function gTp(g, T) { return g && g.tp ? (T || []).filter(function (x) { return x.id === g.tp; })[0] || null : null; }
  /* one plain line of what someone has: "kan redigere Befaringer og ser Møter" */
  function gSum(g0, nm, short) {
    var g = g0, shut = S.acc.lcc !== 'open', later = shut && ['vh.plan', 'ut.lcc', 'ut.kal'].some(function (t) { return gTab(g0, t) !== 'none'; });   /* the plan and Utvikling count once switched on */
    if (later) { g = JSON.parse(JSON.stringify(g0)); ['vh.plan', 'ut.lcc', 'ut.kal'].forEach(function (t) { g.t[t] = 'none'; }); }
    var by = {}, add = function (l, x) { (by[l] = by[l] || []).push(x); }, lim = g.lim ? ' (' + L('only chosen projects', 'bare valgte prosjekter') + ')' : '';
    GAR.forEach(function (a) { var A = L(a[1], a[2]); if (!a[3].length) { add(gArea(g, a[0]), A); return; } var ls = a[3].map(function (t) { return gTab(g, t[0]); });
      if (ls.every(function (l) { return l === ls[0]; })) add(ls[0], A + (a[0] === 'docs' || a[0] === 'vh' ? lim : '')); else a[3].forEach(function (t, i) { add(ls[i], L(t[1], t[2]) + (/^(dc\.|vh\.insp)/.test(t[0]) ? lim : '')); }); });
    var say = { own: L('manages', 'styrer'), approve: L('approves in', 'godkjenner i'), edit: L('can edit', 'kan redigere'), read: L('sees', 'ser') };
    var parts = ['own', 'approve', 'edit', 'read'].filter(function (l) { return by[l]; }).map(function (l) { return say[l] + ' ' + (short ? by[l].join(', ') : '<b>' + esc(by[l].join(', ')) + '</b>'); });
    if (!parts.length) return short ? L('Sees only the Overview', 'Ser bare Oversikt') : '<b>' + esc(nm) + '</b> ' + esc(L('sees only the Overview – give at least one area a level.', 'ser bare Oversikt – gi minst ett område et nivå.'));
    var x = parts.length > 1 ? parts.slice(0, -1).join(', ') + L(' and ', ' og ') + parts[parts.length - 1] : parts[0];
    return short ? x.charAt(0).toUpperCase() + x.slice(1) : '<b>' + esc(nm) + '</b> ' + x + '. ' + esc(L('Nothing else.', 'Resten ser hen ikke.')) + (later ? ' ' + esc(L('The maintenance plan and Development come when they are switched on.', 'Vedlikeholdsplanen og Utvikling kommer når de slås på.')) : '');
  }
  function gMenu(g) { var shut = S.acc.lcc !== 'open';   /* the plan and Utvikling stay hidden until switched on in Settings → Byggregisteret */
    return '<div class="t-gmi">' + esc(L('Overview', 'Oversikt')) + '</div>' + GAR.map(function (a) { var on = a[3].filter(function (t) { return gTab(g, t[0]) !== 'none' && !(shut && /^(vh\.plan|ut\.)/.test(t[0])); }), vis = a[3].length ? on.length > 0 : gArea(g, a[0]) !== 'none';
    return '<div class="t-gmi' + (vis ? '' : ' off') + '">' + esc(L(a[1], a[2])) + (vis && a[3].length && on.length < a[3].length ? '<small>' + esc(L('only ', 'bare ') + on.map(function (t) { return L(t[1], t[2]); }).join(', ')) + '</small>' : '') + '</div>'; }).join(''); }
  function gSeg(attr, v, ar) { return '<div class="t-gseg" role="group">' + (GAPP[ar] ? GLV : ['none', 'read', 'edit', 'own']).map(function (l) { return '<button type="button" ' + attr + ' data-glv="' + l + '" aria-pressed="' + (v === l) + '">' + esc(gName(l)) + '</button>'; }).join('') + '</div>'; }
  /* the grid editor: key 'p:<email>' (a person), 't:<id>' (a template) or 'i:' (the invite) */
  function gEd(g, key, opt) {
    opt = opt || {}; var X = S.gX || (S.gX = {}), h = '<div class="t-ged" data-gk="' + esc(key) + '">';
    GAR.forEach(function (a) {
      var av = g.a[a[0]] || 'none', mx = a[3].some(function (t) { return gTab(g, t[0]) !== av; }), op = X[key + '|' + a[0]] !== undefined ? X[key + '|' + a[0]] : mx;
      h += '<div class="t-gar"><div class="t-garh"><div class="t-gan"><b>' + esc(L(a[1], a[2])) + '</b>' + (a[3].length ? '<button class="t-gex" type="button" data-gx="' + a[0] + '" aria-expanded="' + !!op + '">' + esc(op ? L('Hide the tabs', 'Skjul fanene') : L('Per tab (' + a[3].length + ')', 'Per fane (' + a[3].length + ')')) + '</button>' : '') + '</div><div>' +
        (mx ? '<span class="t-gmix">' + esc(L('Differs per tab', 'Ulikt per fane')) + '</span>' : '') + gSeg('data-gl="' + a[0] + '" aria-label="' + esc(L(a[1], a[2])) + '"', mx ? '' : av, a[0]) + '</div></div>';
      if (op) h += '<div class="t-gtabs">' + a[3].map(function (t) { return '<div class="t-gtr"><span>' + esc(L(t[1], t[2])) + '</span>' + gSeg('data-gl="' + t[0] + '" aria-label="' + esc(L(a[1], a[2]) + ' – ' + L(t[1], t[2])) + '"', gTab(g, t[0]), a[0]) + '</div>'; }).join('') + '</div>';
      if (gArea(g, a[0]) === 'own') h += '<p class="t-small t-gsty">' + esc(L('Manage here also means: ' + a[4] + '.', 'Styre her betyr også: ' + a[5] + '.')) + '</p>';
      h += '</div>';
    });
    if (opt.prj && ['dc.doc', 'dc.files', 'vh.insp'].some(function (t) { return gTab(g, t) !== 'none'; })) { var P = accProjects();
      h += '<div class="t-gprj"><b>' + esc(L('Projects in Documentation and Inspections', 'Prosjekter i Dokumentasjon og Befaringer')) + '</b><div class="t-gseg" role="group"><button type="button" data-glim="0" aria-pressed="' + !g.lim + '">' + esc(L('All', 'Alle')) + '</button><button type="button" data-glim="1" aria-pressed="' + !!g.lim + '">' + esc(L('Only chosen', 'Bare valgte')) + '</button></div>' +
        (g.lim ? (P.length ? '<div class="t-gpl">' + P.map(function (p) { return '<button type="button" class="t-gchip" data-gpl="' + esc(p.g) + '" aria-pressed="' + ((g.pl || []).indexOf(p.g) >= 0) + '">' + esc(p.name) + '</button>'; }).join('') + '</div>' : '<p class="t-small">' + esc(L('No projects yet.', 'Ingen prosjekter ennå.')) + '</p>') +
          '<p class="t-small">' + esc(L('Good for contractors: they see only the projects you choose – inspections in them come along.', 'Fint for entreprenører: de ser bare prosjektene du velger – befaringer i dem følger med.')) + '</p>' : '') + '</div>'; }
    h += '<p class="t-small t-glvh">' + esc(L('See = reads and downloads · Edit = makes and changes, deletes what they made · Approve = approves (Documentation, Buying and selling) · Manage = admin in that area only', 'Se = leser og laster ned · Redigere = lager og endrer, sletter det de selv har laget · Godkjenne = godkjenner (Dokumentasjon, Kjøp og salg) · Styre = admin bare i det området')) + '</p>';
    return h + '</div>';
  }
  function gTarget(key) { var k = key.charAt(0), v = key.slice(2); if (k === 'i') return INV && INV.g; var E = S.accEdit; if (!E) return null; if (k === 'p') return E.gr[v] || null; if (k === 't') return E.tp.filter(function (x) { return x.id === v; })[0] || null; return null; }
  function gSet(g, key, lv) { if (GT[key]) { g.a[key] = lv; GT[key].forEach(function (t) { delete g.t[t]; }); return; } g.t[key] = lv; var ar = GTAB[key]; if (GT[ar].every(function (t) { return gTab(g, t) === lv; })) { g.a[ar] = lv; GT[ar].forEach(function (t) { delete g.t[t]; }); } }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-gk] button'); if (!b) return; var key = b.closest('[data-gk]').dataset.gk, g = gTarget(key); if (!g) return; e.preventDefault();
    if (b.dataset.gx) { var X = S.gX || (S.gX = {}), xk = key + '|' + b.dataset.gx, cur = X[xk]; if (cur === undefined) cur = GT[b.dataset.gx].some(function (t) { return gTab(g, t) !== (g.a[b.dataset.gx] || 'none'); }); X[xk] = !cur; }
    else if (b.dataset.gl) gSet(g, b.dataset.gl, b.dataset.glv);
    else if (b.dataset.glim !== undefined) { if (b.dataset.glim === '1') { g.lim = 1; g.pl = g.pl || []; } else { delete g.lim; delete g.pl; } }
    else if (b.dataset.gpl) { var pl = g.pl || (g.pl = []), i = pl.indexOf(b.dataset.gpl); if (i >= 0) pl.splice(i, 1); else pl.push(b.dataset.gpl); }
    else return;
    if (key.charAt(0) === 'i') invDraw(); else draw();
  });
  /* the copy being edited: everyone's access from before is put into the grid here – nothing changes before "Save access" */
  function accPrep() {
    if (S.accEdit) return S.accEdit; var E = S.accEdit = JSON.parse(JSON.stringify(S.acc)); E.wr = E.wr || { r: [], p: {} }; E.gr = E.gr || {}; E.tp = E.tp || []; E.adm = {}; S.accConv = [];
    if (!E.tp.length && E.wr.r.length) E.tp = E.wr.r.map(function (r) { var g = gFromLv(r.lv, function (ar) { return /^(drift|fo)$/.test(ar) ? 'read' : 'edit'; }); g.id = r.id; g.n = r.n; return g; });
    S.members.forEach(function (m) { if (m.role !== 'admin' && !E.gr[m.email]) { E.gr[m.email] = gFromOld(m, E); S.accConv.push(m.email); } });
    return E;
  }
  /* templates go into your own list on your account (as the work roles did, JP 2026-12-03 12:29) – in the shape that list keeps: a level per area from before */
  function tpToWr(T) { var w = function (l) { return l === 'own' ? 'approve' : l; }; return (T || []).map(function (t) { return { id: t.id, n: t.n, lv: { meet: w(gKey(t, 'meet')), act: w(gKey(t, 'act')), insp: w(gKey(t, 'insp')), docs: w(gKey(t, 'docs')), lcc: w(gKey(t, 'lcc')), drift: w(gKey(t, 'drift')), fo: w(gKey(t, 'fo')) } }; }); }
  function accDirty(E) { var c = JSON.parse(JSON.stringify(E)); delete c.adm; return (S.accConv || []).length > 0 || Object.keys(E.adm || {}).length > 0 || JSON.stringify(c) !== JSON.stringify(S.acc); }
  function accSaveRow(E) { return '<div class="t-btns t-asave"><button class="t-btn ghost" type="button" data-act="accstd">' + L('Back to the standard', 'Tilbake til standard') + '</button><button class="t-btn" type="button" data-act="accsave"' + (accDirty(E) ? '' : ' disabled') + '>' + L('Save access', 'Lagre tilgang') + '</button></div>'; }
  function accAdm(E, m) { return E.adm[m.email] !== undefined ? E.adm[m.email] : m.role === 'admin'; }
  function accPerson(E, m) {
    var adm = accAdm(E, m), g = E.gr[m.email] || (E.gr[m.email] = gFromOld({ email: m.email, role: 'edit' }, E)), tp = gTp(g, E.tp);
    var h = '<section class="t-card t-acard"><button class="t-inlink t-gback" type="button" data-act="accback">‹ ' + L('All people', 'Alle personer') + '</button>' +
      '<div class="t-gph"><span class="t-aini" aria-hidden="true">' + esc(initials(m.name)) + '</span><div class="t-gpn"><b>' + esc(m.name) + '</b><small class="t-small">' + esc(m.email) + '</small></div>' +
      '<label class="t-switch t-gadm"><input type="checkbox" data-gadm="' + esc(m.email) + '"' + (adm ? ' checked' : '') + (m.email === S.me.email ? ' disabled' : '') + '><span>' + L('Admin in the team', 'Admin i teamet') + '</span></label></div>';
    h += '<p class="t-gsum" aria-live="polite">' + (adm ? '<b>' + esc(m.name) + '</b> ' + esc(L('is admin in the team and has everything – also members, roles and the bin.', 'er admin i teamet og har alt – også medlemmer, roller og papirkurven.')) : gSum(g, m.name)) + '</p>';
    E.an = E.an || {};
    if (adm) h += '<div class="t-gtpl"><label class="t-lbl">' + L('Where they work (shown to the team)', 'Hvor de jobber (vises for teamet)') + '<select data-gan="' + esc(m.email) + '"><option value="">' + L('Not said', 'Ikke oppgitt') + '</option>' + E.tp.map(function (x) { return '<option' + (E.an[m.email] === x.n ? ' selected' : '') + '>' + esc(x.n) + '</option>'; }).join('') + '</select></label></div>';
    if (!adm) h += '<div class="t-gtpl"><label class="t-lbl">' + L('Template', 'Mal') + '<select data-gtp="' + esc(m.email) + '"><option value="">' + L('No template', 'Ingen mal') + '</option>' + E.tp.map(function (x) { return '<option value="' + esc(x.id) + '"' + (g.tp === x.id ? ' selected' : '') + '>' + esc(x.n) + '</option>'; }).join('') + '</select></label>' + (tp && !gSame(g, tp) ? '<span class="t-atag">' + L('Changed from the template', 'Endret fra malen') + '</span>' : '') + '</div>';
    if (!adm && g.chk) h += '<p class="t-small t-gchk">' + esc(L('Had their own role on single projects before – that is not kept. Choose “Only chosen” under the projects if they should see only some.', 'Hadde egen rolle på enkeltprosjekter før – den tas ikke med. Velg «Bare valgte» under prosjektene hvis de bare skal se noen.')) + '</p>';
    h += '</section>';
    if (!adm) h += '<section class="t-card t-acard"><div class="t-gtwo">' + gEd(g, 'p:' + m.email, { prj: 1 }) + '<div class="t-gmenu"><p class="t-gmh">' + esc(L('Menu for ', 'Menyen til ') + m.name.split(' ')[0]) + '</p>' + gMenu(g) + '</div></div></section>';
    return h + accSaveRow(E);
  }
  function accTpl(E, t) {
    return '<section class="t-card t-acard"><button class="t-inlink t-gback" type="button" data-act="accback">‹ ' + L('All templates', 'Alle maler') + '</button><label class="t-lbl">' + L('Name of the template', 'Navn på malen') + '<input type="text" maxlength="40" data-gtn="' + esc(t.id) + '" value="' + esc(t.n) + '"></label>' +
      '<p class="t-gsum">' + gSum(t, t.n) + '</p><p class="t-small">' + esc(L('Changing a template changes nobody’s access – choose it again on a person to use it.', 'Å endre en mal endrer ingen sin tilgang – velg den på nytt hos en person for å bruke den.')) + '</p>' +
      '<div class="t-btns"><button class="t-btn ghost sm" type="button" data-act="acctdel" data-id="' + esc(t.id) + '">' + ic('x') + L('Delete the template', 'Slett malen') + '</button></div></section>' +
      '<section class="t-card t-acard"><div class="t-gtwo">' + gEd(t, 't:' + t.id) + '<div class="t-gmenu"><p class="t-gmh">' + esc(L('Menu', 'Menyen')) + '</p>' + gMenu(t) + '</div></div></section>' + accSaveRow(E);
  }
  function accessCard() {
    var E = accPrep(), ppl = S.members.slice().sort(function (a, b) { return (a.role === 'admin' ? 0 : 1) - (b.role === 'admin' ? 0 : 1) || a.name.localeCompare(b.name); });
    var hd = function (t, sub, btn) { return '<div class="t-achead"><div><p class="t-h">' + t + '</p><p class="t-small">' + sub + '</p></div>' + (btn || '') + '</div>'; };
    if (S.accP) { var pm = S.members.filter(function (x) { return x.email === S.accP; })[0]; if (pm) return accPerson(E, pm); S.accP = ''; }
    if (S.accT) { var pt = E.tp.filter(function (x) { return x.id === S.accT; })[0]; if (pt) return accTpl(E, pt); S.accT = ''; }
    var h = '', nChk = ppl.filter(function (m) { return !accAdm(E, m) && E.gr[m.email] && E.gr[m.email].chk; }).length;
    if ((S.accConv || []).length) h += '<p class="t-gconv">' + esc(L('New way to give access: what everyone had before is put into the grid below – nothing changes until you save. Look over each person, then press “Save access”.', 'Ny måte å gi tilgang på: det alle hadde før, er lagt inn i rutenettet under – ingenting endres før du lagrer. Se over hver person, og trykk «Lagre tilgang».') + (nChk ? ' ' + L(nChk + ' to look at.', nChk + ' å se på.') : '')) + '</p>';
    h += '<p class="t-small t-glcc">' + (S.acc.lcc === 'open' ? esc(L('The maintenance plan, Development and the building register are open to the team – the levels below decide who sees them.', 'Vedlikeholdsplanen, Utvikling og byggregisteret er åpne for teamet – nivåene under bestemmer hvem som ser dem.')) : esc(L('The maintenance plan, Development and the building register are for admins only until you switch them on: ', 'Vedlikeholdsplanen, Utvikling og byggregisteret er bare for admins til du slår dem på: ')) + '<button class="t-inlink" type="button" data-act="settab" data-settab="bygg">' + L('Settings → Building register', 'Innstillinger → Byggregisteret') + '</button>') + '</p>';
    h += '<section class="t-card t-acard" data-accpeople>' + hd(L('People', 'Personer'), L('What each person sees and may do. Tap a person to change it.', 'Hva hver person ser og kan gjøre. Trykk på en person for å endre.'), '<button class="t-btn ghost sm" type="button" data-act="invite">' + ic('plus') + L('Invite', 'Inviter') + '</button>') +
      '<ul class="t-gpeople">' + ppl.map(function (m) { var adm = accAdm(E, m), g = E.gr[m.email], tp = gTp(g, E.tp);
        var tag = adm ? '<span class="t-atag t-atag-adm">' + roleName('admin') + '</span>' + (E.an && E.an[m.email] ? '<span class="t-atag">' + esc(E.an[m.email]) + '</span>' : '') : g && g.n ? '<span class="t-atag">' + esc(g.n) + (tp && !gSame(g, tp) ? ' · ' + L('changed', 'endret') : '') + '</span>' : '';
        if (!adm && g && g.chk) tag += '<span class="t-atag t-atag-chk">' + L('Look at', 'Se på') + '</span>';
        return '<li><button type="button" class="t-gprow" data-act="accp" data-email="' + esc(m.email) + '"><span class="t-aini" aria-hidden="true">' + esc(initials(m.name)) + '</span><span class="t-gpw"><span><b>' + esc(m.name) + '</b>' + tag + '</span><small>' + esc(adm ? L('Admin – has everything', 'Admin – har alt') : gSum(g || gBlank(), m.name, 1)) + '</small></span><span class="t-gpgo">' + L('Change', 'Endre') + ' ›</span></button></li>'; }).join('') + '</ul></section>';
    var mine = (S.myWr || []).filter(function (x) { return !E.tp.some(function (r) { return r.n.toLowerCase() === x.n.toLowerCase(); }); });
    h += '<section class="t-card t-acard" data-acctp>' + hd(L('Templates', 'Maler'), L('A template only fills in the grid – afterwards every cell can be changed for that one person.', 'En mal fyller bare ut rutenettet – etterpå kan hver rute endres for den ene personen.'),
      '<span class="t-btns"><button class="t-btn ghost sm" type="button" data-act="acctnew">' + ic('plus') + L('New template', 'Ny mal') + '</button>' + (E.tp.length ? '' : '<button class="t-btn ghost sm" type="button" data-act="acctusual">' + L('Add the usual ones', 'Legg til de vanlige') + '</button>') + '</span>') +
      (E.tp.length ? '<ul class="t-gpeople">' + E.tp.map(function (t) { return '<li><button type="button" class="t-gprow" data-act="acct" data-id="' + esc(t.id) + '"><span class="t-gpw"><span><b>' + esc(t.n) + '</b></span><small>' + esc(gSum(t, t.n, 1)) + '</small></span><span class="t-gpgo">' + L('Change', 'Endre') + ' ›</span></button></li>'; }).join('') + '</ul>' : '<p class="t-lnone">' + L('No templates yet.', 'Ingen maler ennå.') + '</p>') +
      (mine.length ? '<div class="t-awrmine"><p class="t-small"><b>' + L('Your roles from your other teams', 'Rollene dine fra de andre teamene') + '</b> – ' + L('add one here as a template.', 'legg til én her som mal.') + '</p><div class="t-btns">' + mine.map(function (x) { return '<button class="t-btn ghost sm" type="button" data-act="acctmine" data-i="' + S.myWr.indexOf(x) + '">' + ic('plus') + esc(x.n) + '</button>'; }).join('') + '</div></div>' : '') + '</section>';
    var R = E.wr.r;
    /* 3 – what each access role can do, folded */
    var roles = ROLES.slice(), grp = [['docs', L('Documentation', 'Dokumentasjon')], ['insp', L('Inspections', 'Befaringer')], ['lcc', L('Maintenance, LCC and buildings', 'Vedlikehold, LCC og bygg')], ['drift', L('Operation', 'Drift')], ['fo', L('Management', 'Forvaltning')]], GA = function (a) { return /^(bld|delbld)$/.test(a) ? 'lcc' : WAREA(a); };
    var nCh = ACTS.filter(function (a) { return (E.m || {})[a[0]] && E.m[a[0]] !== a[3]; }).length;
    h += '<details class="t-card t-acc" data-accd' + (S.accOpen ? ' open' : '') + '><summary><span><b>' + L('What each level can do', 'Hva hvert nivå kan gjøre') + '</b><small class="t-small">' + grp.map(function (g) { return g[1] + ' ' + ACTS.filter(function (a) { return GA(a[0]) === g[0]; }).length + L(' rules', ' regler'); }).join(' · ') + ' · ' + (nCh ? L(nCh + ' changed', nCh + ' endret') : L('standard', 'standard')) + '</small></span></summary>';
    h += '<div class="t-mxw"><table class="t-mx"><thead><tr><th></th>' + roles.map(function (r) { return '<th>' + esc(gName(R2G[r])) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      '<tr><td>' + L('See projects, lists and files · use the one-off tools', 'Se prosjekter, lister og filer · bruke engangsverktøyene') + '</td>' + roles.map(function () { return '<td><input type="checkbox" checked disabled></td>'; }).join('') + '</tr>' +
      grp.map(function (g) { return '<tr class="t-mxg"><th colspan="' + (roles.length + 1) + '">' + g[1] + '</th></tr>' + ACTS.filter(function (a) { return GA(a[0]) === g[0]; }).map(function (a) { var mn = ROLES.indexOf(accMin(a[0], E)); return '<tr><td>' + L(a[1], a[2]) + (/^(delp|delinsp|deldrift|deldd)$/.test(a[0]) ? '<small class="t-small t-mxown">' + esc(L('Their own: everyone who can edit', 'Egne: alle som kan redigere')) + '</small>' : '') + '</td>' + roles.map(function (r, i) { return '<td><input type="checkbox" data-accm="' + a[0] + ':' + r + '"' + (i >= mn ? ' checked' : '') + (r === 'admin' ? ' disabled' : '') + ' aria-label="' + esc(L(a[1], a[2]) + ' – ' + roleName(r)) + '"></td>'; }).join('') + '</tr>'; }).join(''); }).join('') + '</tbody></table></div>';
    h += '<p class="t-small">' + L('Admins can always do everything; Manage is admin in that area only. What a level can do, the levels to the right of it can too.', 'Admin kan alltid alt; Styre er admin bare i det området. Det et nivå kan, kan også nivåene til høyre for det.') + '</p></details>';
    return h + accSaveRow(E);
  }
  function wrId() { return Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 6); }
  /* older records and file pieces learn their project once, so the Worker can keep them from people without access (files: JP 2026-11-25 16:42) */
  async function tagOld() {
    var tags = {}, fg = {}, n = 0; Object.keys(S.recs).forEach(function (id) { var r = S.recs[id], raw = S.raw[id]; if (!r || r.del || !r.d) return;
      if (r.k === 'dcp' && r.d.key === 'dctl') (r.d.p.files || []).forEach(function (f) { if (f && f.tf && f.tf.fid) { fg[f.tf.fid] = gOfRaw(r.d.p.krav || r.d.p.id); n++; } });
      if (r.k === 'file' && r.d.fid && r.d.pid) { var gf = gOfPid(r.d.pid); if (gf) { fg[r.d.fid] = gf; n++; if (!(raw && raw.g)) tags[id] = gf; } }
      if (r.k === 'upl' && r.d.pid && !(raw && raw.g)) { var gu = gOfPid(r.d.pid); if (gu) { tags[id] = gu; n++; } }   /* links follow their project (audit 2026-11-29) */
      if ((raw && raw.g) || !/^(dcp|dcl)$/.test(r.k)) return; var g = '';
      if (r.k === 'dcp') g = gOfRaw(r.d.key === 'dctl' && r.d.p.krav ? r.d.p.krav : r.d.p.id); else { var pr = S.recs[drid('p', r.d.key, r.d.pid)]; g = gOfRaw(r.d.key === 'dctl' && pr && pr.d && pr.d.p.krav ? pr.d.p.krav : r.d.pid); }
      if (g) { tags[id] = g; n++; } });
    var done = {}; try { done = JSON.parse(localStorage.getItem('team.fgdone') || '{}') || {}; } catch (e) {}
    Object.keys(fg).forEach(function (fid) { if (done[fid]) { delete fg[fid]; n--; } });
    if (n > 0) { await api('gtag', { method: 'POST', body: { g: tags, f: fg } }); Object.keys(fg).forEach(function (fid) { done[fid] = 1; }); try { localStorage.setItem('team.fgdone', JSON.stringify(done)); } catch (e) {} }
    Object.keys(tags).forEach(function (id) { if (S.raw[id]) S.raw[id].g = tags[id]; });
  }
  async function saveAccess() {
    /* older records learn their project first, so the Worker can keep them from people without access */
    await tagOld();
    var E = S.accEdit;
    for (var e in E.adm) { var m = S.members.filter(function (x) { return x.email === e; })[0]; if (!m || (m.role === 'admin') === !!E.adm[e]) continue;   /* admin on or off first – the server keeps the owner and the last admin */
      await api('role', { method: 'POST', body: { email: e, role: E.adm[e] ? 'admin' : GL2R[gKey(E.gr[e] || gBlank(), '-')] } }); }
    var body = JSON.parse(JSON.stringify(E)); delete body.adm; delete body.gn; Object.keys(body.gr || {}).forEach(function (k) { delete body.gr[k].chk; });
    var j = await api('access', { method: 'POST', body: body });
    await loadMembers().catch(function () {}); S.acc = accOf(j); S.accEdit = null; S.accConv = []; draw(); toast(L('Access saved', 'Tilgang lagret'));
    myRolesKeep(S.acc.tp.length ? tpToWr(S.acc.tp) : S.acc.wr.r);
  }
  /* your work roles across your teams (JP 2026-12-03 12:29): kept on your account (/api/myroles); a team's saved roles go into it by name – each team keeps its own copy */
  function myRolesLoad() { if (S.myWrP) return S.myWrP; S.myWrP = api('myroles').then(function (j) { S.myWr = (j && j.r) || []; if (S.setTab === 'roles') draw(); }, function () { S.myWrP = null; }); return S.myWrP; }
  function myRolesPut() { return api('myroles', { method: 'PUT', body: { r: S.myWr || [] } }).catch(function () {}); }
  /* your NS 3451 code names on your account (#17): put there when you import them in a team, offered in a team that has none */
  function myNsLoad() { if (S.myNsP) return S.myNsP; if (!S.me || !S.me.member || Date.now() - (S.myNsT || 0) < 60000) return Promise.resolve(); S.myNsT = Date.now();
    S.myNsP = api('myns').then(function (j) { S.myNs = (j && j.m) || {}; var tn = teamNs();
      if (!Object.keys(S.myNs).length && Object.keys(tn).length >= 50 && rank() >= 3) myNsPut(tn);   /* a list imported before it followed the account goes there once */
      else if (Object.keys(S.myNs).length >= 50 && !Object.keys(tn).length && rank() >= 3 && !S.recs.cfgnsnames) { var m = Object.assign({}, S.myNs); putRec('cfg', 'cfgnsnames', { m: m }, '', undefined, false, true).then(function (ok) { if (ok !== false) { toast(L('Your NS 3451 code names were added to this team', 'NS 3451-kodenavnene dine ble lagt inn i dette teamet')); draw(); } }); }   /* your list comes along by itself into a team where you are admin and that has never had one (JP 2026-12-09 «the code is the one everybody uses») – a list removed on purpose (its record is there) is left alone; quiet, no push */
      else if (Object.keys(S.myNs).length && !Object.keys(tn).length) draw(); }, function () { S.myNsP = null; }); return S.myNsP; }
  function myNsPut(m) { S.myNs = m; return api('myns', { method: 'PUT', body: { m: m } }).catch(function () {}); }
  async function myRolesKeep(R) { try { await myRolesLoad(); } catch (e) {} if (!S.myWr) return; var ch = false;
    (R || []).forEach(function (r) { var o = S.myWr.filter(function (x) { return x.n.toLowerCase() === r.n.toLowerCase(); })[0], lv = Object.assign({}, r.lv || {});
      if (!o) { S.myWr.push({ n: r.n, lv: lv }); ch = true; } else if (JSON.stringify(o.lv) !== JSON.stringify(lv) || o.n !== r.n) { o.n = r.n; o.lv = lv; ch = true; } });
    if (ch) { S.myWr = S.myWr.slice(0, 40); await myRolesPut(); } }
  async function loadMembers() {
    var j = await api('members'); S.members = j.members || []; S.requests = j.requests || []; saveCache();
    if (rank() >= 3) { try { S.invites = (await api('invites')).invites || []; } catch (e) {} }
  }
  /* the records of one kind. The store is walked once per task for all kinds (LIX) – a page asks for dozens of lists, and with a few thousand
     Documentation lines each walk cost real time (live 2026-12-05: Vedlikehold and Oversikt hitched 60–150 ms). LIX is dropped at the end of the
     task and at every place the store changes; the caller gets its own array. */
  var LIX = null;
  function list(kind) { if (!LIX) { LIX = {}; for (var id in S.recs) { var r = S.recs[id]; if (r && !r.del && r.d) (LIX[r.k] || (LIX[r.k] = [])).push(r); } Promise.resolve().then(function () { LIX = null; }); } return (LIX[kind] || []).slice(); }
  function meetings() { return list('meeting').sort(function (a, b) { return (b.d.date + (b.d.from || '')).localeCompare(a.d.date + (a.d.from || '')); }); }
  function actions() { return list('action'); }
  function lockOf(id) { var l = S.locks[id]; return l && l.until > Date.now() && l.by !== S.me.email ? l : null; }

  /* no signal (JP 23:46): a change waits on this device – already encrypted, never readable – and is sent when the line is
     back (online event, every refresh). The newest version of a record wins; the version number is taken fresh on send. */
  function qKey() { return 'team.q.' + S.tid; }
  function queue() { try { return JSON.parse(localStorage.getItem(qKey()) || '[]'); } catch (e) { return []; } }
  function setQueue(q) { try { if (q.length) localStorage.setItem(qKey(), JSON.stringify(q)); else localStorage.removeItem(qKey()); } catch (e) {} waitChip(); }
  function enqueue(body) { var q = queue().filter(function (x) { return x.id !== body.id; }); q.push(body); setQueue(q); }
  function waitChip() {
    var n = queue().length, el = document.getElementById('tWait');
    if (!n) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'tWait'; el.className = 't-qwait'; document.body.appendChild(el); }
    el.textContent = L(n === 1 ? '1 change waiting for the connection' : n + ' changes waiting for the connection', n === 1 ? '1 endring venter på forbindelse' : n + ' endringer venter på forbindelse');
  }
  var flushing = false;
  async function flush() {
    if (flushing || !navigator.onLine) return; var q = queue(); if (!q.length) return; flushing = true;
    try {
      for (var i = 0; i < q.length; i++) {
        var b = q[i], cur = S.recs[b.id];
        try { var res = await api('rec', { method: 'PUT', body: Object.assign({}, b, { v: cur && cur.srvV != null ? cur.srvV : b.v }) }); if (cur) { cur.v = res.v; cur.srvV = res.v; cur.t = res.t; } q[i] = null; }
        catch (err) {
          if (err.offline) break;
          if (err.status === 409) { var srv = err.data && err.data.rec; if (srv) { try { var r2 = await api('rec', { method: 'PUT', body: Object.assign({}, b, { v: srv.v }) }); if (cur) { cur.v = r2.v; cur.srvV = r2.v; } q[i] = null; continue; } catch (e2) {} } }
          q[i] = null; toast(failMsg(err));   /* refused for good (a role, a lock): dropped, the server's version stays */
        }
      }
      setQueue(q.filter(Boolean));
      if (!queue().length) { toast(L('Changes made without signal are saved', 'Endringer gjort uten forbindelse er lagret')); await pull(false).catch(function () {}); draw(); }
    } finally { flushing = false; }
  }
  window.addEventListener('online', function () { flush(); });
  async function putRec(kind, id, data, sum, g, quiet, nq) {
    if ((kind === 'bld' || kind === 'lcc') && (S.reg || (await regKey()))) { var lo = S.recs[id]; if (kind === 'bld' || (lo && lo.reg) || S.recs['bd' + id.slice(2)] && S.recs['bd' + id.slice(2)].reg) return regPut(id, data, false, quiet, kind); }   /* the shared register: buildings, and the LCC of a building that lives there */   /* the shared building register (2026-12-03) */
    var e = S.me.team.epoch, cur = S.recs[id];
    var s = await seal(data, id + '|' + kind + '|' + e, e);
    var sm = undefined;   /* no change log – nothing about the change is sent (JP 2026-11-24 22:57) */
    try {
      var body = { id: id, k: kind, e: e, iv: s.iv, ct: s.ct, v: cur ? cur.v : 0, s: sm }; if (g) body.g = g; if (nq) body.nq = 1;
      var res = await api('rec', { method: 'PUT', body: body });
      LIX = null; S.recs[id] = { id: id, k: kind, v: res.v, t: res.t, by: S.me.email, e: e, d: data };
      S.raw[id] = { id: id, k: kind, e: e, iv: s.iv, ct: s.ct, v: res.v, t: res.t, by: S.me.email, seq: res.seq }; saveCache();
      S.seq = Math.max(S.seq, res.seq - 1);
      return true;
    } catch (err) {
      if (err.offline) { enqueue(Object.assign({ id: id, k: kind, e: e, iv: s.iv, ct: s.ct, v: cur ? cur.v : 0, s: sm }, g ? { g: g } : {}, nq ? { nq: 1 } : {})); LIX = null; S.recs[id] = Object.assign({}, cur || {}, { id: id, k: kind, by: S.me.email, e: e, d: data, del: 0, pending: 1 }); return true; }
      if (err.status === 409) await pull(false).catch(function () {});
      if (quiet) { if (err.status === 409 && quiet !== 2) return putRec(kind, id, data, sum, g, 2); return false; }   /* a small record of your own (where you left off): no message, one more try after another device's copy */
      toast(failMsg(err)); return false;
    }
  }
  async function delRec(id, sum, bn, nq) {   /* bn: the whole thing this goes with (a befaring's finding) – it follows it into the papirkurv */
    var cur = S.recs[id]; if (!cur) return false; BIN.at = 0;   /* the papirkurv is read again next time it is shown */
    if (cur.reg) return regPut(id, null, true);
    var e = S.me.team.epoch, sm = undefined;   /* no change log (JP 2026-11-24 22:57) */
    try { var res = await api('rec', { method: 'PUT', body: Object.assign({ id: id, k: cur.k, del: true, v: cur.v, s: sm }, bn ? { bn: bn } : {}, nq ? { nq: 1 } : {}) }); LIX = null; cur.del = 1; cur.dt = Date.now(); cur.v = res.v; if (S.raw[id]) { S.raw[id] = Object.assign({}, S.raw[id], { del: 1, v: res.v }); saveCache(); } return true; }
    catch (err) { if (err.offline) { enqueue(Object.assign({ id: id, k: cur.k, del: true, v: cur.v, s: sm }, bn ? { bn: bn } : {})); LIX = null; cur.del = 1; cur.dt = Date.now(); return true; } toast(failMsg(err)); return false; }
  }

  /* where you are: #overview, #meetings, #m=<id>, #actions (#team and #req open Settings → The team / Requests) */
  S.tab = function () { var h = location.hash.slice(1); if (/^(docs|files|d[cr]=)/.test(h) && (!dtabsOn().length || !sees('docs'))) return 'overview'; if (/^(insp$|in=)/.test(h)) return pageOn('insp') && sees('insp') ? 'insp' : 'overview'; if (h === 'lcc' || /^lcc=/.test(h)) return planOn() ? 'lcc' : pageOn('insp') && sees('insp') && lccSees() ? 'insp' : 'overview'; if (h === 'ut') return lccSees() && pageOn('ut') ? 'ut' : 'overview'; if (/^ut=/.test(h)) return lccSees() && pageOn('ut') ? 'utb' : 'overview';   /* a building's LCC analysis, under Utvikling (2026-12-05) */ if (/^(fo|dd=)/.test(h)) return pageOn('fo') && sees('fo') ? 'fo' : 'overview'; if (/^drift(=|$)/.test(h)) return pageOn('dr') && sees('drift') ? 'dr' : 'overview';   /* FDVU (JP 2026-12-04): Forvaltning (#fo, #fo=ks, #dd=<case>), Drift (#drift, #drift=av|an – #dr= is a Documentation requirements project), Utvikling (#ut) */ if (/^bg=/.test(h)) return 'bld'; if ((/^(meetings$|m=)/.test(h) && !(sees('meet') && pageOn('meet'))) || (h === 'actions' && !(sees('act') && pageOn('act')))) return 'overview';   /* an area their work role has no access to (JP 2026-12-01) */   /* Befaringer is its own page (JP 2026-11-30 17:34) */ if (/^m=/.test(h)) return 'meetings'; if (/^d[cr]=/.test(h) || h === 'files') return 'docs'; if (/^search=/.test(h)) return 'search';   /* no menu item lit while you search (live review 2026-11-25) */
    return /^(overview|meetings|actions|docs|lcc)$/.test(h) ? h : 'overview'; };
  /* a page opened from a row (2026-12-07): the browser's view transition – the row grows into the new page while the old page fades (snapshots, moved by the
     screen's graphics part). Only right after a tap on a row, never while Team is busy; a tap during it finishes it at once */
  function navDraw() { var e0 = S.entered; if (S.edit) endEdit(true); closeSheet(true); draw(); window.scrollTo(0, 0);
    var dj = MO.dir(); if (dj && S.entered === e0) setTimeout(function () { var rt = ['fdRoot', 'vhRoot'].map(function (id) { return document.getElementById(id); }).filter(function (x) { return x && x.offsetHeight > 40; })[0]; if (rt) MO.enter(rt, dj); }, 0); }   /* Drift/Vedlikehold route inside their own frame */
  window.addEventListener('hashchange', function () {
    MO.nav();
    var r = LASTROW.el, de = document.documentElement;
    if (!document.startViewTransition || !r || !r.isConnected || Date.now() - LASTROW.t > 900 || MO.off() || MO.busy() || MO.lite() || S.edit) return navDraw();
    LASTROW = { el: null, t: 0 }; r.style.viewTransitionName = 'mo-row'; MO.vt = true; de.classList.add('mo-vt'); MO.sample(460);
    var vt; try { vt = document.startViewTransition(function () { r.style.viewTransitionName = ''; navDraw();
      var to = [].filter.call($app.querySelectorAll(':scope > :not(nav):not(.t-xbar), #fdRoot, #vhRoot'), function (x) { return x.offsetHeight > 40; }).pop(); if (to) { to.style.viewTransitionName = 'mo-row'; MO.vtTo = to; } }); }
    catch (x) { r.style.viewTransitionName = ''; MO.vt = false; de.classList.remove('mo-vt'); return navDraw(); }
    var skip = function () { try { vt.skipTransition(); } catch (x) {} };
    de.addEventListener('pointerdown', skip, { once: true, capture: true });
    vt.finished.finally(function () { de.removeEventListener('pointerdown', skip, true); MO.vt = false; de.classList.remove('mo-vt'); if (MO.vtTo) { MO.vtTo.style.viewTransitionName = ''; MO.vtTo = null; } });
  });

  function palCfg() { var r = S.recs.cfgpalette; return r && !r.del && r.d && window.__teamPals && window.__teamPals[r.d.p] ? r.d.p : 'std'; }
  function palSync() { var id = palCfg(), cur = document.documentElement.getAttribute('data-pal') || 'std'; if (id !== cur) window.__teamPal(id === 'std' ? '' : id); try { localStorage.setItem('team.pal.' + S.tid, id === 'std' ? '' : id); } catch (e) {} }
  function palAdmin() {
    if (rank() < 3 || !window.__teamPals) return '';
    var P = window.__teamPals, cur = palCfg(), ids = ['std'].concat(Object.keys(P).filter(function (k) { return P[k]; }));
    return '<p class="t-h">' + L('Colours', 'Farger') + '</p><div class="t-pals" role="radiogroup" aria-label="' + L('The team\'s colours', 'Teamets farger') + '">' + ids.map(function (id) {
      var p = P[id], name = id === 'std' ? L('Dark blue (standard)', 'Mørkeblå (standard)') : L(p.n[0], p.n[1]), sw = id === 'std' ? '#2a2859' : p.sw;
      return '<button type="button" class="t-pal" role="radio" aria-checked="' + (id === cur) + '" data-act="pal" data-pal="' + id + '"><span class="t-palsw" style="background:' + sw + '"></span>' + esc(name) + '</button>'; }).join('') +
      '</div><p class="t-small">' + L('Everyone in the team sees this colour – on buttons, the menu, the line at the top and the reports. Light colours get dark text on them. Grades and statuses keep their own colours.', 'Alle i teamet ser denne fargen – på knapper, menyen, streken øverst og rapportene. Lyse farger får mørk tekst på seg. Tilstandsgrader og statuser beholder sine egne farger.') + '</p>';
  }
  /* a dropdown that is open is never redrawn under you (JP 2026-11-25 "boxes … do not keep themselves open"): from the press on a <select> until
     you pick, leave it or press Escape, a redraw waits and runs right after */
  /* the opening waits until the popup has been drawn (JP 2026-11-26 20:14 "stuttering"): building a big popup took 60–100 ms, and an animation
     started in that same frame jumped half-way – now it is held still until two frames later, then runs smoothly from the start */
  /* tests (webdriver) click right away: popups and page fades don't move under them there (a test can switch them back on with __ovAnim) */
  if (navigator.webdriver && !window.__ovAnim) document.documentElement.classList.add('t-still');
  function holdAnim(o) { o.classList.add('ov-wait'); requestAnimationFrame(function () { requestAnimationFrame(function () { o.classList.remove('ov-wait'); }); }); }
  /* a popup opens with a short fade once; when a redraw puts the same popup back it gets .ov-still, so the opening never replays (JP 2026-11-25) */
  (function () { var SEL = '.dcn-ov, .dx-tov, .t-sheetbg, .t-edov', open = {}, gone = {}, born = {}, seen = typeof WeakSet === 'function' ? new WeakSet() : null;   /* seen: a node only moved (a popup lifted to the page's end) is not a redraw */
    var key = function (o) { var c = o.firstElementChild; return String(o.className).replace(/\b(ov-still|ov-wait|ov-ghost|dcn-lifted)\b/g, '').replace(/\s+/g, ' ').trim() + '|' + ((c && c.getAttribute('aria-label')) || ''); };
    var each = function (n, f) { if (!n || n.nodeType !== 1) return; if (n.classList.contains('ov-ghost')) return; if (n.matches(SEL)) f(n); [].forEach.call(n.querySelectorAll(SEL), function (x) { if (!x.classList.contains('ov-ghost')) f(x); }); };
    /* closing fades too (JP 2026-11-26 20:55): a popup taken away is put back for a moment as a copy that can't be touched (.ov-ghost) and fades out;
       a popup drawn again in the same moment is a redraw, not a close. Scroll positions are carried over, so the copy doesn't jump. */
    var SCR = typeof Set === 'function' ? new Set() : null;
    document.addEventListener('scroll', function (e) { var t = e.target; if (SCR && t && t.nodeType === 1 && t.closest && t.closest(SEL)) { t.__st = t.scrollTop; SCR.add(t); } }, true);
    var calm = function () { var de = document.documentElement; return (navigator.webdriver && !window.__ovGhost) || document.hidden || de.classList.contains('mo-off') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
    var ghost = function (o) { if (calm() || o.classList.contains('ov-ghost')) return; var g = o.cloneNode(true), sc = [];
      if (SCR) SCR.forEach(function (t) { if (!t.isConnected && (t === o || o.contains(t))) { sc.push(t); SCR.delete(t); } });
      g.classList.remove('ov-wait'); g.classList.add('ov-still', 'ov-ghost'); g.setAttribute('aria-hidden', 'true'); g.inert = true; g.removeAttribute('id'); [].forEach.call(g.querySelectorAll('[id]'), function (x) { x.removeAttribute('id'); });
      document.body.appendChild(g);
      if (sc.length) { var A = [o].concat([].slice.call(o.querySelectorAll('*'))), B = [g].concat([].slice.call(g.querySelectorAll('*'))); sc.forEach(function (t) { var i = A.indexOf(t); if (i >= 0 && B[i]) B[i].scrollTop = t.__st; }); }
      setTimeout(function () { g.remove(); if (!document.querySelector('.dcn-ov:not(.ov-ghost), .dx-tov:not(.ov-ghost)')) document.documentElement.classList.remove('dcn-modal'); }, 200); };
    new MutationObserver(function (ms) { var shut = []; ms.forEach(function (m) {
      [].forEach.call(m.addedNodes, function (n) { each(n, function (o) { var k = key(o); if (!(seen && seen.has(o)) && (open[k] || (gone[k] && Date.now() - gone[k] < 600))) { var el = Date.now() - (born[k] || 0); if (el < 380) { o.style.animationDelay = -el + 'ms'; if (o.firstElementChild) o.firstElementChild.style.animationDelay = -el + 'ms'; } else o.classList.add('ov-still'); } else if (!(seen && seen.has(o))) { born[k] = Date.now(); holdAnim(o); } if (seen) seen.add(o); open[k] = (open[k] || 0) + 1; delete gone[k]; }); });
      [].forEach.call(m.removedNodes, function (n) { each(n, function (o) { var k = key(o); open[k] = (open[k] || 1) - 1; if (open[k] <= 0) { delete open[k]; gone[k] = Date.now(); } shut.push([o, k]); }); });
    }); shut.forEach(function (x) { if (!x[0].isConnected && !open[x[1]]) ghost(x[0]); }); }).observe(document.body, { childList: true, subtree: true }); })();
  /* a new version comes in by itself (JP 2026-11-25 – his tab ran code from before the last release): Team notes the files it started with and looks
     again when it opens, when you come back to it and every 5 minutes; with nothing open or being typed it reloads quietly, otherwise a small button offers it */
  var BUILD = '93f8f97deca0';   /* stamped by _team/build.py – the same as /version.txt for this release */
  /* ---------- motion (JP 2026-12-07 «go for the build», preview https://claude.ai/artifact/Ec5XoRpH5LBYmkEkFbaWaj) ----------
     One motion language for Team: one soft spring (--spr), short distances, only transform and opacity (the screen's graphics part moves a finished
     picture – nothing is laid out or painted again), never more than 8 things in a cascade or 40 rows at once. Guards: nothing moves with reduced
     motion, under tests (unless __moTest), in a hidden tab, or while Team is busy (a long task in the last 250 ms) – then the content just appears.
     A watchdog measures the frames of every animation; a device that drops frames twice gets plain fades only (html.mo-lite) until the next release. */
  var MO = (function () {
    var de = document.documentElement, mm = function (q) { return !!(window.matchMedia && matchMedia(q).matches); };
    var SPR = (function () { var z = .8, w = 2 * Math.PI / .45, wd = w * Math.sqrt(1 - z * z), p = []; for (var i = 0; i <= 40; i++) { var t = i / 40; p.push(+(1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t))).toFixed(4)); } p[40] = 1;
      return window.CSS && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)') ? 'linear(' + p.join(', ') + ')' : 'cubic-bezier(.2, .9, .3, 1)'; })();
    var OUT = 'cubic-bezier(.4, 0, 1, 1)';
    try { de.style.setProperty('--spr', SPR); } catch (x) {}
    var LK = 'team.molite', lite = false;
    try { var lv = JSON.parse(localStorage.getItem(LK) || 'null'); lite = !!(lv && lv.b === BUILD && lv.n >= 2); } catch (x) {}
    if (lite) de.classList.add('mo-lite');
    var lastLong = 0;
    try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { if (e.duration > 80) lastLong = performance.now(); }); }).observe({ entryTypes: ['longtask'] }); } catch (x) {}
    function off() { return (navigator.webdriver && !window.__moTest) || document.hidden || de.classList.contains('t-still') || de.classList.contains('mo-off') || mm('(prefers-reduced-motion: reduce)'); }
    function busy() { return performance.now() - lastLong < 250 || (window.__moBusy && window.__moBusy()); }
    /* the watchdog: one sampler for every animation running; ≥3 frames over 50 ms and a fifth of them slow is one strike, two strikes in three days = fades only */
    var watch = { on: false, until: 0, f: 0, slow: 0, last: 0 };
    function sample(ms) { watch.until = Math.max(watch.until, performance.now() + ms + 80); if (watch.on || window.__moNoWatch) return; watch.on = true; watch.f = watch.slow = 0; watch.last = 0;
      var loop = function (t) { if (watch.last) { watch.f++; if (t - watch.last > 50) watch.slow++; } watch.last = t;
        if (t < watch.until && !document.hidden) return requestAnimationFrame(loop);
        watch.on = false; if (watch.slow >= 3 && watch.slow / Math.max(1, watch.f) > .2) strike(); };
      requestAnimationFrame(loop); }
    function strike() { try { var v = JSON.parse(localStorage.getItem(LK) || 'null'); if (!v || v.b !== BUILD || Date.now() - v.t > 3 * 864e5) v = { b: BUILD, n: 0, t: Date.now() }; v.n++; localStorage.setItem(LK, JSON.stringify(v)); if (v.n >= 2) { lite = true; de.classList.add('mo-lite'); } } catch (x) {} }
    var OK = { transform: 1, opacity: 1, offset: 1, easing: 1 };
    /* run one animation. kf = keyframes with transform/opacity only (anything else is dropped – rule 1); o.d ms, o.delay, o.e easing, o.dir 'in'|'out' for the fades-only fallback */
    function run(el, kf, o) { o = o || {};
      if (!el || !el.animate || off() || (!o.force && busy())) return Promise.resolve(false);
      kf = kf.map(function (k) { var c = {}; for (var p in k) if (OK[p]) c[p] = k[p]; return c; });
      var d = o.d || 300, e = o.e || SPR;
      if (lite) { if (!o.dir) return Promise.resolve(false); kf = o.dir === 'out' ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }]; d = Math.min(d, 160); e = 'ease'; }
      sample(d + (o.delay || 0));
      try { var a = el.animate(kf, { duration: d, delay: o.delay || 0, easing: e, fill: o.keep ? 'forwards' : 'backwards' }); return a.finished.then(function () { return true; }, function () { return false; }); } catch (x) { return Promise.resolve(false); }
    }
    /* a short cascade: at most 8 things, 35 ms apart – the rest are simply there */
    function cascade(els, o) { o = o || {}; var n = 0; [].forEach.call(els || [], function (el) { if (!el || n >= 8) return; if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') return;
      run(el, [{ opacity: 0, transform: 'translateY(' + (o.y || 8) + 'px) scale(.99)' }, { opacity: 1, transform: 'none' }], { d: o.d || 380, delay: (o.delay || 0) + n * 35, dir: 'in' }); n++; }); }
    /* the page's zoom (Team scales the whole page on a PC) – lengths from getBoundingClientRect are divided by it */
    function zoom() { var z = parseFloat(getComputedStyle(de).zoom); return z > 0 ? z : 1; }
    /* rows keep their place on screen when a list is drawn again: moved rows glide to their new place, a removed row slides out, a few new ones come in.
       keyOf(row) = the row's own id; only the same view (sameView) and only when a handful changed – a filter or a new page just shows */
    var ROWS = 'li, .fd-tr, .vh-row, .t-frow';
    function rowKey(el) { var d = el.dataset || {}; if (d.id) return 'i' + d.id; for (var k in d) { var v = d[k]; if (k !== 'tick' && /^[a-z0-9]{8,40}$/i.test(v || '')) return k + v; } var c = el.querySelector && el.querySelector('[data-id]'); return c ? 'i' + c.dataset.id : ''; }
    function snap(root, skip) { var m = {}; if (!root) return m; var rs = root.querySelectorAll(ROWS), vh = innerHeight; if (rs.length > 400) return null;
      [].forEach.call(rs, function (r) { if (skip && r.closest(skip)) return; var k = rowKey(r); if (!k || m[k]) return; var b = r.getBoundingClientRect(); if (b.bottom < -40 || b.top > vh + 40 || !b.height) return; m[k] = { el: r, b: b }; }); return m; }
    function keep(root, mutate, sameView, skip) {   /* skip: rows inside these are left alone (Documentation's popups – the naming tool) */
      var was = sameView && !off() && !busy() && !lite ? snap(root, skip) : null; mutate(); if (!was) return;
      var now = snap(root, skip); if (!now) return; var moved = [], gone = [], born = [];
      Object.keys(now).forEach(function (k) { var o = was[k], n = now[k]; if (!o) born.push(n.el); else { var dy = o.b.top - n.b.top; if (Math.abs(dy) > 1) moved.push([n.el, dy]); } });
      Object.keys(was).forEach(function (k) { if (!now[k]) gone.push(was[k]); });
      if (moved.length > 40 || gone.length > 3 || born.length > 5) {   /* a filter or a sort of a long list: the rows now on screen come in once, in a short cascade (2026-12-07 «more animation») */
        if (born.length > 5 && Date.now() - lastTap < 1500) cascade(born.slice(0, 8).map(function (x) { return x; }), { y: 6, d: 320 }); return; }
      var z = zoom();
      moved.forEach(function (m) { var far = Math.abs(m[1]) > 60;   /* a row that changes group (done, moved to another day) lifts a little on its way */
        run(m[0], far ? [{ transform: 'translateY(' + (m[1] / z) + 'px) scale(1.02)' }, { transform: 'translateY(' + (m[1] / z * .3) + 'px) scale(1.02)', offset: .55 }, { transform: 'none' }] : [{ transform: 'translateY(' + (m[1] / z) + 'px)' }, { transform: 'none' }], { d: far ? 520 : 420 }); });
      /* a removed row: a copy inside a copy of its list (so the list's own styles still fit it), where it was, sliding out */
      gone.forEach(function (g) { var b = g.b, par = g.el.parentNode, w = par && par.cloneNode ? par.cloneNode(false) : document.createElement('div'), c = g.el.cloneNode(true);
        [w, c].forEach(function (x) { x.removeAttribute && x.removeAttribute('id'); }); [].forEach.call(c.querySelectorAll('[id]'), function (x) { x.removeAttribute('id'); });
        w.inert = true; w.setAttribute('aria-hidden', 'true'); w.classList.add('mo-ghost'); c.style.margin = '0'; w.appendChild(c);
        w.style.cssText = 'position:fixed;margin:0;padding:0;border:0;z-index:5;pointer-events:none;list-style:none;overflow:hidden;background:var(--card);left:' + b.left / z + 'px;top:' + b.top / z + 'px;width:' + b.width / z + 'px;height:' + b.height / z + 'px';
        document.body.appendChild(w); run(w, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-28px)' }], { d: 170, e: OUT, force: true }).then(function () { w.remove(); }); });
      if (gone.length || moved.length) born.forEach(function (el, i) { run(el, [{ opacity: 0, transform: 'translateX(-20px)' }, { opacity: 1, transform: 'none' }], { d: 380, delay: 60 + i * 35, dir: 'in' }); });
    }
    /* reorder rows already on the page (sorting by a column): measure, move, glide */
    function reorder(root, mutate) { var was = !off() && !lite && root ? [].map.call(root.children, function (r) { return [r, r.getBoundingClientRect().top]; }) : null; mutate(); if (!was || was.length > 60) return; var z = zoom();
      was.forEach(function (w) { var dy = w[1] - w[0].getBoundingClientRect().top; if (Math.abs(dy) > 1) run(w[0], [{ transform: 'translateY(' + dy / z + 'px)' }, { transform: 'none' }], { d: 460 }); }); }
    /* the sliding line under page tabs (.t-ptabs): Team draws the tabs again on each change, so the line remembers where it was per row of tabs */
    var TABS = {};
    function tabs(root) { [].forEach.call((root || document).querySelectorAll('.t-ptabs'), function (bar) {
      var items = [].filter.call(bar.children, function (x) { return /^(A|BUTTON)$/.test(x.tagName); }), cur = items.filter(function (x) { return x.getAttribute('aria-selected') === 'true'; })[0];
      if (!cur) return; var key = items.map(function (x) { return x.textContent.trim(); }).join('|'), ind = bar.querySelector(':scope > .mo-ind');
      if (!ind) { ind = document.createElement('i'); ind.className = 'mo-ind'; ind.setAttribute('aria-hidden', 'true'); bar.appendChild(ind); }
      var L = cur.offsetLeft, W = cur.offsetWidth, was = TABS[key];
      ind.style.width = W + 'px'; ind.style.transform = 'translateX(' + L + 'px)'; bar.classList.add('mo-i');
      if (was && (was.L !== L || was.W !== W) && was.t > Date.now() - 4000) run(ind, [{ transform: 'translateX(' + was.L + 'px) scaleX(' + (was.W / W) + ')' }, { transform: 'translateX(' + L + 'px)' }], { d: 420 });
      TABS[key] = { L: L, W: W, t: Date.now() }; }); }
    /* calm placeholders in the shape of the page that is coming (the first time LCC, Vedlikehold, Drift … load) */
    function skel(kind) { var b = function (h, w) { return '<i class="mo-sk" style="height:' + h + 'px' + (w ? ';width:' + w : '') + '"></i>'; };
      return '<div class="mo-skel" role="status" aria-label="' + esc(L('Loading …', 'Laster …')) + '">' + b(14, '22%') + b(30, '46%') + '<div class="mo-skt">' + b(76) + b(76) + b(76) + b(76) + '</div>' + b(44) + b(44) + b(44) + (kind === 'long' ? b(44) + b(44) : '') + '</div>'; }
    /* the content arrives over the placeholders: its first blocks in a short cascade */
    function arrive(el) { if (!el) return; var kids = [].filter.call(el.querySelectorAll(':scope > *, :scope > * > *'), function (x) { return x.offsetHeight > 20; }).slice(0, 8); cascade(kids, { y: 8 }); }
    /* ---- more motion (JP 2026-12-07 23:56 «you can just build it») ----
       lastTap: the time of the person's last tap or key – numbers count and lists cascade only right after one (or a page change), never on a poll */
    var lastTap = 0, NAV = 0;
    document.addEventListener('pointerdown', function () { lastTap = Date.now(); }, true);
    document.addEventListener('keydown', function () { lastTap = Date.now(); }, true);
    /* 1. the chosen thing glides: in the menu, a segmented choice or a row of filter chips, a soft pill flies from the old choice to the new one.
       It works whatever draws the new choice (Team, a module, a sheet): the old place is measured on the press, the new one found after the redraw. */
    /* mode 'u': the pill slides under the items (their own background is see-through: the menu, a segmented switch); 'r': a ring glides over
       chips that have a background of their own, and the chosen chip's fill shows at once */
    var PILL = [['.t-tabs', 'button', '[aria-current="true"]', 'u'], ['.vh-seg', 'button', '.on', 'u'], ['.t-gseg', 'button', '[aria-pressed="true"]', 'r'], ['.fd-chips', '.fd-chip', '[aria-pressed="true"]', 'r'],
      ['.t-pick', 'label', ':has(> input:checked)', 'r'], ['.t-gpl', 'button', '[aria-pressed="true"]', 'r']];
    var sigOf = function (g, p) { return g.className.replace(/\bmo-pg\w*\b/g, '').trim() + '|' + itemsOf(g, p).map(function (c) { var a = []; for (var i = 0; i < c.attributes.length; i++) { var n = c.attributes[i].name; if ((/^data-/.test(n) && n !== 'data-cur') || n === 'aria-label' || n === 'for') a.push(n + '=' + c.attributes[i].value); } return a.join(','); }).join(';'); };
    var itemsOf = function (g, p) { return [].filter.call(g.querySelectorAll(p[1]), function (x) { return x.closest(p[0]) === g; }); };
    document.addEventListener('pointerdown', function (e) { if (off() || lite || e.button) return; var t = e.target; if (!t || !t.closest) return;
      PILL.some(function (p) { var it = t.closest(p[1]), g = it && it.closest(p[0]); if (!g) return false; var its = itemsOf(g, p), cur = its.filter(function (x) { return x.matches(p[2]); })[0];
        if (!cur || cur === it || its.indexOf(it) < 0) return true; var all = [].slice.call(document.querySelectorAll(p[0]));
        var go = { p: p, sig: sigOf(g, p), idx: all.indexOf(g), b: cur.getBoundingClientRect(), who: its.indexOf(it) };
        var tries = [0, 40, 120, 260, 420], look = function (n) { if (n >= tries.length) return; setTimeout(function () { if (!flyPill(go)) look(n + 1); }, tries[n]); };
        requestAnimationFrame(function () { look(0); }); return true; }); }, true);
    function flyPill(go) { var p = go.p, gs = [].filter.call(document.querySelectorAll(p[0]), function (g) { return sigOf(g, p) === go.sig; }); if (!gs.length) return false;
      var g = gs.length === 1 ? gs[0] : gs[Math.min(go.idx, gs.length - 1)], items = itemsOf(g, p), cur = items.filter(function (x) { return x.matches(p[2]); })[0];
      if (!cur || cur !== items[go.who]) return false;   /* the new choice isn't drawn yet */
      if (g.querySelector(':scope > .mo-pill')) return true;
      var nb = cur.getBoundingClientRect(), gb = g.getBoundingClientRect(), z = zoom(); if (!nb.width || (Math.abs(nb.left - go.b.left) < 2 && Math.abs(nb.top - go.b.top) < 2)) return true;
      if (Math.abs(nb.top - go.b.top) > 500) return true;   /* not held back by busy(): the page change itself was the long task, and the pill moves on the graphics part only */
      var ring = p[3] === 'r', cs = getComputedStyle(cur), pill = document.createElement('i'); pill.className = 'mo-pill' + (ring ? ' r' : ''); pill.setAttribute('aria-hidden', 'true');
      var x = (nb.left - gb.left) / z - g.clientLeft + g.scrollLeft, y = (nb.top - gb.top) / z - g.clientTop + g.scrollTop;
      pill.style.cssText = 'width:' + nb.width / z + 'px;height:' + nb.height / z + 'px;transform:translate(' + x + 'px,' + y + 'px);border-radius:' + cs.borderRadius + (ring ? '' : ';background:' + cs.backgroundColor + ';box-shadow:' + cs.boxShadow);
      var stat = getComputedStyle(g).position === 'static';
      g.classList.add('mo-pg'); if (stat) g.classList.add('mo-pgr'); cur.classList.add(ring ? 'mo-ptr' : 'mo-pto'); g.insertBefore(pill, g.firstChild);
      var ox = (go.b.left - gb.left) / z - g.clientLeft + g.scrollLeft, oy = (go.b.top - gb.top) / z - g.clientTop + g.scrollTop;
      run(pill, [{ transform: 'translate(' + ox + 'px,' + oy + 'px) scale(' + go.b.width / nb.width + ',' + go.b.height / nb.height + ')' }, { transform: 'translate(' + x + 'px,' + y + 'px)' }], { d: 380, force: true })
        .then(function () { pill.remove(); cur.classList.remove('mo-pto', 'mo-ptr'); g.classList.remove('mo-pg', 'mo-pgr'); });
      return true; }
    /* 2. numbers and charts (JP 2026-12-08 «numbers load very fast, and again on every menu change»): a number is there at once – it rolls in only when it
       has changed since you last saw that page; bars grow calmly the first time a page is seen in this session (sessionStorage `team.mo.seen`), after that
       only a bar whose length changed grows or shrinks to it. What was seen is kept per page (the hash), so another page or building never counts as a change.
       Polls never start a growth. */
    var NUMS = {}, BARS = {}, NSEL = '.vh-tile > b, .fd-tile > b, .t-bgtile > b, .kit-tile > b, .t-mtiles > div > b, .lcx .tile b';
    var BSEL = '.vh-chart i[style*="height"], .fd-enc i[style*="height"], .vh-bar > i, .vh-row i[style*="width"], .vh-cmpbar i[style*="width"], .t-pbar, .dc-bar, .fd-bar > i, .fd-mbar > i, .rp-bt > i';
    var SKIP = '.vh-rep, .rp-os, .mo-ghost, .ov-ghost, .mo-sk, .t-ia4';
    var ink = function (el) { return el.closest('.t-sheet') ? 's' : el.closest('#fdRoot') ? 'f' : el.closest('#vhRoot') ? 'v' : el.closest('#lccRoot') ? 'l' : el.closest('#wkDocCtl, #wkDocReq') ? 'd' : 'a'; };
    var fresh = function () { return Date.now() - NAV < 2500 || Date.now() - lastTap < 1500; };
    var NUMRX = /^\d{1,3}(?:[ \u00a0\u202f]\d{3})*(?:,\d+)?(?:\s|$)/;
    var SEEN = (function () { try { return JSON.parse(sessionStorage.getItem('team.mo.seen') || '{}') || {}; } catch (x) { return {}; } })();
    function seen(r) { if (SEEN[r]) return; SEEN[r] = 1; try { var k = Object.keys(SEEN); if (k.length > 300) delete SEEN[k[0]]; sessionStorage.setItem('team.mo.seen', JSON.stringify(SEEN)); } catch (x) {} }
    function scan() { scanT = 0; if (off() || lite || document.hidden) return; var vh = innerHeight, n = 0, cnt = {}, rt = location.hash.slice(1) || 'overview', NU = NUMS[rt] || (NUMS[rt] = {}), BA = BARS[rt] || (BARS[rt] = {});
      [].forEach.call(document.querySelectorAll(NSEL), function (b) { if (b.closest(SKIP)) return; var lab = b.parentNode.querySelector('small'), k0 = ink(b) + '|' + (lab ? lab.textContent.trim() : ''), k = k0 + '|' + (cnt[k0] = (cnt[k0] || 0) + 1);
        var tx = b.textContent.trim(), was = NU[k]; NU[k] = tx; if (was === undefined || was === tx || !NUMRX.test(tx) || /^\d{1,2}\.\s/.test(tx)) return;
        var r = b.getBoundingClientRect(); if (!r.height || r.bottom < 0 || r.top > vh || n >= 8 || busy()) return;
        if (getComputedStyle(b).display !== 'inline') { n++; run(b, [{ opacity: 0, transform: 'translateY(.45em)' }, { opacity: 1, transform: 'none' }], { d: 360, dir: 'in' }); } });
      var nb = 0, first = !SEEN[rt], any = 0, PM = new Map(), pc = {}; [].forEach.call(document.querySelectorAll(BSEL), function (el) { if (el.closest(SKIP)) return; var par = el.parentNode, pk = ink(el) + '|' + (par.className || par.tagName);
        if (!PM.has(par)) PM.set(par, pc[pk] = (pc[pk] || 0) + 1); var k = pk + '|' + PM.get(par) + '|' + [].indexOf.call(par.children, el);
        var v = el.getBoundingClientRect(), st = el.getAttribute('style') || '', vert = /height/.test(st) && !/width/.test(st), len = vert ? v.height : v.width, was = BA[k]; BA[k] = len; if (len) any = 1;
        if (!len || nb > 80 || (was !== undefined && Math.abs(was - len) < 1) || v.bottom < 0 || v.top > vh || busy()) return;
        if (was === undefined && !(first && fresh())) return; nb++;
        var from = was === undefined ? 0 : Math.max(0, was / len), s = function (x) { return vert ? 'scaleY(' + x + ')' : 'scaleX(' + x + ')'; };
        el.style.transformOrigin = vert ? '50% 100%' : '0 50%'; run(el, [{ transform: s(from) }, { transform: 'none' }], { d: was === undefined ? 700 : 420, delay: was === undefined ? Math.min((nb - 1) * 30, 300) : 0 }); });
      if (any && !fresh()) seen(rt); else if (any) setTimeout(function () { if ((location.hash.slice(1) || 'overview') === rt) seen(rt); }, 2600); }
    var scanT = 0; function later() { if (!scanT) scanT = requestAnimationFrame(scan); }
    var IGN = '.t-upt, .t-toast, .ov-ghost, .mo-ghost, .mo-pill, .dcn-ov, .t-tabs';   /* the upload tray, messages, closing copies and the naming card change often and hold no tiles or bars */
    try { new MutationObserver(function (ms) { if (scanT) return; for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (t.nodeType === 1 && !(t.closest && t.closest(IGN)) && t !== document.body) return later();
      if (t === document.body) for (var j = 0; j < ms[i].addedNodes.length; j++) { var a = ms[i].addedNodes[j]; if (a.nodeType === 1 && !a.matches(IGN)) return later(); } } }).observe(document.body, { childList: true, subtree: true }); } catch (x) {}
    /* 3. something opened (a fold, «Per fane», a year in the plan): what came out arrives row by row */
    var OPEN = ['[data-gx]', '[data-ipfold]', 'summary'];
    document.addEventListener('click', function (e) { if (off() || lite) return; var t = e.target && e.target.closest && e.target.closest(OPEN.join(', ')); if (!t) return;
      if (t.tagName === 'SUMMARY') { var d = t.parentNode; setTimeout(function () { if (d.open && d.isConnected) cascade([].filter.call(d.children, function (c) { return c !== t; }).concat([].slice.call(d.querySelectorAll(':scope > * > .vh-it, :scope > * > li, :scope > * > .fd-tr'))).slice(0, 8), { y: 6, d: 320 }); }, 0); return; }
      var attr = t.hasAttribute('data-gx') ? 'data-gx' : 'data-ipfold', val = t.getAttribute(attr), box = t.hasAttribute('data-gx') ? '.t-gar' : '.t-igrp, .t-ipgrp, section';
      [40, 140, 300].forEach(function (ms, i) { setTimeout(function () { var nb = [].filter.call(document.querySelectorAll('[' + attr + '="' + val + '"]'), function (x) { return x.getAttribute('aria-expanded') !== 'false'; })[0], bx = nb && nb.closest(box);
        if (!bx || bx.__moOpen > Date.now() - 600) return; var rows = bx.querySelectorAll('.t-gtr, .t-ipart, .t-ip, li'); if (!rows.length) return; bx.__moOpen = Date.now(); cascade([].slice.call(rows, 0, 8), { y: 6, d: 320 }); }, ms); }); });
    /* a tick that is set pops */
    document.addEventListener('change', function (e) { var t = e.target; if (!t || t.type !== 'checkbox' || !t.checked || off() || lite) return; var f = function (el) { if (el && el.isConnected) run(el, [{ transform: 'scale(.6)' }, { transform: 'scale(1.15)', offset: .5 }, { transform: 'none' }], { d: 300 }); };
      f(t); }, true);
    /* 4. pages have a direction: going in (a building, a project, a meeting) comes from the right, ‹ back from the left */
    var depth = function (h) { if (/^search=/.test(h)) return 0; return (/&[ak](&|$)/.test(h) ? 1 : 0) + (/&e=|^(m|in|bg|dd|dc|dr|ut|lcc)=/.test(h) ? 1 : 0); };
    var lastH = location.hash.slice(1), dirN = { d: '', t: 0 };
    function nav() { var h = location.hash.slice(1); if (h === lastH) return; var a = depth(lastH), b = depth(h); dirN = { d: b > a ? 'f' : b < a ? 'b' : '', t: Date.now() }; lastH = h; NAV = Date.now(); }   /* called first thing on every hash change */
    function dir() { return Date.now() - dirN.t < 600 ? dirN.d : ''; }
    /* a module that routes inside its own frame (Drift, Vedlikehold) slides the same way */
    function enter(el, d) { if (!el || !d) return; run(el, [{ opacity: 0, transform: 'translateX(' + (d === 'f' ? 24 : -24) + 'px)' }, { opacity: 1, transform: 'none' }], { d: 340, dir: 'in' }); }
    NAV = Date.now();
    return { SPR: SPR, OUT: OUT, off: off, busy: busy, run: run, cascade: cascade, keep: keep, reorder: reorder, tabs: tabs, skel: skel, arrive: arrive, zoom: zoom, lite: function () { return lite; }, sample: sample, dir: dir, enter: enter, scan: scan, nav: nav, fly: flyPill };
  })();
  window.__teamMO = MO;   /* fdvu.js / vh.js / insp.js reach it through their hosts (H.mo); tests read it */
  var VT = 0;
  function calmNow() { var ae = document.activeElement; return !S.edit && !S.sheet && !document.querySelector('.dcn-ov, .dx-tov, .xv, .fdz-ov, .dc-sharing, .t-upt.go') && !(ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) && !(window.__selOpen && window.__selOpen()) && !(window.__dcKeep && window.__dcKeep()); }
  function verCheck() { if (!BUILD || Date.now() - VT < 20000 || !navigator.onLine) return; VT = Date.now();
    fetch('/version.txt', { cache: 'no-store', credentials: 'same-origin' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (v) { v = String(v || '').trim(); if (!/^[0-9a-f]{12}$/.test(v) || v === BUILD) return;
      var tried = ''; try { tried = sessionStorage.getItem('team.upd') || ''; } catch (e) {}
      if (tried !== v && calmNow()) { try { sessionStorage.setItem('team.upd', v); } catch (e) {} location.reload(); return; }   /* once per new version, so it can never loop */
      if (!document.getElementById('tUpd')) { var b = document.createElement('button'); b.id = 'tUpd'; b.type = 'button'; b.className = 't-upd'; b.textContent = L('New version – update', 'Ny versjon – oppdater'); b.onclick = function () { location.reload(); }; document.body.appendChild(b); } }, function () {}); }
  window.__verCheck = function () { VT = 0; verCheck(); };
  setTimeout(verCheck, 1500); setInterval(verCheck, 300000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) verCheck(); }); window.addEventListener('focus', verCheck);
  var SELO = null, SELT = 0;
  function selOpen() { return !!(SELO && SELO.isConnected && document.activeElement === SELO && Date.now() - SELT < 30000); }
  window.__selOpen = selOpen;
  function selDone() { if (!SELO) return; SELO = null; setTimeout(function () { if (S.drawLater) { S.drawLater = false; draw(); } window.dispatchEvent(new Event('sel:done')); }, 30); }
  document.addEventListener('pointerdown', function (e) { var sl = e.target && e.target.closest && e.target.closest('select'); if (sl) { SELO = sl; SELT = Date.now(); } else if (SELO) selDone(); }, true);
  document.addEventListener('keydown', function (e) { var t = e.target; if (t && t.tagName === 'SELECT' && /^( |Enter|ArrowDown|ArrowUp|F4)$/.test(e.key)) { SELO = t; SELT = Date.now(); } else if (SELO && (e.key === 'Escape' || e.key === 'Tab')) selDone(); }, true);
  document.addEventListener('change', function (e) { if (e.target === SELO) selDone(); }, true);
  document.addEventListener('focusout', function (e) { if (e.target === SELO) selDone(); }, true);
  /* search as you type (live review 2026-11-25: nothing showed until Enter) */
  var srchT = 0;
  document.addEventListener('input', function (e) { var t = e.target; if (!t.matches || !t.matches('.t-srch input[name=q]')) return; clearTimeout(srchT);
    srchT = setTimeout(function () { history.replaceState(null, '', '#search=' + encodeURIComponent(t.value.trim())); draw(); }, 250); });
  function draw() {
    var hh = location.hash.slice(1); if (hh === 'team' || hh === 'req') { history.replaceState(null, '', '#overview'); S.setTab = hh === 'team' ? 'members' : hh; setTimeout(settingsSheet, 0); }   /* old links and the overview card */
    refreshSet();
    palSync();
    if (!S.me || !S.me.member) return;
    if (S.unlocked === false) return;   /* locked after a while without use: the unlock screen stays */
    if (selOpen() || window.__bkOpen()) { S.drawLater = true; return; }   /* also while a building picker or ⋯ menu is open (2026-12-03) */
    S.stale = false; lockKeep();   /* the team's lock time, kept for the next start (read before the keys are opened) */
    clearTimeout(S.needsT); S.needsT = setTimeout(pushNeeds, 2500);   /* the contractors' lists follow the project */
    var h = location.hash.slice(1), body;
    if (S.edit) body = (S.edit.isNew || !S.recs[S.edit.id] ? (({ overview: viewOverview, meetings: viewMeetings, actions: viewActions, docs: viewDocs, insp: viewInspPage })[S.edit.from] || viewMeetings)() : viewMeeting(S.edit.id)) +   /* the page you were on stays behind the new meeting – it changed to Møter and flickered (JP 2026-11-25) */ '<div class="t-edov"><div class="t-edsheet" role="dialog" aria-modal="true">' + viewEdit() + '</div></div>';   /* a popup over the page, not a page of its own (JP 2026-11-17 21:39) */
    else if (/^m=/.test(h)) body = viewMeeting(h.slice(2));
    else if (/^search=/.test(h)) body = viewSearch(decodeURIComponent(h.slice(7)));
    else if (/^in=/.test(h)) body = viewInsp(h.slice(3));
    else if (/^bg=/.test(h)) body = viewBld(h.slice(3));
    else body = ({ overview: viewOverview, meetings: viewMeetings, actions: viewActions, docs: viewDocs, insp: viewInspPage, lcc: viewLcc, utb: viewLcc, ut: viewUt, fo: viewFd, dr: viewFd })[S.tab()]();
    var tab = S.tab();
    var dKey = function (d) { var sm = d.querySelector('summary'); return d.className + '|' + (sm ? sm.textContent.trim() : ''); }, dWas = {};
    [].forEach.call($app.querySelectorAll('details'), function (d) { if (!d.closest('.dc-host, #wkDocCtl, #wkDocReq')) dWas[dKey(d)] = d.open; });   /* a box you opened or closed stays that way when the page is drawn again (JP 2026-11-17 19:59) */
    var html = (S.edit ? '' : xBar()) + body + menuHtml(tab, h);
    if (html === S.lastHtml && $app.querySelector(':scope > .t-tabs')) { var fr0 = document.getElementById('fdRoot'); if (fr0) fdMount(fr0, tab, h); return; }   /* Forvaltning/Drift: the same frame, another route inside it */   /* nothing changed: leave the page alone – redrawing it every 15 s made Team stutter (JP 2026-11-17 21:35) */
    var keepL = document.getElementById('lccRoot'); if (keepL && !keepL.childElementCount) keepL = null;
    var keepV = document.getElementById('vhRoot'); if (keepV && !keepV.childElementCount) keepV = null;
    var keepF = document.getElementById('fdRoot'); if (keepF && !keepF.childElementCount) keepF = null;
    var keepC = document.getElementById('wkDocCtl'), keepR = document.getElementById('wkDocReq'), vkey = h + '|' + tab + '|' + (S.dtab || '') + '|' + !!S.edit;
    if (keepC && !keepC.childElementCount) keepC = null; if (keepR && !keepR.childElementCount) keepR = null;
    var keepSc = [];   /* moving a kept page out and back loses the scroll of its rows (LCC's alternatives on a phone, JP 2026-12-04) – put it back */
    [keepL, keepC].forEach(function (k) { if (k) [].forEach.call(k.querySelectorAll('.opts, .tabs'), function (e) { if (e.scrollLeft || e.scrollTop) keepSc.push([e, e.scrollLeft, e.scrollTop]); }); });
    S.lastHtml = html; MO.keep($app, function () { $app.innerHTML = html; }, S.vkey === vkey && !S.edit); rqBadge();
    if (/^search=/.test(h) && !S.sheet && !S.edit) { var qi = $app.querySelector('.t-srch input[name=q]'); if (qi) { qi.focus(); var qn = qi.value.length; try { qi.setSelectionRange(qn, qn); } catch (x) {} } }   /* ready to type at once, and still there after each live result (live review 2026-11-25) */
    /* Documentation keeps its own page (and an open popup or dropdown in it) when Team redraws around it – it was rebuilt from "Loading …" each time */
    [[keepC, 'wkDocCtl'], [keepR, 'wkDocReq'], [keepL, 'lccRoot'], [keepV, 'vhRoot'], [keepF, 'fdRoot']].forEach(function (x) { var nu = x[0] && document.getElementById(x[1]); if (nu && nu !== x[0]) { if (x[1] !== 'lccRoot') x[0].hidden = nu.hidden; nu.replaceWith(x[0]); } });   /* lccRoot: vh.js decides whether it shows – the new page's static hidden flashed it off and on */
    keepSc.forEach(function (k) { k[0].scrollLeft = k[1]; k[0].scrollTop = k[2]; });
    { var lr = document.getElementById('lccRoot'); if (lr && !lr.childElementCount) lccMount(lr); var vr = document.getElementById('vhRoot'); if (vr && !vr.childElementCount) vhMount(vr); var fr = document.getElementById('fdRoot'); if (fr) fdMount(fr, tab, h); }
    /* a new page or tab fades in (short and calm; off with reduced motion) */
    if (S.vkey && S.vkey !== vkey && !S.edit && !S.wasEdit && !MO.vt) { var dj = MO.lite() ? '' : MO.dir(); $app.classList.remove('t-enter', 't-dir-f', 't-dir-b'); void $app.offsetWidth; $app.classList.add('t-enter'); if (dj) $app.classList.add('t-dir-' + dj); S.entered = Date.now(); holdAnim($app); clearTimeout(S.enterT); S.enterT = setTimeout(function () { $app.classList.remove('t-enter', 't-dir-f', 't-dir-b'); }, 460); }   /* going in comes from the right, back from the left (2026-12-07) */
    S.vkey = vkey; S.wasEdit = !!S.edit; try { if (S.me && S.me.team && S.me.team.name) localStorage.setItem('team.lastName', S.me.team.name); } catch (e) {} if (window.__teamSwitchDone) setTimeout(window.__teamSwitchDone, 350);
    document.documentElement.classList.toggle('t-modal', !!S.edit);
    if (S.edit && S.edit.snap == null) S.edit.snap = edSnap();

    [].forEach.call($app.querySelectorAll('details'), function (d) { var w = dWas[dKey(d)]; if (w !== undefined && d.open !== w) d.open = w; if (d.hasAttribute('data-accd')) S.accOpen = d.open; });
    if (window.TeamInsp) window.TeamInsp.after($app);
    MO.tabs($app);
    if (tab === 'docs' && !S.edit) { S.dtabShown = S.dtab; docsReady(); if (S.dtab === 'files') loadUploads(); }
  }
  /* the menu (FDVU, JP 2026-12-04 22:40): Oversikt, Møter, Oppgaver – then Forvaltning, Drift, Vedlikehold (Befaringer + plan) and Utvikling (LCC) – then Dokumentasjon on its own.
     Nothing is removed: every old link still opens the same page. A phone shows Oversikt, Drift, Vedlikehold, Dokumentasjon and "More" for the rest. */
  function planOn() { return lccSees() && pageOn('vh.plan'); }
  function menuItems() { var vhOn = planOn() || (pageOn('insp') && sees('insp'));
    return [['overview', 'home', L('Overview', 'Oversikt'), 'overview', 1], ['meetings', 'cal', L('Meetings', 'Møter'), 'meetings', 0, sees('meet') && pageOn('meet')], ['actions', 'check', L('Actions', 'Oppgaver'), 'actions', 0, sees('act') && pageOn('act')],
      ['fo', 'house', L('Management', 'Forvaltning'), 'fo', 0, pageOn('fo') && sees('fo'), L('Property (FDVU)', 'Eiendom (FDVU)')], ['dr', 'wrench', L('Operation', 'Drift'), 'drift', 1, pageOn('dr') && sees('drift')],
      ['vh', 'lcc', L('Maintenance', 'Vedlikehold'), planOn() ? 'lcc' : 'insp', 1, vhOn], ['ut', 'rise', L('Development', 'Utvikling'), 'ut', 0, lccSees() && pageOn('ut')],
      ['docs', 'docs', L('Documentation', 'Dokumentasjon'), 'docs', 1, dtabsOn().length && sees('docs'), L('Shared', 'Felles')]].filter(function (t) { return t[5] === undefined || t[5]; }); }
  function menuCur(tab, h) { return tab === 'utb' || (tab === 'lcc' && /&a(&|$)/.test(h)) ? 'ut' : tab === 'insp' || tab === 'lcc' ? 'vh' : tab; }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-phm]'); if (!b || !S.tid) return; e.preventDefault();
    var all = menuItems(), pm = phMenu() || all.filter(function (t) { return t[4]; }).map(function (t) { return t[0]; }), id = b.dataset.phm, i = pm.indexOf(id);
    if (i >= 0) { if (pm.length <= 1) return; pm.splice(i, 1); } else { if (pm.length >= 4) { toast(L('Four fit – take one away first', 'Fire får plass – ta bort en først')); return; } pm.push(id); }
    try { localStorage.setItem('team.phm.' + S.tid, JSON.stringify(pm)); } catch (e2) {}
    [].forEach.call(document.querySelectorAll('[data-phm]'), function (x) { x.setAttribute('aria-pressed', pm.indexOf(x.dataset.phm) >= 0); });
    var nav = document.querySelector('nav.t-tabs'); if (nav) { var tmp = document.createElement('div'); tmp.innerHTML = menuHtml(S.tab, location.hash.slice(1)); nav.parentNode.replaceChild(tmp.firstChild, nav); } S.lastHtml = ''; });
  function phMenu() { try { var a = JSON.parse(localStorage.getItem('team.phm.' + S.tid) || 'null'); return Array.isArray(a) && a.length ? a.slice(0, 4) : null; } catch (e) { return null; } }
  function menuHtml(tab, h) { var cur = menuCur(tab, h), all = menuItems(), many = all.length > 5, pm = phMenu(); if (pm && all.some(function (t) { return pm.indexOf(t[0]) >= 0; })) all.forEach(function (t) { t[4] = pm.indexOf(t[0]) >= 0 ? 1 : 0; });   /* which four stand on the phone's menu – chosen in Settings → You, on this device (audit 2026-12-05: Forvaltning and Utvikling were always under Mer) */
    var top = all.filter(function (t) { return t[4]; }), rest = all.filter(function (t) { return !t[4]; });
    if (many && top.length < 4) rest.slice(0, 4 - top.length).forEach(function (t) { t[4] = 1; });
    var over = many ? all.filter(function (t) { return !t[4]; }) : [], grpSeen = {};
    var b = function (t, cls) { return '<button type="button" class="' + cls + '" data-go="' + t[3] + '" aria-current="' + (cur === t[0]) + '">' + ic(t[1]) + '<span>' + t[2] + '</span></button>'; };
    return '<nav class="t-tabs t-noprint" aria-label="' + L('Team', 'Team') + '">' + all.map(function (t) { var g = t[6] && !grpSeen[t[6]] ? (grpSeen[t[6]] = 1, '<span class="t-tgrp" aria-hidden="true">' + esc(t[6]) + '</span>') : '';
      return g + b(t, many && !t[4] ? 't-tov' : ''); }).join('') +
      (over.length ? '<details class="t-tmore"' + (over.some(function (x) { return x[0] === cur; }) ? ' data-cur' : '') + '><summary>' + ic('dots') + '<span>' + L('More', 'Mer') + '</span></summary><div class="t-tmpop">' + over.map(function (x) { return b(x, ''); }).join('') + '</div></details>' : '') + '</nav>'; }
  /* Forvaltning and Drift are fdvu.js (TeamFd), kept in #fdRoot across Team's redraws like Documentation and Vedlikehold */
  function viewFd() { return topBar() + '<div id="fdRoot"></div>'; }
  /* Utvikling: the LCC of each building (lcc.js under its building – #lcc=<id>&a) and the NS 3453 calculation inside it */
  function viewUt() { return topBar() + '<div id="fdRoot"></div>'; }
  function head(title, sub, back, keep) {
    return topBar(back) + '<div class="t-title"><h1>' + esc(title) + '</h1>' + (sub ? '<p' + (keep ? ' class="t-keep"' : '') + '>' + esc(sub) + '</p>' : '') + '</div>';
  }
  /* the bar along the top of every page – also over a befaring and inside a project (JP 2026-12-03 08:37 "I cannot see it in befaringer") */
  function topBar(back) {
    return '<div class="t-top t-noprint">' + (back ? '<a class="t-back" href="#' + back[0] + '">' + ic('back') + esc(back[1]) + '</a>' : '<span></span>') +
      '<span class="t-topr">' + (S.me.isOwner && !back ? '<a class="t-tocmd" href="https://jplundberg.com/cmd/work/" target="_blank" rel="noopener" title="' + L('Open /cmd', 'Åpne /cmd') + '">cmd ↗</a>' : '') + '<a class="t-icon" href="#search=" aria-label="' + L('Search', 'Søk') + '">' + ic('search') + '</a>' + (S.teams.length > 1 || S.me.isOwner ? '<button class="t-icon" type="button" data-act="teams" aria-label="' + L('Your teams', 'Teamene dine') + '">' + ic('swap') + '</button>' : '') + '<button class="t-icon" type="button" data-act="settings" aria-label="' + L('Settings', 'Innstillinger') + '">' + ic('gear') + '</button></span></div>';
  }

  /* what's new since your last visit (JP 23:46): what others did, counted by kind; "Seen" clears it. The app badge shows
     your new actions; with notifications on, this device tells you about a new action while Team is open in the background. */
  function seenKey() { return 'team.seen.' + S.tid; }
  function seenSeq() { var v = null; try { v = localStorage.getItem(seenKey()); } catch (e) {} if (v == null) { try { localStorage.setItem(seenKey(), String(S.seq)); } catch (e) {} return S.seq; } return +v || 0; }
  function news() {
    var since = seenSeq(), n = { mine: 0, act: 0, meet: 0, docs: {}, by: {} };
    for (var id in S.recs) { var r = S.recs[id]; if (!r.seq || r.seq <= since || r.by === S.me.email || r.del) continue;
      n.by[r.by] = 1;
      if (r.k === 'action' && r.d) { if (r.d.owner === S.me.email && !r.d.done) n.mine++; else n.act++; }
      else if (r.k === 'meeting') n.meet++;
      else if (DK[r.k] && r.d) n.docs[(r.d.p && r.d.p.name) || r.d.pid || r.k] = 1; }
    n.ndocs = Object.keys(n.docs).length; n.total = n.mine + n.act + n.meet + n.ndocs; return n;
  }
  function badge(n) { try { if (navigator.setAppBadge) { if (n) navigator.setAppBadge(n); else navigator.clearAppBadge(); } } catch (e) {} }
  function notifyMe(title, body) {
    try { if (localStorage.getItem('team.notify') !== '1' || !window.Notification || Notification.permission !== 'granted' || !document.hidden) return; new Notification(title, { body: String(body || '').slice(0, 120), tag: 'team-' + S.tid, icon: '/icon-192.png' }); } catch (e) {}
  }
  function newsCard() {
    var n = news(); badge(n.mine); if (!n.total) return '';
    var who = Object.keys(n.by).map(nameOf).slice(0, 3).join(', ');
    var lines = [n.mine ? L(n.mine + (n.mine === 1 ? ' new action for you' : ' new actions for you'), n.mine + (n.mine === 1 ? ' ny oppgave til deg' : ' nye oppgaver til deg')) : '', n.act ? L(n.act + (n.act === 1 ? ' action changed' : ' actions changed'), n.act + (n.act === 1 ? ' oppgave endret' : ' oppgaver endret')) : '',
      n.meet ? L(n.meet + (n.meet === 1 ? ' meeting' : ' meetings') + ' new or changed', n.meet + (n.meet === 1 ? ' møte' : ' møter') + ' nye eller endret') : '', n.ndocs ? L('Changes in ' + n.ndocs + (n.ndocs === 1 ? ' document project' : ' document projects'), 'Endringer i ' + n.ndocs + (n.ndocs === 1 ? ' dokumentprosjekt' : ' dokumentprosjekter')) : ''].filter(Boolean);
    return '<div class="t-card acc t-news"><h2>' + L('Since your last visit', 'Siden sist') + '</h2><ul>' + lines.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p class="t-small">' + esc(L('By ', 'Av ') + who) + '</p><button class="t-btn sm" type="button" data-act="seen">' + L('Seen', 'Sett') + '</button></div>';
  }
  /* search in the team (JP 23:46) – also opened from /cmd's search (#search=…); everything is searched here, on the device */
  function viewSearch(q) {
    var words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean), hit = function (o) { var hay = JSON.stringify(o).toLowerCase(); return words.every(function (w) { return hay.indexOf(w) > -1; }); };
    var out = head(L('Search', 'Søk'), '', ['overview', L('Overview', 'Oversikt')]) + '<form class="t-form t-srch" data-form="search"><input name="q" type="search" value="' + esc(q) + '" placeholder="' + esc(L('Search buildings, inspections, operation, tasks and documents', 'Søk i bygg, befaringer, drift, oppgaver og dokumenter')) + '" autocomplete="off"></form>';
    if (!words.length) return out;
    var ms = meetings().filter(function (m) { return hit(m.d); }), as = actions().filter(function (a) { return hit(a.d); }), ds = [];
    (docRO().dctl || []).forEach(function (p) { var ls = (p.lines || []).filter(function (l) { return hit(l); }),
      /* a delivered file by its own name too – one not on a plan line yet is only in p.files (JP 2026-11-30 06:07: "gulvsluk" found nothing) */
      onL = {}; ls.forEach(function (l) { (l.files || []).forEach(function (f) { onL[f.id || f] = 1; }); });
      var fs = (p.files || []).filter(function (f) { return f && f.name && !f.nf && !onL[f.id] && hit({ n: f.name }); });
      if (hit({ n: p.name, no: p.no, who: p.who, t: p.trade }) || ls.length || fs.length) ds.push({ p: p, n: ls.length + fs.length, ls: ls, fs: fs }); });
    /* the FDVU records too (audit 2026-12-05: «aggregat» found only the task): buildings, inspections and their findings, components, checks, agreements and buying/selling cases – only what they may see */
    var hf = function (d, ks) { var o = {}; ks.forEach(function (k) { if (d[k] != null) o[k] = d[k]; }); return hit(o); }, fx = [], row = function (href, ico, t, sm) { return '<li><a class="t-row" href="' + esc(href) + '"><span class="t-code">' + ic(ico) + '</span><span class="grow"><span>' + esc(t) + '</span>' + (sm ? '<small>' + esc(sm) + '</small>' : '') + '</span></a></li>'; };
    var bN = function (id) { var r = S.recs[id]; return r && !r.del && r.d ? bTitle(r.d) : ''; }, sec = function (t, rows) { if (rows.length) fx.push('<p class="t-h">' + t + '</p><ul class="t-list t-srfd">' + rows.slice(0, 12).join('') + (rows.length > 12 ? '<li class="t-srline t-small">' + esc(L('… and ' + (rows.length - 12) + ' more', '… og ' + (rows.length - 12) + ' til')) + '</li>' : '') + '</ul>'); };
    if (regSees()) sec(L('Buildings', 'Bygg'), list('bld').filter(function (r) { return hf(r.d, ['adr', 'en', 'bn', 'bid', 'eid', 'gb', 'type', 'ns']); }).map(function (r) { return row('#bg=' + r.id, 'house', bTitle(r.d), [r.d.eid ? L('Property ', 'Eiendom ') + r.d.eid : '', r.d.bid ? L('building ', 'bygg ') + r.d.bid : '', r.d.type || ''].filter(Boolean).join(' · ')); }));
    if (sees('insp') && pageOn('insp')) { var IN = list('insp').filter(function (r) { return r.d.v === 2; }), inById = {}; IN.forEach(function (r) { inById[r.id] = r; });
      sec(L('Inspections', 'Befaringer'), IN.filter(function (r) { return hf(r.d, ['name', 'bid', 'bname', 'eid', 'ename', 'adr', 'co']); }).map(function (r) { return row('#in=' + r.id, 'docs', r.d.name || L('Inspection', 'Befaring'), [r.d.bid ? L('building ', 'bygg ') + r.d.bid : '', r.d.date ? fmtDate(r.d.date) : ''].filter(Boolean).join(' · ')); })
        .concat(list('inf').filter(function (f) { return inById[f.d.pi] && hf(f.d, ['text', 'code', 'action', 'pl', 'tt', 'tags']); }).map(function (f) { return row('#in=' + f.d.pi, 'check', (f.d.code ? f.d.code + ' ' : '') + (f.d.text || L('Finding', 'Funn')), L('Finding in ', 'Funn i ') + (inById[f.d.pi].d.name || L('an inspection', 'en befaring')) + (/^[0-3]$/.test(String(f.d.tg)) ? ' · TG' + f.d.tg : '')); }))); }
    if (sees('drift') && pageOn('dr')) {
      sec(L('Components', 'Anlegg'), list('anl').filter(function (r) { return hf(r.d, ['n', 'p', 'c', 'note']); }).map(function (r) { return row('#drift=an&b=' + r.d.b, 'wrench', (r.d.c ? r.d.c + ' ' : '') + (r.d.n || ''), [bN(r.d.b), r.d.p || ''].filter(Boolean).join(' · ')); }));
      sec(L('Inspections and checks', 'Ettersyn og kontroller'), list('ets').filter(function (r) { return !r.d.off && hf(r.d, ['n', 'whoN', 'hj', 'c', 'ck']); }).map(function (r) { return row('#drift=et&e=' + r.id, 'cal', r.d.n || '', [bN(r.d.b), r.d.next ? L('next ', 'neste ') + fmtDate(r.d.next) : ''].filter(Boolean).join(' · ')); }));
      sec(L('Service agreements', 'Avtaler'), list('avt').filter(function (r) { return hf(r.d, ['n', 'firm', 'what', 'kont', 'note']); }).map(function (r) { return row('#drift=avt&e=' + r.id, 'docs', r.d.n || r.d.firm || '', [r.d.firm || '', r.d.to ? L('until ', 'til ') + fmtDate(r.d.to) : ''].filter(Boolean).join(' · ')); }));
      sec(L('Work orders', 'Arbeidsordrer'), list('wko').filter(function (r) { return hf(r.d, ['no', 't', 'firm', 'note', 'rm', 'fl']); }).map(function (r) { return row('#drift=ao&e=' + r.id, 'docs', (r.d.no ? r.d.no + ' ' : '') + (r.d.t || ''), [r.d.firm || '', r.d.rm || '', r.d.due ? L('deadline ', 'frist ') + fmtDate(r.d.due) : ''].filter(Boolean).join(' · ')); }));
      sec(L('Rooms', 'Rom'), (function () { var out = []; list('bld').forEach(function (b) { (Array.isArray(b.d.fl) ? b.d.fl : []).forEach(function (f) { (f.r || []).forEach(function (x) { if (hf({ n: x.n, t: x.t, f: f.n }, ['n', 't'])) out.push(row('#bg=' + b.id, 'house', [x.n, x.t].filter(Boolean).join(' '), [bTitle(b.d), /^U/i.test(f.n) ? f.n : f.n + L('. floor', '. etg')].join(' · '))); }); }); }); return out.slice(0, 40); })()); }
    if (sees('fo') && pageOn('fo')) sec(L('Buying and selling', 'Kjøp og salg'), list('dds').filter(function (r) { return hf(r.d, ['n', 'client', 'to', 'sum']) || hit({ b: bN(r.d.b) }); }).map(function (r) { return row('#dd=' + r.id, 'house', (r.d.typ === 'salg' ? L('Selling – ', 'Salg – ') : L('Buying – ', 'Kjøp – ')) + (r.d.n || bN(r.d.b)), [r.d.client || '', r.d.frist ? L('deadline ', 'frist ') + fmtDate(r.d.frist) : ''].filter(Boolean).join(' · ')); }));
    if (!ms.length && !as.length && !ds.length && !fx.length) return out + '<p class="t-empty">' + esc(L('Nothing found for “' + q + '”.', 'Fant ingenting for «' + q + '».')) + '</p>';
    if (ms.length) out += '<p class="t-h">' + L('Meetings', 'Møter') + '</p>' + ms.slice(0, 30).map(meetingCard).join('');
    if (as.length) out += '<p class="t-h">' + L('Actions', 'Oppgaver') + '</p>' + actionList(as.slice(0, 50), true);
    out += fx.join('');
    if (ds.length) out += '<p class="t-h">' + L('Documentation', 'Dokumentasjon') + '</p><ul class="t-list">' + ds.slice(0, 30).map(function (x) { return '<li><a class="t-row" href="#dc=' + esc(x.p.id) + '"><span class="grow"><span>' + esc(x.p.name) + '</span><small>' + esc(x.n ? L(x.n + ' matching documents', x.n + ' treff i dokumentene') : L('The project', 'Prosjektet')) + '</small></span></a></li>' +
      /* the matching lines themselves, each opening the project on that line (live review 2026-11-25: the hit opened the last step) */
      x.ls.slice(0, 8).map(function (l) { return '<li class="t-srline"><a class="t-row" href="#dc=' + esc(x.p.id) + '&l=' + esc(l.id) + '"><span class="t-code">' + esc(l.code || '') + '</span><span class="grow"><span>' + esc(String(l.planned || l.sys || l.type || '').replace(new RegExp('^' + String(l.code || '').replace(/[^0-9A-Za-z]/g, '') + '\\b\\s*'), '') || l.code || '') + '</span>' + (function () { var sm = [l.planned && l.sys ? l.sys : '', (l.planned || l.sys) && l.type ? l.type : ''].filter(Boolean).join(' · '); return sm ? '<small>' + esc(sm) + '</small>' : ''; })() + '</span></a></li>'; }).join('') +
      (x.ls.length > 8 ? '<li class="t-srline t-small">' + esc(L('… and ' + (x.ls.length - 8) + ' more', '… og ' + (x.ls.length - 8) + ' til')) + '</li>' : '') +
      /* matching files open Levering with that file on the card */
      x.fs.slice(0, 8).map(function (f) { return '<li class="t-srline"><a class="t-row" href="#dc=' + esc(x.p.id) + '" data-act="srFile" data-p="' + esc(x.p.id) + '" data-f="' + esc(f.id) + '"><span class="t-code"><i class="bi bi-file-earmark-text"></i></span><span class="grow"><span>' + esc(f.name) + '</span><small>' + esc(L('Delivered file', 'Levert fil')) + '</small></span></a></li>'; }).join('') +
      (x.fs.length > 8 ? '<li class="t-srline t-small">' + esc(L('… and ' + (x.fs.length - 8) + ' more files', '… og ' + (x.fs.length - 8) + ' filer til')) + '</li>' : ''); }).join('') + '</ul>';
    return out;
  }
  function viewOverview() {
    var t = today(), ms = meetings(), nd = new Date(), hm = ('0' + nd.getHours()).slice(-2) + ':' + ('0' + nd.getMinutes()).slice(-2);
    /* a meeting that has ended today is not "next" (JP 2026-11-25 review: 09:00 still shown at 19:30) */
    var ahead = function (m) { return m.d.date > t || (m.d.date === t && (m.d.to || m.d.from || '23:59') >= hm); };
    var next = ms.filter(ahead).sort(function (a, b) { return (a.d.date + (a.d.from || '')).localeCompare(b.d.date + (b.d.from || '')); })[0] || ms[0];
    var mine = actions().filter(function (a) { return !a.d.done && a.d.owner === S.me.email; }).sort(byDue);
    var out = head(S.me.team.name, nMembers(S.members.length) + L(' · your role: ', ' · din rolle: ') + roleName(S.me.member.role));
    out += welcomeCard() + setupCard();
    var md = ''; if (sees('drift') && pageOn('dr') && (list('ets').length || list('wko').length)) { if (window.TeamFd) { window.TeamFd.host(fdHost()); md = window.TeamFd.myDay() || ''; } else fdLoad().then(function () { if (S.tab() === 'overview') { S.lastHtml = ''; draw(); } }); }   /* «Min dag» for those who work in Drift (JP 2026-12-06) */
    out += '<div class="t-cols"><div class="t-col">' + md + (sees('docs') ? hereCard() : '') + clockCard() + newsCard();   /* "Denne uka" is gone – Oversikt shows what needs doing (JP 2026-11-24 22:57) */
    if (rank() >= 3 && S.requests.length) out += '<a class="t-card acc t-link" href="#req"><h2>' + L(S.requests.length + ' waiting to join', S.requests.length + ' venter på å bli med') + '</h2><span class="t-small">' + L('Check their code and approve them under Team.', 'Sjekk koden deres og godkjenn dem under Team.') + '</span></a>';
    if (sees('meet') && pageOn('meet')) {
    out += '<p class="t-h">' + (!next ? L('Meetings', 'Møter') : ahead(next) ? L('Next meeting', 'Neste møte') : L('Latest meeting', 'Siste møte')) + '</p>';
    out += next ? meetingCard(next) : '<div class="t-card"><p class="t-empty">' + L('No meetings yet.', 'Ingen møter ennå.') + '</p>' + (canA('meet') ? '<button class="t-btn" type="button" data-act="newMeeting">' + ic('plus') + L('New meeting', 'Nytt møte') + '</button>' : '') + '</div>'; }
    if (sees('act') && pageOn('act')) {
    out += '<p class="t-h"><span>' + L('My open actions', 'Mine åpne oppgaver') + '</span><span>' + mine.length + '</span></p>';
    out += mine.length ? actionList(mine.slice(0, 8)) + (mine.length > 8 ? '<a class="t-nxmore t-nxlink" href="#actions">' + L('All ' + mine.length + ' in Actions ›', 'Alle ' + mine.length + ' i Oppgaver ›') + '</a>' : '') : '<p class="t-empty">' + L('Nothing open for you.', 'Ingenting åpent for deg.') + '</p>'; }
    out += '</div><div class="t-col">' + needCard() + (sees('docs') ? projectsCard() : '') + (sees('insp') ? inspCard() : '') + '</div></div>';   /* two columns on a computer (JP 2026-11-17 11:43) */
    return out;
  }
  /* a welcome guide for someone new to the team (2026-11-20, plan Part 4): what to do first and where things are –
     until they close it (kept per team on this device) */
  function welcomeCard() {
    var key = 'team.welcome.' + S.tid; try { if (localStorage.getItem(key) || (navigator.webdriver && !window.__welcomeTest)) return ''; } catch (e) { return ''; }   /* tests skip it, like the switch screen */
    var steps = [
      ['home', L('Overview', 'Oversikt'), L('Your open actions and the next meeting – start here each day.', 'Dine åpne oppgaver og neste møte – start her hver dag.')],
      ['docs', L('Documentation', 'Dokumentasjon'), L('The document requirements, what has come in and the report for each project.', 'Dokumentkravene, det som har kommet inn og rapporten for hvert prosjekt.')],
      ['cal', L('Meetings', 'Møter'), L('Agendas, minutes and the actions that come out of them.', 'Saksliste, referat og oppgavene som kommer ut av dem.')],
      ['check', L('Actions', 'Oppgaver'), L('What you and the others are to do, with deadlines.', 'Hva du og de andre skal gjøre, med frister.')],
      ['gear', L('Settings', 'Innstillinger'), L('Turn on notifications to hear when something changes – only who changed what kind, never the content.', 'Slå på varsler for å høre når noe endres – bare hvem som endret hva slags, aldri innholdet.')]
    ];
    return '<div class="t-card t-welcome"><div class="t-whead"><h2>' + L('Welcome to ', 'Velkommen til ') + esc(S.me.team.name) + '</h2><button class="t-btn sm ghost" type="button" data-act="welcomeOk">' + L('Got it', 'Skjønner') + '</button></div><p class="t-small">' + L('Everything here is encrypted in your browser – the server never sees what you write.', 'Alt her krypteres i nettleseren din – serveren ser aldri det du skriver.') + '</p><ol class="t-wsteps">' +
      steps.map(function (s) { return '<li>' + ic(s[0]) + '<span><b>' + esc(s[1]) + '</b><small>' + esc(s[2]) + '</small></span></li>'; }).join('') + '</ol></div>';
  }
  /* getting a new team going (JP 2026-12-05, flow): the admin's first steps in order, each ticked from what is really there – buildings, checks,
     an inspection, the others. It goes away when all are done, or with «Skjul» (kept per team on this device). Nothing is made by itself. */
  function setupCard() { if (rank() < 3) return ''; var key = 'team.setup.' + S.tid; try { if (localStorage.getItem(key) || (navigator.webdriver && !window.__setupTest)) return ''; } catch (e) { return ''; }
    var nB = list('bld').length, st = [['bld', L('Add the buildings', 'Legg inn byggene'), L('Everything hangs on them. Import the list you have, or add them one by one.', 'Alt henger på dem. Importer lista du har, eller legg dem inn ett og ett.'), nB > 0, '<button class="t-btn sm" type="button" data-bgimp="open">' + L('Import', 'Importer') + '</button><button class="t-btn ghost sm" type="button" data-act="setupgo" data-k="bygg">' + L('+ New building', '+ Nytt bygg') + '</button>']];
    if (sees('drift') && pageOn('dr')) st.push(['et', L('Set up the checks', 'Sett opp ettersynene'), L('Fire alarm, lift, ventilation … with how often and who. They remind you before they are due.', 'Brannalarm, heis, ventilasjon … med hvor ofte og hvem. De minner deg på før de forfaller.'), list('ets').length > 0, '<a class="t-btn ghost sm" href="#drift">' + L('Open Operation', 'Åpne Drift') + '</a>']);
    if (pageOn('insp') && sees('insp')) st.push(['in', L('Do the first inspection', 'Gjør den første befaringen'), L('Its findings become the maintenance plan by themselves.', 'Funnene blir til vedlikeholdsplanen av seg selv.'), list('insp').some(function (x) { return x.d.v === 2; }), '<a class="t-btn ghost sm" href="#insp">' + L('Open Inspections', 'Åpne Befaringer') + '</a>']);
    st.push(['mem', L('Invite the others', 'Inviter de andre'), L('You choose what each one sees and may change.', 'Du velger hva hver enkelt ser og kan endre.'), (S.members || []).length > 1, '<button class="t-btn ghost sm" type="button" data-act="setupgo" data-k="members">' + L('Open Members', 'Åpne Medlemmer') + '</button>']);
    var left = st.filter(function (x) { return !x[3]; }); if (!left.length) return '';
    var nx = left[0][0];
    return '<div class="t-card t-setup"><div class="t-whead"><h2>' + L('Get going', 'Kom i gang') + ' <small class="t-small">' + L((st.length - left.length) + ' of ' + st.length + ' done', (st.length - left.length) + ' av ' + st.length + ' gjort') + '</small></h2><button class="t-btn sm ghost" type="button" data-act="setupOk">' + L('Hide', 'Skjul') + '</button></div><ol class="t-setupl">' +
      st.map(function (x, i) { return '<li class="' + (x[3] ? 'done' : x[0] === nx ? 'now' : '') + '"><span class="t-setupn" aria-hidden="true">' + (x[3] ? '✓' : i + 1) + '</span><span class="grow"><b>' + esc(x[1]) + '</b>' + (x[3] ? '' : '<small>' + esc(x[2]) + '</small>') + '</span>' + (x[0] === nx ? '<span class="t-setupb">' + x[4] + '</span>' : '') + '</li>'; }).join('') + '</ol></div>'; }
  function meetingCard(m) {
    var open = actions().filter(function (a) { return a.d.meeting === m.id && !a.d.done; }).length;
    var who = (m.d.att || []).length + (lines(m.d.guests).length);
    return '<a class="t-card t-link" href="#m=' + m.id + '"><h2>' + esc(m.d.title || L('Meeting', 'Møte')) + '</h2><span class="t-small">' + esc(fmtDate(m.d.date)) + (m.d.from ? ' · ' + esc(m.d.from) : '') + ' · ' + L(who + ' attending', who + ' deltar') + (open ? ' · ' + L(open + ' open actions', open + ' åpne oppgaver') : '') + '</span>' + (lockOf(m.id) ? '<p class="t-small"><span class="t-chip acc">' + esc(L(nameOf(lockOf(m.id).by) + ' is writing', nameOf(lockOf(m.id).by) + ' skriver')) + '</span></p>' : '') + '</a>';
  }
  function byDue(a, b) { return (a.d.due || '9999').localeCompare(b.d.due || '9999'); }
  /* where a task comes from (JP 2026-12-01 21:51, preview "Oppgaver"): a meeting, a document line, a befaring – or your own */
  function actSrc(a) {
    var m = a.d.meeting && S.recs[a.d.meeting] && !S.recs[a.d.meeting].del && S.recs[a.d.meeting].d, x = a.d.doc && docOf(a.d.doc), ip = inspOf(a.d.insp), out = [];
    if (m) out.push('<span class="t-asrc">' + ic('cal') + '<span>' + esc(m.title || L('Meeting', 'Møte')) + '</span></span>');
    if (x) out.push('<span class="t-asrc">' + ic('docs') + '<span>' + esc(docLabel(x)) + '</span></span>' + (a.d.done ? '' : '<span class="t-atag">' + L('closes when approved', 'lukkes når godkjent') + '</span>'));
    if (ip) out.push('<span class="t-asrc">' + ic('clip') + '<span>' + esc(ip) + '</span></span>');
    if (a.d.avv) { var ab = S.recs[a.d.avv.b]; out.push('<span class="t-asrc">' + ic('wrench') + '<span>' + esc(L('Deviation', 'Avvik') + (ab && !ab.del && ab.d ? ' · ' + (ab.d.adr || bLabel(ab.d)) : '')) + '</span></span>'); }   /* an avvik from Drift (FDVU D) */
    return out.length ? out.join('') : '<span class="t-asrc t-asrc0">' + L('Own task', 'Egen oppgave') + '</span>';
  }
  function inspOf(v) { if (!v) return ''; var q = String(v).split('|'), r = S.recs[q[0]]; if (!r || r.del || !r.d) return ''; return (r.d.name || L('Inspection', 'Befaring')) + (q[1] ? ' · ' + q[1] : ''); }
  function fullName(em) { for (var i = 0; i < S.members.length; i++) if (S.members[i].email === em) return S.members[i].name || em; return em || ''; }   /* initials come from the real name, not "You" */
  function initials(n) { return String(n || '?').split(/\s+/).map(function (x) { return x.charAt(0); }).join('').slice(0, 2).toUpperCase(); }
  function dueTag(a) {
    if (!a.d.due) return '<span class="t-adue t-adue0">' + L('No deadline', 'Ingen frist') + '</span>';
    var t = today(), late = !a.d.done && a.d.due < t, soon = !a.d.done && !late && a.d.due <= weekEnd();
    return '<span class="t-adue' + (late ? ' bad' : soon ? ' soon' : '') + '">' + esc((late ? L('Overdue ', 'Forfalt ') : '') + fmtDate(a.d.due)) + '</span>';
  }
  function weekEnd() { var d = new Date(), k = (7 - d.getDay()) % 7; d.setDate(d.getDate() + k); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }   /* Sunday this week */
  function actRow(a) {
    var ed = canA('act'), who = a.d.owner ? nameOf(a.d.owner) : '—';
    return '<li class="t-actr' + (a.d.done ? ' done' : '') + '"><input type="checkbox" data-tick="' + a.id + '"' + (a.d.done ? ' checked' : '') + (ed ? '' : ' disabled') + ' aria-label="' + esc(L('Done: ', 'Ferdig: ') + a.d.text) + '">' +
      '<button class="t-row" type="button" data-act="editAction" data-id="' + a.id + '"' + (ed ? '' : ' disabled') + '><span class="t-amain"><span class="t-atext">' + esc(a.d.text) + '</span><span class="t-asrcs">' + actSrc(a) + '</span></span>' +
      '<span class="t-awho2">' + (a.d.owner ? '<span class="t-aini2" aria-hidden="true">' + esc(initials(fullName(a.d.owner))) + '</span>' : '') + '<span>' + esc(who) + '</span></span>' + dueTag(a) + '<span class="t-achev" aria-hidden="true">›</span></button></li>';
  }
  function actionList(xs) { return '<ul class="t-list t-alist">' + xs.map(actRow).join('') + '</ul>'; }
  /* Møter (JP 2026-12-01 21:51, preview "Møter"): what's next, what needs doing – grouped this week / later / earlier, each with its status */
  function mEnd(m) { return m.d.date + ' ' + (m.d.to || m.d.from || '23:59'); }
  function nowKey() { var d = new Date(); return today() + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function mRow(m, nxt) {
    var t = today(), up = mEnd(m) >= nowKey(), acts = actions().filter(function (a) { return a.d.meeting === m.id && !a.d.done; }), late = acts.filter(function (a) { return a.d.due && a.d.due < t; }).length;
    var ag = lines(m.d.agenda).length, min = !!(lines(m.d.decisions).length || String(m.d.notes || '').trim()), d = new Date(m.d.date + 'T12:00:00');
    var tags = (up ? (ag ? '<span class="t-atag">' + (ag === 1 ? L('1 point', '1 punkt') : L(ag + ' points', ag + ' punkter')) + '</span>' : '<span class="t-atag bad">' + L('No agenda yet', 'Saksliste mangler') + '</span>')
      : (min ? '<span class="t-atag ok">' + L('Minutes written', 'Referat skrevet') + '</span>' : '<span class="t-atag bad">' + L('No minutes yet', 'Mangler referat') + '</span>')) +
      (acts.length ? '<span class="t-atag soon">' + (acts.length === 1 ? L('1 open action', '1 åpen oppgave') : L(acts.length + ' open actions', acts.length + ' åpne oppgaver')) + '</span>' : '') +
      (late ? '<span class="t-atag bad">' + L(late + ' overdue', late + ' forfalt') + '</span>' : '') +
      (lockOf(m.id) ? '<span class="t-atag">' + esc(L(nameOf(lockOf(m.id).by) + ' is writing', nameOf(lockOf(m.id).by) + ' skriver')) + '</span>' : '');
    var ppl = (m.d.att || []).map(fullName).concat(lines(m.d.guests)), wd = isNaN(d) ? '' : d.toLocaleDateString(nb ? 'nb-NO' : 'en-GB', { weekday: 'long' });
    return '<li><a class="t-mrow" href="#m=' + m.id + '"><span class="t-mdate' + (nxt ? ' next' : up ? '' : ' past') + '"><b>' + (isNaN(d) ? '?' : d.getDate()) + '</b><small>' + (isNaN(d) ? '' : esc(d.toLocaleDateString(nb ? 'nb-NO' : 'en-GB', { month: 'short' }).replace('.', ''))) + '</small></span>' +
      '<span class="t-mmain"><span class="t-mtitle"><b>' + esc(m.d.title || L('Meeting', 'Møte')) + '</b>' + (nxt ? '<span class="t-atag acc">' + L('Next', 'Neste') + '</span>' : '') + '</span><small>' + esc([wd ? wd.charAt(0).toUpperCase() + wd.slice(1) : '', (m.d.from || '') + (m.d.to ? '–' + m.d.to : ''), m.d.place].filter(Boolean).join(' · ')) + '</small><span class="t-mtags">' + tags + '</span></span>' +
      '<span class="t-mppl" aria-label="' + esc(L(ppl.length + ' attending', ppl.length + ' deltar')) + '">' + ppl.slice(0, 4).map(function (n) { return '<span>' + esc(initials(n)) + '</span>'; }).join('') + (ppl.length > 4 ? '<span>+' + (ppl.length - 4) + '</span>' : '') + '</span><span class="t-achev" aria-hidden="true">›</span></a></li>';
  }
  function viewMeetings() {
    var ms = meetings(), nk = nowKey(), t = today(), we = weekEnd();
    var up = ms.filter(function (m) { return mEnd(m) >= nk; }).sort(function (a, b) { return (a.d.date + (a.d.from || '')).localeCompare(b.d.date + (b.d.from || '')); }), past = ms.filter(function (m) { return mEnd(m) < nk; });
    var f = S.mfilter || 'all', next = up[0];
    var out = head(L('Meetings', 'Møter'), L('Agendas, minutes and the actions that come out of them.', 'Saksliste, referat og oppgavene som kommer ut av dem.'));
    var mActs = actions().filter(function (a) { return a.d.meeting && !a.d.done && S.recs[a.d.meeting] && !S.recs[a.d.meeting].del; }), mLate = mActs.filter(function (a) { return a.d.due && a.d.due < t; }).length;
    var noMin = past.filter(function (m) { return !(lines(m.d.decisions).length || String(m.d.notes || '').trim()); }).length;
    if (ms.length) out += '<div class="t-mtiles"><div><small>' + L('Next meeting', 'Neste møte') + '</small><b>' + (next ? esc(fmtDate(next.d.date, true) + (next.d.from ? ' · ' + next.d.from : '')) : '—') + '</b></div>' +
      '<div><small>' + L('Open actions from meetings', 'Åpne oppgaver fra møter') + '</small><b>' + mActs.length + (mLate ? ' <span class="t-mlate">· ' + L(mLate + ' overdue', mLate + ' forfalt') + '</span>' : '') + '</b></div>' +
      '<div><small>' + L('Without minutes', 'Mangler referat') + '</small><b>' + noMin + '</b></div></div>';
    var pick = '<div class="t-pick t-noprint" role="group">' + [['up', L('Upcoming', 'Kommende'), up.length], ['past', L('Earlier', 'Tidligere'), past.length], ['all', L('All', 'Alle'), ms.length]].map(function (o) { return '<label><input type="radio" name="mf" data-mfilter="' + o[0] + '"' + (f === o[0] ? ' checked' : '') + '>' + o[1] + ' <span class="t-pn">' + o[2] + '</span></label>'; }).join('') + '</div>';
    var body = '';
    var grp = function (h, xs) { return xs.length ? '<p class="t-lgh">' + h + '</p><ul class="t-mlist">' + xs.map(function (m) { return mRow(m, m === next); }).join('') + '</ul>' : ''; };
    if (f !== 'past') body += grp(L('This week', 'Denne uka'), up.filter(function (m) { return m.d.date <= we; })) + grp(L('Later', 'Senere'), up.filter(function (m) { return m.d.date > we; }));
    if (f !== 'up') body += grp(L('Earlier', 'Tidligere'), past);
    if (!body) body = '<div class="t-lnone">' + ic('cal') + '<span>' + (ms.length ? L('None here.', 'Ingen her.') : L('No meetings yet.', 'Ingen møter ennå.')) + '</span></div>';
    out += '<section class="t-lcard"><div class="t-lbar">' + (ms.length ? pick : '') + '<span class="spacer"></span>' + '<span class="t-bkw t-ldl"><button class="t-btn ghost sm" type="button" data-bgdl>' + L('Download ▾', 'Last ned ▾') + '</button><div class="t-bkmenu t-bgmenu" hidden><button type="button" data-limp="meet" data-w="list">' + L('The list (Excel)', 'Lista (Excel)') + '</button><button type="button" data-limp="meet" data-w="tpl">' + L('Empty template (Excel)', 'Tom mal (Excel)') + '</button></div></span>' + (canA('meet') ? '<button class="t-btn ghost sm" type="button" data-limp="meet" data-w="open">' + L('Import', 'Importer') + '</button>' : '') + (canA('meet') ? '<button class="t-btn sm" type="button" data-act="newMeeting">' + L('+ New meeting', '+ Nytt møte') + '</button>' : '') + '</div>' + body + '</section>';
    return out;
  }

  function carried(m) {
    return actions().filter(function (a) { var src = a.d.meeting && S.recs[a.d.meeting]; return a.d.meeting !== m.id && !a.d.done && src && src.d && !src.del && src.d.date < m.d.date; }).sort(byDue);
  }
  function viewMeeting(id) {
    var m = S.recs[id];
    if (!m || m.del || !m.d) return head(L('Meeting', 'Møte'), '', ['meetings', L('Meetings', 'Møter')]) + '<p class="t-empty">' + L('This meeting is not here (any more).', 'Dette møtet finnes ikke (lenger).') + '</p>';
    var d = m.d, lk = lockOf(id), own = actions().filter(function (a) { return a.d.meeting === id; }).sort(byDue), co = carried(m);
    var out = head(d.title || L('Meeting', 'Møte'), fmtDate(d.date, true) + (d.from ? ' · ' + d.from + (d.to ? '–' + d.to : '') : '') + (d.place ? ' · ' + d.place : ''), ['meetings', L('Meetings', 'Møter')], true);   /* the date stays on a short window (review 14) */
    if (lk) out += '<div class="t-banner t-noprint"><span class="t-dot"></span>' + esc(L(nameOf(lk.by) + ' is writing – you can read until they are done', nameOf(lk.by) + ' skriver – du kan lese til de er ferdige')) + '</div>';
    out += '<div class="t-btns t-noprint">' + (canA('meet') && !lk ? '<button class="t-btn sm" type="button" data-act="edit" data-id="' + id + '">' + L('Edit', 'Rediger') + '</button>' : '') + '<button class="t-btn ghost sm" type="button" data-act="print">' + L('Export PDF', 'Eksporter PDF') + '</button></div>';
    var att = (d.att || []).map(function (e) { return '<span class="t-chip">' + esc(nameOf(e)) + '</span>'; }).concat(lines(d.guests).map(function (g) { return '<span class="t-chip guest">' + esc(g) + ' (' + L('guest', 'gjest') + ')</span>'; }));
    out += '<p class="t-h">' + L('Attending', 'Til stede') + '</p><div class="t-chips">' + (att.join('') || '<span class="t-empty">—</span>') + '</div>';
    out += sec(L('Agenda', 'Agenda'), lines(d.agenda), true) + sec(L('Decisions', 'Vedtak'), lines(d.decisions)) + (d.notes ? '<p class="t-h">' + L('Notes', 'Notater') + '</p><div class="t-card"><p class="t-pre">' + esc(d.notes) + '</p></div>' : '');
    out += '<p class="t-h"><span>' + L('Actions', 'Oppgaver') + '</span>' + (canA('act') ? '<button class="t-btn ghost sm t-noprint" type="button" data-act="newAction" data-meeting="' + id + '">' + ic('plus') + L('Add', 'Legg til') + '</button>' : '') + '</p>';
    out += own.length ? actionList(own) : '<p class="t-empty">' + L('No actions from this meeting.', 'Ingen oppgaver fra dette møtet.') + '</p>';
    if (co.length) out += '<p class="t-h">' + L('Carried over from earlier meetings', 'Videreført fra tidligere møter') + '</p>' + actionList(co, true);
    out += '<p class="t-printonly">' + esc(S.me.team.name) + ' · ' + esc(L('Exported ', 'Eksportert ') + fmtTime(Date.now())) + '</p>';
    return out;
  }
  function sec(title, xs, ordered) { return '<p class="t-h">' + esc(title) + '</p><div class="t-card">' + (xs.length ? '<' + (ordered ? 'ol' : 'ul') + ' class="t-lines">' + xs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</' + (ordered ? 'ol' : 'ul') + '>' : '<span class="t-empty">—</span>') + '</div>'; }

  /* editing a meeting: one person at a time (the server holds a short lock that this device keeps renewing) */
  async function startEdit(id, isNew) {
    var r = await api('lock', { method: 'POST', body: { id: id, on: true } }).catch(function (e) { return e; });
    if (r instanceof Error) { toast(failMsg(r)); return; }
    var base = isNew ? { title: '', date: today(), from: '09:00', to: '10:00', att: [S.me.email], guests: '', agenda: '', decisions: '', notes: '' } : JSON.parse(JSON.stringify(S.recs[id].d));
    S.edit = { id: id, isNew: !!isNew, d: base, from: S.tab() };
    clearInterval(S.hb); S.hb = setInterval(function () { if (S.edit) api('lock', { method: 'POST', body: { id: S.edit.id, on: true } }).catch(function () {}); }, 30000);
    if (location.hash !== '#m=' + id) history.replaceState(null, '', '#m=' + id);
    draw(); if (!isNew) window.scrollTo(0, 0);
  }
  /* what the meeting form holds now – Cancel asks only when it differs from when the editor opened */
  function edSnap() { var f = document.querySelector('form[data-form=meeting]'); if (!f) return null; return [].map.call(f.elements, function (e) { return e.name ? e.name + '=' + (e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.value) : ''; }).join('|'); }
  document.addEventListener('focusin', function (e) { if (S.edit && S.edit.snap == null && e.target.closest && e.target.closest('form[data-form=meeting]')) S.edit.snap = edSnap(); }, true);   /* before the first change, also when the editor was drawn some other way */
  function endEdit(quiet) { if (!S.edit) return; var id = S.edit.id; S.edit = null; clearInterval(S.hb); api('lock', { method: 'POST', body: { id: id, on: false } }).catch(function () {}); if (!quiet) draw(); }
  function viewEdit() {
    var d = S.edit.d;
    var out = '<div class="t-top"><button class="t-back" type="button" data-act="cancelEdit">' + ic('back') + L('Cancel', 'Avbryt') + '</button></div><button type="button" class="t-shx" data-act="cancelEdit" aria-label="' + L('Close', 'Lukk') + '">✕</button><div class="t-title"><h1>' + (S.edit.isNew ? L('New meeting', 'Nytt møte') : L('Edit meeting', 'Rediger møte')) + '</h1><p>' + L('Others see that you are writing.', 'De andre ser at du skriver.') + '</p></div>';
    out += '<form class="t-form" data-form="meeting">' +
      '<label class="t-lbl">' + L('Title', 'Tittel') + '<input name="title" required maxlength="120" value="' + esc(d.title) + '"></label>' +
      '<div class="t-row2"><label class="t-lbl">' + L('Date', 'Dato') + '<input name="date" type="date" required value="' + esc(d.date) + '"></label>' +
      '<label class="t-lbl">' + L('Place', 'Sted') + '<input name="place" maxlength="80" value="' + esc(d.place || '') + '" placeholder="' + esc(L('e.g. Site office or Teams', 'f.eks. Brakkerigg eller Teams')) + '"></label></div>' +   /* date and place share a row, so the editor still fits a PC window */
      '<div class="t-row2"><label class="t-lbl">' + L('From', 'Fra') + '<input name="from" type="time" value="' + esc(d.from) + '"></label><label class="t-lbl">' + L('To', 'Til') + '<input name="to" type="time" value="' + esc(d.to) + '"></label></div>' +
      '<div class="t-lbl">' + L('Attending', 'Til stede') + '<div class="t-pick">' + S.members.map(function (m) { return '<label><input type="checkbox" name="att" value="' + esc(m.email) + '"' + ((d.att || []).indexOf(m.email) >= 0 ? ' checked' : '') + '>' + esc(nameOf(m.email)) + '</label>'; }).join('') + '</div></div>' +
      '<label class="t-lbl">' + L('Guests – not in the team (one per line)', 'Gjester – ikke i teamet (én per linje)') + '<textarea name="guests" rows="2">' + esc(d.guests) + '</textarea></label>' +
      '<label class="t-lbl">' + L('Agenda (one point per line)', 'Agenda (ett punkt per linje)') + '<textarea name="agenda">' + esc(d.agenda) + '</textarea></label>' +
      '<label class="t-lbl">' + L('Decisions (one per line)', 'Vedtak (ett per linje)') + '<textarea name="decisions">' + esc(d.decisions) + '</textarea></label>' +
      '<label class="t-lbl">' + L('Notes', 'Notater') + '<textarea name="notes">' + esc(d.notes) + '</textarea></label>' +
      '<p class="t-err" id="err"></p><button class="t-btn wide" type="submit">' + L('Save', 'Lagre') + '</button>' +
      (S.edit.isNew ? '' : '<button class="t-btn danger wide" type="button" data-act="delMeeting">' + L('Delete meeting', 'Slett møtet') + '</button>') + '</form>' +
      '<p class="t-small">' + L('Actions are added on the meeting page after saving.', 'Oppgaver legges til på møtesiden når du har lagret.') + '</p>';
    return out;
  }
  async function onMeeting(f) {
    var d = { title: f.title.value.trim(), date: f.date.value, from: f.from.value, to: f.to.value, place: f.place ? f.place.value.trim().slice(0, 80) : '', att: [].filter.call(f.querySelectorAll('input[name=att]'), function (x) { return x.checked; }).map(function (x) { return x.value; }), guests: f.guests.value, agenda: f.agenda.value, decisions: f.decisions.value, notes: f.notes.value };
    if (!d.title || !d.date) return setErr(L('A title and a date are needed.', 'Tittel og dato trengs.'));
    busy(f, true);
    var id = S.edit.id, ok = await putRec('meeting', id, d, L('Meeting: ', 'Møte: ') + d.title);
    if (!ok) { busy(f, false); return; }
    endEdit(true); location.hash = '#m=' + id; draw(); toast(L('Saved', 'Lagret'));
  }

  /* Oppgaver (JP 2026-12-01 21:51, preview "Oppgaver"): filters with counts, a quick add, grouped by deadline, each with who and where from */
  function viewActions() {
    var f = S.afilter || 'mine', all = actions(), t = today(), we = weekEnd(), open = all.filter(function (a) { return !a.d.done; });
    var mine = open.filter(function (a) { return a.d.owner === S.me.email; }), late = open.filter(function (a) { return a.d.due && a.d.due < t; }), done = all.filter(function (a) { return a.d.done; });
    var xs = f === 'done' ? done.sort(function (a, b) { return (b.d.doneAt || 0) - (a.d.doneAt || 0); }) : (f === 'all' ? open : f === 'late' ? late : mine).slice().sort(byDue);
    var out = head(L('Actions', 'Oppgaver'), L('What you and the others are to do – from meetings, documents and inspections.', 'Hva du og de andre skal gjøre – fra møter, dokumenter og befaringer.'));
    var pick = '<div class="t-pick t-noprint" role="group">' + [['mine', L('Mine', 'Mine'), mine.length], ['all', L('Everyone', 'Alle'), open.length], ['late', L('Overdue', 'Forfalt'), late.length], ['done', L('Done', 'Ferdige'), done.length]].map(function (o) { return '<label><input type="radio" name="af" data-filter="' + o[0] + '"' + (f === o[0] ? ' checked' : '') + '>' + o[1] + ' <span class="t-pn">' + o[2] + '</span></label>'; }).join('') + '</div>';
    var body = canA('act') && f !== 'done' ? '<form class="t-aquick" data-form="aquick"><span aria-hidden="true">+</span><input name="text" maxlength="300" autocomplete="off" placeholder="' + esc(L('Write a task and press Enter', 'Skriv en oppgave og trykk Enter')) + '" aria-label="' + esc(L('New task', 'Ny oppgave')) + '"><small>' + L('deadline and who after', 'frist og hvem velger du etterpå') + '</small></form>' : '';
    var grp = function (h, ys, cls) { return ys.length ? '<p class="t-lgh' + (cls ? ' ' + cls : '') + '">' + h + ' · ' + ys.length + '</p>' + actionList(ys) : ''; };
    if (f === 'done') body += grp(L('Done', 'Ferdige'), xs);
    else body += grp(L('Overdue', 'Forfalt'), xs.filter(function (a) { return a.d.due && a.d.due < t; }), 'bad') + grp(L('This week', 'Denne uka'), xs.filter(function (a) { return a.d.due && a.d.due >= t && a.d.due <= we; })) +
      grp(L('Later', 'Senere'), xs.filter(function (a) { return a.d.due && a.d.due > we; })) + grp(L('No deadline', 'Uten frist'), xs.filter(function (a) { return !a.d.due; }));
    if (!xs.length) body += '<div class="t-lnone">' + ic('check') + '<span>' + L('Nothing here.', 'Ingenting her.') + '</span></div>';
    out += '<section class="t-lcard"><div class="t-lbar">' + pick + '<span class="spacer"></span>' + '<span class="t-bkw t-ldl"><button class="t-btn ghost sm" type="button" data-bgdl>' + L('Download ▾', 'Last ned ▾') + '</button><div class="t-bkmenu t-bgmenu" hidden><button type="button" data-limp="act" data-w="list">' + L('The list (Excel)', 'Lista (Excel)') + '</button><button type="button" data-limp="act" data-w="tpl">' + L('Empty template (Excel)', 'Tom mal (Excel)') + '</button></div></span>' + (canA('act') ? '<button class="t-btn ghost sm" type="button" data-limp="act" data-w="open">' + L('Import', 'Importer') + '</button>' : '') + (canA('act') ? '<button class="t-btn sm" type="button" data-act="newAction">' + L('+ New action', '+ Ny oppgave') + '</button>' : '') + '</div>' + body + '</section>';
    return out;
  }
  /* an action can point at a document line (JP 23:46): it closes by itself when that document is approved */
  function docLines() { if (docLines.g === S.docGen && docLines.c) return docLines.c; var t = docRO(), out = []; docLines.g = S.docGen; docLines.c = out; (t.dctl || []).forEach(function (p) { (p.lines || []).forEach(function (l) { out.push({ v: p.id + '|' + l.id, p: p, l: l }); }); }); return out; }
  function docOf(v) { if (!v) return null; return docLines().filter(function (x) { return x.v === v; })[0] || null; }
  var DONE_ST = { ok: 1, cmt: 1, na: 1 };
  function docLabel(x) { return x.p.name + ' · ' + x.l.code + ' ' + (x.l.name || x.l.type || x.l.sys || ''); }
  function docSelect(cur) {
    var L0 = docLines().filter(function (x) { return x.v === cur || !DONE_ST[x.l.st]; }); if (!L0.length && !cur) return '';
    return '<label class="t-lbl">' + L('Document (closes when approved)', 'Dokument (lukkes når godkjent)') + '<select name="doc"><option value="">—</option>' + L0.slice(0, 500).map(function (x) { return '<option value="' + esc(x.v) + '"' + (x.v === cur ? ' selected' : '') + '>' + esc(docLabel(x)) + '</option>'; }).join('') + '</select></label>';
  }
  async function autoDone() {
    if (rank() < 1) return;
    var acts = actions().filter(function (a) { return a.d.doc && !a.d.done; }); if (!acts.length) return;
    for (var i = 0; i < acts.length; i++) { var x = docOf(acts[i].d.doc); if (x && DONE_ST[x.l.st]) await putRec('action', acts[i].id, Object.assign({}, acts[i].d, { done: true, doneAt: Date.now(), auto: 1 }), L('Action done – document approved: ', 'Oppgave ferdig – dokument godkjent: ') + acts[i].d.text); }
  }
  function actionSheet(id, meeting) {
    var a = id ? S.recs[id].d : { text: '', owner: S.me.email, due: '', done: false, meeting: meeting || '' };
    var ms = meetings();
    openSheet('<h2>' + (id ? L('Action', 'Oppgave') : L('New action', 'Ny oppgave')) + '</h2><form class="t-form" data-form="action" data-id="' + (id || '') + '">' +
      '<label class="t-lbl">' + L('What needs doing', 'Hva skal gjøres') + '<input name="text" required maxlength="300" value="' + esc(a.text) + '"></label>' +
      '<label class="t-lbl">' + L('Who', 'Hvem') + '<select name="owner"><option value="">—</option>' + S.members.map(function (m) { return '<option value="' + esc(m.email) + '"' + (a.owner === m.email ? ' selected' : '') + '>' + esc(nameOf(m.email)) + '</option>'; }).join('') + '</select></label>' +
      '<label class="t-lbl">' + L('Due', 'Frist') + '<input name="due" type="date" value="' + esc(a.due) + '"></label>' +
      docSelect(a.doc) + inspSelect(a.insp) +
      '<label class="t-lbl">' + L('From the meeting', 'Fra møtet') + '<select name="meeting"><option value="">—</option>' + ms.map(function (m) { return '<option value="' + m.id + '"' + (a.meeting === m.id ? ' selected' : '') + '>' + esc(m.d.title + ' · ' + fmtDate(m.d.date)) + '</option>'; }).join('') + '</select></label>' +
      '<p class="t-err"></p><div class="t-btns"><button class="t-btn ghost" type="button" data-act="close">' + L('Cancel', 'Avbryt') + '</button><button class="t-btn" type="submit">' + L('Save', 'Lagre') + '</button></div>' +
      (id ? '<button class="t-btn danger wide" type="button" data-act="delAction" data-id="' + id + '">' + L('Delete', 'Slett') + '</button>' : '') + '</form>');
  }
  /* a task can point at a befaring or one of its building parts (JP 2026-12-01 21:51) – "id|code" */
  function inspSelect(cur) {
    if (!sees('insp')) return '';
    var ins = list('insp').filter(function (r) { return r.d && r.d.v === 2 && (r.d.st !== 'done' || (cur && cur.split('|')[0] === r.id)); }); if (!ins.length && !cur) return '';
    var fs = list('inf'), opt = [];
    ins.forEach(function (r) { opt.push([r.id, r.d.name || L('Inspection', 'Befaring')]); var cs = {}; (r.d.parts || []).forEach(function (p) { if (p && p.c) cs[p.c] = 1; }); fs.forEach(function (x) { if (x.d && x.d.pi === r.id && x.d.code) cs[x.d.code] = 1; }); Object.keys(cs).sort().forEach(function (c) { opt.push([r.id + '|' + c, (r.d.name || '') + ' · ' + c]); }); });
    return '<label class="t-lbl">' + L('Inspection', 'Befaring') + '<select name="insp"><option value="">—</option>' + opt.slice(0, 600).map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>';
  }
  async function onAquick(f) {
    var text = f.text.value.trim(); if (!text) return; var id = rid();
    f.text.value = '';
    if (await putRec('action', id, { text: text.slice(0, 300), owner: S.me.email, due: '', done: false, meeting: '', doc: '', insp: '' }, L('Action: ', 'Oppgave: ') + text)) { draw(); var q = document.querySelector('form[data-form=aquick] input'); if (q) q.focus(); toast(L('Added – tap it to set a deadline', 'Lagt til – trykk på den for å sette frist')); }
  }
  async function onAction(f) {
    var id = f.dataset.id || rid(), cur = S.recs[id] && S.recs[id].d;
    var d = Object.assign({}, cur || { done: false }, { text: f.text.value.trim(), owner: f.owner.value, due: f.due.value, meeting: f.meeting.value, doc: f.doc ? f.doc.value : (cur && cur.doc) || '', insp: f.insp ? f.insp.value : (cur && cur.insp) || '' });
    if (!d.text) return;
    busy(f, true);
    if (await putRec('action', id, d, L('Action: ', 'Oppgave: ') + d.text)) { closeSheet(); draw(); } else busy(f, false);
  }
  async function tick(id, on) {
    var a = S.recs[id]; if (!a || !a.d) return;
    var d = Object.assign({}, a.d, { done: on, doneAt: on ? Date.now() : 0 });
    if (await putRec('action', id, d, (on ? L('Done: ', 'Ferdig: ') : L('Opened again: ', 'Åpnet igjen: ')) + d.text)) { draw(); if (on && d.avv) fdLoad().then(function (T) { if (T) T.costAsk(id); }); } else draw();   /* closing an avvik asks what it cost (FDVU B/D) */
  }

  /* ---------- the team: members, invites, requests, the change log ---------- */
  /* The team's people now live in Settings → The team (JP 2026-11-26 09:50: "can Team be moved to the settings"): the members for
     everyone; for admins also inviting, open invites, the team's settings, access and this week's hours. Who waits to join is under Requests. */
  function membersHtml() {
    var adm = rank() >= 3, out = '';
    if (adm) out += '<button class="t-btn wide t-inv" type="button" data-act="invite">' + ic('plus') + L('Invite someone', 'Inviter noen') + '</button><p class="t-small">' + L('One link per person. It works once and runs out.', 'Én lenke per person. Den virker én gang og går ut.') + '</p>';
    if (adm && S.requests.length) out += '<button class="t-card acc t-link t-rqlink" type="button" data-act="settab" data-settab="req"><b>' + L(S.requests.length + ' waiting to join', S.requests.length + ' venter på å bli med') + '</b><span class="t-small">' + L('See Requests', 'Se Forespørsler') + '</span></button>';
    out += '<p class="t-h">' + L('Members', 'Medlemmer') + ' <span class="t-small tnum">' + S.members.length + '</span></p><ul class="t-list">' + S.members.slice().sort(function (a, b) { return ROLES.indexOf(b.role) - ROLES.indexOf(a.role) || a.name.localeCompare(b.name); }).map(function (m) {
      var inner = '<span class="grow"><span>' + esc(m.email === S.me.email ? m.name + ' (' + L('you', 'deg') + ')' : m.name) + '</span><small>' + esc((wrName(m.email) ? wrName(m.email) + ' · ' : '') + (adm ? m.email + ' · ' : '')) + esc(L('Used: ', 'Brukt: ') + ago(m.seen)) + '</small></span><span class="t-chip' + (m.role === 'admin' ? ' acc' : '') + '">' + roleName(m.role) + '</span>';
      if (adm && m.until) { var xl = m.until - Date.now(); inner = inner.replace('</small></span>', '</small><span class="t-xtags">' + (xl <= 0 ? '<span class="stt stt-bad">' + esc(L('Ran out ' + xDay(m.until), 'Utløpt ' + xDay(m.until))) + '</span>' : xl < 7 * 864e5 ? '<span class="stt stt-soon">' + esc(L('Ends in ' + xLeft(m.until), 'Utløper om ' + xLeft(m.until))) + '</span>' : '<span class="stt stt-na">' + esc(L('Until ', 'Til ') + xDay(m.until)) + '</span>') + (m.ask ? '<span class="stt stt-plan">' + esc(L('Asks for ' + xAskTxt(m.ask), 'Ber om ' + xAskTxt(m.ask))) + '</span>' : '') + '</span></span>'); }
      return '<li>' + (adm && m.email !== S.me.email ? '<button class="t-row" type="button" data-act="member" data-email="' + esc(m.email) + '">' + inner + '</button>' : inner) + '</li>';
    }).join('') + '</ul>';
    if (adm) out += '<p class="t-small">' + L('Tap a person to change their role or remove them. Removing gives the team a new key at once.', 'Trykk på en person for å endre rolle eller fjerne dem. Når noen fjernes, får teamet en ny nøkkel med en gang.') + '</p>';
    if (adm && S.invites.length) out += '<p class="t-h">' + L('Open invites', 'Åpne invitasjoner') + '</p><ul class="t-list">' + S.invites.map(function (v) { return '<li><span class="grow"><span>' + esc(v.label || roleName(v.role)) + '</span><small>' + esc(L('Runs out ', 'Går ut ') + fmtTime(v.exp)) + '</small></span><button class="t-btn ghost sm" type="button" data-act="cancelInvite" data-id="' + v.id + '">' + L('Cancel', 'Avbryt') + '</button></li>'; }).join('') + '</ul>';
    return out;
  }
  /* Settings → The team (admins: the team's own settings), Members (everyone; admins also invite, change roles and see this week's hours)
     and Roles (admins: who may do what) – JP 2026-11-26 09:50–09:53 */
  function teamTabHtml(tab) {
    if (tab === 'members') return membersHtml() + (rank() >= 3 ? clockTeamCard() : '');
    if (rank() < 3) return '';
    if (tab === 'roles') { if (rank() >= 3) myRolesLoad(); return accessCard(); }
    return '<div class="t-setrow"><span><b>' + L('Team name', 'Navn på teamet') + '</b><small>' + esc(S.me.team.name) + '</small></span><button class="t-btn ghost sm" type="button" data-act="renameTeam">' + L('Change', 'Endre') + '</button></div>' +
        palAdmin() + flowAdmin() + clockAdmin() + lockAdmin() +
        (S.me.isOwner ? '<p class="t-h">' + L('From /cmd', 'Fra /cmd') + '</p><div class="t-setrow"><span><b>' + L('Import from /cmd', 'Importer fra /cmd') + '</b><small>' + L('A project or all your lists, sent from /cmd (Work → Documentation → Send to Team)', 'Et prosjekt eller alle listene dine, sendt fra /cmd (Jobb → Dokumentasjon → Send til Team)') + '</small></span><button class="t-btn ghost sm" type="button" id="dcImport" data-act="dcImportPick">' + L('Choose file', 'Velg fil') + '</button><input type="file" accept=".json,application/json" data-dcimport hidden></div>' : '') +
        '<p class="t-h">' + L('Backup', 'Sikkerhetskopi') + '</p><div class="t-setrow"><span><b>' + L('Backup of the team', 'Sikkerhetskopi av teamet') + '</b><small>' + L('A copy of everything in the team, encrypted', 'En kopi av alt i teamet, kryptert') + '</small></span><button class="t-btn ghost sm" type="button" data-act="backup">' + L('Open', 'Åpne') + '</button></div>' +
        (S.me.isOwner ? '<p class="t-h">' + L('Delete', 'Slett') + '</p><div class="t-setrow"><span><b>' + L('Delete the team', 'Slett teamet') + '</b><small>' + L('Everything in it is removed for everyone. It cannot be undone.', 'Alt i det fjernes for alle. Det kan ikke angres.') + '</small></span><button class="t-btn ghost sm t-danger" type="button" data-act="deleteTeam">' + L('Delete …', 'Slett …') + '</button></div>' : '');   /* JP 2026-12-04: moved from Account, away from Sign out */
  }
  /* a change while Settings → The team is open (a role, an invite, access ticks) shows there at once, in the same place */
  function refreshSet() {
    var sb = document.querySelector('.t-sheet-set .t-setbody'); if (!sb || !/^(team|members|roles)$/.test(S.setShown || '') || selOpen()) return;
    var ae = document.activeElement; if (ae && sb.contains(ae) && (ae.tagName === 'TEXTAREA' || (ae.tagName === 'INPUT' && !/^(checkbox|radio)$/.test(ae.type)))) return;   /* not while typing in it – a focused dropdown or tick box is fine */
    var h = teamTabHtml(S.setShown); if (sb.__h === h) return;
    var top = sb.scrollTop; sb.innerHTML = h; sb.__h = h; sb.scrollTop = top;
  }
  /* ---------- Settings → Requests: everyone waiting to join, from every team where you are admin (JP 2026-11-26 00:00–00:04) ----------
     Like Account it is the same in every team. Approving gives the new person that team's key, so that team's keys must be on this
     device: the team you are in has them; another team uses what this device kept for it, else asks for its passcode in the row. */
  var RQ = { teams: [], at: 0, ask: {} };
  function rqCount() { return RQ.teams.reduce(function (n, t) { return n + t.requests.length + (t.more || []).length; }, 0); }
  function rqAdmin() { return (S.teams || []).some(function (t) { return t.role === 'admin'; }) || rank() >= 3; }
  async function loadRq() {
    if (!rqAdmin()) { RQ.teams = []; rqBadge(); return; }
    try { RQ.teams = (await api('requests')).teams || []; RQ.at = Date.now(); } catch (e) {}
    rqBadge();
  }
  function rqBadge() {
    var n = rqCount();
    [].forEach.call(document.querySelectorAll('[data-act=settings], [data-settab=req]'), function (b) {
      var d = b.querySelector('.t-rqn'); if (!n) { if (d) d.remove(); return; }
      if (!d) { d = document.createElement('span'); d.className = 't-rqn tnum'; b.appendChild(d); } d.textContent = n;
      if (b.dataset.act === 'settings') b.setAttribute('aria-label', L('Settings – ' + n + ' waiting to join', 'Innstillinger – ' + n + ' venter på å bli med'));
    });
  }
  function tName(id) { var t = (S.teams || []).filter(function (x) { return x.id === id; })[0]; return (t && t.name) || 'Team'; }
  function knT(tid, k) { return tid === 'team' ? k : 't/' + tid + '/' + k; }
  function kgetT(tid, k) { return kop('readonly', function (st) { return st.get(knT(tid, k)); }); }
  function ksetT(tid, k, v) { return kop('readwrite', function (st) { st.put(v, knT(tid, k)); }); }
  function idleOverT(tid) { var m = 0, a = 0; try { m = +localStorage.getItem('team.idle.' + tid) || 0; a = +localStorage.getItem('team.act.' + tid) || 0; } catch (e) {} return m > 0 && a > 0 && Date.now() - a > m * 60000; }
  /* that team's keys on this device – or, with its passcode, opened and kept like an unlock there would */
  async function rqKeys(t, pass) {
    if (t.id === S.tid && S.keys[t.epoch]) return S.keys;
    var priv = null;
    if (pass) {
      priv = await openPriv(t.priv, pass, false);
      await ksetT(t.id, 'email', S.me.email); await ksetT(t.id, 'priv', priv);
      try { localStorage.setItem('team.act.' + t.id, String(Date.now())); } catch (x) {}
    } else {
      if (idleOverT(t.id)) return null;
      var em = await kgetT(t.id, 'email').catch(function () { return null; }); if (em !== S.me.email) return null;
      priv = await kgetT(t.id, 'priv').catch(function () { return null; }); if (!priv) return null;
    }
    var out = {};
    for (var e in (t.keys || {})) {
      var k = await kgetT(t.id, 'tk:' + e).catch(function () { return null; });
      if (!k) { try { k = await unwrapTeam(t.keys[e], priv, e); await ksetT(t.id, 'tk:' + e, k); } catch (x) { continue; } }
      out[e] = k;
    }
    return out[t.epoch] ? out : null;
  }
  /* ---------- Papirkurv (JP 2026-12-03 "yeah", preview approved 2026-12-05 19:46) ----------
     Settings → Papirkurv, admins only: whole things that were deleted (a befaring with its findings and photos, a project with its lines, a building with
     its LCC, a meeting, a task) for 30 days. The server keeps the last sealed copy (`/api/bin`); the names are opened here with the team key. */
  var BIN = { at: 0, list: [], days: 30, busy: false, err: 0 };
  var BINK = { meeting: ['Meeting', 'Møte'], action: ['Action', 'Oppgave'], insp: ['Inspection', 'Befaring'], dcp: ['Project', 'Prosjekt'], bld: ['Building', 'Bygg'], lcc: ['LCC', 'LCC'] };
  async function binLoad() { BIN.busy = true; try { var r = await api('bin'), out = []; for (var i = 0; i < (r.bin || []).length; i++) { var x = r.bin[i]; out.push(Object.assign({}, x, { d: (await unseal({ iv: x.iv, ct: x.ct }, x.id + '|' + x.k + '|' + x.e, x.e)) || {} })); } BIN.list = out; BIN.days = r.days || 30; BIN.err = 0; } catch (e) { BIN.err = 1; } BIN.at = Date.now(); BIN.busy = false;
    var old = binTops().filter(function (t) { return binLeft(t) <= 0; }); if (old.length) { await binPurge(old); } }   /* past its time: gone, with its photo pieces */
  function binLeft(x) { return BIN.days - Math.floor((Date.now() - (x.t || 0)) / 864e5); }
  function binLcOf(b) { var id = 'lc' + b.id.slice(2); return BIN.list.filter(function (x) { return x.k === 'lcc' && x.id === id; })[0]; }
  function binTops() { return BIN.list.filter(function (x) { return x.p === x.id && !(x.k === 'lcc' && BIN.list.some(function (b) { return b.k === 'bld' && 'lc' + b.id.slice(2) === x.id; })); }).sort(function (a, b) { return (b.t || 0) - (a.t || 0); }); }
  function binKids(t) { var ks = BIN.list.filter(function (x) { return x.p === t.id && x.id !== t.id; }); if (t.k === 'bld') { var lc = binLcOf(t); if (lc) ks.push(lc); } return ks; }
  function binName(x) { var d = x.d || {}; if (x.k === 'meeting') return d.title || L('Meeting', 'Møte'); if (x.k === 'action') return d.text || L('Action', 'Oppgave'); if (x.k === 'insp') return d.name || L('Inspection', 'Befaring'); if (x.k === 'dcp') return ((d.p && d.p.name) || L('Project', 'Prosjekt')) + (d.key === 'dckrav' ? ' ' + L('(requirements)', '(krav)') : ''); if (x.k === 'bld') return bTitle(d);
    var b = S.recs['bd' + x.id.slice(2)]; return 'LCC – ' + (b && b.d ? bTitle(b.d) : L('a building', 'et bygg')); }
  function binWith(t) { var ks = binKids(t), n = function (k) { return ks.filter(function (x) { return x.k === k; }).length; }, out = [];
    if (t.k === 'insp') { if (n('inf')) out.push(L(n('inf') + (n('inf') === 1 ? ' finding' : ' findings'), n('inf') + ' funn')); if (n('iph')) out.push(L(n('iph') + (n('iph') === 1 ? ' photo' : ' photos'), n('iph') + (n('iph') === 1 ? ' bilde' : ' bilder'))); }
    if (t.k === 'dcp' && n('dcl')) out.push(L(n('dcl') + (n('dcl') === 1 ? ' line' : ' lines'), n('dcl') + (n('dcl') === 1 ? ' linje' : ' linjer')));
    if (t.k === 'bld' && n('lcc')) out.push(L('its LCC analysis comes with it', 'LCC-analysen følger med'));
    return out.join(' · '); }
  function binPieces(list) { var out = []; list.forEach(function (x) { var d = x.d || {}; if (x.k === 'iph' && d.pf) out.push(d.pf); if (x.k === 'inf') { (d.photos || []).forEach(function (q) { if (q && q.pf) out.push(q.pf); }); if (d.pf) out.push(d.pf); } if (x.k === 'insp') { if (d.cv && d.cv.pf && !d.cv.fi) out.push(d.cv.pf); (d.dl || []).forEach(function (q) { if (q && q.pf) out.push(q.pf); }); } }); return out.filter(function (pf) { return pf && pf.fid; }); }
  async function binPurge(tops) { var all = []; tops.forEach(function (t) { all.push(t); binKids(t).forEach(function (k) { all.push(k); }); });
    binPieces(all).forEach(function (pf) { api('fdel', { method: 'POST', body: { fid: pf.fid, n: pf.n } }).catch(function () {}); });   /* a befaring's photo pieces go when it goes for good */
    try { await api('bin', { method: 'POST', body: { purge: all.map(function (x) { return x.id; }) } }); } catch (e) { toast(failMsg(e)); return false; }
    var gone = {}; all.forEach(function (x) { gone[x.id] = 1; }); BIN.list = BIN.list.filter(function (x) { return !gone[x.id]; }); return true; }
  async function binRestore(t) { var ks = binKids(t), ids = [t.id].concat(ks.map(function (x) { return x.id; })), r;
    try { r = await api('bin', { method: 'POST', body: { restore: ids } }); } catch (e) { toast(failMsg(e)); return; }
    await pull(false).catch(function () {}); await binLoad(); binShow(); draw();
    if (r.skipped && r.skipped.length && !r.n) { toast(L('It is already there – nothing was brought back.', 'Det finnes allerede – ingenting ble hentet tilbake.')); return; }
    undoToast(L('“' + binName(t) + '” is back.', '«' + binName(t) + '» er hentet tilbake.'), async function () { for (var i = 0; i < ks.length; i++) if (S.recs[ks[i].id] && !S.recs[ks[i].id].del) await delRec(ks[i].id, '', ks[i].k === 'lcc' ? undefined : t.id); if (S.recs[t.id] && !S.recs[t.id].del) await delRec(t.id); await binLoad(); binShow(); draw(); }); }
  function binBody() {
    var head = '<p class="t-small">' + L('Whole things that were deleted stay here for ' + BIN.days + ' days – only admins see them. Older versions of something that still exists are never kept.', 'Hele ting som er slettet, ligger her i ' + BIN.days + ' dager – bare admin ser dem. Eldre versjoner av noe som fortsatt finnes, lagres aldri.') + '</p>';
    if (!BIN.at) return head + '<p class="t-small" id="binWait">' + L('Looking in the bin …', 'Ser i papirkurven …') + '</p>';
    if (BIN.err) return head + '<p class="t-small t-err">' + L('The bin could not be read just now.', 'Papirkurven kunne ikke leses akkurat nå.') + '</p>';
    var tops = binTops(); if (!tops.length) return head + '<div class="t-lnone t-binnone">' + L('The bin is empty.', 'Papirkurven er tom.') + '</div>';
    var kinds = {}; tops.forEach(function (t) { kinds[t.k] = 1; });
    return head + '<div class="t-bintools"><span class="t-bgsrch">' + ic('search') + '<input type="search" data-binq placeholder="' + esc(L('Search the bin', 'Søk i papirkurven')) + '" aria-label="' + esc(L('Search the bin', 'Søk i papirkurven')) + '"></span>' +
      '<select data-bink aria-label="' + esc(L('Kind', 'Type')) + '"><option value="">' + L('All kinds', 'Alle typer') + '</option>' + Object.keys(BINK).filter(function (k) { return kinds[k]; }).map(function (k) { return '<option value="' + k + '">' + L(BINK[k][0], BINK[k][1]) + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="t-btn ghost sm t-bindanger" data-act="binempty">' + L('Empty the bin', 'Tøm papirkurven') + '</button></div>' +
      '<p class="t-small t-binsum">' + L(tops.length + (tops.length === 1 ? ' thing in the bin' : ' things in the bin'), tops.length + ' ting i papirkurven') + '</p><div class="t-binlist">' +
      tops.map(function (t) { var left = binLeft(t), days = Math.max(0, Math.floor((Date.now() - (t.t || 0)) / 864e5)), w = binWith(t), nm = binName(t), kn = t.k === 'action' && t.d && t.d.avv ? L('Deviation', 'Avvik') : L(BINK[t.k][0], BINK[t.k][1]);
        return '<div class="t-binrow" data-bin="' + esc(t.id) + '" data-k="' + t.k + '" data-s="' + esc((nm + ' ' + kn + ' ' + nameOf(t.by)).toLowerCase()) + '"><div class="t-binmain"><b>' + esc(nm) + '</b><small><span class="stt stt-plan">' + esc(kn) + '</span> ' + (w ? esc(w) + ' · ' : '') + esc(L('deleted by ' + nameOf(t.by) + (days ? ' ' + days + (days === 1 ? ' day ago' : ' days ago') : ' today'), 'slettet av ' + nameOf(t.by) + (days ? ' for ' + days + (days === 1 ? ' dag siden' : ' dager siden') : ' i dag'))) + '</small></div>' +
          '<div class="t-binacts"><span class="stt stt-' + (left <= 3 ? 'bad' : left <= 7 ? 'soon' : 'na') + '">' + L(left + (left === 1 ? ' day left' : ' days left'), left + (left === 1 ? ' dag igjen' : ' dager igjen')) + '</span><button type="button" class="t-btn sm" data-act="binres" data-id="' + esc(t.id) + '">' + L('Restore', 'Gjenopprett') + '</button><button type="button" class="t-btn ghost sm t-bindanger" data-act="binpurge" data-id="' + esc(t.id) + '">' + L('Delete for good', 'Slett for godt') + '</button></div></div>'; }).join('') +
      '</div><p class="t-small t-binno" hidden>' + L('Nothing matches.', 'Ingenting passer med søket.') + '</p>';
  }
  function binShow() { var b = document.querySelector('.t-sheet-set .t-setbody') || document.querySelector('.t-setbody'); if (b && S.setTab === 'bin') { var q = (b.querySelector('[data-binq]') || {}).value || '', k = (b.querySelector('[data-bink]') || {}).value || ''; b.innerHTML = binBody(); var qi = b.querySelector('[data-binq]'), ki = b.querySelector('[data-bink]'); if (qi) qi.value = q; if (ki && k) ki.value = k; binFilter(b); } }
  function binFilter(root) { var q = ((root.querySelector('[data-binq]') || {}).value || '').toLowerCase().trim(), k = (root.querySelector('[data-bink]') || {}).value || '', n = 0; root.querySelectorAll('.t-binrow').forEach(function (r) { var on = (!k || r.dataset.k === k) && (!q || r.dataset.s.indexOf(q) >= 0); r.hidden = !on; if (on) n++; }); var no = root.querySelector('.t-binno'); if (no) no.hidden = n > 0 || !root.querySelector('.t-binrow'); }
  document.addEventListener('input', function (e) { var t = e.target; if (t && t.matches && t.matches('[data-binq]')) binFilter(t.closest('.t-setbody') || document); });   /* on the drawn rows – typing never redraws */
  document.addEventListener('change', function (e) { var t = e.target; if (t && t.matches && t.matches('[data-bink]')) binFilter(t.closest('.t-setbody') || document); });
  function rqBody() {
    if (!RQ.at) return '<p class="t-small" id="rqWait">' + L('Looking in your teams …', 'Ser i teamene dine …') + '</p>';
    var ts = RQ.teams.filter(function (t) { return t.requests.length || (t.more || []).length; });
    if (!ts.length) return '<p class="t-small t-rqnone">' + L('Nobody is waiting to join any of your teams, and nobody asks for more time.', 'Ingen venter på å bli med i noen av teamene dine, og ingen ber om mer tid.') + '</p>';
    return '<p class="t-small">' + L('Everyone waiting to join the teams where you are admin, and anyone asking for more time. Ask new people to read their check code to you before you approve.', 'Alle som venter på å bli med i teamene der du er admin, og alle som ber om mer tid. Be nye lese opp kontrollkoden sin før du godkjenner.') + '</p>' +
      ts.map(function (t) {
        return '<p class="t-h">' + esc(tName(t.id)) + (t.id === S.tid ? ' <span class="t-small">' + L('You are here', 'Du er her') + '</span>' : '') + '</p>' + xRqHtml(t) + t.requests.map(function (q) {
          var key = t.id + '|' + q.email, ask = RQ.ask[key];
          return '<div class="t-card acc t-rq" data-rq="' + esc(key) + '"><h2>' + esc(q.name) + '</h2><p class="t-small">' + esc(q.email) + ' · ' + esc(fmtTime(q.at)) + '</p>' +
            '<p class="t-small">' + L('Check code:', 'Kontrollkode:') + ' <span class="t-code" data-rqcode="' + esc(key) + '">…</span></p>' +
            '<label class="t-lbl">' + L('Role', 'Rolle') + '<select data-rqrole>' + (q.set && q.set.gr ? '<option value="' + GL2R[gKey(q.set.gr, '-')] + '" selected>' + L('As chosen in the invite', 'Som valgt i invitasjonen') + '</option><option value="admin">' + roleName('admin') + '</option>' : ROLES.map(function (r) { return '<option value="' + r + '"' + ((q.role || 'edit') === r ? ' selected' : '') + '>' + roleName(r) + '</option>'; }).join('')) + '</select></label>' + rqSetHtml(t, q) +
            (ask ? '<div class="t-rqpass"><p><b>' + esc(L(tName(t.id) + ' is locked on this device', tName(t.id) + ' er låst på denne enheten')) + '</b><br>' + esc(L('Type the passcode you chose when you made or joined ' + tName(t.id) + ' (not the code from the e-mail), then Unlock and approve.', 'Skriv koden du valgte da du lagde eller ble med i ' + tName(t.id) + ' (ikke koden fra e-posten), og trykk Lås opp og godkjenn.')) + '</p>' +
              '<label class="t-lbl">' + esc(L('Your passcode for ' + tName(t.id), 'Koden din for ' + tName(t.id))) + '<input name="rqpass" type="password" autocomplete="current-password" data-rqenter></label></div>' : '') +
            '<p class="t-err"></p><div class="t-btns"><button class="t-btn ghost" type="button" data-act="rqno" data-tid="' + esc(t.id) + '" data-email="' + esc(q.email) + '">' + L('Decline', 'Avslå') + '</button><button class="t-btn" type="button" data-act="rqok" data-tid="' + esc(t.id) + '" data-email="' + esc(q.email) + '">' + (ask ? L('Unlock and approve', 'Lås opp og godkjenn') : L('Approve', 'Godkjenn')) + '</button></div></div>';
        }).join('');
      }).join('');
  }
  /* what the invite chose beside the role – filled in, and the work role can be changed before approving (only for this team: the list is this team's) */
  function rqSetHtml(t, q) {
    var x = q.set; if (!x) return '';
    if (x.gr) return '<div class="t-rqset"><p class="t-small"><b>' + L('Gets', 'Får') + ':</b> ' + esc((x.gr.n ? x.gr.n + ' – ' : '') + gSum(x.gr, q.name, 1)) + '</p><p class="t-small">' + L('Chosen in the invite – put in place when you approve. Change it later in Settings → Roles.', 'Valgt i invitasjonen – settes når du godkjenner. Endre senere i Innstillinger → Roller.') + '</p></div>';
    var here = t.id === S.tid, R = here ? (S.acc.wr && S.acc.wr.r) || [] : [], n = x.pp ? Object.keys(x.pp).length : 0, out = '<div class="t-rqset">';
    if (x.tr === 'none') out += '<p class="t-small"><b>' + L('Sees', 'Ser') + ':</b> ' + esc(n === 1 ? L('only 1 project', 'bare 1 prosjekt') : L('only ' + n + ' projects', 'bare ' + n + ' prosjekter')) + '</p>';
    else if (x.wr && typeof x.wr === 'object') out += '<p class="t-small"><b>' + L('Work role', 'Fagrolle') + ':</b> ' + esc(L('own', 'egen')) + ' – ' + esc(wareasOn().map(function (w) { var v = x.wr.lv[w[0]]; return L(w[1], w[2]) + ' ' + (v ? lvName(v).toLowerCase() : roleName(q.role || 'edit').toLowerCase()); }).join(', ')) + '</p>';
    else if (x.wr && here) out += '<label class="t-lbl">' + L('Work role', 'Fagrolle') + '<select data-rqwr><option value="">' + L('No work role', 'Ingen fagrolle') + '</option>' + R.map(function (r) { return '<option value="' + esc(r.id) + '"' + (x.wr === r.id ? ' selected' : '') + '>' + esc(r.n) + '</option>'; }).join('') + '</select></label>';
    else if (x.wr) out += '<p class="t-small"><b>' + L('Work role', 'Fagrolle') + ':</b> ' + L('from the invite', 'fra invitasjonen') + '</p>';
    return out + '<p class="t-small">' + L('Chosen in the invite – put in place when you approve. Change it later in Settings → Roles.', 'Valgt i invitasjonen – settes når du godkjenner. Endre senere i Innstillinger → Roller.') + '</p></div>';
  }
  async function rqCodes() {
    xNotes().catch(function () {});
    for (var i = 0; i < RQ.teams.length; i++) for (var j = 0; j < RQ.teams[i].requests.length; j++) {
      var t = RQ.teams[i], q = t.requests[j], el = document.querySelector('[data-rqcode="' + CSS.escape(t.id + '|' + q.email) + '"]');
      if (el) el.textContent = await checkCode(q.pub);
    }
  }
  function rqFind(tid, email) { var t = RQ.teams.filter(function (x) { return x.id === tid; })[0]; return { t: t, q: t && t.requests.filter(function (x) { return x.email === email; })[0] }; }
  async function rqAfter(tid) {
    await loadRq();
    if (tid === S.tid) { try { await loadMembers(); } catch (x) {} }
    if ((S.sheet && S.sheet.querySelector && S.sheet.querySelector('.t-settabs')) && S.setTab === 'req') settingsSheet();
    draw();
  }
  async function rqApprove(btn) {
    var tid = btn.dataset.tid, email = btn.dataset.email, f = rqFind(tid, email), row = btn.closest('.t-rq'); if (!f.q || !row) return;
    var pin = row.querySelector('input[name=rqpass]'), err = row.querySelector('.t-err'), pass = pin ? pin.value : '';
    btn.disabled = true; if (err) err.textContent = '';
    var ks = null;
    try { ks = await rqKeys(f.t, pass); }
    catch (e) { btn.disabled = false; if (err) err.textContent = L('Wrong passcode.', 'Feil kode.'); return; }
    if (!ks) {
      btn.disabled = false;
      if (!pin) { RQ.ask[tid + '|' + email] = 1; settingsSheet(); var p2 = document.querySelector('[data-rq="' + CSS.escape(tid + '|' + email) + '"] input[name=rqpass]'); if (p2) { p2.scrollIntoView({ block: 'center' }); p2.focus(); } }   /* JP 2026-11-26 14:10: it asked, but it wasn't clear where */
      else if (err) err.textContent = L('Your key for that team is missing. Ask another admin.', 'Nøkkelen din til det teamet mangler. Spør en annen admin.');
      return;
    }
    try {
      var role = (row.querySelector('select[data-rqrole]') || {}).value || 'edit', keys = {};
      for (var e in ks) keys[e] = await wrapFor(f.q.pub, ks[e], e);
      var body = { email: email, role: role, keys: keys }, wsel = row.querySelector('select[data-rqwr]'); if (wsel && f.q.set) { var st = Object.assign({}, f.q.set); if (wsel.value) st.wr = wsel.value; else delete st.wr; body.set = st; }
      await api('approve', { method: 'POST', body: body, tid: tid });
      delete RQ.ask[tid + '|' + email];
      toast(L(f.q.name + ' is in ' + tName(tid), f.q.name + ' er med i ' + tName(tid)));
      await rqAfter(tid);
    } catch (e) { btn.disabled = false; if (err) err.textContent = failMsg(e); }
  }
  async function rqDecline(btn) {
    var tid = btn.dataset.tid, email = btn.dataset.email, f = rqFind(tid, email); if (!f.q) return;
    if (!(await sure(L('Decline ' + f.q.name + '\'s request to join ' + tName(tid) + '?', 'Avslå forespørselen fra ' + f.q.name + ' om å bli med i ' + tName(tid) + '?')))) return;
    try { await api('decline', { method: 'POST', body: { email: email }, tid: tid }); toast(L('Declined', 'Avslått')); await rqAfter(tid); }
    catch (e) { toast(failMsg(e)); }
  }
  /* the invite chooses everything the person gets (JP 2026-12-02 12:15, preview approved): access role, work role, the menu – a change there makes their own
     role – and the whole team or only chosen projects; it is kept with the invite and put in place when they are approved (the Worker's cleanSet) */
  /* ---------- time-limited access (JP 2026-12-02 19:20–19:26) ----------
     An admin gives someone access for a while (on the invite or on their row in Members); the last week a line at the top says when it ends,
     after the end the screen asks for more time instead of opening Team – like joining the first time – and the admin answers in Forespørsler.
     Nothing they made is ever removed. */
  function xLbl(k) { return ({ none: L('No limit', 'Ingen grense'), '24h': L('24 hours', '24 timer'), '1w': L('1 week', '1 uke'), '1m': L('1 month', '1 måned'), '3m': L('3 months', '3 måneder'), date: L('Choose a date', 'Velg dato') })[k] || ''; }
  function xDay(t) { return new Date(t).toLocaleDateString(nb ? 'nb-NO' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); }
  function xLeft(t) { var ms = t - Date.now(), h = Math.round(ms / 36e5), d = Math.round(ms / 864e5); if (ms <= 0) return L('now', 'nå'); if (h < 24) return h <= 1 ? L('within an hour', 'innen en time') : L(h + ' hours', h + ' timer'); return d === 1 ? L('1 day', '1 dag') : L(d + ' days', d + ' dager'); }
  function xDate(v) { var d = v ? new Date(v + 'T23:59:00') : null; return d && !isNaN(d) ? d.getTime() : 0; }
  function xAskTxt(a) { return a ? (a.ask === 'date' ? L('time until ' + xDay(a.d), 'tid til ' + xDay(a.d)) : L(xLbl(a.ask).toLowerCase() + ' more', xLbl(a.ask).toLowerCase() + ' til')) : ''; }
  function xPills(attr, cur, keys) { return '<div class="t-xpills" role="radiogroup">' + keys.map(function (k) { return '<button type="button" role="radio" aria-checked="' + (cur === k) + '" ' + attr + '="' + k + '">' + esc(xLbl(k)) + '</button>'; }).join('') + '</div>'; }
  function xMe() { var m = S.me && S.me.member; return m && m.role !== 'admin' && m.until ? m : null; }
  function xOver() { var m = xMe(); return !!(m && Date.now() > m.until); }
  function xWait(m) { return m.xd && !m.xd.ok && Date.now() - m.xd.at < 864e5 ? m.xd.at + 864e5 : 0; }
  /* the line at the top in the last week (all the time when they only got a week or less) */
  function xBar() {
    var m = xMe(); if (!m || xOver()) return ''; var left = m.until - Date.now(), short = m.joined && m.until - m.joined <= 7 * 864e5 + 36e5;
    if (left > 7 * 864e5 && !short) return '';
    var st = m.ask ? '<span class="stt stt-plan">' + esc(L('Asked for ' + xAskTxt(m.ask) + ' – waiting', 'Spurt om ' + xAskTxt(m.ask) + ' – venter')) + '</span>' : xWait(m) ? '<span class="t-small">' + esc(L('Declined – you can ask again ' + fmtTime(xWait(m)), 'Avslått – du kan spørre igjen ' + fmtTime(xWait(m)))) + '</span>' : '<button class="t-btn ghost sm" type="button" data-x="asksheet">' + L('Ask for more time', 'Be om mer tid') + '</button>';
    return '<div class="t-xbar t-noprint" role="status">' + ic('clock') + '<span class="grow"><b>' + esc(L('Your access ends ' + xDay(m.until), 'Tilgangen din går ut ' + xDay(m.until))) + '</b><small>' + esc(L('In ' + xLeft(m.until) + '. Need more time?', 'Om ' + xLeft(m.until) + '. Trenger du mer tid?')) + '</small></span>' + st + '</div>';
  }
  var XA = { ask: '1w', d: '' };
  function xAskForm() {
    return '<div class="t-lbl">' + L('How much more', 'Hvor mye mer') + xPills('data-xask', XA.ask, ['24h', '1w', '1m', 'date']) + (XA.ask === 'date' ? '<input type="date" data-xaskd value="' + esc(XA.d) + '" min="' + new Date(Date.now() + 864e5).toISOString().slice(0, 10) + '">' : '') + '</div>' +
      '<label class="t-lbl">' + L('Why (optional – the admins see it)', 'Hvorfor (valgfritt – adminene ser det)') + '<textarea data-xnote maxlength="400" rows="3"></textarea></label><p class="t-err"></p>';
  }
  function xAskSheet() { XA = { ask: '1w', d: '' }; openSheet('<h2>' + L('Ask for more time', 'Be om mer tid') + '</h2><div class="t-form t-xform">' + xAskForm() + '<div class="t-btns"><button class="t-btn ghost" type="button" data-act="close">' + L('Cancel', 'Avbryt') + '</button><button class="t-btn" type="button" data-x="send">' + L('Send', 'Send') + '</button></div></div>'); }
  /* after the end: the same kind of screen as joining – ask, then wait for an admin */
  function screenExpired() {
    var m = S.me.member, w = xWait(m), head = '<h1>' + (m.ask ? L('Waiting for approval', 'Venter på godkjenning') : L('Your access has run out', 'Tilgangen din har gått ut')) + '</h1>';
    var body = m.ask ? '<p>' + esc(L('You asked for ' + xAskTxt(m.ask) + '. An admin has been told. This page opens by itself when they answer.', 'Du ba om ' + xAskTxt(m.ask) + '. En admin har fått beskjed. Siden åpner seg selv når de svarer.')) + '</p><button class="t-btn ghost sm" type="button" data-x="withdraw">' + L('Withdraw my request', 'Trekk tilbake forespørselen') + '</button>'
      : '<p>' + esc(L('Your access to ' + S.me.team.name + ' ended ' + xDay(m.until) + '. What you made is still in the team.', 'Tilgangen din til ' + S.me.team.name + ' gikk ut ' + xDay(m.until) + '. Det du har laget, er fortsatt i teamet.')) + '</p>' +
        (w ? '<p class="t-locknote">' + esc(L('An admin declined your last request. You can ask again ' + fmtTime(w) + '.', 'En admin avslo forespørselen din. Du kan spørre igjen ' + fmtTime(w) + '.')) + '</p>' : '<div class="t-form t-xform">' + xAskForm() + '<button class="t-btn wide" type="button" data-x="send">' + L('Ask for more time', 'Be om mer tid') + '</button></div>');
    screen(teamsBack() + '<p class="t-small">' + esc(S.me.team.name) + '</p>' + head + body + '<button class="t-btn ghost t-alt" type="button" data-act="signout">' + L('Sign in with another e-mail', 'Logg inn med en annen e-post') + '</button>');
    stopPoll(); S.timer = setInterval(async function () { try { var me = await api('me'); S.me = me; if (!me.member || !xOver() || (!!me.member.ask) !== (!!m.ask)) { stopPoll(); route(); } } catch (e) {} }, m.ask ? 8000 : 15000);
  }
  async function xSend(btn) {
    var box = btn.closest('.t-xform, .t-sheet, .t-screen'), err = box && box.querySelector('.t-err'), note = ((box && box.querySelector('[data-xnote]')) || {}).value || '', body = { ask: XA.ask };
    if (XA.ask === 'date') { body.d = xDate(XA.d); if (!body.d || body.d < Date.now()) { if (err) err.textContent = L('Choose a date after today.', 'Velg en dato etter i dag.'); return; } }
    btn.disabled = true;
    try {
      note = note.trim().slice(0, 400); var e = S.me.team.epoch;
      if (note && S.keys && S.keys[e]) { var sb = await seal({ t: note }, 'more|' + S.me.email, e); body.iv = sb.iv; body.ct = sb.ct; body.e = e; }
      await api('more', { method: 'POST', body: body });
      S.me = await api('me'); toast(L('Sent to the admins', 'Sendt til adminene'));
      if (xOver()) route(); else { closeSheet(); S.lastHtml = ''; draw(); }
    } catch (x) { btn.disabled = false; if (err) err.textContent = x.status === 429 ? L('An admin declined it – you can ask again tomorrow.', 'En admin avslo – du kan spørre igjen i morgen.') : failMsg(x); }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-x], [data-xask]'); if (!b) return;
    if (b.dataset.xask) { XA.ask = b.dataset.xask; var box = b.closest('.t-xform'), keep = box.querySelector('[data-xnote]').value; box.querySelector('.t-lbl').outerHTML = xAskForm().split('<label')[0]; box.querySelector('[data-xnote]').value = keep; return; }
    var a = b.dataset.x;
    if (a === 'asksheet') xAskSheet();
    else if (a === 'send') xSend(b);
    else if (a === 'withdraw') api('more', { method: 'DELETE' }).then(function () { return api('me'); }).then(function (me) { S.me = me; route(); }).catch(function (x) { toast(failMsg(x)); });
  });
  document.addEventListener('change', function (e) { if (e.target.matches && e.target.matches('[data-xaskd]')) XA.d = e.target.value; });
  var INV = null;
  function invLv(ar) { var X = INV; if (X.own) return X.own[ar] || X.role; var r = (S.acc.wr && S.acc.wr.r || []).filter(function (x) { return x.id === X.wr; })[0], v = r && r.lv ? r.lv[ar] : ''; return WLVN.indexOf(v) >= 0 ? v : X.role; }
  function invMenu(X) {
    if (X.sc === 'some') { var n = Object.keys(X.pp).length; return [L('Overview', 'Oversikt')].concat(n ? [L('Documentation', 'Dokumentasjon'), L('Inspections', 'Befaringer')] : []).map(function (t) { return '<span class="t-vchip">' + esc(t) + '</span>'; }).join('') + '<span class="t-small">' + (n ? L('only in the projects chosen', 'bare i prosjektene som er valgt') : L('no projects chosen yet', 'ingen prosjekter valgt ennå')) + '</span>'; }
    return '<span class="t-vchip">' + esc(L('Overview', 'Oversikt')) + '</span>' + wareasOn().map(function (w) { var v = invLv(w[0]); return '<span class="t-vchip' + (v === 'none' ? ' no' : '') + '">' + esc(L(w[1], w[2])) + (v === 'none' ? '' : ' · ' + esc(lvName(v).replace(/^(Can|Kan) /, ''))) + '</span>'; }).join('');
  }
  function invWrName(X) { if (X.own) return L('Own work role', 'Egen fagrolle'); var r = (S.acc.wr && S.acc.wr.r || []).filter(function (x) { return x.id === X.wr; })[0]; return r ? r.n : ''; }
  function invSum(X, head) { var n = (X.g.pl || []).length, tp = invTps().filter(function (x) { return x.id === X.tp; })[0];
    return '<div class="t-invsum"><p class="t-h">' + esc(head || L('They get', 'De får')) + '</p><div class="t-vchips">' + (tp ? '<span class="t-vchip on">' + esc(tp.n) + (gSame(X.g, tp) ? '' : ' · ' + esc(L('changed', 'endret'))) + '</span>' : '<span class="t-vchip on">' + esc(L('Own grid', 'Eget rutenett')) + '</span>') +
      '<span class="t-vchip">' + esc(X.g.lim ? (n === 1 ? L('1 project', '1 prosjekt') : L(n + ' projects', n + ' prosjekter')) : L('All projects', 'Alle prosjekter')) + '</span>' + (X.ul && X.ul !== 'none' ? '<span class="t-vchip">' + esc(X.ul === 'date' ? (X.ud ? L('Until ', 'Til ') + xDay(xDate(X.ud)) : L('Choose a date', 'Velg dato')) : L(xLbl(X.ul) + ' from approval', xLbl(X.ul) + ' fra godkjenning')) + '</span>' : '') + '</div><div class="t-gmenu t-gmenu-row">' + gMenu(X.g) + '</div></div>'; }
  function invTps() { if (S.acc.tp && S.acc.tp.length) return S.acc.tp; var w = (S.acc.wr && S.acc.wr.r) || [];   /* the team's templates – its work roles from before – or the usual ones */
    if (w.length) return S.invWr || (S.invWr = w.map(function (r) { var g = gFromLv(r.lv, function (ar) { return /^(drift|fo)$/.test(ar) ? 'read' : 'edit'; }); g.id = r.id; g.n = r.n; return g; }));
    return S.invStd || (S.invStd = tpStd()); }
  function invBody() {
    var X = INV, T = invTps(), sel = function (attr, cur, opts) { return '<select ' + attr + '>' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (cur === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
    var h = '<label class="t-lbl">' + L('Who is it for (only you see this)', 'Hvem er den til (bare du ser dette)') + '<input name="label" maxlength="60" placeholder="' + esc(L('e.g. Kari', 'f.eks. Kari')) + '" value="' + esc(X.label) + '" data-invlabel></label>' +
      '<label class="t-lbl">' + L('Start from a template', 'Start fra en mal') + sel('data-invtp', X.tp || '', [['', L('No template', 'Ingen mal')]].concat(T.map(function (x) { return [x.id, x.n]; }))) + '<small class="t-small">' + L('Fills in the grid – change any cell after. You make someone admin after they have joined.', 'Fyller ut rutenettet – endre hvilken som helst rute etterpå. Admin gjør du noen til etter at de er med.') + '</small></label>' +
      '<p class="t-gsum">' + gSum(X.g, X.label || L('They', 'De')) + '</p>' + gEd(X.g, 'i:', { prj: 1 }) + '<input type="hidden" name="role" value="' + GL2R[gKey(X.g, '-')] + '">';
    h += '<div class="t-lbl">' + L('Access lasts', 'Tilgang varer') + xPills('data-invul', X.ul, ['none', '24h', '1w', '1m', '3m', 'date']) + (X.ul === 'date' ? '<input type="date" data-invud value="' + esc(X.ud) + '" min="' + new Date(Date.now() + 864e5).toISOString().slice(0, 10) + '">' : '') + '<small class="t-small">' + (X.ul === 'none' ? L('They stay until an admin removes them.', 'De er med til en admin fjerner dem.') : L('From when you approve them. At the end they get nothing new and can change nothing – they can ask for more time, and you extend with one tap. Nothing they made is removed.', 'Fra du godkjenner dem. Når tiden er ute, får de ikke noe nytt og kan ikke endre noe – de kan be om mer tid, og du forlenger med ett trykk. Ingenting de har laget, blir fjernet.')) + '</small></div><label class="t-lbl">' + L('The link runs out after', 'Lenken går ut etter') + sel('name="ttl" data-invttl', X.ttl, [['15m', L('15 minutes', '15 minutter')], ['1d', L('1 day', '1 dag')], ['7d', L('7 days', '7 dager')]]) + '</label>' + invSum(X);
    return h;
  }
  function invDraw() { var b = document.querySelector('.t-invbody'); if (!b) return; var a = document.activeElement, k = a && a.matches && a.matches('[data-invq]') ? a.selectionStart : -1; b.innerHTML = invBody(); if (k >= 0) { var n = b.querySelector('[data-invq]'); if (n) { n.focus(); n.setSelectionRange(k, k); } } }
  function invSet0(X) { var g = JSON.parse(JSON.stringify(X.g)), tp = invTps().filter(function (x) { return x.id === X.tp; })[0]; if (tp) { g.n = tp.n; if (S.acc.tp && S.acc.tp.indexOf(tp) >= 0) g.tp = tp.id; } return { gr: g }; }   /* the grid goes with the invite (JP 2026-12-07) */
  function invSet(X) { var o = invSet0(X) || {}; if (X.ul === 'date' && xDate(X.ud) > Date.now()) o.ud = xDate(X.ud); else if (X.ul && X.ul !== 'none' && X.ul !== 'date') o.ul = X.ul; return Object.keys(o).length ? o : null; }
  function inviteSheet() {
    var g0 = gFromOld({ email: '', role: 'edit' }, S.acc); delete g0.n; delete g0.tp; delete g0.chk;   /* starts as a new member always started: Can edit, Drift and Forvaltning Se */
    INV = { label: '', role: 'edit', wr: '', own: null, sc: 'all', pp: {}, ttl: '1d', q: '', ul: 'none', ud: '', g: g0, tp: '' };
    openSheet('<h2>' + L('Invite someone', 'Inviter noen') + '</h2><form class="t-form" data-form="invite"><div class="t-invbody">' + invBody() + '</div>' +
      '<p class="t-err"></p><div class="t-btns"><button class="t-btn ghost" type="button" data-act="close">' + L('Cancel', 'Avbryt') + '</button><button class="t-btn" type="submit">' + L('Make the link', 'Lag lenken') + '</button></div></form>');
  }
  document.addEventListener('change', function (e) {
    var t = e.target, X = INV; if (!X || !t.closest || !t.closest('.t-invbody')) return;
    if (t.hasAttribute('data-invtp')) { var it = invTps().filter(function (x) { return x.id === t.value; })[0]; X.tp = t.value; if (it) { var keep = { lim: X.g.lim, pl: X.g.pl }; X.g = gFix({ a: JSON.parse(JSON.stringify(it.a)), t: JSON.parse(JSON.stringify(it.t || {})) }); if (keep.lim) { X.g.lim = 1; X.g.pl = keep.pl || []; } } S.gX = {}; }
    else if (t.hasAttribute('data-invrole')) X.role = t.value;
    else if (t.hasAttribute('data-invwr')) { if (t.value !== '__own') { X.wr = t.value; X.own = null; } }
    else if (t.dataset.invar) { var cur = {}; WAREAS.forEach(function (w) { cur[w[0]] = invLv(w[0]); }); cur[t.dataset.invar] = t.value; X.own = cur; }
    else if (t.dataset.invp) { if (t.checked) X.pp[t.dataset.invp] = X.role; else delete X.pp[t.dataset.invp]; }
    else if (t.dataset.invpl) X.pp[t.dataset.invpl] = t.value;
    else if (t.hasAttribute('data-invttl')) { X.ttl = t.value; return; }
    else if (t.hasAttribute('data-invud')) X.ud = t.value;
    else return;
    invDraw();
  });
  document.addEventListener('input', function (e) { var t = e.target, X = INV; if (!X || !t.closest || !t.closest('.t-invbody')) return; if (t.hasAttribute('data-invlabel')) X.label = t.value; else if (t.hasAttribute('data-invq')) { X.q = t.value; invDraw(); } });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-invsc]'); if (!b || !INV) return; e.preventDefault(); INV.sc = b.dataset.invsc; invDraw(); });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-invul]'); if (!b || !INV) return; e.preventDefault(); INV.ul = b.dataset.invul; invDraw(); });
  async function onInvite(f) {
    busy(f, true);
    try {
      var X = INV || { role: f.role.value, ttl: f.ttl.value, sc: 'all', pp: {} }, set = invSet(X), j = await api('invites', { method: 'POST', body: { role: f.role.value, ttl: f.ttl.value, label: f.label.value.trim(), set: set } });
      var link = location.origin + '/?join=' + j.code + (S.tid !== 'team' ? '&t=' + S.tid : '');
      openSheet('<h2>' + L('Send this link', 'Send denne lenken') + '</h2><p class="t-small">' + L('For one person. It works once and runs out ', 'For én person. Den virker én gang og går ut ') + esc(fmtTime(j.exp)) + '. ' + L('They sign in with their email, and you approve them here.', 'De logger inn med e-posten sin, og du godkjenner dem her.') + '</p>' +
        '<input readonly id="invLink" value="' + esc(link) + '" aria-label="' + esc(L('Invite link', 'Invitasjonslenke')) + '">' + (INV ? invSum(INV, INV.label ? L('When you approve, ' + INV.label + ' gets', 'Når du godkjenner, får ' + INV.label) : L('When you approve, they get', 'Når du godkjenner, får de')) : '') +
        '<div class="t-btns">' + (navigator.share ? '<button class="t-btn" type="button" data-act="shareInvite">' + L('Share', 'Del') + '</button>' : '') + '<button class="t-btn ghost" type="button" data-act="copyInvite">' + L('Copy', 'Kopier') + '</button></div><button class="t-btn ghost wide" type="button" data-act="close">' + L('Done', 'Ferdig') + '</button>');
      loadMembers().then(function () { if (!S.sheet) draw(); });
    } catch (e) { busy(f, false); setErr(failMsg(e)); }
  }
  /* an admin sets, extends or ends someone's time (their row in Members) */
  var XM = { k: '1w', d: '' };
  /* a member's time (JP 2026-12-03 08:43 "kinda messy, no setting to give people no limit"): one row of choices with "No limit" first, the one in force marked,
     and Save shows only once something else is chosen, saying what it will be */
  function xMemberBox(m) {
    XM = { k: m.until ? '' : 'none', d: '', cur: m.until ? '' : 'none', until: m.until || 0 };
    var now = m.until ? (m.until < Date.now() ? L('Ran out ' + xDay(m.until), 'Utløpt ' + xDay(m.until)) : L('Until ' + xDay(m.until) + ' · ' + xLeft(m.until) + ' left', 'Til ' + xDay(m.until) + ' · ' + xLeft(m.until) + ' igjen')) : L('No limit', 'Ingen grense');
    return '<div class="t-xbox" data-xem="' + esc(m.email) + '"><div class="t-xhead"><p class="t-h">' + L('Access lasts', 'Tilgang varer') + '</p><span class="t-tag ' + (m.until ? (m.until < Date.now() ? 'bad' : 'warn') : 'ok') + '">' + esc(now) + '</span></div>' +
      (m.ask ? '<p class="t-small"><b>' + esc(L(m.name + ' asks for ' + xAskTxt(m.ask), m.name + ' ber om ' + xAskTxt(m.ask))) + '</b> – ' + L('answer in Requests or below.', 'svar i Forespørsler eller under.') + '</p>' : '') +
      '<p class="t-small t-xsub">' + (m.until ? L('Change it – the lengths count from today:', 'Endre – lengdene regnes fra i dag:') : L('Give a limit if they should only have access for a while:', 'Sett en grense hvis de bare skal ha tilgang en stund:')) + '</p>' +
      xPills('data-xm', XM.k, ['none', '24h', '1w', '1m', '3m', 'date']) + '<span class="t-xmd"></span>' +
      '<p class="t-err"></p><div class="t-xsave"><span class="t-small t-xwill"></span>' + (m.ask ? '<button class="t-btn ghost sm" type="button" data-xadm="no">' + L('Decline the request', 'Avslå forespørselen') + '</button>' : '') + '<button class="t-btn sm" type="button" data-xadm="save" hidden>' + L('Save the time', 'Lagre tiden') + '</button></div></div>';
  }
  /* what a choice will give, said before it is saved */
  function xWill() { if (!XM.k || XM.k === XM.cur) return ''; if (XM.k === 'none') return L('They will have access with no end.', 'De får tilgang uten slutt.'); if (XM.k === 'date') return XM.d && xDate(XM.d) > Date.now() ? L('Access until ' + xDay(xDate(XM.d)) + '.', 'Tilgang til ' + xDay(xDate(XM.d)) + '.') : L('Choose the last day.', 'Velg siste dag.');
    var t = Date.now() + DURC[XM.k]; return L('Access until ' + xDay(t) + '.', 'Tilgang til ' + xDay(t) + '.'); }
  var DURC = { '24h': 864e5, '1w': 7 * 864e5, '1m': 30 * 864e5, '3m': 91 * 864e5 };
  function xWillDraw(box) { var w = xWill(), sv = box.querySelector('[data-xadm="save"]'), wl = box.querySelector('.t-xwill'); if (wl) wl.textContent = w; if (sv) sv.hidden = !w || (XM.k === 'date' && !(xDate(XM.d) > Date.now())); }
  async function xSet(tid, email, body, after) {
    try { var j = await api('until', { method: 'POST', body: Object.assign({ email: email }, body), tid: tid }); if (tid === S.tid) await loadMembers().catch(function () {}); await loadRq(); toast(body.no ? L('Declined – they see the answer', 'Avslått – de ser svaret') : j.until ? L('Access until ' + xDay(j.until), 'Tilgang til ' + xDay(j.until)) : L('No limit any more', 'Ingen grense lenger')); if (after) after(); return true; }
    catch (x) { toast(failMsg(x)); return false; }
  }
  function xBody(k, d) { return k === 'none' ? { until: 0 } : k === 'date' ? { d: xDate(d) } : { ext: k }; }
  /* from the member's own box the lengths count from today, not from the old end (JP 2026-12-03) */
  function xBodyNow(k, d) { return k === 'none' || k === 'date' ? xBody(k, d) : { d: Date.now() + DURC[k] }; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-xm], [data-xadm], [data-xrq]'); if (!b) return;
    if (b.dataset.xm) { XM.k = b.dataset.xm; var box = b.closest('.t-xbox, .t-rq'); [].forEach.call(box.querySelectorAll('[data-xm]'), function (x) { x.setAttribute('aria-checked', String(x === b)); }); box.querySelector('.t-xmd').innerHTML = XM.k === 'date' ? '<input type="date" data-xmd min="' + new Date(Date.now() + 864e5).toISOString().slice(0, 10) + '">' : ''; if (box.classList.contains('t-xbox')) xWillDraw(box); return; }
    if (b.dataset.xadm) { var bx = b.closest('.t-xbox'), em = bx.dataset.xem; if (b.dataset.xadm === 'save' && XM.k === 'date' && !(xDate(XM.d) > Date.now())) { bx.querySelector('.t-err').textContent = L('Choose a date after today.', 'Velg en dato etter i dag.'); return; } b.disabled = true; xSet(S.tid, em, b.dataset.xadm === 'no' ? { no: 1 } : xBodyNow(XM.k, XM.d), function () { closeSheet(); draw(); }).then(function () { b.disabled = false; }); return; }
    /* Forespørsler: give what they asked, another length, or decline */
    var row = b.closest('.t-rq'), tid = row.dataset.tid, email = row.dataset.email, f = (RQ.teams.filter(function (t) { return t.id === tid; })[0] || { more: [] }).more.filter(function (x) { return x.email === email; })[0]; if (!f) return;
    var act = b.dataset.xrq, again = function () { if (S.setTab === 'req' && S.sheet) settingsSheet(); };
    if (act === 'other') { XM = { k: '1m', d: '' }; row.querySelector('.t-xother').innerHTML = '<div class="t-lbl">' + L('Give instead', 'Gi heller') + xPills('data-xm', '1m', ['24h', '1w', '1m', '3m', 'date']) + '<span class="t-xmd"></span></div><div class="t-btns"><button class="t-btn" type="button" data-xrq="give">' + L('Give this', 'Gi dette') + '</button></div>'; return; }
    if (act === 'give' && XM.k === 'date' && !(xDate(XM.d) > Date.now())) { toast(L('Choose a date after today.', 'Velg en dato etter i dag.')); return; }
    b.disabled = true;
    xSet(tid, email, act === 'no' ? { no: 1 } : act === 'yes' ? (f.ask === 'date' ? { d: f.d } : { ext: f.ask }) : xBody(XM.k, XM.d), again).then(function () { b.disabled = false; });
  });
  document.addEventListener('change', function (e) { if (e.target.matches && e.target.matches('[data-xmd]')) { XM.d = e.target.value; var bx = e.target.closest('.t-xbox'); if (bx) xWillDraw(bx); } });
  function xRqHtml(t) {
    return (t.more || []).map(function (x) {
      return '<div class="t-card acc t-rq t-xrq" data-tid="' + esc(t.id) + '" data-email="' + esc(x.email) + '"><h2>' + esc(L(x.name + ' asks for ' + xAskTxt(x), x.name + ' ber om ' + xAskTxt(x))) + '</h2><p class="t-small">' + esc(x.email) + ' · ' + esc(fmtTime(x.at)) + (x.until ? ' · ' + esc(x.until < Date.now() ? L('ran out ', 'gikk ut ') : L('ends ', 'går ut ')) + esc(xDay(x.until)) : '') + '</p>' +
        (x.ct ? '<p class="t-xnote" data-xnotefor="' + esc(t.id + '|' + x.email) + '">…</p>' : '') + '<div class="t-xother"></div>' +
        '<div class="t-btns"><button class="t-btn ghost" type="button" data-xrq="no">' + L('Decline', 'Avslå') + '</button><button class="t-btn ghost" type="button" data-xrq="other">' + L('Another length …', 'Annen lengde …') + '</button><button class="t-btn" type="button" data-xrq="yes">' + esc(x.ask === 'date' ? L('Give time until ' + xDay(x.d), 'Gi tid til ' + xDay(x.d)) : L('Give ' + xLbl(x.ask).toLowerCase() + ' more', 'Gi ' + xLbl(x.ask).toLowerCase() + ' til')) + '</button></div></div>';
    }).join('');
  }
  /* what they wrote is sealed with the team key: read here for the team you are in (another team's note shows when you open that team) */
  async function xNotes() {
    for (var i = 0; i < RQ.teams.length; i++) { var t = RQ.teams[i]; for (var j = 0; j < (t.more || []).length; j++) { var x = t.more[j], el = document.querySelector('[data-xnotefor="' + CSS.escape(t.id + '|' + x.email) + '"]'); if (!el) continue;
      var o = t.id === S.tid ? await unseal({ iv: x.iv, ct: x.ct }, 'more|' + x.email, x.e) : null; el.textContent = o && o.t ? '«' + o.t + '»' : L('(a message – open ' + tName(t.id) + ' to read it)', '(en melding – åpne ' + tName(t.id) + ' for å lese den)'); } }
  }
  function memberSheet(email) {
    var m = S.members.filter(function (x) { return x.email === email; })[0]; if (!m) return;
    openSheet('<h2>' + esc(m.name) + '</h2><p class="t-small">' + esc(m.email) + '</p><form class="t-form" data-form="role" data-email="' + esc(email) + '">' +
      '<label class="t-lbl">' + L('Role', 'Rolle') + '<select name="role">' + ROLES.map(function (r) { return '<option value="' + r + '"' + (m.role === r ? ' selected' : '') + '>' + roleName(r) + '</option>'; }).join('') + '</select></label>' +
      '<p class="t-small">' + L('Can read: sees everything. Can edit: also writes meetings and actions. Can approve: also approves documents. Admin: also invites and removes people.', 'Kan lese: ser alt. Kan redigere: skriver også møter og oppgaver. Kan godkjenne: godkjenner også dokumenter. Admin: inviterer og fjerner også folk.') + '</p>' +
      '<p class="t-err"></p><div class="t-btns"><button class="t-btn ghost" type="button" data-act="close">' + L('Cancel', 'Avbryt') + '</button><button class="t-btn" type="submit">' + L('Save', 'Lagre') + '</button></div>' +
      '</form>' + (m.role !== 'admin' ? xMemberBox(m) : '') + '<div class="t-xrm"><button class="t-btn danger sm" type="button" data-act="remove" data-email="' + esc(email) + '">' + L('Remove from the team', 'Fjern fra teamet') + '</button><p class="t-small">' + L('Removing takes away their access only – what they made stays in the team.', 'Å fjerne tar bare bort tilgangen deres – det de har laget, blir i teamet.') + '</p></div>');
  }
  async function onRole(f) {
    busy(f, true);
    try { await api('role', { method: 'POST', body: { email: f.dataset.email, role: f.role.value } }); closeSheet(); await loadMembers(); draw(); toast(L('Saved', 'Lagret')); }
    catch (e) { busy(f, false); setErr(e.status === 409 ? L('The team needs at least one admin, and the owner stays admin.', 'Teamet trenger minst én admin, og eieren forblir admin.') : failMsg(e)); }
  }
  async function removeMember(email, btn) {
    var m = S.members.filter(function (x) { return x.email === email; })[0]; if (!m) return;
    if (!(await sure(L('Remove ' + m.name + '? They lose access at once, and the team gets a new key.', 'Fjerne ' + m.name + '? De mister tilgangen med en gang, og teamet får en ny nøkkel.')))) return;
    btn.disabled = true;
    try {
      var next = S.me.team.epoch + 1, nk = await C.generateKey(AES, true, ['encrypt', 'decrypt']), keys = {};
      for (var i = 0; i < S.members.length; i++) if (S.members[i].email !== email) keys[S.members[i].email] = await wrapFor(S.members[i].pub, nk, next);
      await api('remove', { method: 'POST', body: { email: email, rotate: { epoch: next, keys: keys } } });
      await kset('tk:' + next, nk); S.keys[next] = nk; S.me = await api('me'); await loadKeys();
      closeSheet(); await loadMembers(); draw(); toast(L(m.name + ' was removed', m.name + ' ble fjernet'));
    } catch (e) { btn.disabled = false; setErr(e.status === 409 ? L('The owner cannot be removed, and the team needs an admin.', 'Eieren kan ikke fjernes, og teamet trenger en admin.') : failMsg(e)); }
  }

  /* Settings: three tabs – You, The team (admins), Account – one thing per row, so it is calm (JP 2026-11-23 "clean the settings") */
  /* the owner: how often the e-mail code is asked – one length for all of work.jplundberg.com (and the account's other logins),
     set in Cloudflare by the Worker (/api/cflogin) – JP 2026-11-25 22:01 */
  /* a Cloudflare length in words ("730h" → "30 days") – JP 2026-11-26: "Blandet (730h / 24h)" was technical */
  function hLen(v, nb) { var h = parseInt(v, 10) || 0; if (/m$/.test(v)) return nb ? h + ' min' : h + ' min'; if (h >= 24) { var d = Math.round(h / 24); return d === 1 ? (nb ? '1 dag' : '1 day') : d + (nb ? ' dager' : ' days'); } return h === 1 ? (nb ? '1 time' : '1 hour') : h + (nb ? ' timer' : ' hours'); }
  var ACCLEN = [['1h', '1 hour', '1 time'], ['8h', '8 hours', '8 timer'], ['24h', '1 day', '1 dag'], ['72h', '3 days', '3 dager'], ['168h', '1 week', '1 uke'], ['336h', '2 weeks', '2 uker'], ['720h', '30 days', '30 dager']];
  async function fillAccess() {
    var box = document.getElementById('accessBox'); if (!box) return;
    /* the last answer is shown at once and Cloudflare's own is put in when it comes (JP 2026-11-29: it took 1.5–2 s) – only the lengths are kept */
    var KEY = 'team.cflogin', old = null; try { old = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (old && old.app) accessDraw(box, old); else box.innerHTML = '<p class="t-h">' + L('E-mail login', 'E-postinnlogging') + '</p><div class="t-setrow"><span><b>' + L('Ask for the e-mail code again after', 'Be om e-postkoden igjen etter') + '</b><small>' + L('For everyone on work.jplundberg.com – all teams – and your own e-mail login to jplundberg.com.', 'For alle på work.jplundberg.com – alle team – og din egen e-postinnlogging på jplundberg.com.') + '</small></span><select disabled aria-busy="true"><option>' + L('Fetching …', 'Henter …') + '</option></select></div>';   /* the row is there at once, only the choice waits (live check 2026-12-01: a lone "Reading …" line, then the page jumped) */
    var r = null; try { r = await api('cflogin'); } catch (e) { r = { error: (e && e.message) || 'error' }; }
    box = document.getElementById('accessBox'); if (!box) return;
    if (r && r.app && !r.error) { try { localStorage.setItem(KEY, JSON.stringify({ app: r.app, org: r.org, pol: !!r.pol })); } catch (e) {} }
    if (old && old.app && (!r || r.error)) return;   /* no answer this time: the last one stays */
    if (old && r && old.app === r.app && old.org === r.org && !!old.pol === !!r.pol) return;   /* the same: nothing moves */
    var sel = box.querySelector('[data-acclen]'); if (sel && document.activeElement === sel) return;   /* never under your finger */
    accessDraw(box, r);
  }
  function accessDraw(box, r) {
    var head = '<p class="t-h">' + L('E-mail login', 'E-postinnlogging') + '</p>';
    if (r && r.set === false) { box.innerHTML = head + '<p class="t-small">' + L('Not set up yet: add the secrets CF_API_TOKEN and CF_ACCOUNT_ID to the Team Worker in Cloudflare (Settings → Variables and secrets).', 'Ikke satt opp ennå: legg til hemmelighetene CF_API_TOKEN og CF_ACCOUNT_ID på Team-workeren i Cloudflare (Settings → Variables and secrets).') + '</p>'; return; }
    if (!r || r.error) { box.innerHTML = head + '<p class="t-small t-err">' + esc(L('Cloudflare did not answer: ', 'Cloudflare svarte ikke: ') + ((r && r.error) || '')) + '</p>'; return; }
    var cur = r.app === r.org ? r.app : '';
    box.innerHTML = head + '<div class="t-setrow"><span><b>' + L('Ask for the e-mail code again after', 'Be om e-postkoden igjen etter') + '</b><small>' + L('For everyone on work.jplundberg.com – all teams – and your own e-mail login to jplundberg.com.', 'For alle på work.jplundberg.com – alle team – og din egen e-postinnlogging på jplundberg.com.') + (r.pol ? ' ' + L('A rule in Cloudflare has its own length and wins over this.', 'En regel i Cloudflare har sin egen lengde og går foran denne.') : '') + '</small></span>' +
      '<select data-acclen aria-label="' + esc(L('Ask for the e-mail code again after', 'Be om e-postkoden igjen etter')) + '">' + (cur ? '' : '<option value="" selected>' + esc(L('Not the same: Team ' + hLen(r.app, 0) + ', Cloudflare ' + hLen(r.org, 0) + ' – pick one', 'Ulikt: Team ' + hLen(r.app, 1) + ', Cloudflare ' + hLen(r.org, 1) + ' – velg én')) + '</option>') + ACCLEN.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + L(o[1], o[2]) + '</option>'; }).join('') + '</select></div>';
  }
  async function setAccess(d) {
    if (!d) return; toast(L('Saving in Cloudflare …', 'Lagrer i Cloudflare …')); try { localStorage.removeItem('team.cflogin'); } catch (e) {}
    try { var r = await api('cflogin', { method: 'PUT', body: { d: d } }); if (r && r.ok) { try { localStorage.setItem('team.cflogin', JSON.stringify({ app: d, org: r.org === false ? null : d, pol: true })); } catch (e2) {} } if (r && r.ok && r.org === false) toast(L('Saved for Team – Cloudflare kept its general login as it was', 'Lagret for Team – Cloudflare beholdt den generelle innloggingen som før')); else if (r && r.ok) toast(L('Saved – new logins follow it', 'Lagret – nye innlogginger følger den')); else throw new Error((r && r.error) || ''); }
    catch (e) { toast(L('Not saved: ', 'Ikke lagret: ') + ((e && e.message) || '')); }
    fillAccess();
  }
  function settingsSheet() {
    var ob = document.querySelector('.t-sheet-set .t-setbody'), keepTop = ob && S.setShown === S.setTab ? ob.scrollTop : 0; S.setShown = S.setTab;
    var adm = rank() >= 3, tabs = setTabs();
    var tab = tabs.some(function (x) { return x[0] === S.setTab; }) ? S.setTab : 'you', nOn = ((function () { try { return localStorage.getItem('team.notify') === '1'; } catch (e) { return false; } })());
    var body = /^(menu|drift|fo|vh|ut|doc)$/.test(tab) ? areaHtml(tab) : tab === 'req' ? rqBody() : tab === 'bin' ? binBody() : tab === 'bygg' ? bldTabHtml() : tab === 'you' ?
      '<div class="t-set2">' +
      '<label class="t-lbl">' + L('Appearance', 'Utseende') + '<select data-themepick>' + [['light', L('Light', 'Lys')], ['dark', L('Dark', 'Mørk')], ['auto', L('Like the device', 'Som enheten')]].map(function (o) { var cur = 'light'; try { cur = localStorage.getItem('team.theme') || 'light'; } catch (e) {} return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
      '<label class="t-lbl">' + L('Language', 'Språk') + '<select data-lang><option value="en"' + (nb ? '' : ' selected') + '>English</option><option value="nb"' + (nb ? ' selected' : '') + '>Norsk</option></select></label>' + '</div>' +
      (function () { var m = xMe(); if (!m) return ''; return '<div class="t-setrow t-xyou"><span><b>' + esc(L('Access until ' + xDay(m.until), 'Tilgang til ' + xDay(m.until))) + '</b><small>' + esc(m.ask ? L('You asked for ' + xAskTxt(m.ask) + ' – waiting for an admin', 'Du har bedt om ' + xAskTxt(m.ask) + ' – venter på en admin') : xWait(m) ? L('Declined – you can ask again ' + fmtTime(xWait(m)), 'Avslått – du kan spørre igjen ' + fmtTime(xWait(m))) : L(xLeft(m.until) + ' left', xLeft(m.until) + ' igjen')) + '</small></span>' + (m.ask || xWait(m) ? '' : '<button class="t-btn ghost sm" type="button" data-x="asksheet">' + L('Ask for more time', 'Be om mer tid') + '</button>') + '</div>'; })() +
      (function () { var all = menuItems(); if (all.length <= 5) return ''; var def = all.filter(function (t) { return t[4]; }).map(function (t) { return t[0]; }), pm = phMenu() || def;
        return '<div class="t-phm"><p class="t-h">' + L('The menu on a phone', 'Menyen på telefonen') + '</p><p class="t-small">' + L('Four fit at the bottom of the screen – choose which. The rest are under More. On this device.', 'Fire får plass nederst på skjermen – velg hvilke. Resten ligger under Mer. På denne enheten.') + '</p><div class="t-phmrow">' + all.map(function (t) { return '<button type="button" class="t-chipb" data-phm="' + t[0] + '" aria-pressed="' + (pm.indexOf(t[0]) >= 0) + '">' + ic(t[1]) + '<span>' + t[2] + '</span></button>'; }).join('') + '</div></div>'; })() +
      '<label class="t-switch"><span><b>' + L('Push when Team is closed', 'Push når Team er lukket') + '</b><small>' + L('Only that someone changed something in this team – never what was written. On this device.', 'Bare at noen endret noe i dette teamet – aldri hva som ble skrevet. På denne enheten.') + '</small></span><input type="checkbox" data-push' + (pushOn() ? ' checked' : '') + '></label>' +
      '<label class="t-switch t-inline"><span><b>' + L('Notifications while Team is open', 'Varsler mens Team er åpent') + '</b><small>' + L('On this device', 'På denne enheten') + '</small></span><input type="checkbox" data-act="notify"' + (nOn ? ' checked' : '') + '></label>'
      : tab === 'team' || tab === 'members' || tab === 'roles' ? teamTabHtml(tab)
      : (S.me.isOwner ? '<div id="accessBox" class="t-accbox"></div>' : '') + '<p class="t-small">' + L('Signed in as ', 'Logget inn som ') + esc(S.me.email) + ' · ' + roleName(S.me.member.role) + '</p>' +
        '<div class="t-btns t-setbtns"><button class="t-btn ghost sm" type="button" data-act="changePass">' + L('Change my passcode', 'Bytt koden min') + '</button><a class="t-btn ghost sm" href="/cdn-cgi/access/logout" data-act="signout">' + L('Sign out', 'Logg ut') + '</a><button class="t-btn ghost sm" type="button" data-act="forget">' + L('Forget Team on this device', 'Glem Team på denne enheten') + '</button></div>' +
      '<p class="t-small t-setfoot">' + L('What you write here is encrypted on your device before it is saved. The server only sees names, emails, roles and times.', 'Det du skriver her, krypteres på enheten din før det lagres. Serveren ser bare navn, e-post, roller og tidspunkter.') + '</p>';
    var tb = function (x) { return '<button type="button" role="tab" class="t-settab' + (x[0] === tab ? ' on' : '') + '" aria-selected="' + (x[0] === tab) + '" data-act="settab" data-settab="' + x[0] + '">' + x[1] + '</button>'; }, pp = tabs.filter(function (x) { return x[3] === 'p'; }), aa = tabs.filter(function (x) { return x[3] === 'a'; });
    if (S.setQ) body = setHits(S.setQ);
    openSheet('<h2>' + L('Settings', 'Innstillinger') + '</h2>' +
      '<div class="t-setw"><nav class="t-setnav"><label class="t-setq"><input type="search" data-setq autocomplete="off" aria-label="' + esc(L('Search in the settings', 'Søk i innstillingene')) + '" value="' + esc(S.setQ || '') + '" placeholder="' + esc(L('Search in the settings …', 'Søk i innstillingene …')) + '"></label>' +
      '<div class="t-settabs" role="tablist"><p class="t-setgrp">' + L('People and the team', 'Folk og teamet') + '</p>' + pp.map(tb).join('') + (aa.length ? '<p class="t-setgrp">' + L('The areas', 'Områdene') + '</p>' + aa.map(tb).join('') : '') + '</div></nav>' +
      '<div class="t-setbody">' + (S.setQ ? '' : '<p class="t-setttl">' + esc((tabs.filter(function (x) { return x[0] === tab; })[0] || [0, ''])[1]) + '</p>') + body + '</div></div>' +
      '<button class="t-btn wide" type="button" data-act="close">' + L('Done', 'Ferdig') + '</button>', 'set');
    var sb = document.querySelector('.t-sheet-set .t-setbody'); if (sb) sb.__h = /^(team|members|roles)$/.test(tab) ? body : '';
    if (keepTop && sb) sb.scrollTop = keepTop;
    if (tab === 'acct' && S.me.isOwner) fillAccess();
    if (tab === 'bin' && !BIN.busy && (!BIN.at || Date.now() - BIN.at > 15000)) binLoad().then(binShow);
    if (tab === 'req') { setTimeout(rqCodes, 0); if (!RQ.at || Date.now() - RQ.at > 15000) loadRq().then(function () { if ((S.sheet && S.sheet.querySelector && S.sheet.querySelector('.t-settabs')) && S.setTab === 'req') { var b = document.querySelector('.t-setbody'); if (b) { b.innerHTML = rqBody(); rqCodes(); } } }); }
    rqBadge();
    var onT = document.querySelector('.t-sheet-set .t-settab.on'); if (onT && onT.scrollIntoView) onT.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  /* the team's name (admins) and deleting a team (only the owner, the name typed again – it can't be undone) */
  function renameSheet() {
    openSheet('<h2>' + L('Rename the team', 'Gi teamet nytt navn') + '</h2><form class="t-form" data-form="rename"><label class="t-lbl">' + L('Team name', 'Navn på teamet') + '<input name="name" required maxlength="60" value="' + esc(S.me.team.name) + '"></label>' +
      '<p class="t-err"></p><div class="t-btns"><button class="t-btn ghost" type="button" data-act="close">' + L('Cancel', 'Avbryt') + '</button><button class="t-btn" type="submit">' + L('Save', 'Lagre') + '</button></div></form>');
  }
  async function onRename(f) {
    busy(f, true);
    try { await api('rename', { method: 'POST', body: { name: f.name.value.trim() } }); S.me = await api('me'); try { S.teams = (await api('teams')).teams || S.teams; } catch (x) {} closeSheet(); draw(); toast(L('Saved', 'Lagret')); }
    catch (e) { busy(f, false); setErr(failMsg(e)); }
  }
  function deleteSheet() {
    openSheet('<h2>' + L('Delete the team', 'Slett teamet') + '</h2><p>' + L('Everything in ', 'Alt i ') + '<b>' + esc(S.me.team.name) + '</b>' + L(' is deleted for everyone: meetings, actions, documents, members and the change log. This cannot be undone.', ' slettes for alle: møter, oppgaver, dokumenter, medlemmer og endringsloggen. Dette kan ikke angres.') + '</p>' +
      '<form class="t-form" data-form="delTeam"><label class="t-lbl">' + L('Type the team name to confirm', 'Skriv navnet på teamet for å bekrefte') + '<input name="name" required autocomplete="off"></label>' +
      '<p class="t-err"></p><div class="t-btns"><button class="t-btn ghost" type="button" data-act="close">' + L('Cancel', 'Avbryt') + '</button><button class="t-btn t-danger" type="submit">' + L('Delete for good', 'Slett for godt') + '</button></div></form>');
  }
  async function onDelTeam(f) {
    if (f.name.value.trim() !== S.me.team.name) return setErr(L('The name does not match.', 'Navnet stemmer ikke.'));
    if (!(await sure(L('Delete ' + S.me.team.name + ' for everyone? This cannot be undone.', 'Slette ' + S.me.team.name + ' for alle? Dette kan ikke angres.')))) return;
    busy(f, true);
    try { await api('teams/delete', { method: 'POST', body: { id: S.tid, confirm: f.name.value.trim() } }); await kclear().catch(function () {}); try { localStorage.removeItem('team.cur'); } catch (x) {} location.href = '/'; }
    catch (e) { busy(f, false); setErr(failMsg(e)); }
  }
  /* a backup of the whole team (JP 23:46): everything you can read, locked with a passcode you choose (PBKDF2 + AES-GCM),
     kept by you. Restoring brings back what is missing or deleted – it never overwrites what is there now. */
  function backupSheet() {
    openSheet('<h2>' + L('Backup of the team', 'Sikkerhetskopi av teamet') + '</h2><p class="t-small">' + L('A file with all meetings, actions and documents, locked with a passcode you choose. Keep the file and the passcode safe – nobody can open it without the passcode.', 'En fil med alle møter, oppgaver og dokumenter, låst med en kode du velger. Ta godt vare på filen og koden – ingen kan åpne den uten koden.') + '</p>' +
      '<form class="t-form" data-form="backup">' + passFields() + '<p class="t-err"></p><button class="t-btn wide" type="submit">' + L('Download the backup', 'Last ned sikkerhetskopien') + '</button></form>' +
      '<h2 style="margin-top:18px">' + L('Restore', 'Gjenopprett') + '</h2><form class="t-form" data-form="restore"><label class="t-lbl">' + L('Backup file', 'Sikkerhetskopi') + '<input name="file" type="file" accept=".teambackup,.json" required></label><label class="t-lbl">' + L('Its passcode', 'Koden til den') + '<input name="pass" type="password" autocomplete="off" required></label>' +
      '<p class="t-small">' + L('Brings back what is missing or deleted. Nothing that is there now is overwritten.', 'Henter tilbake det som mangler eller er slettet. Ingenting som finnes nå blir overskrevet.') + '</p><p class="t-err"></p><button class="t-btn ghost wide" type="submit">' + L('Restore', 'Gjenopprett') + '</button></form>' +
      '<button class="t-btn ghost wide" type="button" data-act="close">' + L('Close', 'Lukk') + '</button>');
  }
  async function onBackup(f) {
    var err = checkPass(f); if (err) return setErr(err);
    busy(f, true);
    try {
      var recs = []; for (var id in S.recs) { var r = S.recs[id]; if (r && !r.del && r.d) recs.push({ id: r.id, k: r.k, d: r.d, t: r.t, by: r.by }); }
      var salt = rnd(16), iv = rnd(12), key = await passKey(f.pass.value, salt);
      var ct = await C.encrypt({ name: 'AES-GCM', iv: iv }, key, TE.encode(JSON.stringify({ v: 1, team: S.me.team.name, at: Date.now(), recs: recs })));
      var out = JSON.stringify({ kind: 'team-backup', v: 1, team: S.me.team.name, at: Date.now(), n: recs.length, salt: b64(salt), iv: b64(iv), ct: b64(ct) });
      var nm = (S.me.team.name + ' ' + today()).replace(/[\\/:*?"<>|]+/g, '-') + '.teambackup', a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([out], { type: 'application/json' })); a.download = nm; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      busy(f, false); toast(L('Backup downloaded: ' + recs.length + ' items', 'Sikkerhetskopi lastet ned: ' + recs.length + ' elementer'));
    } catch (e) { busy(f, false); setErr(failMsg(e)); }
  }
  async function onRestore(f) {
    var file = f.file.files && f.file.files[0]; if (!file) return;
    busy(f, true);
    try {
      var j = JSON.parse(await file.text()); if (j.kind !== 'team-backup') throw new Error('kind');
      var data; try { var key = await passKey(f.pass.value, ub64(j.salt)); data = JSON.parse(TD.decode(await C.decrypt({ name: 'AES-GCM', iv: ub64(j.iv) }, key, ub64(j.ct)))); } catch (x) { busy(f, false); return setErr(L('Wrong passcode, or not a Team backup.', 'Feil kode, eller ikke en sikkerhetskopi fra Team.')); }
      var back = 0;
      for (var i = 0; i < data.recs.length; i++) { var r = data.recs[i], cur = S.recs[r.id]; if (cur && !cur.del) continue; if (await putRec(r.k, r.id, r.d)) back++; }
      busy(f, false); closeSheet(); await pull(false).catch(function () {}); draw(); S.docGen++; window.dispatchEvent(new Event('tools:change'));
      toast(back ? L(back + ' items brought back', back + ' elementer hentet tilbake') : L('Nothing was missing', 'Ingenting manglet'));
    } catch (e) { busy(f, false); setErr(L('That file could not be read.', 'Den filen kunne ikke leses.')); }
  }
  function passSheet() {
    openSheet('<h2>' + L('Change my passcode', 'Bytt koden min') + '</h2><form class="t-form" data-form="pass"><label class="t-lbl">' + L('Current passcode', 'Nåværende kode') + '<input name="old" type="password" autocomplete="current-password" required></label>' + passFields() +
      '<p class="t-err"></p><div class="t-btns"><button class="t-btn ghost" type="button" data-act="close">' + L('Cancel', 'Avbryt') + '</button><button class="t-btn" type="submit">' + L('Save', 'Lagre') + '</button></div></form>');
  }
  async function onPass(f) {
    var err = checkPass(f); if (err) return setErr(err);
    busy(f, true);
    try { var k = await openPriv(S.me.member.priv, f.old.value, true); var blob = await sealPriv(k, f.pass.value); await api('priv', { method: 'POST', body: { priv: blob } }); S.me.member.priv = blob; closeSheet(); toast(L('Passcode changed', 'Koden er byttet')); }
    catch (e) { busy(f, false); setErr(e && e.status ? failMsg(e) : L('Wrong passcode.', 'Feil kode.')); }
  }

  /* ---------- Documents: the same Document control and Document requirements as /cmd (copied to /dc/ by _team/build.py),
     running on Team's encrypted storage. A project is one record (dcp) plus one record per line (dcl), so two people can work
     on the same project at once; each line is saved on its own (the newest change of a line wins). ---------- */
  var DK = { dcp: 1, dcl: 1, dct: 1, dcr: 1 };
  S.dtab = 'doc'; S.docBase = {}; S.docGen = 0;
  function viewDocs() {
    if (/^#d[rc]=/.test(location.hash)) S.dtab = 'doc'; else if (/^#files/.test(location.hash)) S.dtab = 'files';
    var DT = dtabsOn(); if (DT.length && !DT.some(function (t) { return t[0] === S.dtab; })) S.dtab = DT[0][0];
    var out = '<div class="t-dhead">' + head(L('Documentation', 'Dokumentasjon'), L('Documentation for each project – requirements, document plan, delivery, comparison and final check.', 'Dokumentasjon per prosjekt – krav, dokumentplan, levering, sammenligning og sluttkontroll.'));
    out += '<div class="t-pick t-noprint" role="group">' + DT.map(function (t) { return [t[0], L(t[1], t[2])]; }).map(function (o) { return '<label><input type="radio" name="dtab" data-dtab="' + o[0] + '"' + (S.dtab === o[0] ? ' checked' : '') + '>' + o[1] + '</label>'; }).join('') + '</div><p></p>';
    /* Import from /cmd lives in Settings → Backup, for the owner only (review 19) */
    out += '</div>';
    out += '<div class="dc-host"><section class="card kit-card kit-wide dc-card" id="wkDocCtl"' + (S.dtab === 'doc' ? '' : ' hidden') + '><p class="t-empty">' + L('Loading …', 'Laster …') + '</p></section>' +
      '<section class="card kit-card kit-wide dc-card dc-gone" id="wkDocReq"' + (S.dtab === 'doc' ? '' : ' hidden') + '></section></div>' +
      '<section id="tFiles"' + (S.dtab === 'files' ? '' : ' hidden') + '>' + filesHtml() + '</section>';
    return out;
  }
  /* Team's own files carry this release's BUILD, so a new release never runs with yesterday's Documentation from a cache (2026-11-29: the first load after a release showed the old file card) */
  function vOf(src) { return /^\/dc\//.test(src) && src.indexOf('?') < 0 ? src + '?v=' + BUILD : src; }
  function loadJs(src) { src = vOf(src); return new Promise(function (res, rej) { var sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); }); }
  function loadCss(href) { href = vOf(href); if (document.querySelector('link[href="' + href + '"]')) return; var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); }
  var docsP = null;
  function docsReady() {
    if (!docsP) {
      loadCss('/dc/bi/bi.css'); loadCss('/dc/dc.css');
      window.PAGED_PDF_VENDOR = '/dc/vendor/';
      window.I18N = { lang: nb ? 'nb' : 'en', k: function (key, en, o) { var t = (nb && window.DC_NB && window.DC_NB[key]) || en; if (o) t = t.replace(/\{(\w+)\}/g, function (m, x) { return o[x] != null ? o[x] : m; }); return t; }, apply: function () {} };
      window.Quick = { toast: function (h, undo) { var tx = String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); if (typeof undo === 'function') undoToast(tx, undo); else toast(tx); } };   /* Documentation's Undo reaches Team's toast (it was dropped before 2026-11-25) */
      window.PageTabs = { show: function () { S.dtab = 'doc'; showDtab(); } };
      window.DocHost = { bldField: dcBldField, Fe: DFe, LP: { nsName: nsName, ownMap: teamNs },
        /* NS code names for the whole team (JP 2026-11-17 09:37): one encrypted settings record (cfgnsnames), written by admins */
        /* own codes in file naming (JP 2026-11-25): the team template (cfgncodes, the "codes" action – admin by default) and each person's own list (a 'mine' record only they write) */
        codes: { t: function () { var r = S.recs.cfgncodes; return r && !r.del && r.d && r.d.c && typeof r.d.c === 'object' ? r.d.c : {}; }, mig: function () { var r = S.recs.cfgncodes; return !!(r && !r.del && r.d && r.d.mig); },
          m: function () { var r = S.recs[mineId()]; return r && !r.del && r.d && r.d.c && typeof r.d.c === 'object' ? r.d.c : {}; }, can: function () { return canDo('codes'); }, mineOk: function () { return rank() >= 0; },
          save: function (which, map) { return which === 't' ? putRec('cfg', 'cfgncodes', { c: map, mig: 1 }) : putRec('mine', mineId(), { c: map }); } },
        /* the file suggestions that learn (JP 2026-11-25): your own votes (only you and admins get them), the team's finished rules (no counts) */
        learn: { mine: function () { var r = S.recs[lrnId()]; return r && !r.del && r.d ? r.d.o || null : null; }, saveMine: function (o) { return putRec('lrn', lrnId(), { o: o }); },
          rules: function () { var r = S.recs.cfglearn; return r && !r.del && r.d && r.d.r ? r.d.r : {}; }, saveRules: function (r) { return canDo('codes') ? putRec('cfg', 'cfglearn', { r: r }) : Promise.resolve(false); },
          all: function () { var out = []; Object.keys(S.recs).forEach(function (id) { var r = S.recs[id]; if (r && !r.del && r.k === 'lrn' && r.d && r.d.o) out.push({ o: r.d.o, me: r.by === S.me.email }); }); return out; } },
        nsShared: true, nsCan: function () { return rank() >= 3; }, nsSave: function (m) { var d = m ? { m: Object.assign({}, teamNs(), m) } : { m: {} }; for (var nk in d.m) if (d.m[nk] == null || d.m[nk] === '') delete d.m[nk];   /* null or empty removes a code */ return putRec('cfg', 'cfgnsnames', d, L('NS code names', 'NS-kodenavn')).then(function (ok) { if (ok !== false && Object.keys(d.m).length) myNsPut(d.m); draw(); return ok; }); }, nsMine: function () { myNsLoad(); return S.myNs && Object.keys(S.myNs).length ? S.myNs : null; }, profile: function () { return { name: S.me.member.name, employer: S.me.team.name }; }, team: true, store: DStore, rank: function () { return rank(); }, can: function (a, raw, own) { return canDo(a, raw, Array.isArray(own) ? own.map(function (x) { return x && x.length === 2 ? drid('p', x[0], x[1]) : ''; }) : null); }, flowOn: function () { return flowCfgOn(); },
        uplinks: function (pid) { return links().filter(function (r) { return r.d && r.d.pid === pid && !r.d.off && r.d.exp > Date.now(); }).map(function (r) { return { id: r.id, exp: new Date(r.d.exp).toISOString().slice(0, 10) }; }); },
        uplinkOff: function (id) { upOff(id); },
        linkFiles: function (pid) { var L0 = list('upl').filter(function (r) { return r.d && r.d.pid === pid && r.d.key; }); return L0.reduce(function (pr, r) { return pr.then(function (acc) { return linkFiles(r).then(function (fs) { return acc.concat(fs); }, function () { return acc; }); }); }, Promise.resolve([])); },
        upDone: function (lid, fids) { return upDone(lid, fids); },
        linksOff: function (pid) { return linksOff(pid); },
        /* a project's delivered files, shared with the team (JP 2026-11-24): sent up encrypted, fetched on another device, removed with the file */
        fup: function (blob, raw) { var g = gOfRaw(raw || ''); if ((rank() < 1 && !(g && ROLES.indexOf(roleIn(g)) >= 1)) || !blob || blob.size > FMAX) return Promise.resolve(null); return sendChunks(blob, g).catch(function () { return null; }); },
        fget: function (tf, name, type) { return getFile({ fid: tf.fid, n: tf.n, e: tf.e, name: name, type: type }); },
        fdel: function (tf) { if (rank() < 1 || !tf || !tf.fid) return Promise.resolve(); return api('fdel', { method: 'POST', body: { fid: tf.fid, n: tf.n } }).catch(function () {}); },
        uplink: function (pid) { if (rank() < 1) return; S.fproj = pid; uplinkSheet(); } };   /* Filer → "Entreprenøren har dem": the upload-link sheet with this project chosen */
      docsP = loadJs('/dc/ns.js').then(function () { return loadJs('/dc/words.js'); }).then(function () { return loadJs('/dc/paged-pdf.js'); }).then(function () {
        window.FdvPdf = { html: function (h, f, n, o) { var de = document.documentElement; de.__pdf = 1; de.style.zoom = '1'; var back = function (x) { de.__pdf = 0; de.style.zoom = ''; if (window.__teamFit) window.__teamFit(); return x; }; return Promise.resolve().then(function () { return window.PagedPdf.html(h, f, n, o); }).then(back, function (e) { back(); throw e; }); }, share: function (f) { return window.PagedPdf.share(f); } };   /* the PDF is laid out at its real size, never through the PC zoom */
        return loadJs('/dc/doc-control.js');
      }).catch(function (e) { docsP = null; toast(L('Could not load Documents. Try again.', 'Klarte ikke å laste Dokumenter. Prøv igjen.')); throw e; });
    }
    docsP.then(function () { window.dispatchEvent(new Event('tools:change')); }, function () {});
  }
  function showDtab() {
    var a = document.getElementById('wkDocCtl'), b = document.getElementById('wkDocReq'), c = document.getElementById('tInsp'), d = document.getElementById('tFiles'); if (a) a.hidden = S.dtab !== 'doc'; if (b) b.hidden = S.dtab !== 'doc'; if (c) c.hidden = S.dtab !== 'insp'; if (d) { d.hidden = S.dtab !== 'files'; if (!d.hidden) loadUploads(); }
    [].forEach.call(document.querySelectorAll('[data-dtab]'), function (x) { x.checked = x.dataset.dtab === S.dtab; });
    /* Prosjekter ⇄ Opplastinger: the tab that comes slides in a little from the side it lies on (2026-12-08) – never over an open popup */
    var was = S.dtabShown; S.dtabShown = S.dtab; if (!was || was === S.dtab) return;
    var to = S.dtab === 'doc' ? a : S.dtab === 'files' ? d : c, ord = dtabsOn().map(function (t) { return t[0]; }), dx = ord.indexOf(S.dtab) > ord.indexOf(was) ? 16 : -16;
    if (to && !to.hidden && !MO.lite() && !to.querySelector('.dcn-ov, .dx-tov, .t-sheetbg, .t-edov, .fdz-ov')) MO.run(to, [{ opacity: 0, transform: 'translateX(' + dx + 'px)' }, { opacity: 1, transform: 'none' }], { d: 320, dir: 'in' });
  }
  var NSM = null;
  function teamNs() { var r = S.recs.cfgnsnames; return r && !r.del && r.d && r.d.m && typeof r.d.m === 'object' ? r.d.m : {}; }
  /* the code names to show everywhere (#17): the team's own imported list – Befaring, LCC, Drift and the naming read the same one */
  function nsNames3() { var m = teamNs(), n = 0; for (var c in m) if (/^\d{3}$/.test(c)) n++; if (n < 50) return null; return m; }
  window.__teamNs = nsNames3;
  function nsName(code) {
    var tn = teamNs()[String(code || '')]; if (tn) return tn;
    if (!NSM) { NSM = {}; (window.NS3451 || []).forEach(function (q) { NSM[q[0]] = q; }); }
    code = String(code || ''); var q = NSM[code] || NSM[code.slice(0, 2)] || NSM[code.slice(0, 1)]; return q ? (nb ? q[2] : q[1]) : '';
  }
  /* a stable record id for a project, line, type or the checklist */
  function fnv(str) { var h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0x5bd1e995; for (var i = 0; i < str.length; i++) { var c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 ^ c, 2246822519) >>> 0; } return ('0000000' + h1.toString(16)).slice(-8) + ('0000000' + h2.toString(16)).slice(-8); }
  function drid(kind, a, b, c) { return kind + fnv([kind, a, b, c].join('|')); }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  /* what Document control sees as its "tools": built fresh from the records each time */
  function docState(base) {
    var t = { dctl: [], dckrav: [], dctypes: [] }, heads = [], lines = {};
    for (var id in S.recs) {
      var r = S.recs[id]; if (!DK[r.k] || r.del || !r.d) continue;
      if (base) base[id] = 1;
      if (r.k === 'dcp' && r.d.p) heads.push(r.d);
      else if (r.k === 'dcl' && r.d.l) (lines[r.d.key + '|' + r.d.pid] = lines[r.d.key + '|' + r.d.pid] || []).push(r.d);
      else if (r.k === 'dct' && r.d.t) t.dctypes.push(clone(r.d.t));
      else if (r.k === 'dcr' && r.d.r) { if (r.d.id) (t.dcreqs = t.dcreqs || []).push(Object.assign(clone(r.d.r), { id: r.d.id })); else t.dcreq = clone(r.d.r); }   /* other clients' checklists carry an id */
    }
    heads.forEach(function (h) {
      if (h.key !== 'dctl' && h.key !== 'dckrav') return;
      var p = clone(h.p); p.lines = (lines[h.key + '|' + p.id] || []).sort(function (a, b) { return a.o - b.o; }).map(function (x) { return clone(x.l); });
      t[h.key].push(p);
    });
    return t;
  }
  /* the plan file and Excel edits as shared records (kind dcf = a file, dce = edits), so the whole team has the same coloured plan */
  function b64Of(buf) { var u = new Uint8Array(buf), s = ''; for (var i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
  var DStore = {
    get: function (key) {
      var r = S.recs[drid('f', key)]; if (!r || r.del || !r.d) return Promise.resolve(null);
      if (r.d.b64 != null) { var b = atob(r.d.b64), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return Promise.resolve(new Blob([u], { type: r.d.type || '' })); }
      return Promise.resolve(clone(r.d.o));
    },
    put: function (key, val) {
      var id = drid('f', key);
      if (val && typeof val.arrayBuffer === 'function') return val.arrayBuffer().then(function (buf) {
        if (buf.byteLength > 600000) return false;   /* bigger plans stay on the device that imported them */
        return putRec('dcf', id, { key: key, name: val.name || '', type: val.type || '', b64: b64Of(buf) });
      });
      clearTimeout(DStore.t[key]); return new Promise(function (ok) { DStore.t[key] = setTimeout(function () { putRec('dce', id, { key: key, o: val || {} }).then(ok); }, 1500); });   /* typing in the editor: saved once it pauses */
    },
    del: function (key) { var id = drid('f', key); return S.recs[id] && !S.recs[id].del ? delRec(id) : Promise.resolve(true); },
    t: {}
  };
  var DFe = {
    tools: function () { S.docBase = {}; return docState(S.docBase); },
    list: function (k) { var t = docRO(); return Array.isArray(t[k]) ? t[k] : []; },   /* read-only callers: cached until a document record changes */
    saveTools: function (t) { saveDocs(t, S.docBase, true); hereLater(); }
  };
  /* "Continue where you left off" (JP 2026-11-29 15:46): after you change something in a project, the place – project, step, the naming box
     and the file card – is kept in your own 'here' record (sealed, only yours) a few seconds later; Oversikt offers it on every device */
  var HERE_T = 0;
  function devId() { try { var d = localStorage.getItem('team.dev'); if (!d) { d = Math.random().toString(36).slice(2, 10); localStorage.setItem('team.dev', d); } return d; } catch (e) { return ''; } }
  var HERE0 = null, HERE_EDIT = 0;
  /* only your own edits count (live audit 2026-11-29: opening the naming box saved its suggestions and made the card) – a real tap, choice,
     typing or drop in Documentation, not one that only opens, closes, moves or looks */
  var HERE_NAV = '[data-dctab],[data-dcfreshopen],[data-dcnexp],[data-dcnfgo],[data-dcnfx],[data-dcview],[data-dcff],[data-dcback],[data-dcopen],[data-dcstep],[data-dcaddm],[data-dcprojinfo],[data-dcsel],[data-dcfreshlater],[data-dcppx],[data-act]';
  ['click', 'change', 'input', 'drop', 'submit'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var t = e.target; if (!e.isTrusted || !t || !t.closest || !t.closest('#wkDocCtl, #wkDocReq, #dcPopHold, .dcn-fpop, .dcn-ov, .dx-tov')) return;
      if (ev === 'click' && (t.closest(HERE_NAV) || !t.closest('button, a, label, [role=button]') || t.closest('.fdz-ov'))) return;   /* the viewer only looks */
      if (t.matches && t.matches('[data-dcpq], input[type=search]')) return;
      HERE_EDIT = Date.now();
    }, true);
  });
  function hereLater() { if (Date.now() - HERE_EDIT > 6000) return; var p0 = window.__dcPlace && window.__dcPlace(); if (p0 && (p0.ff || !HERE0 || HERE0.p !== p0.p)) HERE0 = p0; clearTimeout(HERE_T); HERE_T = setTimeout(hereSave, 2500); }
  function hereSave() {
    var pl = window.__dcPlace && window.__dcPlace(), p0 = HERE0; HERE0 = null;
    if (pl && !pl.ff && p0 && p0.ff && p0.p === pl.p && p0.tab === pl.tab) pl = p0;   /* the naming box was closed meanwhile: still the file you were on */
    if (!pl || !pl.p || !S.me || !S.me.email) return;
    var o = { p: pl.p, tab: pl.tab || '', ff: pl.ff || '', f: pl.f || '', i: pl.i || 0, n: pl.n || 0, left: pl.left == null ? -1 : pl.left, t: Date.now(), dev: devId() };
    var cur = S.recs[hereId()], c = cur && !cur.del && cur.d;
    if (c && !c.x && c.p === o.p && c.tab === o.tab && c.ff === o.ff && c.f === o.f && c.left === o.left && c.dev === o.dev && o.t - c.t < 60000) return;   /* nothing new: no write */
    putRec('here', hereId(), o, undefined, undefined, true);
  }
  function hereRec() { var r = S.recs[hereId()]; return r && !r.del && r.d && r.d.p ? r.d : null; }
  var STEPN = { krav: ['Requirements', 'Krav'], plan: ['Document plan', 'Dokumentplan'], lev: ['Delivery', 'Levering'], cmp: ['Comparison', 'Sammenligning'], end: ['Final check', 'Sluttkontroll'], report: ['Final check', 'Sluttkontroll'] };
  function hereCard() {
    var h = hereRec(); if (!h || h.x) return '';
    var p = (docRO().dctl || []).filter(function (q) { return q.id === h.p; })[0]; if (!p) return '';   /* the project is gone, or you no longer have it */
    if (h.ff && h.left === 0) return '';   /* nothing left to name there */
    if (Date.now() - (h.t || 0) > 21 * 864e5) return '';   /* three weeks: no longer where you were */
    var st = STEPN[h.tab] ? L(STEPN[h.tab][0], STEPN[h.tab][1]) : '', bits = [st];
    if (h.ff) bits.push(L('Give names', 'Gi navn'));
    if (h.ff && h.n) bits.push(L('file ' + Math.max(1, Math.min(h.i || 1, h.n)) + ' of ' + h.n, 'fil ' + Math.max(1, Math.min(h.i || 1, h.n)) + ' av ' + h.n));
    var left = h.ff && h.left > 0 ? '<b class="t-num">' + esc(L(h.left + ' left', h.left + ' igjen')) + '</b>' : '';
    var m = Math.round((Date.now() - h.t) / 60000), when = m < 2 ? L('Just now', 'Akkurat nå') : m < 60 ? L(m + ' min ago', 'For ' + m + ' min siden') : m < 60 * 24 ? L(Math.round(m / 60) + ' h ago', 'For ' + Math.round(m / 60) + ' t siden') : ago(h.t);
    var where = h.dev && h.dev !== devId() ? L(', on another device', ', på en annen enhet') : L(', on this device', ', på denne enheten');
    return '<div class="t-card acc t-here"><button class="t-btn ghost sm t-herex" type="button" data-act="hereHide" aria-label="' + esc(L('Hide', 'Skjul')) + '">' + ic('x') + '</button>' +
      '<p class="t-h"><span>' + L('Continue where you left off', 'Fortsett der du slapp') + '</span></p><h2>' + esc(p.name) + '</h2>' +
      '<p class="t-herel">' + esc(bits.filter(Boolean).join(' · ')) + (left ? ' · ' + left : '') + '</p><p class="t-small">' + esc(when + where) + '</p>' +
      '<button class="t-btn" type="button" data-act="hereGo">' + L('Continue', 'Fortsett') + '</button></div>';
  }
  function hereGo() {
    var h = hereRec(); if (!h) return;
    window.__dcResume = { p: h.p, tab: h.tab, ff: h.ff, f: h.f };   /* doc-control opens the step, the naming box and the file (the next unfinished one if that one is done) */
    S.dtab = 'doc'; location.hash = '#dc=' + h.p;
  }
  function wanted(t) {
    var want = {};
    ['dctl', 'dckrav'].forEach(function (key) {
      (t[key] || []).forEach(function (p) {
        if (!p || !p.id) return;
        var h = clone(p), ls = h.lines || []; delete h.lines;
        var g = gOfRaw(key === 'dctl' && p.krav ? p.krav : p.id);   /* the project's group id: requirements and their control project are one (access) */
        want[drid('p', key, p.id)] = { k: 'dcp', d: { key: key, p: h }, g: g };
        ls.forEach(function (l, i) { if (l && l.id) want[drid('l', key, p.id, l.id)] = { k: 'dcl', d: { key: key, pid: p.id, l: l, o: i }, g: g }; });
      });
    });
    (t.dctypes || []).forEach(function (ty) { if (ty && ty.id) want[drid('t', ty.id)] = { k: 'dct', d: { t: ty } }; });
    if (t.dcreq) want[drid('r', 'checklist')] = { k: 'dcr', d: { r: t.dcreq } };
    (t.dcreqs || []).forEach(function (r) { if (r && r.id) want[drid('r', 'checklist', r.id)] = { k: 'dcr', d: { r: r, id: r.id } }; });
    return want;
  }
  /* save what changed: new and changed records, and deletes only of what was there when Document control read it */
  async function saveDocs(t, base, first) {
    if (rank() < 1 && !ownProjectRole()) { toast(L('Your role can only read.', 'Rollen din kan bare lese.')); window.dispatchEvent(new Event('tools:change')); return; }
    var want = wanted(t), ops = [], names = {}, blocked = 0;
    for (var id in want) {
      var cur = S.recs[id], w = want[id];
      if (cur && !cur.del && cur.d && JSON.stringify(cur.d) === JSON.stringify(w.d)) continue;
      /* approving a document is for Can approve and Admin */
      if (w.k === 'dcl' && w.d.l.st === 'ok' && ROLES.indexOf(roleIn(w.g)) < ROLES.indexOf(accMin('approve')) && !(cur && cur.d && cur.d.l && cur.d.l.st === 'ok')) { if (cur && cur.d) w.d.l.st = cur.d.l.st; else w.d.l.st = 'recv'; blocked++; if (cur && cur.d && JSON.stringify(cur.d) === JSON.stringify(w.d)) continue; }
      ops.push({ id: id, k: w.k, d: w.d, g: w.g });
      var pn = w.k === 'dcp' ? w.d.p.name : w.k === 'dcl' ? (want[drid('p', w.d.key, w.d.pid)] || { d: { p: {} } }).d.p.name : ''; if (pn) names[pn] = 1;
    }
    for (var rid2 in base) if (!want[rid2] && S.recs[rid2] && !S.recs[rid2].del) { var dr = S.recs[rid2], dpid = dr.k === 'dcl' && dr.d && dr.d.key ? drid('p', dr.d.key, dr.d.pid) : '';   /* a line that goes with its whole project follows it into the papirkurv */
      ops.push(Object.assign({ id: rid2, k: dr.k, del: true }, dpid && !want[dpid] ? { bn: dpid } : {})); }
    if (blocked) toast(L('Only people who can approve can mark a document Approved.', 'Bare de som kan godkjenne, kan merke et dokument Godkjent.'));
    if (!ops.length) { if (blocked) window.dispatchEvent(new Event('tools:change')); return; }
    /* show it at once; the server's answer follows */
    S.docGen++;
    S.pend = S.pend || {}; ops.forEach(function (o) { S.pend[o.id] = (S.pend[o.id] || 0) + 1; });
    LIX = null; ops.forEach(function (o) { var cur = S.recs[o.id]; if (o.del) { if (cur) cur.del = 1; } else S.recs[o.id] = Object.assign({}, cur || { id: o.id, k: o.k, v: 0 }, { d: o.d, del: 0, locked: false });
    setTimeout(function () { autoDone().catch(function () {}); }, 1500);   /* a document approved here closes the actions that wait for it */ });
    window.dispatchEvent(new Event('tools:change'));
    /* the page shows the change at once; the sending waits for the save before it (JP 2026-11-29 "look into it"): many files at once made saves
       run side by side with the same record versions, the server turned the later ones down and Team said changes were lost */
    var job = function () { return sendDocs(ops, names, t, base, first); };
    if (first === false) return job();
    return (SDQ = SDQ.then(job, job));
  }
  var SDQ = Promise.resolve();
  async function sendDocs(ops, names, t, base, first) {
    try { return await sendDocs0(ops, names, t, base, first); } finally { unpend(ops); }
  }
  function unpend(ops) { if (ops.__unp) return; ops.__unp = 1; ops.forEach(function (o) { if (S.pend && S.pend[o.id] > 0) S.pend[o.id]--; }); }
  async function sendDocs0(ops, names, t, base, first) {
    var e = S.me.team.epoch, failed = 0;
    var sum = Object.keys(names).length ? Object.assign({ e: e }, await seal({ t: L('Documents: ', 'Dokumenter: ') + Object.keys(names).join(', ').slice(0, 160) }, 'log', e)) : undefined;
    for (var i = 0; i < ops.length; i += 400) {
      var part = ops.slice(i, i + 400), recs = [];
      for (var j = 0; j < part.length; j++) {
        var o = part[j], v = S.recs[o.id] ? S.recs[o.id].v || 0 : 0;
        if (o.del) BIN.at = 0;
        if (o.del) recs.push(Object.assign({ id: o.id, k: o.k, del: true, v: v }, o.bn ? { bn: o.bn } : {}));
        else { var sl = await seal(o.d, o.id + '|' + o.k + '|' + e, e), rc = { id: o.id, k: o.k, e: e, iv: sl.iv, ct: sl.ct, v: v }; if (o.g && !(S.raw[o.id] && S.raw[o.id].g)) rc.g = o.g; recs.push(rc); }
      }
      try {
        var res = await api('batch', { method: 'PUT', body: { recs: recs, s: i ? undefined : sum } });
        res.results.forEach(function (x) { var r = S.recs[x.id]; if (x.error) { failed++; return; } if (r) { r.v = x.v; r.t = x.t; r.by = S.me.email; r.e = e; } var r0 = recs.filter(function (q) { return q.id === x.id; })[0]; if (r0) S.raw[x.id] = r0.del ? Object.assign({}, S.raw[x.id] || { id: x.id, k: r0.k }, { del: 1, v: x.v }) : { id: x.id, k: r0.k, e: r0.e, iv: r0.iv, ct: r0.ct, v: x.v, t: x.t, by: S.me.email, seq: x.seq, cb: (S.raw[x.id] || {}).cb || (x.v === 1 ? S.me.email : undefined) }; }); saveCache();
      } catch (err) {
        if (err.offline) { recs.forEach(function (r0) { enqueue(Object.assign({}, r0, { s: undefined })); }); continue; }   /* no signal: each change waits */
        toast(failMsg(err)); failed += part.length; if (err.status === 403) break;
      }
    }
    unpend(ops);   /* sent (or refused): the server's copy counts again – a refused save must see the other person's change */
    if (failed) {
      /* someone changed the same line meanwhile: take theirs, then put my changes on top once */
      await pull(false).catch(function () {});
      if (first) return saveDocs(t, base, false);
      toast(L('Some changes could not be saved – the newest version is shown.', 'Noen endringer kunne ikke lagres – den nyeste versjonen vises.'));
      window.dispatchEvent(new Event('tools:change'));
    }
  }
  /* a project sent from /cmd (Document control → Send to Team) */
  /* building inspections shared from /cmd (JP 23:46): the report (without photos) as one record; the team adds notes */
  function cleanHtml(h) {
    var d = new DOMParser().parseFromString('<div>' + String(h).slice(0, 600000) + '</div>', 'text/html'), root = d.body.firstChild;
    [].forEach.call(root.querySelectorAll('script,iframe,object,embed,link,meta,style,form,input,button,textarea,select,base'), function (x) { x.remove(); });
    [].forEach.call(root.querySelectorAll('*'), function (x) { [].slice.call(x.attributes).forEach(function (a) { if (/^on/i.test(a.name) || (/^(href|src|xlink:href|action)$/i.test(a.name) && /^\s*(javascript|data:text)/i.test(a.value))) x.removeAttribute(a.name); }); });
    return root.innerHTML;
  }
  async function importInsp(j) {
    var id = 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var d = { name: String(j.r.name || L('Inspection', 'Befaring')).slice(0, 120), no: String(j.r.no || '').slice(0, 40), date: String(j.r.date || '').slice(0, 10), address: String(j.r.address || '').slice(0, 160), html: cleanHtml(j.html), notes: [] };
    if (await putRec('insp', id, d, L('Inspection: ', 'Befaring: ') + d.name)) { toast(L('Imported: ', 'Importert: ') + d.name); location.hash = '#in=' + id; }
  }
  function inspections() { return list('insp').filter(function (r) { return r.d.v !== 2; }).sort(function (a, b) { return (b.d.date || '').localeCompare(a.d.date || ''); }); }
  /* Befaring in Team (JP 2026-11-30): the tool itself is insp.js, loaded the first time Befaringer or a befaring is shown; the reports sent
     from /cmd before (read-only, with the team's notes) stay in the same list */
  function inspOld() { return inspections().map(function (r) { return '<li><a class="t-row" href="#in=' + r.id + '"><span class="grow"><span>' + esc(r.d.name) + '</span><small>' + esc([r.d.no, r.d.date ? fmtDate(r.d.date) : '', r.d.address, L('Report from /cmd', 'Rapport fra /cmd'), (r.d.notes || []).length ? L((r.d.notes.length) + ' notes', (r.d.notes.length) + ' notater') : ''].filter(Boolean).join(' · ')) + '</small></span></a></li>'; }).join(''); }

  /* ---------- Settings → Bygg: the team's building register (JP 2026-12-03 10:45–10:56). LCC, Befaringer and Documentation pick from it;
     deleting an LCC, a befaring or a project never deletes a building – only an admin does it here, and old befaringer keep the name and number.
     Admins only until an admin opens LCC (the switch at the top; the Worker enforces it). ---------- */
  var BG = { add: false, ed: '', q: '', st: 'all', open: {} };
  function bldUse(d) { var b = String(d.bid || ''); if (!b) return { i: 0, p: 0 }; return { i: list('insp').filter(function (r) { return r.d.v === 2 && String(r.d.bid || '') === b; }).length, p: bldProjects(b).length }; }
  function pHasB(p, b) { return String(p.bid || '') === b || String(p.bx || '').split(/\s*,\s*/).indexOf(b) >= 0; }   /* a project for several buildings keeps the others in bx (JP 2026-12-03) */
  function bldCands() { var have = {}; list('bld').forEach(function (r) { if (r.d.bid) have[String(r.d.bid)] = 1; }); var out = {};
    list('insp').filter(function (r) { return r.d.v === 2 && r.d.bid; }).forEach(function (r) { var k = String(r.d.bid); if (!have[k] && !out[k]) out[k] = { bid: k, bn: r.d.bname || '', eid: r.d.eid || '', en: r.d.ename || '' }; });
    projects().filter(function (p) { return p.bid; }).forEach(function (p) { var k = String(p.bid); if (!have[k] && !out[k]) out[k] = { bid: k, bn: p.bname || '', eid: p.eid || '', en: p.ename || '' }; });
    return Object.keys(out).map(function (k) { return out[k]; }); }
  /* NS 3457-3 building types (JP 2026-12-03 21:55–22:23, preview approved): the public matrikkel list (codes and short names as SSB publishes them);
     an admin can load the team's own list as a file (Settings → Bygg → ⋯ Bygningstyper) – kept encrypted in the team only (cfg record cfgbtypes), never in the code */
  var BTPUB = '111|Enebolig;112|Enebolig med hybel/sokkelleilighet;113|Våningshus;121|Tomannsbolig, vertikaldelt;122|Tomannsbolig, horisontaldelt;123|Våningshus, tomannsbolig, vertikaldelt;124|Våningshus, tomannsbolig, horisontaldelt;131|Rekkehus med 3–4 boliger;132|Rekkehus med 5 boliger eller flere;133|Kjedehus/atriumhus med inntil 4 boliger;134|Kjedehus/atriumhus med 5 boliger eller flere;135|Terrassehus;136|Andre småhus med 3 boliger eller flere;141|Boligbygg på 2 etasjer;142|Boligbygg på 3 og 4 etasjer;143|Boligbygg på 5 etasjer eller mer;144|Sammenbygd boligbygg på 2 etasjer;145|Sammenbygd boligbygg på 3–4 etasjer;146|Sammenbygd boligbygg på 5 etasjer eller mer;151|Bo- og servicesenter;152|Studenthjem/studentboliger;159|Annen bygning for bofellesskap;161|Fritidsbygning (hytter, sommerhus o.l.);162|Helårsbolig benyttet som fritidsbolig;163|Våningshus benyttet som fritidsbolig;171|Seterhus, sel, rorbu o.l.;172|Skogs- og utmarkskoie, gamme;181|Garasje, uthus, anneks knyttet til bolig;182|Garasje, uthus, anneks knyttet til fritidsbolig;183|Naust, båthus, sjøbu;191|Kombinert bolig > annet areal;192|Kombinert bolig < annet areal;193|Boligbrakker;199|Annen boligbygning;211|Fabrikkbygning;212|Verkstedbygning;213|Produksjonshall;214|Bygning for renseanlegg;215|Bygning for avfallshåndtering;216|Bygning for vannforsyning, bl.a. pumpestasjon;219|Annen industribygning;221|Kraftstasjon (>15 000 kVA);222|Mindre kraftstasjon;223|Transformatorstasjon (>10 000 kVA);224|Mindre transformatorstasjon/transformatorkiosk;229|Annen energiforsyningsbygning;231|Lagerhall;232|Kjøle- og fryselager;233|Silobygning;239|Annen lagerbygning;241|Hus for dyr/landbrukslager/silo;242|Landbruksgarasje/redskapshus;243|Veksthus;244|Driftsbygning for fiske/fangst/oppdrett;245|Naust/redskapshus for fiske;248|Annen fiskeri- og fangstbygning;249|Annen landbruksbygning;290|Annen industri- og lagerbygning;311|Kontor- og administrasjonsbygning, rådhus;312|Bankbygning, posthus;313|Mediebygning;319|Annen kontorbygning;321|Kjøpesenter, varehus;322|Butikkbygning;323|Bensinstasjon;329|Annen forretningsbygning;330|Messe- og kongressbygning;390|Annen kontor- og forretningsbygning;411|Ekspedisjonsbygning, flyterminal, kontrolltårn;412|Jernbane- og T-banestasjon;413|Rutebilstasjon, bussterminal, leskur;414|Ferjeterminal;415|Godsterminal;416|Postterminal;419|Annen ekspedisjons- og terminalbygning;421|Telebygning, telefonkiosk;429|Annen telekommunikasjonsbygning;431|Parkeringshus;432|Bussgarasje, trikkestall, lokomotivstall;433|Flyhangar;439|Annen garasje-/hangarbygning;441|Biltilsynsbygning;442|Driftssentral for vegvesenet;443|Vakt-/bombygning, tollstasjon, bilvekt;449|Annen veg- og biltilsynsbygning;490|Annen samferdsels- og kommunikasjonsbygning;511|Hotellbygning;512|Motellbygning;519|Annen hotellbygning;521|Hospits, pensjonat;522|Vandrerhjem, feriehjem, camping, utleiehytter;523|Appartement;524|Campinghytte/utleiehytte;529|Annen bygning for overnatting;531|Restaurantbygning, kafébygning;532|Sentralkjøkken, kantinebygning;533|Gatekjøkken, kioskbygning;539|Annen restaurantbygning;590|Annen hotell- og restaurantbygning;611|Lekepark;612|Barnehage;613|Barneskole;614|Ungdomsskole;615|Kombinert barne- og ungdomsskole;616|Videregående skole;619|Annen skolebygning;621|Universitets- og høgskolebygning;623|Laboratoriebygning;629|Annen universitets- og høgskolebygning;641|Museum, kunstgalleri;642|Bibliotek, mediatek;643|Zoologisk/botanisk hage (bygning);649|Annen museums- og bibliotekbygning;651|Idrettshall;652|Ishall;653|Svømmehall;654|Tribune og idrettsgarderobe;655|Helsestudio;659|Annen idrettsbygning;661|Kino-, teater-, opera- og konserthusbygning;662|Samfunnshus, grendehus;663|Diskotek, ungdomsklubb;669|Annet kulturhus;671|Kirke, kapell;672|Bedehus, menighetshus;673|Krematorium, gravkapell, bårehus;674|Synagoge, moské;675|Kloster;679|Annen bygning for religiøse aktiviteter;690|Annen kultur- og forskningsbygning;711|Lokalsykehus;712|Sentralsykehus;713|Regionsykehus, universitetssykehus;714|Spesialsykehus;719|Annet sykehus;721|Sykehjem;722|Bo- og behandlingssenter;723|Rehabiliteringsinstitusjon, kurbad;729|Annet sykehjem;731|Klinikk, legekontor/legesenter;732|Helse- og sosialsenter, helsestasjon;739|Annen primærhelsebygning;790|Annen helsebygning;811|Fengselsbygning;819|Annen fengselsbygning;821|Politistasjon;822|Brannstasjon, ambulansestasjon;823|Fyrstasjon, losstasjon;824|Stasjon for radarovervåking;825|Tilfluktsrom/bunker;829|Annen beredskapsbygning;830|Monument;840|Offentlig toalett;890|Annen fengsels- og beredskapsbygning'.split(';').map(function (x) { var q = x.split('|'); return [q[0], q[1], 0]; });
  /* the same public list in English (audit 2026-12-05) – shown only; the building keeps the Norwegian name it was saved with */
  var BTEN = {}; '111|Detached house;112|Detached house with a bedsit or basement flat;113|Farmhouse;121|Semi-detached house, side by side;122|Two-family house, one above the other;123|Farmhouse, two dwellings, side by side;124|Farmhouse, two dwellings, one above the other;131|Terraced house with 3–4 dwellings;132|Terraced house with 5 dwellings or more;133|Linked or atrium house with up to 4 dwellings;134|Linked or atrium house with 5 dwellings or more;135|Stepped hillside housing;136|Other small house with 3 dwellings or more;141|Residential building of 2 storeys;142|Residential building of 3 and 4 storeys;143|Residential building of 5 storeys or more;144|Joined residential building of 2 storeys;145|Joined residential building of 3–4 storeys;146|Joined residential building of 5 storeys or more;151|Sheltered housing and service centre;152|Student housing;159|Other building for shared housing;161|Holiday home (cabin, summer house and the like);162|Year-round dwelling used as a holiday home;163|Farmhouse used as a holiday home;171|Mountain farm house, fisherman\'s cabin and the like;172|Forest or outfield hut, turf hut;181|Garage, outhouse, annexe to a dwelling;182|Garage, outhouse, annexe to a holiday home;183|Boathouse, sea shed;191|Mixed use, mostly dwelling;192|Mixed use, dwelling the smaller part;193|Residential barracks;199|Other residential building;211|Factory building;212|Workshop building;213|Production hall;214|Building for a treatment plant;215|Building for waste handling;216|Building for water supply, incl. pumping station;219|Other industrial building;221|Power station (>15,000 kVA);222|Smaller power station;223|Transformer station (>10,000 kVA);224|Smaller transformer station or kiosk;229|Other energy supply building;231|Warehouse hall;232|Cold and freezer storage;233|Silo building;239|Other storage building;241|Building for animals, farm storage, silo;242|Farm garage, implement shed;243|Greenhouse;244|Operating building for fishing, hunting, fish farming;245|Boathouse or gear shed for fishing;248|Other fishing and hunting building;249|Other agricultural building;290|Other industrial and storage building;311|Office and administration building, town hall;312|Bank building, post office;313|Media building;319|Other office building;321|Shopping centre, department store;322|Shop building;323|Petrol station;329|Other commercial building;330|Trade fair and congress building;390|Other office and commercial building;411|Passenger building, air terminal, control tower;412|Railway and metro station;413|Coach station, bus terminal, shelter;414|Ferry terminal;415|Freight terminal;416|Mail terminal;419|Other passenger and terminal building;421|Telecom building, telephone kiosk;429|Other telecommunications building;431|Multi-storey car park;432|Bus garage, tram depot, engine shed;433|Aircraft hangar;439|Other garage or hangar building;441|Vehicle inspection building;442|Operations centre for the roads authority;443|Guard or toll building, customs station, weighbridge;449|Other road and vehicle inspection building;490|Other transport and communications building;511|Hotel building;512|Motel building;519|Other hotel building;521|Hostel, guest house;522|Youth hostel, holiday home, camping, rental cabins;523|Apartment hotel;524|Camping cabin, rental cabin;529|Other building for overnight stays;531|Restaurant building, café building;532|Central kitchen, canteen building;533|Fast-food outlet, kiosk building;539|Other restaurant building;590|Other hotel and restaurant building;611|Supervised playground;612|Kindergarten;613|Primary school;614|Lower secondary school;615|Combined primary and lower secondary school;616|Upper secondary school;619|Other school building;621|University and college building;623|Laboratory building;629|Other university and college building;641|Museum, art gallery;642|Library, media centre;643|Zoological or botanical garden (building);649|Other museum and library building;651|Sports hall;652|Ice rink;653|Swimming pool building;654|Grandstand and sports changing rooms;655|Fitness centre;659|Other sports building;661|Cinema, theatre, opera and concert hall;662|Community centre, village hall;663|Discotheque, youth club;669|Other cultural building;671|Church, chapel;672|Prayer house, parish hall;673|Crematorium, burial chapel, mortuary;674|Synagogue, mosque;675|Monastery or convent;679|Other building for religious activities;690|Other cultural and research building;711|Local hospital;712|Central hospital;713|Regional hospital, university hospital;714|Specialist hospital;719|Other hospital;721|Nursing home;722|Residential and treatment centre;723|Rehabilitation institution, spa;729|Other nursing home;731|Clinic, doctor\'s surgery or medical centre;732|Health and social centre, child health clinic;739|Other primary health building;790|Other health building;811|Prison building;819|Other prison building;821|Police station;822|Fire station, ambulance station;823|Lighthouse station, pilot station;824|Radar surveillance station;825|Shelter or bunker;829|Other emergency preparedness building;830|Monument;840|Public toilet;890|Other prison and emergency preparedness building'.split(';').forEach(function (x) { var q = x.split('|'), no = BTPUB.filter(function (b) { return b[0] === q[0]; })[0]; if (no) BTEN[no[1]] = q[1]; });
  function btTr(n) { return nb || !n ? n || '' : BTEN[n] || n; }
  function btShow(d) { return d ? btTr((d.ns && btName(d.ns)) || d.type || '') : ''; }
  var BTG = { 1: L('Housing', 'Boligbygning'), 2: L('Industry and storage', 'Industri- og lagerbygning'), 3: L('Office and retail', 'Kontor- og forretningsbygning'), 4: L('Transport and communication', 'Samferdsels- og kommunikasjonsbygning'), 5: L('Hotel and restaurant', 'Hotell- og restaurantbygning'), 6: L('Education, culture and sport', 'Undervisnings-, kultur- og idrettsbygning'), 7: L('Health', 'Helsebygning'), 8: L('Prison, emergency services etc.', 'Fengsels-, beredskapsbygning mv.') };
  function btOwn() { var r = S.recs.cfgbtypes; return r && !r.del && r.d && Array.isArray(r.d.c) && r.d.c.length ? r.d : null; }
  function btList() { var o = btOwn(); return o ? o.c.map(function (x) { return [String(x[0]), String(x[1] || ''), x[2] ? 1 : 0]; }) : BTPUB; }
  function btName(c) { var h = btList().filter(function (x) { return x[0] === String(c); })[0] || BTPUB.filter(function (x) { return x[0] === String(c); })[0]; return h ? h[1] : ''; }
  function btLabel(d) { return d && d.ns ? d.ns + ' ' + btTr(btName(d.ns) || d.type || '') : btTr((d && d.type) || ''); }
  /* the price area from the municipality number (anslått – can be changed on the building) */
  function prisOmr(knr) { var f = String(knr || '').slice(0, 2); return { '03': 'NO1', '31': 'NO1', '32': 'NO1', '33': 'NO1', '34': 'NO1', '39': 'NO1', '40': 'NO2', '42': 'NO2', '11': 'NO2', '46': 'NO5', '15': 'NO3', '50': 'NO3', '18': 'NO4', '55': 'NO4', '56': 'NO4' }[f] || ''; }
  function bProps() { var m = {}; list('bld').forEach(function (r) { var e = String(r.d.eid || ''); if (!e) return; if (!m[e]) m[e] = { eid: e, en: r.d.en || '', gb: r.d.gb || '', n: 0 }; if (!bGone(r.d)) m[e].n++; if (!m[e].gb && r.d.gb) m[e].gb = r.d.gb; }); return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return String(a.en).localeCompare(String(b.en), 'nb'); }); }
  function bldForm(d, id, ns) { d = d || {}; ns = ns || 'bg';
    var f = function (n, lab, v, w, ph) { return '<label class="t-lbl"' + (w ? ' style="grid-column:span ' + w + '"' : '') + '>' + lab + '<input name="' + n + '" value="' + esc(v == null ? '' : v) + '" maxlength="80"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (n === 'bta' || n === 'bra' || n === 'year' ? ' inputmode="numeric"' : '') + '></label>'; };
    var hid = function (n, v) { return '<input type="hidden" name="' + n + '" value="' + esc(v == null ? '' : v) + '">'; };
    var tags = d.kom || d.gb || d.area ? bfTags(d) : '';
    return '<div class="t-bgform t-bf" data-bgid="' + (id || '') + '">' +
      '<label class="t-lbl t-bfw1">' + L('Find the address', 'Finn adressen') + ' <span class="t-bftag">Kartverket</span><span class="t-bkw t-bfw"><input data-bfadr autocomplete="off" placeholder="' + esc(L('Type a street address, e.g. “Storgata 8” …', 'Skriv gateadresse, f.eks. «Storgata 8» …')) + '"></span></label>' +
      '<div class="t-bfinfo t-bfw1">' + tags + '</div>' +
      '<label class="t-lbl t-bfw1">' + L('Property', 'Eiendom') + '<span class="t-bkw t-bfw"><input data-bfprop autocomplete="off" placeholder="' + esc(L('Search property number or name …', 'Søk eiendomsnummer eller navn …')) + '" value="' + esc(d.eid ? (d.en ? d.en + ' · ' : '') + d.eid : '') + '"></span><small class="t-small">' + L('A building belongs to one property. If it isn’t there, make it here.', 'Bygget hører til én eiendom. Finnes den ikke, lag den her.') + '</small></label>' +
      '<div class="t-bfnew t-bfw1" hidden><p class="t-small"><b>' + L('New property', 'Ny eiendom') + '</b></p><div class="t-bf3">' + f('eid', L('Property number', 'Eiendomsnummer'), d.eid) + f('en', L('Name', 'Navn'), d.en) + f('gb', L('Gnr/bnr', 'Gnr/bnr'), d.gb, 0, '12/34') + '</div></div>' +
      f('bn', L('Building name', 'Navn på bygget'), d.bn, 0, L('e.g. Wing A', 'f.eks. Fløy A')) + f('bid', L('Building number', 'Byggnummer'), d.bid, 0, L('from the matrikkel', 'fra matrikkelen')) + f('adr', L('Address', 'Adresse'), d.adr, 2, L('the building’s own address – empty = the property’s name', 'byggets egen adresse – tom = eiendommens navn')) +
      '<label class="t-lbl t-bfw1">' + L('Used as (NS 3457-3)', 'Brukes som (NS 3457-3)') + '<span class="t-bkw t-bfw"><input data-bfns autocomplete="off" placeholder="' + esc(L('Search “school” or “613” …', 'Søk «skole» eller «613» …')) + '" value="' + esc(d.ns ? d.ns + ' ' + (btName(d.ns) || d.type || '') : d.type || '') + '"></span><small class="t-small">' + (d.type && !d.ns ? L('Pick a code from the list – “' + esc(d.type) + '” has none yet. ', 'Velg en kode fra lista – «' + esc(d.type) + '» har ingen ennå. ') : L('What the building is used for today. ', 'Det bygget brukes til i dag. ')) + (btOwn() ? L('The team’s own list. ', 'Teamets egen liste. ') : L('The same codes as the matrikkel. ', 'Samme koder som matrikkelen. ')) + '<button type="button" class="t-inlink" data-bfmix>' + L('Several uses? Work it out from BRA', 'Flere funksjoner? Regn ut fra BRA') + '</button></small></label>' +
      '<div class="t-bfmix t-bfw1" hidden><p class="t-small"><b>' + L('Uses by share of usable area (BRA)', 'Funksjoner etter andel bruksareal (BRA)') + '</b></p><div class="t-bfmr"></div><button type="button" class="t-btn ghost sm" data-bfmixadd>' + L('+ Use', '+ Funksjon') + '</button><p class="t-small t-bfms"></p></div>' +
      f('bta', 'BTA (m²)', d.bta || '') + f('bra', 'BRA (m²)', d.bra || '') + f('year', L('In use since', 'Tatt i bruk'), d.year || '') +
      '<label class="t-lbl">' + L('Status', 'Status') + '<select name="st">' + Object.keys(BST).map(function (k) { return '<option value="' + k + '"' + (bst(d) === k ? ' selected' : '') + '>' + esc(L(BST[k][0], BST[k][1])) + '</option>'; }).join('') + '</select></label>' +
      '<label class="t-lbl">' + L('Responsible (optional)', 'Ansvarlig (valgfritt)') + '<select name="resp"><option value="">' + L('– nobody –', '– ingen –') + '</option>' + (S.members || []).map(function (m) { return '<option value="' + esc(m.email) + '"' + (d.resp === m.email ? ' selected' : '') + '>' + esc(m.name || m.email) + '</option>'; }).join('') + (d.resp && !(S.members || []).some(function (m) { return m.email === d.resp; }) ? '<option value="' + esc(d.resp) + '" selected>' + L('Someone in another team', 'Noen i et annet team') + '</option>' : '') + '</select><small>' + L('New deviations on the building go to them.', 'Nye avvik på bygget går til dem.') + '</small></label>' +
      hid('ns', d.ns) + hid('type', d.type) + hid('kom', d.kom) + hid('knr', d.knr) + hid('post', d.post) + hid('area', d.area) +
      '<p class="t-small t-bgerr" style="grid-column:1/-1;color:var(--bad)"></p><div class="t-btns" style="grid-column:1/-1"><button class="t-btn sm" type="button" data-' + ns + '="save">' + L('Save', 'Lagre') + '</button><button class="t-btn ghost sm" type="button" data-' + ns + '="cancel">' + L('Cancel', 'Avbryt') + '</button></div></div>'; }
  function bfTags(d) { return (d.kom ? '<span class="t-bftag">' + esc(d.kom) + ' ' + L('municipality', 'kommune') + '</span>' : '') + (d.gb ? '<span class="t-bftag">gnr/bnr ' + esc(d.gb) + '</span>' : '') +
    '<label class="t-bftag t-bfarea">' + L('Price area', 'Prisområde') + ' <select data-bfarea>' + ['', 'NO1', 'NO2', 'NO3', 'NO4', 'NO5'].map(function (a) { return '<option value="' + a + '"' + (a === (d.area || '') ? ' selected' : '') + '>' + (a || '–') + '</option>'; }).join('') + '</select></label>'; }
  /* the pickers inside the building form: address (Kartverket, through the Worker), property, building type, and the mixed-use helper */
  var BFP = null;
  function bfClose() { if (BFP) { BFP.remove(); BFP = null; } }
  function bfPop(inp, html) { bfClose(); var p = document.createElement('div'); p.className = 't-bkpop t-bfpop'; p.innerHTML = html; inp.parentNode.appendChild(p); BFP = p; p.addEventListener('mousedown', function (e) { if (!e.target.closest('input,select')) e.preventDefault(); }); return p; }
  var bfAT = 0;
  function bfAdr(inp) { var q = inp.value.trim(); clearTimeout(bfAT); if (q.length < 3) { bfClose(); return; }
    bfAT = setTimeout(function () { api('pub?k=adr&q=' + encodeURIComponent(q)).then(function (j) { if (document.activeElement !== inp) return; var a = (j && j.a) || []; inp.__a = a;
      bfPop(inp, (a.length ? a.map(function (x, i) { return '<button type="button" class="t-bkpi" data-bfa="' + i + '"><b>' + esc(x.adr) + '</b><small>' + esc([x.post, x.gb ? 'gnr/bnr ' + x.gb : ''].filter(Boolean).join(' · ')) + '</small></button>'; }).join('') : '<p class="t-small" style="padding:8px">' + L('No match in the matrikkel.', 'Ingen treff i matrikkelen.') + '</p>') + '<p class="t-small t-bfsrc">' + L('Official addresses from Kartverket', 'Offisielle adresser fra Kartverket') + '</p>'); }).catch(function () { bfPop(inp, '<p class="t-small" style="padding:8px">' + L('The address search can’t be reached right now – fill in by hand.', 'Adressesøket svarer ikke nå – fyll inn selv.') + '</p>'); }); }, 250); }
  function bfSet(box, n, v) { var i = box.querySelector('[name=' + n + ']'); if (i) i.value = v == null ? '' : v; }
  function bfPickAdr(box, x) { bfSet(box, 'adr', x.adr); bfSet(box, 'kom', x.kom); bfSet(box, 'knr', x.knr); bfSet(box, 'post', x.post); bfSet(box, 'area', prisOmr(x.knr));
    var inf = box.querySelector('.t-bfinfo'); inf.innerHTML = bfTags({ kom: x.kom, gb: x.gb, area: prisOmr(x.knr) });
    var hit = bProps().filter(function (p) { return (x.gb && p.gb === x.gb) || String(p.en).toLowerCase() === String(x.adr).toLowerCase(); })[0];
    if (hit) { bfProp(box, hit); toast(L('The property is already there: ', 'Eiendommen finnes: ') + (hit.en || hit.eid)); }
    else { var nw = box.querySelector('.t-bfnew'); nw.hidden = false; bfSet(box, 'eid', ''); bfSet(box, 'en', x.adr); bfSet(box, 'gb', x.gb); box.querySelector('[data-bfprop]').value = L('New property', 'Ny eiendom'); toast(L('A new property, filled in from the address – add its property number', 'Ny eiendom fylt inn fra adressen – skriv eiendomsnummeret')); } }
  function bfProp(box, p) { bfSet(box, 'eid', p.eid); bfSet(box, 'en', p.en); bfSet(box, 'gb', p.gb); box.querySelector('.t-bfnew').hidden = true; box.querySelector('[data-bfprop]').value = (p.en ? p.en + ' · ' : '') + p.eid; }
  function bfPropList(inp) { var q = inp.value.trim().toLowerCase(), ps = bProps().filter(function (p) { return !q || (p.en + ' ' + p.eid).toLowerCase().indexOf(q) >= 0; }).slice(0, 40);
    bfPop(inp, ps.map(function (p) { return '<button type="button" class="t-bkpi" data-bfp="' + esc(p.eid) + '"><b>' + esc(p.en || p.eid) + '</b><small>' + esc(p.eid + ' · ' + L(p.n + ' buildings', p.n + ' bygg') + (p.gb ? ' · gnr/bnr ' + p.gb : '')) + '</small></button>'; }).join('') + '<button type="button" class="t-bkpi t-bknew" data-bfpnew>' + L('+ New property', '+ Ny eiendom') + (q ? ' «' + esc(inp.value.trim()) + '»' : '') + '</button>'); }
  function bfNsList(inp) { var q = inp.value.trim().toLowerCase(), g = '', h = '';
    btList().filter(function (x) { return !q || x[0].indexOf(q) === 0 || x[1].toLowerCase().indexOf(q) >= 0; }).forEach(function (x) { if (x[0][0] !== g) { g = x[0][0]; h += '<p class="t-bkph">' + g + ' ' + esc(BTG[g] || '') + '</p>'; } h += '<button type="button" class="t-bkpi' + (x[2] ? ' t-bfdep' : '') + '" data-bfn="' + x[0] + '"' + (x[2] ? ' disabled' : '') + '><b>' + x[0] + '</b> ' + esc(x[1]) + (x[2] ? ' <small>' + L('no longer to be used', 'brukes ikke lenger') + '</small>' : '') + '</button>'; });
    bfPop(inp, h || '<p class="t-small" style="padding:8px">' + L('No type fits.', 'Ingen type passer.') + '</p>'); }
  function bfMixRow(c, p) { return '<div class="t-bfmrow"><select data-bfmc>' + btList().filter(function (x) { return !x[2]; }).map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === c ? ' selected' : '') + '>' + x[0] + ' ' + esc(x[1]) + '</option>'; }).join('') + '</select><span class="t-bfpct"><input data-bfmp inputmode="numeric" value="' + (p || '') + '">%</span><button type="button" class="t-bkmore t-bfx" data-bfmrm aria-label="' + esc(L('Remove', 'Fjern')) + '">×</button></div>'; }
  function bfMixSug(box) { var M = [].map.call(box.querySelectorAll('.t-bfmrow'), function (r) { return { c: r.querySelector('select').value, p: +r.querySelector('input').value || 0 }; }).filter(function (m) { return m.p > 0; }), o = box.querySelector('.t-bfms');
    if (!M.length) { o.innerHTML = ''; return; } var tot = M.reduce(function (s, m) { return s + m.p; }, 0);
    var best = function (arr, key) { var g = {}; arr.forEach(function (m) { g[key(m)] = (g[key(m)] || 0) + m.p; }); return Object.keys(g).map(function (k) { return [k, g[k]]; }).sort(function (a, b) { return b[1] - a[1]; })[0]; };
    var d1 = best(M, function (m) { return m.c[0]; }), M1 = M.filter(function (m) { return m.c[0] === d1[0]; }), d2 = best(M1, function (m) { return m.c.slice(0, 2); }), d3 = best(M1.filter(function (m) { return m.c.slice(0, 2) === d2[0]; }), function (m) { return m.c; });
    o.innerHTML = (tot !== 100 ? '<span style="color:var(--warn)">' + L('The shares add up to ' + tot + ' %. ', 'Andelene er ' + tot + ' % til sammen. ') + '</span>' : '') + L('Main use ', 'Hovedfunksjon ') + '<b>' + d1[0] + ' ' + esc(BTG[d1[0]] || '') + '</b> (' + d1[1] + ' %) → ' + L('group ', 'gruppe ') + '<b>' + d2[0] + '</b> (' + d2[1] + ' %) → <b>' + d3[0] + ' ' + esc(btName(d3[0])) + '</b>. <button type="button" class="t-inlink" data-bfmuse="' + d3[0] + '">' + L('Use the suggestion', 'Bruk forslaget') + '</button>'; }
  function bfNsSet(box, c) { bfSet(box, 'ns', c); bfSet(box, 'type', btName(c)); box.querySelector('[data-bfns]').value = c + ' ' + btName(c); }
  document.addEventListener('focusin', function (e) { var t = e.target; if (!t.matches) return; if (t.matches('[data-bfprop]')) bfPropList(t); else if (t.matches('[data-bfns]')) { t.select && t.select(); bfNsList(t); } });
  document.addEventListener('input', function (e) { var t = e.target; if (!t.matches) return; var box = t.closest('.t-bf'); if (!box) return;
    if (t.matches('[data-bfadr]')) bfAdr(t); else if (t.matches('[data-bfprop]')) { bfSet(box, 'eid', ''); bfPropList(t); } else if (t.matches('[data-bfns]')) { bfSet(box, 'ns', ''); bfNsList(t); } else if (t.matches('[data-bfmp]')) bfMixSug(box); });
  document.addEventListener('change', function (e) { var t = e.target; if (!t.matches) return; var box = t.closest('.t-bf'); if (!box) return; if (t.matches('[data-bfmc]')) bfMixSug(box); if (t.matches('[data-bfarea]')) bfSet(box, 'area', t.value); });
  document.addEventListener('click', function (e) { var t = e.target.closest ? e.target : null; if (!t) return; var box = t.closest('.t-bf');
    if (!box) { if (BFP && !t.closest('.t-bfpop')) bfClose(); return; }
    var b;
    if ((b = t.closest('[data-bfa]'))) { var inp = box.querySelector('[data-bfadr]'), x = (inp.__a || [])[+b.dataset.bfa]; if (x) { inp.value = x.adr + (x.post ? ', ' + x.post : ''); bfPickAdr(box, x); } bfClose(); return; }
    if ((b = t.closest('[data-bfp]'))) { var p = bProps().filter(function (q) { return q.eid === b.dataset.bfp; })[0]; if (p) bfProp(box, p); bfClose(); return; }
    if (t.closest('[data-bfpnew]')) { var pi = box.querySelector('[data-bfprop]'), q = pi.value.trim(), nw = box.querySelector('.t-bfnew'); nw.hidden = false; bfSet(box, 'eid', /^\d+$/.test(q) ? q : ''); bfSet(box, 'en', /^\d+$/.test(q) ? '' : q); bfSet(box, 'gb', ''); pi.value = L('New property', 'Ny eiendom'); bfClose(); var fi = nw.querySelector('[name=' + (/^\d+$/.test(q) ? 'en' : 'eid') + ']'); if (fi) fi.focus(); return; }
    if ((b = t.closest('[data-bfn]'))) { bfNsSet(box, b.dataset.bfn); bfClose(); return; }
    if (t.closest('[data-bfmix]')) { e.preventDefault(); var mx = box.querySelector('.t-bfmix'); mx.hidden = !mx.hidden; if (!mx.hidden && !box.querySelector('.t-bfmrow')) { box.querySelector('.t-bfmr').innerHTML = bfMixRow(box.querySelector('[name=ns]').value || '311', 100); bfMixSug(box); } return; }
    if (t.closest('[data-bfmixadd]')) { box.querySelector('.t-bfmr').insertAdjacentHTML('beforeend', bfMixRow('311', 0)); return; }
    if ((b = t.closest('[data-bfmrm]'))) { b.parentNode.remove(); bfMixSug(box); return; }
    if ((b = t.closest('[data-bfmuse]'))) { e.preventDefault(); bfNsSet(box, b.dataset.bfmuse); toast(L('Used as: ', 'Brukes som: ') + b.dataset.bfmuse + ' ' + btName(b.dataset.bfmuse)); return; }
    if (BFP && !t.closest('.t-bfpop') && !t.closest('[data-bfprop],[data-bfns],[data-bfadr]')) bfClose(); });
  /* a new building from a befaring or a Documentation project (JP 22:00 "remember the befaring and document projects"): the full form over the sheet you are in */
  function bldOver(pre, done) { if (!canDo('bld')) { done && done(''); return; } var bg = document.createElement('div'); bg.className = 't-sheetbg t-bover';
    bg.innerHTML = '<div class="t-sheet t-sheet-t-isheet" role="dialog" aria-modal="true"><button type="button" class="t-shx" data-bo="cancel" aria-label="' + esc(L('Close', 'Lukk')) + '">' + ic('x') + '</button><h2>' + L('New building', 'Nytt bygg') + '</h2><p class="t-small">' + L('It goes into the building register and is used in LCC, inspections and projects.', 'Det legges i byggregisteret og brukes i LCC, befaringer og prosjekter.') + '</p>' + bldForm(pre || {}, '', 'bo') + '</div>';
    document.body.appendChild(bg); var fi = bg.querySelector('[data-bfadr]'); if (pre && (pre.adr || pre.bn)) fi.value = pre.adr || pre.bn; setTimeout(function () { fi.focus(); bfAdr(fi); }, 60);
    var shut = function (id) { bfClose(); bg.remove(); done && done(id || ''); };
    bg.addEventListener('click', async function (e) { var b = e.target.closest('[data-bo]'); if (!b) { if (e.target === bg) shut(''); return; } if (b.dataset.bo === 'cancel') { shut(''); return; } busy(b, true); var nid = await bldSave(bg.querySelector('.t-bgform'), 'bo'); if (nid) { bldChanged(); toast(L('The building is in the register', 'Bygget er lagt i registeret')); shut(nid); } else busy(b, false); }); }
  function bldTabHtml() {
    docsReady();   /* the status tags */
    var adm = rank() >= 3, recs = bldSorted(), cand = bldCands(), groups = {}, order = [], cb = canDo('bld'), on = regOn();
    if (!cb) BG.add = false;   /* the Roles card's "Add and change buildings" (JP 2026-12-03 12:29) */
    recs.forEach(function (r) { var k = String(r.d.eid || '') || '-'; if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(r); });
    /* calmer (JP 2026-12-03 15:33–15:38, preview approved): the list first – a head with the count, + New building and ⋯ for the rare things; search and one status choice;
       sharing and who sees LCC are two quiet folds at the bottom */
    var menu = (cb && cand.length ? '<button type="button" data-bg="seed">' + L('Take ' + cand.length + ' from inspections and projects', 'Hent ' + cand.length + ' fra befaringer og prosjekter') + '</button>' : '') +
      (adm ? '<button type="button" data-bgtypes>' + L('Building types …', 'Bygningstyper …') + '</button><button type="button" data-lpsheet>' + L('Price list for LCC …', 'Prisliste for LCC …') + '</button>' : '') + (adm ? '<button type="button" data-reg="more">' + (on ? L('Share with more teams …', 'Del med flere team …') : L('Share the register with your other teams …', 'Del registeret med de andre teamene dine …')) + '</button>' + (on ? '<button type="button" data-reg="leave">' + L('Stop sharing in this team …', 'Slutt å dele i dette teamet …') + '</button>' : '') : '');
    var out = '<div class="t-bghd"><b>' + L('Buildings', 'Bygg') + '</b><small class="t-small" data-bgcount></small><span class="t-bgsp"></span>' +
      '<span class="t-bkw"><button class="t-btn ghost sm" type="button" data-bgdl>' + L('Download ▾', 'Last ned ▾') + '</button><div class="t-bkmenu t-bgmenu" hidden><button type="button" data-bgimp="list">' + L('The list (Excel)', 'Lista (Excel)') + '</button><button type="button" data-bgimp="tpl">' + L('Empty template (Excel)', 'Tom mal (Excel)') + '</button></div></span>' +
      (cb ? '<button class="t-btn ghost sm" type="button" data-bgimp="open">' + L('Import', 'Importer') + '</button>' : '') +
      (cb && !BG.add ? '<button class="t-btn sm" type="button" data-bg="add">' + L('+ New building', '+ Nytt bygg') + '</button>' : '') +
      (menu ? '<span class="t-bkw"><button class="t-bkmore" type="button" data-bgmenu aria-label="' + esc(L('More', 'Mer')) + '">⋯</button><div class="t-bkmenu t-bgmenu" hidden>' + menu + '</div></span>' : '') + '</div>';
    var ln = regLocalN(); if (adm && on && ln) out += '<p class="t-small t-regwarn">' + L(ln + ' buildings in this team are not in the shared register yet – the other teams don’t see them. ', ln + ' bygg i dette teamet er ikke i det felles registeret ennå – de andre teamene ser dem ikke. ') + '<button class="t-btn sm" type="button" data-reg="move">' + L('Move them in', 'Flytt dem inn') + '</button></p>';
    if (BG.add) out += bldForm({}, '');
    if (!recs.length && !BG.add) out += '<p class="t-empty">' + L('No buildings yet.', 'Ingen bygg ennå.') + '</p>';
    else if (recs.length) {
      var many = order.length > 3;
      out += '<div class="t-bgtools"><span class="t-bgsrch">' + ic('search') + '<input type="search" data-bgq placeholder="' + esc(L('Search address, building or property number …', 'Søk adresse, byggnummer, eiendomsnummer …')) + '" value="' + esc(BG.q || '') + '" aria-label="' + esc(L('Search the buildings', 'Søk i byggene')) + '"></span>' +
        '<select data-bgstsel aria-label="' + esc(L('Status', 'Status')) + '">' + [['all', L('All statuses', 'Alle statuser')]].concat(Object.keys(BST).map(function (k) { return [k, L(BST[k][0], BST[k][1])]; })).map(function (q) { return '<option value="' + q[0] + '"' + ((BG.st || 'all') === q[0] ? ' selected' : '') + '>' + esc(q[1]) + '</option>'; }).join('') + '</select></div><div class="t-bglist">';
      order.forEach(function (k) { var g = groups[k], shut = BG.open[k] === undefined ? many : !BG.open[k], used = 0;
        var rows = g.map(function (r) { var d = r.d, u = bldUse(d), lc = S.recs['lc' + r.id.slice(2)], hasL = lc && !lc.del && lc.d; used += u.i + u.p;
          if (BG.ed === r.id) return bldForm(d, r.id);
          var usedT = [u.i ? u.i + ' ' + L(u.i === 1 ? 'inspection' : 'inspections', u.i === 1 ? 'befaring' : 'befaringer') : '', u.p ? u.p + ' ' + L(u.p === 1 ? 'project' : 'projects', u.p === 1 ? 'prosjekt' : 'prosjekter') : '', hasL ? 'LCC' : ''].filter(Boolean).join(' · ');
          return '<div class="t-setrow t-bgrow' + (bGone(d) ? ' t-bggone' : '') + '" data-bgrow="' + r.id + '" data-bgs="' + bst(d) + '" data-bgt="' + esc([d.bn, d.bid, d.eid, d.en, d.adr, d.gb].join(' ').toLowerCase()) + '"><span><a class="t-bglink" href="#bg=' + r.id + '"><b>' + esc(bLabel(d)) + '</b></a><small>' + [esc(d.adr || ''), d.bta ? nf0(d.bta) + ' m² BTA' : '', esc(btLabel(d)), usedT || L('not used yet', 'ikke brukt ennå')].filter(Boolean).join(' · ') + '</small></span>' + (bst(d) !== 'ib' ? bstTag(d) : '') +
            '<span class="t-bkw"><button class="t-bkmore t-bkmore-s" type="button" data-bkm="' + r.id + '" data-bkfrom="set" aria-label="' + esc(L('More for ', 'Mer for ') + bLabel(d)) + '">⋯</button></span></div>'; }).join('');
        out += '<div class="t-bgprop' + (shut ? ' shut' : '') + '" data-bgprop="' + esc(k) + '"><button type="button" class="t-bgph" data-bgfold="' + esc(k) + '"><span class="t-bgcar">▾</span><span><b>' + esc(g[0].d.en || (k === '-' ? L('Without property number', 'Uten eiendomsnummer') : k)) + '</b>' + (k !== '-' ? ' <small>· ' + esc(k) + (g[0].d.gb ? ' · gnr/bnr ' + esc(g[0].d.gb) : '') + '</small>' : '') + '</span><small class="t-bgcnt">' + L(g.length + ' buildings', g.length + ' bygg') + (used ? ' · ' + (used === 1 ? L('1 project or inspection', '1 prosjekt eller befaring') : L(used + ' projects and inspections', used + ' prosjekter og befaringer')) : '') + '</small></button><div class="t-bgrows">' + rows + '</div></div>'; });
      out += '</div><p class="t-empty t-bgnone" hidden>' + L('No building fits.', 'Ingen bygg passer.') + '</p>'; }
    if (adm) { var wl = S.members.filter(function (m) { return m.role !== 'admin'; }), seeN = wl.filter(function (m) { var g = grOf(m.email); return g ? gKey(g, 'lcc') !== 'none' : S.acc.tr[m.email] !== 'none' && wlv(m.email, 'lcc') !== 'none'; }).length, lo = S.acc && S.acc.lcc === 'open';
      if (on && !BG.regT && !BG.regAsk) { BG.regAsk = 1; setTimeout(function () { regNames().then(function () { BG.regAsk = 0; }); }, 0); }
      out += '<div class="t-bgfoot"><details class="t-bgsec" data-bgsec="sh"' + (BG.shOpen || BG.regPick ? ' open' : '') + '><summary><span><b>' + (on ? L('Shared with ', 'Delt med ') + esc(BG.regT ? BG.regT.map(function (t) { return t.name; }).join(', ') : L('your other teams', 'de andre teamene dine')) : L('Not shared with other teams', 'Ikke delt med andre team')) + '</b><small>' + (on ? L('The buildings and their LCCs are the same in every team that shares them', 'Byggene og LCC-ene er like i alle teamene som deler dem') : L('Teams on the same buildings can share one register', 'Team som jobber med de samme byggene kan dele ett register')) + '</small></span><span class="t-bgcar2">›</span></summary>' + regCard() + '</details>' +
        '<details class="t-bgsec" data-bgsec="lcc"' + (BG.lcOpen ? ' open' : '') + '><summary><span><b>' + (lo ? L('Maintenance (with LCC) is open to the team', 'Vedlikehold (med LCC) er åpent for teamet') : L('Maintenance (with LCC) is for admins only', 'Vedlikehold (med LCC) er bare for admins')) + '</b><small>' + (lo ? L(seeN + ' of ' + wl.length + ' who aren’t admins see Maintenance – the work roles’ Maintenance column decides', seeN + ' av ' + wl.length + ' som ikke er admin ser Vedlikehold – fagrollenes Vedlikehold-kolonne bestemmer') : L('Nobody else sees Maintenance, LCC or this list yet', 'Ingen andre ser Vedlikehold, LCC eller denne lista ennå')) + '</small></span><span class="t-bgcar2">›</span></summary>' +
        '<label class="t-switch"><span><b>' + L('Maintenance, LCC and the building list for the whole team', 'Vedlikehold, LCC og byggregisteret for hele teamet') + '</b><small>' + L('Off: only admins see Maintenance, LCC and this list (the server sends them to nobody else).', 'Av: bare admins ser Vedlikehold, LCC og denne lista (serveren sender dem ikke til andre).') + '</small></span><input type="checkbox" data-bgopen' + (lo ? ' checked' : '') + '></label>' +
        '<p class="t-small">' + L('When it is open, the Maintenance column in the work roles decides who sees it and who may change it. ', 'Når det er åpent, bestemmer Vedlikehold-kolonnen i fagrollene hvem som ser det og hvem som kan endre. ') + '<button class="t-inlink" type="button" data-act="settab" data-settab="roles">' + L('Settings → Roles', 'Innstillinger → Roller') + '</button></p></details></div>'; }
    return out;
  }
  /* the team's own list of building types (JP 22:00: public list + the team's own, kept encrypted in the team) */
  function btSheet() { var o = btOwn();
    openSheet('<h2>' + L('Building types', 'Bygningstyper') + '</h2><p class="t-small">' + (o ? L('The team uses its own list: ', 'Teamet bruker sin egen liste: ') + o.c.length + L(' codes', ' koder') + (o.src ? ' · ' + esc(o.src) : '') + (o.at ? ' · ' + esc(fmtDate(String(o.at).slice(0, 10))) : '') : L('The team uses the public matrikkel list (' + BTPUB.length + ' codes, from SSB).', 'Teamet bruker den offentlige matrikkellista (' + BTPUB.length + ' koder, fra SSB).')) + '</p>' +
      '<p class="t-small">' + L('Load your own list as a CSV file: one code per line, “code;name”, and “;x” at the end for a code that is no longer to be used. It stays encrypted in this team – never in the app’s code.', 'Last inn egen liste som CSV-fil: én kode per linje, «kode;navn», og «;x» til slutt for en kode som ikke skal brukes lenger. Den ligger kryptert i dette teamet – aldri i appens kode.') + '</p>' +
      '<div class="t-btns"><button class="t-btn sm" type="button" data-btimp>' + L('Import', 'Importer') + '</button>' + (o ? '<button class="t-btn ghost sm" type="button" data-btpub>' + L('Back to the public list', 'Tilbake til den offentlige lista') + '</button>' : '') + '<button class="t-btn ghost sm" type="button" data-act="close">' + L('Close', 'Lukk') + '</button></div>', 't-isheet'); }
  document.addEventListener('click', async function (e) { var t = e.target.closest && e.target.closest('[data-bgtypes],[data-btpub]'); if (!t) return;
    if (t.matches('[data-bgtypes]')) { btSheet(); return; }
    if (!(await sure(L('Switch back to the public list? Buildings keep their codes.', 'Bytte tilbake til den offentlige lista? Byggene beholder kodene sine.')))) return;
    if (await putRec('cfg', 'cfgbtypes', { c: [], at: new Date().toISOString() }, '', undefined, false, true)) { toast(L('The public list is used again', 'Den offentlige lista brukes igjen')); btSheet(); } });
  /* the team's price list for LCC (JP 2026-12-04 16:06): NS code → a solution's price per unit – an admin loads it as a file (Settings → Bygg → ⋯), it is kept encrypted in the team (cfg record cfglccpris, sent only to those who see LCC) and LCC offers it per building part */
  function lpOwn() { var r = S.recs.cfglccpris; return r && !r.del && r.d && Array.isArray(r.d.r) && r.d.r.length ? r.d : null; }
  function lpSheet() { var o = lpOwn();
    openSheet('<h2>' + L('Price list for LCC', 'Prisliste for LCC') + '</h2><p class="t-small">' + (o ? L('The team’s price list: ', 'Teamets prisliste: ') + o.r.length + L(' prices', ' priser') + (o.src ? ' · ' + esc(o.src) : '') + (o.at ? ' · ' + esc(fmtDate(String(o.at).slice(0, 10))) : '') : L('No price list yet – LCC uses the suggestions’ example figures.', 'Ingen prisliste ennå – LCC bruker forslagenes eksempeltall.')) + '</p>' +
      '<p class="t-small">' + L('Load a CSV file with the columns NS code; description; unit; price per unit (excl. VAT) and, if you have them, lifetime (years) and maintenance per unit per year. In LCC each building part then offers the prices for its code – you give the quantity. It stays encrypted in this team.', 'Last inn en CSV-fil med kolonnene NS-kode; beskrivelse; enhet; pris per enhet (ekskl. mva) og, om dere har dem, levetid (år) og vedlikehold per enhet per år. I LCC tilbyr hver bygningsdel prisene for sin kode – dere gir mengden. Den ligger kryptert i dette teamet.') + '</p>' +
      (o ? '<div class="t-lptab">' + o.r.slice(0, 8).map(function (x) { return '<div><b>' + esc(x.c) + '</b><span>' + esc(x.n) + '</span><span class="tnum">' + esc(String(x.p).replace('.', ',')) + ' kr/' + esc(x.u) + '</span></div>'; }).join('') + (o.r.length > 8 ? '<p class="t-small">+ ' + (o.r.length - 8) + '</p>' : '') + '</div>' : '') +
      '<div class="t-btns"><button class="t-btn sm" type="button" data-lpimp>' + L('Import', 'Importer') + '</button>' + (o ? '<button class="t-btn ghost sm" type="button" data-lpoff>' + L('Remove the price list', 'Fjern prislista') + '</button>' : '') + '<button class="t-btn ghost sm" type="button" data-act="close">' + L('Close', 'Lukk') + '</button></div>', 't-isheet'); }
  document.addEventListener('click', async function (e) { var t = e.target.closest && e.target.closest('[data-lpsheet],[data-lpoff]'); if (!t) return;
    if (t.matches('[data-lpsheet]')) { lpSheet(); return; }
    if (!(await sure(L('Remove the price list? Prices already put into an LCC stay there.', 'Fjerne prislista? Priser som alt er lagt inn i en LCC blir værende.')))) return;
    if (await putRec('cfg', 'cfglccpris', { r: [], at: new Date().toISOString() }, '', undefined, false, true)) { toast(L('The price list is removed', 'Prislista er fjernet')); lpSheet(); } });
  /* ---------- the one import (imp.js, JP 2026-12-05) for the register, the building types and LCC's price list ---------- */
  function impRun(spec, what, recs) { var h = vhHost(); return h.imp().then(function (T) { if (!T) { toast(L('The import could not be loaded – check the connection.', 'Importen kunne ikke lastes – sjekk nettet.')); return; }
    if (what === 'tpl') return T.template(spec, h); if (what === 'list') return T.exportList(spec, h, recs || null); T.open(spec, h); }); }
  function impN(s) { return String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' '); }
  function impOne(a, b, c, d) { return function (n) { return n + ' ' + L(n === 1 ? a : b, n === 1 ? c : d); }; }
  function bldImpSpec(eid) { eid = eid && eid !== '-' ? String(eid) : ''; var en0 = ''; if (eid) list('bld').some(function (r) { if (String(r.d.eid || '') === eid && r.d.en) { en0 = r.d.en; return true; } return false; });
    return { id: 'bld', kind: 'bld', idp: 'bd', title: L('Import buildings', 'Importer bygg'), file: L('Buildings', 'Bygg') + (eid ? ' ' + eid : ''), one: impOne('building', 'buildings', 'bygg', 'bygg'), can: function () { return canDo('bld'); }, after: bldChanged,
      note: (eid ? L('Rows without a property number go to property ' + eid + '. ', 'Rader uten eiendomsnummer legges på eiendom ' + eid + '. ') : '') + L('A building number that is already in the register counts as the same building.', 'Et byggnummer som alt står i registeret, regnes som samme bygg.'),
      fields: [{ k: 'eid', n: L('Property number', 'Eiendomsnummer'), max: 20, rx: /eiendom.*(nr|nummer)|^eid$|property.*(no|number)/ }, { k: 'en', n: L('Property (name)', 'Eiendom (navn)'), max: 120, rx: /^(eiendom|eiendomsnavn|property|property name)$/ },
        { k: 'bid', n: L('Building number', 'Byggnummer'), max: 20, rx: /bygg.*(nr|nummer)|bygningsnummer|building.*(no|number)/ }, { k: 'bn', n: L('Name of the building', 'Navn på bygget'), max: 120, rx: /^(byggnavn|bygning|bygg|navn|building|building name|name)$/ },
        { k: 'adr', n: L('Address', 'Adresse'), max: 160, rx: /adresse|address/ }, { k: 'gb', n: L('Gnr/bnr', 'Gnr/bnr'), max: 30, rx: /gnr|bnr|gårds|matrikkel/ }, { k: 'bta', n: 'BTA (m²)', t: 'num', rx: /^bta/ }, { k: 'bra', n: 'BRA (m²)', t: 'num', rx: /^bra/ },
        { k: 'year', n: L('Year taken into use', 'Tatt i bruk (år)'), t: 'year', rx: /byggeår|tatt i bruk|^år$|year/ }, { k: 'ns', n: L('Building type (NS 3457-3 code)', 'Bygningstype (NS 3457-3-kode)'), max: 60, rx: /bygningstype|^type$|ns\s*3457|building type/ }],
      valid: function (v) { return v.bid || v.bn || v.adr ? '' : L('Lacks building number, name or address', 'Mangler byggnummer, navn eller adresse'); },
      have: function () { return list('bld'); }, key: function (v) { return v.bid ? impN(v.bid) : ''; }, keyOf: function (r) { return r.d.bid ? impN(r.d.bid) : ''; },
      make: function (v, old) { var d = old || { eid: eid, en: en0, bid: '', bn: '', adr: '', bta: 0, bra: 0, year: '', st: 'ib' }; ['eid', 'en', 'bid', 'bn', 'adr', 'gb'].forEach(function (k) { if (v[k] != null && v[k] !== '') d[k] = String(v[k]); });
        if (v.bta) d.bta = v.bta; if (v.bra) d.bra = v.bra; if (v.year) d.year = String(v.year); var c = v.ns ? (String(v.ns).match(/\b\d{3}\b/) || [''])[0] : ''; if (c) { d.ns = c; d.type = btName(c) || d.type || ''; }
        if (!old) { if (!d.bn) d.bn = L('Building', 'Bygg'); if (!d.en) d.en = d.adr || ''; } return d; },
      vals: function (r) { var d = r.d; return { eid: d.eid, en: d.en, bid: d.bid, bn: d.bn, adr: d.adr, gb: d.gb, bta: d.bta || '', bra: d.bra || '', year: d.year, ns: d.ns || '' }; } }; }
  function btImpSpec() { var prev = btOwn(), put = function (d) { return putRec('cfg', 'cfgbtypes', d, '', undefined, false, true); };
    return { id: 'btypes', bulk: 1, nohead: 1, min: 10, max: 2000, title: L('Import building types', 'Importer bygningstyper'), file: L('Building types', 'Bygningstyper'), one: impOne('code', 'codes', 'kode', 'koder'), can: function () { return rank() >= 3; }, done: btSheet,
      note: L('One code per row: code, name, and an x for a code that is no longer to be used. The list stays encrypted in this team – never in the app’s code.', 'Én kode per rad: kode, navn, og en x for en kode som ikke skal brukes lenger. Lista ligger kryptert i dette teamet – aldri i appens kode.'), note2: L('The list replaces the one the team uses now.', 'Lista erstatter den teamet bruker nå.'),
      fields: [{ k: 'c', n: L('Code', 'Kode'), req: 1, max: 10, rx: /^(kode|code|ns.*|nr\.?)$/ }, { k: 'n', n: L('Name', 'Navn'), req: 1, max: 90, rx: /^(navn|name|bygningstype|type|beskrivelse|description)$/ }, { k: 'x', n: L('No longer in use (x)', 'Brukes ikke lenger (x)'), t: 'yn', rx: /^(x|utgått|brukes ikke.*|no longer.*)$/ }],
      valid: function (v) { return /^\d{3}$/.test(v.c) ? '' : L('The code must be three digits', 'Koden må ha tre sifre'); }, have: function () { return []; },
      commit: function (rows, name) { return put({ c: rows.map(function (v) { return [v.c, v.n, v.x ? 1 : 0]; }), src: String(name || '').slice(0, 60), at: new Date().toISOString() }).then(function (ok) { return ok ? function () { return put(prev ? { c: prev.c, src: prev.src || '', at: prev.at || '' } : { c: [], at: new Date().toISOString() }); } : null; }); },
      vals: function (r) { return r; } }; }
  function lpImpSpec() { var prev = lpOwn(), put = function (d) { return putRec('cfg', 'cfglccpris', d, '', undefined, false, true); }, code = function (c) { return String(c || '').replace(/[^\d.]/g, ''); };
    return { id: 'lccpris', bulk: 1, nohead: 1, max: 3000, title: L('Import the price list', 'Importer prisliste'), file: L('Price list for LCC', 'Prisliste for LCC'), one: impOne('price', 'prices', 'pris', 'priser'), can: function () { return rank() >= 3; }, done: lpSheet,
      note: L('One price per row: NS code, description, unit, price per unit (excl. VAT) and, if you have them, lifetime and maintenance per unit per year.', 'Én pris per rad: NS-kode, beskrivelse, enhet, pris per enhet (ekskl. mva) og, om dere har dem, levetid og vedlikehold per enhet per år.'), note2: L('The list replaces the team’s price list. Prices already put into an LCC stay there.', 'Lista erstatter teamets prisliste. Priser som alt er lagt inn i en LCC, blir værende.'),
      fields: [{ k: 'c', n: L('NS 3451 code', 'NS 3451-kode'), req: 1, max: 12, rx: /kode|^ns|code/ }, { k: 'n', n: L('Description', 'Beskrivelse'), max: 90, rx: /beskr|tiltak|løsning|navn|name|description/ }, { k: 'u', n: L('Unit', 'Enhet'), max: 12, rx: /enhet|unit/ },
        { k: 'p', n: L('Price per unit, excl. VAT', 'Pris per enhet, ekskl. mva'), req: 1, t: 'num', rx: /pris|price|kr/ }, { k: 'L', n: L('Lifetime (years)', 'Levetid (år)'), t: 'num', rx: /levetid|life/ }, { k: 'mt', n: L('Maintenance per unit per year', 'Vedlikehold per enhet per år'), t: 'num', rx: /vedlikehold|maint/ }],
      valid: function (v) { return !/^\d{2,3}/.test(code(v.c)) ? L('The code must start with two or three digits', 'Koden må starte med to eller tre sifre') : !(v.p > 0) ? L('Lacks a price', 'Mangler pris') : ''; }, have: function () { return []; },
      commit: function (rows, name) { return put({ r: rows.map(function (v) { return { c: code(v.c).slice(0, 7), n: String(v.n || ''), u: String(v.u || '') || 'stk', p: Math.round(v.p * 100) / 100, L: +v.L || 0, mt: +v.mt || 0 }; }), src: String(name || '').slice(0, 60), at: new Date().toISOString() }).then(function (ok) { return ok ? function () { return put(prev ? { r: prev.r, src: prev.src || '', at: prev.at || '' } : { r: [], at: new Date().toISOString() }); } : null; }); } }; }
  /* Møter and Oppgaver have Last ned ▾ and Importer too – the same import as every list (JP 2026-12-05 18:46) */
  function actImpSpec() { return { id: 'act', kind: 'action', idp: 'a', title: L('Import actions', 'Importer oppgaver'), file: L('Actions', 'Oppgaver'), one: impOne('action', 'actions', 'oppgave', 'oppgaver'), can: function () { return canA('act'); }, after: function () { S.lastHtml = ''; draw(); },
      note: L('Without a responsible person the action is yours. Deviations from Operation are not in this list – they have their own under Operation.', 'Uten ansvarlig blir oppgaven din. Avvik fra Drift er ikke i denne lista – de har sin egen under Drift.'),
      fields: [{ k: 'text', n: L('Action', 'Oppgave'), req: 1, max: 300, rx: /^(oppgave|tekst|beskrivelse|hva|action|task|text|description)$/ }, { k: 'owner', n: L('Responsible', 'Ansvarlig'), t: 'member', rx: /ansvarlig|eier|hvem|responsible|owner|who/ }, { k: 'due', n: L('Deadline', 'Frist'), t: 'date', rx: /frist|dato|deadline|due|date/ }, { k: 'done', n: L('Done', 'Ferdig'), t: 'yn', rx: /^(ferdig|utført|gjort|done|closed|lukket)$/ }],
      have: function () { return actions().filter(function (a) { return !a.d.avv; }); }, key: function (v) { return impN(v.text) + '|' + (v.due || ''); }, keyOf: function (r) { return impN(r.d.text) + '|' + (r.d.due || ''); },
      make: function (v, old) { var d = old || { text: '', owner: S.me.email, due: '', done: false, meeting: '', doc: '', insp: '' }; d.text = String(v.text); if (v.owner) d.owner = v.owner; if (v.due) d.due = v.due; if (v.done != null && v.done !== '') { var on = !!v.done; if (on && !d.done) d.doneAt = Date.now(); d.done = on; } return d; },
      vals: function (r) { var d = r.d; return { text: d.text, owner: d.owner, due: d.due, done: d.done ? 1 : 0 }; } }; }
  function meetImpSpec() { var hm = function (x) { var m = /^(\d{1,2})[:.](\d{2})$/.exec(String(x || '').trim()); return m && +m[1] < 24 && +m[2] < 60 ? ('0' + m[1]).slice(-2) + ':' + m[2] : null; };
    return { id: 'meet', kind: 'meeting', idp: 'm', title: L('Import meetings', 'Importer møter'), file: L('Meetings', 'Møter'), one: impOne('meeting', 'meetings', 'møte', 'møter'), can: function () { return canA('meet'); }, after: function () { S.lastHtml = ''; draw(); },
      note: L('Only the meeting itself comes in – title, date, time and place. Agenda and who attends are set on the meeting.', 'Bare selve møtet kommer inn – tittel, dato, tid og sted. Agenda og hvem som er med, settes på møtet.'),
      fields: [{ k: 'title', n: L('Title', 'Tittel'), req: 1, max: 140, rx: /^(tittel|møte|navn|emne|title|meeting|name|subject)$/ }, { k: 'date', n: L('Date', 'Dato'), req: 1, t: 'date', rx: /dato|dag|date|day/ }, { k: 'from', n: L('From (hh:mm)', 'Fra (tt:mm)'), max: 5, rx: /^(fra|start|kl\.?|klokkeslett|tid|from|time)/ }, { k: 'to', n: L('To (hh:mm)', 'Til (tt:mm)'), max: 5, rx: /^(til|slutt|to|end)/ }, { k: 'place', n: L('Place', 'Sted'), max: 80, rx: /sted|rom|place|room|where|location/ }],
      valid: function (v) { return (v.from && !hm(v.from)) || (v.to && !hm(v.to)) ? L('The time must be hh:mm', 'Klokkeslettet må være tt:mm') : ''; },
      have: function () { return meetings(); }, key: function (v) { return impN(v.title) + '|' + v.date; }, keyOf: function (r) { return impN(r.d.title) + '|' + r.d.date; },
      make: function (v, old) { var d = old || { title: '', date: '', from: '', to: '', place: '', att: [], guests: '', agenda: '', decisions: '', notes: '' }; d.title = String(v.title); d.date = v.date; if (v.from) d.from = hm(v.from); if (v.to) d.to = hm(v.to); if (v.place) d.place = String(v.place); return d; },
      vals: function (r) { var d = r.d; return { title: d.title, date: d.date, from: d.from, to: d.to, place: d.place }; } }; }
  document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-limp]'); if (!t) return; impRun(t.dataset.limp === 'meet' ? meetImpSpec() : actImpSpec(), t.dataset.w === 'open' ? '' : t.dataset.w); });
  document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-bgimp],[data-btimp],[data-lpimp]'); if (!t) return;
    if (t.hasAttribute('data-btimp')) return void impRun(btImpSpec()); if (t.hasAttribute('data-lpimp')) return void impRun(lpImpSpec());
    var w = t.dataset.bgimp; impRun(bldImpSpec(''), w === 'open' ? '' : w); });
  /* the search and the filter work on the drawn rows – typing never redraws Settings */
  function bgFilter(root) { root = root || document; var q = (BG.q || '').trim().toLowerCase(), st = BG.st || 'all', nb0 = 0, np = 0;
    [].forEach.call(root.querySelectorAll('.t-bgprop'), function (p) { var n = 0; [].forEach.call(p.querySelectorAll('[data-bgrow]'), function (r) { var ok = (!q || r.dataset.bgt.indexOf(q) >= 0) && (st === 'all' || r.dataset.bgs === st); r.hidden = !ok; if (ok) n++; });
      p.hidden = !n; if (n) { nb0 += n; np++; } if (q && n) p.classList.remove('shut'); else if (!q) p.classList.toggle('shut', BG.open[p.dataset.bgprop] === undefined ? root.querySelectorAll('.t-bgprop').length > 3 : !BG.open[p.dataset.bgprop]); });
    var c = root.querySelector('[data-bgcount]'); if (c) c.textContent = bCount([].filter.call(root.querySelectorAll('[data-bgrow]'), function (r) { return !r.hidden; }).map(function (r) { return S.recs[r.dataset.bgrow]; }).filter(function (r) { return r && r.d; }));
    var no = root.querySelector('.t-bgnone'); if (no) no.hidden = !!nb0; }
  document.addEventListener('input', function (e) { var t = e.target; if (t && t.matches && t.matches('[data-bgq]')) { BG.q = t.value; bgFilter(t.closest('.t-sheet') || document); } });
  document.addEventListener('change', function (e) { var t = e.target; if (t && t.matches && t.matches('[data-bgstsel]')) { BG.st = t.value; bgFilter(t.closest('.t-sheet') || document); } });
  document.addEventListener('toggle', function (e) { var d = e.target; if (d && d.dataset && d.dataset.bgsec) { if (d.dataset.bgsec === 'sh') BG.shOpen = d.open; else BG.lcOpen = d.open; } }, true);
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-bgmenu],[data-bgdl]'), m = document.querySelector('.t-bgmenu:not([hidden])');
    if (b) { var mm = b.parentNode.querySelector('.t-bgmenu'); if (m && m !== mm) m.hidden = true; mm.hidden = !mm.hidden; return; } if (m && !e.target.closest('.t-bgmenu')) m.hidden = true; else if (m && e.target.closest('.t-bgmenu button')) m.hidden = true; }, true);
  document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-bgst], [data-bgfold]'); if (!t) return; var root = t.closest('.t-sheet') || document;
    if (t.dataset.bgst) { BG.st = t.dataset.bgst; [].forEach.call(root.querySelectorAll('[data-bgst]'), function (b) { b.classList.toggle('on', b === t); }); bgFilter(root); return; }
    var p = t.closest('.t-bgprop'); p.classList.toggle('shut'); BG.open[t.dataset.bgfold] = !p.classList.contains('shut'); });
  new MutationObserver(function () { var l = document.querySelector('.t-sheet .t-bglist'); if (l && !l.__bgf) { l.__bgf = 1; bgFilter(l.closest('.t-sheet')); } }).observe(document.documentElement, { childList: true, subtree: true });

  /* ---------- the shared building register across teams (JP 2026-12-03 13:31, option 1): the buildings live in their own store on the
     server, encrypted with the register's own key; each linked team keeps that key in its record cfgregister (sealed with the team key, so only
     those who see LCC get it). With a register, bld records are read from and written to it; LCC, befaringer and projects stay in each team. ---------- */
  S.reg = null;   /* { rid, key, seq } */
  async function regKey() { var r = S.recs.cfgregister; if (!r || r.del || !r.d || !r.d.rid || !r.d.rk) { S.reg = null; return null; }
    if (S.reg && S.reg.rid === r.d.rid) return S.reg;
    try { S.reg = { rid: r.d.rid, key: await C.importKey('raw', ub64(r.d.rk), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']), seq: 0 }; } catch (e) { S.reg = null; } return S.reg; }
  async function regSeal(obj, id, R, k) { var iv = rnd(12); var ct = await C.encrypt({ name: 'AES-GCM', iv: iv, additionalData: TE.encode(id + '|' + (k || 'bld') + '|' + R.rid) }, R.key, TE.encode(JSON.stringify(obj))); return { iv: b64(iv), ct: b64(ct) }; }
  async function regOpen(r, R) { try { return JSON.parse(TD.decode(await C.decrypt({ name: 'AES-GCM', iv: ub64(r.iv), additionalData: TE.encode(r.id + '|' + (r.k || 'bld') + '|' + R.rid) }, R.key, ub64(r.ct)))); } catch (e) { return null; } }
  async function regPull(all) { var R = await regKey();
    LIX = null; if (!R || !regSees()) { Object.keys(S.recs).forEach(function (id) { if (S.recs[id] && S.recs[id].reg) delete S.recs[id]; }); return false; }
    var j = await api('reg/recs?since=' + (all ? 0 : R.seq)), ch = false;
    for (var i = 0; i < j.recs.length; i++) { var r = j.recs[i]; ch = true;
      LIX = null; S.recs[r.id] = r.del ? { id: r.id, k: r.k, v: r.v, t: r.t, by: r.by, del: 1, reg: 1 } : { id: r.id, k: r.k, v: r.v, t: r.t, by: r.by, d: await regOpen(r, R), reg: 1 };
      if (!S.recs[r.id].del && !S.recs[r.id].d) S.recs[r.id].locked = true; }
    R.seq = j.seq || R.seq; if (ch && window.TeamLcc) setTimeout(function () { window.TeamLcc.refresh(); }, 0); return ch; }
  async function regPut(id, data, del, quiet, kind) { var R = S.reg, cur = S.recs[id], k = kind || (cur && cur.k) || 'bld', body = { id: id, k: k, v: cur && cur.reg ? cur.v : 0 };
    if (del) body.del = true; else Object.assign(body, await regSeal(data, id, R, k));
    try { var res = await api('reg/rec', { method: 'PUT', body: body });
      LIX = null; S.recs[id] = del ? Object.assign({}, cur, { del: 1, v: res.v, reg: 1 }) : { id: id, k: k, v: res.v, t: res.t, by: S.me.email, d: data, reg: 1 };
      R.seq = Math.max(R.seq, res.seq - 1); if (window.TeamLcc) window.TeamLcc.refresh(); return true; }
    catch (err) { R.err = (err.status ? err.status + ' ' : '') + (err.message || ''); if (err.status === 409) await regPull(false).catch(function () {}); if (!quiet) toast(err.offline ? L('The shared building register needs a connection', 'Det felles byggregisteret trenger forbindelse') : failMsg(err)); return false; } }
  /* a team's own record, sent past the register (moving buildings in and out of it) */
  async function teamPutRaw(tid, key, epoch, id, kind, data, v) { var iv = rnd(12), ct = await C.encrypt({ name: 'AES-GCM', iv: iv, additionalData: TE.encode(id + '|' + kind + '|' + epoch) }, key, TE.encode(JSON.stringify(data)));
    return api('rec', { method: 'PUT', body: { id: id, k: kind, e: epoch, iv: b64(iv), ct: b64(ct), v: v || 0 }, tid: tid }); }
  async function teamOpenRaw(key, r) { try { return JSON.parse(TD.decode(await C.decrypt({ name: 'AES-GCM', iv: ub64(r.iv), additionalData: TE.encode(r.id + '|' + r.k + '|' + r.e) }, key, ub64(r.ct)))); } catch (e) { return null; } }
  /* the other teams where you are admin, with their keys if this device has them */
  async function regTeams() { var a = await api('teams'), q = await api('requests').catch(function () { return { teams: [] }; }), out = [];
    (a.teams || []).forEach(function (t) { if (t.id === S.tid || t.role !== 'admin') return; var k = (q.teams || []).filter(function (x) { return x.id === t.id; })[0]; out.push({ id: t.id, name: t.name || t.id, rq: k || null }); });
    for (var i = 0; i < out.length; i++) out[i].has = !!(out[i].rq && await rqKeys(out[i].rq).catch(function () { return null; }));
    return out; }
  /* this team's own buildings (and each one's LCC) into the shared register; a building number already there keeps the register's copy */
  async function regMoveMine() { var R = S.reg, n = 0, bad = 0, have = {}, gone = [];
    Object.keys(S.recs).forEach(function (id) { var x = S.recs[id]; if (x && x.reg && x.k === 'bld' && !x.del && x.d && x.d.bid) have[String(x.d.bid)] = id; });
    var mine = Object.keys(S.recs).map(function (id) { return S.recs[id]; }).filter(function (r) { return r && r.k === 'bld' && !r.reg && !r.del && r.d; });
    for (var i = 0; i < mine.length; i++) { var r = mine[i], v0 = r.v, keep = r.d.bid && have[String(r.d.bid)];
      if (!keep) { if (!(await regPut(r.id, r.d, false, true, 'bld'))) { bad++; continue; } keep = r.id; n++; }
      var L0 = S.recs['lc' + r.id.slice(2)], lid = 'lc' + keep.slice(2), lv = L0 && L0.v;
      if (L0 && !L0.reg && !L0.del && L0.d && !(lid !== L0.id && S.recs[lid] && !S.recs[lid].del)) { if (await regPut(lid, Object.assign({}, L0.d, { bid: keep }), false, true, 'lcc')) gone.push({ id: L0.id, k: 'lcc', v: lv, want: lid }); else bad++; }
      gone.push({ id: r.id, k: 'bld', v: v0, want: keep }); }
    var seen = await regHas(gone.map(function (g) { return g.want; }));
    for (var q = 0; q < gone.length; q++) { var g = gone[q]; if (seen.indexOf(g.want) < 0) { bad++; continue; } await api('rec', { method: 'PUT', body: { id: g.id, k: g.k, del: true, v: g.v } }).catch(function () {}); if (S.raw[g.id]) S.raw[g.id] = Object.assign({}, S.raw[g.id], { del: 1 }); }
    if (window.TeamLcc) window.TeamLcc.refresh();
    return { n: n, fail: bad ? L(bad + ' could not be moved (' + (R.err || '?') + ')', bad + ' kunne ikke flyttes (' + (R.err || '?') + ')') : '' }; }
  function regOn() { var c = S.recs.cfgregister; return !!(S.reg || (c && !c.del && c.d && c.d.rid)); }
  /* never delete a team's own copy before the register is seen holding it (JP 2026-12-03 15:12: two buildings were deleted in a team while the register stayed empty) */
  async function regHas(ids) { try { var j = await api('reg/recs?since=0'), got = {}; (j.recs || []).forEach(function (r) { if (!r.del) got[r.id] = 1; }); return ids.filter(function (id) { return got[id]; }); } catch (e) { return []; } }
  function regLocalN() { return regOn() ? Object.keys(S.recs).filter(function (id) { var x = S.recs[id]; return x && x.k === 'bld' && !x.reg && !x.del && x.d; }).length : 0; }
  async function regShare(sel) { var made = false, moved = 0, notes = [];
    if (!S.reg) { var rk = rnd(32), j = await api('reg/new', { method: 'POST', body: {} });
      if (!(await putRec('cfg', 'cfgregister', { rid: j.rid, rk: b64(rk) }, '', undefined, false, true))) throw new Error('cfgregister');
      await regKey(); made = true;
      var mm = await regMoveMine(); moved += mm.n; if (mm.fail) notes.push(mm.fail); }
    var cfg = S.recs.cfgregister.d;
    for (var t = 0; t < sel.length; t++) { var T = sel[t], keys = T.rq ? await rqKeys(T.rq, T.has ? '' : T.pass || '').catch(function () { return null; }) : null;
      if (!keys) { notes.push(L(T.name + ': open it once on this device, or type its passcode', T.name + ': åpne det én gang på denne enheten, eller skriv koden') ); continue; }
      var ep = T.rq.epoch, key = keys[ep];
      await api('reg/link', { method: 'POST', body: { rid: cfg.rid }, tid: T.id });
      await teamPutRaw(T.id, key, ep, 'cfgregister', 'cfg', cfg, 0).catch(async function (e) { if (e.status === 409) { var cur = (await api('recs?since=0', { tid: T.id })).recs.filter(function (x) { return x.id === 'cfgregister'; })[0]; if (cur) await teamPutRaw(T.id, key, ep, 'cfgregister', 'cfg', cfg, cur.v); } else throw e; });
      /* that team's own buildings move into the register (the same ids, so its LCCs and befaringer keep them); one with a building number already there is left out */
      var everything = (await api('recs?since=0', { tid: T.id })).recs, all = everything.filter(function (x) { return x.k === 'bld' && !x.del; }), have = {};
      Object.keys(S.recs).forEach(function (id) { var x = S.recs[id]; if (x && x.reg && !x.del && x.d && x.d.bid) have[String(x.d.bid)] = id; });
      for (var n = 0; n < all.length; n++) { var x = all[n], d = await teamOpenRaw(keys[x.e], x); if (!d) continue;
        var keepId = d.bid && have[String(d.bid)];
        if (!keepId && !S.recs[x.id]) { if (!(await regPut(x.id, d, false, true, 'bld'))) { notes.push(L(T.name + ': a building could not be moved (' + (S.reg.err || '?') + ')', T.name + ': et bygg kunne ikke flyttes (' + (S.reg.err || '?') + ')')); continue; } moved++; keepId = x.id; }
        if (!(await regHas([keepId])).length) { notes.push(L(T.name + ': a building was kept in its team – the register did not show it', T.name + ': et bygg ble beholdt i teamet – registeret viste det ikke')); continue; }
        await api('rec', { method: 'PUT', body: { id: x.id, k: 'bld', del: true, v: x.v }, tid: T.id }).catch(function () {});
        /* its LCC: under the building that stays (a building number already there keeps its own LCC, if it has one) */
        var lx = everything.filter(function (y) { return y.k === 'lcc' && !y.del && y.id === 'lc' + x.id.slice(2); })[0], lid = keepId ? 'lc' + keepId.slice(2) : '';
        if (lx && lid && !(S.recs[lid] && !S.recs[lid].del)) { var ld = await teamOpenRaw(keys[lx.e], lx); if (ld && (await regPut(lid, Object.assign({}, ld, { bid: keepId }), false, true, 'lcc')) && (await regHas([lid])).length) await api('rec', { method: 'PUT', body: { id: lx.id, k: 'lcc', del: true, v: lx.v }, tid: T.id }).catch(function () {}); } } }
    await regPull(true).catch(function () {}); return { made: made, moved: moved, notes: notes }; }
  async function regLeave() { var rs = Object.keys(S.recs).map(function (id) { return S.recs[id]; }).filter(function (r) { return r && r.reg && !r.del && r.d; }).sort(function (a, b) { return a.k === 'bld' ? -1 : b.k === 'bld' ? 1 : 0; });   /* buildings first, then their LCCs */
    await api('reg/unlink', { method: 'POST', body: {} });
    LIX = null; rs.forEach(function (r) { var w = S.raw[r.id]; if (w) S.recs[r.id] = { id: r.id, k: 'bld', v: w.v, del: 1 }; else delete S.recs[r.id]; }); S.reg = null; var keep = S.recs.cfgregister;   /* a building this team once had keeps its old mark's version */
    if (keep) await delRec('cfgregister'); S.reg = null;
    for (var i = 0; i < rs.length; i++) await putRec(rs[i].k, rs[i].id, rs[i].d, '', undefined, true, true);   /* the team keeps its own copy of every building and LCC */
    if (window.TeamLcc) window.TeamLcc.refresh(); }
  function regCard() { if (rank() < 3) return ''; var on = regOn(), RT = BG.regT;
    var out = '<div class="t-regc">';
    var ln = 0; if (on && ln) out += '<p class="t-small t-regwarn">' + L(ln + ' buildings in this team are not in the shared register yet – the other teams don’t see them. ', ln + ' bygg i dette teamet er ikke i det felles registeret ennå – de andre teamene ser dem ikke. ') + '<button class="t-btn sm" type="button" data-reg="move">' + L('Move them in', 'Flytt dem inn') + '</button></p>';
    if (on) out += '<p class="t-small">' + L('This team’s buildings are a register shared by ', 'Byggene i dette teamet er et register som deles av ') + (RT ? '<b>' + esc(RT.map(function (t) { return t.name; }).join(', ')) + '</b>' : L('several teams', 'flere team')) + '. ' + L('Each building’s LCC follows it; inspections and projects stay in each team.', 'LCC-en til hvert bygg følger med; befaringer og prosjekter blir i hvert team.') + '</p><div class="t-btns"><button class="t-btn ghost sm" type="button" data-reg="more">' + L('Share with more teams …', 'Del med flere team …') + '</button><button class="t-btn ghost sm" type="button" data-reg="leave">' + L('Stop sharing in this team', 'Slutt å dele i dette teamet') + '</button></div>';
    else out += '<p class="t-small">' + L('Teams that work on the same buildings can share one register: a building – and its LCC – changed in one team is changed in all of them. Inspections and projects stay in each team.', 'Team som jobber med de samme byggene kan dele ett register: et bygg – og LCC-en til det – som endres i ett team, endres i alle. Befaringer og prosjekter blir i hvert team.') + '</p><div class="t-btns"><button class="t-btn ghost sm" type="button" data-reg="more">' + L('Share the building register …', 'Del byggregisteret …') + '</button></div>';
    if (BG.regPick) { var P = BG.regPick; out += '<div class="t-regpick">' + (P.load ? '<p class="t-small">' + L('Looking in your teams …', 'Ser i teamene dine …') + '</p>' : !P.list.length ? '<p class="t-small">' + L('You are not admin in any other team.', 'Du er ikke admin i noe annet team.') + '</p>' :
      P.list.map(function (t, i) { var shared = RT && RT.some(function (x) { return x.id === t.id; }); return '<label class="t-switch t-regrow"><span><b>' + esc(t.name) + '</b>' + (shared ? '<small>' + L('Already shares it', 'Deler det allerede') + '</small>' : t.has || !t.rq ? '' : '<small>' + L('Its keys aren’t on this device – type its passcode:', 'Nøklene er ikke på denne enheten – skriv koden:') + ' <input type="password" data-regpass="' + i + '" autocomplete="off" class="t-regpass"></small>') + '</span><input type="checkbox" data-regsel="' + i + '"' + (shared ? ' checked disabled' : '') + '></label>'; }).join('') + '<div class="t-btns"><button class="t-btn sm" type="button" data-reg="go">' + (on ? L('Share with the chosen teams', 'Del med de valgte teamene') : L('Make the shared register', 'Lag det felles registeret')) + '</button><button class="t-btn ghost sm" type="button" data-reg="cancel">' + L('Cancel', 'Avbryt') + '</button></div>') + '</div>'; }
    return out + '</div>'; }
  async function regNames() { try { var j = await api('reg/teams'), a = await api('teams'), nm = {}; (a.teams || []).forEach(function (t) { nm[t.id] = t.name; }); BG.regT = (j.teams || []).map(function (id) { return { id: id, name: nm[id] || (id === S.tid ? ((S.me.team || {}).name || id) : L('a team you are not in', 'et team du ikke er med i')) }; }); if (S.sheet) settingsSheet(); } catch (e) {} }
  document.addEventListener('click', async function (e) { var t = e.target.closest && e.target.closest('[data-reg]'); if (!t || rank() < 3) return; var a = t.dataset.reg, again = function () { if (S.sheet) settingsSheet(); };
    if (a === 'cancel') { BG.regPick = null; again(); return; }
    if (a === 'move') { busy(t, true); try { await regKey(); var mv = await regMoveMine(); await regPull(true).catch(function () {}); toast(L(mv.n + ' buildings moved into the shared register', mv.n + ' bygg flyttet inn i det felles registeret') + (mv.fail ? ' – ' + mv.fail : '')); } catch (x) { toast(failMsg(x)); } again(); draw(); return; }
    if (a === 'more') { BG.shOpen = true; BG.regPick = { load: 1, list: [] }; again(); try { BG.regPick = { list: await regTeams() }; } catch (x) { BG.regPick = null; toast(failMsg(x)); } again(); return; }
    if (a === 'go') { var P = BG.regPick; if (!P) return; var sel = P.list.filter(function (q, i) { var c = document.querySelector('[data-regsel="' + i + '"]'), p = document.querySelector('[data-regpass="' + i + '"]'); q.pass = p ? p.value : ''; return c && c.checked && !c.disabled; });
      if (!S.reg && !sel.length && !(await sure(L('Make a shared register with only this team for now? You can add teams later.', 'Lage et felles register med bare dette teamet foreløpig? Du kan legge til team senere.')))) return;
      busy(t, true);
      try { var r = await regShare(sel); BG.regPick = null; await regNames(); toast(L('The building register is shared', 'Byggregisteret er delt') + (r.moved ? L(' – ' + r.moved + ' buildings moved in', ' – ' + r.moved + ' bygg flyttet inn') : '') + (r.notes.length ? '. ' + r.notes.join(' · ') : '')); draw(); }
      catch (x) { busy(t, false); toast(failMsg(x)); } again(); return; }
    if (a === 'leave') { if (!(await sure(L('Stop sharing the building register in this team? The team keeps its own copy of every building; the other teams keep the shared register.', 'Slutte å dele byggregisteret i dette teamet? Teamet beholder sin egen kopi av hvert bygg; de andre teamene beholder det felles registeret.')))) return;
      busy(t, true); try { await regLeave(); BG.regT = null; toast(L('This team has its own building register again', 'Teamet har sitt eget byggregister igjen')); } catch (x) { toast(failMsg(x)); } again(); draw(); } });
  /* ---------- buildings everywhere (JP 2026-12-03 12:53, preview approved 13:31): one picker with search, a ⋯ menu (open, edit, status, delete),
     an edit sheet and the building's own page – used by Settings → Bygg, LCC, Befaring and Documentation ---------- */
  var BST = { ib: ['In use', 'I bruk', 'ok'], ub: ['Under construction', 'Under bygging', 'plan'], so: ['Sold', 'Solgt', 'na'], rv: ['Demolished', 'Revet', 'bad'], uv: ['Under assessment', 'Under vurdering', 'soon'] };   /* uv: a building you think of buying (Kjøp og salg, 2026-12-04) */
  function bst(d) { return d && BST[d.st] ? d.st : 'ib'; }
  function bstTag(d) { var q = BST[bst(d)]; return '<span class="stt stt-' + q[2] + '">' + esc(L(q[0], q[1])) + '</span>'; }
  function bGone(d) { return /^(so|rv)$/.test(bst(d)); }
  function bLabel(d) { return (d.bn || L('Building', 'Bygg')) + (d.bid ? ' · ' + d.bid : ''); }
  /* the name a building has on every page: address · its own name (audit 2026-12-05: four different ones) – the name alone when it is the address, or the same words twice */
  function bTitle(d) { var a = String(d.adr || d.en || '').trim(), n = String(d.bn || '').trim(); return a && n && n.toLowerCase() !== a.toLowerCase() ? a + ' · ' + n : a || n || bLabel(d); }
  /* «3 bygg på 2 eiendommer» the same way everywhere: only buildings with a property number make a property; the rest are said */
  function bCount(rs) { var p = {}, no = 0; rs.forEach(function (r) { if (r.d.eid) p[r.d.eid] = 1; else no++; }); var n = rs.length, np = Object.keys(p).length;
    return (n === 1 ? L('1 building', '1 bygg') : L(n + ' buildings', n + ' bygg')) + (np ? L(' on ', ' på ') + (np === 1 ? L('1 property', '1 eiendom') : L(np + ' properties', np + ' eiendommer')) : '') + (no && np ? ' · ' + L(no + ' without a property number', no + ' uten eiendomsnummer') : ''); }
  function bldSorted() { return list('bld').sort(function (a, b) { return String(a.d.en || a.d.eid || '').localeCompare(String(b.d.en || b.d.eid || ''), 'nb') || String(a.d.bid || '').localeCompare(String(b.d.bid || ''), 'nb', { numeric: true }); }); }
  function bHl(v, q) { v = String(v == null ? '' : v); if (!q) return esc(v); var i = v.toLowerCase().indexOf(q.toLowerCase()); return i < 0 ? esc(v) : esc(v.slice(0, i)) + '<mark>' + esc(v.slice(i, i + q.length)) + '</mark>' + esc(v.slice(i + q.length)); }
  function bHit(d, q) { if (!q) return true; q = q.toLowerCase(); return [d.bn, d.bid, d.eid, d.en, d.adr, d.gb].some(function (v) { return String(v || '').toLowerCase().indexOf(q) >= 0; }); }
  function bRecent() { try { return JSON.parse(localStorage.getItem('team.bldrec.' + S.tid) || '[]').filter(function (id) { var r = S.recs[id]; return r && !r.del && r.d; }); } catch (e) { return []; } }
  function bUsedNow(id) { var r = bRecent().filter(function (x) { return x !== id; }); r.unshift(id); try { localStorage.setItem('team.bldrec.' + S.tid, JSON.stringify(r.slice(0, 5))); } catch (e) {} }
  var BKO = null;   /* the open picker or menu: { el, opt } – Team waits with its redraw while one is open */
  function bkClose() { if (!BKO) return; var o = BKO; BKO = null; o.el.remove(); if (S.drawLater) { S.drawLater = false; draw(); } }
  window.__bkOpen = function () { return !!(BKO && BKO.el.isConnected); };
  document.addEventListener('pointerdown', function (e) { if (BKO && !BKO.el.contains(e.target) && !(BKO.anchor && BKO.anchor.contains(e.target))) bkClose(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && BKO) { e.stopPropagation(); bkClose(); } }, true);
  function bkItem(r, q, cur) { var d = r.d, u = S.recs['lc' + r.id.slice(2)]; return '<button type="button" class="t-bkpi' + (r.id === cur ? ' cur' : '') + '" data-bkpick="' + r.id + '"><span class="t-bkpt"><b>' + bHl(d.bn || L('Building', 'Bygg'), q) + (d.bid ? ' · ' + bHl(d.bid, q) : '') + '</b><small>' + [d.adr ? bHl(d.adr, q) : '', esc(btLabel(d)), d.bta ? nf0(d.bta) + ' m²' : '', u && !u.del && u.d ? 'LCC' : ''].filter(Boolean).join(' · ') + '</small></span>' + (bGone(d) ? bstTag(d) : '') + '</button>'; }
  function bkList(q, opt) { var all = bldSorted(), cur = opt.cur || '', out = '', bs = all.filter(function (r) { return bHit(r.d, q) && (opt.gone || !bGone(r.d) || r.id === cur); });
    if (!q) { var rc = bRecent().map(function (id) { return S.recs[id]; }).filter(function (r) { return r && r.k === 'bld' && (opt.gone || !bGone(r.d)); }).slice(0, 3); if (rc.length && all.length > 6) out += '<p class="t-bkph"><span>' + L('Used last', 'Sist brukt') + '</span></p>' + rc.map(function (r) { return bkItem(r, '', cur); }).join(''); }
    var g = {}, ord = []; bs.forEach(function (r) { var k = String(r.d.eid || '') || '-'; if (!g[k]) { g[k] = []; ord.push(k); } g[k].push(r); });
    ord.forEach(function (k) { out += '<p class="t-bkph"><span>' + bHl(g[k][0].d.en || (k === '-' ? L('Without property number', 'Uten eiendomsnummer') : k), q) + (k !== '-' ? ' · ' + bHl(k, q) : '') + '</span><span>' + g[k].length + '</span></p>' + g[k].map(function (r) { return bkItem(r, q, cur); }).join(''); });
    if (!ord.length) out += '<p class="t-small t-bknone">' + (all.length ? L('No building fits “' + q + '”.', 'Ingen bygg passer «' + q + '».') : L('No buildings in the register yet.', 'Ingen bygg i registeret ennå.')) + '</p>';
    if (q && opt.allowNew && !all.some(function (r) { return [r.d.bn, r.d.adr, r.d.en].some(function (v) { return String(v || '').toLowerCase() === q.toLowerCase(); }); })) out += '<button type="button" class="t-bkpi t-bknew" data-bknew><span class="t-bkpt"><b>' + esc(L('+ New building “' + q + '”', '+ Nytt bygg «' + q + '»')) + '</b><small>' + L('Added to the building register when you save', 'Legges i byggregisteret når du lagrer') + '</small></span></button>';
    return out; }
  /* the picker: put in `wrap` (position: relative), with its own search field – or, with opt.input, under a field of the form that searches as you type */
  function bldPick(wrap, opt) { bkClose(); opt = opt || {}; docsReady();
    var el = document.createElement('div'); el.className = 't-bkpop'; el.setAttribute('role', 'listbox');
    el.innerHTML = (opt.input ? '' : '<span class="t-bkq">' + ic('search') + '<input type="search" placeholder="' + esc(L('Search address, building number, property …', 'Søk adresse, byggnummer, eiendom …')) + '" aria-label="' + esc(L('Search the buildings', 'Søk i byggene')) + '"></span>') + '<div class="t-bkl"></div>' +
      (opt.input ? '' : '<div class="t-bkf"><label class="t-bkgone"><input type="checkbox"' + (opt.gone ? ' checked' : '') + '> ' + L('Show sold and demolished', 'Vis solgte og revne') + '</label>' + (opt.onNew && canDo('bld') ? '<button type="button" class="t-inlink" data-bkadd>' + L('+ New building', '+ Nytt bygg') + '</button>' : '') + '</div>');
    wrap.appendChild(el); BKO = { el: el, opt: opt, anchor: opt.input || wrap.querySelector('button') };
    var inp = opt.input || el.querySelector('.t-bkq input'), l = el.querySelector('.t-bkl');
    var paint = function () { l.innerHTML = bkList(String(inp.value || '').trim(), opt); };
    paint(); if (!opt.input) setTimeout(function () { inp.focus(); }, 0);
    el.__paint = paint; if (opt.input && !opt.input.__bk) { opt.input.__bk = 1; opt.input.addEventListener('input', function () { if (BKO && BKO.el.__paint) BKO.el.__paint(); else bldPick(wrap, opt); }); } else if (!opt.input) inp.addEventListener('input', paint);
    var gc = el.querySelector('.t-bkgone input'); if (gc) gc.addEventListener('change', function () { opt.gone = gc.checked; paint(); });
    el.addEventListener('mousedown', function (e) { if (opt.input && !e.target.closest('input')) e.preventDefault(); });   /* the field keeps the cursor */
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-bkpick]'); if (b) { var id = b.dataset.bkpick; bUsedNow(id); bkClose(); opt.onPick && opt.onPick(id, S.recs[id] && S.recs[id].d); return; }
      if (e.target.closest('[data-bknew]')) { var q = String(inp.value || '').trim(); bkClose(); opt.onNewName && opt.onNewName(q); return; }
      if (e.target.closest('[data-bkadd]')) { bkClose(); opt.onNew && opt.onNew(); } });
    return el; }
  /* ⋯ for one building: open it, edit, status, delete (admins by default – the Roles card decides) */
  function bldMenu(wrap, id, opt) { bkClose(); opt = opt || {}; var r = S.recs[id]; if (!r || !r.d) return; var d = r.d, cb = canDo('bld');
    var el = document.createElement('div'); el.className = 't-bkmenu'; el.setAttribute('role', 'menu');
    el.innerHTML = (opt.from === 'page' ? '' : '<button type="button" data-bka="open">' + ic('bld') + L('Open the building', 'Åpne bygget') + '</button>') +
      (cb ? '<button type="button" data-bka="edit">' + ic('pen') + L('Edit the building …', 'Endre bygg …') + '</button><p class="t-bkmh">' + (opt.lcc ? L('The building’s status', 'Byggets status') : L('Status', 'Status')) + '</p><div class="t-bkst">' + Object.keys(BST).map(function (k) { return '<button type="button" data-bks="' + k + '"' + (bst(d) === k ? ' class="on"' : '') + '>' + esc(L(BST[k][0], BST[k][1])) + '</button>'; }).join('') + '</div>' : '') +
      (opt.lcc ? '<p class="t-bkmh">' + L('The LCC’s status', 'LCC-ens status') + '</p><div class="t-bkst">' + [['utkast', 'Draft', 'Utkast'], ['til', 'For approval', 'Til godkjenning'], ['ok', 'Approved', 'Godkjent']].map(function (q) { return '<button type="button" data-bkl="' + q[0] + '"' + (opt.lcc.st === q[0] ? ' class="on"' : '') + (opt.lcc.can ? '' : ' disabled') + '>' + esc(L(q[1], q[2])) + '</button>'; }).join('') + '</div>' : '') +
      (canDo('delbld') ? '<hr><button type="button" class="t-danger" data-bka="del">' + ic('trash') + L('Delete the building …', 'Slett bygg …') + '</button>' : '');
    if (!el.querySelector('button')) return;
    wrap.appendChild(el); BKO = { el: el, opt: opt, anchor: wrap.querySelector('[data-bkm], .t-bkmore, button') };
    el.addEventListener('click', async function (e) { var lb = e.target.closest('[data-bkl]'); if (lb) { bkClose(); if (opt.lcc && opt.lcc.can && opt.lcc.set) opt.lcc.set(lb.dataset.bkl); return; } var s = e.target.closest('[data-bks]'), a = e.target.closest('[data-bka]'); if (!s && !a) return; bkClose();
      if (s) { var old = bst(d); if (s.dataset.bks === old) return; if (await putRec('bld', id, Object.assign({}, d, { st: s.dataset.bks }), '', undefined, false, true)) { bldChanged(); undoToast(L(bLabel(d) + ' is now “' + BST[s.dataset.bks][0] + '”', bLabel(d) + ' er nå «' + BST[s.dataset.bks][1] + '»') + (bGone({ st: s.dataset.bks }) ? L(' – hidden in the pickers', ' – skjult i velgerne') : ''), async function () { var cur = S.recs[id]; if (cur && cur.d) { await putRec('bld', id, Object.assign({}, cur.d, { st: old }), '', undefined, false, true); bldChanged(); } }); } return; }
      var k = a.dataset.bka;
      if (k === 'open') { location.hash = '#bg=' + id; return; }
      if (k === 'edit') { if (opt.from === 'set') { BG.ed = id; BG.add = false; if (S.sheet) settingsSheet(); return; } bldEdit(id); return; }
      if (k === 'del') bldDel(id, opt.from === 'page' ? function () { location.hash = '#lcc'; } : null); });
    return el; }
  function bldChanged() { if (window.TeamLcc) window.TeamLcc.refresh(); if (S.sheet && S.sheet.querySelector('.t-settabs')) settingsSheet(); else draw(); }
  function bldEdit(id) { var r = id ? S.recs[id] : null; openSheet('<h2>' + (r ? L('Edit the building', 'Endre bygg') : L('New building', 'Nytt bygg')) + '</h2><p class="t-small">' + L('The change shows everywhere the building is used: LCC, inspections and projects.', 'Endringen gjelder overalt bygget brukes: LCC, befaringer og prosjekter.') + '</p>' + bldForm(r ? r.d : {}, id || '', 'bk'), 't-isheet'); }
  async function bldSave(box, ns) { var id = box.dataset.bgid, d = bldVals(box), err = box.querySelector('.t-bgerr');
    if (!d.bid && !d.bn) { err.textContent = L('Write the building number or a name.', 'Skriv byggnummer eller et navn.'); return false; }
    var nwp = box.querySelector('.t-bfnew'); if (nwp && !nwp.hidden && !d.eid) { err.textContent = L('Write the new property’s number.', 'Skriv eiendomsnummeret for den nye eiendommen.'); return false; }
    if (d.eid && !d.en) { var hp = bProps().filter(function (q) { return q.eid === d.eid; })[0]; if (hp) d.en = hp.en; }
    if (d.bid && list('bld').some(function (r) { return r.id !== id && String(r.d.bid || '') === d.bid; })) { err.textContent = L('That building number is already in the list.', 'Det byggnummeret finnes allerede i lista.'); return false; }
    var nid = id || ('bd' + rid()); if (await putRec('bld', nid, Object.assign({}, id && S.recs[id] ? S.recs[id].d : {}, d), '', undefined, false, true)) { bUsedNow(nid); return nid; } return false; }
  /* a building made from a befaring or a project that wasn't in the register yet */
  async function bldAdd(d) { if (!canDo('bld')) return ''; var b = String(d.bid || '').trim(); var have = b && list('bld').filter(function (r) { return String(r.d.bid || '') === b; })[0]; if (have) return have.id;
    var nid = 'bd' + rid(); var nd = { eid: d.eid || '', en: d.en || '', bid: b, bn: d.bn || L('Building', 'Bygg'), adr: d.adr || '', gb: d.gb || '', bta: +d.bta || 0, bra: +d.bra || 0, type: d.type || '', ns: /^\d{3}$/.test(d.ns || '') ? d.ns : '', year: d.year || '', st: 'ib' };
    if (await putRec('bld', nid, nd, '', undefined, false, true)) { bUsedNow(nid); if (window.TeamLcc) window.TeamLcc.refresh(); return nid; } return ''; }
  async function bldDel(id, after) { var r = S.recs[id]; if (!r || !r.d || !canDo('delbld')) return; var u = bldUse(r.d), lid = 'lc' + r.id.slice(2), lc = S.recs[lid], hasL = lc && !lc.del && lc.d;
    var msg = L('Delete ', 'Slette ') + bLabel(r.d) + '? ' + (u.i || u.p || hasL ? L('Used in ', 'Brukt i ') + [u.i ? u.i + ' ' + L('inspection(s)', 'befaring(er)') : '', u.p ? u.p + ' ' + L('project(s)', 'prosjekt(er)') : '', hasL ? L('an LCC (deleted with it)', 'en LCC (slettes med det)') : ''].filter(Boolean).join(', ') + '. ' + L('Inspections and projects keep the name and number.', 'Befaringer og prosjekter beholder navnet og nummeret.') : L('It is not used anywhere.', 'Det er ikke brukt noe sted.'));
    if (!(await sure(msg))) return; var keepD = r.d, keepL = hasL ? lc.d : null;
    if (await delRec(r.id)) { if (keepL) await delRec(lid); bldChanged(); if (after) after();
      undoToast(L('Building deleted', 'Bygget er slettet'), async function () { await putRec('bld', r.id, keepD, '', undefined, false, true); if (keepL) await putRec('lcc', lid, keepL, '', undefined, false, true); bldChanged(); }); } }
  document.addEventListener('click', async function (e) { var t = e.target.closest && e.target.closest('[data-bkm], [data-bk]'); if (!t) return;
    if (t.dataset.bkm) { e.preventDefault(); if (BKO && BKO.el.classList.contains('t-bkmenu') && BKO.el.parentNode === t.parentNode) { bkClose(); return; } bldMenu(t.parentNode, t.dataset.bkm, { from: t.dataset.bkfrom || '' }); return; }
    if (t.dataset.bk === 'cancel') { closeSheet(); return; }
    if (t.dataset.bk === 'save') { busy(t, true); var nid = await bldSave(t.closest('.t-bgform'), 'bk'); if (nid) { closeSheet(); bldChanged(); toast(L('The building is saved', 'Bygget er lagret')); } else busy(t, false); } });
  function nf0(v) { return Math.round(+v || 0).toLocaleString(nb ? 'nb-NO' : 'en-GB'); }
  function bldVals(box) { var v = function (n) { var i = box.querySelector('[name=' + n + ']'); return i ? i.value.trim() : ''; }, num = function (n) { return +v(n).replace(/\s/g, '').replace(',', '.') || 0; };
    var o = { eid: v('eid'), en: v('en'), bid: v('bid'), bn: v('bn'), adr: v('adr'), gb: v('gb'), bta: num('bta'), bra: num('bra'), type: v('type'), year: v('year'), st: v('st') || 'ib', ns: v('ns') };
    ['kom', 'knr', 'post', 'area'].forEach(function (k) { var x = v(k); if (x) o[k] = x; }); if (o.ns) o.type = btName(o.ns) || o.type; if (!o.adr && o.en) o.adr = ''; var rs = box.querySelector('[name=resp]'); if (rs) o.resp = rs.value; return o; }
  document.addEventListener('change', async function (e) { var t = e.target; if (!t.matches || !t.matches('[data-bgopen]')) return; try { var j = await api('lccopen', { method: 'POST', body: { open: t.checked } }); S.acc.lcc = j.lcc; toast(t.checked ? L('Maintenance (with LCC) is open to the team', 'Vedlikehold (med LCC) er åpent for teamet') : L('Maintenance (with LCC) is for admins only', 'Vedlikehold (med LCC) er bare for admins')); await pull(true).catch(function () {}); draw(); } catch (x) { t.checked = !t.checked; toast(failMsg(x)); } });
  document.addEventListener('click', async function (e) {
    var t = e.target.closest && e.target.closest('[data-bg]'); if (!t) return; if (!canDo(t.dataset.bg === 'del' ? 'delbld' : 'bld')) return; var a = t.dataset.bg, again = function () { if (S.sheet) settingsSheet(); };
    if (a === 'add') { BG.add = true; BG.ed = ''; again(); return; }
    if (a === 'cancel') { BG.add = false; BG.ed = ''; again(); return; }
    if (a === 'ed') { BG.ed = t.dataset.id; BG.add = false; again(); return; }
    if (a === 'save') { busy(t, true); if (await bldSave(t.closest('.t-bgform'), 'bg')) { BG.add = false; BG.ed = ''; if (window.TeamLcc) window.TeamLcc.refresh(); again(); } else busy(t, false); return; }
    if (a === 'seed') { var c = bldCands(), n = 0; busy(t, true); for (var i = 0; i < c.length; i++) if (await putRec('bld', 'bd' + rid(), { eid: c[i].eid, en: c[i].en, bid: c[i].bid, bn: c[i].bn || L('Building', 'Bygg'), bta: 0, bra: 0, type: '', year: '' }, '', undefined, true, true)) n++; toast(L(n + ' buildings added', n + ' bygg lagt til')); if (window.TeamLcc) window.TeamLcc.refresh(); again(); return; }
    if (a === 'del') { bldDel(t.dataset.id); return; }
  });
  /* Documentation: a project picks one or more buildings from the register (JP 2026-12-03 13:31); the first fills the project's building and
     property fields (used in the file names as today), the others go into bx – the building's page lists the project under each of them */
  function dcBldField(p) { if (!regSees() || (!list('bld').length && !canDo('bld'))) return '';
    return '<div class="t-bkfield dc-bkf" data-dcbld data-b0="' + esc(p.bid || '') + '" data-bx="' + esc(p.bx || '') + '"><span class="dc-bkl">' + esc(L('Buildings', 'Bygg')) + '</span><div class="t-bkchips"></div><span class="t-bkq">' + ic('search') + '<input data-dcbkq autocomplete="off" placeholder="' + esc(L('Search the building register …', 'Søk i byggregisteret …')) + '"></span><input type="hidden" name="bx" value="' + esc(p.bx || '') + '"><span class="t-bknote"></span></div>'; }
  function dcbRecs(el) { return (el.__ch || []).map(function (id) { return S.recs[id]; }).filter(function (r) { return r && r.d; }); }
  function dcbPaint(el, fill) { var rs = dcbRecs(el), f = el.closest('form');
    el.querySelector('.t-bkchips').innerHTML = rs.map(function (r) { return '<span class="t-bkchip">' + esc(bLabel(r.d)) + '<button type="button" data-dcbrm="' + r.id + '" aria-label="' + esc(L('Remove', 'Fjern')) + '">×</button></span>'; }).join('');
    el.querySelector('[data-dcbkq]').placeholder = rs.length ? L('+ Add another building …', '+ Legg til et bygg til …') : L('Search the building register …', 'Søk i byggregisteret …');
    if (f) { var b = rs[0] ? rs[0].d : null; if (fill && b) [['bid', b.bid], ['bname', b.bn], ['pid', b.eid], ['pname', b.en]].forEach(function (q) { if (f[q[0]]) { f[q[0]].value = q[1] || ''; f[q[0]].classList.add('t-bkfill'); } }); if (f.bx) f.bx.value = rs.slice(1).map(function (r) { return r.d.bid; }).filter(Boolean).join(', '); }
    var mix = {}; rs.forEach(function (r) { mix[r.d.eid || '-'] = 1; }); var no = el.querySelector('.t-bknote'), many = Object.keys(mix).length > 1;
    no.className = 't-bknote' + (many ? ' warn' : ''); no.textContent = many ? L('The buildings are on different properties – usually that is two projects.', 'Byggene ligger på ulike eiendommer – vanligvis er det to prosjekter.') : rs.length > 1 ? L('The project is for several buildings – a file takes the building number of the building it belongs to.', 'Prosjektet gjelder flere bygg – en fil får byggnummeret til bygget den hører til.') : rs.length ? L('The project sits under the building, and its numbers go into the file names.', 'Prosjektet havner under bygget, og numrene brukes i filnavnene.') : ''; }
  function dcbInit(el) { if (el.__ch) return; var byNo = function (n) { n = String(n || '').trim(); var r = n && list('bld').filter(function (x) { return String(x.d.bid || '') === n; })[0]; return r ? r.id : ''; };
    el.__ch = [byNo(el.dataset.b0)].concat(String(el.dataset.bx || '').split(/\s*,\s*/).map(byNo)).filter(Boolean);
    var pre = ''; try { pre = sessionStorage.getItem('team.newbld') || ''; sessionStorage.removeItem('team.newbld'); } catch (e) {}
    if (pre && !el.__ch.length && S.recs[pre]) { el.__ch = [pre]; dcbPaint(el, true); } else dcbPaint(el, false); }
  new MutationObserver(function () { [].forEach.call(document.querySelectorAll('[data-dcbld]'), dcbInit); }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('focusin', function (e) { var t = e.target; if (!t || !t.matches || !t.matches('[data-dcbkq]')) return; var el = t.closest('[data-dcbld]'); dcbInit(el);
    var add = function (id) { if (!id) return; if (el.__ch.indexOf(id) < 0) el.__ch.push(id); t.value = ''; dcbPaint(el, el.__ch[0] === id || el.__ch.length === 1); };
    bldPick(t.closest('.t-bkq'), { input: t, allowNew: canDo('bld'), onPick: add, onNewName: function (q) { bldOver({ bn: q, adr: q }, add); } }); });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-bgdf]'); if (!b) return; S.bgdf = b.dataset.bgdf; S.lastHtml = ''; draw(); });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-dcbrm]'); if (!b) return; var el = b.closest('[data-dcbld]'), was0 = el.__ch[0] === b.dataset.dcbrm; el.__ch = el.__ch.filter(function (x) { return x !== b.dataset.dcbrm; }); dcbPaint(el, was0); });
  /* a building's own page (#bg=<id>, JP 2026-12-03 13:31): the building is the fixed thing – its projects in Documentation, its inspections and its LCC hang under it */
  function viewBld(id) { var r = S.recs[id]; docsReady();   /* its status tags and the projects come with Documentation's styles */
    if (!r || r.del || !r.d || r.k !== 'bld') return topBar() + '<div class="t-card"><p class="t-empty">' + L('This building is not here (any more) – it may have been deleted, or you have no access to the register.', 'Dette bygget finnes ikke (lenger) – det kan være slettet, eller du har ikke tilgang til registeret.') + '</p></div>';
    var d = r.d, b = String(d.bid || ''), ps = b ? bldProjects(b) : [], ins = list('insp').filter(function (x) { return x.d.v === 2 && (x.d.bld === id || (b && String(x.d.bid || '') === b)); }).sort(function (a, c) { return String(c.d.date || '').localeCompare(String(a.d.date || '')); });
    var lc = S.recs['lc' + id.slice(2)], hasL = lc && !lc.del && lc.d && lc.d.st, lst = hasL && lc.d.st.ST ? lc.d.st.ST.s : '', ins0 = ins[0], tg3 = ins0 ? list('inf').filter(function (f) { return f.d.pi === ins0.id && String(f.d.tg) === '3'; }).length : 0;
    var lcN = { utkast: L('Draft', 'Utkast'), til: L('For approval', 'Til godkjenning'), ok: L('Approved', 'Godkjent') }[lst] || L('Draft', 'Utkast');
    var out = topBar() + '<div class="t-bgpage"><p class="t-kick">' + esc(L('Building', 'Bygg') + (d.eid ? ' · ' + L('Property ', 'Eiendom ') + d.eid : '') + (d.en ? ' ' + d.en : '')) + '</p>' +
      '<div class="t-bghead"><h1>' + esc(bTitle(d)) + '</h1>' + bstTag(d) + '<span class="t-bkw t-bghm"><button class="t-bkmore" type="button" data-bkm="' + id + '" data-bkfrom="page" aria-label="' + esc(L('More for the building', 'Mer for bygget')) + '">⋯</button></span></div>' +
      '<p class="t-bglive">' + [d.bid ? esc(L('building ', 'bygg ') + d.bid) : '', esc(btLabel(d)), d.year ? esc(d.year) : '', d.bta ? nf0(d.bta) + ' m² BTA' : '', d.gb ? 'gnr/bnr ' + esc(d.gb) : '', d.resp && S.members.some(function (m) { return m.email === d.resp; }) ? esc(L('responsible: ', 'ansvarlig: ') + nameOf(d.resp)) : '', '<b>' + L(ps.length + (ps.length === 1 ? ' project' : ' projects'), ps.length + (ps.length === 1 ? ' prosjekt' : ' prosjekter')) + '</b>', '<b>' + L(ins.length + (ins.length === 1 ? ' inspection' : ' inspections'), ins.length + (ins.length === 1 ? ' befaring' : ' befaringer')) + '</b>', hasL && lccSees() ? '<button class="t-inlink" type="button" data-act="bldlcc" data-id="' + id + '">LCC</button>' : hasL ? 'LCC' : ''].filter(Boolean).join(' · ') + '</p>' +
      '<div class="t-bgtiles"><div class="t-bgtile"><small>' + L('Projects', 'Prosjekter') + '</small><b class="tnum">' + ps.length + '</b></div><div class="t-bgtile"><small>' + L('Inspections', 'Befaringer') + '</small><b class="tnum">' + ins.length + '</b><small>' + (ins0 && ins0.d.date ? L('last ', 'sist ') + esc(fmtDate(ins0.d.date)) : '') + '</small></div>' +
      '<div class="t-bgtile"><small>' + L('TG3 in the last inspection', 'TG3 i siste befaring') + '</small><b class="tnum">' + tg3 + '</b></div>' + (lccSees() ? '<button type="button" class="t-bgtile t-bgtilego" data-act="bldlcc" data-id="' + id + '"><small>LCC</small><b>' + (hasL ? esc(lcN) : '–') + '</b><small>' + (hasL ? L('Open the LCC ›', 'Åpne LCC-en ›') : L('Make its LCC ›', 'Lag LCC-en ›')) + '</small></button>' : '<div class="t-bgtile"><small>LCC</small><b>' + (hasL ? esc(lcN) : '–') + '</b></div>') + '</div>';   /* the tile opens it (JP 2026-12-03 20:24 "I cannot go to lcc") */
    var item = function (href, name, sub, tag) { return '<li><a class="t-row" href="' + href + '"><span class="grow"><span>' + esc(name) + '</span><small>' + sub + '</small></span>' + (tag || '') + '</a></li>'; };
    var dsee = dtabsOn().length && sees('docs'), isee = pageOn('insp') && sees('insp');
    if (planOn() && !window.TeamVh) planLoad().then(function () { if (location.hash === '#bg=' + id) { S.lastHtml = ''; draw(); } });
    out += bldNextCard(id) + '<div class="t-bggrid">';
    if (dsee) out += '<section class="t-card"><div class="t-bgch"><p class="t-h">' + L('Projects in Documentation', 'Prosjekter i Dokumentasjon') + '</p>' + (canDo('newp') ? '<button class="t-btn tonal sm" type="button" data-act="bldnewp" data-id="' + id + '">' + L('+ New project', '+ Nytt prosjekt') + '</button>' : '') + '</div><ul class="t-list">' +
      (ps.length ? ps.map(function (p) { var oth = String(p.bx || '').split(/\s*,\s*/).filter(Boolean).concat(p.bid && p.bid !== b ? [p.bid] : []).filter(function (x) { return x !== b; }); return item((p.req ? '#dr=' : '#dc=') + p.id, p.name, esc([p.no, p.req ? L('requirements – not started', 'krav – ikke startet') : '', oth.length ? L('also building ', 'også bygg ') + oth.join(', ') : '', p.made ? L('made ', 'laget ') + fmtDate(p.made.slice(0, 10)) : ''].filter(Boolean).join(' · '))); }).join('') : '<li class="t-empty">' + L('No projects for this building yet.', 'Ingen prosjekter for dette bygget ennå.') + '</li>') + '</ul></section>';
    if (isee) out += '<section class="t-card"><div class="t-bgch"><p class="t-h">' + L('Inspections', 'Befaringer') + '</p>' + (canA('insp') ? '<button class="t-btn tonal sm" type="button" data-act="bldnewi" data-id="' + id + '">' + L('+ New inspection', '+ Ny befaring') + '</button>' : '') + '</div><ul class="t-list">' +
      (ins.length ? ins.map(function (x) { var nf = list('inf').filter(function (f) { return f.d.pi === x.id; }).length; return item('#in=' + x.id, x.d.name || L('Inspection', 'Befaring'), esc([x.d.date ? fmtDate(x.d.date) : '', nf ? L(nf + ' findings', nf + ' funn') : ''].filter(Boolean).join(' · ')), x.d.st === 'done' ? '<span class="stt stt-ok">' + L('Done', 'Ferdig') + '</span>' : x.d.st === 'go' ? '<span class="stt stt-soon">' + L('In progress', 'Under arbeid') + '</span>' : ''); }).join('') : '<li class="t-empty">' + L('No inspections of this building yet.', 'Ingen befaringer av dette bygget ennå.') + '</li>') + '</ul></section>';
    if (dsee) out += bldDocCard(id, ins0);
    if ((sees('drift') && pageOn('dr')) || (sees('fo') && pageOn('fo'))) { if (window.TeamFd) { window.TeamFd.host(fdHost()); out += window.TeamFd.bldCard(id) + window.TeamFd.flCard(id); } else fdLoad().then(function () { S.lastHtml = ''; draw(); }); }   /* checks, deviations and buying/selling for this building (FDVU) */
    if (lccSees()) out += '<section class="t-card t-bglcc"><div class="t-bgch"><p class="t-h">LCC</p><button class="t-btn ghost sm" type="button" data-act="bldlcc" data-id="' + id + '">' + (hasL ? L('Open the LCC', 'Åpne LCC-en') : L('Make its LCC', 'Lag LCC-en')) + '</button></div><p class="t-small">' + (hasL ? L('One LCC per building – status: ', 'Én LCC per bygg – status: ') + esc(lcN) + '.' : L('No LCC yet.', 'Ingen LCC ennå.')) + '</p></section>';
    return out + '</div></div>'; }
  /* ---------- «Neste steg» (JP 2026-12-05 17:07 – flow): what is waiting for a building, most urgent first, read from the befaring, the plan,
     Documentation and Drift. Nothing is done by itself – each line only takes you to where it is fixed. p = how urgent (lowest first);
     lite (Oversikt, many buildings) leaves out what is only "you could also". ---------- */
  var planP = null;
  function planLoad() { if (!planP) { if (!vhP) vhP = loadJs('/vh.js?v=' + BUILD).then(function () { return 0; }, function () { vhP = null; }); planP = Promise.all([inspReady() || Promise.resolve(), vhP || Promise.resolve()]).then(function () { if (window.TeamVh && window.TeamVh.host) window.TeamVh.host(vhHost()); return 0; }, function () { planP = null; }); } return planP || Promise.resolve(); }
  function bldInsps(id) { var r = S.recs[id], b = r && r.d ? String(r.d.bid || '') : ''; return list('insp').filter(function (x) { return x.d.v === 2 && (x.d.bld === id || (b && String(x.d.bid || '') === b)); }).sort(function (a, c) { return String(c.d.date || '').localeCompare(String(a.d.date || '')); }); }
  function bldNext(id, lite) { var r = S.recs[id]; if (!r || r.del || !r.d || r.d.st === 'so' || r.d.st === 'rv') return []; var out = [], b = String(r.d.bid || '');
    if (pageOn('insp') && sees('insp')) { var ins = bldInsps(id), go = ins.filter(function (x) { return x.d.st === 'go'; })[0], i0 = ins[0];
      if (go) { var P = go.d.parts || [], ps = go.d.ps || {}, fc = {}; list('inf').forEach(function (x) { if (x.d && x.d.pi === go.id) fc[String(x.d.code || '')] = 1; }); var n = P.filter(function (p) { return (ps[p.c] && ps[p.c].st) || fc[p.c]; }).length;   /* a part with a finding is checked – as the befaring itself counts (live walk 2026-12-05) */ out.push({ p: 3, c: 'soon', t: L('An inspection is in progress', 'En befaring er under arbeid') + (P.length ? ' – ' + L(n + ' of ' + P.length + ' parts checked', n + ' av ' + P.length + ' deler sjekket') : ''), href: '#in=' + go.id }); }
      else if (!lite && !ins.length) out.push({ p: 9, c: '', t: L('No inspection of this building yet', 'Ingen befaring av dette bygget ennå'), act: canA('insp') ? 'bldnewi' : '' });
      else if (!lite && i0 && i0.d.date && +String(i0.d.date).slice(0, 4) <= new Date().getFullYear() - 5) out.push({ p: 8, c: '', t: L('The last inspection is from ', 'Siste befaring er fra ') + String(i0.d.date).slice(0, 4), act: canA('insp') ? 'bldnewi' : '' }); }
    if (planOn() && window.TeamVh && window.TeamVh.sumFor) { var s = window.TeamVh.sumFor(id); if (s && s.n0) out.push({ p: 2, c: 'bad', t: L(s.n0 + ' tiltak must be done now', s.n0 + ' tiltak må gjøres nå') + (s.now ? ' · ' + nf0(s.now) + ' kr' : ''), href: '#lcc=' + id }); }
    if (!lite && b && dtabsOn().length && sees('docs')) { var rq = bldProjects(b).filter(function (p) { return p.req; }); if (rq.length) out.push({ p: 6, c: '', t: rq.length === 1 ? L('The project «' + rq[0].name + '» has its requirements, but is not started', 'Prosjektet «' + rq[0].name + '» har krav, men er ikke startet') : L(rq.length + ' projects have their requirements, but are not started', rq.length + ' prosjekter har krav, men er ikke startet'), href: rq.length === 1 ? '#dr=' + rq[0].id : '' }); }
    if (sees('drift') && pageOn('dr') && window.TeamFd && window.TeamFd.next) { window.TeamFd.host(fdHost()); out = out.concat(window.TeamFd.next(id, lite)); }
    return out.sort(function (a, c) { return a.p - c.p; }); }
  function nextRow(x, id) { var inner = '<span class="t-dot' + (x.c ? ' ' + x.c : '') + '"></span><span class="grow">' + esc(x.t) + '</span>' + (x.href || x.act ? '<span class="t-nextgo" aria-hidden="true">›</span>' : '');
    return '<li>' + (x.href ? '<a class="t-nextr" href="' + esc(x.href) + '">' + inner + '</a>' : x.act ? '<button class="t-nextr" type="button" data-act="' + x.act + '" data-id="' + id + '">' + inner + '</button>' : '<span class="t-nextr">' + inner + '</span>') + '</li>'; }
  function bldNextCard(id) { var N = bldNext(id);
    return '<section class="t-card t-next"><p class="t-h">' + L('Next step', 'Neste steg') + '</p>' + (N.length ? '<ul class="t-nextl">' + N.slice(0, NXA.b === id ? 99 : 6).map(function (x) { return nextRow(x, id); }).join('') + '</ul>' + (N.length > 6 ? '<button type="button" class="t-nxmore" data-nxall="' + id + '">' + (NXA.b === id ? L('Show fewer', 'Vis færre') : L('Show all ' + N.length, 'Vis alle ' + N.length)) + '</button>' : '') : '<p class="t-small">' + L('Nothing is waiting for this building.', 'Ingenting venter på dette bygget.') + '</p>') + '</section>'; }
  /* Oversikt: the buildings where something is overdue or about to be – yours first when you are responsible for any (bld.resp) */
  function needCard() { if (!(lccSees() || sees('drift') || sees('insp'))) return ''; var B = list('bld').filter(function (r) { return r.d.st !== 'so' && r.d.st !== 'rv'; }); if (!B.length) return '';
    if ((sees('drift') && pageOn('dr') && !window.TeamFd) || (planOn() && !window.TeamVh)) { Promise.all([sees('drift') && pageOn('dr') ? fdLoad() : 0, planOn() ? planLoad() : 0]).then(function () { if (S.tab() === 'overview') { S.lastHtml = ''; draw(); } }); return ''; }
    var mine = B.filter(function (r) { return r.d.resp === S.me.email; }), own = mine.length > 0, rows = (own ? mine : B).map(function (r) { var N = bldNext(r.id, true).filter(function (x) { return x.p <= 5; }); return N.length ? [r, N] : null; }).filter(Boolean)
      .sort(function (a, c) { return a[1][0].p - c[1][0].p || c[1].length - a[1].length; });
    var out = '<p class="t-h"><span>' + (own ? L('Your buildings that need something', 'Byggene dine som trenger noe') : L('Buildings that need something', 'Bygg som trenger noe')) + '</span><span>' + rows.length + '</span></p>';
    if (!rows.length) return out + '<p class="t-empty">' + (own ? L('Nothing overdue or due soon on your buildings.', 'Ingenting forfalt eller nært forestående på byggene dine.') : L('Nothing overdue or due soon.', 'Ingenting forfalt eller nært forestående.')) + '</p>';
    return out + '<div class="t-card t-need"><ul class="t-nextl">' + rows.slice(0, NXA.n ? 99 : 6).map(function (x) { var r = x[0], N = x[1]; return '<li><a class="t-nextr" href="#bg=' + r.id + '"><span class="t-dot' + (N[0].c ? ' ' + N[0].c : '') + '"></span><span class="grow"><b>' + esc(bTitle(r.d)) + '</b><small>' + esc(N[0].t + (N.length > 1 ? L(' · + ' + (N.length - 1) + ' more', ' · + ' + (N.length - 1) + ' til') : '')) + '</small></span><span class="t-nextgo" aria-hidden="true">›</span></a></li>'; }).join('') + '</ul>' +
      (rows.length > 6 ? '<button type="button" class="t-nxmore" data-nxall="need">' + (NXA.n ? L('Show fewer', 'Vis færre') : L('Show all ' + rows.length + ' buildings', 'Vis alle ' + rows.length + ' bygg')) + '</button>' : '') + '</div>'; }
  /* «… og 5 bygg til» was only text – the rest could not be opened (live 2026-12-06) */
  var NXA = { b: '', n: 0 };
  document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-nxall]'); if (!t) return; var v = t.getAttribute('data-nxall'); if (v === 'need') NXA.n = NXA.n ? 0 : 1; else NXA.b = NXA.b === v ? '' : v; draw(); });
  /* the building's documentation per NS code (Dokumentasjon i ringen, JP 2026-12-04): approved FDV, delivered but not approved, and – most important – findings and tiltak with no FDV; the next befaring reads from here */
  function bldDocCard(id, ins0) { var dl = docLinesB(id), by = {}, nm = function (c) { return (window.TeamInsp && window.TeamInsp.ns3 && window.TeamInsp.ns3(c)) || (c.length === 3 ? '' : nsName(c)) || ''; };   /* the three-digit part's own name (nsName gave the two-digit group: 255 read «Dekker») */
    dl.forEach(function (l) { var c = String(l.code).slice(0, 3); if (!c) return; by[c] = by[c] || { c: c, ls: [], tg: null, tk: 0 }; });
    Object.keys(by).forEach(function (c) { by[c].ls = docFor(id, c).lines; });   /* the newest delivery for the code decides */
    if (ins0) list('inf').filter(function (f) { return f.d.pi === ins0.id && f.d.code; }).forEach(function (f) { var c = String(f.d.code).split('.')[0].slice(0, 3); if (c.length < 3) return; var g = by[c] = by[c] || { c: c, ls: [], tg: null, tk: 0 }; var tg = String(f.d.tg); if (/^[0-3]$/.test(tg) && (g.tg == null || +tg > +g.tg)) g.tg = tg; if ((f.d.tt && f.d.tt.length) || +f.d.cost > 0 || f.d.action) g.tk++; });
    var G = Object.keys(by).sort().map(function (c) { var g = by[c], ok = g.ls.filter(function (l) { return l.st === 'ok' || l.st === 'na'; }).length, got = g.ls.filter(function (l) { return l.st === 'recv' || l.st === 'cmt'; }).length;
      g.fdv = !g.ls.length ? 'none' : ok === g.ls.length ? 'ok' : (ok + got) === g.ls.length ? 'recv' : ok || got ? 'part' : 'miss';
      g.gap = (g.tk || g.tg === '3') && g.fdv !== 'ok'; g.yr = Math.max.apply(null, [0].concat(g.ls.filter(function (l) { return l.st === 'ok' || l.st === 'recv'; }).map(function (l) { return l.yr; }))); g.p = g.ls[0] || null; return g; });
    if (!G.length) return '';
    var FT = { ok: [L('Approved', 'Godkjent'), 'ok'], recv: [L('To approve', 'Til godkjenning'), 'soon'], part: [L('Partly', 'Delvis'), 'soon'], miss: [L('Not delivered', 'Ikke levert'), 'bad'], none: [L('None', 'Ingen'), 'na'] };
    var nOk = G.filter(function (g) { return g.fdv === 'ok'; }).length, nRecv = G.filter(function (g) { return g.fdv === 'recv' || g.fdv === 'part'; }).length, nGap = G.filter(function (g) { return g.gap; }).length, gapOnly = S.bgdf === 'gap';
    return '<section class="t-card t-bgdoc"><div class="t-bgch"><p class="t-h">' + L('Documentation per building part', 'Dokumentasjon per bygningsdel') + '</p><div class="vh-seg t-bgdf"><button type="button" data-bgdf=""' + (gapOnly ? '' : ' class="on"') + '>' + L('All', 'Alle') + '</button><button type="button" data-bgdf="gap"' + (gapOnly ? ' class="on"' : '') + '>' + L('Gaps', 'Mangler') + (nGap ? ' (' + nGap + ')' : '') + '</button></div></div>' +
      '<div class="t-bgdt"><span><small>' + L('Approved FDV', 'Godkjent FDV') + '</small><b class="tnum">' + nOk + '</b></span><span><small>' + L('Delivered, not approved', 'Levert, ikke godkjent') + '</small><b class="tnum">' + nRecv + '</b></span><span' + (nGap ? ' class="warn"' : '') + '><small>' + L('Findings or actions without FDV', 'Funn eller tiltak uten FDV') + '</small><b class="tnum">' + nGap + '</b></span></div>' +
      '<div class="t-bgdtab"><table><thead><tr><th>' + L('Code', 'Kode') + '</th><th>' + L('Part', 'Del') + '</th><th>FDV</th><th>' + L('Project', 'Prosjekt') + '</th><th>' + L('Delivered', 'Levert') + '</th><th>' + L('Inspection', 'Befaring') + '</th></tr></thead><tbody>' +
      G.filter(function (g) { return !gapOnly || g.gap; }).map(function (g) { var q = FT[g.fdv];
        return '<tr' + (g.gap ? ' class="t-bggap"' : '') + '><td class="tnum">' + esc(g.c) + '</td><td>' + esc(nm(g.c) || (g.p && g.p.sys) || '') + '</td><td><span class="stt stt-' + q[1] + '">' + esc(q[0]) + '</span></td><td>' + (g.p ? '<a href="#dc=' + esc(g.p.pid) + '">' + esc(g.p.pname) + '</a>' : '<span class="t-small">–</span>') + '</td><td class="tnum">' + (g.yr || '–') + '</td><td>' + (g.tg != null ? '<span class="stt stt-' + (g.tg === '3' ? 'bad' : g.tg === '2' ? 'soon' : 'ok') + '">TG' + g.tg + '</span>' : '') + (g.tk ? ' <span class="t-small">' + L(g.tk + (g.tk === 1 ? ' action' : ' actions'), g.tk + ' tiltak') + '</span>' : '') + (g.gap && g.tk && canDo('newp') && lccSees() ? ' <a class="t-inlink" href="#lcc=' + esc(id) + '">' + L('Make a project ›', 'Lag prosjekt ›') + '</a>' : '') + '</td></tr>'; }).join('') +
      '</tbody></table></div>' + (nGap ? '<p class="t-small">' + L('Parts with findings or actions but no approved FDV. Tick the actions in Maintenance and make a project to get the documentation.', 'Deler med funn eller tiltak, men uten godkjent FDV. Kryss av tiltakene i Vedlikehold og lag et prosjekt for å få dokumentasjonen.') + '</p>' : '') + '</section>'; }
  function bldProjects(b) { var t = docRO(), started = {}; (t.dctl || []).forEach(function (p) { if (p.krav) started[p.krav] = 1; });
    return (t.dctl || []).map(function (p) { return { id: p.id, name: p.name, no: p.no || '', bid: p.bid || '', bx: p.bx || '', made: p.made || '' }; })
      .concat((t.dckrav || []).filter(function (p) { return !started[p.id]; }).map(function (p) { return { id: p.id, name: p.name, no: p.no || '', bid: p.bid || '', bx: p.bx || '', req: 1 }; }))
      .filter(function (p) { return pHasB(p, b); }); }   /* requirements not started yet count too – they open on their own page */
  /* ---------- Dokumentasjon i ringen (JP 2026-12-04 10:56, preview approved): befaring, Vedlikehold and LCC read what Documentation has
     delivered for the same building and NS code – nothing is copied, nothing is filled in by itself ---------- */
  var DST = { ok: [L('Approved', 'Godkjent'), 'ok'], recv: [L('To approve', 'Til godkjenning'), 'soon'], missing: [L('Not delivered', 'Ikke levert'), 'bad'], rej: [L('Not approved', 'Ikke godkjent'), 'bad'], cmt: [L('Comments', 'Kommentarer'), 'soon'], na: [L('Not relevant', 'Ikke relevant'), 'na'] };
  function codeHit(lc, c) { lc = String(lc || ''); c = String(c || '').split('.')[0]; return !!c && lc.indexOf(c) === 0; }
  function bnoOf(bid) { var r = S.recs[bid]; return r && !r.del && r.d && r.k === 'bld' ? String(r.d.bid || '') : String(bid || ''); }   /* a register id or a building number */
  function docLinesB(bid) { var b = bnoOf(bid), t = docRO(), out = []; if (!b || !dtabsOn().length || !sees('docs')) return out;
    (t.dctl || []).forEach(function (p) { if (!pHasB(p, b)) return; var F = {}; (p.files || []).forEach(function (f) { F[f.id] = f; });
      (p.lines || []).forEach(function (l) { var fs = (l.files || []).map(function (x) { return F[x]; }).filter(Boolean), yr = l.sa ? +String(l.sa).slice(0, 4) : 0;
        if (!yr) fs.forEach(function (f) { var y = f.lm ? +String(f.lm).slice(0, 4) : 0; if (y > yr) yr = y; });
        if (!yr && p.made) yr = +String(p.made).slice(0, 4);
        out.push({ pid: p.id, pname: p.name || '', lid: l.id, code: String(l.code || ''), sys: l.sys || '', type: l.type || '', st: DST[l.st] ? l.st : 'missing', files: fs.map(function (f) { return { name: f.name || '', mp: (f.cc && f.cc.mp) || '' }; }), yr: yr || 0, href: '#dc=' + p.id + '&l=' + l.id }); }); });
    return out; }
  /* the newest delivery wins: the project whose approved or received lines for the code are newest – its year, its product, its lines */
  function docFor(bid, c) { var A = docLinesB(bid).filter(function (x) { return codeHit(x.code, c); }), got = A.filter(function (x) { return x.st === 'ok' || x.st === 'recv'; }).sort(function (a, b) { return b.yr - a.yr; }), best = got[0] || A[0] || null, mp = '';
    var L0 = best ? A.filter(function (x) { return x.pid === best.pid; }) : [];
    L0.forEach(function (x) { x.files.forEach(function (f) { if (!mp && f.mp) mp = f.mp; }); });
    return { lines: L0, all: A, yr: got[0] ? got[0].yr : 0, mp: mp, pid: best ? best.pid : '', pname: best ? best.pname : '', st: DST }; }
  /* the building's projects for "documents the befaring rests on" */
  function docProjects(bid) { var b = bnoOf(bid), t = docRO(); if (!b || !dtabsOn().length || !sees('docs')) return [];
    return (t.dctl || []).filter(function (p) { return pHasB(p, b); }).map(function (p) { var ls = p.lines || []; return { id: p.id, name: p.name || '', made: p.made || '', n: ls.length, ok: ls.filter(function (l) { return l.st === 'ok'; }).length, href: '#dc=' + p.id }; }); }
  /* a requirements project made from ticked tiltak (Vedlikehold → «Lag dokumentasjonsprosjekt»): the building set, the lines from the codes (the team's checklist through Documentation's own linesFor) */
  function docFromTiltak(o) { var r = S.recs[o.bld]; if (!r || r.del || !r.d || !canDo('newp')) return Promise.resolve(''); docsReady();
    return docsP.then(function () { var d = r.d, codes = (o.codes || []).map(function (c) { return String(c).split('.')[0]; }).filter(function (c, i, a) { return c && a.indexOf(c) === i; }),
        lines = window.DocCtl && window.DocCtl.linesFor ? window.DocCtl.linesFor(codes) : codes.map(function (c, i) { return { id: rid() + i, code: c, sys: nsName(c) || '', type: '', t: '', st: 'missing', files: [] }; });
      if (o.keep) { var keep = {}; o.keep.forEach(function (k) { keep[k] = 1; }); lines = lines.filter(function (l) { return keep[l.code + '|' + (l.t || '')]; }); }
      var t = DFe.tools(), id = rid(); t.dckrav = (t.dckrav || []).concat([{ id: id, name: String(o.name || '').slice(0, 120), no: '', bid: d.bid || '', bname: d.bn || '', pid: d.eid || '', pname: d.en || '', made: new Date().toISOString(), lines: lines, from: { bld: o.bld, tk: (o.tk || []).slice(0, 60) } }]);
      DFe.saveTools(t); return id; }); }
  /* the building's projects made from tiltak (newest first) – «Legg til i …» in Vedlikehold's sheet (JP 2026-12-04 12:19) */
  function docTkProjects(bld) { var t = docRO(), out = [];
    (t.dckrav || []).filter(function (k) { return k.from && k.from.bld === bld; }).forEach(function (k) { var p = (t.dctl || []).filter(function (x) { return x.krav === k.id; })[0]; out.push({ id: k.id, name: (p || k).name || '', made: k.made || '', st: p ? 'go' : 'req' }); });
    return out.sort(function (a, b) { return String(b.made).localeCompare(String(a.made)); }); }
  /* more tiltak into a project made from tiltak: the new lines go into the requirements – and into the started project too, if it is started; the same code + type is not added twice */
  function docAddTiltak(pjid, o) { if (!canDo('newp')) return Promise.resolve(''); docsReady();
    return docsP.then(function () { var t = DFe.tools(), k = (t.dckrav || []).filter(function (x) { return x.id === pjid; })[0]; if (!k) return '';
      var codes = (o.codes || []).map(function (c) { return String(c).split('.')[0]; }).filter(function (c, i, a) { return c && a.indexOf(c) === i; }),
        lines = window.DocCtl && window.DocCtl.linesFor ? window.DocCtl.linesFor(codes) : codes.map(function (c, i) { return { id: rid() + i, code: c, sys: nsName(c) || '', type: '', t: '', st: 'missing', files: [] }; });
      if (o.keep) { var keep = {}; o.keep.forEach(function (x) { keep[x] = 1; }); lines = lines.filter(function (l) { return keep[l.code + '|' + (l.t || '')]; }); }
      var add = function (p) { var have = {}; (p.lines || []).forEach(function (l) { have[l.code + '|' + (l.t || '')] = 1; }); p.lines = (p.lines || []).concat(lines.filter(function (l) { return !have[l.code + '|' + (l.t || '')]; }).map(function (l, i) { return Object.assign({}, l, { id: rid() + i, files: [] }); })); };
      add(k); k.from = Object.assign({}, k.from || {}, { tk: ((k.from && k.from.tk) || []).concat(o.tk || []).slice(0, 120) });
      (t.dctl || []).filter(function (p) { return p.krav === pjid; }).forEach(add);
      DFe.saveTools(t); return pjid; }); }
  function docLinesFor(codes) { docsReady(); return docsP.then(function () { return window.DocCtl && window.DocCtl.linesFor ? window.DocCtl.linesFor(codes) : []; }); }
  /* where a project made from tiltak stands for one code: requirements not started → started (dctl with krav) → done when every line for the code is approved (or not relevant) */
  function docPj(pjid, c) { var t = docRO(), k = (t.dckrav || []).filter(function (p) { return p.id === pjid; })[0], p = (t.dctl || []).filter(function (x) { return x.id === pjid || (x.krav && x.krav === pjid); })[0];
    if (!k && !p) return null; var nm = (p || k).name || ''; if (!p) return { name: nm, st: 'req', href: '#dr=' + k.id };
    var ls = (p.lines || []).filter(function (l) { return codeHit(l.code, c); }), done = ls.length && ls.every(function (l) { return l.st === 'ok' || l.st === 'na'; });
    return { name: nm, st: done ? 'done' : 'go', href: '#dc=' + p.id }; }
  function bldOpenLcc(id) { try { localStorage.setItem('team.lcc.cur', id); } catch (e) {} location.hash = '#ut=' + id; return; if (location.hash === '#lcc' && window.TeamLcc && window.TeamLcc.open) window.TeamLcc.open(id); else { location.hash = '#lcc'; if (window.TeamLcc && window.TeamLcc.open) setTimeout(function () { window.TeamLcc.open(id); }, 60); } }
  function bldNewProject(id) { try { sessionStorage.setItem('team.newbld', id); } catch (e) {} location.hash = '#docs'; var n = 0, iv = setInterval(function () { var b = document.querySelector('[data-dcnew]'); if (b || ++n > 60) { clearInterval(iv); if (b) b.click(); } }, 100); }
  function bldNewInsp(id) { inspReady().then(function () { if (window.TeamInsp && window.TeamInsp.newFor) window.TeamInsp.newFor(id); }); }
  /* ---------- LCC (JP 2026-12-03): its own module (lcc.js), loaded the first time; the page keeps its own DOM across Team's redraws ---------- */
  var lccP = null;
  function viewLcc() { return topBar() + '<div id="vhRoot"></div><div id="lccRoot" class="lcx-vh" hidden></div>'; }   /* Vedlikehold (JP 2026-12-03 22:23): vh.js draws the portfolio and the building page; lcc.js is the LCC analysis under it */
  /* English for Vedlikehold and LCC: vh.js, lcc.js and lcc-shell.js carry both languages themselves (tl(en, nb), JP 2026-12-07 «Do item 4») – the overlay that put English over their Norwegian is gone */
  var vhP = null;
  function vhMount(el) { if (!vhP) vhP = loadJs('/vh.js?v=' + BUILD).then(function () { return 0; }, function () { vhP = null; });
    var ready = window.TeamVh; el.innerHTML = ready ? '' : MO.skel('long');
    vhP && vhP.then(function () { if (window.TeamVh && el.isConnected) { el.innerHTML = ''; window.TeamVh.mount(el, vhHost()); if (!ready) MO.arrive(el); } }); }
  /* FDVU (JP 2026-12-04 22:40): fdvu.js draws Forvaltning, Drift and Utvikling in #fdRoot (kept across Team's redraws); it is told the route each draw */
  var fdP = null;
  function fdMount(el, tab, h) {
    if (window.TeamFd && el.__fd) { window.TeamFd.route(tab, h); return; }
    if (!fdP) fdP = loadJs('/fdvu.js?v=' + BUILD).then(function () { return 0; }, function () { fdP = null; });
    var ready = window.TeamFd; if (!el.childElementCount) el.innerHTML = MO.skel('long');
    fdP && fdP.then(function () { if (window.TeamFd && el.isConnected && !el.__fd) { el.__fd = 1; el.innerHTML = ''; window.TeamFd.mount(el, fdHost()); window.TeamFd.route(S.tab(), location.hash.slice(1)); if (!ready) MO.arrive(el); } }); }
  function fdHost() { var h = vhHost(); return Object.assign(h, { list: list, nameOf: nameOf, fullName: fullName, members: function () { return S.members || []; }, me: function () { return S.me; }, ic: ic, L: L, nb: nb,
      canDo: function (a, own, tk) { return canDo(a, null, own, tk); }, admin: function () { return rank() >= 3; }, madeBy: madeBy, pageOn: pageOn, sees: sees, canA: canA, putQ: function (k, id, d) { return putRec(k, id, d, '', undefined, false, true); },
      send: function (b) { if (!navigator.onLine) return Promise.reject(new Error('offline')); return sendChunks(b, ''); }, getFile: getFile, fileView: function (f, sub) { return fileView(f, f.name, sub); }, fdel: function (tf) { return api('fdel', { method: 'POST', body: { fid: tf.fid, n: tf.n } }).catch(function () {}); },
      undo: undoToast, busy: busy, bLabel: bLabel, bTitle: bTitle, bCount: bCount, btShow: btShow, bldAdd: bldAdd, bUsed: bUsedNow, docLinesB: docLinesB, bnoOf: bnoOf, inspOf: inspOf, load: function (p) { return loadJs(p + '?v=' + BUILD); },
      accent: function () { var v = getComputedStyle(document.documentElement).getPropertyValue('--acc-fill').trim() || getComputedStyle(document.documentElement).getPropertyValue('--acc').trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v : '#2a2859'; },
      teamName: function () { return (S.me && S.me.team && S.me.team.name) || ''; }, inspReady: function () { return inspReady() || Promise.resolve(); }, lccReady: function () { if (!lccP) lccP = loadJs('/lcc-shell.js?v=' + BUILD).then(function () { return loadJs('/lcc.js?v=' + BUILD); }).then(function () { return 0; }, function () { lccP = null; }); return lccP || Promise.resolve(); },
      settingsTab: function (t) { S.setTab = t; settingsSheet(); }, draw: function () { S.lastHtml = ''; draw(); },
      bldPatch: function (id, patch) { var r = S.recs[id]; if (!r || r.del || !r.d || !canDo('bld')) return Promise.resolve(false); return putRec('bld', id, Object.assign({}, r.d, patch), '', undefined, false, true); },
      fileShow: function (f, sub) { return fileView(f, f.name, sub); }, upDone: upDone,
      /* a work order's link (JP 2026-12-06): an upload link that also carries the order, sealed with the link's key – the contractor answers on it */
      aoLink: async function (days) { var lid = hexId(8), kraw = new Uint8Array(await C.exportKey('raw', await C.generateKey(AES, true, ['encrypt', 'decrypt']))), key = b64(kraw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); var j = await api('uplink', { method: 'POST', body: { lid: lid, days: days || 60, wo: 1 } }); return { lid: lid, key: key, exp: j.exp }; },
      aoPut: async function (lid, key, obj) { var k = await C.importKey('raw', ub64(key), 'AES-GCM', false, ['encrypt']), iv = rnd(12), ct = await C.encrypt({ name: 'AES-GCM', iv: iv, additionalData: TE.encode(lid + '|ao') }, k, TE.encode(JSON.stringify(obj))); return api('upao', { method: 'POST', body: { lid: lid, iv: b64(iv), ct: b64(ct) } }); },
      aoPoll: async function (lid, key) { var j = await api('uploads?lid=' + lid), k = await C.importKey('raw', ub64(key), 'AES-GCM', false, ['decrypt']), files = [], rep = null;
        for (var i = 0; i < (j.files || []).length; i++) { var u = j.files[i], meta; if (u.kept) continue; try { meta = JSON.parse(TD.decode(await C.decrypt({ name: 'AES-GCM', iv: ub64(u.name.iv), additionalData: TE.encode(lid + '|' + u.fid + '|name') }, k, ub64(u.name.ct)))); } catch (x) { meta = { name: L('(could not be read)', '(kunne ikke leses)') }; }
          files.push({ fid: u.fid, n: u.n, name: String(meta.name || 'file').slice(0, 160), type: meta.type || '', size: meta.size || u.size, who: String(meta.who || '').slice(0, 120), at: u.t }); }
        if (j.rep) { try { rep = JSON.parse(TD.decode(await C.decrypt({ name: 'AES-GCM', iv: ub64(j.rep.iv), additionalData: TE.encode(lid + '|rep') }, k, ub64(j.rep.ct)))); } catch (x) { rep = null; } }
        return { files: files, rep: rep, exp: j.exp, off: j.off }; },
      aoUrl: function (lid, key, label) { return 'https://jplundberg.com/upload/#' + S.tid + '.' + lid + '.' + key + '.' + encodeURIComponent(label || ''); },
      /* a work order's files into a Documentation project (JP 2026-12-06 22:40): the same as «Legg i prosjekt» for an upload link – a file record that points at the link's pieces, marked kept */
      toProject: async function (lid, key, files, pid) { var g = gOfPid(pid), done = []; for (var i = 0; i < files.length; i++) { var x = files[i], d = { fid: x.fid, n: x.n, name: x.name, type: x.type || '', size: x.size || 0, lid: lid, k: key, pid: pid, from: lid, who: x.who || '', at: x.at || Date.now() };
          if (await putRec('file', 'fl' + x.fid.slice(0, 20), d, L('File: ', 'Fil: ') + x.name, g)) done.push(x.fid); }
        if (done.length) await api('upkept', { method: 'POST', body: { lid: lid, fids: done, g: g || undefined } }).catch(function () {}); return done; },
      projectsOf: function (bid) { var r = S.recs[bid], b = r && r.d ? String(r.d.bid || '') : ''; return b ? bldProjects(b).filter(function (p) { return !p.req; }).map(function (p) { return { id: p.id, name: p.name }; }) : []; },
      aoOff: function (lid) { return api('uplink?lid=' + lid, { method: 'DELETE' }).catch(function () {}); },
      remind: function (r) { var k = 'team.rm.' + S.tid, sum = JSON.stringify(r); try { if (localStorage.getItem(k) === sum) return; } catch (e) {} if (!navigator.onLine) return; api('remind', { method: 'PUT', body: { r: r } }).then(function () { try { localStorage.setItem(k, sum); } catch (e) {} }, function () {}); }, today: today, cfg: function (id) { var r = S.recs[id]; return r && !r.del && r.d ? r.d : null; } }); }
  var impP = null;   /* the one import (imp.js), loaded the first time an import opens */
  function vhHost() { var h = lccHost(); return Object.assign(h, { mo: MO, tabs: function () { return vhTabs('lcc'); }, aoCan: function () { return sees('drift') && pageOn('dr') && canDo('drift'); }, aoNew: function (pre) { if (!(sees('drift') && canDo('drift'))) return; fdLoad().then(function (T) { if (T && T.aoNew) T.aoNew(pre); }); }, sheet: function (html, cls) { openSheet(html, cls); }, closeSheet: function () { closeSheet(); }, fmtDate: fmtDate, bldOver: bldOver, bTitle: bTitle, bCount: bCount,
    inspReady: function () { return inspReady() || Promise.resolve(); }, docsReady: function () { docsReady(); return docsP; }, bldProjects: function (b, id) { return b ? bldProjects(b) : []; }, rid: rid, btName: btName, changed: bldChanged, nb: nb, L: L, lccReady: function () { if (!lccP) lccP = loadJs('/lcc-shell.js?v=' + BUILD).then(function () { return loadJs('/lcc.js?v=' + BUILD); }).then(function () { return 0; }, function () { lccP = null; }); return lccP || Promise.resolve(); },   /* the Excel writer lives in lcc.js – the list and the template of every import need it (the register's «Lista (Excel)» did nothing, 2026-12-05) */ bldImp: function (eid, what) { return impRun(bldImpSpec(eid), what, eid && eid !== '-' ? list('bld').filter(function (r) { return String(r.d.eid || '') === String(eid); }) : null); }, tid: function () { return S.tid; }, list: list, nameOf: nameOf, fullName: fullName, members: function () { return S.members || []; }, undo: undoToast,
    putQ: function (k, id, d) { return putRec(k, id, d, '', undefined, false, true); }, delQ: function (id) { return delRec(id, '', undefined, true); }, imp: function () { var me = this; if (!impP) impP = loadJs('/imp.js?v=' + BUILD).then(function () { return 0; }, function () { impP = null; }); return (impP || Promise.resolve()).then(function () { if (window.TeamImp) window.TeamImp.host(me); return window.TeamImp; }); } }); }   /* the top bar (search, teams, settings) like every page – live check 2026-12-03 */
  function lccMount(el) {
    if (!lccP) lccP = loadJs('/lcc-shell.js?v=' + BUILD).then(function () { return loadJs('/lcc.js?v=' + BUILD); }).then(function () { return 0; }, function () { lccP = null; });
    var ready = window.TeamLcc; el.innerHTML = ready ? '' : MO.skel();
    lccP && lccP.then(function () { if (window.TeamLcc && el.isConnected) { el.innerHTML = ''; window.TeamLcc.mount(el, lccHost()); if (!ready) MO.arrive(el); } });
  }
  /* PDFs as files, like the befaring's (JP 2026-12-05 18:13 "just go with the pdf"): Vedlikehold's, Drift's and Kjøp og salg's reports go through the same
     maker as the befaring (FdvPdf.html: pages cut between rows, the team's colour band, the page number at the foot); LCC's report is already laid out
     as A4 pages and is drawn page by page. Both open in the viewer with Save / Share – no print dialog any more. */
  function pdfAcc() { var cs = getComputedStyle(document.documentElement), v = cs.getPropertyValue('--acc-fill').trim() || cs.getPropertyValue('--acc').trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v : '#2a2859'; }
  function pdfName(t) { return String(t || 'Rapport').replace(/[\\/:*?"<>|,;]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120) || 'Rapport'; }
  function pdfFail() { toast(L('The PDF could not be made – try again.', 'PDF-en kunne ikke lages – prøv igjen.')); return null; }
  var pdfOn = false;
  function pdfFlow(html, cls, title) { if (pdfOn) return Promise.resolve(null); pdfOn = true; docsReady(); toast(L('Making the PDF …', 'Lager PDF-en …')); var tn = (S.me && S.me.team && S.me.team.name) || '';
    return docsP.then(function () { return window.FdvPdf.html('<div class="vh-rep ' + (cls || '') + '">' + html + '</div>', (tn ? tn + ' · ' : '') + title, pdfName(title) + '.pdf', { bar: pdfAcc(), head: title }); })
      .then(function (f) { pdfOn = false; toastOff(); window.PagedPdf.view(f); return f; }, function () { pdfOn = false; return pdfFail(); }); }
  function pdfPages(els, title) { if (pdfOn || !els || !els.length) return Promise.resolve(null); pdfOn = true; docsReady(); toast(L('Making the PDF …', 'Lager PDF-en …'));
    var de = document.documentElement, back = function () { de.__pdf = 0; de.style.zoom = ''; de.classList.remove('t-pdfing'); if (window.__teamFit) window.__teamFit(); pdfOn = false; };
    return docsP.then(function () { var v = (window.PagedPdf && window.PagedPdf.vendor) || '/dc/vendor/'; return Promise.all([window.jspdf ? 1 : loadJs(v + 'jspdf.umd.min.js?v=2.5.2'), window.html2canvas ? 1 : loadJs(v + 'html2canvas.min.js?v=1.4.1')]); })
      .then(function () { de.__pdf = 1; de.style.zoom = '1'; de.classList.add('t-pdfing'); var pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }), imgs = [];
        return els.reduce(function (pr, el, i) { return pr.then(function () { return new Promise(function (ok) { setTimeout(ok, 0); }); }).then(function () {
          return window.html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false }); }).then(function (cv) {
            var w = 210, h = cv.height / cv.width * 210; if (h > 297) { w = 210 * 297 / h; h = 297; } var du = cv.toDataURL('image/jpeg', .9); imgs.push(du); if (i) pdf.addPage(); pdf.addImage(du, 'JPEG', (210 - w) / 2, 0, w, h, undefined, 'FAST'); cv.width = cv.height = 0; }); }, Promise.resolve())
          .then(function () { var f = new File([pdf.output('blob')], pdfName(title) + '.pdf', { type: 'application/pdf' }); f._pages = imgs.length; f._imgs = imgs; f._foot = ''; back(); toastOff(); window.PagedPdf.view(f); return f; }); })
      .catch(function () { back(); return pdfFail(); }); }
  function lccHost() {
    return { pdf: pdfFlow, pdfPages: pdfPages, recs: function () { return S.recs; }, put: function (k, id, d) { return putRec(k, id, d, '', undefined, false, true); }, del: function (id) { return delRec(id); },
      myName: function () { return (S.me && S.me.member && S.me.member.name) || ''; }, prices: function () { var o = lpOwn(); return o ? o : null; }, sure: sure, toast: toast, pub: function (q) { return api('pub?' + q); },
      can: function (a) { return canDo(a); },   /* lcc / bld: Can read looks only (JP 2026-12-03 12:29) */
      bldPick: bldPick, bldMenu: bldMenu, bldClose: bkClose,   /* the shared building picker and ⋯ (2026-12-03 13:31) */
      bldEdit: bldEdit, btName: btName,
      docFor: docFor, docPj: docPj, docFromTiltak: docFromTiltak, docTkProjects: docTkProjects, docAddTiltak: docAddTiltak, docLinesFor: docLinesFor, nsName: function (c) { return nsName(c) || ''; },
      regFor: function (b, c) { if (!sees('drift')) return null; if (window.TeamFd) { window.TeamFd.host(fdHost()); return window.TeamFd.regFor(b, c); } fdLoad().then(function () { if (window.TeamLcc && window.TeamLcc.refresh) window.TeamLcc.refresh(); }); return null; },
      task: function (text, due) { return putRec('action', 'a' + rid(), { text: String(text).slice(0, 300), owner: S.me.email, due: due || '', done: false, meeting: '', doc: '', insp: '' }, '', undefined, false, true); } };
  }
  /* Vedlikehold has two tabs (FDVU, JP 2026-12-04): Befaringer and Vedlikeholdsplan – the same pages as before, side by side */
  function vhTabs(cur) { var t = [['insp', L('Inspections', 'Befaringer'), pageOn('insp') && sees('insp')], ['lcc', L('Maintenance plan', 'Vedlikeholdsplan'), planOn()]].filter(function (x) { return x[2]; });
    return t.length < 2 ? '' : '<div class="t-ptabs t-noprint" role="tablist">' + t.map(function (x) { return '<a role="tab" href="#' + x[0] + '" aria-selected="' + (x[0] === cur) + '">' + x[1] + '</a>'; }).join('') + '</div>'; }
  function viewInspPage() { return topBar() + '<div class="t-title t-titlek"><p class="t-kick">FDVU</p><h1>' + L('Maintenance', 'Vedlikehold') + '</h1><p>' + esc(L('Condition surveys of the common areas – the building, its parts by NS 3451, the findings and the report.', 'Tilstandsvurdering av fellesarealene – bygget, bygningsdelene etter NS 3451, funnene og rapporten.')) + '</p></div>' + vhTabs('insp') + '<div class="t-ipage">' + inspListHtml() + '</div>'; }
  function inspListHtml() { if (!window.TeamInsp) { inspReady(); return '<p class="t-empty">' + L('Loading …', 'Laster …') + '</p>'; } return window.TeamInsp.list(inspOld()); }
  var inspP = null;
  function inspReady() {
    if (!inspP) { docsReady(); inspP = docsP.then(function () { return window.TeamInsp ? 0 : loadJs('/insp.js?v=' + BUILD); }).then(function () { window.TeamInsp.init(inspHost()); S.lastHtml = ''; draw(); }, function () { inspP = null; }); }
    return inspP;
  }
  function canG(a, g, own) { var r = roleIn(g, WAREA(a)); return r !== 'none' && (ROLES.indexOf(r) >= ROLES.indexOf(accMin(a)) || ownDel(a, r, own)); }
  function inspHost() {
    return { impOpen: function (spec, file) { var h = vhHost(); return h.imp().then(function (T) { if (T) T.open(spec, h, file); return T; }); }, impSteps: function (at) { return window.TeamImp ? window.TeamImp.steps(at, vhHost()) : ''; }, regParts: function (b) { return sees('drift') ? fdLoad().then(function (T) { return T ? T.regParts(b) : null; }) : Promise.resolve(null); }, recs: function () { return S.recs; }, list: list, ic: ic, canG: canG, gOfPid: gOfPid, projects: projects, projName: function (pid) { var p = projects().filter(function (x) { return x.id === pid; })[0]; return p ? p.name : ''; },
      nameOf: nameOf, realName: function (em) { for (var i = 0; i < S.members.length; i++) if (S.members[i].email === em) return S.members[i].name; return S.me && S.me.email === em && S.me.member ? S.me.member.name || '' : ''; }, teamName: function () { return (S.me && S.me.team && S.me.team.name) || ''; }, me: function () { return S.me; },
      put: function (kind, id, d, g) { return putRec(kind, id, d, '', g || undefined, false, kind === 'insp' && !list('inf').some(function (r) { return r.d && r.d.pi === id; }) && !list('iph').some(function (r) { return r.d && r.d.pi === id; })); },   /* a befaring with no finding or photo yet tells nobody (live audit 2026-12-02) */ del: function (id, bn) { return delRec(id, '', bn); },
      send: function (b, g) { if (!navigator.onLine) return Promise.reject(new Error('offline')); return sendChunks(b, g || ''); }, getFile: getFile, fdel: function (tf) { return api('fdel', { method: 'POST', body: { fid: tf.fid, n: tf.n } }).catch(function () {}); },
      admin: function () { return rank() >= 3; }, docFor: docFor, docProjects: docProjects, bldPick: bldPick, bldAdd: bldAdd, canBld: function () { return regSees() && canDo('bld'); }, bldOver: bldOver, btList: btList, btName: btName, bldClose: bkClose, bldUsed: bUsedNow, workRole: function (em) { return wrName(em); }, load: function (p) { return loadJs(p + '?v=' + BUILD); }, accent: function () { var v = getComputedStyle(document.documentElement).getPropertyValue('--acc-fill').trim() || getComputedStyle(document.documentElement).getPropertyValue('--acc').trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v : '#2a2859'; }, accentText: function () { var v = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v : '#2a2859'; }, kget: kget, kset: kset, sheet: openSheet, closeSheet: function () { closeSheet(); }, busy: busy, toast: toast, undo: undoToast, sure: sure, draw: function () { S.lastHtml = ''; draw(); }, view: function (f, sub) { return fileView(f, f.name, sub); } };
  }
  function viewInsp(id) {
    var r = S.recs[id];
    if (r && !r.del && r.d && r.d.v === 2) { if (!window.TeamInsp) { inspReady(); return topBar() + '<p class="t-empty">' + L('Loading …', 'Laster …') + '</p>'; } return topBar() + window.TeamInsp.view(id); }
    if (!r || r.del || !r.d) return '<div class="t-card"><p class="t-empty">' + L('This inspection is not here (any more) – it may have been deleted.', 'Denne befaringen finnes ikke (lenger) – den kan være slettet.') + '</p><a class="t-btn ghost sm" href="#insp">' + L('‹ Inspections', '‹ Befaringer') + '</a></div>';   /* an old link to a deleted befaring (live audit 2026-11-30) */
    var d = r.d, out = '<div class="t-top t-noprint"><a class="t-back" href="#insp">' + ic('back') + L('Inspections', 'Befaringer') + '</a><button class="t-btn ghost sm" type="button" data-act="inspPdf" data-id="' + id + '">PDF</button></div>';
    out += '<article class="rp-doc rp-inline dc-host t-insp">' + d.html + '</article>';
    out += '<p class="t-h">' + L('Notes from the team', 'Notater fra teamet') + '</p><ul class="t-list">' + (d.notes || []).map(function (n) { return '<li><span class="grow"><span>' + esc(n.text) + '</span><small>' + esc(nameOf(n.by) + ' · ' + fmtTime(n.t)) + '</small></span></li>'; }).join('') + (d.notes && d.notes.length ? '' : '<li><span class="grow t-empty">' + L('No notes yet.', 'Ingen notater ennå.') + '</span></li>') + '</ul>';
    if (canA('insp')) out += '<form class="t-form" data-form="inote" data-id="' + id + '"><label class="t-lbl">' + L('Add a note', 'Legg til et notat') + '<textarea name="text" rows="3" maxlength="2000" required></textarea></label><button class="t-btn" type="submit">' + L('Save', 'Lagre') + '</button></form>';
    return out;
  }
  async function onInote(f) {
    var id = f.dataset.id, r = S.recs[id]; if (!r || !r.d) return; var tx = f.text.value.trim(); if (!tx) return;
    busy(f, true);
    var d = Object.assign({}, r.d, { notes: (r.d.notes || []).concat([{ by: S.me.email, t: Date.now(), text: tx.slice(0, 2000) }]) });
    if (await putRec('insp', id, d, L('Note on ', 'Notat på ') + d.name)) draw(); else busy(f, false);
  }
  function importDoc(file) {
    try { closeSheet(); } catch (x) {}   /* chosen in Settings (review 19) */
    var fr = new FileReader();
    fr.onload = function () {
      var j = null; try { j = JSON.parse(fr.result); } catch (x) {}
      if (j && j.team === 'insp' && typeof j.html === 'string' && j.r) { importInsp(j); return; }
      if (j && j.team === 'insp2' && Array.isArray(j.list)) { toast(L('Importing …', 'Importerer …')); inspReady().then(function () { return j.list.reduce(function (p, x) { return p.then(function () { return window.TeamInsp.importCmd(x); }); }, Promise.resolve()); }).then(function () { location.hash = '#insp'; toast(L('Imported: ', 'Importert: ') + j.list.length + ' ' + (j.list.length === 1 ? L('inspection', 'befaring') : L('inspections', 'befaringer'))); }); return; }   /* befaringer moved from /cmd with their findings and photos (2026-11-30) */
      if (j && j.team === 'dcbundle' && Array.isArray(j.krav)) { importBundle(j); return; }
      if (!j || (j.team !== 'dctl' && j.team !== 'dckrav') || !j.p || typeof j.p.name !== 'string' || !Array.isArray(j.p.lines)) { toast(L('That is not a project file from /cmd.', 'Det er ikke en prosjektfil fra /cmd.')); return; }
      var key = j.team;   /* dctl = a Document control project, dckrav = a Document requirements list */
      var p = j.p, nid = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      p.id = nid; p.files = []; p.made = p.made || new Date().toISOString(); p.name = String(p.name).slice(0, 120);
      p.lines = p.lines.filter(function (l) { return l && typeof l === 'object'; }).slice(0, 3000).map(function (l) { l.files = []; l.id = l.id ? String(l.id).slice(0, 40) : nid + Math.random().toString(36).slice(2, 6); return l; });
      var t = DFe.tools(); t[key].push(p); saveDocs(t, S.docBase, true).then(function () {
        toast(L('Imported: ', 'Importert: ') + p.name);
        S.dtab = 'doc'; location.hash = (key === 'dckrav' ? '#dr=' : '#dc=') + nid;
      });
    };
    fr.readAsText(file);
  }

  /* everything from /cmd's Document requirements in one file (JP 2026-11-16: Team is the home – everybody uses them): every
     list, the client checklists and the project types. A list keeps where it came from (src), so importing the file again
     updates it instead of adding a second copy; types and checklists are matched by their id. */
  function importBundle(j) {
    if (rank() < 1) { toast(L('Your role can only read.', 'Rollen din kan bare lese.')); return; }
    var t = DFe.tools(), now = new Date().toISOString(), nl = 0, nu = 0;
    var cleanP = function (p) { var q = JSON.parse(JSON.stringify(p)); q.files = []; q.name = String(q.name || '').slice(0, 120) || L('Untitled', 'Uten navn');
      q.lines = (Array.isArray(q.lines) ? q.lines : []).filter(function (l) { return l && typeof l === 'object'; }).slice(0, 3000).map(function (l) { l.files = []; l.id = l.id ? String(l.id).slice(0, 40) : Math.random().toString(36).slice(2, 10); return l; }); return q; };
    j.krav.slice(0, 300).forEach(function (p) {
      if (!p || typeof p !== 'object' || typeof p.name !== 'string') return;
      var q = cleanP(p), src = String(p.id || '').slice(0, 60), have = src ? t.dckrav.filter(function (x) { return x.src === src; })[0] : null;
      q.src = src; q.made = q.made || now;
      if (have) { q.id = have.id; t.dckrav = t.dckrav.map(function (x) { return x === have ? q : x; }); nu++; }
      else { q.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7); t.dckrav.push(q); nl++; }
    });
    var byId = function (list, x) { return (list || []).filter(function (y) { return y && y.id === x.id; })[0]; };
    (Array.isArray(j.dctypes) ? j.dctypes : []).slice(0, 200).forEach(function (ty) { if (!ty || !ty.id || typeof ty.name !== 'string') return; var h = byId(t.dctypes, ty); if (h) t.dctypes = t.dctypes.map(function (x) { return x === h ? ty : x; }); else t.dctypes.push(ty); });
    var reqs = [].concat(j.dcreq ? [j.dcreq] : [], Array.isArray(j.dcreqs) ? j.dcreqs : []).filter(function (r) { return r && typeof r === 'object' && r.codes; });
    reqs.forEach(function (r, i) {
      if (i === 0 && !t.dcreq) { t.dcreq = r; return; }   /* the first checklist becomes the team's default if it has none */
      if (t.dcreq && JSON.stringify(t.dcreq.codes) === JSON.stringify(r.codes)) return;   /* the same checklist already */
      var rr = Object.assign({}, r, { id: r.id || 'c' + fnv(JSON.stringify(r.codes)) }); t.dcreqs = t.dcreqs || [];
      var h = byId(t.dcreqs, rr); if (h) t.dcreqs = t.dcreqs.map(function (x) { return x === h ? rr : x; }); else t.dcreqs.push(rr);
    });
    saveDocs(t, S.docBase, true).then(function () {
      toast(L('Imported: {a} new and {b} updated lists, the checklists and the project types', 'Importert: {a} nye og {b} oppdaterte lister, sjekklistene og prosjekttypene').replace('{a}', nl).replace('{b}', nu));
      S.dtab = 'doc'; location.hash = '#docs'; draw();
    });
  }

  /* ---------- shared files (Documents → Files): encrypted on this device in chunks of 1 MB, the name in a 'file' record ---------- */
  var CHUNK = 1000000, FMAX = 55e6;
  function hexId(n) { return [].map.call(rnd(n), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function fsize(b) { return b > 1e6 ? (b / 1e6).toFixed(1).replace('.', nb ? ',' : '.') + ' MB' : Math.max(1, Math.round((b || 0) / 1e3)) + ' kB'; }
  function files() { return list('file').sort(function (a, b) { return (b.d.at || 0) - (a.d.at || 0); }); }
  /* the documentation state for reading, built once per change (S.docGen). The Overview's week asked for a project's name once per line,
     and each ask built the whole state again – with ~3 000 lines that froze Team for 20 s (JP 2026-11-16 20:06) */
  function docRO() { if (S.docCache && S.docCache.gen === S.docGen) return S.docCache.t; var t = docState(); S.docCache = { gen: S.docGen, t: t }; return t; }
  function projects() { return (docRO().dctl || []).map(function (p) { return { id: p.id, name: p.name, no: p.no || '', bid: p.bid || '', bname: p.bname || '', eid: p.pid || '', ename: p.pname || '', bx: p.bx || '', st: p.st || '', made: p.made || '' }; }); }   /* the building and property numbers too – a befaring takes them from its project (JP 2026-11-30 18:09) */
  function projName(pid, key) { var t = docRO(); if (!t._names) { t._names = {}; (t.dckrav || []).forEach(function (p) { t._names['dckrav|' + p.id] = p.name + ' (' + L('requirements', 'krav') + ')'; }); (t.dctl || []).forEach(function (p) { t._names[p.id] = t._names['dctl|' + p.id] = p.name; }); } return t._names[key ? key + '|' + pid : pid] || ''; }
  /* the encrypted pieces of one file – shared files and, since 2026-11-24, a project's delivered files (DocHost.fup) */
  /* a Documentation project's group id from its own id (requirements and their control project are one) */
  function gOfPid(pid) { if (!pid) return ''; var raw = ''; Object.keys(S.recs).some(function (id) { var r = S.recs[id]; if (!r || r.del || r.k !== 'dcp' || !r.d || !r.d.p || r.d.p.id !== pid) return false; raw = r.d.key === 'dctl' && r.d.p.krav ? r.d.p.krav : r.d.p.id; return true; }); return gOfRaw(raw); }
  /* a file's pieces are read, locked and sent by a worker, off the page's thread (JP 2026-11-27 "runs in the background first, then just
     shows up"); if the worker can't start or can't take the key, the page does it itself as before */
  var UPW = null, UPWN = 0, UPWQ = {}, UPWP = {};
  function upWorker() { if (UPW === false) return null; if (UPW) return UPW; try { UPW = new Worker('/up-worker.js?v=' + BUILD); UPW.onmessage = function (ev) { var m = ev.data || {}; if (m.prog) { var pf = UPWP[m.id]; if (pf) pf(m.prog, m.n); return; } var q = UPWQ[m.id]; if (!q) return; delete UPWP[m.id]; delete UPWQ[m.id]; q(m); }; UPW.onerror = function () { var all = UPWQ; UPWQ = {}; UPW = false; Object.keys(all).forEach(function (k) { all[k]({ fail: 'worker' }); }); }; } catch (x) { UPW = false; } return UPW || null; }
  function sendChunksW(file, g, e, fid, onProg) {
    var w = upWorker(); if (!w) return Promise.resolve(null);
    return new Promise(function (res, rej) {
      var id = ++UPWN; if (onProg) UPWP[id] = onProg; UPWQ[id] = function (m) {
        if (m.ok) return res({ fid: fid, n: m.n, e: e });
        if (m.fail) return res(null);   /* the worker couldn't: the page does it */
        if (m.offline) { var eo = new Error('offline'); eo.offline = true; authProbe(); return rej(eo); }
        if (m.status === 401 && S.me) authGone(); var er = new Error(m.error || ('HTTP ' + m.status)); er.status = m.status; er.data = m.data; rej(er);
      };
      try { w.postMessage({ id: id, file: file, key: S.keys[e], epoch: e, fid: fid, tid: S.tid, g: g || '', chunk: CHUNK }); } catch (x) { delete UPWQ[id]; UPW = false; res(null); }
    });
  }
  async function sendChunks(file, g) {
    var it = upItem(file);
    try { var r = await sendChunks0(file, g, function (i, n) { upProg(it, i, n); }); upEnd(it, true); return r; }
    catch (x) { upEnd(it, false); throw x; }
  }
  async function sendChunks0(file, g, onProg) {
    var e = S.me.team.epoch, fid = hexId(16), n = Math.max(1, Math.ceil(file.size / CHUNK));
    var wr = await sendChunksW(file, g, e, fid, onProg); if (wr) return wr;
    for (var i = 0; i < n; i++) {
      var part = new Uint8Array(await file.slice(i * CHUNK, (i + 1) * CHUNK).arrayBuffer()), iv = rnd(12);
      var ct = await C.encrypt({ name: 'AES-GCM', iv: iv, additionalData: TE.encode(fid + '|' + i + '|' + e) }, S.keys[e], part);
      await api('fchunk', { method: 'PUT', body: g ? { fid: fid, n: i, iv: b64(iv), ct: b64(ct), g: g } : { fid: fid, n: i, iv: b64(iv), ct: b64(ct) } });
      if (n > 1 && onProg) onProg(i + 1, n);
    }
    return { fid: fid, n: n, e: e };
  }
  /* ---------- the upload tray (JP 2026-12-07 – the part of the motion preview he liked): every file Team sends, from any page, shows in one small
     panel – a ring per file that fills from the pieces actually sent (a one-piece file creeps on by its size and closes when the server has it),
     a tick when it is there, and one line for the whole that fills smoothly. It shows only what has happened; nothing waits for it. ---------- */
  var UPT = { list: [], el: null, hideT: 0, n: 0, hide: false };
  var RINGC = 62.83;
  function upKind(f) { var n = String(f.name || ''), x = (n.match(/\.([a-z0-9]{2,4})$/i) || [])[1]; return x ? x.toUpperCase().slice(0, 4) : /^image\//.test(f.type || '') ? 'JPG' : /pdf/.test(f.type || '') ? 'PDF' : L('FILE', 'FIL'); }
  function upItem(f) { var it = { id: ++UPT.n, name: String(f.name || (/^image\//.test(f.type || '') ? L('Photo', 'Bilde') : L('File', 'Fil'))), kind: upKind(f), size: f.size || 0, p: 0, st: 'go' };
    UPT.list = UPT.list.filter(function (x) { return x.st === 'go' || UPT.el; }); UPT.list.push(it); clearTimeout(UPT.hideT); UPT.hide = false; upDraw(); return it; }
  function upRow(it) { var est = Math.min(8, Math.max(.6, it.size / 7e5)).toFixed(2);
    return '<li data-up="' + it.id + '"><span class="t-uptk">' + esc(it.kind) + '</span><span class="t-uptn">' + esc(it.name) + '</span><span class="t-uptr">' + (it.st === 'ok' ? upTick() : it.st === 'bad' ? '<span class="t-uptbad" title="' + esc(L('Not sent', 'Ikke sendt')) + '">!</span>' :
      '<svg class="t-ring' + (Math.ceil(it.size / CHUNK) <= 1 ? ' creep' : '') + '" viewBox="0 0 24 24" style="--est:' + est + 's"><circle class="bg" cx="12" cy="12" r="10"/><circle class="fg" cx="12" cy="12" r="10" style="stroke-dashoffset:' + (RINGC * (1 - it.p)).toFixed(1) + '"/></svg>') + '</span></li>'; }
  function upTick() { return '<span class="t-upttick"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7"/></svg></span>'; }
  function upHead() { var L0 = UPT.list, go = L0.filter(function (x) { return x.st === 'go'; }).length, bad = L0.filter(function (x) { return x.st === 'bad'; }).length, n = L0.length;
    var sz = L0.reduce(function (a, x) { return a + Math.max(1, x.size); }, 0), dn = L0.reduce(function (a, x) { return a + Math.max(1, x.size) * (x.st === 'go' ? x.p : 1); }, 0), p = sz ? dn / sz : 0;
    var t = go ? L('Uploading {a} of {n}', 'Laster opp {a} av {n}').replace('{a}', n - go + 1 > n ? n : n - go + 1).replace('{n}', n) : bad ? (bad === 1 ? L('1 file was not sent', '1 fil ble ikke sendt') : L('{n} files were not sent', '{n} filer ble ikke sendt').replace('{n}', bad)) : (n === 1 ? L('1 file uploaded', '1 fil lastet opp') : L('{n} files uploaded', '{n} filer lastet opp').replace('{n}', n));
    return { t: t, p: go ? p : 1, go: go, bad: bad }; }
  function upDraw() {
    if (!UPT.el) { var el = document.createElement('div'); el.className = 't-upt'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
      el.innerHTML = '<div class="t-upth"><b class="t-uptt"></b><span class="t-uptp tnum"></span><button type="button" class="t-uptx" aria-label="' + esc(L('Hide', 'Skjul')) + '">' + ic('x') + '</button></div><div class="t-uptbar"><i></i></div><ul class="t-uptl"></ul><p class="t-uptmore"></p>';
      el.querySelector('.t-uptx').addEventListener('click', function () { upHide(true); });
      document.body.appendChild(el); UPT.el = el; MO.run(el, [{ opacity: 0, transform: 'translateY(16px) scale(.98)' }, { opacity: 1, transform: 'none' }], { d: 420, dir: 'in', force: true }); }
    var show = UPT.list.slice(-5), ul = UPT.el.querySelector('.t-uptl'), have = {};
    [].forEach.call(ul.children, function (li) { have[li.dataset.up] = li; });
    show.forEach(function (it) { if (!have[it.id]) { ul.insertAdjacentHTML('beforeend', upRow(it)); var li = ul.lastElementChild; MO.run(li, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { d: 320, dir: 'in' });
      var cr = li.querySelector('.t-ring.creep .fg'); if (cr) requestAnimationFrame(function () { requestAnimationFrame(function () { if (it.st === 'go' && it.p === 0) cr.style.strokeDashoffset = (RINGC * .28).toFixed(1); }); }); } });   /* a one-piece file creeps towards 72 % by its size, then closes when the server has it */
    [].forEach.call(ul.children, function (li) { if (!show.some(function (it) { return String(it.id) === li.dataset.up; })) li.remove(); });
    var more = UPT.list.length - show.length; UPT.el.querySelector('.t-uptmore').textContent = more > 0 ? L('and {n} more', 'og {n} til').replace('{n}', more) : '';
    upTotal(); }
  function upPaint(it) { var li = UPT.el && UPT.el.querySelector('[data-up="' + it.id + '"]'); if (!li) return; var fg = li.querySelector('.fg'); if (fg && it.st === 'go') { var r = li.querySelector('.t-ring'); if (r && it.p > 0) r.classList.remove('creep'); fg.style.strokeDashoffset = (RINGC * (1 - it.p)).toFixed(1); } }
  function upTotal() { if (!UPT.el) return; var h = upHead(); UPT.el.querySelector('.t-uptt').textContent = h.t; UPT.el.querySelector('.t-uptp').textContent = h.go ? Math.round(h.p * 100) + ' %' : '';
    UPT.el.querySelector('.t-uptbar i').style.transform = 'scaleX(' + h.p.toFixed(3) + ')'; UPT.el.classList.toggle('go', !!h.go); UPT.el.classList.toggle('bad', !h.go && !!h.bad);
    clearTimeout(UPT.hideT); if (!h.go) UPT.hideT = setTimeout(function () { if (UPT.el && !UPT.el.matches(':hover')) upHide(); }, h.bad ? 9000 : 2600); }
  function upProg(it, i, n) { it.p = n ? Math.min(.98, i / n) : 0; upPaint(it); upTotal(); }
  function upEnd(it, ok) { it.st = ok ? 'ok' : 'bad'; it.p = ok ? 1 : it.p; var li = UPT.el && UPT.el.querySelector('[data-up="' + it.id + '"]');
    if (li) { var fg = li.querySelector('.fg'), r = li.querySelector('.t-uptr'), swap = function () { if (!li.isConnected) return; r.innerHTML = ok ? upTick() : '<span class="t-uptbad" title="' + esc(L('Not sent', 'Ikke sendt')) + '">!</span>';
        var tk = r.firstElementChild; MO.run(tk, [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'none' }], { d: 380, dir: 'in' }); };
      if (ok && fg && !MO.off()) { var ring = li.querySelector('.t-ring'); if (ring) ring.classList.remove('creep'); fg.style.strokeDashoffset = '0'; setTimeout(swap, 220); } else swap(); }
    upTotal(); }
  function upHide(now) { var el = UPT.el; if (!el) return; UPT.el = null; UPT.list = UPT.list.filter(function (x) { return x.st === 'go'; }); clearTimeout(UPT.hideT);
    MO.run(el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(16px)' }], { d: 220, e: MO.OUT, dir: 'out', force: true }).then(function () { el.remove(); });
    if (UPT.list.length) upDraw(); }
  window.__teamUpTray = function () { return UPT; };   /* tests */
  async function sendFile(file, pid) {
    if (file.size > FMAX) { toast(L('Too big (over 55 MB): ', 'For stor (over 55 MB): ') + file.name); return false; }
    var g = gOfPid(pid), c = await sendChunks(file, g), fid = c.fid, n = c.n, e = c.e;
    return putRec('file', 'fl' + fid.slice(0, 20), { fid: fid, n: n, e: e, name: String(file.name || 'file').slice(0, 160), type: file.type || '', size: file.size, pid: pid || '', at: Date.now() }, L('File: ', 'Fil: ') + file.name, g);
  }
  async function getFile(d) {
    var parts = [], key = d.k ? await C.importKey('raw', ub64(d.k), 'AES-GCM', false, ['decrypt']) : S.keys[d.e];
    if (!key) throw new Error('key');
    for (var i = 0; i < d.n; i++) {
      var c = await api('fchunk?fid=' + d.fid + '&n=' + i);
      parts.push(new Uint8Array(await C.decrypt({ name: 'AES-GCM', iv: ub64(c.iv), additionalData: TE.encode(d.k ? d.lid + '|' + d.fid + '|' + i : d.fid + '|' + i + '|' + d.e) }, key, ub64(c.ct))));
    }
    return new File(parts, d.name, { type: d.type || 'application/octet-stream' });
  }
  /* open a file in Team: pictures, PDFs and text are shown right here; everything can be downloaded or shared */
  var prevUrl = '';
  function fileKind(t, n) { t = String(t || ''); n = String(n || '').toLowerCase(); return /^image\/(png|jpe?g|gif|webp|avif|bmp|svg)/.test(t) || /\.(png|jpe?g|gif|webp|avif)$/.test(n) ? 'img' : /pdf/.test(t) || /\.pdf$/.test(n) ? 'pdf' : /^text\/|json|csv/.test(t) || /\.(txt|csv|md|json|log)$/.test(n) ? 'text' : /^video\//.test(t) ? 'video' : 'other'; }
  function fileView(f, name, sub) {
    docsReady();
    return docsP.then(function () { return window.DocNaming && window.DocNaming.view ? 0 : loadJs('/dc/doc-naming.js'); }).then(function () {
      if (!window.DocNaming || !window.DocNaming.view) throw new Error('no viewer'); window.DocNaming.view(f, name, { sub: sub, share: true }); });
  }
  function pdfView(f, name) {
    docsReady();
    return docsP.then(function () { return window.DocNaming && window.DocNaming.view ? 0 : loadJs('/dc/doc-naming.js'); }).then(function () {
      if (!window.DocNaming || !window.DocNaming.view) throw new Error('no viewer'); window.DocNaming.view(f, name); });
  }
  function openFile(d) {
    if (prevUrl) { URL.revokeObjectURL(prevUrl); prevUrl = ''; }
    var kind0 = fileKind(d.type, d.name);
    /* a PDF, a picture or a text opens straight in the viewer – Download and Share in its top bar, no box in between (JP 2026-11-25) */
    if ((kind0 === 'pdf' || kind0 === 'img' || kind0 === 'text') && !d.msg) { toast(L('Opening …', 'Åpner …'));
      return getFile(d).then(function (f) { S.prevFile = f; return fileView(f, d.name, [fsize(d.size), d.who ? L('from ', 'fra ') + d.who : '', d.at ? fmtTime(d.at) : ''].filter(Boolean).join(' · ')); })
        .then(function () { var tt = document.getElementById('toast'); if (tt && !tt.classList.contains('undo')) tt.classList.remove('on'); }, function (x) { toast(x && x.message === 'no viewer' ? L('Could not open the file.', 'Klarte ikke å åpne filen.') : failMsg(x)); }); }
    var kind = fileKind(d.type, d.name), meta = [fsize(d.size), d.who ? L('from ', 'fra ') + d.who : '', d.at ? fmtTime(d.at) : ''].filter(Boolean).join(' · ');
    openSheet('<h2 class="t-prevh">' + esc(d.name) + '</h2><p class="t-small">' + esc(meta) + '</p>' + (d.msg ? '<p class="t-prevmsg">' + esc(d.msg) + '</p>' : '') + '<div class="t-prev" id="prevBox"><p class="t-small">' + esc(L('Opening …', 'Åpner …')) + '</p></div>' +
      '<div class="t-acts2"><button class="t-btn" type="button" data-act="fdl" disabled>' + L('Download', 'Last ned') + '</button>' + (navigator.share ? '<button class="t-btn ghost" type="button" data-act="fshare" disabled>' + L('Share', 'Del') + '</button>' : '') + '</div><button class="t-btn ghost wide" type="button" data-act="close">' + L('Close', 'Lukk') + '</button>', 'wide');
    getFile(d).then(function (f) {
      var box = document.getElementById('prevBox'); if (!box) return;
      S.prevFile = f; prevUrl = URL.createObjectURL(f);
      document.querySelectorAll('[data-act=fdl],[data-act=fshare]').forEach(function (b) { b.disabled = false; });
      if (kind === 'img') box.innerHTML = '<img src="' + prevUrl + '" alt="' + esc(d.name) + '">';
      else if (kind === 'pdf') {   /* the viewer from Documents: pinch and double-tap zoom the PDF itself, not the whole page (JP 2026-11-23 – a PDF in a frame can't be zoomed on its own on iPhone/iPad) */
        box.innerHTML = '<p class="t-small">' + esc(L('Opening …', 'Åpner …')) + '</p>';
        pdfView(f, d.name).then(function () { box.innerHTML = '<button class="t-btn ghost" type="button" data-act="fpview">' + esc(L('Show the PDF again', 'Vis PDF-en igjen')) + '</button>'; },
          function () { box.innerHTML = '<iframe src="' + prevUrl + '#view=FitH" title="' + esc(d.name) + '"></iframe>'; });
      }
      else if (kind === 'video') box.innerHTML = '<video src="' + prevUrl + '" controls playsinline></video>';
      else if (kind === 'text' && f.size < 6e6) f.text().then(function (t) { box.innerHTML = '<pre>' + esc(t.slice(0, 200000)) + '</pre>'; });
      else box.innerHTML = '<p class="t-empty">' + esc(L('This kind of file can’t be shown here – download it to open it.', 'Denne filtypen kan ikke vises her – last den ned for å åpne den.')) + '</p>';
    }, function () { var box = document.getElementById('prevBox'); if (box) box.innerHTML = '<p class="t-err">' + esc(L('Could not open the file.', 'Klarte ikke å åpne filen.')) + '</p>'; });
  }
  function saveFile(f) { var u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }
  function projPick(name, cur) { return '<select name="' + name + '"><option value="">' + esc(L('No project', 'Uten prosjekt')) + '</option>' + projects().map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === cur ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select>'; }
  /* switch an upload link off (Files, or the project's Filer): files already sent stay */
  async function upOff(id) { var lo = S.recs[id]; if (!lo || !lo.d || !(await sure(L('Switch off this upload link? Nobody can send more on it. The files already sent stay here until you name, move or delete them.', 'Slå av denne opplastingslenken? Ingen kan sende mer med den. Filene som er sendt, blir liggende her til du gir dem navn, flytter eller sletter dem.')))) return; try { await api('uplink?lid=' + lo.d.lid, { method: 'DELETE' }); await putRec('upl', lo.id, Object.assign({}, lo.d, { off: 1, exp: Math.min(lo.d.exp, Date.now()) })); draw(); toast(L('The link is switched off', 'Lenken er slått av')); } catch (x) { toast(failMsg(x)); } }
  function links() { return list('upl').filter(function (r) { return r.d.exp > Date.now() - 30 * 864e5; }).sort(function (a, b) { return b.d.exp - a.d.exp; }); }
  function filesHtml() {
    var fl = files(), by = {}, out = '';
    /* Opplastinger is only about links (JP 2026-11-25 08:49): the link button; Add files / Take a photo and Shared files went –
       project files live in Levering, contractors' files come on links. Shared files made before still show below until deleted. */
    if (rank() >= 1) out += '<div class="t-uptop t-noprint"><button class="t-btn sm" type="button" data-act="uplink">' + ic('plus') + ' ' + L('New upload link', 'Ny opplastingslenke') + '</button></div>';   /* the same place and look as New project (2026-11-27) */
    /* Opplastinger shows what is live or waiting – no history (JP 2026-11-24 22:56): a project's link sends its files straight into the
       project's Levering; a link without a project keeps its files here until you rename and download them, put them in a project or just download them */
    var ls = links().filter(function (r) { var live = r.d.exp > Date.now() && !r.d.off, hasP = r.d.pid && projName(r.d.pid); return live || !hasP; });
    ls = ls.filter(function (r) { return !(S.upWipe && S.upWipe[r.d.lid]); });   /* "Slett filene" waits out its Undo time hidden */
    /* the card (JP 2026-11-25): what acts on the link (Remind, Copy, Switch off – or Delete the files once it is off) sits small next to the title;
       what acts on the files (Name and download, Put in a project) at the bottom; each file has its own eye and download */
    /* a switched-off link is shown only once it is known to hold files – drawn and then taken away, the cards jumped (live audit 2026-12-08) */
    var upKnown = S.upHas || (S.upHas = {}), shown = ls.filter(function (r) { return (r.d.exp > Date.now() && !r.d.off) || upKnown[r.d.lid]; });
    if (!shown.length) out += '<p class="t-lnone" data-upnone>' + ic('docs') + '<span>' + L('No upload links right now. Send one to a contractor: files for a project go straight into its Delivery step, others wait here.', 'Ingen opplastingslenker nå. Send en til en entreprenør: filer til et prosjekt legges rett i Levering, andre venter her.') + '</span></p>';
    if (ls.length) out += '<p class="t-h" data-uphead' + (shown.length ? '' : ' hidden') + '>' + L('Upload links', 'Opplastingslenker') + '</p>' + ls.map(function (r) { var live = r.d.exp > Date.now() && !r.d.off, hasP = !!(r.d.pid && projName(r.d.pid));
      var top = live ? remindBtn(r) + '<button class="t-btn sm ghost" type="button" data-act="upcopy" data-id="' + esc(r.id) + '">' + L('Copy the link', 'Kopier lenken') + '</button>' + (rank() >= 1 ? '<button class="t-btn sm ghost t-danger" type="button" data-act="upoff" data-id="' + esc(r.id) + '">' + L('Switch off', 'Slå av') + '</button>' : '')
        : (!hasP && rank() >= 1 ? '<button class="t-btn sm ghost t-danger" type="button" data-act="upwipe" data-id="' + esc(r.id) + '" hidden>' + L('Delete the files', 'Slett filene') + '</button>' : '');
      return '<div class="t-card t-upl" data-lid="' + esc(r.d.lid) + '"' + (hasP ? '' : ' data-upwait') + (live || upKnown[r.d.lid] ? '' : ' hidden') + '><div class="t-uph"><h2>' + esc(hasP ? projName(r.d.pid) : (r.d.label || L('Upload link', 'Opplastingslenke'))) + ' <span class="t-chip t-upcount"></span></h2>' + (top ? '<div class="t-uphb">' + top + '</div>' : '') + '</div>' +
        '<p class="t-small">' + esc((live ? L('Works until ', 'Virker til ') + fmtTime(r.d.exp) : L('Switched off – nobody can send more', 'Slått av – ingen kan sende mer')) + ' · ' + (hasP ? L('files go straight into the project', 'filene legges rett i prosjektet') : L('no project', 'uten prosjekt'))) + '</p>' + (live ? lateLine(r) : '') +
        (hasP ? '<p class="t-small"><a href="#dc=' + esc(r.d.pid) + '">' + L('Open the project', 'Åpne prosjektet') + '</a></p>' : '<ul class="t-list" data-ups="' + esc(r.d.lid) + '"><li class="t-small">' + esc(L('Looking for files …', 'Ser etter filer …')) + '</li></ul><div class="t-upacts" data-upacts="' + esc(r.d.lid) + '" hidden></div>') + '</div>'; }).join('');
    fl.forEach(function (r) { var k = r.d.pid || ''; (by[k] = by[k] || []).push(r); });
    if (!fl.length) return out;
    out += '<p class="t-h"><span>' + L('Shared files', 'Delte filer') + '</span><span>' + fl.length + '</span></p>';
    Object.keys(by).sort(function (a, b) { return (projName(a) || '~').localeCompare(projName(b) || '~'); }).forEach(function (k) {
      out += '<p class="t-sub">' + esc(projName(k) || L('No project', 'Uten prosjekt')) + '</p><ul class="t-list">' + by[k].map(function (r) {
        return '<li><button class="t-row" type="button" data-act="fopen" data-id="' + esc(r.id) + '"><span class="grow"><span>' + esc(r.d.name) + '</span><small>' + esc([fsize(r.d.size), r.d.from ? (r.d.who ? L('from ', 'fra ') + r.d.who : L('from the upload link', 'fra opplastingslenken')) : nameOf(r.by), fmtTime(r.d.at || r.t)].filter(Boolean).join(' · ')) + '</small></span></button>' + (rank() >= 1 ? '<button class="t-icon" type="button" data-act="fdel" data-id="' + esc(r.id) + '" aria-label="' + esc(L('Delete', 'Slett')) + '">×</button>' : '') + '</li>';
      }).join('') + '</ul>';
    });
    return out;
  }
  /* when the last card goes (an old link with nothing waiting), the heading goes too and the empty text shows (2026-11-27 – a lone heading was left) */
  function upEmpty() { if (document.querySelector('#app .t-upl')) return; if (document.querySelector('#app [data-upnone]')) { var hh = document.querySelector('#app [data-uphead]'); if (hh) hh.remove(); return; } var h = document.querySelector('#app [data-uphead]'); if (!h) return; var p = document.createElement('p'); p.className = 't-lnone'; p.innerHTML = ic('docs') + '<span></span>'; p.lastChild.textContent = L('No upload links right now. Send one to a contractor: files for a project go straight into its Delivery step, others wait here.', 'Ingen opplastingslenker nå. Send en til en entreprenør: filer til et prosjekt legges rett i Levering, andre venter her.'); h.replaceWith(p); }
  /* what came in on each upload link: the names are opened here with the link's key */
  async function loadUploads() {
    var ls = links(); if (!ls.length) return;
    for (var i = 0; i < ls.length; i++) {
      var r = ls[i], ul = document.querySelector('[data-ups="' + r.d.lid + '"]'); if (!ul) continue;
      try {
        var w = await linkIn(r), card = ul.closest('.t-upl'), cnt = card && card.querySelector('.t-upcount'), acts = document.querySelector('[data-upacts="' + r.d.lid + '"]'), live = r.d.exp > Date.now() && !r.d.off;
        if (!w.length && !live) { if (S.upHas) delete S.upHas[r.d.lid]; if (card) card.remove(); upEmpty(); continue; }   /* an old link with nothing waiting is gone */
        if (w.length) { (S.upHas || (S.upHas = {}))[r.d.lid] = 1; if (card && card.hidden) { card.hidden = false; var uh = document.querySelector('#app [data-uphead]'), un = document.querySelector('#app [data-upnone]'); if (uh) uh.hidden = false; if (un) un.remove(); } }
        if (cnt) cnt.textContent = w.length ? L(w.length + ' waiting', w.length + ' venter') : '';
        var groups = {}, order = []; w.forEach(function (um) { var g = um.b || um.fid; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(um); });
        ul.innerHTML = order.length ? order.map(function (g) { var l = groups[g], m0 = l[0];
          return '<li class="t-upb"><div class="t-upbh"><b>' + esc(m0.who || L('Someone with the link', 'Noen med lenken')) + '</b><span class="t-small">' + esc(fmtTime(m0.at)) + '</span></div>' + (m0.msg ? '<p class="t-prevmsg">' + esc(m0.msg) + '</p>' : '') +
            '<ul class="t-list">' + l.map(function (x) { return '<li class="t-uprow"><button class="t-row" type="button" data-act="upopen" data-fid="' + esc(x.fid) + '"><span class="grow"><span>' + esc(x.name) + '</span><small>' + esc(fsize(x.size)) + '</small></span></button>' +
              '<button class="t-icon t-icsm" type="button" data-act="upopen" data-fid="' + esc(x.fid) + '" aria-label="' + esc(L('Show ', 'Vis ') + x.name) + '" title="' + esc(L('Show', 'Vis')) + '">' + ic('eye') + '</button><button class="t-icon t-icsm" type="button" data-act="updl1" data-fid="' + esc(x.fid) + '" aria-label="' + esc(L('Download ', 'Last ned ') + x.name) + '" title="' + esc(L('Download', 'Last ned')) + '">' + ic('dl') + '</button></li>'; }).join('') + '</ul></li>'; }).join('')
          : '<li class="t-small">' + esc(L('Nothing waiting.', 'Ingenting venter.')) + '</li>';
        if (acts) { acts.hidden = !w.length || rank() < 1; acts.innerHTML = '<div class="t-btns"><button class="t-btn" type="button" data-act="upren" data-lid="' + esc(r.d.lid) + '">' + L('Name and download', 'Gi navn og last ned') + '</button><button class="t-btn ghost" type="button" data-act="upproj" data-lid="' + esc(r.d.lid) + '">' + L('Put in a project', 'Legg i prosjekt') + '</button></div><button class="t-btn sm ghost t-upall" type="button" data-act="upzip" data-lid="' + esc(r.d.lid) + '">' + ic('dl') + L('Download all as they are', 'Last ned alle som de er') + '</button>'; }
        var wb = card && card.querySelector('[data-act=upwipe]'); if (wb) wb.hidden = !w.length;
      } catch (x) { ul.innerHTML = '<li class="t-small">' + esc(failMsg(x)) + '</li>'; }
    }
  }
  /* a link without a project gets one: its files (and anything sent later) go into that project's Levering when it opens */
  async function linkToProject(lid, pid) { var lr = links().filter(function (x) { return x.d.lid === lid; })[0]; if (!lr || !pid) return; if (!(await putRec('upl', lr.id, Object.assign({}, lr.d, { pid: pid }), undefined, gOfPid(pid) || undefined))) return; closeSheet(true); S.dtab = 'doc'; location.hash = '#dc=' + pid; draw(); }
  /* the files on a link that nobody has taken yet – their names opened with the link's key */
  async function linkIn(r) {
    if (!r || !r.d || !r.d.key) return [];
    var j = await api('uploads?lid=' + r.d.lid), key = await C.importKey('raw', ub64(r.d.key), 'AES-GCM', false, ['decrypt']), out = [];
    S.upMeta = S.upMeta || {};
    for (var k = 0; k < j.files.length; k++) { var u = j.files[k], meta = null; if (u.kept) continue;
      try { meta = JSON.parse(TD.decode(await C.decrypt({ name: 'AES-GCM', iv: ub64(u.name.iv), additionalData: TE.encode(r.d.lid + '|' + u.fid + '|name') }, key, ub64(u.name.ct)))); } catch (x) { meta = { name: L('(could not be read)', '(kunne ikke leses)') }; }
      out.push(S.upMeta[u.fid] = { fid: u.fid, n: u.n, name: String(meta.name || 'file').slice(0, 160), type: meta.type || '', size: meta.size || u.size, lid: r.d.lid, k: r.d.key, pid: r.d.pid, from: r.d.lid, who: String(meta.who || '').slice(0, 120), msg: String(meta.msg || '').slice(0, 1000), at: u.t, b: meta.b }); }
    return out.sort(function (a, b) { return b.at - a.at; });
  }
  /* the files themselves, ready for Documents (each knows its link, so the link's copy can go once it is safe elsewhere) */
  async function linkFiles(r) { var w = await linkIn(r), out = []; for (var i = 0; i < w.length; i++) { try { var f = await getFile(w[i]); f._upf = w[i].fid; f._uplid = w[i].lid; f._who = w[i].who; out.push(f); } catch (x) {} } return out; }
  function upDone(lid, fids) { if (rank() < 1 || !lid || !fids || !fids.length) return Promise.resolve(); return api('uprm', { method: 'POST', body: { lid: lid, fids: fids } }).then(function () { if (S.dtab === 'files') draw(); }).catch(function () {}); }
  /* a deleted project's links close (after the Undo time) – the contractor then sees that the link has run out */
  async function linksOff(pid) { var L0 = list('upl').filter(function (r) { return r.d && r.d.pid === pid && !r.d.off; }); for (var i = 0; i < L0.length; i++) { var lo = L0[i]; try { await api('uplink?lid=' + lo.d.lid, { method: 'DELETE' }); await putRec('upl', lo.id, Object.assign({}, lo.d, { off: 1 })); } catch (x) {} } }

  /* keep files from an upload link in the project's shared files – and tell the sender they were received */
  async function keepUploads(fids) {
    var done = [], lid = '';
    for (var i = 0; i < fids.length; i++) { var uk = (S.upMeta || {})[fids[i]]; if (!uk) continue; lid = uk.lid; if (await putRec('file', 'fl' + uk.fid.slice(0, 20), uk, L('File: ', 'Fil: ') + uk.name, gOfPid(uk.pid))) done.push(uk.fid); }
    if (done.length) { api('upkept', { method: 'POST', body: { lid: lid, fids: done } }).catch(function () {}); toast(L(done.length === 1 ? 'Kept in the project files' : done.length + ' files kept in the project files', done.length === 1 ? 'Lagt i prosjektfilene' : done.length + ' filer lagt i prosjektfilene')); draw(); }
  }
  /* the contractor's live list (2026-11-21, JP): for every open upload link on a project, what is still missing or
     sent back – code, document type, planned name, due date – encrypted with that link's key (only someone with the
     link can read it) and sent when it changes. The upload page shows it. */
  function needsFor(pid) {
    var p = (docRO().dctl || []).filter(function (x) { return x.id === pid; })[0]; if (!p) return null;
    var out = [];
    (p.lines || []).forEach(function (l) {
      var st = l.st || 'missing'; if (['missing', 'rej', 'cmt'].indexOf(st) < 0) return;
      out.push({ c: String(l.code || '').slice(0, 12), s: String(l.sys || '').slice(0, 80), t: String(l.type || l.name || '').slice(0, 60), p: String(l.planned || '').slice(0, 120), st: st, due: String(l.due || '').slice(0, 10) });
    });
    return out.slice(0, 600);
  }
  async function pushNeeds() {
    if (!S.me || !S.me.member || S.me.member.role === 'read') return;   /* only those who may write; the server checks too */
    var L0 = links().filter(function (r) { return r.d && r.d.pid && r.d.key && !r.d.off && r.d.exp > Date.now(); });
    for (var i = 0; i < L0.length; i++) {
      var d = L0[i].d, items = needsFor(d.pid); if (!items) continue;
      var body = JSON.stringify({ v: 1, items: items }), mark = 'team.needs.' + d.lid, h = body.length + ':' + body.split('').reduce(function (a, c) { return (a * 31 + c.charCodeAt(0)) | 0; }, 7);
      try { if (localStorage.getItem(mark) === h) continue; } catch (e) {}
      try {
        var k = await C.importKey('raw', ub64(d.key), 'AES-GCM', false, ['encrypt']), iv = rnd(12);
        var ct = await C.encrypt({ name: 'AES-GCM', iv: iv, additionalData: TE.encode(d.lid + '|needs') }, k, TE.encode(body));
        await api('upneeds', { method: 'POST', body: { lid: d.lid, iv: b64(iv), ct: b64(ct) } });
        try { localStorage.setItem(mark, h); } catch (e) {}
      } catch (e) { /* read-only members, or offline: the next draw tries again */ }
    }
  }
  window.__pushNeeds = pushNeeds;
  window.__teamSendFile = function (f, pid) { return sendFile(f, pid || '').then(function (r) { draw(); return r; }); };   /* tests only: Opplastinger has no Add files any more – the file storage is still tested through this */
  /* remind the contractor (2026-11-21, JP): on a live link with a project, what is late (deadline passed, still missing or
     sent back) is counted on the card, and "Remind" makes a short message with those items and the link – shared from the
     phone (Mail, SMS, Teams …) or copied. Nothing is sent by the server. */
  function today0() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function lateOf(pid) { var n = needsFor(pid) || [], t = today0(); return { all: n, late: n.filter(function (x) { return x.due && x.due < t && (x.st === 'missing' || x.st === 'rej'); }) }; }
  function lateLine(r) { if (!r.d.pid) return ''; var o = lateOf(r.d.pid); return o.late.length ? '<p class="t-small t-late">' + esc(L(o.late.length === 1 ? '1 item is late' : o.late.length + ' items are late', o.late.length === 1 ? '1 dokument er forsinket' : o.late.length + ' dokumenter er forsinket')) + '</p>' : ''; }
  function remindBtn(r) {
    if (!r.d.pid || rank() < 1) return ''; var o = lateOf(r.d.pid); if (!o.all.length) return '';
    return '<button class="t-btn sm" type="button" data-act="upremind" data-id="' + esc(r.id) + '">' + esc(o.late.length ? L('Remind about the late ones', 'Påminn om de forsinkede') : L('Remind about what is missing', 'Påminn om det som mangler')) + '</button>';
  }
  function fmtDue(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? m[3] + '.' + m[2] + '.' + m[1] : ''; }
  function remindText(d) {
    var o = lateOf(d.pid), use = (o.late.length ? o.late : o.all).slice(0, 40), more = (o.late.length ? o.late : o.all).length - use.length, pn = projName(d.pid) || '';
    var line = function (x) { return '– ' + [x.c, x.t || x.s].filter(Boolean).join(' ') + (x.st === 'rej' ? L(' (sent back – needs a new version)', ' (sendt i retur – trenger ny versjon)') : '') + (x.due ? L(' – deadline ', ' – frist ') + fmtDue(x.due) : ''); };
    return [L('Hi!', 'Hei!'), '', (o.late.length ? L('A reminder about documentation for ' + pn + ' that is past its deadline:', 'En påminnelse om FDV-dokumentasjon for ' + pn + ' som har passert fristen:') : L('A reminder about what is still missing for ' + pn + ':', 'En påminnelse om det som fortsatt mangler for ' + pn + ':')), '']
      .concat(use.map(line), more > 0 ? [L('… and ' + more + ' more – see the list on the page.', '… og ' + more + ' til – se listen på siden.')] : [], ['', L('Send the files here (the page shows the whole list):', 'Send filene her (siden viser hele listen):'), linkUrl(d), '', L('Thanks!', 'Takk!')]).join('\n');
  }
  function linkUrl(d) { return 'https://jplundberg.com/upload/#' + S.tid + '.' + d.lid + '.' + d.key + '.' + encodeURIComponent(projName(d.pid) || d.label || ''); }
  function uplinkSheet() {
    openSheet('<h2>' + L('Upload link for a contractor', 'Opplastingslenke til en entreprenør') + '</h2><p class="t-small">' + L('Anyone with the link can send files to the project – no account needed. The files are encrypted in their browser; only the team can open them. Nobody can see what is already there.', 'Alle med lenken kan sende filer til prosjektet – uten konto. Filene krypteres i nettleseren deres; bare teamet kan åpne dem. Ingen kan se det som allerede ligger der.') + '</p>' +
      '<form class="t-form" data-form="uplink"><label class="t-lbl">' + L('Project', 'Prosjekt') + projPick('pid', S.fproj) + '</label><label class="t-lbl">' + L('Works for', 'Virker i') + '<select name="days"><option value="7">' + L('1 week', '1 uke') + '</option><option value="14" selected>' + L('2 weeks', '2 uker') + '</option><option value="30">' + L('30 days', '30 dager') + '</option><option value="60">' + L('60 days', '60 dager') + '</option></select></label>' +
      '<p class="t-err" id="err"></p><button class="t-btn wide" type="submit">' + L('Make the link', 'Lag lenken') + '</button><button class="t-btn ghost wide" type="button" data-act="close">' + L('Cancel', 'Avbryt') + '</button></form>');
  }
  async function onUpNew(f) { var nm = f.name.value.trim(); if (!nm) { f.name.focus(); return; } await docsReady(); var pid = window.DocTools && window.DocTools.newProject(nm); if (pid) await linkToProject(f.dataset.lid, pid); }
  async function onUplink(f) {
    busy(f, true);
    try {
      var lid = hexId(8), kraw = new Uint8Array(await C.exportKey('raw', await C.generateKey(AES, true, ['encrypt', 'decrypt']))), key = b64(kraw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      var lg = gOfPid(f.pid.value) || undefined;   /* the link follows its project's access (audit 2026-11-29) */
      var j = await api('uplink', { method: 'POST', body: { lid: lid, days: +f.days.value, g: lg } }), d = { lid: lid, key: key, pid: f.pid.value, label: projName(f.pid.value), exp: j.exp };
      if (!(await putRec('upl', 'ul' + lid, d, L('Upload link: ', 'Opplastingslenke: ') + (d.label || ''), lg))) { busy(f, false); return; }
      var url = linkUrl(d);
      openSheet('<h2>' + L('The link', 'Lenken') + '</h2><p class="t-small">' + L('Send it to the contractor. It works until ', 'Send den til entreprenøren. Den virker til ') + esc(fmtTime(d.exp)) + '.</p><input class="t-in" id="invLink" readonly value="' + esc(url) + '">' +
        '<button class="t-btn wide" type="button" data-act="copyInvite">' + L('Copy', 'Kopier') + '</button>' + (navigator.share ? '<button class="t-btn ghost wide" type="button" data-act="shareInvite">' + L('Share', 'Del') + '</button>' : '') + '<button class="t-btn ghost wide" type="button" data-act="close">' + L('Done', 'Ferdig') + '</button>');
    } catch (x) { setErr(failMsg(x)); busy(f, false); }
  }

  /* ---------- push when Team is closed (Settings): only "someone changed something" – never what was written ---------- */
  function pushOn() { try { return localStorage.getItem('team.push.' + S.tid) === '1'; } catch (e) { return false; } }
  function swReg() { return 'serviceWorker' in navigator ? navigator.serviceWorker.register('/sw.js').then(function () { return navigator.serviceWorker.ready; }) : Promise.reject(new Error('sw')); }
  async function setPush(on) {
    try {
      var reg = await swReg();
      if (!on) { var s0 = await reg.pushManager.getSubscription(); if (s0) await api('push', { method: 'POST', body: { endpoint: s0.endpoint, on: false } }); localStorage.removeItem('team.push.' + S.tid); toast(L('Push is off for this team on this device', 'Push er av for dette teamet på denne enheten')); return; }
      if (!window.Notification || !reg.pushManager) throw new Error('none');
      if (Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted') { toast(L('Notifications are not allowed in this browser', 'Varsler er ikke tillatt i denne nettleseren')); return; }
      var k = (await api('push')).key, sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: ub64(k) });
      await api('push', { method: 'POST', body: { sub: sub.toJSON(), on: true } });
      localStorage.setItem('team.push.' + S.tid, '1'); toast(L('Push is on – you hear about changes when Team is closed', 'Push er på – du får beskjed om endringer når Team er lukket'));
    } catch (x) { toast(x && x.status ? failMsg(x) : L('This browser cannot get push notifications. On iPhone: add Team to the Home Screen first.', 'Denne nettleseren kan ikke få push-varsler. På iPhone: legg Team til på Hjem-skjermen først.')); }
  }

  /* ---------- the overview: all projects at a glance, and the week in short ---------- */
  /* the projects at a glance (JP 2026-11-16 20:36 "needs to be better to visualize"): a card per project – name and what tells the
     same names apart, the share approved as a big number, one bar split by status, and the counts behind it */
  /* Befaringer on Oversikt (audit 2026-11-30): the ones not finished, with TG3 and immediate actions – the same numbers as on the befaring */
  function inspCard() {
    if (!pageOn('insp')) return '';
    var ins = list('insp').filter(function (r) { return r.d && r.d.v === 2 && r.d.st !== 'done'; }); if (!ins.length) return '';
    var fs = list('inf'), PR = { now: 1, y1: 1 }, st = { '': ['', L('Not started', 'Ikke startet')], go: ['warn', L('In progress', 'Pågående')] };
    return '<p class="t-h"><span>' + L('Inspections in progress', 'Befaringer under arbeid') + '</span><span>' + ins.length + '</span></p><div class="t-projs">' + ins.slice(0, 6).map(function (r) {
      var f = fs.filter(function (x) { return x.d && x.d.pi === r.id; }), t3 = f.filter(function (x) { return String(x.d.tg) === '3'; }).length;
      var now = f.filter(function (x) { var p = x.d.pri || (x.d.tg !== 'iu' && x.d.tg !== '' && x.d.tg != null && x.d.kg !== '' && x.d.kg != null && (+x.d.tg) * (+x.d.kg) >= 6 ? 'now' : ''); return p === 'now'; }).length, s0 = st[r.d.st || ''] || st[''];
      return '<a class="t-card t-link t-inspc" href="#in=' + esc(r.id) + '"><h2>' + esc(r.d.name || L('Inspection', 'Befaring')) + '</h2><span class="t-small">' + esc([r.d.no, r.d.date ? fmtDate(r.d.date) : ''].filter(Boolean).join(' · ')) + '</span><span class="t-chips t-inspcc"><span class="t-chip ' + s0[0] + '">' + s0[1] + '</span><span class="t-chip">' + (f.length === 1 ? L('1 finding', '1 funn') : L(f.length + ' findings', f.length + ' funn')) + '</span>' + (t3 ? '<span class="t-chip bad">' + t3 + ' TG3</span>' : '') + (now ? '<span class="t-chip bad">' + now + ' ' + (now === 1 ? L('immediate', 'strakstiltak') : L('immediate', 'strakstiltak')) + '</span>' : '') + '</span></a>'; }).join('') + '</div>';
  }
  function projectsCard() {
    var ps = docRO().dctl || []; if (!ps.length) return '';
    var SEG = [['ok', L('approved', 'godkjent')], ['cmt', L('approved with comments', 'godkjent med merknad')], ['recv', L('to check', 'til kontroll')], ['rej', L('not approved', 'ikke godkjent')], ['missing', L('missing', 'mangler')]];
    var nmN = {}; ps.forEach(function (p) { var n = String(p.name || '').trim().toLowerCase(); nmN[n] = (nmN[n] || 0) + 1; });   /* two with one name: the day each was made tells them apart (JP 2026-11-28 live check) */
    return '<p class="t-h"><span>' + L('Projects', 'Prosjekter') + '</span><span>' + ps.length + '</span></p><div class="t-projs">' + ps.map(function (p) {
      var all = p.lines || [], ls = all.filter(function (l) { return l.st !== 'na'; }), c = { ok: 0, cmt: 0, recv: 0, rej: 0, missing: 0 };
      ls.forEach(function (l) { c[c[l.st] != null ? l.st : 'missing']++; });
      var done = c.ok + c.cmt, pct = ls.length ? Math.round(done / ls.length * 100) : 0, due = p.due || p.deadline || '', late = due && due < today() && done < ls.length;
      var sub = [p.no, p.trade || p.type, p.site || p.addr, p.who, nmN[String(p.name || '').trim().toLowerCase()] > 1 && p.made ? L('made ', 'laget ') + fmtDate(String(p.made).slice(0, 10)) + (ps.some(function (q) { return q !== p && String(q.name || '').trim().toLowerCase() === String(p.name || '').trim().toLowerCase() && String(q.made || '').slice(0, 10) === String(p.made).slice(0, 10); }) ? ' ' + new Date(p.made).toTimeString().slice(0, 5) : '') : ''].filter(Boolean).join(' · ');
      var bar = ls.length ? '<span class="t-pbar" role="img" aria-label="' + esc(SEG.filter(function (g) { return c[g[0]]; }).map(function (g) { return c[g[0]] + ' ' + g[1]; }).join(', ')) + '">' + SEG.map(function (g) { return c[g[0]] ? '<i class="s-' + g[0] + '" style="flex:' + c[g[0]] + '"></i>' : ''; }).join('') + '</span>' : '';
      var keys = ls.length ? '<span class="t-pkeys">' + SEG.filter(function (g) { return c[g[0]]; }).map(function (g) { return '<span><i class="s-' + g[0] + '"></i><b class="t-num">' + c[g[0]] + '</b> ' + g[1] + '</span>'; }).join('') + (all.length > ls.length ? '<span><i class="s-na"></i><b class="t-num">' + (all.length - ls.length) + '</b> ' + L('not relevant', 'ikke relevant') + '</span>' : '') + '</span>' : '<span class="t-small">' + L('No document plan yet', 'Ingen dokumentplan ennå') + '</span>';
      return '<a class="t-proj" href="#dc=' + esc(p.id) + '"><span class="t-ptop"><span class="grow"><b>' + esc(p.name) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' +
        (ls.length ? '<span class="t-pbig' + (pct === 100 ? ' all' : '') + '"><b class="t-num">' + pct + ' %</b><small>' + L(done + ' of ' + ls.length + ' approved', done + ' av ' + ls.length + ' godkjent') + '</small></span>' : '') + '</span>' + bar + keys +
        (due ? '<span class="t-pdue' + (late ? ' t-warn' : '') + '">' + esc((late ? L('Overdue ', 'Forfalt ') : L('Due ', 'Frist ')) + fmtDate(due)) + '</span>' : '') + '</a>';
    }).join('') + '</div>';
  }


  /* ---------- clocking in and out (Phase G, JP 2026-11-15) ----------
     Admins turn it on for the whole team and can switch it off person by person (record cfgclock, kind cfg – only
     admins may save it, the server checks). Each clock-in is a clk record of your own (start, end, project), encrypted
     like the rest; you only change your own. It shows on Overview as a card with the running time and this week's hours;
     admins see everyone's week on the Team tab. */
  /* the three Documents tabs can be switched off for the whole team by an admin (JP 2026-11-19 21:42); all three off = no Documents in the menu */
  var DTABS = [['doc', 'Projects', 'Prosjekter'],   /* the page is already called Documentation (live review 2026-11-25) */ ['files', 'Uploads', 'Opplastinger']];   /* Befaringer has its own menu item now (JP 2026-11-30 17:34) */
  /* menu items an admin can switch off for the whole team: Befaringer (record cfgpages {off}); a team that had Befaringer off as a Documentation tab starts with it off */
  function pagesOff() { var r = (S.recs || {}).cfgpages; if (r && !r.del && r.d && Array.isArray(r.d.off)) return r.d.off.filter(function (x) { return /^(insp|fo|dr|dr\.(et|av|an|avt|ao|en)|fo\.(reg|lov|kost|ks|rap)|meet|act|vh\.plan|ut)$/.test(x); }); var o = (S.recs || {}).cfgdoctabs; return o && !o.del && o.d && Array.isArray(o.d.off) && o.d.off.indexOf('insp') >= 0 ? ['insp'] : []; }
  function pageOn(key) { if (pagesOff().indexOf(key) >= 0) return false; var gr = myGr(); if (!gr || key === 'insp') return true; return gKey(gr, key === 'dr' ? 'drift' : key) !== 'none'; }   /* a person's grid hides the areas and tabs they have Ingen in (the switches stay the team's) */
  async function pageSet(key, on) { var off = pagesOff().filter(function (x) { return x !== key; }); if (!on) off.push(key); if (await putRec('cfg', 'cfgpages', { off: off }, L('Menu', 'Meny'))) { if (S.sheet) settingsSheet(); draw(); } }
  function dtabsOff() { var r = (S.recs || {}).cfgdoctabs; var d = r && !r.del && r.d ? r.d : {}; return Array.isArray(d.off) ? d.off.filter(function (x) { return /^(doc|files)$/.test(x); }) : []; }
  function dtabsOn() { var off = dtabsOff(), gr = myGr(); return DTABS.filter(function (t) { return off.indexOf(t[0]) < 0 && (!gr || gKey(gr, t[0] === 'doc' ? 'dc.doc' : 'dc.files') !== 'none'); }); }
  async function dtabsSet(key, on) { var o0 = (S.recs || {}).cfgdoctabs, keepI = o0 && !o0.del && o0.d && Array.isArray(o0.d.off) && o0.d.off.indexOf('insp') >= 0 ? ['insp'] : []; var off = dtabsOff().filter(function (x) { return x !== key; }).concat(keepI); if (!on) off.push(key); if (await putRec('cfg', 'cfgdoctabs', { off: off }, L('Documents tabs', 'Faner i Dokumenter'))) { if (S.sheet) settingsSheet(); draw(); } }
  function dtabsAdmin() {
    if (rank() < 3) return '';
    var off = dtabsOff(), pon = pageOn('insp'), sw = function (attr, key, on, t1, t2, onTxt, offTxt) { return '<label class="t-switch"><span><b>' + L(t1, t2) + '</b><small>' + (on ? onTxt : offTxt) + '</small></span><input type="checkbox" ' + attr + '="' + key + '"' + (on ? ' checked' : '') + '></label>'; };
    var ON = L('On for everyone in the team', 'På for alle i teamet'), OFFT = L('Off – nobody sees this tab', 'Av – ingen ser denne fanen');
    return '<p class="t-h">' + L('The menu', 'Menyen') + '</p>' + sw('data-pgoff', 'meet', pageOn('meet'), 'Meetings in the menu', 'Møter i menyen', ON, L('Off – nobody sees Meetings', 'Av – ingen ser Møter')) + sw('data-pgoff', 'act', pageOn('act'), 'Actions in the menu', 'Oppgaver i menyen', ON, L('Off – nobody sees Actions', 'Av – ingen ser Oppgaver')) + sw('data-pgoff', 'fo', pageOn('fo'), 'Management in the menu', 'Forvaltning i menyen', ON, L('Off – nobody sees Management', 'Av – ingen ser Forvaltning')) +
      [['fo.reg', 'Management – Properties and buildings', 'Forvaltning – Eiendommer og bygg'], ['fo.lov', 'Management – Required by law', 'Forvaltning – Lovpålagt'], ['fo.kost', 'Management – Costs per year', 'Forvaltning – Kostnader per år'], ['fo.ks', 'Management – Buying and selling', 'Forvaltning – Kjøp og salg'], ['fo.rap', 'Management – Reports', 'Forvaltning – Rapporter']].filter(function () { return pageOn('fo'); }).map(function (t) { return sw('data-pgoff', t[0], pageOn(t[0]), t[1], t[2], ON, OFFT).replace('class="t-switch"', 'class="t-switch t-sw2"'); }).join('') +
      sw('data-pgoff', 'dr', pageOn('dr'), 'Operation in the menu', 'Drift i menyen', ON, L('Off – nobody sees Operation', 'Av – ingen ser Drift')) +
      [['dr.et', 'Operation – Inspections and checks', 'Drift – Ettersyn og kontroller'], ['dr.av', 'Operation – Deviations', 'Drift – Avvik'], ['dr.ao', 'Operation – Work orders', 'Drift – Arbeidsordrer'], ['dr.an', 'Operation – Components', 'Drift – Anlegg'], ['dr.avt', 'Operation – Agreements', 'Drift – Avtaler'], ['dr.en', 'Operation – Energy', 'Drift – Energi']].filter(function () { return pageOn('dr'); }).map(function (t) { return sw('data-pgoff', t[0], pageOn(t[0]), t[1], t[2], ON, OFFT).replace('class="t-switch"', 'class="t-switch t-sw2"'); }).join('') +
      sw('data-pgoff', 'insp', pon, 'Maintenance – Inspections', 'Vedlikehold – Befaringer', ON, L('Off – nobody sees Inspections', 'Av – ingen ser Befaringer')) +
      sw('data-pgoff', 'vh.plan', pageOn('vh.plan'), 'Maintenance – Maintenance plan', 'Vedlikehold – Vedlikeholdsplan', lccSees() ? L('On for those who see Maintenance (Settings → Buildings)', 'På for dem som ser Vedlikehold (Innstillinger → Bygg)') : ON, OFFT) +
      sw('data-pgoff', 'ut', pageOn('ut'), 'Development in the menu', 'Utvikling i menyen', L('On for those who see Maintenance (Settings → Buildings)', 'På for dem som ser Vedlikehold (Innstillinger → Bygg)'), L('Off – nobody sees Development', 'Av – ingen ser Utvikling')) +
      DTABS.map(function (t) { var on = off.indexOf(t[0]) < 0; return sw('data-dtoff', t[0], on, 'Documentation – ' + t[1], 'Dokumentasjon – ' + t[2], L('On for everyone in the team', 'På for alle i teamet'), L('Off – nobody sees this tab', 'Av – ingen ser denne fanen')); }).join('') +
      (off.length === DTABS.length ? '<p class="t-small">' + L('Both are off, so Documentation is gone from the menu.', 'Begge er av, så Dokumentasjon er borte fra menyen.') + '</p>' : '');
  }
  /* ---------- Settings in one place (JP 2026-12-06 19:34 "in 1 place"): people and the team, then each area with its own lists ---------- */
  function setRows(L0) { return '<ul class="t-list t-setlist">' + L0.map(function (x) { return '<li><button class="t-row" type="button" ' + x[0] + '><span class="grow"><span>' + x[1] + '</span><small>' + x[2] + '</small></span><span class="t-achev">›</span></button></li>'; }).join('') + '</ul>'; }
  function areaHtml(tab) {
    if (tab === 'menu') return '<p class="t-small">' + L('Everything that can be switched on and off – the areas and the tabs in them. Each person chooses the four on the phone’s menu under You.', 'Alt som kan slås av og på – områdene og fanene i dem. Hver person velger de fire på telefonens meny under Deg.') + '</p>' + dtabsAdmin().replace(/^<p class="t-h">[^<]*<\/p>/, '');
    if (tab === 'drift') return '<p class="t-small">' + L('The lists Operation uses. They start filled in – change what does not suit you.', 'Listene Drift bruker. De starter utfylt – endre det som ikke passer dere.') + '</p>' + setRows([['data-act="fdlist" data-k="types"', L('Check types', 'Ettersynstyper'), L('Ready-made and your own, with checklists and what the law asks for each building', 'Ferdige og egne, med sjekklister og hva loven krever for hvert bygg')], ['data-act="fdlist" data-k="avtyp"', L('Deviation types', 'Avvikstyper'), L('Your own kinds of deviations', 'Egne typer avvik')], ['data-act="fdlist" data-k="life"', L('Lifetimes per building part', 'Levetider per bygningsdel'), L('Used by Components and LCC', 'Brukes av Anlegg og LCC')], ['data-act="fdlist" data-k="supp"', L('Contractors', 'Leverandører'), L('Offered in work orders', 'Foreslås i arbeidsordrer')], ['data-act="fdlist" data-k="ennorm"', L('Energy – norm figures', 'Energi – normtall'), L('kWh per m² for each building type', 'kWh per m² for hver bygningstype')]]);
    if (tab === 'fo') return '<p class="t-small">' + L('The lists Management uses.', 'Listene Forvaltning bruker.') + '</p>' + setRows([['data-act="fdlist" data-k="mal"', L('Template for technical DD', 'Mal for teknisk DD'), L('The limitations in every report', 'Begrensningene i hver rapport')], ['data-act="fdlist" data-k="types"', L('What the law asks for', 'Hva loven krever'), L('Set on each check type in Operation – it decides the squares in Required by law', 'Settes på hver ettersynstype i Drift – den bestemmer rutene i Lovpålagt')]]) + '<p class="t-small">' + L('Costs per year count as Operation, Maintenance or Investment. The maintenance budget is set in each building’s maintenance plan.', 'Kostnader per år regnes som Drift, Vedlikehold eller Investering. Vedlikeholdsbudsjettet settes i hvert byggs vedlikeholdsplan.') + '</p>';
    if (tab === 'vh') { var pl = S.recs.cfginspplaces, own = S.recs.cfginspns; return phnAdmin() + '<p class="t-h">' + L('The inspections’ lists', 'Befaringenes lister') + '</p>' + setRows([['data-act="inspplaces"', L('Places', 'Steder'), pl && !pl.del && pl.d && Array.isArray(pl.d.l) ? L(pl.d.l.length + ' places', pl.d.l.length + ' steder') : L('The standard list', 'Standardlista')], ['data-act="inspown"', L('Own building parts', 'Egne bygningsdeler'), own && !own.del && own.d && own.d.c ? L(Object.keys(own.d.c).length + ' own parts', Object.keys(own.d.c).length + ' egne deler') : L('None yet', 'Ingen ennå')]]); }
    if (tab === 'ut') return '<p class="t-small">' + L('The LCC analyses use the team’s price list when you have one.', 'LCC-analysene bruker teamets prisliste når dere har en.') + '</p>' + setRows([['data-lpsheet', L('Price list for LCC', 'Prisliste for LCC'), (function () { var o = lpOwn(); return o && o.r && o.r.length ? L(o.r.length + ' prices', o.r.length + ' priser') : L('Example figures until you load your own', 'Eksempeltall til dere laster inn deres egne'); })()], ['data-act="settab" data-settab="bygg"', L('Who sees LCC and the register', 'Hvem som ser LCC og registeret'), L('Under Building register', 'Under Byggregisteret')]]);
    if (tab === 'doc') return '<p class="t-small">' + L('Document types, own codes and the naming rules are changed inside Documentation, where they are used.', 'Dokumenttyper, egne koder og navnereglene endres inne i Dokumentasjon, der de brukes.') + '</p>' + DTABS.map(function (t) { var on = dtabsOff().indexOf(t[0]) < 0; return '<label class="t-switch"><span><b>' + L('Documentation – ' + t[1], 'Dokumentasjon – ' + t[2]) + '</b><small>' + (on ? L('On for everyone in the team', 'På for alle i teamet') : L('Off – nobody sees this tab', 'Av – ingen ser denne fanen')) + '</small></span><input type="checkbox" data-dtoff="' + t[0] + '"' + (on ? ' checked' : '') + '></label>'; }).join('') + setRows([['data-act="setgo" data-go="dc"', L('Open Documentation', 'Åpne Dokumentasjon'), L('Types, codes and rules are there', 'Typer, koder og regler ligger der')]]);
    return '';
  }
  /* search in every setting at once – typing only swaps the body, never the sheet */
  function setIndex() { var I = [], add = function (tab, t, s, act) { I.push({ tab: tab, t: t, s: s || '', act: act || '' }); };
    add('you', L('Appearance', 'Utseende'), L('Light, dark', 'Lys, mørk')); add('you', L('Language', 'Språk'), 'English, Norsk'); add('you', L('Push when Team is closed', 'Push når Team er lukket')); add('you', L('Notifications', 'Varsler')); add('you', L('The menu on a phone', 'Menyen på telefonen'));
    if (rank() >= 3) { add('team', L('Team name', 'Navn på teamet')); add('team', L('Team colour', 'Teamets farge')); add('team', L('Clocking in', 'Stempling')); add('team', L('Passcode after', 'Passkode etter')); add('team', L('Backup of the team', 'Sikkerhetskopi av teamet')); add('team', L('Import from /cmd', 'Importer fra /cmd')); add('team', L('Delete the team', 'Slett teamet')); add('roles', L('Access roles', 'Tilgangsroller')); add('roles', L('Work roles', 'Arbeidsroller')); add('bin', L('Bin', 'Papirkurv'), L('Deleted the last 30 days', 'Slettet de siste 30 dagene')); }
    add('members', L('Members', 'Medlemmer'), L('Invite, roles, hours', 'Inviter, roller, timer')); add('acct', L('Change my passcode', 'Bytt koden min')); add('acct', L('Sign out', 'Logg ut')); add('acct', L('E-mail login', 'E-postinnlogging'));
    var tabs = setTabs().map(function (x) { return x[0]; }), has = function (t) { return tabs.indexOf(t) >= 0; };
    if (has('menu')) [['Meetings', 'Møter'], ['Actions', 'Oppgaver'], ['Management', 'Forvaltning'], ['Required by law', 'Lovpålagt'], ['Costs per year', 'Kostnader per år'], ['Operation', 'Drift'], ['Work orders', 'Arbeidsordrer'], ['Energy', 'Energi'], ['Inspections', 'Befaringer'], ['Maintenance plan', 'Vedlikeholdsplan'], ['Development', 'Utvikling']].forEach(function (x) { add('menu', L(x[0], x[1]), L('On or off in the menu', 'Av eller på i menyen')); });
    if (has('drift')) { add('drift', L('Check types', 'Ettersynstyper'), L('Required by law, checklists', 'Lovpålagt, sjekklister'), 'types'); add('drift', L('Deviation types', 'Avvikstyper'), '', 'avtyp'); add('drift', L('Lifetimes per building part', 'Levetider per bygningsdel'), '', 'life'); add('drift', L('Contractors', 'Leverandører'), L('Work orders', 'Arbeidsordrer'), 'supp'); add('drift', L('Energy – norm figures', 'Energi – normtall'), 'kWh/m²', 'ennorm'); }
    if (has('fo')) add('fo', L('Template for technical DD', 'Mal for teknisk DD'), L('Buying and selling', 'Kjøp og salg'), 'mal');
    if (has('vh')) { add('vh', L('Photo names', 'Bildenavn')); add('vh', L('Places', 'Steder')); add('vh', L('Own building parts', 'Egne bygningsdeler')); }
    if (has('ut')) add('ut', L('Price list for LCC', 'Prisliste for LCC'));
    if (has('bygg')) { add('bygg', L('Building register', 'Byggregisteret'), L('Buildings, properties', 'Bygg, eiendommer')); add('bygg', L('Building types', 'Bygningstyper'), 'NS 3457-3'); add('bygg', L('Share the register', 'Del registeret')); add('bygg', L('Who sees LCC', 'Hvem som ser LCC')); }
    if (has('doc')) add('doc', L('Documentation tabs', 'Dokumentasjonsfaner'));
    if (has('req')) add('req', L('Requests', 'Forespørsler'), L('Waiting to join', 'Venter på å bli med'));
    return I; }
  function setTabs() { var adm = rank() >= 3, fdl = canDo('fdlist');
    return [['you', L('You', 'Deg'), 1, 'p'], ['team', L('The team', 'Teamet'), adm, 'p'], ['members', L('Members', 'Medlemmer'), 1, 'p'], ['roles', L('Roles', 'Roller'), adm, 'p'], ['acct', L('Account', 'Konto'), 1, 'p'], ['req', L('Requests', 'Forespørsler'), rqAdmin(), 'p'], ['bin', L('Bin', 'Papirkurv'), adm, 'p'],
      ['menu', L('The menu', 'Menyen'), adm, 'a'], ['fo', L('Management', 'Forvaltning'), (adm || fdl) && sees('fo'), 'a'], ['drift', L('Operation', 'Drift'), (adm || fdl) && sees('drift'), 'a'], ['vh', L('Maintenance', 'Vedlikehold'), (adm || canDo('inspns')) && sees('insp'), 'a'], ['ut', L('Development', 'Utvikling'), adm && lccSees(), 'a'], ['bygg', L('Building register', 'Byggregisteret'), lccSees(), 'a'], ['doc', L('Documentation', 'Dokumentasjon'), adm, 'a']].filter(function (x) { return x[2]; }); }
  function setHits(q) { q = String(q || '').trim().toLowerCase(); if (!q) return ''; var nm = {}; setTabs().forEach(function (x) { nm[x[0]] = x[1]; }); var R0 = setIndex().filter(function (x) { return nm[x.tab] && (x.t + ' ' + x.s + ' ' + nm[x.tab]).toLowerCase().indexOf(q) >= 0; });
    return '<p class="t-h">' + esc(L(R0.length + (R0.length === 1 ? ' hit' : ' hits') + ' for «' + q + '»', R0.length + ' treff på «' + q + '»')) + '</p>' + (R0.length ? '<ul class="t-list t-setlist">' + R0.map(function (x) { return '<li><button class="t-row" type="button" data-act="sethit" data-settab="' + x.tab + '"' + (x.act ? ' data-k="' + x.act + '"' : '') + '><span class="grow"><span>' + esc(x.t) + '</span><small>' + esc(nm[x.tab] + (x.s ? ' · ' + x.s : '')) + '</small></span><span class="t-achev">›</span></button></li>'; }).join('') + '</ul>' : '<p class="t-empty">' + L('Nothing matches.', 'Ingenting passer.') + '</p>'); }
  document.addEventListener('input', function (e) { var t = e.target; if (!t || !t.matches || !t.matches('[data-setq]')) return; S.setQ = t.value; var b = document.querySelector('.t-sheet-set .t-setbody'); if (!b) return; if (t.value.trim()) { b.innerHTML = setHits(t.value); b.__h = ''; } else { settingsSheet(); var i = document.querySelector('[data-setq]'); if (i) i.focus(); } });
  function inspListSheet(k) { var adm = canDo('inspns'), r = S.recs[k === 'pl' ? 'cfginspplaces' : 'cfginspns'], d = r && !r.del && r.d ? r.d : null;
    var val = k === 'pl' ? (d && Array.isArray(d.l) ? d.l.join('\n') : '') : (d && d.c ? Object.keys(d.c).sort().map(function (c) { return c + '; ' + d.c[c]; }).join('\n') : '');
    openSheet('<h2>' + (k === 'pl' ? L('Places', 'Steder') : L('Own building parts', 'Egne bygningsdeler')) + '</h2><p class="t-small">' + (k === 'pl' ? L('The places a finding or a photo can have – one per line. Empty = the standard list.', 'Stedene et funn eller et bilde kan få – ett per linje. Tomt = standardlista.') : L('Building parts the team has that NS 3451 lacks – one per line: code; name (for example 360.900; Heat pump).', 'Bygningsdeler teamet har som NS 3451 mangler – én per linje: kode; navn (for eksempel 360.900; Varmepumpe).')) + '</p><form class="t-form" data-form="insplist" data-k="' + k + '"><textarea name="v" rows="10" maxlength="8000"' + (adm ? '' : ' disabled') + '>' + esc(val) + '</textarea><div class="t-btns"><button class="t-btn ghost" type="button" data-act="close">' + L('Close', 'Lukk') + '</button>' + (adm ? '<button class="t-btn" type="submit">' + L('Save', 'Lagre') + '</button>' : '') + '</div></form>'); }
  async function onInspList(f) { var k = f.dataset.k, lines = f.v.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean), ok;
    if (k === 'pl') ok = await putRec('cfg', 'cfginspplaces', { l: lines.map(function (x) { return x.slice(0, 60); }).slice(0, 200) }, '', undefined, false, true);
    else { var c = {}; lines.forEach(function (l) { var p = l.split(/\s*;\s*/); if (/^\d{2,3}(\.\d+)?$/.test(p[0] || '') && p[1]) c[p[0]] = p[1].slice(0, 80); }); ok = await putRec('cfg', 'cfginspns', { c: c }, '', undefined, false, true); }
    if (ok) { toast(L('Saved', 'Lagret')); S.setTab = 'vh'; settingsSheet(); } }
  /* fdvu.js for things outside Forvaltning and Drift: a building's card, the avvik sheet from Oppgaver, the team's lists in Settings */
  function fdLoad() { if (!fdP) fdP = loadJs('/fdvu.js?v=' + BUILD).then(function () { return 0; }, function () { fdP = null; }); return (fdP || Promise.resolve()).then(function () { if (window.TeamFd) window.TeamFd.host(fdHost()); return window.TeamFd; }); }
  function clockCfg() { var r = S.recs.cfgclock; var d = r && !r.del && r.d ? r.d : {}; return { on: !!d.on, off: Array.isArray(d.off) ? d.off : [] }; }
  function clockFor(em) { var c = clockCfg(); return c.on && c.off.indexOf(em) < 0; }
  function clks(em) { return list('clk').filter(function (r) { return (r.d.who || r.by) === em; }); }
  function clockRun(em) { return clks(em).filter(function (r) { return r.d.start && !r.d.end; }).sort(function (a, b) { return b.d.start - a.d.start; })[0] || null; }
  function monday() { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
  function clockWeek(em) { var from = monday(), now = Date.now(); return clks(em).reduce(function (n, r) { var a = Math.max(r.d.start || 0, from), b = r.d.end || now; return b > a ? n + (b - a) : n; }, 0); }
  function hm(ms) { var m = Math.max(0, Math.round(ms / 60000)); return Math.floor(m / 60) + ' t ' + String(m % 60).padStart(2, '0') + ' min'; }
  function hmEn(ms) { var m = Math.max(0, Math.round(ms / 60000)); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min'; }
  function dur(ms) { return nb ? hm(ms) : hmEn(ms); }
  function clockCard() {
    if (!S.me || !clockFor(S.me.email)) return '';
    var run = clockRun(S.me.email), wk = clockWeek(S.me.email);
    var at = run ? new Date(run.d.start).toLocaleTimeString(nb ? 'nb-NO' : 'en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
    return '<div class="t-card t-clock' + (run ? ' on' : '') + '"><div class="t-clockrow"><span class="grow"><b>' + (run ? L('In since ', 'Inne siden ') + esc(at) : L('Not clocked in', 'Ikke stemplet inn')) + '</b>' +
      '<small class="t-num">' + (run ? esc(dur(Date.now() - run.d.start)) + ' · ' : '') + esc(L('this week ', 'denne uka ') + dur(wk)) + '</small></span>' +
      '<button class="t-btn' + (run ? ' ghost' : '') + '" type="button" data-act="' + (run ? 'clockOut' : 'clockIn') + '">' + (run ? L('Clock out', 'Stemple ut') : L('Clock in', 'Stemple inn')) + '</button></div>' + clockCmd() + '</div>';
  }
  /* your hours into cmd's flex time (2026-11-15, only for the owner – the one with cmd): finished clock-ins from the last 31
     days go in the link's hash (date.in.out.id – no names, no projects; a hash never reaches a server); cmd asks before adding
     and skips any it already has */
  function clockLink(em) {
    var from = Date.now() - 31 * 864e5, p2 = function (n) { return String(n).padStart(2, '0'); };
    var l = clks(em).filter(function (r) { return r.d.start && r.d.end > r.d.start && r.d.start > from; }).sort(function (a, b) { return a.d.start - b.d.start; }).slice(-60).map(function (r) {
      var a = new Date(r.d.start), b = new Date(r.d.end), sameDay = a.toDateString() === b.toDateString();
      return a.getFullYear() + p2(a.getMonth() + 1) + p2(a.getDate()) + '.' + p2(a.getHours()) + p2(a.getMinutes()) + '.' + (sameDay ? p2(b.getHours()) + p2(b.getMinutes()) : '2359') + '.' + String(r.id).replace(/^clk/, '').replace(/[^0-9a-z]/gi, '').slice(-10).toLowerCase();
    }).filter(function (x) { return !/\.(\d{4})\.\1\./.test(x) && /\.[0-9a-z]{4,}$/.test(x); });
    if (!l.length) return '';
    var base = /(^|\.)jplundberg\.com$/.test(location.hostname) ? 'https://jplundberg.com' : location.origin;
    return base + '/cmd/work/#teamhours=' + l.join(',');
  }
  function clockCmd() {
    if (!S.me || !S.me.isOwner) return '';
    var u = clockLink(S.me.email); if (!u) return '';
    return '<a class="t-link t-clockcmd" href="' + esc(u) + '" target="_blank" rel="noopener">' + ic('cal') + L('Add to my flex time in cmd', 'Legg til i fleksitiden min i cmd') + '</a>';
  }
  setInterval(function () { if (S.me && S.me.member && S.tab && S.tab() === 'overview' && !S.sheet && !S.edit && !typing() && clockRun(S.me.email)) draw(); }, 60e3);   /* the running time on the card, once a minute */
  async function clockIn() { if (clockRun(S.me.email)) return; var id = 'clk' + rid(); if (await putRec('clk', id, { who: S.me.email, start: Date.now(), end: 0 })) { draw(); toast(L('Clocked in', 'Stemplet inn')); } }
  async function clockOut() { var r = clockRun(S.me.email); if (!r) return; if (await putRec('clk', r.id, Object.assign({}, r.d, { end: Date.now() }))) { draw(); toast(L('Clocked out · ', 'Stemplet ut · ') + dur(Date.now() - r.d.start)); } }
  /* admins: the switch for the whole team and one per person */
  /* the new project flow in Documentation (JP 2026-11-23): on for the whole team unless an admin turns it off (record cfgprojflow, kind cfg) */
  function flowCfgOn() { return true; }   /* the flow is the only one now – the test switch is gone (live check 2026-12-01) */
  function flowAdmin() { return ''; }
  /* ---------- lock after a while without use (JP 2026-11-25 22:01) ----------
     An admin picks per team how long a device may sit unused before the Team passcode is needed again (cfg record cfgidlelock,
     kind cfg – only admins write it, checked by the Worker). Each device keeps the choice and the time it was last used in
     localStorage per team; past the limit it forgets its keys for that team (kclear) and shows the unlock screen. "Never" is
     how it always was: the device remembers the passcode. */
  var LOCKS = [[0, 'Never', 'Aldri'], [15, '15 minutes', '15 minutter'], [60, '1 hour', '1 time'], [240, '4 hours', '4 timer'], [480, '8 hours', '8 timer'], [1440, '1 day', '1 dag'], [10080, '7 days', '7 dager']];
  function lockMin() { var r = S.recs && S.recs.cfgidlelock; if (r && !r.del && r.d) return Math.max(0, +r.d.m || 0); try { return +localStorage.getItem('team.idle.' + S.tid) || 0; } catch (e) { return 0; } }
  function lockKeep() { try { localStorage.setItem('team.idle.' + S.tid, String(lockMin())); } catch (e) {} }
  var actAt = 0;
  function usedNow() { var n = Date.now(); if (n - actAt < 20000 || !S.unlocked) return; actAt = n; try { localStorage.setItem('team.act.' + S.tid, String(n)); } catch (e) {} }
  function idleOver() { var m = 0, a = 0; try { m = +localStorage.getItem('team.idle.' + S.tid) || 0; a = +localStorage.getItem('team.act.' + S.tid) || 0; } catch (e) {} return m > 0 && a > 0 && Date.now() - a > m * 60000 ? m : 0; }
  async function lockIdle() { var m = idleOver(); if (!m || !S.unlocked) return; S.unlocked = false; S.lockedAfter = m; try { await kclear(); } catch (e) {} if (S.sheet) closeSheet(); stopPoll(); screenUnlock(); }
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, usedNow, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) lockIdle(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && S.unlocked && Date.now() - RQ.at > 60000) loadRq(); });   /* someone may have asked to join meanwhile */
  setInterval(lockIdle, 30000);
  /* the names photos from a befaring's photo round get (JP 2026-12-02): pieces on or off, in the order you set – one rule for the team */
  /* the standard follows the FDVU specification's photo rule (JP 2026-12-02 23:20) – insp.js PHN0 */
  var PHNP = [['eno', 'Property number', 'Eiendomsnummer', '4512'], ['bno', 'Building number', 'Byggnummer', '10027'], ['fl', 'Floor', 'Etasje', 'U1'], ['pl', 'Place or room', 'Sted eller rom', 'U1-03 Fyrrom'], ['an', 'Anlegg', 'Anlegg', '360.000'], ['pn', 'Building part', 'Bygningsdel', 'Luftbehandling'], ['dt', 'Date taken', 'Dato tatt', '2026-12-02'], ['n', 'Running number', 'Løpenummer', '001']];
  function phnCfg() { var r = S.recs && S.recs.cfginspphname, d = r && !r.del && r.d ? r.d : {}; var p = d.p && typeof d.p === 'object' ? Object.assign({}, d.p) : { eno: 1, bno: 0, fl: 2, pl: 3, an: 4, pn: 5, dt: 6, n: 0 }; if (p.fl === undefined) { p.fl = +p.pl > 0 ? +p.pl - 0.5 : 0; Object.keys(p).filter(function (x) { return +p[x] > 0; }).sort(function (a, b) { return p[a] - p[b]; }).forEach(function (x, i) { p[x] = i + 1; }); }   /* a rule saved before floors came gets the floor right before the place – as insp.js reads it */
    return { p: p, sep: d.sep === '-' || d.sep === '_' || d.sep === ' ' ? d.sep : '–' }; }
  function phnEx(c) { return PHNP.filter(function (q) { return +c.p[q[0]] > 0; }).sort(function (a, b) { return c.p[a[0]] - c.p[b[0]]; }).map(function (q) { return c.sep === '–' || q[0] === 'dt' ? q[3] : q[3].replace(/ /g, '-'); }).join(c.sep) + '.jpg'; }
  function phnAdmin() {
    if (rank() < 3) return ''; var c = phnCfg(), n = PHNP.length;
    return '<p class="t-h">' + L('Photo names', 'Navn på bilder') + '</p><div class="t-setrow t-phnrow"><span><b>' + L('Photos from a photo round', 'Bilder fra en fotorunde') + '</b><small>' + L('Each photo gets its name when it is sorted onto an anlegg. Choose the pieces and their order.', 'Hvert bilde får navnet sitt når det sorteres på et anlegg. Velg delene og rekkefølgen.') + '</small></span></div>' +
      '<div class="t-phnlist">' + PHNP.map(function (q) { var v = +c.p[q[0]] || 0; return '<label class="t-phnp"><span>' + L(q[1], q[2]) + '</span><select data-phnp="' + q[0] + '" aria-label="' + esc(L(q[1], q[2])) + '"><option value="0"' + (v ? '' : ' selected') + '>' + L('Off', 'Av') + '</option>' + Array.from({ length: n }, function (_, i) { return '<option value="' + (i + 1) + '"' + (v === i + 1 ? ' selected' : '') + '>' + (i + 1) + '</option>'; }).join('') + '</select></label>'; }).join('') +
      '<label class="t-phnp"><span>' + L('Between the pieces', 'Mellom delene') + '</span><select data-phnsep><option value="–"' + (c.sep === '–' ? ' selected' : '') + '>–</option><option value="_"' + (c.sep === '_' ? ' selected' : '') + '>_</option><option value="-"' + (c.sep === '-' ? ' selected' : '') + '>-</option><option value=" "' + (c.sep === ' ' ? ' selected' : '') + '>' + L('space', 'mellomrom') + '</option></select></label></div>' +
      '<p class="t-small t-phnex">' + L('Example', 'Eksempel') + ': <code>' + esc(phnEx(c)) + '</code></p>';
  }
  async function phnSet(key, v) { var c = phnCfg(), d = { p: Object.assign({}, c.p), sep: c.sep }; if (key === 'sep') d.sep = v; else { var old = +d.p[key] || 0; v = +v || 0; if (v) PHNP.forEach(function (q) { if (q[0] !== key && +d.p[q[0]] === v) d.p[q[0]] = old || 0; }); d.p[key] = v; }
    if (!PHNP.some(function (q) { return +d.p[q[0]] > 0; })) { toast(L('Keep at least one piece', 'Behold minst én del')); if (S.sheet) settingsSheet(); return; }
    if (await putRec('cfg', 'cfginspphname', d, L('Photo names', 'Navn på bilder'))) { if (S.sheet) settingsSheet(); toast(L('Saved for everyone in the team', 'Lagret for alle i teamet')); } }
  function lockAdmin() {
    if (rank() < 3) return '';
    var m = lockMin();
    return '<p class="t-h">' + L('Passcode', 'Kode') + '</p><div class="t-setrow"><span><b>' + L('Ask for the passcode again after', 'Be om koden igjen etter') + '</b><small>' + L('How long a device can sit unused before the Team passcode is needed again. For everyone in this team.', 'Hvor lenge en enhet kan stå ubrukt før Team-koden trengs igjen. For alle i dette teamet.') + '</small></span>' +
      '<select data-lockmin aria-label="' + esc(L('Ask for the passcode again after', 'Be om koden igjen etter')) + '">' + LOCKS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === m ? ' selected' : '') + '>' + L(o[1], o[2]) + '</option>'; }).join('') + '</select></div>';
  }
  async function lockSet(m) { if (await putRec('cfg', 'cfgidlelock', { m: m }, L('Passcode lock', 'Kodelås'))) { try { localStorage.setItem('team.idle.' + S.tid, String(m)); } catch (e) {} if (S.sheet) settingsSheet(); toast(L('Saved for everyone in the team', 'Lagret for alle i teamet')); } }
  function clockAdmin() {
    if (rank() < 3) return '';
    var c = clockCfg();
    return '<p class="t-h">' + L('Clocking in', 'Stempling') + '</p>' +
      '<label class="t-switch"><span><b>' + L('Clock in and out for the team', 'Stemple inn og ut for teamet') + '</b><small>' + (c.on ? L('On – choose below who can clock in.', 'På – velg under hvem som kan stemple.') : L('Off – nobody in the team sees the button.', 'Av – ingen i teamet ser knappen.')) + '</small></span><input type="checkbox" data-clockteam' + (c.on ? ' checked' : '') + '></label>' +
      (c.on ? '<ul class="t-list t-clockppl">' + S.members.map(function (m) { var on = c.off.indexOf(m.email) < 0; return '<li><label class="t-switch t-inline"><span><b>' + esc(m.email === S.me.email ? L('You', 'Deg') : m.name) + '</b><small>' + esc(roleName(m.role)) + '</small></span><input type="checkbox" data-clockm="' + esc(m.email) + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(L('Clocking for ', 'Stempling for ') + m.name) + '"></label></li>'; }).join('') + '</ul>' : '');
  }
  async function clockSet(patch) { var c = clockCfg(), d = { on: 'on' in patch ? patch.on : c.on, off: c.off.slice() }; if (patch.who) { var i = d.off.indexOf(patch.who); if (patch.allow && i > -1) d.off.splice(i, 1); if (!patch.allow && i < 0) d.off.push(patch.who); } if (await putRec('cfg', 'cfgclock', d, L('Clocking settings', 'Stempling'))) { if (S.sheet) settingsSheet(); draw(); } }
  /* admins: everyone's hours this week (Team tab) */
  function clockTeamCard() {
    if (rank() < 3 || !clockCfg().on) return '';
    var rows = S.members.filter(function (m) { return clockFor(m.email); }).map(function (m) { return { m: m, wk: clockWeek(m.email), run: clockRun(m.email) }; });
    if (!rows.length) return '';
    return '<p class="t-h">' + L('Hours this week', 'Timer denne uka') + '</p><div class="t-card"><ul class="t-list t-hours">' + rows.map(function (x) { return '<li><span class="grow">' + esc(x.m.email === S.me.email ? L('You', 'Deg') : x.m.name) + (x.run ? ' <span class="t-tag ok">' + L('in', 'inne') + '</span>' : '') + '</span><b class="t-num">' + esc(dur(x.wk)) + '</b></li>'; }).join('') + '</ul></div>';
  }

  /* ---------- starting without signal: what was here last (still encrypted) is kept on this device ---------- */
  function saveCache() {
    clearTimeout(saveCache.t); saveCache.t = setTimeout(function () {
      var raw = []; for (var id in S.raw) raw.push(S.raw[id]);
      kset('cache', { f: 2, acc: accStamp(), full: S.fullAt || 0, me: S.me, teams: S.teams, seq: S.seq, raw: raw, members: S.members.map(function (m) { return { email: m.email, name: m.name, role: m.role }; }), at: Date.now() }).catch(function () {});
    }, 800);
  }

  /* ---------- sheets ---------- */
  /* a form that lacks something says what (live walk 2026-12-05: it only stayed open) – the first field that is wrong is named and marked */
  var invT = 0, invN = null;
  document.addEventListener('invalid', function (e) { var t = e.target; if (!t || !t.closest || !t.closest('.t-sheet, #app')) return;
    if (invN === null) { var lb = t.closest('label'), nm = lb ? String((lb.firstChild && lb.firstChild.nodeType === 3 ? lb.firstChild.textContent : lb.textContent) || '').replace(/\s+/g, ' ').replace(/\s*\*\s*$/, '').trim().slice(0, 40) : (t.getAttribute('aria-label') || t.placeholder || ''); invN = nm;
      clearTimeout(invT); invT = setTimeout(function () { toast(invN ? L('Fill in: ', 'Fyll ut: ') + invN : L('Fill in the marked field', 'Fyll ut det merkede feltet')); invN = null; }, 0); }
    t.classList.add('t-inv'); var off = function () { t.classList.remove('t-inv'); t.removeEventListener('input', off); t.removeEventListener('change', off); }; t.addEventListener('input', off); t.addEventListener('change', off); }, true);
  /* motion for sheets (2026-12-07): on a phone the page behind steps back a little (each part of the page scales towards the top of the screen –
     the bottom menu stays put) and the sheet is dragged down from its handle to close; on a PC a sheet opened from a row grows out of that row */
  var PHONE = function () { return innerWidth < 700; };
  function stepBack(on) { var de = document.documentElement; if (!on) { de.classList.remove('mo-back'); return; }
    if (!PHONE() || MO.off() || MO.lite()) return;
    [].forEach.call($app.children, function (c) { if (c.matches('nav.t-tabs') || getComputedStyle(c).position === 'fixed') return; var b = c.getBoundingClientRect(); c.classList.add('mo-bk'); c.style.transformOrigin = (innerWidth / 2 - b.left) + 'px ' + (60 - b.top) + 'px'; });
    requestAnimationFrame(function () { de.classList.add('mo-back'); MO.sample(460); }); }
  var LASTROW = { el: null, t: 0 };
  document.addEventListener('pointerdown', function (e) { var r = e.target.closest && e.target.closest('li, .fd-tr, .vh-row, .t-row, .t-card, .t-frow'); if (r && !r.closest('.t-sheetbg, nav')) LASTROW = { el: r, t: Date.now() }; }, true);
  function sheetMotion(bg) { var sh = bg.firstElementChild; if (!sh) return;
    if (PHONE()) { stepBack(true); dragClose(bg, sh); return; }
    var r = LASTROW.el; if (!r || Date.now() - LASTROW.t > 900 || !r.isConnected || MO.off() || MO.busy() || MO.lite()) return;
    /* one opening only (live 2026-12-07: the CSS rise ran, then the grow, then the CSS rise again – a double pop): the sheet is held unseen from the start,
       the grow plays, and it ends as .mo-grown so the CSS opening never starts again */
    sh.classList.add('mo-grow'); var done = function () { sh.classList.remove('mo-grow'); sh.classList.add('mo-grown'); };
    /* the sheet starts a little towards the row, a little smaller, and settles in the middle */
    requestAnimationFrame(function () { var a = r.getBoundingClientRect(), b = sh.getBoundingClientRect(), z = MO.zoom(); if (!a.height || !b.height) return done();
      var dx = ((a.left + a.width / 2) - (b.left + b.width / 2)) / z * .35, dy = ((a.top + a.height / 2) - (b.top + b.height / 2)) / z * .35;
      var an = MO.run(sh, [{ opacity: 0, transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(.94)' }, { opacity: 1, transform: 'none' }], { d: 420, dir: 'in', force: true }); sh.classList.replace('mo-grow', 'mo-growing'); Promise.resolve(an).then(done, done); }); }
  function dragClose(bg, sh) { var g = sh.querySelector('.t-grab'); if (!g) return; var y0 = null, dy = 0, t0 = 0;
    var move = function (e) { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); sh.style.animation = 'none'; sh.style.transform = 'translateY(' + dy + 'px)'; bg.style.background = 'rgba(10, 10, 30, ' + (.42 * Math.max(0, 1 - dy / sh.offsetHeight)).toFixed(3) + ')'; };
    var up = function () { if (y0 == null) return; y0 = null; var fast = dy > 40 && Date.now() - t0 < 250;
      if (dy > sh.offsetHeight * .3 || fast) { if (S.sheet === bg) closeSheet(); else bg.remove(); return; }
      var from = dy; dy = 0; sh.style.transform = ''; bg.style.background = ''; MO.run(sh, [{ transform: 'translateY(' + from + 'px)' }, { transform: 'none' }], { d: 380, force: true }); };
    g.addEventListener('pointerdown', function (e) { y0 = e.clientY; dy = 0; t0 = Date.now(); try { g.setPointerCapture(e.pointerId); } catch (x) {} });
    g.addEventListener('pointermove', move); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up); }
  function openSheet(html, cls) {
    var fromSet = cls !== 'set' && !!(S.sheet && (S.sheet.querySelector('.t-settabs') || S.sheet.__ret));   /* opened from Settings (a person, an invite): closing it goes back there */
    closeSheet(true);
    if (cls !== 'set' && html.indexOf('t-shx') < 0) html = '<button type="button" class="t-shx" data-act="close" aria-label="' + L('Close', 'Lukk') + '">' + ic('x') + '</button>' + html;   /* the Befaring forms get a ✕ (live check 2026-12-01: only Esc closed them) */
    var bg = document.createElement('div'); bg.className = 't-sheetbg'; bg.innerHTML = '<div class="t-sheet' + (cls ? ' t-sheet-' + cls : '') + '" role="dialog" aria-modal="true"><div class="t-grab" aria-hidden="true"></div>' + html + '</div>';
    document.body.appendChild(bg); S.sheet = bg; bg.__ret = fromSet; sheetMotion(bg);
    var f = bg.querySelector('input:not([readonly]), select'); if (f && cls !== 'set' && !/Mobi/.test(navigator.userAgent)) f.focus();   /* Settings never puts the cursor in a field by itself (live check 2026-12-01: Roller opened in a role's name) */
  }
  /* your teams: each one is separate – switching opens it (unlocked once per device, like the first) */
  function teamsSheet() {
    var ts = S.teams.filter(function (t) { return t.role || t.ready; });
    openSheet('<h2>' + L('Your teams', 'Teamene dine') + '</h2><ul class="t-list t-teams">' + ts.map(function (t) {
      var sub = t.role === 'pending' ? L('Waiting for approval', 'Venter på godkjenning') : t.role ? roleName(t.role) : L('Not set up yet', 'Ikke satt opp ennå');
      return '<li><button class="t-row" type="button" data-act="goTeam" data-id="' + esc(t.id) + '"><span class="grow"><span>' + esc(t.name || L('New team', 'Nytt team')) + '</span><small>' + esc(sub) + '</small></span>' + (t.id === S.tid && document.querySelector('.t-tabs') ? '<span class="t-chip">' + L('Open', 'Åpen') + '</span>' : '') + '</button></li>';
    }).join('') + '</ul>' + (S.me.isOwner ? '<button class="t-btn wide" type="button" data-act="newTeam">' + ic('plus') + ' ' + L('New team', 'Nytt team') + '</button>' : '') +
      '<button class="t-btn ghost wide" type="button" data-act="close">' + L('Close', 'Lukk') + '</button>');
  }
  function closeSheet(keep) { if (S.sheet) { var ret = S.sheet.__ret; S.sheet.remove(); S.sheet = null; stepBack(false); if (!keep && ret) return settingsSheet(); if (!keep && S.stale) draw(); } }

  /* ---------- one place for clicks and forms ---------- */
  document.addEventListener('click', async function (e) {
    [].forEach.call(document.querySelectorAll('.t-tmore[open]'), function (d) { if (!d.contains(e.target)) d.open = false; });   /* a tap beside the More menu closes it */
    var t = e.target.closest('[data-act], [data-go], [data-filter], [data-mfilter], [data-dtab]');
    if (!t) { if (S.sheet && e.target === S.sheet) closeSheet(); return; }
    if (t.dataset.go) { e.preventDefault(); var md = t.closest('.t-tmore'); if (md) md.open = false; location.hash = '#' + t.dataset.go; return; }
    if (t.dataset.filter) { S.afilter = t.dataset.filter; draw(); return; }
    if (t.dataset.mfilter) { S.mfilter = t.dataset.mfilter; draw(); return; }
    if (t.dataset.dtab) { S.dtab = t.dataset.dtab; showDtab(); return; }
    var a = t.dataset.act;
    if (a === 'reload') return location.reload();
    if (a === 'close') return closeSheet();
    if (a === 'settings') return settingsSheet();
    if (a === 'signout') { e.preventDefault(); return signOut(); }
    if (a === 'signin') { location.href = '/?signin=' + Date.now() + location.hash; return; }
    if (a === 'dcImportPick') { var fi = document.querySelector('input[data-dcimport]'); if (fi) fi.click(); return; }
    if (a === 'settab') { S.setTab = t.dataset.settab; S.setQ = ''; settingsSheet(); return; }
    if (a === 'sethit') { S.setTab = t.dataset.settab; S.setQ = ''; if (t.dataset.k) { var hk = t.dataset.k; return fdLoad().then(function (T) { if (T && T.lists[hk]) T.lists[hk](); }); } settingsSheet(); return; }
    if (a === 'inspplaces' || a === 'inspown') { inspListSheet(a === 'inspplaces' ? 'pl' : 'own'); return; }
    if (a === 'setgo') { closeSheet(); location.hash = '#' + t.dataset.go; return; }
    if (a === 'bldlcc') { bldOpenLcc(t.dataset.id); return; }
    if (a === 'bldnewp') { bldNewProject(t.dataset.id); return; }
    if (a === 'bldnewi') { bldNewInsp(t.dataset.id); return; }
    if (a === 'pal') { if (rank() < 3) return; var pid = t.dataset.pal; if (await putRec('cfg', 'cfgpalette', { p: pid }, L('Team colours', 'Teamets farger'))) { palSync(); if (S.sheet) settingsSheet(); draw(); } return; }
    if (a === 'clockIn') return clockIn();
    if (a === 'clockOut') return clockOut();
    if (a === 'teams') return teamsSheet();
    if (a === 'inspPdf') { var ir = S.recs[t.dataset.id]; if (!ir || !ir.d) return; docsReady(); docsP.then(function () { return window.PagedPdf.html(ir.d.html, [ir.d.name, S.me.team.name].join('  ·  '), (ir.d.no ? ir.d.no + ' ' : '') + ir.d.name + '.pdf'); }).then(function (f2) { window.PagedPdf.share(f2); }, function () { toast(L('The PDF could not be made.', 'PDF-en kunne ikke lages.')); }); return; }
    if (a === 'uplink') return uplinkSheet();
    if (a === 'accsave') { t.disabled = true; try { await saveAccess(); } catch (e2) { t.disabled = false; toast(failMsg(e2)); } return; }
    if (a === 'wradd' && S.accEdit) { S.accEdit.wr = S.accEdit.wr || { r: [], p: {} }; S.accEdit.wr.r.push({ id: wrId(), n: L('New role', 'Ny rolle'), lv: {} }); draw(); var ins = document.querySelectorAll('[data-wrn]'); if (ins.length) { ins[ins.length - 1].focus(); ins[ins.length - 1].select(); } return; }
    if (a === 'wrusual' && S.accEdit) { S.accEdit.wr = S.accEdit.wr || { r: [], p: {} }; S.accEdit.wr.r.push({ id: wrId(), n: L('FDV team', 'FDV-team'), lv: { docs: 'approve', insp: 'none', lcc: 'none' } }, { id: wrId(), n: L('Maintenance planning', 'Vedlikeholdsplanlegging'), lv: { docs: 'none', insp: 'edit', lcc: 'edit' } }); draw(); return; }
    if ((a === 'wrmine' || a === 'wrmineall') && S.accEdit) { S.accEdit.wr = S.accEdit.wr || { r: [], p: {} }; var have = S.accEdit.wr.r, add = a === 'wrmine' ? [S.myWr[+t.dataset.i]] : S.myWr.slice();
      add.forEach(function (x) { if (x && !have.some(function (r) { return r.n.toLowerCase() === x.n.toLowerCase(); })) have.push({ id: wrId(), n: x.n, lv: Object.assign({}, x.lv) }); }); draw(); return; }
    if (a === 'wrminex') { var gx = (S.myWr || [])[+t.dataset.i]; if (!gx) return; var keep = S.myWr.slice(); S.myWr.splice(+t.dataset.i, 1); draw(); myRolesPut();
      undoToast(L('“' + gx.n + '” is out of your list', '«' + gx.n + '» er ute av lista di'), function () { S.myWr = keep; draw(); myRolesPut(); }); return; }
    if (a === 'wrdel' && S.accEdit) { var wi = +t.dataset.i, gone = S.accEdit.wr.r[wi]; if (!gone) return; var users = Object.keys(S.accEdit.wr.p).filter(function (e) { return S.accEdit.wr.p[e] === gone.id; });
      if (users.length && !(await sure(L('Remove the role “' + gone.n + '”? ' + users.length + ' people have it – they go back to their team role.', 'Fjerne rollen «' + gone.n + '»? ' + users.length + ' har den – de går tilbake til rollen sin i teamet.')))) return;
      S.accEdit.wr.r.splice(wi, 1); users.forEach(function (e) { delete S.accEdit.wr.p[e]; }); draw(); return; }
    if (a === 'accp') { S.accP = t.dataset.email; S.accT = ''; draw(); var sb = document.querySelector('.t-setbody'); if (sb) sb.scrollTop = 0; return; }
    if (a === 'acct') { S.accT = t.dataset.id; S.accP = ''; draw(); return; }
    if (a === 'accback') { S.accP = ''; S.accT = ''; draw(); return; }
    if (a === 'acctnew' && S.accEdit) { var nt = gBlank(); nt.a.meet = 'edit'; nt.a.act = 'edit'; nt.id = wrId(); nt.n = L('New template', 'Ny mal'); S.accEdit.tp.push(nt); S.accT = nt.id; draw(); return; }
    if (a === 'acctusual' && S.accEdit) { S.accEdit.tp = S.accEdit.tp.concat(tpStd()); draw(); return; }
    if (a === 'acctmine' && S.accEdit) { var mw = (S.myWr || [])[+t.dataset.i]; if (mw) { var mg = gFromLv(mw.lv, function (ar) { return /^(drift|fo)$/.test(ar) ? 'read' : 'edit'; }); mg.id = wrId(); mg.n = mw.n; S.accEdit.tp.push(mg); draw(); } return; }
    if (a === 'acctdel' && S.accEdit) { var dl = t.dataset.id, keepT = S.accEdit.tp.slice(); S.accEdit.tp = S.accEdit.tp.filter(function (x) { return x.id !== dl; }); S.accT = ''; draw(); undoToast(L('Template deleted', 'Malen er slettet'), function () { if (S.accEdit) { S.accEdit.tp = keepT; draw(); } }); return; }
    if (a === 'accpp') { var pe = t.dataset.email; S.accPp = S.accPp === pe ? '' : pe; draw(); return; }
    if (a === 'accstd') { if (S.accEdit) { S.accEdit.m = {}; draw(); } return; }
    if (a === 'fopen') { var fr = S.recs[t.dataset.id]; if (fr && fr.d) openFile(fr.d); return; }
    if (a === 'binres' || a === 'binpurge') { var bt = binTops().filter(function (x) { return x.id === t.dataset.id; })[0]; if (!bt) return; t.disabled = true;
      if (a === 'binres') { await binRestore(bt); return; }
      if (!(await sure(L('Delete “' + binName(bt) + '” for good? It cannot be brought back afterwards.', 'Slette «' + binName(bt) + '» for godt? Det kan ikke hentes tilbake etterpå.')))) { t.disabled = false; return; }
      if (await binPurge([bt])) binShow(); return; }
    if (a === 'binempty') { var ball = binTops(); if (!ball.length || !(await sure(L('Empty the bin? ' + ball.length + (ball.length === 1 ? ' thing is' : ' things are') + ' deleted for good and cannot be brought back.', 'Tømme papirkurven? ' + ball.length + ' ting slettes for godt og kan ikke hentes tilbake.')))) return; if (await binPurge(ball)) binShow(); return; }
    if (a === 'fdel') { var fd = S.recs[t.dataset.id]; if (!fd || !(await sure(L('Delete this file for everyone?', 'Slette denne filen for alle?')))) return; if (await delRec(t.dataset.id, L('File: ', 'Fil: ') + (fd.d ? fd.d.name : ''))) draw(); return; }
    if (a === 'upopen') { var um = (S.upMeta || {})[t.dataset.fid]; if (um) openFile(um); return; }
    if (a === 'updl1') { var u1 = (S.upMeta || {})[t.dataset.fid]; if (!u1) return; t.disabled = true; try { saveFile(await getFile(u1)); } catch (x) { toast(failMsg(x)); } t.disabled = false; return; }   /* one file, as it is – it stays on the card until you name, move or delete it */
    if (a === 'upwipe') { var lw = S.recs[t.dataset.id]; if (!lw || !lw.d || !(await sure(L('Delete the files that came in on this link? They are not in any project.', 'Slette filene som kom inn med denne lenken? De ligger ikke i noe prosjekt.')))) return;
      var wl = lw.d.lid; S.upWipe = S.upWipe || {}; S.upWipe[wl] = setTimeout(function () { delete S.upWipe[wl]; api('uprm', { method: 'POST', body: { lid: wl, all: true } }).then(function () { draw(); }, function (x) { toast(failMsg(x)); draw(); }); }, 8500);   /* deleted for real only after the Undo time */
      draw(); undoToast(L('The files are deleted', 'Filene er slettet'), function () { clearTimeout(S.upWipe[wl]); delete S.upWipe[wl]; draw(); }); return; }
    if (a === 'upkeep') { t.disabled = true; await keepUploads([t.dataset.fid]); return; }
    /* a link without a project (JP 2026-11-24 22:51): rename and download, put in a project, or download as they are – then they are gone here */
    if (a === 'upren') { var urn = links().filter(function (x) { return x.d.lid === t.dataset.lid; })[0]; if (!urn) return; t.disabled = true;
      /* the naming popup opens at once, with "Fetching the files …" while they come (JP 2026-11-25 "each popup has a different opening time") */
      try { var fetchP = linkFiles(urn); await docsReady(); var tries = 0; await new Promise(function (res) { (function go2() { if ((window.DocTools && window.DocTools.renHere) || ++tries > 60) return res(); setTimeout(go2, 100); })(); });
        if (!window.DocTools || !window.DocTools.renHere) { toast(L('Could not open the naming – try again.', 'Klarte ikke å åpne navngivingen – prøv igjen.')); t.disabled = false; return; }
        var gotP = fetchP.then(function (ufs) { if (!ufs.length) toast(L('Could not fetch the files – try again.', 'Klarte ikke å hente filene – prøv igjen.')); return ufs; });
        t.disabled = false; await window.DocTools.renHere(gotP); } catch (x) { toast(failMsg(x)); } t.disabled = false; return; }
    if (a === 'upzip') { var ur = links().filter(function (x) { return x.d.lid === t.dataset.lid; })[0]; if (!ur) return; t.disabled = true;
      try { var ufs = await linkFiles(ur); await docsReady();
        var parts = []; for (var ui = 0; ui < ufs.length; ui++) parts.push([ufs[ui].name, new Uint8Array(await ufs[ui].arrayBuffer())]);
          saveFile(new File([window.DocTools.zip(parts)], (ur.d.label || L('Upload link', 'Opplastingslenke')).replace(/[\\/:*?"<>|]+/g, '-') + '.zip', { type: 'application/zip' })); await upDone(ur.d.lid, ufs.map(function (f) { return f._upf; })); draw();
      } catch (x) { toast(failMsg(x)); } t.disabled = false; return; }
    if (a === 'upproj') { var pr0 = projects();
      openSheet('<h2>' + L('Put in a project', 'Legg i prosjekt') + '</h2><p class="t-small">' + L('The files go into the project’s Levering, marked as new.', 'Filene legges i prosjektets Levering, merket som nye.') + '</p>' +
        '<form class="t-form" data-form="upnew" data-lid="' + esc(t.dataset.lid) + '"><label class="t-lbl">' + L('New project', 'Nytt prosjekt') + '<input name="name" maxlength="120" placeholder="' + esc(L('The project’s name', 'Prosjektets navn')) + '"></label><button class="t-btn" type="submit">' + L('Make it and put the files in', 'Lag det og legg filene der') + '</button></form>' +
        (pr0.length ? '<p class="t-h">' + L('Or an existing project', 'Eller et prosjekt du har') + '</p><ul class="t-list">' + pr0.map(function (p0) { return '<li><button class="t-row" type="button" data-act="upprojgo" data-lid="' + esc(t.dataset.lid) + '" data-pid="' + esc(p0.id) + '"><span class="grow"><span>' + esc(p0.name) + '</span></span></button></li>'; }).join('') + '</ul>' : '') +
        '<div class="t-btns"><button class="t-btn ghost" type="button" data-act="close">' + L('Cancel', 'Avbryt') + '</button></div>'); return; }
    if (a === 'upprojgo') { await linkToProject(t.dataset.lid, t.dataset.pid); return; }
    if (a === 'uprm') { if (!(await sure(L('Remove this file from the list? If it was kept, it stays in the shared files.', 'Fjerne denne filen fra listen? Er den lagt til, blir den liggende i de delte filene.')))) return; t.disabled = true; try { await api('uprm', { method: 'POST', body: { lid: t.dataset.lid, fids: [t.dataset.fid] } }); toast(L('Removed', 'Fjernet')); draw(); } catch (x) { t.disabled = false; toast(failMsg(x)); } return; }
    if (a === 'setupOk') { try { localStorage.setItem('team.setup.' + S.tid, '1'); } catch (x) {} draw(); return; }
    if (a === 'setupgo') { S.setTab = t.dataset.k; settingsSheet(); return; }
    if (a === 'welcomeOk') { try { localStorage.setItem('team.welcome.' + S.tid, '1'); } catch (x) {} draw(); return; }
    if (a === 'updel') { var ld = S.recs[t.dataset.id]; if (!ld || !ld.d || !(await sure(L('Delete this upload link and everything that came in on it? Files you kept stay in the shared files.', 'Slette denne opplastingslenken og alt som kom inn med den? Filer du har lagt til, blir liggende i de delte filene.')))) return; try { await api('uprm', { method: 'POST', body: { lid: ld.d.lid, all: true } }); await delRec(ld.id, L('Upload link', 'Opplastingslenke')); toast(L('Deleted', 'Slettet')); draw(); } catch (x) { toast(failMsg(x)); } return; }
    if (a === 'upkeepall') { t.disabled = true; await keepUploads(t.dataset.fids.split(',')); return; }
    if (a === 'fdl') { if (S.prevFile) saveFile(S.prevFile); return; }
    if (a === 'fpview') { if (S.prevFile) pdfView(S.prevFile, S.prevFile.name).catch(function () {}); return; }
    if (a === 'fshare') { if (S.prevFile && navigator.canShare && navigator.canShare({ files: [S.prevFile] })) navigator.share({ files: [S.prevFile] }).catch(function () {}); else if (S.prevFile) saveFile(S.prevFile); return; }
    if (a === 'upremind') { var rr = S.recs[t.dataset.id]; if (!rr || !rr.d) return; var txt = remindText(rr.d);
      if (navigator.share) navigator.share({ text: txt }).catch(function () {}); else (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { toast(L('Message copied – paste it in an e-mail or SMS', 'Meldingen er kopiert – lim den inn i en e-post eller SMS')); }, function () { showText(L('The message', 'Meldingen'), txt); });
      return; }
    if (a === 'upcopy') { var lr = S.recs[t.dataset.id]; if (!lr || !lr.d) return; var lu = linkUrl(lr.d); (navigator.clipboard ? navigator.clipboard.writeText(lu) : Promise.reject()).then(function () { toast(L('Copied', 'Kopiert')); }, function () { showText(L('The link', 'Lenken'), lu); }); return; }
    if (a === 'upoff') { upOff(t.dataset.id); return; }
    if (a === 'hereGo') { hereGo(); return; }
    if (a === 'srFile') { e.preventDefault(); window.__dcResume = { p: t.dataset.p, tab: 'lev', ff: 'all', f: t.dataset.f }; S.dtab = 'doc'; location.hash = '#dc=' + t.dataset.p; return; }
    if (a === 'hereHide') { var hh = hereRec(); if (hh) { putRec('here', hereId(), Object.assign({}, hh, { x: 1 }), undefined, undefined, true).then(function () { draw(); }); S.recs[hereId()].d = Object.assign({}, hh, { x: 1 }); draw(); } return; }
    if (a === 'seen') { try { localStorage.setItem(seenKey(), String(S.seq)); } catch (x) {} badge(0); draw(); return; }
    if (a === 'notify') { if (!window.Notification) { toast(L('This browser cannot show notifications.', 'Denne nettleseren kan ikke vise varsler.')); return; } var on = localStorage.getItem('team.notify') === '1'; if (on) { localStorage.removeItem('team.notify'); settingsSheet(); toast(L('Notifications off', 'Varsler av')); return; } Notification.requestPermission().then(function (pm) { if (pm === 'granted') { localStorage.setItem('team.notify', '1'); toast(L('Notifications on for this device', 'Varsler på for denne enheten')); } else toast(L('The browser said no – allow notifications for work.jplundberg.com in its settings.', 'Nettleseren sa nei – tillat varsler for work.jplundberg.com i innstillingene.')); settingsSheet(); }); return; }
    if (a === 'renameTeam') return renameSheet();
    if (a === 'backup') return backupSheet();
    if (a === 'deleteTeam') return deleteSheet();
    if (a === 'goTeam') { if (t.dataset.id === S.tid && S.me.member && document.querySelector('.t-tabs')) closeSheet(); else goTeam(t.dataset.id); return; }   /* from the New team form the open team is not on screen: go to it (JP 21:31) */
    if (a === 'newTeam') { location.href = '/?new=1'; return; }
    if (a === 'newMeeting') return startEdit(rid(), true);
    if (a === 'edit') return startEdit(t.dataset.id);
    if (a === 'cancelEdit') { var wasNew = S.edit && S.edit.isNew, go = function () { endEdit(); if (wasNew) location.hash = '#meetings'; };
      if (S.edit && S.edit.snap != null && edSnap() !== S.edit.snap && window.Ask) { window.Ask.confirm(L('Throw away what you have written?', 'Forkaste det du har skrevet?'), { ok: L('Throw away', 'Forkast'), cancel: L('Keep writing', 'Fortsett å skrive'), danger: true }).then(function (yes) { if (yes) go(); }); return; }   /* JP 2026-12-02 21:11 */
      go(); return; }
    if (a === 'delMeeting') { if (!(await sure(L('Delete this meeting? You can undo it right after.', 'Slette dette møtet? Du kan angre rett etterpå.')))) return; var mid = S.edit.id, ttl = S.recs[mid] && S.recs[mid].d ? S.recs[mid].d.title : ''; var mkeep = S.recs[mid] && { k: S.recs[mid].k, d: S.recs[mid].d }; if (await delRec(mid, L('Meeting: ', 'Møte: ') + ttl)) { endEdit(true); location.hash = '#meetings'; draw(); if (mkeep && mkeep.d) undoToast(L('Meeting deleted.', 'Møtet er slettet.'), function () { return putRec(mkeep.k, mid, mkeep.d, L('Restored – meeting: ', 'Gjenopprettet – møte: ') + ttl).then(function () { draw(); }); }); } return; }
    if (a === 'print') return window.print();
    if (a === 'newAction') return actionSheet(null, t.dataset.meeting);
    if (a === 'fdlist') { var fk = t.dataset.k; return fdLoad().then(function (T) { if (T && T.lists[fk]) T.lists[fk](); }); }
    if (a === 'editAction') { var ar = S.recs[t.dataset.id]; if (ar && ar.d && ar.d.avv) return fdLoad().then(function (T) { if (T) T.avSheet(t.dataset.id); else actionSheet(t.dataset.id); }); return actionSheet(t.dataset.id); }
    if (a === 'delAction') { var ad = S.recs[t.dataset.id], aid = t.dataset.id; if (!(await sure(L('Delete this action?', 'Slette denne oppgaven?')))) return;   /* asked first, Undo after (JP 2026-11-24 21:56) */
      var akeep = ad && { k: ad.k, d: ad.d }; if (await delRec(aid, L('Action: ', 'Oppgave: ') + (ad && ad.d ? ad.d.text : ''))) { closeSheet(); draw(); if (akeep && akeep.d) undoToast(L('Action deleted.', 'Oppgaven er slettet.'), function () { return putRec(akeep.k, aid, akeep.d, L('Restored – action: ', 'Gjenopprettet – oppgave: ') + (akeep.d.text || '')).then(function () { draw(); }); }); } return; }
    if (a === 'invite') return inviteSheet();
    if (a === 'shareInvite') { var v = document.getElementById('invLink').value; navigator.share({ title: S.me.team.name, text: L('Join our team', 'Bli med i teamet vårt'), url: v }).catch(function () {}); return; }
    if (a === 'copyInvite') { var inp = document.getElementById('invLink'); inp.select(); (navigator.clipboard ? navigator.clipboard.writeText(inp.value) : Promise.reject()).then(function () { toast(L('Copied', 'Kopiert')); }, function () { document.execCommand('copy'); toast(L('Copied', 'Kopiert')); }); return; }
    if (a === 'cancelInvite') { try { await api('invites?id=' + t.dataset.id, { method: 'DELETE' }); await loadMembers(); draw(); } catch (x) { toast(failMsg(x)); } return; }
    if (a === 'rqok') return rqApprove(t);
    if (a === 'rqno') return rqDecline(t);
    if (a === 'member') return memberSheet(t.dataset.email);
    if (a === 'remove') return removeMember(t.dataset.email, t);
    if (a === 'withdraw') { try { await api('join', { method: 'DELETE' }); await kclear(); S.me = await api('me'); stopPoll(); route(); } catch (x) { toast(failMsg(x)); } return; }
    if (a === 'changePass') return passSheet();
    if (a === 'forget') { if (!(await sure(L('Forget Team on this device? You need your passcode to open it here again.', 'Glemme Team på denne enheten? Du trenger koden for å åpne den her igjen.')))) return; await kclear(); S.keys = {}; closeSheet(true); stopPoll(); route(); return; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.tick) return tick(t.dataset.tick, t.checked);
    if (t.dataset.gan !== undefined && S.accEdit) { S.accEdit.an = S.accEdit.an || {}; if (t.value) S.accEdit.an[t.dataset.gan] = t.value; else delete S.accEdit.an[t.dataset.gan]; draw(); return; }
    if (t.dataset.gadm && S.accEdit) { S.accEdit.adm[t.dataset.gadm] = t.checked; draw(); return; }
    if (t.dataset.gtp !== undefined && S.accEdit) { var gp = S.accEdit.gr[t.dataset.gtp]; if (gp) { var tt = S.accEdit.tp.filter(function (x) { return x.id === t.value; })[0]; if (tt) { gp.a = JSON.parse(JSON.stringify(tt.a)); gp.t = JSON.parse(JSON.stringify(tt.t || {})); gp.n = tt.n; gp.tp = tt.id; } else { delete gp.tp; delete gp.n; } delete gp.chk; S.gX = {}; } draw(); return; }
    if (t.dataset.gtn && S.accEdit) { var tn = S.accEdit.tp.filter(function (x) { return x.id === t.dataset.gtn; })[0]; if (tn && t.value.trim()) tn.n = t.value.trim().slice(0, 40); draw(); return; }
    if (t.dataset.accm && S.accEdit) { var am = t.dataset.accm.split(':'), ai = ROLES.indexOf(am[1]); S.accEdit.m[am[0]] = t.checked ? am[1] : ROLES[Math.min(3, ai + 1)]; draw(); return; }
    if (t.dataset.acctr && S.accEdit) { if (t.value) S.accEdit.tr[t.dataset.acctr] = t.value; else delete S.accEdit.tr[t.dataset.acctr]; draw(); return; }
    if (t.dataset.wrl && S.accEdit) { var wl = t.dataset.wrl.split(':'), wr0 = S.accEdit.wr.r[+wl[0]]; if (wr0) { wr0.lv = wr0.lv || {}; if (t.value) wr0.lv[wl[1]] = t.value; else delete wr0.lv[wl[1]]; } draw(); return; }
    if (t.dataset.wrp && S.accEdit) { var wp = S.accEdit.wr.p; if (t.value === '__own') { var pre = wrOf(t.dataset.wrp, S.accEdit); wp[t.dataset.wrp] = { n: pre ? pre.n : '', lv: pre ? Object.assign({}, pre.lv) : {} }; } else if (t.value) wp[t.dataset.wrp] = t.value; else delete wp[t.dataset.wrp]; draw(); return; }
    if (t.dataset.wrpl && S.accEdit) { var pl = t.dataset.wrpl.split('|'), po = S.accEdit.wr.p[pl[0]]; if (po && typeof po === 'object') { po.lv = po.lv || {}; if (t.value) po.lv[pl[1]] = t.value; else delete po.lv[pl[1]]; } draw(); return; }
    if (t.dataset.wrn && S.accEdit) { var rn = S.accEdit.wr.r[+t.dataset.wrn]; if (rn) rn.n = t.value.trim().slice(0, 40) || rn.n; draw(); return; }
    if (t.dataset.wrpn && S.accEdit) { var pn = S.accEdit.wr.p[t.dataset.wrpn]; if (pn && typeof pn === 'object') pn.n = t.value.trim().slice(0, 40); draw(); return; }
    if (t.dataset.accpp && S.accEdit) { var ap = t.dataset.accpp.split('|'), o = S.accEdit.pp[ap[0]] || (S.accEdit.pp[ap[0]] = {}); if (t.value) o[ap[1]] = t.value; else delete o[ap[1]]; if (!Object.keys(o).length) delete S.accEdit.pp[ap[0]]; draw(); return; }
    if (t.hasAttribute('data-dtoff')) return dtabsSet(t.dataset.dtoff, t.checked);
    if (t.hasAttribute('data-pgoff')) return pageSet(t.dataset.pgoff, t.checked);
    if (t.hasAttribute('data-clockteam')) return clockSet({ on: t.checked });
    if (t.hasAttribute('data-lockmin')) return lockSet(+t.value || 0);
    if (t.dataset.phnp) return phnSet(t.dataset.phnp, t.value);
    if (t.hasAttribute('data-phnsep')) return phnSet('sep', t.value);
    if (t.hasAttribute('data-acclen')) return setAccess(t.value);
    if (t.dataset.clockm) return clockSet({ who: t.dataset.clockm, allow: t.checked });
    if (t.hasAttribute('data-push')) { setPush(t.checked).then(function () { t.checked = pushOn(); }); return; }
    if (t.name === 'fproj') { S.fproj = t.value; return; }
    if (t.hasAttribute('data-fadd')) { var fs = Array.prototype.slice.call(t.files || []); t.value = ''; if (!fs.length) return; (async function () { var ok = 0; toast(L('Encrypting and sending …', 'Krypterer og sender …')); for (var i = 0; i < fs.length; i++) { try { if (await sendFile(fs[i], S.fproj || '')) ok++; } catch (x) { toast(failMsg(x)); break; } } if (ok) { toast(L(ok + (ok === 1 ? ' file shared' : ' files shared'), ok + (ok === 1 ? ' fil delt' : ' filer delt'))); draw(); } })(); return; }
    if (t.hasAttribute('data-dcimport')) { if (t.files && t.files[0]) importDoc(t.files[0]); t.value = ''; return; }
    if (t.hasAttribute('data-themepick')) { try { localStorage.setItem('team.theme', t.value); } catch (x) {} if (window.__teamTheme) window.__teamTheme(); return; }
    if (t.hasAttribute('data-lang')) { try { localStorage.setItem('team.lang', t.value); } catch (x) {} location.reload(); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest('form[data-form]'); if (!f) return;
    e.preventDefault();
    ({ setup: onSetup, join: onJoin, unlock: onUnlock, meeting: onMeeting, action: onAction, aquick: onAquick, invite: onInvite, role: onRole, pass: onPass, rename: onRename, insplist: onInspList, delTeam: onDelTeam, backup: onBackup, restore: onRestore, inote: onInote, uplink: onUplink, upnew: onUpNew, search: function (f2) { location.hash = 'search=' + encodeURIComponent(f2.q.value.trim()); } })[f.dataset.form](f);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.sheet) closeSheet(); });
  document.addEventListener('keydown', function (e) { var t = e.target; if (e.key !== 'Enter' || !t || !t.hasAttribute || !t.hasAttribute('data-rqenter')) return; e.preventDefault(); var b = t.closest('.t-rq') && t.closest('.t-rq').querySelector('[data-act=rqok]'); if (b && !b.disabled) rqApprove(b); });

  boot();
})();
