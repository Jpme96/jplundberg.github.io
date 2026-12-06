/* Features: which parts of the dashboard are switched on (Settings → Features).
   Switched-off parts disappear from the menu, the home page and the calendar,
   but their data stays in the vault, so switching back on brings everything back.
   Also holds the data of the smaller tools ("dash.tools", synced and encrypted)
   and the reminders they put in the calendar. */
(function () {
  "use strict";

  /* Colours as tokens in scripts (2026-11-19, plan Part 3 A2): a status hex written in a script becomes its token when it
     is drawn, so it follows light/dark like the CSS does. Use Tok(colour) where a colour goes into style="--c:…". */
  var TOK = { '22b35e': 'ok', 'c98500': 'warn', 'e66767': 'danger', 'e8743b': 'orange', '3987e5': 'blue', 'd9a400': 'gold', 'c9a227': 'gold', 'd55181': 'pink', '8a6fdf': 'violet', '5b6470': 'slate' };
  window.Tok = function (c) { var m = typeof c === 'string' && /^#([0-9a-f]{6})$/i.exec(c.trim()); return m && TOK[m[1].toLowerCase()] ? 'var(--' + TOK[m[1].toLowerCase()] + ')' : c; };

  var LIST = [
    { id: 'calendar', group: 'Main pages', name: 'Calendar', icon: 'calendar3', c: '#3987e5', desc: 'Events, repeats and your phone calendar', def: true },
    { id: 'travel', group: 'Main pages', name: 'Travel', icon: 'signpost-split', c: '#0891b2', desc: 'Departures, journey planner, trips and documents', def: true },
    { id: 'finance', group: 'Main pages', name: 'Finances', icon: 'wallet2', c: '#11a597', desc: 'Budget, spending, savings and net worth', def: true },
    { id: 'habits', group: 'Main pages', name: 'Habits', icon: 'activity', c: '#d55181', desc: 'Weekly habits with streaks, on the Health page', def: true },
    { id: 'flex', group: 'Work', name: 'Flex time', icon: 'stopwatch', c: '#e8743b', desc: 'Clock in and out, flex balance and holiday days (fleksitid)', def: false },
    { id: 'meetings', group: 'Work', name: 'Meeting notes', icon: 'people', c: '#3987e5', desc: 'Notes with action points you can send to your to-do list', def: false },
    { id: 'learning', group: 'Me', name: 'Courses & certificates', icon: 'mortarboard', c: '#8a6fdf', desc: 'What you learn, and certificates that need renewing', def: false },
    { id: 'training', group: 'Health', name: 'Training log', icon: 'heart-pulse', c: '#d55181', desc: 'Workouts with time, distance and how it felt', def: false },
    { id: 'health', group: 'Health', name: 'Check-ups & medicine', icon: 'clipboard2-pulse', c: '#e66767', desc: 'Doctor and dentist, vaccines and prescriptions – with reminders', def: false },
    { id: 'ahealth', group: 'Health', name: 'Apple Health', icon: 'apple', c: '#e66767', desc: 'Steps, sleep, heart rate and exercise from your iPhone', def: false },
    { id: 'journal', group: 'Me', name: 'Journal', icon: 'journal-bookmark', c: '#c9a227', desc: 'One line a day and your mood', def: false },
    { id: 'bucket', group: 'Travel', name: 'Places to visit', icon: 'pin-map', c: '#0891b2', desc: 'Your bucket list, on the map – turn one into a trip', def: false },
    { id: 'subs', group: 'Finances', name: 'Subscriptions', icon: 'arrow-repeat', c: '#11a597', desc: 'What you pay every month and when it renews', def: false },
    { id: 'warranty', group: 'Finances', name: 'Warranties & receipts', icon: 'receipt-cutoff', c: '#c98500', desc: 'Know when the warranty (reklamasjon) runs out', def: false },
    { id: 'voice', group: 'Everywhere', name: 'Talk to add', icon: 'mic', c: '#8a6fdf', desc: 'Say it and it’s added – “149 Rema”, “gym tomorrow 7”', def: false },
    { id: 'findtime', group: 'Everywhere', name: 'Find time', icon: 'calendar2-range', c: '#3987e5', desc: 'Finds a free slot this week for anything, and books it', def: false },
    { id: 'shutdown', group: 'Work', name: 'Shutdown ritual', icon: 'moon-stars', c: '#6b4bc4', desc: 'End the workday in one go: clock out, move what’s left, pick tomorrow’s top 3', def: false },
    { id: 'prep', group: 'Work', name: 'Meeting prep', icon: 'clipboard-check', c: '#3987e5', desc: 'Before a meeting: notes and open action points from last time', def: false },
    { id: 'fdv', group: 'Work', name: 'FDV inspection notes', icon: 'building-check', c: '#0891b2', desc: 'Findings with TG per building part – and a tidy summary to send', def: false },
    { id: 'holiday', group: 'Work', name: 'Holiday planner', icon: 'sun', c: '#e8743b', desc: 'Holiday days left, and where to put them for the longest breaks', def: false },
    { id: 'gym', group: 'Health', name: 'Gym log', icon: 'person-arms-up', c: '#d55181', desc: 'Sets, reps and kg per exercise, progress, and next session’s weight', def: false },
    { id: 'rest', group: 'Health', name: 'Rest-day advisor', icon: 'battery-half', c: '#22b35e', desc: 'Tells you when to rest – from sleep, heart rate and your training', def: false },
    { id: 'hreport', group: 'Health', name: 'Weekly health report', icon: 'clipboard2-heart', c: '#d55181', desc: 'Every Sunday: sleep, steps, training and mood compared with last week', def: true },
    { id: 'tripbudget', group: 'Travel', name: 'Trip budget mode', icon: 'cash-coin', c: '#0891b2', desc: 'While you’re away: what you can spend today', def: false },
    { id: 'smartpack', group: 'Travel', name: 'Smart packing', icon: 'bag-check', c: '#0891b2', desc: 'A packing list from the trip’s length and the weather there', def: false },
    { id: 'power', group: 'Finances', name: 'Power prices', icon: 'lightning-charge', c: '#c98500', desc: 'Electricity price in Oslo (NO1) hour by hour – and the cheapest hours', def: false },
    { id: 'recur', group: 'Finances', name: 'Recurring payments', icon: 'arrow-repeat', c: '#11a597', desc: 'Charges that come back every month – add them to the budget in one tap', def: true },
    { id: 'shared', group: 'Finances', name: 'Shared expenses', icon: 'people', c: '#22b35e', desc: 'Split a payment with someone, see who owes what and settle up', def: false },
    /* life sections (2026-11-21, JP: "do everything" – off until switched on; cards from life-plus.page.js) */
    { id: 'ready', group: 'House', name: 'Emergency preparedness', icon: 'box2-heart', c: '#e57a3c', desc: 'The home kit for a week on your own – water, heat, light, medicine – with best-before dates', def: false },
    { id: 'hood', group: 'House', name: 'Neighbourhood', icon: 'houses', c: '#3a8a78', desc: 'Housing association meetings, dugnad days, local events and notes about the neighbours', def: false },
    { id: 'ladmin', group: 'Life admin', name: 'Yearly tasks', icon: 'clipboard-check', c: '#3d85dc', desc: 'The tax return, back-tax, renewals – the yearly paperwork, ticked off each year', def: false },
    { id: 'deals', group: 'Life admin', name: 'Deal checks', icon: 'arrow-left-right', c: '#3d85dc', desc: 'Power, mobile, internet, insurance, the loan rate – when it’s time to compare again', def: false },
    { id: 'climate', group: 'Life admin', name: 'Climate footprint', icon: 'globe-europe-africa', c: '#2f9d62', desc: 'A rough estimate of your footprint from what you spend, and where it weighs most', def: false },
    { id: 'parties', group: 'Home life', name: 'Celebrations', icon: 'balloon', c: '#e895b7', desc: 'Birthdays, Christmas and dinners – guests, menu, budget and what’s left to do', def: false },
    { id: 'moments', group: 'Home life', name: 'Big life moments', icon: 'signpost-2', c: '#8a6fdf', desc: 'Moving, a new job, renovating, a wedding – the steps into your to-do list with dates', def: false },
    { id: 'family', group: 'Home life', name: 'Family planning', icon: 'balloon-heart', c: '#e895b7', desc: 'Leave, NAV and kindergarten – the steps with dates from the due date', def: false },
    { id: 'pets', group: 'Home life', name: 'Pets', icon: 'heart', c: '#e57a3c', desc: 'Vet checks, vaccines, worming and food for each pet, with reminders', def: false },
    { id: 'clubs', group: 'Home life', name: 'Clubs and volunteering', icon: 'people', c: '#8a6fdf', desc: 'Teams, choirs, the board – when it meets, your duties and the fee', def: false },
    { id: 'sleep', group: 'Me', name: 'Sleep coach', icon: 'moon-stars', c: '#5a6f8f', desc: 'A bedtime goal, your nights from Apple Health and a wind-down reminder', def: false },
    { id: 'calm', group: 'Me', name: 'Mind and rest', icon: 'wind', c: '#88b5a8', desc: 'A minute of guided breathing, and a quick way to note how you feel', def: false },
    { id: 'media', group: 'Me', name: 'Books, films and games', icon: 'collection-play', c: '#c8901e', desc: 'What you read, watch and play – now, next and what you thought', def: false },
    { id: 'later', group: 'Me', name: 'Read and watch later', icon: 'bookmark', c: '#3d85dc', desc: 'Save links to get to later, with a Sunday reminder', def: false },
    { id: 'digital', group: 'Life admin', name: 'Digital life', icon: 'shield-lock', c: '#555c66', desc: 'Backups, updates, passwords and old accounts – each with a reminder when due', def: false },
    { id: 'career', group: 'Me', name: 'Career', icon: 'graph-up-arrow', c: '#c8901e', desc: 'What you achieve, your salary over time and applications – ready for the salary talk', def: false },
    { id: 'outdoor', group: 'Me', name: 'Outdoors', icon: 'tree', c: '#2f9d62', desc: 'Hikes, ski trips and cabin weekends – planned and done, with the distance', def: false },
    { id: 'mood', group: 'Me', name: 'Mood check-in', icon: 'emoji-smile', c: '#c9a227', desc: 'One tap a day for how you feel, next to your sleep (saved as your journal\'s mood)', def: false },
    { id: 'wheel', group: 'Me', name: 'Life wheel', icon: 'bullseye', c: '#6c8cff', desc: 'Score health, money, love, work and more from 1 to 10 every few months', def: false },
    { id: 'wins', group: 'Me', name: 'Wins & gratitude', icon: 'trophy', c: '#d4a017', desc: 'Three good things a week, and your year back in December', def: false },
    { id: 'hobbies', group: 'Me', name: 'Hobbies & projects', icon: 'palette', c: '#8a6fdf', desc: 'What you build, practise or learn for fun – next step and time spent', def: false },
    { id: 'bodycare', group: 'Me', name: 'Body upkeep', icon: 'scissors', c: '#3a8fd9', desc: 'Haircut, dentist, eye test and more – what\'s due, with a reminder', def: false },
    { id: 'screen', group: 'Me', name: 'Screen time', icon: 'phone', c: '#5a6f8f', desc: 'A goal for phone-free evenings, ticked off each night', def: false },
    { id: 'style', group: 'Me', name: 'Style', icon: 'bag-heart', c: '#d55181', desc: 'Your sizes, clothes to replace and things to buy on sale', def: false },
    { id: 'usefood', group: 'Food', name: 'Use it up', icon: 'clock-history', c: '#d9822b', desc: 'Things to eat soon, and which of your recipes use them', def: false },
    { id: 'freezer', group: 'Food', name: 'Freezer', icon: 'snow', c: '#3a8fd9', desc: 'What\'s in the freezer and since when – oldest first', def: false },
    { id: 'returns', group: 'Papers', name: 'Return deadlines', icon: 'arrow-return-left', c: '#e57a3c', desc: 'The last day to send something back, with a reminder (14 days for online buys)', def: false },
    { id: 'thanks', group: 'People', name: 'Thank-yous', icon: 'envelope-heart', c: '#e895b7', desc: 'Gifts you got, from whom, and whether you\'ve said thanks', def: false },
    { id: 'jars', group: 'Finances', name: 'Savings jars', icon: 'piggy-bank', c: '#11a597', desc: 'Your savings goals as jars that fill up, with weeks left', def: false },
    { id: 'ptime', group: 'Work', name: 'Time per client', icon: 'hourglass-split', c: '#e8743b', desc: 'A timer per client or project, hours per week and a list to invoice from', def: false },
    { id: 'house', group: 'Main pages', name: 'House', icon: 'house-gear', c: '#22b35e', desc: 'A page for upkeep that comes round again, bin days, meter readings and home info', def: false },
    { id: 'people', group: 'Main pages', name: 'People', icon: 'people', c: '#d55181', desc: 'A page for birthdays, keeping in touch and gift ideas', def: false },
    { id: 'food', group: 'Main pages', name: 'Food', icon: 'basket', c: '#c98500', desc: 'A page for the week’s dinners, the shopping list and your recipes', def: false },
    { id: 'hproj', group: 'House', name: 'Home projects', icon: 'hammer', c: '#e8743b', desc: 'Painting, a new bathroom, the garden – tasks, budget and what you spent, on its own House tab', def: true },
    { id: 'hdocs', group: 'House', name: 'FDV binder', icon: 'journal-bookmark', c: '#0891b2', desc: 'Manuals, drawings and warranties for your home, sorted by building part – import a whole download or .zip at once', def: true },
    { id: 'hclaim', group: 'House', name: 'Fault claims', icon: 'exclamation-diamond', c: '#e66767', desc: 'Report a fault to the seller, builder, tradesman or shop – with photos, the deadlines and a ready letter', def: true },
    { id: 'wish', group: 'Main pages', name: 'Wishlist', icon: 'stars', c: '#8a6fdf', desc: 'A page for things you’d like to buy – whether they fit this month, small things to pick up, and what you bought (straight into Home inventory)', def: true },
    { id: 'goals', group: 'Main pages', name: 'Goals', icon: 'bullseye', c: '#3987e5', desc: 'A page for your goals with a date, steps and numbers that update themselves from your accounts, loans and the rest', def: true },
    { id: 'papers', group: 'Main pages', name: 'Papers', icon: 'folder2-open', c: '#6b4bc4', desc: 'A page for contracts, insurance, loan and work papers with the PDF – and a reminder before they expire or renew', def: true }
  ];
  var WORK = ['flex', 'meetings', 'learning', 'fdv', 'holiday', 'ptime'];
  var HEALTH = ['habits', 'training', 'health', 'journal', 'ahealth', 'gym', 'rest'];       // the Health page shows if any is on
  var REMIND_COLOR = '#c9a227';

  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function writeJSON(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
    window.dispatchEvent(new Event('dash:local'));      // lock.js puts it in the synced vault
  }
  function byId(id) { return LIST.filter(function (x) { return x.id === id; })[0]; }
  var BYID = {};

  /* Simple mode (Settings → Features): the extras below are hidden – your own switches are kept and come back when Simple is off */
  var ADV = ['voice', 'findtime', 'shutdown', 'prep', 'holiday', 'rest', 'hreport', 'tripbudget', 'smartpack', 'power', 'jars', 'recur', 'shared', 'warranty'];
  /* the settings, read once per change: on() runs hundreds of times per page, parsing them each time was slow */
  var SC = { raw: undefined, val: null };
  function sets() { var r = null; try { r = localStorage.getItem('dash.settings'); } catch (e) {} if (r !== SC.raw) { SC.raw = r; try { SC.val = JSON.parse(r) || {}; } catch (e) { SC.val = {}; } } return SC.val; }
  function simple() { return !!sets().simple; }
  function on(id) {
    if (simple() && ADV.indexOf(id) > -1) return false;
    if (id === 'work') return WORK.some(on);
    if (id === 'healthpage') return HEALTH.some(on);
    var f = sets().features || {};
    var d = BYID[id] || (BYID[id] = byId(id));
    return Object.prototype.hasOwnProperty.call(f, id) ? !!f[id] : !!(d && d.def);
  }
  function set(id, val) {
    var s = readJSON('dash.settings') || {};
    s.features = s.features || {};
    s.features[id] = !!val;
    writeJSON('dash.settings', s);
    apply();
    window.dispatchEvent(new Event('features:change'));
    window.dispatchEvent(new Event('cal:change'));
  }
  function setSimple(v) {
    var s = readJSON('dash.settings') || {}; s.simple = !!v; writeJSON('dash.settings', s);
    apply(); window.dispatchEvent(new Event('features:change')); window.dispatchEvent(new Event('cal:change'));
  }
  function apply() {
    var r = document.documentElement;
    LIST.forEach(function (x) { r.classList.toggle('feat-off-' + x.id, !on(x.id)); });
    r.classList.toggle('simple', simple());
    r.classList.toggle('feat-off-work', !on('work'));
    r.classList.toggle('feat-off-healthpage', !on('healthpage'));
  }
  apply();
  window.addEventListener('dash:settings', apply);
  var prevReload = window.Dash && window.Dash.reload;
  window.Dash = window.Dash || {};
  window.Dash.reload = function () { if (prevReload) prevReload(); apply(); window.dispatchEvent(new Event('features:change')); };

  /* settings arrive from the vault after unlocking (and from other devices when syncing) */
  if (window.Vault) window.Vault.onUnlock(function () { apply(); window.dispatchEvent(new Event('features:change')); window.dispatchEvent(new Event('tools:change')); });

  /* ---------- tool data ---------- */
  /* one bad item (null, or an old-format entry) must never break a page: lists come back without holes */
  /* Shared things read straight from the shared box (rebuild A2): a part registered in DIRECT shows the box's copy
     here instead of the old copy in the vault, and a save turns what you changed into changes for the box.
     DIRECT[key] = { on(), view(vaultCopy) → list/map or null, save(asRead, now) }. The vault keeps a copy
     (with extras that only cmd uses), so turning it off again loses nothing. */
  var DIRECT = {}, readAs = typeof WeakMap === 'function' ? new WeakMap() : null;
  /* The tool lists are one big text in the browser's storage (127 kB on JP's Mac, 2026-12-06), and every reader used to
     parse all of it: one page change read it 2,600 times – 335 MB of parsing, the half-second hitch on every page.
     Now it is parsed once per change of that text (RAWO, never handed out), and a reader gets an object that copies a
     list out of it only when that list is touched. To the caller it is the same as before: its own fresh copy, to
     change and save or to throw away. */
  var RAWS = null, RAWO = null;
  function snap() {
    var s2 = null; try { s2 = localStorage.getItem('dash.tools'); } catch (e) {}
    if (s2 === RAWS && RAWO) return RAWO;
    var t = null; try { t = JSON.parse(s2); } catch (e) { t = null; }
    if (!t || typeof t !== 'object' || Array.isArray(t)) t = {};
    Object.keys(t).forEach(function (k) { if (Array.isArray(t[k]) && t[k].some(function (x) { return x == null; })) t[k] = t[k].filter(function (x) { return x != null; }); });
    RAWS = s2; RAWO = t; return t;
  }
  var own = Object.prototype.hasOwnProperty;
  function raw() {
    var src = snap();
    if (typeof Proxy !== 'function') return copy(src);
    var left = null;   /* the lists not copied out yet (made at the first touch – most readers want one) */
    var need = function (k) { return typeof k === 'string' && own.call(src, k) && (!left || left[k] !== 0); };
    var take = function (tg, k) { (left = left || {})[k] = 0; var v = src[k]; tg[k] = v && typeof v === 'object' ? copy(v) : v; };
    var all = function (tg) { Object.keys(src).forEach(function (k) { if (need(k)) take(tg, k); }); };
    return new Proxy({}, {
      get: function (tg, k) { if (need(k) && !own.call(tg, k)) take(tg, k); return tg[k]; },
      set: function (tg, k, v) { if (typeof k === 'string') (left = left || {})[k] = 0; tg[k] = v; return true; },
      has: function (tg, k) { return need(k) || k in tg; },
      deleteProperty: function (tg, k) { if (typeof k === 'string') (left = left || {})[k] = 0; return delete tg[k]; },
      defineProperty: function (tg, k, d) { if (typeof k === 'string') (left = left || {})[k] = 0; return Reflect.defineProperty(tg, k, d); },
      ownKeys: function (tg) { all(tg); return Reflect.ownKeys(tg); },
      getOwnPropertyDescriptor: function (tg, k) { if (need(k) && !own.call(tg, k)) take(tg, k); return Reflect.getOwnPropertyDescriptor(tg, k); }
    });
  }
  function copy(v) { return JSON.parse(JSON.stringify(v)); }
  function tools() {
    var t = raw(), seen = null;
    Object.keys(DIRECT).forEach(function (k) {
      var d = DIRECT[k], v = null; try { if (d.on()) v = d.view(t[k]); } catch (e) { v = null; }
      if (!v || typeof v !== 'object') return;
      t[k] = v; (seen = seen || {})[k] = copy(v);
    });
    if (seen && readAs) readAs.set(t, seen);
    return t;
  }
  function saveTools(t) {
    if (t && typeof t === 'object') Object.keys(DIRECT).forEach(function (k) {
      var d = DIRECT[k]; try { if (!d.on() || !t[k] || typeof t[k] !== 'object') return; } catch (e) { return; }
      var was = readAs && readAs.get(t), base = was && was[k];
      if (!base) { var r = raw(); base = d.view(r[k]) || (Array.isArray(t[k]) ? [] : {}); }   /* not read through tools(): compare with the list as it is now */
      try { d.save(base, t[k]); } catch (e) { if (window.Diag && window.Diag.log) window.Diag.log('direct', k + ': ' + ((e && e.message) || e), 'features.js'); }
      if (readAs) { var nw = Object.assign({}, was || {}); nw[k] = copy(t[k]); readAs.set(t, nw); }   /* saving the same object twice only sends the new change */
    });
    writeJSON('dash.tools', t);
    window.dispatchEvent(new Event('tools:change'));
    window.dispatchEvent(new Event('cal:change'));
  }
  function list(key) { var t = tools(); return Array.isArray(t[key]) ? t[key].filter(function (x) { return x && typeof x === 'object'; }) : []; }

  /* ---------- small date helpers ---------- */
  function pad(n) { return String(n).padStart(2, '0'); }
  function dkey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fromKey(k) { var p = String(k).split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
  function addMonths(k, n) {
    var d = fromKey(k), day = d.getDate(), x = new Date(d.getFullYear(), d.getMonth() + n, 1);
    x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()));
    return dkey(x);
  }
  var isKey = function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k || ''); };

  /* Next renewal of a subscription on or after a day */
  var PERIOD_MONTHS = { monthly: 1, quarterly: 3, yearly: 12 };
  function nextRenewal(s, from) {
    if (!isKey(s.renews)) return '';
    var k = s.renews, m = PERIOD_MONTHS[s.period] || 1, guard = 0;
    from = from || dkey(new Date());
    while (k < from && guard++ < 600) k = addMonths(s.renews, m * guard);
    return k;
  }
  function warrantyEnd(w) {
    if (!isKey(w.bought)) return '';
    return addMonths(w.bought, Math.round((+w.years || 2) * 12));
  }

  /* ---------- Norwegian public holidays (helligdager) ---------- */
  function easter(y) {          /* Gregorian Easter Sunday (Meeus/Jones/Butcher) */
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
      g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31);
    return new Date(y, mo - 1, ((h + l - 7 * m + 114) % 31) + 1);
  }
  var holCache = {};
  function holidays(y) {
    if (holCache[y]) return holCache[y].map(function (h) { return { date: h.date, name: window.I18N && I18N.lang === 'nb' ? h.no : h.en, no: h.no }; });   /* the name in your language (JP 01:16: English holiday names in Norwegian) */
    var E = easter(y), rel = function (n) { var d = new Date(E); d.setDate(d.getDate() + n); return dkey(d); };
    var l = [[y + '-01-01', 'New Year’s Day', 'Første nyttårsdag'], [rel(-3), 'Maundy Thursday', 'Skjærtorsdag'], [rel(-2), 'Good Friday', 'Langfredag'],
      [rel(0), 'Easter Sunday', 'Første påskedag'], [rel(1), 'Easter Monday', 'Andre påskedag'], [y + '-05-01', 'Labour Day', 'Arbeidernes dag'],
      [y + '-05-17', 'Constitution Day', '17. mai'], [rel(39), 'Ascension Day', 'Kristi himmelfartsdag'], [rel(49), 'Whit Sunday', 'Første pinsedag'],
      [rel(50), 'Whit Monday', 'Andre pinsedag'], [y + '-12-25', 'Christmas Day', 'Første juledag'], [y + '-12-26', 'Boxing Day', 'Andre juledag']];
    holCache[y] = l.map(function (x) { return { date: x[0], en: x[1], no: x[2] }; });
    return holidays(y);
  }
  function holiday(k) {
    return holidays(+String(k).slice(0, 4)).filter(function (h) { return h.date === k; })[0] || null;
  }

  /* ---------- reminders for the calendar ---------- */
  function events() {
    var out = [];
    function ev(id, title, k, notes, link) {
      out.push({ id: 'rem:' + id, title: title, allDay: true, start: fromKey(k), days: 1, color: REMIND_COLOR,
        readOnly: true, reminder: true, link: link, location: '', notes: notes || '', exDays: {} });
    }
    if (on('learning')) list('learning').forEach(function (c) {
      if (!isKey(c.expires)) return;
      ev('learn:' + c.id, (c.title || 'Certificate') + ' expires', c.expires, c.provider ? 'From ' + c.provider : '', '/cmd/me/#learning');
      var soon = addMonths(c.expires, -2);
      ev('learn2:' + c.id, 'Renew: ' + (c.title || 'certificate'), soon, 'Expires ' + c.expires, '/cmd/me/#learning');
    });
    /* workouts and courses show in the calendar, in the Training and Study categories */
    var SPORT = { strength: 'Strength', run: 'Running', walk: 'Walking', bike: 'Cycling', swim: 'Swimming', ball: 'Ball sports', yoga: 'Yoga / mobility', other: 'Workout' };
    if (on('training')) list('training').forEach(function (w) {
      if (!isKey(w.date)) return;
      out.push({ id: 'tool:wo:' + w.id, title: (SPORT[w.kind] || 'Workout') + (w.min ? ' · ' + w.min + ' min' : '') + (w.km ? ' · ' + String(w.km).replace('.', ',') + ' km' : ''),
        allDay: true, start: fromKey(w.date), days: 1, cat: 'training', readOnly: true, tool: 'Training log', link: '/cmd/habits/#training',
        location: '', notes: w.notes || '', exDays: {} });
    });
    if (on('learning')) list('learning').forEach(function (c) {
      if (!isKey(c.date)) return;
      out.push({ id: 'tool:co:' + c.id, title: (c.title || 'Course') + (c.status === 'done' ? ' ✓' : ''), allDay: true, start: fromKey(c.date), days: 1,
        cat: 'study', readOnly: true, tool: 'Courses & certificates', link: '/cmd/me/#learning', location: c.provider || '', notes: c.notes || '', exDays: {} });
    });
    /* to-dos with a day (not done yet) */
    (readJSON('dash.todos') || []).forEach(function (t) {
      if (!t || t.done || !isKey(t.due)) return;
      out.push({ id: 'todo:' + t.id, title: '☐ ' + (t.text || 'Task'), allDay: true, start: fromKey(t.due), days: 1, color: '#22b35e',
        readOnly: true, reminder: true, link: '/cmd/#c=todo', location: '', notes: '', exDays: {} });
    });
    /* your birthday, from the profile */
    var me = readJSON('dash.profile') || {};
    if (isKey(me.birthday)) out.push({ id: 'rem:bday', title: 'Your birthday', allDay: true, start: fromKey(me.birthday), days: 1, color: '#d55181',
      readOnly: true, reminder: true, link: '/cmd/?settings=profile', location: '', notes: '', exDays: {}, rule: { freq: 'YEARLY', interval: 1 } });
    if (on('health')) list('health').forEach(function (h) {
      var what = h.title || 'Health';
      if (isKey(h.date) && h.kind === 'checkup' && !h.every && h.date >= addMonths(dkey(new Date()), -1)) {
        var start = fromKey(h.date), timed = /^\d{2}:\d{2}$/.test(h.time || '');
        if (timed) { var t = h.time.split(':'); start.setHours(+t[0], +t[1]); }
        out.push({ id: 'rem:hc:' + h.id, title: what + (h.where ? ' · ' + h.where : ''), allDay: !timed, start: start, days: 1, dur: 3600e3,
          color: REMIND_COLOR, readOnly: true, reminder: true, link: '/cmd/habits/#health', location: h.where || '', notes: h.notes || '', exDays: {} });
      }
      /* medicine you take regularly: a repeating calendar entry */
      if (h.every && isKey(h.date)) {
        var st = fromKey(h.date), tm = /^\d{2}:\d{2}$/.test(h.time || ''); if (tm) { var tt = h.time.split(':'); st.setHours(+tt[0], +tt[1]); }
        var rule = { '1d': { freq: 'DAILY', interval: 1 }, '1w': { freq: 'WEEKLY', interval: 1 }, '2w': { freq: 'WEEKLY', interval: 2 }, '1m': { freq: 'MONTHLY', interval: 1 } }[h.every];
        if (rule) out.push({ id: 'rem:hr:' + h.id, title: (h.kind === 'medicine' ? '💊 ' : '') + what, allDay: !tm, start: st, days: 1, dur: 900e3, color: REMIND_COLOR, readOnly: true, reminder: true, link: '/cmd/habits/#health', location: h.where || '', notes: h.notes || '', exDays: {}, rule: rule });
      }
      if (isKey(h.next)) ev('hn:' + h.id, ({ checkup: 'Book check-up: ', vaccine: 'Vaccine due: ', medicine: 'Renew prescription: ' }[h.kind] || 'Due: ') + what,
        h.next, h.where ? 'At ' + h.where : '', '/cmd/habits/#health');
    });
    if (on('warranty')) list('warranty').forEach(function (w) {
      var end = warrantyEnd(w);
      if (!end) return;
      ev('war:' + w.id, 'Warranty ends: ' + (w.item || 'item'), end, w.store ? 'Bought at ' + w.store + (w.receipt ? '. Receipt: ' + w.receipt : '') : '', '/cmd/finance/#warranty');
    });
    /* Home life: birthdays, bin days and upkeep (their own lines in At a glance come from home-life.js) */
    var HL = window.HomeLife;
    if (HL && on('people') && HL.cfg('peoplecfg').calendar) list('people').forEach(function (p) {
      var b = HL.bday(p); if (!b) return;
      out.push({ id: 'rem:pb:' + p.id, title: '🎈 ' + (p.name || 'Birthday') + (b.y ? ' (' + (fromKey(b.next).getFullYear() - b.y) + ')' : ''), allDay: true,
        start: new Date(b.y && b.y > 1900 ? b.y : new Date().getFullYear() - 1, b.m - 1, b.d), days: 1, color: '#d55181', readOnly: true, reminder: true, noBrief: true,
        link: '/cmd/people/', location: '', notes: p.gifts ? 'Gift ideas: ' + p.gifts : '', exDays: {}, rule: { freq: 'YEARLY', interval: 1 } });
    });
    if (HL && on('food') && HL.cfg('foodcfg').calendar) {
      var ml = HL.meals(); Object.keys(ml).forEach(function (k) {
        if (!isKey(k) || k < addMonths(dkey(new Date()), -1)) return;
        out.push({ id: 'rem:ml:' + k, title: '🍽 ' + ml[k], allDay: true, start: fromKey(k), days: 1, color: '#c98500', readOnly: true, reminder: true, noBrief: true, link: '/cmd/food/', location: '', notes: '', exDays: {} });
      });
    }
    if (HL && on('house') && HL.cfg('housecfg').calendar) {
      list('hbins').forEach(function (b) {
        if (!isKey(b.first)) return;
        out.push({ id: 'rem:bin:' + b.id, title: 'Bin day: ' + (b.title || 'bin'), allDay: true, start: fromKey(b.first), days: 1, color: '#7a8794', readOnly: true, reminder: true, noBrief: true,
          link: '/cmd/house/', location: '', notes: '', exDays: {}, rule: { freq: 'WEEKLY', interval: +b.every || 1 } });
      });
      /* upkeep: one entry per day – several jobs due the same day become "🔧 Upkeep · 4 jobs" instead of a long column */
      var hmDay = {};
      list('hmaint').forEach(function (m) { var k = HL.nextDue(m); if (!k || k < dkey(new Date())) return; (hmDay[k] = hmDay[k] || []).push(m); });
      Object.keys(hmDay).forEach(function (k) {
        var ms = hmDay[k], one = ms.length === 1;
        out.push({ id: 'rem:hm:' + (one ? ms[0].id : 'day:' + k), title: one ? '🔧 ' + (ms[0].title || 'Upkeep') : '🔧 Upkeep · ' + ms.length + ' jobs', allDay: true, start: fromKey(k), days: 1, color: REMIND_COLOR, readOnly: true, reminder: true, noBrief: true,
          link: '/cmd/house/#hmaint', location: '', notes: one ? (ms[0].notes || '') : ms.map(function (m) { return '• ' + (m.title || 'Upkeep'); }).join('\n'), exDays: {} });
      });
    }
    /* when to leave for events with a place (worked out by flow.js) */
    var lv = {}; try { lv = JSON.parse(localStorage.getItem('dash.leaveBlocks')) || {}; } catch (e) {}
    Object.keys(lv).forEach(function (k) {
      var x = lv[k], st = new Date(x.leave); if (!(st > new Date(Date.now() - 6 * 3600e3))) return;
      out.push({ id: 'rem:lv:' + k, title: 'Leave for ' + (x.title || 'your event'), allDay: false, start: st, days: 1, dur: x.mins * 60e3, color: '#7a8794',
        readOnly: true, reminder: true, noBrief: true, leave: true, link: '/cmd/travel/', location: (x.from === 'work' ? 'From work' : 'From home') + (x.lines && x.lines.length ? ' · ' + x.lines.join(', ') : '') + ' · ' + x.mins + ' min',
        notes: 'Public transport to ' + (x.loc || '') + ', planned with Entur', exDays: {} });
    });
    if (on('subs')) list('subs').forEach(function (s) {
      if (!isKey(s.renews) || s.paused) return;
      out.push({ id: 'rem:sub:' + s.id, title: 'Renews: ' + (s.name || 'subscription') + (s.amount ? ' · ' + Math.round(+s.amount) + ' kr' : ''),
        allDay: true, start: fromKey(s.renews), days: 1, color: REMIND_COLOR, readOnly: true, reminder: true, link: '/cmd/finance/#subs',
        location: '', notes: s.notes || '', exDays: {},
        rule: { freq: 'MONTHLY', interval: PERIOD_MONTHS[s.period] || 1, clamp: true } });
    });
    /* more reminders from other parts (name days and anniversaries in People, …) */
    (window.EventsExtra || []).forEach(function (f) { try { out = out.concat(f() || []); } catch (e) {} });
    return out;
  }

  /* the lists other pages' modules add to (At a glance, ⌘K, search, calendar, notifications): made here in the head, so
     instant page changes empty them when you leave and the next page's modules fill them again – before, every
     visit added another copy (softnav.js puts the head's objects back as they were) */
  ['BriefExtra', 'CommandExtra', 'SearchExtra', 'EventsExtra', 'NotifyExtra'].forEach(function (k) { if (!Array.isArray(window[k])) window[k] = []; });
  window.Features = {
    LIST: LIST, WORK: WORK, HEALTH: HEALTH, REMIND_COLOR: REMIND_COLOR, holidays: holidays, holiday: holiday,
    on: on, set: set, apply: apply, byId: byId, ADV: ADV, simple: simple, setSimple: setSimple,
    tools: tools, saveTools: saveTools, list: list, rawTools: raw, direct: function (k, d) { if (d) DIRECT[k] = d; else delete DIRECT[k]; },
    events: events, nextRenewal: nextRenewal, warrantyEnd: warrantyEnd,
    dkey: dkey, fromKey: fromKey, addMonths: addMonths
  };
})();
