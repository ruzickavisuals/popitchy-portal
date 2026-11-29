/* Popitchy portál – obrazovky a ovládání. Veškerý text od uživatelů prochází přes esc(), nic se nevkládá jako HTML. */
(function () {
  'use strict';
  var S = window.PStore, C = window.PCORE, U = window.PU, esc = U.esc;
  var root = document.getElementById('app');
  var st = { me: null, profile: null, role: 'out', settings: { capacity: 2, hold_days: 7, lead_days: 14, delivery_days: 14 }, events: [], members: [], tasks: [], deliveries: [], payments: [], todos: [], todoTrash: [], trash: [], costs: [], reviews: [], docs: [], priv: {}, extra: {}, auth: 'mail', busy: false, loaded: false };
  var AUD = { admin: 'Produkce', class: 'Třída', crew: 'Štáb', partner: 'Partneři' };
  var KIND = { committee: 'Plesový výbor', student: 'Maturant', crew: 'Štáb', partner: 'Partner' };
  var DSTAT = { waiting: ['Čeká se', ''], submitted: ['Odevzdáno, čeká na kontrolu', 'w'], approved: ['Schváleno', 'ok'], published: ['Zveřejněno třídě', 'l'] };

  // ---------- drobnosti ----------
  var ICON = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>', cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', back: '<path d="M15 18l-6-6 6-6"/>', check: '<path d="M5 12l5 5L20 7"/>', chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>', box: '<path d="M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8"/>', coin: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.300 1.800 3 2 3 .8 3 2-1.300 2-3 2c-1.400 0-2.500-.5-3-1.500M12 6v12"/>', edit: '<path d="M12 20h9M16.500 3.500a2.100 2.100 0 0 1 3 3L7 19l-4 1 1-4z"/>', out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>', plus: '<path d="M12 5v14M5 12h14"/>', warn: '<path d="M12 3l10 18H2zM12 10v5M12 18h.01"/>',
    pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.800 7 11 7 11z"/><circle cx="12" cy="10" r="2.500"/>', music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.500"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', star: '<path d="M12 3l2.700 5.600 6.100.900-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.900z"/>', key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>', play: '<path d="M7 4l13 8-13 8z"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.500-3.500"/>', board: '<rect x="3" y="4" width="5" height="16" rx="1.500"/><rect x="10" y="4" width="5" height="10" rx="1.500"/><rect x="17" y="4" width="4" height="13" rx="1.500"/>', bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.500c.700.700 1 1.500 1 2.500h6c0-1 .300-1.800 1-2.500A6 6 0 0 0 12 3z"/>', bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10.500 20a1.700 1.700 0 0 0 3 0"/>', grip: '<circle cx="9" cy="6" r="1.200"/><circle cx="15" cy="6" r="1.200"/><circle cx="9" cy="12" r="1.200"/><circle cx="15" cy="12" r="1.200"/><circle cx="9" cy="18" r="1.200"/><circle cx="15" cy="18" r="1.200"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>'
  };
  function icon(n, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 20) + '" height="' + (s || 20) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + '</svg>'; }
  // nadpis karty s barevnou ikonou: na první pohled je vidět, co karta je
  function ct(ic, text, c) { return '<h3 class="ct"><span class="ic c-' + c + '">' + icon(ic, 18) + '</span><span>' + esc(text) + '</span></h3>'; }
  function sh(ic, text) { return '<h2 class="sh">' + icon(ic, 18) + '<span>' + esc(text) + '</span></h2>'; }
  var AUDC = { admin: 'l', class: 'p', crew: 'v', partner: 'w' }, AUDI = { admin: 'cog', class: 'users', crew: 'cam', partner: 'star' };
  function stageC(s) { return s === 'inquiry' ? 'p' : s === 'offer' ? 'w' : s === 'done' ? 'v' : s === 'closed' || s === 'lost' ? 'n' : 'l'; }
  var calm0 = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // konfety: malá odměna za splněný úkol nebo posun zakázky
  function boom(x, y, many) {
    if (calm0) return;
    var cols = ['#D4FF3A', '#FF4F9A', '#A98BFF', '#7CF2B0', '#FFC857', '#F4F2EC'], n = many ? 34 : 16;
    for (var i = 0; i < n; i++) {
      var c = document.createElement('i'); c.className = 'cf'; var a = Math.PI * 2 * i / n + Math.random() * .5, d = (many ? 120 : 60) + Math.random() * (many ? 160 : 70);
      c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.background = cols[i % cols.length];
      c.style.setProperty('--dx', Math.cos(a) * d + 'px'); c.style.setProperty('--dy', (Math.sin(a) * d - 40) + 'px'); c.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      if (i % 3 === 0) c.style.borderRadius = '50%';
      document.body.appendChild(c); (function (el) { setTimeout(function () { el.remove(); }, 1000); })(c);
    }
  }
  function donut(parts) {
    var total = parts.reduce(function (t, x) { return t + x[0]; }, 0), len = 2 * Math.PI * 34, acc = 0, segs = '';
    parts.forEach(function (x) { if (!x[0] || !total) return; var l = x[0] / total * len; segs += '<circle class="c-' + x[1] + '" cx="40" cy="40" r="34" fill="none" stroke="var(--c)" stroke-width="10" stroke-dasharray="' + Math.max(0, l - 3).toFixed(1) + ' ' + (len - Math.max(0, l - 3)).toFixed(1) + '" stroke-dashoffset="' + (-acc).toFixed(1) + '" transform="rotate(-90 40 40)"/>'; acc += l; });
    return '<div class="donut"><svg viewBox="0 0 80 80" width="120" height="120" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="none" stroke="var(--line2)" stroke-width="10"/>' + segs + '</svg><div><b>' + total + '</b><span>zakázek</span></div></div>';
  }
  function health(e) {
    var crew = st.members.filter(function (m) { return m.event_id === e.id && m.kind === 'crew' && (m.status === 'accepted' || m.status === 'active'); }).length;
    var ep = st.payments.filter(function (x) { return x.event_id === e.id; }), et = st.tasks.filter(function (x) { return x.event_id === e.id; });
    var tot = ep.reduce(function (a, x) { return a + x.amount; }, 0), pd = ep.filter(function (x) { return x.paid_at; }).reduce(function (a, x) { return a + x.amount; }, 0);
    var h = { crew: crew, cp: Math.min(1, crew / 4), bp: C.briefPct(e) / 100, pp: tot ? pd / tot : 0, tp: et.length ? et.filter(function (x) { return x.done; }).length / et.length : 0 };
    h.tot = (h.cp + h.bp + h.pp + h.tp) / 4; return h;
  }
  function hc(v) { return v >= .8 ? 'ok' : v >= .4 ? 'w' : 'p'; }
  var toastT = 0;
  function toast(text, bad) { var t = document.getElementById('toast'); t.textContent = text; t.className = 'toast show' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(function () { t.className = 'toast'; }, bad ? 5200 : 2800); }
  // ---------- krok zpět ----------
  // Každá úprava existujícího záznamu si pamatuje původní hodnoty. ⌘Z / Ctrl+Z vrátí celou poslední akci.
  var undoStack = [], batch = null, undoing = false, rawUpdate = S.update;
  S.update = async function (t, match, patch) {
    var before = null;
    if (!undoing && batch) { try { before = (await S.select(t, { eq: match }))[0]; } catch (e) { before = null; } }
    var r = await rawUpdate.call(S, t, match, patch);
    if (before && batch) { var old = {}; Object.keys(patch).forEach(function (k) { old[k] = before[k] === undefined ? null : before[k]; }); batch.push({ t: t, match: match, old: old }); }
    return r;
  };
  async function undo() {
    if (st.busy) return; var step = undoStack.pop();
    if (!step) { toast('Není co vracet.'); return; }
    st.busy = true; undoing = true; document.body.classList.add('busy');
    try { for (var i = step.length - 1; i >= 0; i--) await rawUpdate.call(S, step[i].t, step[i].match, step[i].old); st.extra = {}; await loadAll(); render(); toast('Vráceno o krok zpět.'); }
    catch (e) { toast(e && e.friendly ? e.message : 'Krok zpět se nepovedl.', true); }
    finally { st.busy = false; undoing = false; document.body.classList.remove('busy'); }
  }
  async function run(fn, okText) {
    if (st.busy) return; st.busy = true; document.body.classList.add('busy'); batch = [];
    try { await fn(); changes++; if (batch.length) { undoStack.push(batch); if (undoStack.length > 30) undoStack.shift(); } if (okText) toast(okText + (batch.length ? '  ·  ⌘Z vrátí' : '')); }
    catch (e) { toast(e && e.friendly ? e.message : 'Něco se nepovedlo. Zkus to prosím znovu.', true); if (!(e && e.friendly) && window.console) console.error(e); }
    finally { st.busy = false; batch = null; document.body.classList.remove('busy'); }
  }
  function ev(id) { return st.events.filter(function (e) { return e.id === id; })[0]; }
  function myMember(id) { var me = st.me; return st.members.filter(function (m) { return m.event_id === id && me && m.user_id === me.id; })[0]; }
  function kind(id) { if (st.role === 'admin') return 'admin'; var m = myMember(id); return m ? m.kind : null; }
  function myAud(id) { var k = kind(id); return k === 'admin' ? null : k === 'committee' || k === 'student' ? 'class' : k; }
  function tag(text, cls) { return '<span class="tag ' + (cls || '') + '">' + esc(text) + '</span>'; }
  function field(label, html, hint) { return '<label class="field"><span>' + esc(label) + '</span>' + html + (hint ? '<small>' + esc(hint) + '</small>' : '') + '</label>'; }
  function input(name, val, type, extra) { return '<input class="in" name="' + name + '" type="' + (type || 'text') + '" value="' + esc(val == null ? '' : val) + '" ' + (extra || '') + '>'; }

  // ---------- načtení dat ----------
  async function loadAll() {
    st.me = S.me();
    if (!st.me) { st.role = 'out'; st.loaded = true; return; }
    // účet s dvoufázovým ověřením: nejdřív kód z aplikace, teprve potom data
    st.factors = st.me.anon ? [] : await S.factors().catch(function () { return []; });
    if (st.factors.some(function (f) { return f.status === 'verified'; }) && S.aal() !== 'aal2') { st.role = 'mfa'; st.loaded = true; return; }
    var prof = await S.select('profiles', { eq: { id: st.me.id } });
    st.profile = prof[0] || { id: st.me.id, name: '', role: 'none', phone: '', skill: '' };
    var res = await Promise.all([S.select('settings', {}), S.select('members', {}), S.select('events', { order: 'date.asc' }), S.select('tasks', { order: 'sort.asc' }), S.select('deliveries', {}), S.select('payments', {}), S.select('event_private', {})]);
    if (res[0][0]) st.settings = res[0][0];
    st.members = res[1]; st.events = res[2].filter(function (e) { return !e.deleted_at; }); st.trash = res[2].filter(function (e) { return e.deleted_at; }); st.tasks = res[3]; st.deliveries = res[4]; st.payments = res[5];
    st.priv = {}; res[6].forEach(function (p) { st.priv[p.event_id] = p; });
    var allTodos = await S.select('todos', { order: 'sort.asc' }).catch(function () { return []; });
    st.todos = allTodos.filter(function (x) { return !x.deleted_at; }); st.todoTrash = allTodos.filter(function (x) { return x.deleted_at; });
    st.costs = [];
    st.reviews = await S.select('reviews', {}).catch(function () { return []; });
    st.docs = (await S.select('docs', {}).catch(function () { return []; })).filter(function (x) { return !x.deleted_at; });
    if (st.profile.avatar === undefined) st.profile.avatar = '';
    var r = st.profile.active === false ? 'none' : st.profile.role;
    st.role = r === 'admin' || r === 'crew' || r === 'partner' ? r : st.members.some(function (m) { return m.user_id === st.me.id && (m.kind === 'committee' || m.kind === 'student'); }) ? 'class' : 'none';
    // Produkce: nové poptávky z webu dostanou své úkoly hned při načtení (opakování nic nezdvojí).
    if (st.role === 'admin') {
      st.costs = (await S.select('costs', {}).catch(function () { return []; })).filter(function (x) { return !x.deleted_at; });
      var fresh = st.events.filter(function (e) { return e.stage !== 'lost' && (!st.tasks.some(function (t) { return t.event_id === e.id; }) || (e.stage === 'signed' && !st.tasks.some(function (t) { return t.event_id === e.id && t.auto_key === 'a-crew'; }))); });
      if (fresh.length) { for (var i = 0; i < fresh.length; i++) { await C.sync(fresh[i], st.priv[fresh[i].id], st.settings); await C.settle(fresh[i], await S.select('tasks', { eq: { event_id: fresh[i].id } }), 'automaticky'); } st.tasks = await S.select('tasks', { order: 'sort.asc' }); st.payments = await S.select('payments', {}); }
    }
    st.loaded = true;
  }
  async function reload() { await loadAll(); render(); }

  // ---------- hlídač termínů (produkce, z načtených zakázek) ----------
  function dayState(day, skipId) {
    var evs = st.events.filter(function (e) { return e.date === day && e.id !== skipId && e.stage !== 'lost'; }), t = U.today();
    var firm = evs.filter(function (e) { return C.FIRM.indexOf(e.stage) >= 0; }), held = evs.filter(function (e) { return (e.stage === 'inquiry' || e.stage === 'offer') && e.hold_until && e.hold_until >= t; });
    var blocked = (st.extra.blocks || []).some(function (b) { return b.day === day && b.active !== false; });
    return { firm: firm, held: held, blocked: blocked, full: blocked || firm.length >= st.settings.capacity, tight: firm.length + held.length >= st.settings.capacity };
  }
  function dateNote(e) {
    if (!e.date) return tag('Bez termínu', 'w');
    var d = dayState(e.date, e.id), firm = C.FIRM.indexOf(e.stage) >= 0;
    if (firm) return d.firm.length >= st.settings.capacity ? tag('Kolize: víc plesů než štábů', 'p') : tag('Termín potvrzen', 'ok');
    if (d.full) return tag('Večer je obsazený', 'p');
    if (e.hold_until && e.hold_until < U.today()) return tag('Rezervace vypršela', 'w');
    if (e.hold_until) return tag('Držíme do ' + U.date(e.hold_until), d.tight ? 'w' : 'l');
    return tag(d.tight ? 'Náhradník' : 'Volno', d.tight ? 'w' : 'ok');
  }

  // ---------- směrování ----------
  function route() { var h = (location.hash || '').replace(/^#\/?/, '').split('/'); return { page: h[0] || 'prehled', id: h[1] || '', tab: h[2] || 'prehled' }; }
  function go(path) { if (location.hash === '#/' + path) render(); else location.hash = '#/' + path; }
  var NAV = {
    admin: [['prehled', 'Přehled', 'home'], ['zakazky', 'Zakázky', 'list'], ['kalendar', 'Kalendář', 'cal'], ['finance', 'Finance', 'coin'], ['seznam', 'Můj seznam', 'check'], ['lide', 'Lidé', 'users'], ['profil', 'Nastavení', 'cog']],
    crew: [['prehled', 'Přehled', 'home'], ['zakazky', 'Plesy', 'list'], ['kalendar', 'Kalendář', 'cal'], ['seznam', 'Můj seznam', 'check'], ['profil', 'Nastavení', 'cog']],
    partner: [['prehled', 'Přehled', 'home'], ['zakazky', 'Plesy', 'list'], ['kalendar', 'Kalendář', 'cal'], ['seznam', 'Můj seznam', 'check'], ['profil', 'Nastavení', 'cog']],
    class: [['prehled', 'Náš ples', 'home'], ['seznam', 'Můj seznam', 'check'], ['profil', 'Nastavení', 'cog']]
  };

  // =====================================================================
  // Přihlášení a poptávka
  // =====================================================================
  var inq = { students: 55, guests: 400, base: 'both', addons: [], partners: [], date: '', state: null, sent: null };
  function viewAuth() {
    var tabs = [['mail', 'Mám e-mail'], ['code', 'Mám kód třídy'], ['inq', 'Chci poptat ples']];
    var body = '';
    if (st.auth === 'mail') {
      body = st.codeFor
        ? '<form data-form="verify" class="stack"><p>Na <b>' + esc(st.codeFor) + '</b> jsme poslali e-mail. Klikni v něm na odkaz a jsi přihlášen. Když v e-mailu najdeš šestimístný kód, můžeš ho opsat sem.</p>' + field('Kód z e-mailu', input('token', '', 'text', 'inputmode="numeric" autocomplete="one-time-code" maxlength="6" required')) + '<button class="btn primary" type="submit">Přihlásit se</button><button class="btn ghost" type="button" data-act="codeBack">Zadat jiný e-mail</button></form>'
        : st.pwLogin
        ? '<form data-form="pwLogin" class="stack"><p class="mute">Přihlášení heslem, které sis nastavil v účtu.</p>' + field('E-mail', input('email', '', 'email', 'autocomplete="username" required')) + field('Heslo', input('password', '', 'password', 'autocomplete="current-password" required')) + '<button class="btn primary" type="submit">Přihlásit se</button><button class="btn ghost" type="button" data-act="pwToggle">Nemám heslo, poslat e-mail</button></form>'
        : '<form data-form="sendCode" class="stack"><p class="mute">Pro produkci, štáb a partnery. Pošleme ti přihlašovací e-mail, heslo si pamatovat nemusíš.</p>' + field('E-mail', input('email', '', 'email', 'autocomplete="email" required')) + '<button class="btn primary" type="submit">Poslat přihlašovací e-mail</button><button class="btn ghost" type="button" data-act="pwToggle">Přihlásit se heslem</button></form>';
    } else if (st.auth === 'code') {
      body = '<form data-form="join" class="stack"><p class="mute">Pro plesový výbor a maturanty. Kód dostane třída od nás po podpisu smlouvy.</p>' + field('Kód třídy', input('code', '', 'text', 'autocapitalize="characters" autocomplete="off" placeholder="např. V-7KQ2-M9XA" required')) + field('Tvoje jméno', input('name', '', 'text', 'autocomplete="given-name" maxlength="60" required')) + '<button class="btn primary" type="submit">Vstoupit</button></form>';
    } else body = viewInquiry();
    var demo = '';
    if (S.mode === 'demo') {
      demo = '<div class="card soft"><b>Zkušební režim</b><p class="small mute">Data jsou jen v tomto zařízení. Vyber si, za koho se chceš podívat.</p><div class="chips">' +
        S.demoUsers().map(function (u) { var p = (u.id === 'admin' ? 'Produkce: Filip' : u.id === 'anna' ? 'Výbor: Anna' : u.id === 'jakub' ? 'Maturant: Jakub' : u.id === 'dj' ? 'Partner: DJ Marek' : 'Štáb: ' + u.id[0].toUpperCase() + u.id.slice(1)); return ['admin', 'patrik', 'tomas', 'dj', 'anna', 'jakub'].indexOf(u.id) >= 0 ? '<button class="chip" type="button" data-act="demoLogin" data-id="' + esc(u.id) + '">' + esc(p) + '</button>' : ''; }).join('') + '</div></div>';
    }
    return '<div class="auth"><div class="brand"><span class="logo">pop<i>!</i>tchy</span><span class="stk">Portál</span></div><h1>Všechno kolem plesu <span class="hl">na jednom místě.</span></h1>' +
      '<div class="seg" role="tablist">' + tabs.map(function (t) { return '<button type="button" class="' + (st.auth === t[0] ? 'on' : '') + '" data-act="authTab" data-id="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="card">' + body + '</div>' + demo + '<button class="btn ghost insbtn" type="button" data-install>' + icon('plus', 16) + 'Nainstalovat jako aplikaci</button></div>';
  }
  function viewInquiry() {
    if (inq.sent) return '<div class="stack"><span class="stk">Odesláno</span><h2>Díky, poptávka je u nás.</h2><p>Ozveme se do 24 hodin. Číslo poptávky: <b>' + esc(inq.sent) + '</b>.</p><p class="mute">Po podpisu smlouvy dostane třída kód do tohoto portálu.</p><button class="btn" type="button" data-act="inqNew">Poslat další poptávku</button></div>';
    var p = C.price(inq.students, { sluzby: { base: inq.base, addons: inq.addons } });
    var stTxt = { free: ['Večer je volný', 'ok'], last: ['Poslední volné místo', 'w'], talks: ['O večeru už jednáme, budeš náhradník', 'w'], full: ['Večer je obsazený, vyber prosím jiný', 'p'], past: ['Tak brzy už to nestihneme', 'p'] }[inq.state];
    return '<form data-form="inquiry" class="stack">' +
      '<div class="grid2">' + field('Třída', input('title', inq.title, 'text', 'maxlength="80" placeholder="např. 4.B" required')) + field('Škola', input('school', inq.school, 'text', 'maxlength="120"')) + '</div>' +
      '<div class="grid2">' + field('Termín plesu', input('date', inq.date, 'date', 'data-in="inqDate" min="' + U.today() + '"')) + field('Sál', input('venue', inq.venue, 'text', 'maxlength="120" placeholder="např. KD Semilasso"')) + '</div>' +
      (stTxt ? '<div>' + tag(stTxt[0], stTxt[1]) + '</div>' : '') +
      '<div class="grid2">' + field('Počet maturantů', input('students', inq.students, 'number', 'min="1" max="500" inputmode="numeric" data-in="inqNum" required')) + field('Počet hostů (odhad)', input('guests', inq.guests, 'number', 'min="0" max="5000" inputmode="numeric"')) + '</div>' +
      '<div class="q">Co chcete</div><div class="chips">' + C.BASES.map(function (b) { return '<button type="button" class="chip' + (inq.base === b[0] ? ' on' : '') + '" data-act="inqBase" data-id="' + b[0] + '" aria-pressed="' + (inq.base === b[0]) + '">' + b[1] + '</button>'; }).join('') + '</div>' +
      '<div class="q">Doplňky</div><div class="chips">' + C.ADDONS.map(function (a) { var on = inq.addons.indexOf(a[0]) >= 0; return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-act="inqAddon" data-id="' + a[0] + '" aria-pressed="' + on + '">' + esc(a[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="q">Zájem o partnery</div><div class="chips">' + C.PARTNERS.map(function (a) { var on = inq.partners.indexOf(a[0]) >= 0; return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-act="inqPartner" data-id="' + a[0] + '" aria-pressed="' + on + '">' + esc(a[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="pricebox"><div><div class="small mute">Orientační cena</div><b class="big">' + U.kc(p.total) + '</b></div><div class="small mute">' + U.kc(p.perHead) + ' na maturanta<br>záloha ' + U.kc(p.deposit) + '</div></div>' +
      '<div class="grid2">' + field('Tvoje jméno a příjmení', input('name', inq.name, 'text', 'autocomplete="name" maxlength="80" required')) + field('E-mail', input('mail', inq.mail, 'email', 'autocomplete="email" maxlength="120" required')) + '</div>' +
      field('Telefon', input('phone', inq.phone, 'tel', 'autocomplete="tel" maxlength="40"')) +
      field('Poznámka', '<textarea class="in" name="note" maxlength="2000" rows="3">' + esc(inq.note || '') + '</textarea>') +
      '<input class="hp" name="web" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button class="btn primary" type="submit">Poslat nezávaznou poptávku</button><small class="mute">Údaje použijeme jen k vyřízení poptávky.</small></form>';
  }
  function face(pr, cls, c) { var src = pr && pr.avatar && /^data:image\//.test(pr.avatar) ? pr.avatar : ''; return '<i class="av ' + (cls || '') + ' c-' + (c || 'l') + (src ? ' photo' : '') + '">' + (src ? '<img src="' + esc(src) + '" alt="">' : esc(U.ini((pr && (pr.name || pr.email)) || 'Host'))) + '</i>'; }
  function roleC() { return st.role === 'admin' ? 'l' : st.role === 'crew' ? 'v' : st.role === 'partner' ? 'w' : 'p'; }
  function viewMfa() {
    return '<div class="auth"><div class="brand"><span class="logo">pop<i>!</i>tchy</span><span class="stk">Druhý krok</span></div><h1>Ještě kód <span class="hl">z aplikace.</span></h1><div class="card"><form data-form="mfaLogin" class="stack"><p class="mute">Účet <b>' + esc(st.me.email || '') + '</b> má zapnuté dvoufázové ověření. Otevři ověřovací aplikaci a opiš šestimístný kód.</p>' + field('Kód z aplikace', input('code', '', 'text', 'inputmode="numeric" autocomplete="one-time-code" maxlength="6" required')) + '<button class="btn primary" type="submit">Ověřit a vstoupit</button><button class="btn ghost" type="button" data-act="logout">Odhlásit</button></form></div></div>';
  }
  function viewNone() {
    return '<div class="auth"><div class="brand"><span class="logo">pop<i>!</i>tchy</span></div><div class="card stack"><h2>Účet zatím nemá přístup</h2><p>Jsi přihlášen jako <b>' + esc(st.me.email || 'host') + '</b>, ale produkce ti ještě nepřidělila roli. Napiš Filipovi, ať tě pozve na tenhle e-mail.</p>' +
      '<form data-form="join" class="stack"><div class="q">Nebo vstup kódem třídy</div>' + field('Kód třídy', input('code', '', 'text', 'autocapitalize="characters" autocomplete="off" required')) + field('Tvoje jméno', input('name', '', 'text', 'maxlength="60" required')) + '<button class="btn primary" type="submit">Vstoupit</button></form><button class="btn ghost" type="button" data-act="logout">Odhlásit</button></div></div>';
  }

  // =====================================================================
  // Přehled
  // =====================================================================
  function taskRow(t, withEvent) {
    var e = ev(t.event_id), late = !t.done && t.due && t.due < U.today(), k = kind(t.event_id), can = st.role === 'admin' || (k && k !== 'student');
    return '<div class="task c-' + AUDC[t.audience] + (t.done ? ' done' : '') + '"><button class="box" type="button" data-act="task" data-id="' + esc(t.id) + '" aria-pressed="' + !!t.done + '" aria-label="' + (t.done ? 'Označit jako nesplněné' : 'Označit jako hotové') + '"' + (can ? '' : ' disabled') + '>' + (t.done ? icon('check', 16) : '') + '</button>' +
      '<div class="grow"><div class="tt">' + esc(t.title) + '</div><div class="small mute">' + (withEvent && e ? '<a href="#/z/' + esc(e.id) + '/ukoly">' + esc(e.title) + '</a> · ' : '') + (t.due ? esc(U.date(t.due) + ' (' + U.when(t.due) + ')') : 'bez termínu') + (t.done && t.done_by ? ' · hotovo: ' + esc(t.done_by) : '') + '</div></div>' + (late ? tag('Po termínu', 'p') : '') + (st.role === 'admin' ? '<span class="who c-' + AUDC[t.audience] + '" title="' + AUD[t.audience] + '">' + icon(AUDI[t.audience], 14) + '<span>' + AUD[t.audience] + '</span></span>' : '') + '</div>';
  }
  function openTasks(aud) { return st.tasks.filter(function (t) { return !t.done && (!aud || t.audience === aud) && ev(t.event_id) && ev(t.event_id).stage !== 'lost'; }).sort(function (a, b) { return (a.due || '9') < (b.due || '9') ? -1 : 1; }); }
  function eventCard(e) {
    var open = st.tasks.filter(function (t) { return t.event_id === e.id && !t.done && (st.role === 'admin' ? t.audience === 'admin' : t.audience === myAud(e.id)); }), m = myMember(e.id);
    return '<a class="card ecard c-' + stageC(e.stage) + '" href="#/z/' + esc(e.id) + '"><div class="row between"><b class="etitle">' + esc(e.title) + '</b><span class="stage c-' + stageC(e.stage) + '">' + esc(C.stage(e.stage).short) + '</span></div>' +
      '<div class="small mute">' + esc(e.school || '') + (e.venue ? ' · ' + esc(e.venue) : '') + '</div><div class="row between"><span class="when">' + icon('cal', 16) + esc(U.date(e.date, true)) + (e.date ? ' <span class="mute small">' + esc(U.when(e.date)) + '</span>' : '') + '</span>' +
      (m && m.status === 'offered' ? tag('Čeká na tvoji odpověď', 'w') : open.length ? tag(open.length + (open.length === 1 ? ' úkol' : open.length < 5 ? ' úkoly' : ' úkolů'), 'w') : tag('Vše hotovo', 'ok')) + '</div></a>';
  }

  // ---------- můj seznam: soukromé úkoly, připomínky a nápady ----------
  var TK = { task: ['Úkol', 'check', 'l'], remind: ['Připomínka', 'bell', 'w'], idea: ['Nápad', 'bulb', 'v'] }, TP = [['Někdy', 'n'], ['Běžné', 'w'], ['Důležité', 'p']];
  var todoFilter = 'open', todoKind = 'task', todoPrio = 1, todoEdit = null;
  function todoRow(t, compact) {
    var k = TK[t.kind] || TK.task, late = !t.done && t.due && t.due < U.today(), ed = todoEdit === t.id && !compact;
    return '<div class="todo c-' + TP[t.prio][1] + (t.done ? ' done' : '') + '" data-todo="' + esc(t.id) + '">' + (compact ? '' : '<button class="grip" type="button" data-grip aria-label="Přetáhnout a změnit pořadí">' + icon('grip', 18) + '</button>') +
      '<button class="box" type="button" data-act="todoDone" data-id="' + esc(t.id) + '" aria-pressed="' + !!t.done + '" aria-label="' + (t.done ? 'Vrátit mezi nehotové' : 'Označit jako hotové') + '">' + (t.done ? icon('check', 16) : '') + '</button>' +
      (ed ? '<form class="grow todoedit" data-form="todoSave" data-id="' + esc(t.id) + '">' + input('title', t.title, 'text', 'maxlength="300" required aria-label="Název"') + '<textarea class="in" name="note" rows="2" maxlength="2000" placeholder="Poznámka (nepovinné)">' + esc(t.note || '') + '</textarea><div class="row">' + input('due', t.due || '', 'date', 'aria-label="Termín"') + '<select class="in auto" name="kind" aria-label="Druh">' + Object.keys(TK).map(function (x) { return '<option value="' + x + '"' + (t.kind === x ? ' selected' : '') + '>' + TK[x][0] + '</option>'; }).join('') + '</select><button class="btn primary sm" type="submit">Uložit</button><button class="btn ghost sm" type="button" data-act="todoEdit" data-id="">Zavřít</button></div></form>'
        : '<button class="grow todotext" type="button" data-act="todoEdit" data-id="' + esc(t.id) + '"' + (compact ? ' disabled' : '') + '><span class="tt">' + esc(t.title) + '</span><span class="small mute"><span class="c-' + k[2] + ' tk">' + icon(k[1], 13) + k[0] + '</span>' + (t.due ? ' · ' + esc(U.date(t.due) + ' (' + U.when(t.due) + ')') : '') + (t.note ? ' · má poznámku' : '') + '</span></button>') +
      (late ? tag('Po termínu', 'p') : '') + (compact || ed ? '' : '<button class="flagbtn c-' + TP[t.prio][1] + '" type="button" data-act="todoPrio" data-id="' + esc(t.id) + '" aria-label="Priorita: ' + TP[t.prio][0] + '. Kliknutím změníš." title="Priorita: ' + TP[t.prio][0] + '">' + icon('flag', 16) + '</button><button class="iconbtn" type="button" data-act="todoMove" data-id="' + esc(t.id) + '" data-v="-1" aria-label="Posunout výš">' + icon('up', 16) + '</button><button class="iconbtn" type="button" data-act="todoDel" data-id="' + esc(t.id) + '" aria-label="Odstranit">' + icon('x', 16) + '</button>') + '</div>';
  }
  function todoAdd(compact) {
    return '<form class="todoadd" data-form="todoAdd"><input class="in" name="title" type="text" maxlength="300" placeholder="Co potřebuješ? Napiš a zmáčkni Enter" aria-label="Nová položka" required>' + (compact ? '' : '<div class="row"><div class="seg mini3">' + Object.keys(TK).map(function (x) { return '<button type="button" class="c-' + TK[x][2] + (todoKind === x ? ' on' : '') + '" data-act="todoKind" data-id="' + x + '">' + icon(TK[x][1], 15) + '<span>' + TK[x][0] + '</span></button>'; }).join('') + '</div><div class="seg mini3">' + TP.map(function (x, i) { return '<button type="button" class="c-' + x[1] + (todoPrio === i ? ' on' : '') + '" data-act="todoPrioNew" data-id="' + i + '">' + icon('flag', 15) + '<span>' + x[0] + '</span></button>'; }).join('') + '</div></div>') + '<button class="btn primary' + (compact ? ' sm' : '') + '" type="submit">' + icon('plus', 16) + 'Přidat</button></form>';
  }
  function viewTodos() {
    var all = st.todos, open = all.filter(function (t) { return !t.done; }), done = all.filter(function (t) { return t.done; });
    var list = todoFilter === 'done' ? done : todoFilter === 'open' ? open : open.filter(function (t) { return t.kind === todoFilter; });
    var f = [['open', 'Vše otevřené', open.length], ['task', 'Úkoly', open.filter(function (t) { return t.kind === 'task'; }).length], ['remind', 'Připomínky', open.filter(function (t) { return t.kind === 'remind'; }).length], ['idea', 'Nápady', open.filter(function (t) { return t.kind === 'idea'; }).length], ['done', 'Hotové', done.length]];
    var pct = all.length ? done.length / all.length : 0;
    return '<div class="card hero is-ok todohero"><div class="glow" aria-hidden="true"></div><div class="grow"><span class="stage big c-l">Soukromé, vidíš je jen ty</span><h1>Můj seznam</h1><p class="mute">Úkoly, připomínky a nápady. Přetáhni je do pořadí, ve kterém je chceš řešit.</p></div>' + ring(pct, 'l', done.length + ' z ' + all.length, 'hotovo') + '</div>' +
      '<div class="card stack">' + todoAdd(false) + '</div>' +
      '<div class="chips">' + f.map(function (x) { return '<button type="button" class="chip' + (todoFilter === x[0] ? ' on' : '') + '" data-act="todoFilter" data-id="' + x[0] + '">' + x[1] + ' <b class="cnt">' + x[2] + '</b></button>'; }).join('') + '</div>' +
      (list.length ? '<div class="todolist" id="todolist">' + list.map(function (t) { return todoRow(t, false); }).join('') + '</div>' : '<div class="card soft">' + (todoFilter === 'done' ? 'Zatím nic hotového.' : 'Prázdno. Přidej první položku nahoře.') + '</div>');
  }
  function todoTile() {
    var open = st.todos.filter(function (t) { return !t.done; }).sort(function (a, b) { return b.prio - a.prio || a.sort - b.sort; });
    return '<div class="card stack todotile">' + '<div class="row between">' + ct('check', 'Můj seznam', 'l') + '<a class="btn sm ghost" href="#/seznam">Otevřít vše ' + icon('back', 14) + '</a></div>' + todoAdd(true) + (open.length ? '<div class="todolist">' + open.slice(0, 5).map(function (t) { return todoRow(t, true); }).join('') + '</div>' + (open.length > 5 ? '<a class="small" href="#/seznam">a dalších ' + (open.length - 5) + '</a>' : '') : '<p class="mute small">Soukromý seznam. Zapiš si sem cokoli, co nechceš zapomenout.</p>') + '</div>';
  }

  // ---------- přehled: naléhavost, grafy, stavové pruhy ----------
  function urgency(t) { if (!t.due) return 'later'; var n = U.daysTo(t.due); return n <= 0 ? 'hot' : n <= 7 ? 'soon' : 'later'; }
  function hotRow(t) {
    var e = ev(t.event_id), n = U.daysTo(t.due), late = n < 0;
    return '<div class="hot' + (late ? ' late' : '') + '"><button class="box" type="button" data-act="task" data-id="' + esc(t.id) + '" aria-pressed="false" aria-label="Označit jako hotové"></button><div class="grow"><div class="tt">' + esc(t.title) + '</div><div class="small">' + (e ? '<a href="#/z/' + esc(e.id) + '/ukoly">' + esc(e.title) + '</a> · ' : '') + esc(late ? 'po termínu ' + (-n) + (n === -1 ? ' den' : -n < 5 ? ' dny' : ' dní') : 'dnes') + '</div></div><span class="flame">' + icon(late ? 'warn' : 'clock', 20) + '</span></div>';
  }
  function urgentBlock(list) {
    var hot = list.filter(function (t) { return urgency(t) === 'hot'; }), soon = list.filter(function (t) { return urgency(t) === 'soon'; }), later = list.filter(function (t) { return urgency(t) === 'later'; });
    if (!list.length) return '<section>' + sh('check', 'Úkoly') + '<div class="card soft">Žádný otevřený úkol. Všechno je hotové.</div></section>';
    var h = '';
    if (hot.length) h += '<section><h2 class="sh hotsh">' + icon('warn', 18) + '<span>Hoří</span><b class="num p">' + hot.length + '</b></h2><div class="stack tight">' + hot.map(hotRow).join('') + '</div></section>';
    if (soon.length) h += '<section><h2 class="sh">' + icon('clock', 18) + '<span>Tento týden</span><b class="num">' + soon.length + '</b></h2><div class="stack tight">' + soon.map(function (x) { return taskRow(x, true); }).join('') + '</div></section>';
    if (later.length) h += '<section><details class="later"' + (!hot.length && !soon.length ? ' open' : '') + '><summary>' + icon('list', 18) + '<span>Později a bez termínu</span><b class="num">' + later.length + '</b></summary><div class="stack tight">' + later.map(function (x) { return taskRow(x, true); }).join('') + '</div></details></section>';
    return h;
  }
  function ring(pct, c, big, small) {
    var r = 34, len = 2 * Math.PI * r;
    return '<div class="ring c-' + c + '"><svg viewBox="0 0 80 80" width="92" height="92" aria-hidden="true"><circle cx="40" cy="40" r="' + r + '" fill="none" stroke="var(--line2)" stroke-width="8"/><circle cx="40" cy="40" r="' + r + '" fill="none" stroke="var(--c)" stroke-width="8" stroke-linecap="round" stroke-dasharray="' + len.toFixed(1) + '" stroke-dashoffset="' + (len * (1 - Math.max(0, Math.min(1, pct)))).toFixed(1) + '" transform="rotate(-90 40 40)"/></svg><div><b>' + esc(big) + '</b><span>' + esc(small) + '</span></div></div>';
  }
  function sbar(parts) {
    var total = parts.reduce(function (t, x) { return t + x[0]; }, 0) || 1;
    return '<div class="sbar">' + parts.filter(function (x) { return x[0] > 0; }).map(function (x) { return '<i class="c-' + x[1] + '" style="flex:' + (x[0] / total).toFixed(4) + '"></i>'; }).join('') + '</div>';
  }
  function mini(label, pct, c, text) { return '<div class="mini c-' + c + '"><div class="row between"><span>' + esc(label) + '</span><b>' + esc(text) + '</b></div><div class="bar"><i style="width:' + Math.round(Math.max(0, Math.min(1, pct)) * 100) + '%"></i></div></div>'; }
  function mixCard(live) {
    var by = { both: 0, foto: 0, video: 0 }, add = {};
    live.forEach(function (e) { var sl = (e.details || {}).sluzby || {}; by[sl.base || 'both'] = (by[sl.base || 'both'] || 0) + 1; (sl.addons || []).forEach(function (a) { add[a] = (add[a] || 0) + 1; }); });
    var parts = [[by.both, 'l', 'Foto a video'], [by.foto, 'p', 'Jen fotky'], [by.video, 'v', 'Jen video']], amax = Math.max.apply(null, C.ADDONS.map(function (a) { return add[a[0]] || 0; }).concat([1]));
    return '<div class="card stack">' + ct('box', 'Co si třídy objednávají', 'l') + '<div class="row mix">' + donut(parts) + '<div class="legend2 colm">' + parts.map(function (x) { return '<span class="c-' + x[1] + '"><i></i>' + x[2] + ' <b>' + x[0] + '</b></span>'; }).join('') + '</div></div>' +
      '<div class="funnel">' + C.ADDONS.map(function (a, i) { var n = add[a[0]] || 0; return '<div class="c-w"><span>' + esc(a[1].split(' ')[0]) + '</span><div class="fbar"><i style="width:' + (n ? Math.max(8, n / amax * 100) : 0).toFixed(1) + '%;animation-delay:' + i * 80 + 'ms"></i></div><b>' + n + '</b></div>'; }).join('') + '</div></div>';
  }
  function adminDash() {
    var t = U.today(), live = st.events.filter(function (e) { return e.stage !== 'lost'; });
    var inqs = live.filter(function (e) { return e.stage === 'inquiry'; }), firm = live.filter(function (e) { return C.FIRM.indexOf(e.stage) >= 0; });
    var mine = openTasks('admin'), hot = mine.filter(function (x) { return urgency(x) === 'hot'; });
    var toCheck = st.deliveries.filter(function (d) { return d.status === 'submitted'; }), lateDel = st.deliveries.filter(function (d) { return d.status === 'waiting' && d.due && d.due < t; });
    var holds = live.filter(function (e) { return (e.stage === 'inquiry' || e.stage === 'offer') && e.hold_until && U.daysTo(e.hold_until) <= 2; });
    var pays = st.payments.filter(function (x) { return ev(x.event_id) && ev(x.event_id).stage !== 'lost'; }), paid = pays.filter(function (x) { return x.paid_at; }), over = pays.filter(function (x) { return !x.paid_at && x.due && x.due < t; }), wait = pays.filter(function (x) { return !x.paid_at && !(x.due && x.due < t); });
    var sum = function (a) { return a.reduce(function (x, y) { return x + y.amount; }, 0); };
    var doneAll = st.tasks.filter(function (x) { return x.done && ev(x.event_id); }).length, allT = st.tasks.filter(function (x) { return ev(x.event_id) && ev(x.event_id).stage !== 'lost'; }).length;
    var worth = function (e) { return C.price(e.students, e.details).total; }, contracted = firm.reduce(function (x, e) { return x + worth(e); }, 0);
    var alerts = [];
    inqs.forEach(function (e) { alerts.push(['p', 'mail', 'Nová poptávka', e.title + (e.date ? ' · ' + U.date(e.date, true) : ''), e.id]); });
    holds.forEach(function (e) { alerts.push(['w', 'clock', U.daysTo(e.hold_until) < 0 ? 'Rezervace vypršela' : 'Rezervace končí ' + U.when(e.hold_until), e.title, e.id]); });
    toCheck.forEach(function (d) { var e = ev(d.event_id); if (e) alerts.push(['l', 'box', 'Zkontrolovat a zveřejnit', d.title + ' · ' + e.title, e.id + '/vystupy']); });
    lateDel.forEach(function (d) { var e = ev(d.event_id); if (e) alerts.push(['p', 'warn', 'Výstup po termínu', d.title + ' · ' + e.title, e.id + '/vystupy']); });
    over.forEach(function (x) { var e = ev(x.event_id); if (e) alerts.push(['p', 'coin', 'Nezaplaceno ' + U.kc(x.amount), x.label + ' · ' + e.title, e.id + '/platby']); });
    st.events.forEach(function (e) { var o = dealOf(e).offer; if (e.stage !== 'offer' || !o) return; if (o.reply === 'rejected') alerts.push(['p', 'warn', 'Třída chce úpravu nabídky', e.title + (o.reply_note ? ' · ' + o.reply_note.slice(0, 40) : ''), e.id + '/nabidka']); else if (o.reply === 'accepted') alerts.push(['ok', 'check', 'Nabídka schválena, čeká podpis', e.title, e.id + '/nabidka']); });
    var burning = hot.length + alerts.filter(function (a) { return a[0] === 'p'; }).length;
    var nextBall = firm.filter(function (e) { return e.date && e.date >= t; })[0], hr = new Date().getHours();
    var hello = hr < 10 ? 'Dobré ráno' : hr < 18 ? 'Ahoj' : 'Dobrý večer';
    var cnt = function (n, suf) { return '<span data-count="' + Math.round(n) + '"' + (suf ? ' data-suffix="' + suf + '"' : '') + '>' + (suf === 'kc' ? esc(U.kc(n)) : Math.round(n) + (suf || '')) + '</span>'; };

    // poptávky po týdnech (posledních 8) pro křivku
    var weeks = [0, 0, 0, 0, 0, 0, 0, 0];
    st.events.forEach(function (e) { var d = Math.floor(-U.daysTo((e.created_at || t).slice(0, 10)) / 7); if (d >= 0 && d < 8) weeks[7 - d]++; });
    var spark = function (arr, c) { var m = Math.max.apply(null, arr.concat([1])), pts = arr.map(function (v, i) { return (i * (100 / (arr.length - 1))).toFixed(1) + ',' + (26 - v / m * 22).toFixed(1); }).join(' '); return '<svg class="spark c-' + c + '" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts + '" fill="none" stroke="var(--c)" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>'; };
    var kpi = function (label, val, ic, c, extra, href) { return '<a class="kpi c-' + c + '" href="#/' + (href || 'zakazky') + '"><span class="ic solid">' + icon(ic, 18) + '</span><b class="big">' + val + '</b><span class="small">' + esc(label) + '</span>' + (extra || '') + '</a>'; };

    var h = '<div class="bento">';
    // 1) hlavní karta
    h += '<div class="card hero ' + (burning ? 'is-hot' : 'is-ok') + ' s8"><div class="glow" aria-hidden="true"></div><i class="spark" style="left:18%;top:22%"></i><i class="spark" style="left:62%;top:14%;animation-delay:-1s"></i><i class="spark" style="left:82%;top:70%;animation-delay:-2s"></i><i class="spark" style="left:40%;top:84%;animation-delay:-.5s"></i><div class="grow"><span class="stage big c-' + (burning ? 'p' : 'ok') + '">' + (burning ? 'Vyžaduje pozornost' : 'Všechno pod kontrolou') + '</span><h1>' + hello + ', ' + esc((st.profile.name || '').split(' ')[0] || 'vítej') + '.</h1>' +
      '<div class="focusnum"><b>' + cnt(burning) + '</b><span>' + (burning === 1 ? 'věc hoří' : burning >= 2 && burning <= 4 ? 'věci hoří' : 'věcí hoří') + '</span></div>' +
      '<div class="row">' + (burning ? '<a class="btn primary" href="#/prehled" data-act="toHot">Řešit to hned' + icon('back', 16) + '</a>' : '') + (nextBall ? '<a class="pillinfo" href="#/z/' + esc(nextBall.id) + '">' + icon('cal', 16) + '<span>Nejbližší ples: <b>' + esc(nextBall.title) + '</b> za ' + U.daysTo(nextBall.date) + ' dní</span></a>' : '') + '</div></div>' +
      ring(allT ? doneAll / allT : 0, burning ? 'p' : 'ok', Math.round(allT ? doneAll / allT * 100 : 0) + ' %', 'úkolů hotovo') + '</div>';
    // 2) čísla
    h += '<div class="kpis s4">' + kpi('Nové poptávky', cnt(inqs.length), 'mail', 'p', spark(weeks, 'p')) + kpi('Potvrzené plesy', cnt(firm.length), 'cal', 'l') + kpi('Ke kontrole', cnt(toCheck.length), 'box', 'v') + kpi('Po splatnosti', cnt(over.length), 'coin', 'w') + '</div>';

    // řada 2: nejbližší ples, tento týden, rychlé akce
    var nb = nextBall, nh = nb ? health(nb) : null, wk = '';
    for (var di = 0; di < 7; di++) { var dISO = U.addDays(t, di), dd0 = U.parse(dISO), nE = live.filter(function (e) { return e.date === dISO; }).length, nT = st.tasks.filter(function (x) { return !x.done && x.due === dISO && ev(x.event_id); }).length + st.todos.filter(function (x) { return !x.done && x.due === dISO; }).length;
      wk += '<a class="wday' + (di === 0 ? ' today' : '') + (nE ? ' has' : '') + '" href="#/kalendar" data-act="calGo" data-id="' + dISO + '"><span>' + ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'][dd0.getDay()] + '</span><b>' + dd0.getDate() + '</b><i>' + (nE ? '<u class="e">' + nE + '</u>' : '') + (nT ? '<u class="t">' + nT + '</u>' : '') + '</i></a>'; }
    var weekList = st.tasks.filter(function (x) { return !x.done && x.due && x.due >= t && x.due <= U.addDays(t, 6) && ev(x.event_id); }).sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; }), weekTasks = weekList.length;
    var agenda = live.filter(function (e) { return e.date >= t && e.date <= U.addDays(t, 6); }).map(function (e) { return { d: e.date, t: 'Ples ' + e.title, s: e.venue || '', h: 'z/' + e.id, c: 'l', i: 'star' }; }).concat(weekList.map(function (x) { return { d: x.due, t: x.title, s: ev(x.event_id).title, h: 'z/' + x.event_id + '/ukoly', c: 'p', i: 'check' }; })).concat(st.todos.filter(function (x) { return !x.done && x.due && x.due >= t && x.due <= U.addDays(t, 6); }).map(function (x) { return { d: x.due, t: x.title, s: 'Můj seznam', h: 'seznam', c: 'v', i: 'flag' }; })).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : (a.c === 'v' ? -1 : 0); }).slice(0, 3);
    h += (nb ? '<a class="card nexttile s4" href="#/z/' + esc(nb.id) + '"><span class="small">Nejbližší ples</span><b class="etitle">' + esc(nb.title) + '</b><div class="bignum"><b>' + cnt(U.daysTo(nb.date)) + '</b><span>dní</span></div><span class="small">' + esc(U.date(nb.date, true)) + (nb.venue ? ' · ' + esc(nb.venue) : '') + '</span><div class="bar dark"><i style="width:' + Math.round(nh.tot * 100) + '%"></i></div><span class="small">připraveno z ' + Math.round(nh.tot * 100) + ' %</span></a>'
      : '<div class="card nexttile s4"><span class="small">Nejbližší ples</span><b class="etitle">Zatím žádný</b><span class="small">Objeví se po první podepsané smlouvě.</span></div>') +
      '<div class="card stack s5">' + '<div class="row between">' + ct('cal', 'Tento týden', 'v') + '<span class="small mute">' + weekTasks + ' úkolů s termínem</span></div><div class="week">' + wk + '</div><div class="legend2"><span><i class="lg part"></i>ples</span><span class="c-p"><i></i>úkol nebo připomínka</span></div>' + (agenda.length ? '<div class="acts agenda">' + agenda.map(function (a) { return '<a class="c-' + a.c + '" href="#/' + esc(a.h) + '"><span class="ic">' + icon(a.i, 14) + '</span><span class="grow"><b>' + esc(a.t) + '</b><span class="small mute">' + esc(U.when(a.d)) + (a.s ? ' · ' + esc(a.s) : '') + '</span></span></a>'; }).join('') + '</div>' : '<p class="small mute">Tento týden nic s termínem. Užij si klid.</p>') + '</div>' +
      '<div class="card stack s3 quick">' + ct('bolt', 'Rychlé akce', 'w') + '<button class="qa" type="button" data-act="newEvent">' + icon('plus', 16) + 'Nová zakázka</button><a class="qa" href="#/lide">' + icon('users', 16) + 'Pozvat člověka</a><a class="qa" href="#/seznam">' + icon('check', 16) + 'Můj seznam</a><button class="qa" type="button" data-act="search">' + icon('search', 16) + 'Hledat</button><a class="qa" href="#/kalendar">' + icon('cal', 16) + 'Kalendář</a><a class="qa" href="#/finance">' + icon('coin', 16) + 'Finance</a></div>';
    // řada čísel sezóny
    var stud = firm.reduce(function (a, e) { return a + (e.students || 0); }, 0), guests = firm.reduce(function (a, e) { return a + (e.guests || 0); }, 0), crewOk = st.members.filter(function (m) { var e = ev(m.event_id); return e && C.FIRM.indexOf(e.stage) >= 0 && m.kind === 'crew' && (m.status === 'accepted' || m.status === 'active'); }).length, crewNeed = firm.filter(function (e) { return e.stage !== 'closed'; }).length * 4;
    h += '<div class="strip s12">' + [['Maturantů v sezóně', cnt(stud), 'users', 'p'], ['Hostů na plesech', cnt(guests), 'star', 'v'], ['Kč na maturanta', cnt(stud ? contracted / stud : 0), 'coin', 'ok'], ['Štáb potvrzen', cnt(crewNeed ? crewOk / crewNeed * 100 : 0, ' %'), 'cam', 'l'], ['Úkolů hotovo', cnt(allT ? doneAll / allT * 100 : 0, ' %'), 'check', 'w'], ['V mém seznamu', cnt(st.todos.filter(function (x) { return !x.done; }).length), 'flag', 'p']].map(function (x) { return '<div class="stat c-' + x[3] + '"><span class="ic">' + icon(x[2], 16) + '</span><b>' + x[1] + '</b><span class="small mute">' + x[0] + '</span></div>'; }).join('') + '</div>';

    // 3) úkoly podle naléhavosti + 4) hlídač
    h += '<div class="s7 col" id="hot">' + urgentBlock(mine) + '</div>';
    var feedHtml = (alerts.length ? '<div class="feed">' + alerts.map(function (a) { return '<a class="c-' + a[0] + '" href="#/z/' + esc(a[4]) + '"><span class="ic">' + icon(a[1], 16) + '</span><span class="grow"><b>' + esc(a[2]) + '</b><span class="small mute">' + esc(a[3]) + '</span></span>' + icon('back', 16) + '</a>'; }).join('') + '</div>' : '<div class="card soft">Nic nehoří. Všechno běží podle plánu.</div>');
    h += '<div class="s5 col">' + todoTile() + '</div>';

    // 5) tržby sezóny po měsících
    var months = {}, MN = ['led', 'úno', 'bře', 'dub', 'kvě', 'čvn', 'čvc', 'srp', 'zář', 'říj', 'lis', 'pro'];
    firm.forEach(function (e) { if (!e.date) return; var k = e.date.slice(0, 7); months[k] = months[k] || { total: 0, paid: 0, n: 0 }; months[k].total += worth(e); months[k].n++; months[k].paid += sum(st.payments.filter(function (x) { return x.event_id === e.id && x.paid_at; })); });
    var mk = Object.keys(months).sort().slice(0, 6), mmax = Math.max.apply(null, mk.map(function (k) { return months[k].total; }).concat([1]));
    h += '<div class="card stack s8">' + '<div class="row between">' + ct('coin', 'Tržby sezóny', 'ok') + '<div class="legend2"><span class="c-l"><i></i>Nasmlouváno</span><span class="c-ok"><i></i>Zaplaceno</span></div></div>' +
      '<div class="nums"><div><b class="big grad">' + cnt(contracted, 'kc') + '</b><span class="small mute">nasmlouváno</span></div><div><b class="big ok">' + cnt(sum(paid), 'kc') + '</b><span class="small mute">zaplaceno</span></div><div><b class="big">' + cnt(firm.length ? contracted / firm.length : 0, 'kc') + '</b><span class="small mute">průměrná zakázka</span></div></div>' +
      (mk.length ? '<div class="bars">' + mk.map(function (k, i) { var m = months[k]; return '<div class="barcol"><span class="small">' + Math.round(m.total / 1000) + ' tis.</span><div class="track"><i class="tot" style="height:' + Math.max(6, m.total / mmax * 100).toFixed(1) + '%;animation-delay:' + i * 80 + 'ms"><i class="pd" style="height:' + (m.total ? m.paid / m.total * 100 : 0).toFixed(1) + '%"></i></i></div><b>' + MN[+k.slice(5) - 1] + '</b><span class="small mute">' + m.n + (m.n === 1 ? ' ples' : m.n < 5 ? ' plesy' : ' plesů') + '</span></div>'; }).join('') + '</div>' : '<p class="mute">Graf se naplní po první podepsané smlouvě.</p>') +
      sbar([[sum(paid), 'ok'], [sum(wait), 'w'], [sum(over), 'p']]) + '<div class="legend2"><span class="c-ok"><i></i>Zaplaceno <b>' + esc(U.kc(sum(paid))) + '</b></span><span class="c-w"><i></i>Čeká <b>' + esc(U.kc(sum(wait))) + '</b></span><span class="c-p"><i></i>Po splatnosti <b>' + esc(U.kc(sum(over))) + '</b></span></div></div>';

    // 6) trychtýř
    var all = st.events.length, lost = st.events.length - live.length, f1 = live.filter(function (e) { return C.stageIx(e.stage) >= 1; }).length, f3 = live.filter(function (e) { return e.stage === 'done' || e.stage === 'closed'; }).length;
    var steps = [['Poptávky', all, 'p'], ['Nabídky', f1, 'w'], ['Podepsáno', firm.length, 'l'], ['Odjeto', f3, 'v']];
    h += '<div class="card stack s4">' + ct('list', 'Trychtýř zakázek', 'p') + '<div class="funnel">' + steps.map(function (x, i) { return '<div class="c-' + x[2] + '"><span>' + x[0] + '</span><div class="fbar"><i style="width:' + (all ? Math.max(8, x[1] / all * 100) : 8).toFixed(1) + '%;animation-delay:' + i * 90 + 'ms"></i></div><b>' + x[1] + '</b></div>'; }).join('') + '</div>' +
      '<div class="row between small"><span class="mute">Úspěšnost poptávek</span><b class="okc">' + (all ? Math.round(firm.length / all * 100) : 0) + ' %</b></div><div class="row between small"><span class="mute">Zrušeno</span><b>' + lost + '</b></div></div>';

    // řada: co si třídy objednávají, hlídač, poslední změny
    var au = (st.extra.audit || []).slice(0, 6), TB = { events: ['Zakázka', 'list', 'l'], tasks: ['Úkol', 'check', 'w'], payments: ['Platba', 'coin', 'ok'], members: ['Lidé', 'users', 'v'], messages: ['Zpráva', 'chat', 'p'], deliveries: ['Výstup', 'box', 'v'], profiles: ['Účet', 'user', 'n'], invites: ['Pozvánka', 'mail', 'p'], event_private: ['Detail', 'edit', 'n'], settings: ['Nastavení', 'cog', 'n'], blocks: ['Kalendář', 'cal', 'w'] };
    h += '<div class="s4 col">' + mixCard(live) + '</div>' +
      '<div class="card stack s4">' + ct('warn', 'Hlídač hlásí', alerts.length ? 'p' : 'ok') + feedHtml + '</div>' +
      '<div class="card stack s4">' + ct('clock', 'Poslední změny', 'v') + (au.length ? '<div class="acts">' + au.map(function (a) { var b = TB[a.tbl] || [a.tbl, 'list', 'n'], n = a.new || a.old || {}; return '<div class="c-' + b[2] + '"><span class="ic">' + icon(b[1], 14) + '</span><span class="grow"><b>' + b[0] + ' · ' + ({ INSERT: 'nové', UPDATE: 'změna', DELETE: 'smazání' }[a.op] || a.op) + '</b><span class="small mute">' + esc(String(n.title || n.label || n.body || n.name || n.stage || '').slice(0, 42)) + ' · ' + esc(U.time(a.at)) + '</span></span></div>'; }).join('') + '</div><a class="small" href="#/profil/data">Celá historie</a>' : '<p class="mute small">Tady uvidíš, co se v portálu naposledy změnilo.</p>') + '</div>';

    // 7) připravenost plesů
    var up = firm.filter(function (e) { return e.date && e.date >= t && e.stage !== 'closed'; }).slice(0, 3);
    if (up.length) h += '<div class="s12 col"><section>' + sh('cal', 'Připravenost plesů') + '<div class="cards">' + up.map(function (e) {
      var crew = st.members.filter(function (m) { return m.event_id === e.id && m.kind === 'crew' && (m.status === 'accepted' || m.status === 'active'); }).length;
      var ep = st.payments.filter(function (x) { return x.event_id === e.id; }), et = st.tasks.filter(function (x) { return x.event_id === e.id; }), bp = C.briefPct(e) / 100, n = U.daysTo(e.date);
      var pp = sum(ep) ? sum(ep.filter(function (x) { return x.paid_at; })) / sum(ep) : 0, tp = et.length ? et.filter(function (x) { return x.done; }).length / et.length : 0, cp = Math.min(1, crew / 4), tot = (cp + bp + pp + tp) / 4;
      return '<a class="card ready" href="#/z/' + esc(e.id) + '"><div class="row between nowrap"><div class="grow"><b class="etitle">' + esc(e.title) + '</b><div class="small mute">' + esc(U.date(e.date, true)) + (e.venue ? ' · ' + esc(e.venue) : '') + '</div><span class="days' + (n <= 14 ? ' near' : '') + '"><b>' + n + '</b> dní do plesu</span></div>' + ring(tot, tot >= .8 ? 'ok' : tot >= .4 ? 'w' : 'p', Math.round(tot * 100) + ' %', 'připraveno') + '</div>' +
        mini('Štáb', cp, crew >= 4 ? 'ok' : crew >= 2 ? 'w' : 'p', crew + ' ze 4') + mini('Zadání večera', bp, bp >= .8 ? 'ok' : bp >= .4 ? 'w' : 'p', Math.round(bp * 100) + ' %') + mini('Platby', pp, pp >= 1 ? 'ok' : pp > 0 ? 'w' : 'p', Math.round(pp * 100) + ' %') + mini('Úkoly', tp, tp >= .8 ? 'ok' : 'v', Math.round(tp * 100) + ' %') + '</a>';
    }).join('') + '</div></section></div>';

    // 8) víkendy: nejbližších 8 týdnů, pátky a soboty
    var cells = '', d0 = U.parse(t); d0.setDate(d0.getDate() + ((5 - d0.getDay() + 7) % 7));
    for (var w = 0; w < 10; w++) for (var k = 0; k < 2; k++) { var dd = new Date(d0); dd.setDate(d0.getDate() + w * 7 + k); var iso = U.iso(dd), dsx = dayState(iso), cls = dsx.full ? 'full' : dsx.firm.length ? 'part' : dsx.held.length ? 'held' : 'free'; cells += '<a class="wk ' + cls + '" href="#/kalendar" data-act="calGo" data-id="' + iso + '" title="' + esc(U.date(iso, true)) + '"><b>' + dd.getDate() + '.' + (dd.getMonth() + 1) + '.</b><span>' + (k ? 'so' : 'pá') + '</span><i>' + (dsx.firm.length + dsx.held.length || '') + '</i></a>'; }
    h += '<div class="card stack s7">' + '<div class="row between">' + ct('clock', 'Víkendy na 10 týdnů dopředu', 'v') + '<span class="small mute">kapacita ' + st.settings.capacity + ' štáby</span></div><div class="weeks">' + cells + '</div><div class="legend2"><span><i class="lg free"></i>Volno</span><span><i class="lg held"></i>Jednáme</span><span><i class="lg part"></i>Jeden ples</span><span><i class="lg full"></i>Plno</span></div></div>';

    // 9) vytížení lidí
    var ppl = {}; st.members.forEach(function (m) { var e = ev(m.event_id); if (!e || e.stage === 'lost' || (m.kind !== 'crew' && m.kind !== 'partner')) return; var o = ppl[m.user_id] = ppl[m.user_id] || { name: m.label, kind: m.kind, yes: 0, wait: 0 }; if (m.status === 'offered') o.wait++; else if (m.status !== 'declined') o.yes++; });
    var pl = Object.keys(ppl).map(function (k) { return ppl[k]; }).sort(function (a, b) { return b.yes + b.wait - a.yes - a.wait; }).slice(0, 6), pmax = Math.max.apply(null, pl.map(function (x) { return x.yes + x.wait; }).concat([1]));
    h += '<div class="card stack s5">' + ct('users', 'Vytížení lidí', 'v') + (pl.length ? '<div class="load">' + pl.map(function (x) { return '<div><i class="av c-' + (x.kind === 'crew' ? 'v' : 'w') + '">' + esc(U.ini(x.name)) + '</i><div class="grow"><div class="row between small"><b>' + esc(x.name) + '</b><span class="mute">' + x.yes + ' potvrzeno' + (x.wait ? ' · ' + x.wait + ' čeká' : '') + '</span></div><div class="sbar thin"><i class="c-' + (x.kind === 'crew' ? 'v' : 'w') + '" style="flex:' + (x.yes / pmax).toFixed(3) + '"></i><i class="c-n dash" style="flex:' + (x.wait / pmax).toFixed(3) + '"></i><i class="none" style="flex:' + (1 - (x.yes + x.wait) / pmax).toFixed(3) + '"></i></div></div></div>'; }).join('') + '</div>' : '<p class="mute">Zatím nikdo není na žádném plese. Lidi pozveš v záložce Lidé.</p>') + '</div>';
    return h + '</div>';
  }
  function viewHome() {
    if (st.role === 'class') { var mine = st.events[0]; return mine ? viewEvent(mine.id, route().tab) : '<div class="card">Ples se nenašel.</div>'; }
    var html = st.role === 'admin' ? '' : '<div class="card hero is-ok"><div class="glow" aria-hidden="true"></div><div class="grow"><span class="stage big c-' + (st.role === 'crew' ? 'v' : 'w') + '">' + (st.role === 'crew' ? 'Štáb' : 'Partner') + '</span><h1>Ahoj, ' + esc((st.profile.name || '').split(' ')[0] || 'vítej') + '.</h1><p class="mute">' + (function (n) { return n + (n === 1 ? ' otevřený úkol' : n >= 2 && n <= 4 ? ' otevřené úkoly' : ' otevřených úkolů'); })(openTasks(st.role).length) + ' · ' + (function (n) { return n + (n === 1 ? ' ples' : n >= 2 && n <= 4 ? ' plesy' : ' plesů'); })(st.events.filter(function (e) { return e.date && e.date >= U.today(); }).length) + ' před tebou</p></div></div>';
    if (st.role === 'admin') { html += adminDash(); } else if (false) {
      var t = U.today(), inqs = st.events.filter(function (e) { return e.stage === 'inquiry'; }), firm = st.events.filter(function (e) { return C.FIRM.indexOf(e.stage) >= 0 && e.stage !== 'closed'; });
      var holds = st.events.filter(function (e) { return (e.stage === 'inquiry' || e.stage === 'offer') && e.hold_until && U.daysTo(e.hold_until) <= 2; });
      var toCheck = st.deliveries.filter(function (d) { return d.status === 'submitted'; }), lateDel = st.deliveries.filter(function (d) { return d.status === 'waiting' && d.due && d.due < t; });
      var unpaid = st.payments.filter(function (p) { return !p.paid_at && p.due && p.due < t; });
      html += '<div class="tiles">' + [['Nové poptávky', inqs.length, 'mail', 'p'], ['Běžící plesy', firm.length, 'cal', 'l'], ['Výstupy ke kontrole', toCheck.length, 'box', 'v'], ['Platby po splatnosti', unpaid.length, 'coin', 'w']].map(function (x) { return '<a class="tile' + (x[1] ? '' : ' zero') + '" href="#/zakazky"><span class="ic c-' + x[3] + '">' + icon(x[2], 18) + '</span><span><b class="big">' + x[1] + '</b><span class="small mute">' + x[0] + '</span></span></a>'; }).join('') + '</div>';
      var alerts = [];
      inqs.forEach(function (e) { alerts.push(['p', 'Nová poptávka: ' + e.title + (e.date ? ' na ' + U.date(e.date, true) : ''), e.id]); });
      holds.forEach(function (e) { alerts.push(['w', (U.daysTo(e.hold_until) < 0 ? 'Rezervace vypršela: ' : 'Rezervace končí ' + U.when(e.hold_until) + ': ') + e.title, e.id]); });
      toCheck.forEach(function (d) { var e = ev(d.event_id); if (e) alerts.push(['l', 'Zkontrolovat a zveřejnit: ' + d.title + ' (' + e.title + ')', e.id + '/vystupy']); });
      lateDel.forEach(function (d) { var e = ev(d.event_id); if (e) alerts.push(['p', 'Výstup po termínu: ' + d.title + ' (' + e.title + ')', e.id + '/vystupy']); });
      unpaid.forEach(function (p) { var e = ev(p.event_id); if (e) alerts.push(['p', 'Nezaplaceno: ' + p.label + ' ' + U.kc(p.amount) + ' (' + e.title + ')', e.id + '/platby']); });
      html += '<section>' + sh('warn', 'Co hlásí hlídač') + '' + (alerts.length ? '<div class="stack tight">' + alerts.map(function (a) { return '<a class="alert ' + a[0] + '" href="#/z/' + esc(a[2]) + '">' + icon('warn', 18) + '<span>' + esc(a[1]) + '</span></a>'; }).join('') + '</div>' : '<div class="card soft">Nic nehoří. Všechno běží podle plánu.</div>') + '</section>';
      var mineT = openTasks('admin').slice(0, 8);
      html += '<section>' + sh('check', 'Tvoje úkoly') + '' + (mineT.length ? '<div class="stack tight">' + mineT.map(function (x) { return taskRow(x, true); }).join('') + '</div>' : '<div class="card soft">Žádný otevřený úkol.</div>') + '</section>';
    } else {
      var offers = st.members.filter(function (m) { return m.user_id === st.me.id && m.status === 'offered' && ev(m.event_id); });
      html += '<section>' + sh('mail', 'Čeká na tvoji odpověď') + '' + (offers.length ? '<div class="stack tight">' + offers.map(function (m) { var e = ev(m.event_id); return '<div class="card"><div class="row between"><b>' + esc(e.title) + ' · ' + esc(U.date(e.date, true)) + '</b>' + tag(m.job || KIND[m.kind]) + '</div><div class="small mute">' + esc(e.venue || '') + (m.fee ? ' · odměna ' + esc(U.kc(m.fee)) : '') + '</div><div class="row"><button class="btn primary sm" type="button" data-act="answer" data-id="' + esc(m.id) + '" data-v="accepted">Jedu</button><button class="btn sm" type="button" data-act="answer" data-id="' + esc(m.id) + '" data-v="declined">Nemůžu</button></div></div>'; }).join('') + '</div>' : '<div class="card soft">Žádná nová nabídka.</div>') + '</section>';
      html += '<div class="bento"><div class="s7 col">' + urgentBlock(openTasks(st.role)) + '</div><div class="s5 col">' + todoTile() + '</div></div>';
    }
    var next = st.role === 'admin' ? [] : st.events.filter(function (e) { return e.date && e.date >= U.today() && e.stage !== 'lost'; }).slice(0, 4);
    if (st.role !== 'admin') html += '<section>' + sh('cal', 'Nejbližší plesy') + '' + (next.length ? '<div class="cards">' + next.map(eventCard).join('') + '</div>' : '<div class="card soft">Zatím žádný ples v kalendáři.</div>') + '</section>';
    return html;
  }

  // =====================================================================
  // Zakázky
  // =====================================================================
  var filter = 'all', listView = 'board';
  function miniCard(e) {
    var h = health(e), n = e.date ? U.daysTo(e.date) : null, m = myMember(e.id);
    return '<a class="kcard c-' + stageC(e.stage) + '" href="#/z/' + esc(e.id) + '"><div class="row between nowrap"><b class="etitle">' + esc(e.title) + '</b>' + (n !== null && n >= 0 ? '<span class="days' + (n <= 14 ? ' near' : '') + '"><b>' + n + '</b> dní</span>' : '') + '</div><div class="small mute">' + esc(U.date(e.date, true)) + (e.venue ? ' · ' + esc(e.venue) : '') + '</div><div class="bar c-' + hc(h.tot) + '"><i style="width:' + Math.round(h.tot * 100) + '%"></i></div><div class="row between small"><span class="mute">připraveno ' + Math.round(h.tot * 100) + ' %</span>' + (m && m.status === 'offered' ? tag('Odpověz', 'w') : st.role === 'admin' ? '<b>' + esc(U.kc(C.price(e.students, e.details).total)) + '</b>' : '') + '</div></a>';
  }
  function viewList() {
    var groups = [['all', 'Vše'], ['new', 'Poptávky a nabídky'], ['run', 'Běžící'], ['post', 'Po plese'], ['end', 'Uzavřené']];
    var inG = { new: ['inquiry', 'offer'], run: ['signed', 'deposit', 'ready'], post: ['done'], end: ['closed', 'lost'] };
    var live = st.events.filter(function (e) { return e.stage !== 'lost'; }), worth = live.reduce(function (a, e) { return a + C.price(e.students, e.details).total; }, 0);
    var head = '<div class="head"><div><span class="stage big c-l">' + live.length + (live.length === 1 ? ' zakázka' : live.length >= 2 && live.length <= 4 ? ' zakázky' : ' zakázek') + (st.role === 'admin' ? ' · ' + esc(U.kc(worth)) : '') + '</span><h1>' + (st.role === 'admin' ? 'Zakázky' : 'Plesy') + '</h1></div><div class="row"><div class="seg mini2"><button type="button" class="' + (listView === 'board' ? 'on' : '') + '" data-act="listView" data-id="board" aria-label="Nástěnka">' + icon('board', 18) + '</button><button type="button" class="' + (listView === 'list' ? 'on' : '') + '" data-act="listView" data-id="list" aria-label="Seznam">' + icon('list', 18) + '</button></div>' + (st.role === 'admin' ? '<button class="btn primary sm" type="button" data-act="newEvent">' + icon('plus', 16) + 'Nová zakázka</button>' : '') + '</div></div>';
    if (listView === 'board') {
      var cols = [['Poptávky', ['inquiry'], 'p', 'mail'], ['Nabídky', ['offer'], 'w', 'clock'], ['Běží', ['signed', 'deposit', 'ready'], 'l', 'bolt'], ['Po plese', ['done'], 'v', 'box'], ['Uzavřeno', ['closed'], 'n', 'check']];
      return head + '<div class="kanban">' + cols.map(function (c) {
        var list = live.filter(function (e) { return c[1].indexOf(e.stage) >= 0; }), sum = list.reduce(function (a, e) { return a + C.price(e.students, e.details).total; }, 0);
        return '<div class="kcol c-' + c[2] + '"><div class="khead"><span class="ic">' + icon(c[3], 16) + '</span><b>' + c[0] + '</b><span class="num">' + list.length + '</span></div>' + (st.role === 'admin' ? '<div class="small mute ksum">' + esc(U.kc(sum)) + '</div>' : '') + (list.length ? list.map(miniCard).join('') : '<div class="kempty">nic</div>') + '</div>';
      }).join('') + '</div>';
    }
    var list2 = st.events.filter(function (e) { return filter === 'all' ? e.stage !== 'lost' : inG[filter].indexOf(e.stage) >= 0; });
    return head + '<div class="chips">' + groups.map(function (g) { return '<button type="button" class="chip' + (filter === g[0] ? ' on' : '') + '" data-act="filter" data-id="' + g[0] + '">' + g[1] + '</button>'; }).join('') + '</div>' +
      (list2.length ? '<div class="cards">' + list2.map(eventCard).join('') + '</div>' : '<div class="card soft">V této skupině nic není.</div>');
  }

  function tabsFor(id) {
    var k = kind(id), t = [['prehled', 'Přehled', 'home'], ['zadani', 'Zadání', 'edit'], ['ukoly', 'Úkoly', 'list']];
    if (k === 'admin' || k === 'committee') t.splice(1, 0, ['nabidka', 'Nabídka a smlouva', 'edit']);
    if (k === 'admin') t.push(['lide', 'Lidé', 'users']);
    if (k !== 'student') t.push(['zpravy', 'Zprávy', 'chat']);
    t.push(['vystupy', 'Výstupy', 'box']);
    if (k === 'admin' || k === 'committee') t.push(['platby', 'Platby', 'coin']);
    t.push(['dokumenty', 'Dokumenty', 'list']);
    return t;
  }
  function viewEvent(id, tab) {
    var e = ev(id); if (!e) return '<div class="card">Zakázka se nenašla nebo k ní nemáš přístup.</div>';
    var tabs = tabsFor(id); if (!tabs.some(function (t) { return t[0] === tab; })) tab = 'prehled';
    var base = st.role === 'class' ? 'prehled/' + e.id : 'z/' + e.id;
    var body = { prehled: tabOverview, nabidka: tabDeal, dokumenty: tabDocs, zadani: tabBrief, ukoly: tabTasks, lide: tabPeople, zpravy: tabChat, vystupy: tabDeliveries, platby: tabPayments }[tab](e);
    return '<div class="head">' + '<div class="grow"><div class="row"><span class="stage big c-' + stageC(e.stage) + '">' + esc(C.stage(e.stage).label) + '</span>' + (st.role === 'admin' ? dateNote(e) : '') + '</div><h1>' + esc(e.title) + '</h1><div class="mute">' + esc(e.school || '') + ' · ' + esc(U.date(e.date, true)) + '</div></div></div>' +
      '<nav class="tabs" aria-label="Části zakázky">' + tabs.map(function (t) { return '<a class="' + (t[0] === tab ? 'on' : '') + '" href="#/' + base + '/' + t[0] + '">' + icon(t[2], 16) + t[1] + '</a>'; }).join('') + '</nav>' + body;
  }
  function stepper(e) {
    var ix = C.stageIx(e.stage);
    return '<ol class="steps" style="--p:' + (ix / (C.STAGES.length - 1)).toFixed(3) + '">' + C.STAGES.map(function (s, i) { return '<li class="' + (i < ix ? 'done' : i === ix ? 'now' : '') + '"><i>' + (i < ix ? icon('check', 14) : i + 1) + '</i><span>' + s.short + '</span></li>'; }).join('') + '</ol>';
  }
  function tabOverview(e) {
    var k = kind(e.id), p = st.priv[e.id], price = C.price(e.students, e.details), html = '';
    html += '<div class="card">' + (e.stage === 'lost' ? tag('Zakázka je zrušená', 'p') : stepper(e)) + '<p>' + esc(C.nextFor(e)) + '</p>';
    if (k === 'admin' && e.stage !== 'lost') {
      var ix = C.stageIx(e.stage), nx = C.STAGES[ix + 1];
      html += '<div class="row">' + (nx ? '<button class="btn primary" type="button" data-act="stage" data-id="' + esc(e.id) + '" data-v="' + nx.id + '">Posunout: ' + esc(nx.label) + '</button>' : '') + (ix > 0 ? '<button class="btn sm" type="button" data-act="stage" data-id="' + esc(e.id) + '" data-v="' + C.STAGES[ix - 1].id + '">Vrátit o krok</button>' : '') + '<button class="btn sm ghost" type="button" data-act="stage" data-id="' + esc(e.id) + '" data-v="lost">Zrušit zakázku</button><button class="btn sm ghost" type="button" data-act="trashEvent" data-id="' + esc(e.id) + '">' + icon('x', 14) + 'Do koše</button></div>';
    } else if (k === 'admin') html += '<button class="btn sm" type="button" data-act="stage" data-id="' + esc(e.id) + '" data-v="inquiry">Obnovit jako poptávku</button>';
    html += '</div>';
    if ((k === 'admin' || k === 'committee') && e.stage !== 'lost') { var hh = health(e); html += '<div class="card healthc">' + ct('bolt', 'Zdraví zakázky', hc(hh.tot)) + '<div class="rings">' + [['Celkem', hh.tot, Math.round(hh.tot * 100) + ' %'], ['Štáb', hh.cp, hh.crew + ' ze 4'], ['Zadání', hh.bp, Math.round(hh.bp * 100) + ' %'], ['Platby', hh.pp, Math.round(hh.pp * 100) + ' %'], ['Úkoly', hh.tp, Math.round(hh.tp * 100) + ' %']].map(function (x, ix) { return '<div class="' + (ix ? '' : 'main') + '">' + ring(x[1], hc(x[1]), x[2], '') + '<span class="small">' + x[0] + '</span></div>'; }).join('') + '</div></div>'; }
    var dl0 = dealOf(e), o0 = dl0.offer;
    if (k === 'committee' && e.stage === 'offer' && o0 && o0.sent_at) html += '<a class="card nexttile dealcta" href="#/prehled/' + esc(e.id) + '/nabidka"><span class="small">Čeká na vás</span><b class="etitle">' + (o0.reply === 'accepted' ? 'Smlouva k podpisu' : 'Nabídka ke schválení') + '</b><span class="small">' + (o0.reply === 'accepted' ? 'Podpisem se termín stane závazným.' : 'Celkem ' + esc(U.kc(o0.total)) + ' · platí do ' + esc(U.date(o0.valid_until, true))) + '</span></a>';
    if (k === 'admin' && e.stage === 'offer' && o0 && o0.reply) html += '<a class="card stack hint c-' + (o0.reply === 'accepted' ? 'ok' : 'p') + '" href="#/z/' + esc(e.id) + '/nabidka">' + ct(o0.reply === 'accepted' ? 'check' : 'warn', o0.reply === 'accepted' ? 'Třída schválila nabídku, čeká se na podpis' : 'Třída chce úpravu nabídky', o0.reply === 'accepted' ? 'ok' : 'p') + (o0.reply_note ? '<p class="small">' + esc(o0.reply_note) + '</p>' : '') + '</a>';
    var m = myMember(e.id);
    if (m && (m.kind === 'crew' || m.kind === 'partner')) html += '<div class="card"><div class="row between">' + ct(m.kind === 'crew' ? 'cam' : 'star', 'Tvoje role: ' + (m.job || KIND[m.kind]), m.kind === 'crew' ? 'v' : 'w') + '' + tag({ offered: 'Čeká na odpověď', accepted: 'Potvrzeno', active: 'Potvrzeno', declined: 'Odmítnuto' }[m.status], m.status === 'offered' ? 'w' : 'ok') + '</div>' + (m.fee ? '<div>Odměna: <b>' + esc(U.kc(m.fee)) + '</b> ' + (m.paid_at ? tag('Vyplaceno ' + U.date(m.paid_at), 'ok') : '') + '</div>' : '') + (m.status === 'offered' ? '<div class="row"><button class="btn primary sm" type="button" data-act="answer" data-id="' + esc(m.id) + '" data-v="accepted">Jedu</button><button class="btn sm" type="button" data-act="answer" data-id="' + esc(m.id) + '" data-v="declined">Nemůžu</button></div>' : '') + '</div>';
    if (e.date && e.date >= U.today() && k !== 'admin') html += '<div class="card count"><span class="ic c-l">' + icon('clock', 18) + '</span><b class="big">' + U.daysTo(e.date) + '</b><span>dní do plesu</span></div>';
    var facts = [['Termín', U.date(e.date, true), 'cal'], ['Sál', e.venue || 'zatím nezadán', 'pin'], ['Maturantů', e.students || '?', 'users'], ['Hostů', e.guests || '?', 'users']];
    if (k === 'admin') facts.push(['Číslo zakázky', e.code, 'list']);
    html += '<div class="card"><div class="row between">' + ct('cal', 'Základ', 'l') + '' + (k === 'admin' ? '<button class="btn sm" type="button" data-act="editEvent" data-id="' + esc(e.id) + '">' + icon('edit', 16) + 'Upravit</button>' : '') + '</div><dl class="facts">' + facts.map(function (f) { return '<div><dt>' + icon(f[2], 14) + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl></div>';
    if (st.editing === e.id && k === 'admin') html += '<form class="card stack" data-form="saveEvent" data-id="' + esc(e.id) + '"><h3>Upravit základ</h3><div class="grid2">' + field('Třída', input('title', e.title, 'text', 'maxlength="80" required')) + field('Škola', input('school', e.school, 'text', 'maxlength="120"')) + field('Termín', input('date', e.date || '', 'date')) + field('Sál', input('venue', e.venue, 'text', 'maxlength="120"')) + field('Maturantů', input('students', e.students, 'number', 'min="0" max="500"')) + field('Hostů', input('guests', e.guests, 'number', 'min="0" max="5000"')) + field('Termín držíme do', input('hold_until', e.hold_until || '', 'date')) + '</div>' + field('Interní poznámka', '<textarea class="in" name="note" rows="3" maxlength="4000">' + esc(p ? p.note : '') + '</textarea>') + '<div class="row"><button class="btn primary" type="submit">Uložit</button><button class="btn" type="button" data-act="editEvent" data-id="">Zavřít</button></div></form>';
    if (p && (k === 'admin' || k === 'committee')) {
      html += '<div class="card">' + ct('coin', 'Kontakt a cena', 'w') + '<dl class="facts"><div><dt>' + icon('user', 14) + 'Kontaktní osoba</dt><dd>' + esc(p.contact.name || '') + '</dd></div><div><dt>' + icon('mail', 14) + 'E-mail</dt><dd class="sel">' + esc(p.contact.mail || '') + '</dd></div><div><dt>' + icon('chat', 14) + 'Telefon</dt><dd class="sel">' + esc(p.contact.phone || '') + '</dd></div></dl>' +
        price.lines.map(function (l) { return '<div class="line"><span>' + esc(l.label) + '</span><b>' + esc(U.kc(l.sum)) + '</b></div>'; }).join('') + '<div class="line total"><span>Celkem</span><b>' + esc(U.kc(price.total)) + '</b></div><div class="small mute">Záloha ' + esc(U.kc(price.deposit)) + ', doplatek ' + esc(U.kc(price.rest)) + '. Nejsme plátci DPH.</div>' + (k === 'admin' && p.note ? '<p class="note">' + esc(p.note) + '</p>' : '') + '</div>';
    }
    if (e.stage === 'done' || e.stage === 'closed') {
      var revs = st.reviews.filter(function (r) { return r.event_id === e.id; });
      if (k === 'committee' || k === 'student') {
        var mine = revs.filter(function (r) { return r.user_id === st.me.id; })[0], sel = starSel[e.id] || (mine ? mine.stars : 0), mm = myMember(e.id);
        html += '<form class="card stack revform" data-form="review" data-id="' + esc(e.id) + '">' + '<div class="row between">' + ct('star', mine ? 'Vaše hodnocení' : 'Jak se vám to líbilo?', 'w') + (mine ? tag('Uloženo, díky', 'ok') : '') + '</div><div class="stars" role="radiogroup" aria-label="Počet hvězd">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" class="starbtn' + (n <= sel ? ' on' : '') + '" role="radio" aria-checked="' + (n === sel) + '" aria-label="' + n + ' z 5" data-act="starPick" data-id="' + esc(e.id) + '" data-v="' + n + '">' + icon('star', 30) + '</button>'; }).join('') + '</div>' + field('Pár vět (nepovinné)', '<textarea class="in" name="body" rows="3" maxlength="1500" placeholder="Co se povedlo? Co příště udělat líp?">' + esc(mine ? mine.body : '') + '</textarea>') + field('Podpis', input('author', mine ? mine.author : (mm && mm.label ? mm.label + ', ' + e.title : ''), 'text', 'maxlength="80" placeholder="Třeba Anna, výbor 4.B"')) + '<label class="chk"><input type="checkbox" name="publish" value="1"' + (mine && mine.publish ? ' checked' : '') + '><span>pop!tchy smí hodnocení ukázat na webu a sítích.</span></label><div><button class="btn primary" type="submit">' + (mine ? 'Uložit změny' : 'Odeslat hodnocení') + '</button></div></form>';
      } else if (k === 'admin') {
        html += '<div class="card stack">' + ct('star', 'Hodnocení od třídy', 'w') + (revs.length ? revs.map(function (r) { return '<div class="rev"><div class="row between"><span class="starline" aria-label="' + r.stars + ' z 5">' + [1, 2, 3, 4, 5].map(function (n) { return '<i class="' + (n <= r.stars ? 'on' : '') + '">' + icon('star', 16) + '</i>'; }).join('') + '</span>' + tag(r.publish ? 'Smíme zveřejnit' : 'Jen pro nás', r.publish ? 'ok' : 'n') + '</div>' + (r.body ? '<p>' + esc(r.body) + '</p>' : '') + '<div class="small mute">' + esc(r.author || 'bez podpisu') + ' · ' + esc(U.time(r.created_at)) + '</div></div>'; }).join('') : '<p class="mute small">Zatím žádné. Třída ho může napsat ve svém přehledu, portál jí to připomíná v oznámeních.</p>') + '</div>';
      }
    }
    var ppl = st.extra['people:' + e.id];
    html += '<div class="card">' + ct('users', 'Kdo přijede', 'v') + '' + (ppl && ppl.length ? '<div class="people">' + ppl.map(function (x) { return '<div class="person"><i>' + esc(U.ini(x.label)) + '</i><div><b>' + esc(x.label) + '</b><div class="small mute">' + esc(x.job || KIND[x.kind]) + '</div></div></div>'; }).join('') + '</div>' : '<p class="mute">Štáb doplníme po podpisu smlouvy. Vždy jedou dva fotografové a dva kameramani.</p>') + '</div>';
    return html;
  }
  function fieldVal(f, v) {
    if (f.type === 'one') return (f.options.filter(function (o) { return o[0] === v; })[0] || [0, 'nevybráno'])[1];
    if (f.type === 'many') return (v || []).map(function (x) { return (f.options.filter(function (o) { return o[0] === x; })[0] || [0, x])[1]; }).join(', ') || 'nic';
    return v || 'nevyplněno';
  }
  function tabBrief(e) {
    var k = kind(e.id), d = e.details || {}, pct = C.briefPct(e);
    var html = '<div class="card"><div class="row between"><b>Zadání večera je vyplněné z ' + pct + ' %</b>' + tag(pct >= 80 ? 'Štáb má, co potřebuje' : 'Ještě doplnit', pct >= 80 ? 'ok' : 'w') + '</div><div class="bar"><i style="width:' + pct + '%"></i></div><p class="small mute">Z těchto údajů se skládá zadání pro štáb a partnery. Co vyplní třída, vidí hned i produkce a štáb.</p></div>';
    C.GROUPS.forEach(function (g) {
      var can = k === 'admin' || (k === 'committee' && g.who === 'class'), val = d[g.id] || {};
      if (!can) { html += '<div class="card">' + ct(g.icon, g.name, g.color) + '<dl class="facts wide">' + g.fields.map(function (f) { return '<div><dt>' + esc(f.label) + '</dt><dd class="pre">' + esc(fieldVal(f, val[f.id])) + '</dd></div>'; }).join('') + '</dl></div>'; return; }
      html += '<form class="card stack" data-form="brief" data-id="' + esc(e.id) + '" data-g="' + g.id + '">' + ct(g.icon, g.name, g.color) + g.fields.map(function (f) {
        var v = val[f.id];
        if (f.type === 'one') return '<div class="q">' + esc(f.label) + '</div><div class="chips">' + f.options.map(function (o) { return '<label class="chip pick"><input type="radio" name="' + f.id + '" value="' + esc(o[0]) + '"' + (v === o[0] ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>'; }).join('') + '</div>';
        if (f.type === 'many') return '<div class="q">' + esc(f.label) + '</div><div class="chips">' + f.options.map(function (o) { return '<label class="chip pick"><input type="checkbox" name="' + f.id + '" value="' + esc(o[0]) + '"' + ((v || []).indexOf(o[0]) >= 0 ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>'; }).join('') + '</div>';
        if (f.type === 'long') return field(f.label, '<textarea class="in" name="' + f.id + '" rows="3" maxlength="3000" placeholder="' + esc(f.ph || '') + '">' + esc(v || '') + '</textarea>');
        return field(f.label, input(f.id, v || '', f.type === 'time' ? 'time' : 'text', 'maxlength="200" placeholder="' + esc(f.ph || '') + '"'));
      }).join('') + '<div><button class="btn primary sm" type="submit">Uložit ' + esc(g.name.toLowerCase()) + '</button></div></form>';
    });
    return html;
  }
  function tabTasks(e) {
    var k = kind(e.id), list = st.tasks.filter(function (t) { return t.event_id === e.id; }), html = '';
    var auds = k === 'admin' ? ['admin', 'class', 'crew', 'partner'] : [myAud(e.id)];
    auds.forEach(function (a) {
      var rows = list.filter(function (t) { return t.audience === a; }).sort(function (x, y) { return (x.done - y.done) || ((x.due || '9') < (y.due || '9') ? -1 : 1); });
      if (!rows.length && k !== 'admin') { html += '<div class="card soft">Zatím žádné úkoly. Přibudou samy, jak se zakázka posouvá.</div>'; return; }
      if (!rows.length) return;
      var done = rows.filter(function (t) { return t.done; }).length;
      html += '<section><div class="row between">' + ct(AUDI[a], k === 'admin' ? AUD[a] : 'Úkoly', AUDC[a]) + '<span class="small mute">' + done + ' z ' + rows.length + ' hotovo</span></div><div class="stack tight">' + rows.map(function (t) { return taskRow(t); }).join('') + '</div></section>';
    });
    if (k === 'admin') html += '<form class="card stack" data-form="addTask" data-id="' + esc(e.id) + '">' + ct('plus', 'Přidat vlastní úkol', 'n') + '<div class="grid2">' + field('Úkol', input('title', '', 'text', 'maxlength="200" required')) + field('Pro koho', '<select class="in" name="audience">' + Object.keys(AUD).map(function (a) { return '<option value="' + a + '">' + AUD[a] + '</option>'; }).join('') + '</select>') + field('Termín', input('due', '', 'date')) + '</div><div><button class="btn sm primary" type="submit">Přidat</button></div></form>';
    return html;
  }
  function tabPeople(e) {
    var ms = st.members.filter(function (m) { return m.event_id === e.id; }), profs = (st.extra.profiles || []).filter(function (p) { return (p.role === 'crew' || p.role === 'partner') && p.active !== false; });
    var team = ms.filter(function (m) { return m.kind === 'crew' || m.kind === 'partner'; }), cls = ms.filter(function (m) { return m.kind === 'committee' || m.kind === 'student'; });
    var free = profs.filter(function (p) { return !ms.some(function (m) { return m.user_id === p.id; }); }), codes = st.extra['codes:' + e.id];
    var busy = function (uid) { return st.members.some(function (m) { var o = ev(m.event_id); return m.user_id === uid && m.event_id !== e.id && m.status !== 'declined' && o && o.date === e.date && e.date; }); };
    return '<div class="card">' + ct('cam', 'Štáb a partneři', 'v') + '' + (team.length ? team.map(function (m) { return '<div class="line"><span><b>' + esc(m.label) + '</b> · ' + esc(m.job || KIND[m.kind]) + (m.fee ? ' · ' + esc(U.kc(m.fee)) : '') + '</span>' + tag({ offered: 'Čeká na odpověď', accepted: 'Jede', active: 'Jede', declined: 'Odmítl' }[m.status], m.status === 'declined' ? 'p' : m.status === 'offered' ? 'w' : 'ok') + '</div>'; }).join('') : '<p class="mute">Zatím nikdo. Cíl: 2 fotografové a 2 kameramani.</p>') + '</div>' +
      '<form class="card stack" data-form="assign" data-id="' + esc(e.id) + '">' + ct('plus', 'Nabídnout ples', 'l') + '' + (free.length ? '<div class="grid2">' + field('Komu', '<select class="in" name="user" required>' + free.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc((p.name || p.email) + (p.skill ? ' (' + p.skill + ')' : '') + (busy(p.id) ? ' – ten den už jede jinam' : '')) + '</option>'; }).join('') + '</select>') + field('Role na plese', input('job', '', 'text', 'maxlength="80" placeholder="např. Hlavní fotograf"')) + field('Odměna v Kč', input('fee', '', 'number', 'min="0" max="1000000" inputmode="numeric"')) + '</div><div><button class="btn sm primary" type="submit">Poslat nabídku</button></div>' : '<p class="mute">Všichni pozvaní lidé už jsou na téhle zakázce. Další pozveš v záložce Lidé.</p>') + '</form>' +
      '<div class="card stack">' + ct('key', 'Přístup třídy', 'p') + '<p class="small mute">Výbor má kód s právem upravovat zadání, maturanti kód jen pro čtení. Kódy se ukládají jen jako otisk, proto je uvidíš jen teď. Novým vytvořením ty staré přestanou platit.</p>' + (codes ? '<dl class="facts"><div><dt>Kód pro výbor</dt><dd class="sel code">' + esc(codes.committee) + '</dd></div><div><dt>Kód pro maturanty</dt><dd class="sel code">' + esc(codes.student) + '</dd></div></dl>' : '') + '<div><button class="btn sm" type="button" data-act="codes" data-id="' + esc(e.id) + '">' + (codes ? 'Vytvořit nové kódy' : 'Vytvořit kódy třídy') + '</button></div>' +
      '<div class="small mute">Připojeno: ' + cls.filter(function (m) { return m.kind === 'committee'; }).length + ' z výboru, ' + cls.filter(function (m) { return m.kind === 'student'; }).length + ' maturantů.</div></div>';
  }
  var chan = {};
  function tabChat(e) {
    var k = kind(e.id), c = k === 'admin' ? (chan[e.id] || 'class') : myAud(e.id), msgs = st.extra['msgs:' + e.id + ':' + c];
    return (k === 'admin' ? '<div class="seg">' + ['class', 'crew', 'partner'].map(function (x) { return '<button type="button" class="c-' + AUDC[x] + (c === x ? ' on' : '') + '" data-act="chan" data-id="' + esc(e.id) + '" data-v="' + x + '">' + AUD[x] + '</button>'; }).join('') + '</div>' : '') +
      '<div class="card chat" id="chat">' + (!msgs ? '<p class="mute">Načítám…</p>' : msgs.length ? msgs.map(function (m) { var mine = m.author === st.me.id; return '<div class="msg' + (mine ? ' me' : '') + '"><div class="small mute">' + esc(m.author_name || '') + ' · ' + esc(U.time(m.created_at)) + '</div><div class="pre">' + esc(m.body) + '</div></div>'; }).join('') : '<p class="mute">Zatím žádná zpráva. Napiš první.</p>') + '</div>' +
      '<form class="composer" data-form="msg" data-id="' + esc(e.id) + '" data-c="' + c + '"><textarea class="in" name="body" rows="2" maxlength="4000" placeholder="Napiš zprávu…" required></textarea><button class="btn primary" type="submit">Poslat</button></form>';
  }
  function tabDeliveries(e) {
    var k = kind(e.id), list = st.deliveries.filter(function (d) { return d.event_id === e.id; });
    if (!list.length) return '<div class="card soft">' + (k === 'committee' || k === 'student' ? 'Fotky a video tu najdete do ' + st.settings.delivery_days + ' dní po plese.' : 'Výstupy se založí samy, jakmile zakázka přejde do fáze „Po plese“.') + '</div>';
    return '<div class="stack">' + list.map(function (d) {
      var s = DSTAT[d.status], url = U.safeUrl(d.url), late = d.status === 'waiting' && d.due && d.due < U.today();
      var h = '<div class="card stack"><div class="row between">' + ct({ photo: 'cam', video: 'play', reel: 'play', dance: 'music', other: 'box' }[d.kind] || 'box', d.title, d.status === 'published' ? 'l' : d.status === 'waiting' ? 'n' : 'w') + tag(s[0], s[1]) + '</div><div class="small mute">Termín ' + esc(U.date(d.due, true)) + (late ? ' · po termínu' : '') + (d.submitted_by ? ' · odevzdal: ' + esc(d.submitted_by) : '') + '</div>';
      if (url) h += '<a class="btn sm" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Otevřít odkaz</a>';
      if (d.note && k !== 'committee' && k !== 'student') h += '<p class="note">' + esc(d.note) + '</p>';
      if ((k === 'crew' && d.status !== 'approved' && d.status !== 'published') || k === 'admin') h += '<form class="stack" data-form="deliver" data-id="' + esc(d.id) + '">' + field('Odkaz na hotový výstup', input('url', d.url, 'url', 'placeholder="https://…" maxlength="600"'), 'Jen adresa začínající https://, například sdílená složka.') + field('Poznámka pro produkci', input('note', d.note, 'text', 'maxlength="1000"')) + '<div class="row"><button class="btn sm primary" type="submit">' + (k === 'admin' ? 'Uložit' : 'Odevzdat') + '</button>' +
        (k === 'admin' && d.status === 'submitted' ? '<button class="btn sm" type="button" data-act="dstat" data-id="' + esc(d.id) + '" data-v="approved">Schválit</button>' : '') + (k === 'admin' && url && d.status !== 'published' ? '<button class="btn sm" type="button" data-act="dstat" data-id="' + esc(d.id) + '" data-v="published">Zveřejnit třídě</button>' : '') + (k === 'admin' && d.status !== 'waiting' ? '<button class="btn sm ghost" type="button" data-act="dstat" data-id="' + esc(d.id) + '" data-v="waiting">Vrátit k přepracování</button>' : '') + '</div></form>';
      return h + '</div>';
    }).join('') + '</div>';
  }
  // ---------- koš ----------
  function settingsTrash() {
    var ev0 = st.role === 'admin' ? st.trash : [], td = st.todoTrash;
    var h = '<div class="card stack">' + ct('x', 'Koš', 'n') + '<p class="small mute">Z portálu nejde nic smazat natrvalo. Co odstraníš, počká tady a jedním kliknutím se vrátí i se vším, co k tomu patří.</p></div>';
    if (st.role === 'admin') h += '<section>' + sh('list', 'Zakázky v koši') + (ev0.length ? '<div class="stack">' + ev0.map(function (e) { return '<div class="card trow"><span class="ic c-n">' + icon('list', 16) + '</span><div class="grow"><b>' + esc(e.title) + '</b><div class="small mute">' + esc(e.school || '') + (e.date ? ' · ' + esc(U.date(e.date, true)) : '') + ' · v koši od ' + esc(U.time(e.deleted_at)) + '</div></div><button class="btn sm" type="button" data-act="restoreEvent" data-id="' + esc(e.id) + '">' + icon('back', 14) + 'Obnovit</button></div>'; }).join('') + '</div>' : '<div class="card soft">Žádná zakázka v koši.</div>') + '</section>';
    h += '<section>' + sh('check', 'Položky z Mého seznamu') + (td.length ? '<div class="stack">' + td.slice(0, 40).map(function (t) { return '<div class="card trow"><span class="ic c-n">' + icon((TK[t.kind] || TK.task)[1], 16) + '</span><div class="grow"><b>' + esc(t.title) + '</b><div class="small mute">odstraněno ' + esc(U.time(t.deleted_at)) + '</div></div><button class="btn sm" type="button" data-act="todoRestore" data-id="' + esc(t.id) + '">' + icon('back', 14) + 'Obnovit</button></div>'; }).join('') + '</div>' : '<div class="card soft">Žádná odstraněná položka.</div>') + '</section>';
    return h;
  }
  // ---------- oznámení: skládají se z dat, která už portál má; přečtené si pamatuje tohle zařízení ----------
  function seenKey() { return 'popitchy-seen-' + ((st.me && st.me.id) || ''); }
  function seenGet() { try { return JSON.parse(localStorage.getItem(seenKey()) || '[]'); } catch (e) { return []; } }
  function seenSet(a) { try { localStorage.setItem(seenKey(), JSON.stringify(a.slice(-400))); } catch (e) { /* bez úložiště zůstanou nepřečtená */ } }
  function notifs() {
    var out = [], t = U.today(), admin = st.role === 'admin';
    function add(id, c, i, title, sub, h) { out.push({ id: id, c: c, i: i, t: title, s: sub || '', h: h }); }
    st.events.forEach(function (e) {
      var k = kind(e.id), d = dealOf(e), o = d.offer, c = d.contract || {}, base = st.role === 'class' ? 'prehled/' + e.id : 'z/' + e.id;
      if (admin) {
        if (e.stage === 'inquiry') add('inq:' + e.id, 'p', 'mail', 'Nová poptávka', e.title + (e.date ? ' · ' + U.date(e.date, true) : ''), base);
        if ((e.stage === 'inquiry' || e.stage === 'offer') && e.hold_until && U.daysTo(e.hold_until) <= 2) add('hold:' + e.id + ':' + e.hold_until, 'w', 'clock', U.daysTo(e.hold_until) < 0 ? 'Rezervace termínu vypršela' : 'Rezervace končí ' + U.when(e.hold_until), e.title, base);
        if (e.stage === 'offer' && o && o.reply === 'rejected') add('rej:' + e.id + ':' + o.reply_at, 'p', 'warn', 'Třída chce úpravu nabídky', e.title + (o.reply_note ? ' · ' + o.reply_note.slice(0, 60) : ''), base + '/nabidka');
        if (e.stage === 'offer' && o && o.reply === 'accepted') add('acc:' + e.id + ':' + o.reply_at, 'ok', 'check', 'Nabídka schválena, čeká se na podpis', e.title, base + '/nabidka');
        if (c.signed_at && Date.now() - new Date(c.signed_at).getTime() < 14 * 864e5) add('sig:' + e.id, 'ok', 'edit', 'Smlouva podepsána', e.title + ' · ' + (c.signed_by || ''), base + '/nabidka');
      }
      if (k === 'committee') {
        if (e.stage === 'offer' && o && o.sent_at && o.reply !== 'accepted') add('offer:' + e.id + ':' + o.sent_at, 'l', 'coin', 'Nabídka čeká na schválení', 'Celkem ' + U.kc(o.total) + ' · platí do ' + U.date(o.valid_until, true), base + '/nabidka');
        if (e.stage === 'offer' && o && o.reply === 'accepted' && !c.signed_at) add('sign:' + e.id, 'w', 'edit', 'Smlouva čeká na podpis', 'Podpisem se termín stane závazným.', base + '/nabidka');
      }
      if (e.date && U.daysTo(e.date) >= 0 && U.daysTo(e.date) <= 7 && C.FIRM.indexOf(e.stage) >= 0) add('soon:' + e.id, 'l', 'star', 'Ples ' + U.when(e.date), e.title + (e.venue ? ' · ' + e.venue : ''), base);
    });
    st.payments.forEach(function (p) { var e = ev(p.event_id); if (!e || p.paid_at || !p.due) return; var n = U.daysTo(p.due), base = st.role === 'class' ? 'prehled/' + e.id : 'z/' + e.id; if (n < 0) add('late:' + p.id, 'p', 'coin', (admin ? 'Nezaplaceno: ' : 'Po splatnosti: ') + p.label, U.kc(p.amount) + ' · ' + e.title, base + '/platby'); else if (n <= 5 && !admin) add('due:' + p.id, 'w', 'coin', 'Blíží se splatnost: ' + p.label, U.kc(p.amount) + ' · ' + U.when(p.due), base + '/platby'); });
    st.deliveries.forEach(function (d) { var e = ev(d.event_id); if (!e) return; var base = st.role === 'class' ? 'prehled/' + e.id : 'z/' + e.id; if (admin && d.status === 'submitted') add('chk:' + d.id, 'l', 'box', 'Zkontrolovat a zveřejnit', d.title + ' · ' + e.title, base + '/vystupy'); if (admin && d.status === 'waiting' && d.due && d.due < t) add('dlate:' + d.id, 'p', 'warn', 'Výstup po termínu', d.title + ' · ' + e.title, base + '/vystupy'); if (st.role === 'class' && d.status === 'published') add('pub:' + d.id, 'ok', 'box', 'Nový výstup je venku', d.title, base + '/vystupy'); });
    st.members.forEach(function (m) { var e = ev(m.event_id); if (!e) return; if (m.user_id === st.me.id && m.status === 'offered') add('job:' + m.id, 'v', 'cam', 'Nabídka práce: ' + (m.job || 'ples'), e.title + (e.date ? ' · ' + U.date(e.date, true) : ''), 'z/' + e.id); if (admin && m.status === 'declined') add('dec:' + m.id, 'p', 'users', (m.label || 'Člen štábu') + ' nemůže', e.title + ' · hledej náhradu', 'z/' + e.id + '/lide'); });
    openTasks(admin ? 'admin' : st.role === 'class' ? 'class' : st.role).forEach(function (x) { var e = ev(x.event_id); if (!e || !x.due) return; var n = U.daysTo(x.due), base = st.role === 'class' ? 'prehled/' + e.id : 'z/' + e.id; if (n < 0) add('tl:' + x.id, 'p', 'warn', 'Úkol po termínu', x.title + ' · ' + e.title, base + '/ukoly'); else if (n <= 1) add('td:' + x.id + ':' + x.due, 'w', 'clock', 'Úkol ' + U.when(x.due), x.title + ' · ' + e.title, base + '/ukoly'); });
    st.todos.forEach(function (x) { if (x.done || !x.due) return; var n = U.daysTo(x.due); if (n <= 0) add('my:' + x.id + ':' + x.due, n < 0 ? 'p' : 'v', 'flag', n < 0 ? 'Můj seznam: po termínu' : 'Můj seznam: dnes', x.title, 'seznam'); });
    st.events.forEach(function (e) { if (e.stage !== 'done' && e.stage !== 'closed') return; var k = kind(e.id); if ((k === 'committee' || k === 'student') && !st.reviews.some(function (r) { return r.event_id === e.id && r.user_id === st.me.id; })) add('askrev:' + e.id, 'w', 'star', 'Jak se vám ples líbil?', 'Napište nám pár vět, zabere to minutu.', 'prehled/' + e.id); });
    if (admin) st.reviews.forEach(function (r) { var e = ev(r.event_id); if (e) add('rev:' + r.id, 'ok', 'star', 'Nové hodnocení: ' + r.stars + ' z 5', e.title + (r.body ? ' · ' + r.body.slice(0, 60) : ''), 'z/' + e.id); });
    st.docs.forEach(function (d) { var e = ev(d.event_id); if (e && !admin && Date.now() - new Date(d.created_at).getTime() < 14 * 864e5) add('doc:' + d.id, 'v', 'list', 'Nový dokument: ' + d.title, e.title, (st.role === 'class' ? 'prehled/' : 'z/') + e.id + '/dokumenty'); });
    st.members.forEach(function (m) { var e = ev(m.event_id); if (!e || !m.fee || m.status === 'declined' || (m.kind !== 'crew' && m.kind !== 'partner')) return; var a = e.stage === 'done' || e.stage === 'closed' || (e.date && e.date < t); if (admin && a && !m.paid_at) add('owe:' + m.id, 'w', 'coin', 'Vyplatit: ' + (m.label || 'štáb') + ' ' + U.kc(m.fee), e.title + ' · ' + (m.job || ''), 'finance'); if (m.user_id === st.me.id && m.paid_at) add('paid:' + m.id, 'ok', 'coin', 'Odměna vyplacena: ' + U.kc(m.fee), e.title + ' · ' + U.date(m.paid_at), 'z/' + e.id); });
    var rank = { p: 0, w: 1, l: 2, v: 3, ok: 4 }; out.sort(function (a, b) { return rank[a.c] - rank[b.c]; });
    return out;
  }
  function unread() { if (!st.me || st.role === 'out' || st.role === 'none' || st.role === 'mfa') return 0; var seen = seenGet(); return notifs().filter(function (n) { return seen.indexOf(n.id) < 0; }).length; }
  function viewNotifs() {
    var list = notifs(), seen = seenGet(), fresh = list.filter(function (n) { return seen.indexOf(n.id) < 0; });
    function row(n, isNew) { return '<a class="card nrow c-' + n.c + (isNew ? ' new' : '') + '" href="#/' + esc(n.h) + '" data-act="notifOpen" data-id="' + esc(n.id) + '" data-to="' + esc(n.h) + '"><span class="ic">' + icon(n.i, 18) + '</span><span class="grow"><b>' + esc(n.t) + '</b><span class="small mute">' + esc(n.s) + '</span></span>' + (isNew ? '<i class="dot" aria-label="nové"></i>' : '') + icon('back', 16) + '</a>'; }
    return '<div class="card hero is-ok"><div class="glow" aria-hidden="true"></div><div class="grow"><span class="stage big c-' + (fresh.length ? 'p' : 'ok') + '">' + (fresh.length ? fresh.length + ' nových' : 'Vše přečteno') + '</span><h1>Oznámení</h1><p class="mute">Co se stalo a co na tebe čeká. Skládá se samo z plesů, plateb, úkolů a tvého seznamu.</p></div>' + (fresh.length ? '<button class="btn" type="button" data-act="notifAll">' + icon('check', 16) + 'Označit vše jako přečtené</button>' : '') + '</div>' +
      (list.length ? (fresh.length ? '<section>' + sh('bell', 'Nové') + '<div class="stack">' + fresh.map(function (n) { return row(n, true); }).join('') + '</div></section>' : '') + (list.length > fresh.length ? '<section>' + sh('check', 'Přečtené, ale pořád platí') + '<div class="stack">' + list.filter(function (n) { return seen.indexOf(n.id) >= 0; }).map(function (n) { return row(n, false); }).join('') + '</div></section>' : '') : '<div class="card soft">Nic nového. Až se něco stane, uvidíš to tady.</div>');
  }
  // ---------- finance: příjmy, náklady, zisk ----------
  var CK = { crew: ['Štáb navíc', 'cam', 'v'], travel: ['Doprava', 'pin', 'w'], gear: ['Technika', 'bolt', 'l'], partner: ['Partner', 'star', 'p'], other: ['Ostatní', 'box', 'n'] };
  function finRow(e) {
    var pays = st.payments.filter(function (p) { return p.event_id === e.id; }), income = pays.length ? pays.reduce(function (a, p) { return a + p.amount; }, 0) : C.price(e.students, e.details).total;
    var paid = pays.filter(function (p) { return p.paid_at; }).reduce(function (a, p) { return a + p.amount; }, 0);
    var crew = st.members.filter(function (m) { return m.event_id === e.id && (m.kind === 'crew' || m.kind === 'partner') && m.status !== 'declined'; }).reduce(function (a, m) { return a + (m.fee || 0); }, 0);
    var other = st.costs.filter(function (c) { return c.event_id === e.id; }).reduce(function (a, c) { return a + c.amount; }, 0);
    return { e: e, income: income, paid: paid, crew: crew, other: other, profit: income - crew - other };
  }
  function viewFinance() {
    var rows = st.events.filter(function (e) { return C.FIRM.indexOf(e.stage) >= 0; }).map(finRow), pipe = st.events.filter(function (e) { return e.stage === 'inquiry' || e.stage === 'offer'; }).map(finRow);
    function sum(a, k) { return a.reduce(function (t, r) { return t + r[k]; }, 0); }
    var general = st.costs.filter(function (c) { return !c.event_id; }).reduce(function (a, c) { return a + c.amount; }, 0);
    var income = sum(rows, 'income'), paid = sum(rows, 'paid'), crew = sum(rows, 'crew'), other = sum(rows, 'other') + general, profit = income - crew - other, margin = income ? profit / income : 0;
    var h = '<div class="card hero ' + (profit >= 0 ? 'is-ok' : 'is-hot') + '"><div class="glow" aria-hidden="true"></div><div class="grow"><span class="stage big c-ok">Jen pro produkci</span><h1>Finance</h1><p class="mute">Potvrzené plesy: co je nasmlouváno, co přišlo, kolik stojí štáb a co zbyde. Níž hlídáš výplaty štábu a dalším složkám.</p></div>' + ring(Math.max(0, Math.min(1, margin)), margin >= .4 ? 'ok' : margin >= .2 ? 'w' : 'p', Math.round(margin * 100) + ' %', 'marže') + '</div>';
    h += '<div class="strip fin">' + [['Nasmlouváno', income, 'list', 'l'], ['Zaplaceno', paid, 'coin', 'ok'], ['Čeká na zaplacení', income - paid, 'clock', 'w'], ['Štáb a partneři', crew, 'cam', 'v'], ['Ostatní náklady', other, 'box', 'p'], ['Zisk', profit, 'star', profit >= 0 ? 'ok' : 'p']].map(function (x) { return '<div class="stat c-' + x[3] + '"><span class="ic">' + icon(x[2], 16) + '</span><b>' + esc(U.kc(x[1])) + '</b><span class="small mute">' + x[0] + '</span></div>'; }).join('') + '</div>';
    h += '<section>' + sh('list', 'Zisk podle plesů') + (rows.length ? '<div class="stack">' + rows.map(function (r) { var tot = Math.max(r.income, r.crew + r.other, 1), pr = Math.max(0, r.profit);
      return '<a class="card frow" href="#/z/' + esc(r.e.id) + '/platby"><div class="row between"><b>' + esc(r.e.title) + ' <span class="small mute">' + esc(r.e.date ? U.date(r.e.date, true) : '') + '</span></b><b class="c-' + (r.profit >= 0 ? 'ok' : 'p') + ' ftot">' + esc(U.kc(r.profit)) + '</b></div><div class="fbar"><i class="c-v" style="width:' + (r.crew / tot * 100).toFixed(1) + '%"></i><i class="c-p" style="width:' + (r.other / tot * 100).toFixed(1) + '%"></i><i class="c-ok" style="width:' + (pr / tot * 100).toFixed(1) + '%"></i></div><div class="legend2"><span>Cena <b>' + esc(U.kc(r.income)) + '</b></span><span class="c-v"><i></i>Štáb <b>' + esc(U.kc(r.crew)) + '</b></span><span class="c-p"><i></i>Ostatní <b>' + esc(U.kc(r.other)) + '</b></span><span class="c-ok"><i></i>Zisk <b>' + esc(U.kc(r.profit)) + '</b></span><span>Zaplaceno <b>' + esc(U.kc(r.paid)) + '</b></span></div></a>'; }).join('') + '</div>' : '<div class="card soft">Zatím žádný potvrzený ples.</div>') + '</section>';
    if (pipe.length) h += '<div class="card stack">' + ct('clock', 'V jednání', 'w') + '<p class="small mute">Poptávky a nabídky, které ještě nejsou podepsané. Do zisku se nepočítají.</p>' + pipe.map(function (r) { return '<div class="line"><span>' + esc(r.e.title) + ' · ' + esc(C.stage(r.e.stage).label) + '</span><b>' + esc(U.kc(r.income)) + '</b></div>'; }).join('') + '<div class="line total"><span>Možný obrat</span><b>' + esc(U.kc(sum(pipe, 'income'))) + '</b></div></div>';
    h += payoutCard();
    var isf = st.settings.issuer || {};
    h += '<form class="card stack" data-form="costAdd">' + ct('plus', 'Přidat náklad', 'p') + '<div class="grid2">' + field('Co to bylo', input('label', '', 'text', 'maxlength="120" required placeholder="Třeba doprava nebo půjčovna"')) + field('Částka v Kč', input('amount', '', 'number', 'min="0" max="10000000" required inputmode="numeric"')) + field('K čemu patří', '<select class="in" name="event_id"><option value="">Obecný náklad (žádný ples)</option>' + st.events.map(function (e) { return '<option value="' + esc(e.id) + '">' + esc(e.title) + (e.date ? ' · ' + esc(U.date(e.date)) : '') + '</option>'; }).join('') + '</select>') + field('Druh', '<select class="in" name="kind">' + Object.keys(CK).map(function (k) { return '<option value="' + k + '"' + (k === 'travel' ? ' selected' : '') + '>' + CK[k][0] + '</option>'; }).join('') + '</select>') + '</div><div><button class="btn primary" type="submit">' + icon('plus', 16) + 'Přidat náklad</button></div></form>';
    h += '<section>' + sh('box', 'Zapsané náklady') + (st.costs.length ? '<div class="stack">' + st.costs.slice().sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).map(function (c) { var k = CK[c.kind] || CK.other, e = ev(c.event_id); return '<div class="card trow c-' + k[2] + '"><span class="ic">' + icon(k[1], 16) + '</span><div class="grow"><b>' + esc(c.label) + '</b><div class="small mute">' + k[0] + ' · ' + esc(e ? e.title : 'obecný náklad') + '</div></div><b>' + esc(U.kc(c.amount)) + '</b><button class="iconbtn" type="button" data-act="costDel" data-id="' + esc(c.id) + '" aria-label="Odstranit náklad">' + icon('x', 16) + '</button></div>'; }).join('') + '</div>' : '<div class="card soft">Zatím žádný náklad. Odměny štábu se počítají samy z Lidí u zakázky.</div>') + '</section>';
    return h;
  }

  // ---------- dokumenty zakázky ----------
  var starSel = {}, DAUD = { all: ['Všichni u zakázky', 'ok'], 'class': ['Třída', 'p'], crew: ['Štáb a partneři', 'v'], admin: ['Jen produkce', 'n'] };
  function tabDocs(e) {
    var k = kind(e.id), list = st.docs.filter(function (d) { return d.event_id === e.id; }), base = st.role === 'class' ? 'prehled/' + e.id : 'z/' + e.id, c = dealOf(e).contract || {}, h = '';
    var auto = [];
    if ((k === 'admin' || k === 'committee') && c.text) auto.push(['edit', 'Nabídka a smlouva', c.signed_at ? 'Podepsáno ' + U.time(c.signed_at) : 'Čeká na podpis', base + '/nabidka']);
    if (k === 'admin' || k === 'committee') auto.push(['coin', 'Platby a QR kódy', 'Záloha, doplatek, variabilní symbol', base + '/platby']);
    auto.push(['box', 'Výstupy', 'Fotky a video ke stažení', base + '/vystupy']);
    h += '<div class="card stack">' + ct('list', 'Z portálu', 'l') + '<div class="doclist">' + auto.map(function (a) { return '<a class="doc c-l" href="#/' + esc(a[3]) + '"><span class="ic">' + icon(a[0], 16) + '</span><span class="grow"><b>' + a[1] + '</b><span class="small mute">' + esc(a[2]) + '</span></span>' + icon('back', 16) + '</a>'; }).join('') + '</div></div>';
    h += '<div class="card stack">' + ct('box', 'Přiložené dokumenty', 'v') + (list.length ? '<div class="doclist">' + list.map(function (d) { var u = U.safeUrl(d.url), a = DAUD[d.audience] || DAUD['class']; return '<div class="doc c-' + a[1] + '"><span class="ic">' + icon('list', 16) + '</span><span class="grow"><b>' + esc(d.title) + '</b><span class="small mute">' + (d.note ? esc(d.note) + ' · ' : '') + esc(U.time(d.created_at)) + '</span></span>' + (k === 'admin' ? tag(a[0], a[1]) : '') + (u ? '<a class="btn sm" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">Otevřít</a>' : '') + (k === 'admin' ? '<button class="iconbtn" type="button" data-act="docDel" data-id="' + esc(d.id) + '" aria-label="Odebrat dokument">' + icon('x', 16) + '</button>' : '') + '</div>'; }).join('') + '</div>' : '<p class="mute small">' + (k === 'admin' ? 'Zatím nic. Přidej odkaz na harmonogram, plánek sálu nebo cokoli, co má mít kdo po ruce.' : 'Zatím tu nic není.') + '</p>') + '</div>';
    if (k === 'admin') h += '<form class="card stack" data-form="docAdd" data-id="' + esc(e.id) + '">' + ct('plus', 'Přidat dokument', 'l') + '<p class="small mute">Vlož odkaz na soubor na Disku, v Dropboxu nebo jinde. Soubory samotné portál neukládá, takže přístup k nim řídí i sdílení u tebe na disku.</p><div class="grid2">' + field('Název', input('title', '', 'text', 'maxlength="120" required placeholder="Třeba Harmonogram večera"')) + field('Odkaz', input('url', '', 'url', 'maxlength="600" required placeholder="https://"')) + field('Kdo ho uvidí', '<select class="in" name="audience">' + Object.keys(DAUD).map(function (x) { return '<option value="' + x + '">' + DAUD[x][0] + '</option>'; }).join('') + '</select>') + field('Poznámka (nepovinné)', input('note', '', 'text', 'maxlength="300"')) + '</div><div><button class="btn primary" type="submit">' + icon('plus', 16) + 'Přidat</button></div></form>';
    return h;
  }
  // ---------- výplaty štábu a dalším složkám ----------
  function payoutCard() {
    var ms = st.members.filter(function (m) { var e = ev(m.event_id); return e && (m.kind === 'crew' || m.kind === 'partner') && m.status !== 'declined' && m.fee > 0 && e.stage !== 'lost'; });
    if (!ms.length) return '<div class="card stack">' + ct('users', 'Výplaty štábu a dalším složkám', 'v') + '<p class="mute small">Zatím nikdo s domluvenou odměnou. Odměnu nastavíš u zakázky v záložce Lidé a tady pak uvidíš, komu kolik a za co dlužíš.</p></div>';
    function after(m) { var e = ev(m.event_id); return e.stage === 'done' || e.stage === 'closed' || (e.date && e.date < U.today()); }
    var now = 0, later = 0, paid = 0, by = {};
    ms.forEach(function (m) { if (m.paid_at) paid += m.fee; else if (after(m)) now += m.fee; else later += m.fee; (by[m.user_id] = by[m.user_id] || []).push(m); });
    var people = Object.keys(by).map(function (id) { var list = by[id], owe = list.filter(function (m) { return !m.paid_at && after(m); }).reduce(function (a, m) { return a + m.fee; }, 0); return { id: id, list: list, owe: owe, name: list[0].label || 'Bez jména', job: list[0].job || KIND[list[0].kind] }; }).sort(function (a, b) { return b.owe - a.owe; });
    return '<div class="card stack">' + '<div class="row between">' + ct('users', 'Výplaty štábu a dalším složkám', 'v') + tag(now ? 'K výplatě ' + U.kc(now) : 'Vše vyplaceno', now ? 'p' : 'ok') + '</div><p class="small mute">Fakturuješ ty, tady hlídáš, komu co poslat. Odměny se berou ze záložky Lidé u zakázky.</p>' +
      '<div class="strip fin">' + [['K výplatě teď', now, 'warn', now ? 'p' : 'ok'], ['Čeká na ples', later, 'clock', 'w'], ['Už vyplaceno', paid, 'check', 'ok']].map(function (x) { return '<div class="stat c-' + x[3] + '"><span class="ic">' + icon(x[2], 16) + '</span><b>' + esc(U.kc(x[1])) + '</b><span class="small mute">' + x[0] + '</span></div>'; }).join('') + '</div>' +
      people.map(function (p) { return '<div class="payperson"><div class="row between"><div class="row"><span class="ic c-v">' + esc(U.ini(p.name)) + '</span><div><b>' + esc(p.name) + '</b><div class="small mute">' + esc(p.job) + '</div></div></div>' + (p.owe ? '<div class="row"><b class="c-p ftot">' + esc(U.kc(p.owe)) + '</b>' + (p.list.filter(function (m) { return !m.paid_at && after(m); }).length > 1 ? '<button class="btn sm primary" type="button" data-act="payoutAll" data-id="' + esc(p.id) + '">Vyplatit vše</button>' : '') + '</div>' : tag('Nic nedlužíš', 'ok')) + '</div>' +
        p.list.slice().sort(function (a, b) { return (ev(a.event_id).date || '') < (ev(b.event_id).date || '') ? -1 : 1; }).map(function (m) { var e = ev(m.event_id), a = after(m); return '<div class="payrow c-' + (m.paid_at ? 'ok' : a ? 'p' : 'w') + '"><span class="grow"><b>' + esc(e.title) + '</b> <span class="small mute">' + esc(m.job || KIND[m.kind]) + (e.date ? ' · ' + esc(U.date(e.date, true)) : '') + '</span></span><b>' + esc(U.kc(m.fee)) + '</b>' + tag(m.paid_at ? 'Vyplaceno ' + U.date(m.paid_at) : a ? 'K výplatě' : 'Až po plese', m.paid_at ? 'ok' : a ? 'p' : 'w') + '<button class="btn sm' + (m.paid_at || !a ? ' ghost' : '') + '" type="button" data-act="payout" data-id="' + esc(m.id) + '">' + (m.paid_at ? 'Vrátit' : 'Vyplaceno') + '</button></div>'; }).join('') + '</div>'; }).join('') + '</div>';
  }

  // ---------- nabídka a smlouva ----------
  function dealOf(e) { var p = st.priv[e.id]; return (p && p.deal) || {}; }
  function offerLines(o) {
    return (o.lines || []).map(function (l) { return '<div class="line"><span>' + esc(l.label) + '</span><b>' + esc(U.kc(l.sum)) + '</b></div>'; }).join('') + '<div class="line total"><span>Celkem</span><b>' + esc(U.kc(o.total)) + '</b></div><div class="small mute">Záloha ' + esc(U.kc(o.deposit)) + ' do 7 dnů od podpisu, doplatek ' + esc(U.kc(o.rest)) + ' do 14 dnů po plese. Nejsme plátci DPH.</div>';
  }
  function tabDeal(e) {
    var k = kind(e.id), p = st.priv[e.id]; if (!p) return '<div class="card soft">Nabídku a smlouvu vidí jen produkce a plesový výbor.</div>';
    var d = p.deal || {}, o = d.offer, c = d.contract || {}, base = st.role === 'class' ? 'prehled/' + e.id : 'z/' + e.id, html = '';
    var paper = !c.signed_at && C.FIRM.indexOf(e.stage) >= 0, step = c.signed_at || paper ? 3 : o && o.reply === 'accepted' ? 2 : o && o.sent_at ? 1 : 0;
    html += '<div class="card dealsteps">' + [['Nabídka odeslána', 'mail'], ['Třída schválila', 'check'], ['Smlouva podepsána', 'edit']].map(function (x, i) { return '<div class="' + (i < step ? 'done c-ok' : i === step ? 'now c-w' : 'c-n') + '"><span class="ic">' + icon(i < step ? 'check' : x[1], 16) + '</span><b>' + x[0] + '</b></div>'; }).join('') + '</div>';
    if (k === 'admin') {
      var open = (e.stage === 'inquiry' || e.stage === 'offer') && !(o && o.reply === 'accepted'), price = C.price(e.students, e.details);
      if (o && o.sent_at) html += '<div class="card stack">' + '<div class="row between">' + ct('mail', 'Odeslaná nabídka', o.reply === 'accepted' ? 'ok' : o.reply === 'rejected' ? 'p' : 'w') + tag(o.reply === 'accepted' ? 'Schváleno' : o.reply === 'rejected' ? 'Třída chce úpravu' : 'Čeká na odpověď', o.reply === 'accepted' ? 'ok' : o.reply === 'rejected' ? 'p' : 'w') + '</div><div class="small mute">Odesláno ' + esc(U.time(o.sent_at)) + (o.reply ? '' : ' · platí do ' + esc(U.date(o.valid_until, true))) + (o.reply_at ? ' · odpověděl(a) ' + esc(o.reply_by || 'výbor') + ' ' + esc(U.time(o.reply_at)) : '') + '</div>' + (o.reply === 'rejected' && o.reply_note ? '<p class="note">' + esc(o.reply_note) + '</p>' : '') + offerLines(o) + (o.note ? '<p class="note">' + esc(o.note) + '</p>' : '') + '</div>';
      if (open) html += '<form class="card stack" data-form="offerSend" data-id="' + esc(e.id) + '">' + ct('edit', o && o.sent_at ? 'Upravit a poslat znovu' : 'Připravit nabídku', 'l') + '<p class="small mute">Cena se počítá sama ze zadání služeb a počtu maturantů. Když ji chceš změnit, uprav služby v záložce Zadání nebo počet v Přehledu.</p>' + price.lines.map(function (l) { return '<div class="line"><span>' + esc(l.label) + '</span><b>' + esc(U.kc(l.sum)) + '</b></div>'; }).join('') + '<div class="line total"><span>Celkem</span><b>' + esc(U.kc(price.total)) + '</b></div>' + field('Vzkaz pro třídu (nepovinné)', '<textarea class="in" name="note" rows="3" maxlength="1500" placeholder="Třeba: termín vám držíme týden, ozvěte se, kdyby cokoli.">' + esc(o && o.note || '') + '</textarea>') + '<div class="row"><button class="btn primary" type="submit">' + icon('mail', 16) + (o && o.sent_at ? 'Poslat novou verzi' : 'Odeslat nabídku třídě') + '</button><span class="small mute">Platnost ' + esc(String(st.settings.hold_days)) + ' dní, po tu dobu držíme termín.</span></div></form>';
      if (o && o.sent_at && !st.members.some(function (m) { return m.event_id === e.id && m.kind === 'committee'; })) html += '<div class="card stack hint c-w">' + ct('key', 'Výbor ještě nemá přístup', 'w') + '<p class="small">Aby třída nabídku viděla a mohla ji schválit, vytvoř kódy a pošli výboru ten jeho.</p><div><a class="btn sm" href="#/z/' + esc(e.id) + '/lide">' + icon('key', 16) + 'Vytvořit kódy třídy</a></div></div>';
      if (c.text) html += '<div class="card stack">' + '<div class="row between">' + ct('edit', 'Smlouva', c.signed_at || paper ? 'ok' : 'w') + tag(c.signed_at ? 'Podepsáno online' : paper ? 'Podepsáno mimo portál' : 'Čeká na podpis', c.signed_at || paper ? 'ok' : 'w') + '</div>' + (c.signed_at ? '<div class="small mute">Podepsal(a) ' + esc(c.signed_by || '') + ' · ' + esc(U.time(c.signed_at)) + (c.signed_hash ? ' · otisk ' + esc(String(c.signed_hash).slice(0, 12)) : '') + '</div>' : '') + '<pre class="contract" tabindex="0">' + esc(c.text) + '</pre>' + (!c.signed_at && e.stage === 'offer' ? '<div class="row"><button class="btn sm" type="button" data-act="stage" data-id="' + esc(e.id) + '" data-v="signed">Podepsáno na papíře</button><span class="small mute">Použij, když smlouvu podepíšete osobně.</span></div>' : '') + '</div>';
      if (!st.settings.issuer || !st.settings.issuer.name) html += '<div class="card stack hint c-p">' + ct('warn', 'Chybí údaje dodavatele', 'p') + '<p class="small">Do smlouvy a k platbám se propisuje název, IČO a číslo účtu. Doplň je jednou v Nastavení.</p><div><a class="btn sm" href="#/profil/provoz">Otevřít Nastavení</a></div></div>';
      return html;
    }
    // plesový výbor
    if (!o || !o.sent_at) return html + '<div class="card soft">Nabídku pro vás připravujeme. Ozveme se do 24 hodin.</div>';
    if (o.reply !== 'accepted') {
      html += '<div class="card stack offerc">' + '<div class="row between">' + ct('coin', 'Nabídka pro třídu ' + e.title, 'l') + tag('Platí do ' + U.date(o.valid_until, true), 'w') + '</div>' + (o.note ? '<p class="note">' + esc(o.note) + '</p>' : '') + offerLines(o) + '</div>';
      if (e.stage !== 'offer') return html;
      if (o.reply === 'rejected') html += '<div class="card stack hint c-w">' + ct('clock', 'Připomínka odeslána', 'w') + '<p class="small">Napsali jste nám: „' + esc(o.reply_note || '') + '“. Nabídku upravíme a pošleme novou verzi. Kdyby šlo o omyl, můžete ji schválit i tak.</p></div>';
      html += '<div class="card stack">' + ct('check', 'Vaše rozhodnutí', 'ok') + '<div class="row"><button class="btn primary shout" type="button" data-act="offerReply" data-id="' + esc(e.id) + '">' + icon('check', 16) + 'Schvaluji nabídku</button></div><form class="stack" data-form="offerReject" data-id="' + esc(e.id) + '">' + field('Něco nesedí? Napište co.', '<textarea class="in" name="note" rows="2" maxlength="1000" required placeholder="Třeba: chceme jen fotky, nebo jiný počet maturantů."></textarea>') + '<div><button class="btn sm" type="submit">Poslat připomínku</button></div></form></div>';
      return html;
    }
    if (!c.signed_at && !paper) {
      html += '<div class="card stack">' + '<div class="row between">' + ct('edit', 'Smlouva k podpisu', 'w') + tag('Nabídka schválena', 'ok') + '</div><p class="small mute">Přečtěte si ji v klidu. Podpisem se termín stává závazným a založí se platba zálohy.</p><pre class="contract" tabindex="0">' + esc(c.text || '') + '</pre></div>' +
        '<form class="card stack" data-form="contractSign" data-id="' + esc(e.id) + '">' + ct('check', 'Podepsat', 'ok') + field('Celé jméno a příjmení', input('name', '', 'text', 'minlength="5" maxlength="120" required autocomplete="name"')) + '<label class="chk"><input type="checkbox" name="adult" value="1" required><span>Je mi 18 let a jednám za třídu ' + esc(e.title) + '.</span></label><label class="chk"><input type="checkbox" name="agree" value="1" required><span>Smlouvu jsem četl(a) a souhlasím s ní.</span></label><div><button class="btn primary shout" type="submit">' + icon('edit', 16) + 'Podepsat smlouvu</button></div></form>';
      return html;
    }
    return html + '<div class="card stack hero is-ok"><div class="glow" aria-hidden="true"></div>' + ct('check', 'Smlouva je podepsaná', 'ok') + '<p>' + (c.signed_at ? 'Podepsal(a) ' + esc(c.signed_by || '') + ' · ' + esc(U.time(c.signed_at)) + '.' : 'Podepsáno mimo portál.') + ' Termín je váš. Teď zbývá zaplatit zálohu.</p><div><a class="btn primary" href="#/' + base + '/platby">' + icon('coin', 16) + 'Zaplatit zálohu</a></div></div>' + (c.text ? '<div class="card stack">' + ct('edit', 'Znění smlouvy', 'n') + '<pre class="contract" tabindex="0">' + esc(c.text) + '</pre></div>' : '') + '<div class="card stack">' + ct('coin', 'Schválená nabídka', 'ok') + offerLines(o) + '</div>';
  }
  // ---------- QR platba ----------
  var qrOpen = null;
  function qrSvg(text) {
    if (!window.qrcode) return ''; var q = window.qrcode(0, 'M'); q.addData(text); q.make();
    var n = q.getModuleCount(), path = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) path += 'M' + c + ' ' + r + 'h1v1h-1z';
    return '<svg class="qr" viewBox="-3 -3 ' + (n + 6) + ' ' + (n + 6) + '" role="img" aria-label="QR kód pro platbu"><rect x="-3" y="-3" width="' + (n + 6) + '" height="' + (n + 6) + '" fill="#fff"/><path d="' + path + '" fill="#0C0A1A"/></svg>';
  }
  function payBox(e, p) {
    var is = st.settings.issuer || {}, iban = C.iban(is.account);
    if (!iban) return '<div class="paybox soft small">' + (st.role === 'admin' ? 'Doplň číslo účtu v <a href="#/profil/provoz">Nastavení → Provoz</a>. Pak se tu ukáže QR platba.' : 'Platební údaje doplníme a dáme vědět.') + '</div>';
    var vs = C.vs(e), msg = 'poptchy ' + e.title + ' ' + p.label;
    function row(l, v) { return '<div><dt>' + l + '</dt><dd class="sel">' + esc(v) + '<button class="iconbtn" type="button" data-act="copy" data-v="' + esc(v) + '" aria-label="Zkopírovat: ' + l + '">' + icon('list', 14) + '</button></dd></div>'; }
    return '<div class="paybox"><div class="qrw">' + qrSvg(C.spd(iban, p.amount, vs, msg)) + '<span class="small">QR platba</span></div><div class="grow stack"><dl class="facts">' + row('Číslo účtu', is.account) + row('Částka', p.amount + ' Kč') + row('Variabilní symbol', vs) + (is.name ? row('Příjemce', is.name) : '') + '</dl><p class="small mute">Naskenuj kód v bankovní aplikaci, všechno se vyplní samo. Platbu potvrdíme, jakmile dorazí na účet.</p></div></div>';
  }
  function tabPayments(e) {
    var k = kind(e.id), list = st.payments.filter(function (p) { return p.event_id === e.id; });
    if (!list.length) return '<div class="card soft">Platby se založí samy po podpisu smlouvy.' + (k === 'admin' || k === 'committee' ? ' <a href="#/' + (st.role === 'class' ? 'prehled/' : 'z/') + esc(e.id) + '/nabidka">Otevřít nabídku a smlouvu</a>' : '') + '</div>';
    var paid = list.filter(function (p) { return p.paid_at; }).reduce(function (t, p) { return t + p.amount; }, 0), total = list.reduce(function (t, p) { return t + p.amount; }, 0);
    return '<div class="card"><div class="row between"><b>Zaplaceno ' + esc(U.kc(paid)) + ' z ' + esc(U.kc(total)) + '</b></div><div class="bar"><i style="width:' + (total ? Math.round(paid / total * 100) : 0) + '%"></i></div></div><div class="stack">' + list.map(function (p) {
      var late = !p.paid_at && p.due && p.due < U.today();
      return '<div class="card"><div class="row between">' + ct('coin', p.label + ' · ' + U.kc(p.amount), p.paid_at ? 'ok' : late ? 'p' : 'w') + '' + tag(p.paid_at ? 'Zaplaceno ' + U.date(p.paid_at) : late ? 'Po splatnosti' : 'Čeká', p.paid_at ? 'ok' : late ? 'p' : 'w') + '</div><div class="small mute">Splatnost ' + esc(U.date(p.due, true)) + '</div>' + '<div class="row">' + (p.paid_at ? '' : '<button class="btn sm' + (k === 'admin' ? '' : ' primary') + '" type="button" data-act="qr" data-id="' + esc(p.id) + '" aria-expanded="' + (qrOpen === p.id) + '">' + icon('coin', 16) + (qrOpen === p.id ? 'Skrýt QR kód' : 'Zaplatit QR kódem') + '</button>') + (k === 'admin' ? '<button class="btn sm" type="button" data-act="pay" data-id="' + esc(p.id) + '">' + (p.paid_at ? 'Zrušit zaplacení' : 'Označit jako zaplacené') + '</button>' : '') + '</div>' + (qrOpen === p.id && !p.paid_at ? payBox(e, p) : '') + '</div>';
    }).join('') + '</div>';
  }

  // =====================================================================
  // Kalendář, lidé, nastavení, profil
  // =====================================================================
  var calM = U.today().slice(0, 7), calDay = '';
  function viewCalendar() {
    var y = +calM.slice(0, 4), m = +calM.slice(5, 7) - 1, first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    var names = ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'], cells = '';
    for (var i = 0; i < lead; i++) cells += '<span></span>';
    for (var d = 1; d <= days; d++) {
      var iso = U.iso(new Date(y, m, d)), evs = st.events.filter(function (e) { return e.date === iso && e.stage !== 'lost'; }), s = dayState(iso), we = [5, 6].indexOf(new Date(y, m, d).getDay()) >= 0;
      cells += '<button type="button" class="cday' + (we ? ' we' : '') + (iso === calDay ? ' sel' : '') + (s.blocked ? ' blk' : '') + (st.role === 'admin' && s.firm.length > st.settings.capacity ? ' over' : s.full ? ' full' : '') + (iso === U.today() ? ' today' : '') + '" data-act="calDay" data-id="' + iso + '"><b>' + d + '</b><i>' + evs.map(function (e) { return '<u class="' + (C.FIRM.indexOf(e.stage) >= 0 ? 'f' : 'h') + '"></u>'; }).join('') + '</i></button>';
    }
    var html = '<div class="head"><h1>Kalendář</h1></div><div class="card"><div class="row between"><button class="btn sm" type="button" data-act="calMove" data-v="-1" aria-label="Předchozí měsíc">' + icon('back', 16) + '</button><b>' + names[m] + ' ' + y + '</b><button class="btn sm flip" type="button" data-act="calMove" data-v="1" aria-label="Další měsíc">' + icon('back', 16) + '</button></div><div class="cal"><span>Po</span><span>Út</span><span>St</span><span>Čt</span><span>Pá</span><span>So</span><span>Ne</span>' + cells + '</div><div class="legend small mute"><span><u class="f"></u> potvrzený ples</span><span><u class="h"></u> poptávka nebo nabídka</span>' + (st.role === 'admin' ? '<span>kapacita ' + st.settings.capacity + ' štáby na večer</span>' : '') + '</div></div>';
    if (calDay) {
      var list = st.events.filter(function (e) { return e.date === calDay && e.stage !== 'lost'; }), s2 = dayState(calDay);
      html += '<section><div class="row between"><h2>' + esc(U.date(calDay, true)) + '</h2>' + (st.role === 'admin' ? '<button class="btn sm" type="button" data-act="block" data-id="' + calDay + '">' + (s2.blocked ? 'Odblokovat den' : 'Zablokovat den') + '</button>' : '') + '</div>' + (s2.blocked ? '<div class="alert w">' + icon('warn', 18) + '<span>Den je zablokovaný, nové plesy na něj hlídač nepustí.</span></div>' : '') + (list.length ? '<div class="cards">' + list.map(eventCard).join('') + '</div>' : '<div class="card soft">Na tento den nic není.</div>') + '</section>';
    }
    return html;
  }
  function viewPeople() {
    var profs = (st.extra.profiles || []).filter(function (x) { return x.email; }), inv = st.extra.invites || [];
    var roles = [['admin', 'Produkce', 'l', 'cog'], ['crew', 'Štáb', 'v', 'cam'], ['partner', 'Partner', 'w', 'star'], ['none', 'Bez přístupu', 'n', 'user']];
    var waiting = inv.filter(function (x) { return !profs.some(function (q) { return q.email === x.email; }); });
    var cnt = function (r) { return profs.filter(function (x) { return x.role === r; }).length; };
    var load = function (id) { var yes = 0, wait = 0; st.members.forEach(function (m) { var e = ev(m.event_id); if (m.user_id !== id || !e || e.stage === 'lost') return; if (m.status === 'offered') wait++; else if (m.status !== 'declined') yes++; }); return [yes, wait]; };
    var html = '<div class="head"><div><span class="stage big c-v">' + profs.length + ' účtů</span><h1>Lidé</h1></div></div>' +
      '<div class="kpis four">' + [['Produkce', cnt('admin'), 'cog', 'l'], ['Štáb', cnt('crew'), 'cam', 'v'], ['Partneři', cnt('partner'), 'star', 'w'], ['Čeká na přihlášení', waiting.length, 'mail', 'p']].map(function (x) { return '<div class="kpi c-' + x[3] + '"><span class="ic solid">' + icon(x[2], 18) + '</span><b class="big"><span data-count="' + x[1] + '">' + x[1] + '</span></b><span class="small">' + x[0] + '</span></div>'; }).join('') + '</div>' +
      '<form class="card stack invite" data-form="invite">' + ct('plus', 'Pozvat člověka', 'l') + '<p class="small mute">Zadej e-mail a roli. Až se tím e-mailem přihlásí, dostane se rovnou do svého portálu. Bez pozvánky se nikdo dovnitř nedostane.</p><div class="grid2">' + field('E-mail', input('email', '', 'email', 'required maxlength="120"')) + field('Jméno', input('name', '', 'text', 'maxlength="80"')) + field('Co dělá', input('skill', '', 'text', 'maxlength="80" placeholder="např. Fotograf, DJ"')) + '</div><div class="q">Role</div><div class="chips">' + roles.slice(0, 3).map(function (r, ix) { return '<label class="chip pick c-' + r[2] + '"><input type="radio" name="role" value="' + r[0] + '"' + (ix === 1 ? ' checked' : '') + '><span>' + icon(r[3], 16) + r[1] + '</span></label>'; }).join('') + '</div><div><button class="btn primary" type="submit">' + icon('mail', 16) + 'Pozvat</button></div></form>';
    roles.forEach(function (r) {
      var list = profs.filter(function (x) { return x.role === r[0]; }); if (!list.length) return;
      html += '<section><h2 class="sh c-' + r[2] + '"><span class="ic">' + icon(r[3], 16) + '</span><span>' + r[1] + '</span><b class="num">' + list.length + '</b></h2><div class="pgrid">' + list.map(function (x) {
        var l = load(x.id), me = x.id === st.me.id;
        return '<div class="card pcard c-' + r[2] + '"><div class="row nowrap">' + face(x, 'big', r[2]) + '<div class="grow"><b class="pname">' + esc(x.name || x.email) + (me ? ' <span class="tag l">ty</span>' : '') + '</b><div class="small mute">' + esc(x.skill || 'bez popisu') + '</div><div class="small mute sel">' + esc(x.email) + '</div></div></div>' +
          (r[0] === 'crew' || r[0] === 'partner' ? '<div class="row"><span class="pstat"><b>' + l[0] + '</b> potvrzených plesů</span><span class="pstat"><b>' + l[1] + '</b> čeká na odpověď</span></div>' : '') +
          '<div class="rolepick" role="group" aria-label="Role">' + roles.map(function (q) { return '<button type="button" class="c-' + q[2] + (x.role === q[0] ? ' on' : '') + '" data-act="setRole" data-id="' + esc(x.id) + '" data-v="' + q[0] + '"' + (me ? ' disabled' : '') + ' aria-pressed="' + (x.role === q[0]) + '">' + icon(q[3], 14) + '<span>' + q[1] + '</span></button>'; }).join('') + '</div></div>';
      }).join('') + '</div></section>';
    });
    if (waiting.length) html += '<section>' + sh('mail', 'Pozvánky čekající na první přihlášení') + '<div class="stack tight">' + waiting.map(function (x) { var r = roles.filter(function (q) { return q[0] === x.role; })[0] || roles[3]; return '<div class="card row between wrap"><span class="row nowrap"><i class="av c-' + r[2] + '">' + esc(U.ini(x.name || x.email)) + '</i><span class="sel">' + esc(x.email) + '</span></span><span class="stage c-' + r[2] + '">' + r[1] + '</span></div>'; }).join('') + '</div></section>';
    return html;
  }
  function settingsOps() {
    var s = st.settings;
    var is = s.issuer || {}, ib = C.iban(is.account);
    return '<form class="card stack" data-form="issuer">' + ct('coin', 'Dodavatel a platby', 'ok') + '<p class="small mute">Tyhle údaje se propisují do smlouvy a do QR plateb. Číslo účtu vidí třída až u platby.</p><div class="grid2">' + field('Název nebo jméno dodavatele', input('name', is.name || '', 'text', 'maxlength="120" required')) + field('IČO', input('ico', is.ico || '', 'text', 'maxlength="12" inputmode="numeric"')) + field('Sídlo', input('address', is.address || '', 'text', 'maxlength="160"')) + field('Číslo účtu', input('account', is.account || '', 'text', 'maxlength="40" placeholder="123456789/0100"'), ib ? 'IBAN: ' + ib : 'Ve tvaru 123456789/0100, nebo IBAN.') + field('E-mail na faktury', input('mail', is.mail || '', 'email', 'maxlength="120"')) + field('Telefon', input('phone', is.phone || '', 'tel', 'maxlength="30"')) + '</div><div><button class="btn primary" type="submit">Uložit</button></div></form>' +
      '<form class="card stack" data-form="settings">' + ct('cal', 'Hlídač termínů', 'l') + '<p class="small mute">Podle těchto čísel portál hlídá obsazenost večerů, drží termíny poptávkám a počítá termín dodání.</p><div class="grid2">' + field('Štábů na jeden večer', input('capacity', s.capacity, 'number', 'min="1" max="5" required')) + field('Jak dlouho držíme termín (dní)', input('hold_days', s.hold_days, 'number', 'min="1" max="30" required')) + field('Nejdřív za kolik dní bereme ples', input('lead_days', s.lead_days, 'number', 'min="0" max="120" required')) + field('Dodání výstupů po plese (dní)', input('delivery_days', s.delivery_days, 'number', 'min="1" max="90" required')) + '</div><div><button class="btn primary" type="submit">Uložit</button></div></form>' +
      '<div class="card stack">' + ct('users', 'Lidé a pozvánky', 'v') + '<p class="small mute">Koho pustit do portálu a s jakou rolí nastavíš na stránce Lidé.</p><div><a class="btn sm" href="#/lide">' + icon('users', 16) + 'Otevřít Lidi</a></div></div>';
  }
  function settingsData() {
    var au = st.extra.audit || [];
    return '<div class="card stack">' + ct('box', 'Záloha dat', 'ok') + '<p class="small mute">Stáhne všechna data portálu do jednoho souboru. Ulož si ho mimo tento počítač, třeba na disk se zálohami. Vedle toho se každá změna zapisuje do historie níže a z aplikace nejde nic nenávratně smazat.</p><div class="row"><button class="btn sm" type="button" data-act="backup">Stáhnout zálohu</button>' + (S.mode === 'demo' ? '<button class="btn sm ghost" type="button" data-act="demoReset">Vrátit zkušební data do původního stavu</button>' : '') + '</div></div>' +
      '<section>' + sh('list', 'Historie změn') + '<div class="card"><div class="scroll"><table class="tbl"><thead><tr><th>Kdy</th><th>Co</th><th>Akce</th><th>Záznam</th></tr></thead><tbody>' + (au.length ? au.map(function (a) { var n = a.new || a.old || {}; return '<tr><td>' + esc(U.time(a.at)) + '</td><td>' + esc(a.tbl) + '</td><td>' + esc({ INSERT: 'nový', UPDATE: 'změna', DELETE: 'smazání' }[a.op] || a.op) + '</td><td>' + esc(String(n.title || n.label || n.body || n.name || n.email || n.stage || a.row_id || '').slice(0, 60)) + '</td></tr>'; }).join('') : '<tr><td colspan="4">Zatím nic.</td></tr>') + '</tbody></table></div></div></section>';
  }
  function strength(pw) { var n = 0; if (pw.length >= 10) n++; if (pw.length >= 14) n++; if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) n++; if (/\d/.test(pw)) n++; if (/[^A-Za-z0-9]/.test(pw)) n++; return Math.min(4, n); }
  function viewProfile() {
    var p = st.profile, guest = st.role === 'class' || st.me.anon, tab = guest ? 'aplikace' : (route().id || 'ucet'), has2 = (st.factors || []).some(function (f) { return f.status === 'verified'; });
    var tabs = guest ? [['aplikace', 'Aplikace', 'home']] : [['ucet', 'Účet', 'user'], ['zabezpeceni', 'Zabezpečení', 'key'], ['aplikace', 'Aplikace', 'home']];
    if (st.role === 'admin') tabs.splice(2, 0, ['provoz', 'Provoz', 'cal'], ['data', 'Záloha a historie', 'box']);
    if (!guest) tabs.push(['kos', 'Koš', 'x']);
    if (!tabs.some(function (t) { return t[0] === tab; })) tab = tabs[0][0];
    var roleName = { admin: 'Produkce', crew: 'Štáb', partner: 'Partner', class: 'Třída' }[st.role];
    var html = '<div class="card hero is-ok acct"><div class="glow" aria-hidden="true"></div>' + face(p, 'huge', roleC()) + '<div class="grow"><span class="stage big c-' + roleC() + '">' + roleName + '</span><h1>' + esc(p.name || (myMember((st.events[0] || {}).id) || {}).label || 'Můj účet') + '</h1><p class="mute sel">' + esc(st.me.email || 'vstup kódem třídy') + '</p></div>' + (guest ? '' : '<div class="secstat">' + ring((has2 ? .5 : 0) + (st.hasPw ? .25 : 0) + (p.avatar ? .1 : 0) + (p.phone ? .15 : 0), has2 ? 'ok' : 'w', has2 ? 'Silné' : 'Základní', 'zabezpečení') + '</div>') + '</div>' +
      '<nav class="tabs" aria-label="Části nastavení">' + tabs.map(function (t) { return '<a class="' + (t[0] === tab ? 'on' : '') + '" href="#/profil/' + t[0] + '">' + icon(t[2], 16) + t[1] + '</a>'; }).join('') + '</nav>';
    if (tab === 'ucet') {
      html += '<div class="card stack">' + ct('cam', 'Profilová fotka', 'v') + '<div class="row">' + face(p, 'big', roleC()) + '<label class="btn sm filebtn">' + icon('plus', 16) + (p.avatar ? 'Změnit fotku' : 'Nahrát fotku') + '<input type="file" accept="image/*" data-in="avatar"></label>' + (p.avatar ? '<button class="btn sm ghost" type="button" data-act="avatarDel">Odebrat</button>' : '') + '</div><p class="small mute">Fotka se zmenší na malý čtverec a uloží k tvému účtu. Uvidí ji lidé, se kterými na plesech pracuješ.</p></div>' +
        '<form class="card stack" data-form="profile">' + ct('user', 'Údaje', 'l') + '<div class="grid2">' + field('Jméno a příjmení', input('name', p.name, 'text', 'maxlength="80" autocomplete="name" required')) + field('Telefon', input('phone', p.phone, 'tel', 'maxlength="40" autocomplete="tel"')) + field('Co dělám', input('skill', p.skill, 'text', 'maxlength="80" placeholder="např. Fotograf, DJ"')) + field('E-mail', input('email_ro', st.me.email || '', 'email', 'disabled'), 'E-mail slouží k přihlášení. Změnu ti udělá produkce.') + '</div><div><button class="btn primary" type="submit">Uložit údaje</button></div></form>';
    } else if (tab === 'provoz') { html += settingsOps();
    } else if (tab === 'data') { html += settingsData();
    } else if (tab === 'kos') { html += settingsTrash();
    } else if (tab === 'zabezpeceni') {
      var en = st.enroll;
      html += '<form class="card stack" data-form="password">' + ct('key', 'Heslo', 'l') + '<p class="small mute">Bez hesla se přihlašuješ odkazem z e-mailu. S heslem to jde rychleji a funguje to i v aplikaci na ploše iPhonu.</p><div class="grid2">' + field('Nové heslo', input('pw', '', 'password', 'autocomplete="new-password" minlength="10" maxlength="72" required data-in="pwMeter"'), 'Aspoň 10 znaků. Nejlíp věta nebo heslo ze správce hesel.') + field('Nové heslo znovu', input('pw2', '', 'password', 'autocomplete="new-password" minlength="10" maxlength="72" required')) + '</div><div class="meter" id="pwmeter"><i></i><i></i><i></i><i></i><span class="small mute">síla hesla</span></div><div><button class="btn primary" type="submit">Uložit heslo</button></div></form>' +
        '<div class="card stack">' + '<div class="row between">' + ct('bolt', 'Dvoufázové ověření', has2 ? 'ok' : 'w') + '<span class="stage c-' + (has2 ? 'ok' : 'w') + '">' + (has2 ? 'Zapnuto' : 'Vypnuto') + '</span></div><p class="small mute">Při přihlášení navíc opíšeš kód z ověřovací aplikace (Google Authenticator, 1Password, Apple Hesla). I kdyby ti někdo ukradl heslo nebo e-mail, bez telefonu se dovnitř nedostane. Hlídá to přímo databáze.</p>' +
        (has2 ? '<div><button class="btn sm" type="button" data-act="mfaOff">Vypnout dvoufázové ověření</button></div>'
          : en ? '<div class="enroll">' + (en.qr ? '<img class="qr" src="' + esc(en.qr) + '" alt="QR kód pro ověřovací aplikaci">' : '') + '<div class="stack grow"><p class="small">1. Naskenuj QR kód v ověřovací aplikaci, nebo zadej tajný klíč ručně:</p><div class="code sel">' + esc(en.secret) + '</div><form class="stack" data-form="mfaOn"><p class="small">2. Opiš šestimístný kód, který aplikace ukáže:</p>' + field('Kód z aplikace', input('code', '', 'text', 'inputmode="numeric" autocomplete="one-time-code" maxlength="6" required')) + '<div class="row"><button class="btn primary" type="submit">Zapnout</button><button class="btn ghost" type="button" data-act="mfaCancel">Zrušit</button></div></form></div></div>'
          : '<div><button class="btn primary" type="button" data-act="mfaStart">' + icon('bolt', 16) + 'Zapnout dvoufázové ověření</button></div>') + '</div>' +
        '<div class="card stack">' + ct('out', 'Přihlášená zařízení', 'p') + '<p class="small mute">Ztratil se ti telefon nebo ses přihlásil na cizím počítači? Odhlas se jedním tlačítkem všude najednou.</p><div class="row"><button class="btn sm" type="button" data-act="logout">' + icon('out', 16) + 'Odhlásit toto zařízení</button><button class="btn sm ghost" type="button" data-act="logoutAll">Odhlásit všechna zařízení</button></div></div>';
    } else {
      html += '<div class="card stack install">' + ct('home', 'Aplikace na ploše', 'v') + '<p class="small">Portál si můžeš nainstalovat jako aplikaci na iPhone, Mac i Windows. Otevírá se pak ve vlastním okně bez adresního řádku, má ikonu na ploše a spustí se rychleji.</p><div class="row"><button class="btn primary" type="button" data-install>' + icon('plus', 16) + 'Nainstalovat aplikaci</button><span class="stage c-ok insdone">Nainstalováno</span></div></div>' +
        '<div class="card stack">' + ct('back', 'Krok zpět', 'w') + '<p class="small">Když něco odklikneš omylem, vrať to zkratkou <b>⌘Z</b> (na Windows Ctrl+Z) nebo tlačítkem. Pamatuje si posledních 30 akcí od otevření aplikace. V textovém poli vrací zkratka překlepy.</p><div><button class="btn sm" type="button" data-act="undo">' + icon('back', 16) + 'Vrátit poslední akci</button></div></div>' +
        '<div class="card stack">' + ct('search', 'Rychlé hledání', 'l') + '<p class="small">Zkratkou <b>⌘K</b> najdeš odkudkoli ples, úkol, člověka nebo stránku.</p></div>' +
        '<div class="card stack"><div class="small mute">Verze aplikace ' + esc(window.PVERSION || '?') + '. Novou verzi ti portál sám nabídne pruhem s tlačítkem Aktualizovat.</div><div><button class="btn sm" type="button" data-act="logout">' + icon('out', 16) + 'Odhlásit</button></div></div>';
    }
    return html;
  }

  // =====================================================================
  // Vykreslení
  // =====================================================================
  function shell(inner, page) {
    var nav = NAV[st.role], badge = openTasks(st.role === 'admin' ? 'admin' : st.role === 'class' ? 'class' : st.role).length;
    var mk = function (n) { var on = page === n[0] || (page === 'z' && n[0] === 'zakazky'); return '<a class="' + (on ? 'on' : '') + '" href="#/' + n[0] + '"' + (on ? ' aria-current="page"' : '') + '>' + icon(n[2], 22) + '<span>' + n[1] + '</span>' + (n[0] === 'prehled' && badge ? '<b class="badge">' + badge + '</b>' : '') + '</a>'; };
    var links = nav.map(mk).join(''), sideLinks = nav.filter(function (n) { return n[0] !== 'profil'; }).map(mk).join('');
    return '<div class="shell"><aside class="side"><a class="logo" href="#/prehled">pop<i>!</i>tchy</a><button class="searchbtn" type="button" data-act="search">' + icon('search', 18) + '<span>Hledat</span><kbd>⌘K</kbd></button><a class="searchbtn bellbtn' + (page === 'oznameni' ? ' on' : '') + '" href="#/oznameni">' + icon('bell', 18) + '<span>Oznámení</span>' + (unread() ? '<b class="badge">' + unread() + '</b>' : '') + '</a><nav aria-label="Hlavní menu">' + sideLinks + '</nav><a class="who' + (page === 'profil' ? ' on' : '') + '" href="#/profil" aria-label="Můj účet">' + face(st.profile, '', roleC()) + '<div class="grow small"><b>' + esc(st.profile.name || st.me.email || 'Host') + '</b><div class="mute">' + ({ admin: 'Produkce', crew: 'Štáb', partner: 'Partner', class: 'Třída' }[st.role]) + (S.mode === 'demo' ? ' · ukázka' : '') + '</div><div class="ver">Nastavení · v' + esc(window.PVERSION || '?') + '</div></div>' + icon('cog', 16) + '</a></aside><a class="bellfab" href="#/oznameni" aria-label="Oznámení">' + icon('bell', 20) + (unread() ? '<b class="badge">' + unread() + '</b>' : '') + '</a><main class="main" id="main">' + inner + '</main><nav class="bottom" aria-label="Hlavní menu">' + links.replace('<span>Můj seznam</span>', '<span>Seznam</span>') + '<button type="button" data-act="search">' + icon('search', 22) + '<span>Hledat</span></button></nav></div>';
  }
  // čísla při příchodu na stránku doběhnou od nuly
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countUp(scope) {
    if (calm) return;
    Array.prototype.forEach.call(scope.querySelectorAll('[data-count]'), function (el) {
      var to = +el.getAttribute('data-count'), suf = el.getAttribute('data-suffix') || '', t0 = null, fmt = function (v) { return suf === 'kc' ? U.kc(v) : Math.round(v) + suf; };
      if (!to) return;
      function step(ts) { if (t0 === null) t0 = ts; var k = Math.min(1, (ts - t0) / 900), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(to * e); if (k < 1 && document.body.contains(el)) requestAnimationFrame(step); else el.textContent = fmt(to); }
      requestAnimationFrame(step);
    });
  }
  // ---------- Zpět a drobečková cesta ----------
  var hops = 0;
  function crumbs(page, id, tab) {
    var out = [['prehled', st.role === 'class' ? 'Náš ples' : 'Přehled']], e = ev(id);
    if (page === 'zakazky' || page === 'z') out.push(['zakazky', st.role === 'admin' ? 'Zakázky' : 'Plesy']);
    if (page === 'z' && e) { out.push(['z/' + e.id, e.title]); var t = tabsFor(e.id).filter(function (x) { return x[0] === tab; })[0]; if (t && tab !== 'prehled') out.push(['z/' + e.id + '/' + tab, t[1]]); }
    if (page === 'kalendar') out.push(['kalendar', 'Kalendář']);
    if (page === 'seznam') out.push(['seznam', 'Můj seznam']);
    if (page === 'oznameni') out.push(['oznameni', 'Oznámení']);
    if (page === 'finance') out.push(['finance', 'Finance']);
    if (page === 'lide') out.push(['lide', 'Lidé']);
    if (page === 'profil') { out.push(['profil', 'Nastavení']); var names = { zabezpeceni: 'Zabezpečení', aplikace: 'Aplikace', provoz: 'Provoz', data: 'Záloha a historie', kos: 'Koš' }; if (names[id]) out.push(['profil/' + id, names[id]]); }
    if (st.role === 'class' && page === 'prehled' && tab && tab !== 'prehled' && e) { var t2 = tabsFor(e.id).filter(function (x) { return x[0] === tab; })[0]; if (t2) out.push(['prehled/' + e.id + '/' + tab, t2[1]]); }
    return out;
  }
  function topbar(page, id, tab) {
    var c = crumbs(page, id, tab); if (c.length < 2) return '';
    return '<div class="topbar"><button class="backbtn" type="button" data-act="back" data-to="' + esc(c[c.length - 2][0]) + '">' + icon('back', 18) + '<span>Zpět</span></button><nav class="crumbs" aria-label="Kde jsem">' + c.map(function (x, i) { return i === c.length - 1 ? '<b aria-current="page">' + esc(x[1]) + '</b>' : '<a href="#/' + esc(x[0]) + '">' + esc(x[1]) + '</a>'; }).join('<i>/</i>') + '</nav></div>';
  }
  var needs = {}, changes = 0, lastAudit = 0;
  function need(key, fn) { if (st.extra[key] !== undefined || needs[key]) return; needs[key] = true; fn().then(function (v) { st.extra[key] = v; }).catch(function () { st.extra[key] = null; }).finally(function () { delete needs[key]; render(); }); }
  function render() {
    if (!st.loaded) { root.innerHTML = '<div class="splash"><span class="logo">pop<i>!</i>tchy</span></div>'; return; }
    var keepY = window.scrollY, r = route(), html;
    if (st.role === 'out') { root.innerHTML = viewAuth(); return; }
    if (st.role === 'mfa') { root.innerHTML = viewMfa(); return; }
    if (st.role === 'none') { root.innerHTML = viewNone(); return; }
    var page = r.page, id = r.id, tab = r.tab;
    if (st.role === 'class') { if (page !== 'profil' && page !== 'seznam' && page !== 'oznameni') { page = 'prehled'; id = (st.events[0] || {}).id; } }
    if (st.role === 'admin') { need('profiles', function () { return S.select('profiles', {}); }); need('blocks', function () { return S.select('blocks', {}); }); }
    var eid = page === 'z' ? id : st.role === 'class' ? id : null;
    if (eid && ev(eid)) {
      need('people:' + eid, function () { return S.rpc('event_people', { ev: eid }); });
      if (tab === 'zpravy' && kind(eid) !== 'student') { var c = kind(eid) === 'admin' ? (chan[eid] || 'class') : myAud(eid); need('msgs:' + eid + ':' + c, function () { return S.select('messages', { eq: { event_id: eid, channel: c }, order: 'created_at.asc' }); }); }
    }
    if (page === 'lide' && st.role === 'admin') need('invites', function () { return S.select('invites', {}); });
    if (page === 'nastaveni') { location.replace('#/profil/provoz'); return; }
    if (st.role === 'admin' && page === 'prehled' && lastAudit !== changes) { lastAudit = changes; delete st.extra.audit; }
    if (st.role === 'admin' && (page === 'prehled' || (page === 'profil' && id === 'data'))) need('audit', function () { return S.select('audit', { order: 'id.desc', limit: 60 }); });
    if (page === 'z') html = viewEvent(id, tab);
    else if (page === 'zakazky' && st.role !== 'class') html = viewList();
    else if (page === 'kalendar' && st.role !== 'class') html = viewCalendar();
    else if (page === 'lide' && st.role === 'admin') html = viewPeople();
    else if (page === 'profil') html = viewProfile();
    else if (page === 'seznam') html = viewTodos();
    else if (page === 'oznameni') html = viewNotifs();
    else if (page === 'finance' && st.role === 'admin') html = viewFinance();
    else html = viewHome();
    var same = root.getAttribute('data-route') === location.hash;
    root.innerHTML = shell(topbar(page, id, tab) + html, page); root.setAttribute('data-route', location.hash);
    window.scrollTo(0, same ? keepY : 0);
    var mainEl = document.getElementById('main'); if (mainEl && !same) { mainEl.classList.add('enter'); countUp(mainEl); }
    var chat = document.getElementById('chat'); if (chat) chat.scrollTop = chat.scrollHeight;
  }

  // =====================================================================
  // Akce
  // =====================================================================
  function formData(f) { var o = {}; Array.prototype.forEach.call(f.elements, function (el) { if (!el.name) return; if (el.type === 'checkbox') { (o[el.name] = o[el.name] || []); if (el.checked) o[el.name].push(el.value); } else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; } else o[el.name] = el.value.trim(); }); return o; }
  function keepInq(f) { var d = formData(f); ['title', 'school', 'venue', 'date', 'name', 'mail', 'phone', 'note'].forEach(function (k) { if (d[k] != null) inq[k] = d[k]; }); inq.students = Math.min(500, Math.max(1, parseInt(d.students, 10) || 1)); inq.guests = Math.min(5000, Math.max(0, parseInt(d.guests, 10) || 0)); }
  function toggle(arr, v) { var i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); }
  async function afterLogin() { st.extra = {}; await loadAll(); location.hash = '#/prehled'; render(); }
  // Posun fáze: uloží změnu, doplní úkoly, platby a výstupy nové fáze a odškrtne to, co je tím splněné.
  async function advance(e, patch) {
    var n = await S.update('events', { id: e.id }, patch);
    await C.sync(n, st.priv[e.id], st.settings);
    await C.settle(n, await S.select('tasks', { eq: { event_id: e.id } }), 'automaticky');
    return n;
  }
  var ACT = {
    authTab: function (el) { st.auth = el.getAttribute('data-id'); render(); },
    codeBack: function () { st.codeFor = null; render(); },
    demoLogin: function (el) { run(async function () { await S.demoLogin(el.getAttribute('data-id')); await afterLogin(); }); },
    logout: function () { run(async function () { await S.logout(); st.extra = {}; st.codeFor = null; st.auth = 'mail'; await loadAll(); location.hash = ''; render(); }); },
    inqBase: function (el) { keepInq(el.form); inq.base = el.getAttribute('data-id'); render(); },
    inqAddon: function (el) { keepInq(el.form); toggle(inq.addons, el.getAttribute('data-id')); render(); },
    inqPartner: function (el) { keepInq(el.form); toggle(inq.partners, el.getAttribute('data-id')); render(); },
    inqNew: function () { inq.sent = null; render(); },
    filter: function (el) { filter = el.getAttribute('data-id'); render(); },
    listView: function (el) { listView = el.getAttribute('data-id'); render(); },
    search: function () { openCmd(); },
    undo: function () { undo(); },
    trashEvent: function (el) { var id = el.getAttribute('data-id'), e = ev(id); if (!e) return; run(async function () { await S.update('events', { id: id }, { deleted_at: new Date().toISOString() }); await reload(); go('zakazky'); }, 'Zakázka ' + e.title + ' je v koši. Najdeš ji v Nastavení → Koš.'); },
    restoreEvent: function (el) { var id = el.getAttribute('data-id'); run(async function () { await S.update('events', { id: id }, { deleted_at: null }); await reload(); }, 'Zakázka je zpátky.'); },
    todoRestore: function (el) { var id = el.getAttribute('data-id'); run(async function () { await S.update('todos', { id: id }, { deleted_at: null }); await reload(); }, 'Položka je zpátky v seznamu.'); },
    notifAll: function () { seenSet(seenGet().concat(notifs().map(function (n) { return n.id; }))); render(); },
    notifOpen: function (el) { var a = seenGet(); if (a.indexOf(el.getAttribute('data-id')) < 0) { a.push(el.getAttribute('data-id')); seenSet(a); } go(el.getAttribute('data-to')); },
    costDel: function (el) { var id = el.getAttribute('data-id'); run(async function () { await S.update('costs', { id: id }, { deleted_at: new Date().toISOString() }); st.costs = st.costs.filter(function (c) { return c.id !== id; }); render(); }, 'Náklad odstraněn.'); },
    starPick: function (el) { starSel[el.getAttribute('data-id')] = +el.getAttribute('data-v'); var f = el.closest('form'), keep = f ? formData(f) : null; render(); if (keep) { var nf = document.querySelector('form[data-form="review"]'); if (nf) { nf.elements.body.value = keep.body || ''; nf.elements.author.value = keep.author || ''; nf.elements.publish.checked = !!(keep.publish && keep.publish.length); } } },
    payout: function (el) { var m = st.members.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (!m) return; var rc = el.getBoundingClientRect(); run(async function () { Object.assign(m, await S.update('members', { id: m.id }, { paid_at: m.paid_at ? null : U.today() })); render(); if (m.paid_at) boom(rc.left + rc.width / 2, rc.top); }, m.paid_at ? 'Vyplacení vráceno.' : 'Označeno jako vyplacené.'); },
    payoutAll: function (el) { var id = el.getAttribute('data-id'), list = st.members.filter(function (m) { var e = ev(m.event_id); return m.user_id === id && e && !m.paid_at && m.fee > 0 && m.status !== 'declined' && (e.stage === 'done' || e.stage === 'closed' || (e.date && e.date < U.today())); }); if (!list.length) return; run(async function () { for (var i = 0; i < list.length; i++) Object.assign(list[i], await S.update('members', { id: list[i].id }, { paid_at: U.today() })); render(); boom(window.innerWidth / 2, 260, true); }, 'Vše vyplaceno.'); },
    docDel: function (el) { var id = el.getAttribute('data-id'); run(async function () { await S.update('docs', { id: id }, { deleted_at: new Date().toISOString() }); st.docs = st.docs.filter(function (d) { return d.id !== id; }); render(); }, 'Dokument odebrán.'); },
    qr: function (el) { var id = el.getAttribute('data-id'); qrOpen = qrOpen === id ? null : id; render(); },
    copy: function (el) { var v = el.getAttribute('data-v') || ''; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(function () { toast('Zkopírováno: ' + v); }, function () { toast('Kopírování se nepovedlo, označ text ručně.', true); }); else toast('Označ text a zkopíruj ho ručně.', true); },
    offerReply: function (el) { var id = el.getAttribute('data-id'), p = st.priv[id]; if (!p) return; var rc = el.getBoundingClientRect(); run(async function () { p.deal = await S.rpc('offer_reply', { ev: id, p_accept: true, p_note: '' }); render(); boom(rc.left + rc.width / 2, rc.top, true); }, 'Nabídka schválena. Teď smlouva.'); },
    todoFilter: function (el) { todoFilter = el.getAttribute('data-id'); todoEdit = null; render(); },
    todoKind: function (el) { todoKind = el.getAttribute('data-id'); render(); },
    todoPrioNew: function (el) { todoPrio = +el.getAttribute('data-id'); render(); },
    todoEdit: function (el) { todoEdit = el.getAttribute('data-id') || null; render(); },
    todoDone: function (el) { var t = st.todos.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (!t) return; var rc = el.getBoundingClientRect(); run(async function () { Object.assign(t, await S.update('todos', { id: t.id }, { done: !t.done })); render(); if (t.done) boom(rc.left + rc.width / 2, rc.top + rc.height / 2); }); },
    todoPrio: function (el) { var t = st.todos.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (!t) return; run(async function () { Object.assign(t, await S.update('todos', { id: t.id }, { prio: (t.prio + 1) % 3 })); render(); }); },
    todoDel: function (el) { var id = el.getAttribute('data-id'); run(async function () { await S.update('todos', { id: id }, { deleted_at: new Date().toISOString() }); var gone = st.todos.filter(function (x) { return x.id === id; })[0]; if (gone) { gone.deleted_at = new Date().toISOString(); st.todoTrash.unshift(gone); } st.todos = st.todos.filter(function (x) { return x.id !== id; }); render(); }, 'Odstraněno. Najdeš to v Nastavení → Koš.'); },
    todoMove: function (el) { var id = el.getAttribute('data-id'), open = st.todos.filter(function (t) { return !t.done; }), i = open.map(function (t) { return t.id; }).indexOf(id); if (i <= 0) return; todoPlace(id, open[i - 1].id, true); },
    back: function (el) { if (hops > 0) { hops -= 2; history.back(); } else go(el.getAttribute('data-to') || 'prehled'); },
    pwToggle: function () { st.pwLogin = !st.pwLogin; render(); },
    avatarDel: function () { run(async function () { st.profile = await S.update('profiles', { id: st.me.id }, { avatar: '' }); render(); }, 'Fotka odebrána.'); },
    mfaStart: function () { run(async function () { st.enroll = await S.mfaEnroll(); render(); }); },
    mfaCancel: function () { st.enroll = null; render(); },
    mfaOff: function () { run(async function () { var f = (st.factors || []).filter(function (x) { return x.status === 'verified'; }); for (var i = 0; i < f.length; i++) await S.mfaRemove(f[i].id); st.factors = await S.factors(); render(); }, 'Dvoufázové ověření je vypnuté.'); },
    logoutAll: function () { run(async function () { await S.logoutAll(); st.extra = {}; await loadAll(); location.hash = ''; render(); }, 'Odhlášeno na všech zařízeních.'); },
    setRole: function (el) { run(async function () { await S.update('profiles', { id: el.getAttribute('data-id') }, { role: el.getAttribute('data-v') }); st.extra.profiles = await S.select('profiles', {}); render(); }, 'Role změněna.'); },
    toHot: function () { var x = document.getElementById('hot'); if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    calGo: function (el) { calDay = el.getAttribute('data-id'); calM = calDay.slice(0, 7); go('kalendar'); },
    task: function (el) { var t = st.tasks.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (!t) return; var rc = el.getBoundingClientRect(), bx = rc.left + rc.width / 2, by = rc.top + rc.height / 2; run(async function () { var r = await S.update('tasks', { id: t.id }, { done: !t.done, done_by: !t.done ? (st.profile.name || (myMember(t.event_id) || {}).label || 'já') : '' }); Object.assign(t, r); render(); if (r.done) boom(bx, by); }); },
    answer: function (el) { run(async function () { await S.update('members', { id: el.getAttribute('data-id') }, { status: el.getAttribute('data-v') }); await reload(); }, el.getAttribute('data-v') === 'accepted' ? 'Potvrzeno, díky!' : 'Odmítnuto, produkce o tom ví.'); },
    editEvent: function (el) { st.editing = el.getAttribute('data-id') || null; render(); },
    newEvent: function () { run(async function () { var e = await S.insert('events', { code: 'P-' + Math.random().toString(36).slice(2, 6).toUpperCase() + '-' + Date.now().toString(36).slice(-4).toUpperCase(), title: 'Nová třída', school: '', venue: '', date: null, students: 0, guests: 0, hold_until: null, stage: 'inquiry', details: { sluzby: { base: 'both', addons: [], partners: [] } } }); await S.insert('event_private', { event_id: e.id, contact: {}, price: {}, note: '', source: 'ručně' }); await C.sync(e, null, st.settings); st.editing = e.id; await loadAll(); go('z/' + e.id); }, 'Zakázka založena, doplň údaje.'); },
    stage: function (el) {
      var e = ev(el.getAttribute('data-id')), to = el.getAttribute('data-v'); if (!e) return;
      run(async function () {
        if (C.FIRM.indexOf(to) >= 0 && C.FIRM.indexOf(e.stage) < 0) {
          if (!e.date) throw Object.assign(new Error('Nejdřív doplň termín plesu.'), { friendly: true });
          var d = dayState(e.date, e.id);
          if (d.full) throw Object.assign(new Error('Hlídač termínů: ' + U.date(e.date, true) + ' je už plný' + (d.blocked ? ' (den je zablokovaný).' : ' (' + d.firm.map(function (x) { return x.title; }).join(', ') + ').') + ' Změň termín, nebo zvyš kapacitu v Nastavení.'), { friendly: true });
        }
        var patch = { stage: to };
        if (to === 'offer') patch.hold_until = U.addDays(U.today(), st.settings.hold_days);
        if (C.FIRM.indexOf(to) >= 0 || to === 'lost') patch.hold_until = null;
        await advance(e, patch);
        await reload();
        if (to !== 'lost' && C.stageIx(to) > C.stageIx(e.stage)) boom(window.innerWidth / 2, 220, true);
      }, to === 'lost' ? 'Zakázka zrušena.' : 'Posunuto: ' + C.stage(to).label + '. Úkoly se doplnily samy.');
    },
    codes: function (el) { var id = el.getAttribute('data-id'); run(async function () { st.extra['codes:' + id] = await S.rpc('make_codes', { ev: id }); var t = st.tasks.filter(function (x) { return x.event_id === id && x.auto_key === 'a-codes' && !x.done; })[0]; if (t) Object.assign(t, await S.update('tasks', { id: t.id }, { done: true, done_by: st.profile.name || 'produkce' })); render(); }, 'Kódy vytvořeny. Pošli je třídě.'); },
    chan: function (el) { chan[el.getAttribute('data-id')] = el.getAttribute('data-v'); render(); },
    dstat: function (el) { run(async function () {
      var d = await S.update('deliveries', { id: el.getAttribute('data-id') }, { status: el.getAttribute('data-v') }), e = ev(d.event_id);
      var all = await S.select('deliveries', { eq: { event_id: d.event_id } });
      if (e && e.stage === 'done' && all.length && all.every(function (x) { return x.status === 'published'; })) { await advance(e, { stage: 'closed' }); toast('Všechno zveřejněno, zakázka je uzavřená.'); }
      await reload(); }, 'Uloženo.'); },
    pay: function (el) { var p = st.payments.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (!p) return; run(async function () {
      await S.update('payments', { id: p.id }, { paid_at: p.paid_at ? null : U.today() }); var e = ev(p.event_id);
      if (!p.paid_at && p.auto_key === 'deposit' && e && e.stage === 'signed') await advance(e, { stage: 'deposit' });
      if (!p.paid_at && p.auto_key === 'rest') { var t = st.tasks.filter(function (x) { return x.event_id === p.event_id && x.auto_key === 'c-rest' && !x.done; })[0]; if (t) await S.update('tasks', { id: t.id }, { done: true, done_by: 'automaticky' }); }
      await reload(); }, 'Uloženo.'); },
    calMove: function (el) { var d = new Date(+calM.slice(0, 4), +calM.slice(5, 7) - 1 + (+el.getAttribute('data-v')), 1); calM = U.iso(d).slice(0, 7); render(); },
    calDay: function (el) { calDay = el.getAttribute('data-id'); render(); },
    block: function (el) { var day = el.getAttribute('data-id'), row = (st.extra.blocks || []).filter(function (b) { return b.day === day; })[0], has = !!row && row.active !== false; run(async function () { if (row) await S.update('blocks', { day: day }, { active: !has }); else await S.insert('blocks', { day: day, note: '', active: true }); st.extra.blocks = await S.select('blocks', {}); render(); }, has ? 'Den odblokován.' : 'Den zablokován.'); },
    backup: function () { run(async function () { var out = { app: 'pop!tchy portál', at: new Date().toISOString() }, tables = ['settings', 'profiles', 'invites', 'events', 'event_private', 'members', 'tasks', 'messages', 'deliveries', 'payments', 'blocks', 'audit']; for (var i = 0; i < tables.length; i++) out[tables[i]] = await S.select(tables[i], {}); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' })); a.download = 'popitchy-zaloha-' + U.today() + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }, 'Záloha stažena.'); },
    demoReset: function () { S.demoReset(); st.extra = {}; run(reload, 'Zkušební data jsou zpět.'); }
  };
  var FORM = {
    sendCode: function (f) { var email = formData(f).email.toLowerCase(); run(async function () { await S.sendCode(email); st.codeFor = email; render(); }, S.mode === 'demo' ? 'Zkušební režim: zadej libovolných 6 číslic.' : 'E-mail je na cestě.'); },
    verify: function (f) { run(async function () { await S.verify(st.codeFor, formData(f).token.replace(/\D/g, '')); st.codeFor = null; await afterLogin(); }); },
    join: function (f) { var d = formData(f); run(async function () { await S.anon(); await S.rpc('join_class', { p_code: d.code, p_name: d.name }); await afterLogin(); }, 'Vítej v portálu třídy.'); },
    inquiry: function (f) {
      keepInq(f); var d = formData(f);
      run(async function () {
        var details = { sluzby: { base: inq.base, addons: inq.addons.slice(), partners: inq.partners.slice() } };
        inq.sent = await S.rpc('submit_inquiry', { p: { title: inq.title, school: inq.school, venue: inq.venue, date: inq.date || null, students: inq.students, guests: inq.guests, name: inq.name, mail: inq.mail, phone: inq.phone, note: inq.note, web: d.web || '', details: details, price: C.price(inq.students, details) } });
        ['title', 'school', 'venue', 'date', 'note'].forEach(function (k) { inq[k] = ''; }); inq.state = null; render();
      });
    },
    saveEvent: function (f) { var d = formData(f), id = f.getAttribute('data-id'), e = ev(id); run(async function () {
      if (d.date && d.date !== e.date && C.FIRM.indexOf(e.stage) >= 0 && dayState(d.date, id).full) throw Object.assign(new Error('Hlídač termínů: ' + U.date(d.date, true) + ' je už plný.'), { friendly: true });
      await S.update('events', { id: id }, { title: d.title, school: d.school, venue: d.venue, date: d.date || null, students: Math.max(0, parseInt(d.students, 10) || 0), guests: Math.max(0, parseInt(d.guests, 10) || 0), hold_until: d.hold_until || null });
      await S.update('event_private', { event_id: id }, { note: d.note }); st.editing = null; await reload(); }, 'Uloženo.'); },
    brief: function (f) { var d = formData(f), id = f.getAttribute('data-id'), g = f.getAttribute('data-g'), e = ev(id); run(async function () {
      var fresh = (await S.select('events', { eq: { id: id } }))[0] || e, details = Object.assign({}, fresh.details || {}); details[g] = d;
      var n = await S.update('events', { id: id }, { details: details }); Object.assign(e, n); render(); }, 'Uloženo. Štáb i produkce to vidí hned.'); },
    addTask: function (f) { var d = formData(f); run(async function () { await S.insert('tasks', { event_id: f.getAttribute('data-id'), audience: d.audience, title: d.title, due: d.due || null, sort: 999 }); await reload(); }, 'Úkol přidán.'); },
    assign: function (f) { var d = formData(f), p = (st.extra.profiles || []).filter(function (x) { return x.id === d.user; })[0]; if (!p) return; run(async function () { await S.insert('members', { event_id: f.getAttribute('data-id'), user_id: p.id, kind: p.role === 'partner' ? 'partner' : 'crew', label: p.name || p.email, job: d.job || p.skill || '', status: 'offered', fee: Math.max(0, parseInt(d.fee, 10) || 0) }); delete st.extra['people:' + f.getAttribute('data-id')]; await reload(); }, 'Nabídka odeslána. Uvidí ji ve svém portálu.'); },
    msg: function (f) { var d = formData(f), id = f.getAttribute('data-id'), c = f.getAttribute('data-c'); if (!d.body) return; run(async function () { await S.insert('messages', { event_id: id, channel: c, author_name: (st.profile.name || (myMember(id) || {}).label || 'Host') + (st.role === 'admin' ? ' (pop!tchy)' : ''), body: d.body }); st.extra['msgs:' + id + ':' + c] = await S.select('messages', { eq: { event_id: id, channel: c }, order: 'created_at.asc' }); render(); }); },
    deliver: function (f) { var d = formData(f); if (d.url && !U.safeUrl(d.url)) { toast('Odkaz musí začínat https://', true); return; } run(async function () { var patch = { url: d.url, note: d.note, submitted_by: st.profile.name || 'štáb' }; if (st.role === 'admin') { var cur = st.deliveries.filter(function (x) { return x.id === f.getAttribute('data-id'); })[0]; if (cur && cur.status === 'waiting' && d.url) patch.status = 'submitted'; } await S.update('deliveries', { id: f.getAttribute('data-id') }, patch); await reload(); }, st.role === 'admin' ? 'Uloženo.' : 'Odevzdáno. Produkce to zkontroluje.'); },
    invite: function (f) { var d = formData(f); run(async function () { await S.insert('invites', { email: d.email.toLowerCase(), role: d.role, name: d.name, skill: d.skill }); st.extra.invites = await S.select('invites', {}); st.extra.profiles = await S.select('profiles', {}); render(); }, 'Pozvánka uložena. Dej mu vědět, ať se přihlásí tímto e-mailem.'); },
    settings: function (f) { var d = formData(f); run(async function () { st.settings = await S.update('settings', { id: 1 }, { capacity: +d.capacity, hold_days: +d.hold_days, lead_days: +d.lead_days, delivery_days: +d.delivery_days }); render(); }, 'Uloženo.'); },
    review: function (f) { var id = f.getAttribute('data-id'), d = formData(f), mine = st.reviews.filter(function (r) { return r.event_id === id && r.user_id === st.me.id; })[0], stars = starSel[id] || (mine ? mine.stars : 0);
      if (!stars) { toast('Nejdřív klikni na hvězdičky.', true); return; }
      run(async function () { var row = { stars: stars, body: d.body || '', author: d.author || '', publish: !!(d.publish && d.publish.length) };
        if (mine) Object.assign(mine, await S.update('reviews', { id: mine.id }, row)); else st.reviews.push(await S.insert('reviews', Object.assign({ event_id: id }, row)));
        render(); boom(window.innerWidth / 2, 260, stars >= 4); }, 'Díky za hodnocení!'); },
    docAdd: function (f) { var id = f.getAttribute('data-id'), d = formData(f); if (!U.safeUrl(d.url)) { toast('Odkaz musí začínat https://', true); return; } run(async function () { st.docs.push(await S.insert('docs', { event_id: id, title: d.title, url: d.url, audience: d.audience || 'class', note: d.note || '' })); render(); }, 'Dokument přidán.'); },
    costAdd: function (f) { var d = formData(f); if (!d.label || d.amount === '') return; run(async function () { st.costs.push(await S.insert('costs', { label: d.label, amount: Math.round(+d.amount) || 0, kind: d.kind || 'other', event_id: d.event_id || null })); render(); }, 'Náklad zapsán.'); },
    offerSend: function (f) {
      var id = f.getAttribute('data-id'), e = ev(id), p = st.priv[id], d = formData(f); if (!e || !p) return;
      run(async function () {
        if (!e.date) throw Object.assign(new Error('Nejdřív doplň termín plesu.'), { friendly: true });
        if (!e.students) throw Object.assign(new Error('Nejdřív doplň počet maturantů, ať sedí cena.'), { friendly: true });
        var price = C.price(e.students, e.details), valid = U.addDays(U.today(), st.settings.hold_days);
        var offer = { sent_at: new Date().toISOString(), valid_until: valid, lines: price.lines.map(function (l) { return { label: l.label, sum: l.sum }; }), total: price.total, deposit: price.deposit, rest: price.rest, students: e.students, note: (d.note || '').slice(0, 1500) };
        await S.update('event_private', { event_id: id }, { deal: { offer: offer, contract: { text: C.contract(e, p, st.settings, offer), made_at: offer.sent_at } } });
        if (e.stage === 'inquiry') await advance(e, { stage: 'offer', hold_until: valid }); else await S.update('events', { id: id }, { hold_until: valid });
        await reload();
      }, 'Nabídka odeslána. Výbor ji uvidí v portálu.');
    },
    offerReject: function (f) { var id = f.getAttribute('data-id'), p = st.priv[id], d = formData(f); if (!p || !d.note) return; run(async function () { p.deal = await S.rpc('offer_reply', { ev: id, p_accept: false, p_note: d.note }); render(); }, 'Připomínka odeslána. Ozveme se s novou verzí.'); },
    contractSign: function (f) { var id = f.getAttribute('data-id'), d = formData(f); run(async function () { await S.rpc('sign_contract', { ev: id, p_name: d.name }); await reload(); boom(window.innerWidth / 2, 240, true); }, 'Smlouva je podepsaná. Termín je váš.'); },
    issuer: function (f) { var d = formData(f); run(async function () {
      if (d.account && !C.iban(d.account)) throw Object.assign(new Error('Číslo účtu nevypadá správně. Zadej ho jako 123456789/0100 nebo jako IBAN.'), { friendly: true });
      st.settings = await S.update('settings', { id: 1 }, { issuer: { name: d.name, ico: d.ico, address: d.address, account: d.account, mail: d.mail, phone: d.phone } }); render(); }, 'Uloženo. Propíše se do nových smluv a plateb.'); },
    todoAdd: function (f) { var title = formData(f).title; if (!title) return; run(async function () { var min = st.todos.reduce(function (m, t) { return Math.min(m, t.sort); }, 0); var n = await S.insert('todos', { title: title, kind: todoKind, prio: todoPrio, sort: min - 1 }); st.todos.unshift(n); render(); var i = document.querySelector('form[data-form="todoAdd"] input'); if (i) i.focus(); }); },
    todoSave: function (f) { var d = formData(f), id = f.getAttribute('data-id'), t = st.todos.filter(function (x) { return x.id === id; })[0]; if (!t || !d.title) return; run(async function () { Object.assign(t, await S.update('todos', { id: id }, { title: d.title, note: d.note || '', due: d.due || null, kind: d.kind || t.kind })); todoEdit = null; render(); }, 'Uloženo.'); },
    profile: function (f) { var d = formData(f); run(async function () { st.profile = await S.update('profiles', { id: st.me.id }, { name: d.name, phone: d.phone, skill: d.skill }); render(); }, 'Uloženo.'); },
    pwLogin: function (f) { var d = formData(f); run(async function () { await S.loginPassword(d.email.toLowerCase(), f.elements.password.value); st.pwLogin = false; await afterLogin(); }); },
    mfaLogin: function (f) { var code = formData(f).code.replace(/\D/g, ''); run(async function () { var fa = (st.factors || []).filter(function (x) { return x.status === 'verified'; })[0]; await S.mfaVerify(fa.id, code); await afterLogin(); }, 'Ověřeno.'); },
    password: function (f) { var a = f.elements.pw.value, b = f.elements.pw2.value; if (a !== b) { toast('Hesla se neshodují.', true); return; } if (strength(a) < 2) { toast('Heslo je příliš slabé. Použij aspoň 10 znaků, nejlíp i číslici nebo velké písmeno.', true); return; } run(async function () { await S.setPassword(a); st.hasPw = true; f.reset(); render(); }, 'Heslo je uložené. Příště se můžeš přihlásit heslem.'); },
    mfaOn: function (f) { var code = formData(f).code.replace(/\D/g, ''); run(async function () { await S.mfaVerify(st.enroll.id, code); st.enroll = null; st.factors = await S.factors(); render(); boom(window.innerWidth / 2, 240, true); }, 'Dvoufázové ověření je zapnuté.'); }
  };
  document.addEventListener('click', function (e) { var el = e.target.closest('[data-act]'); if (!el || el.disabled) return; var fn = ACT[el.getAttribute('data-act')]; if (fn) { e.preventDefault(); fn(el); } });
  document.addEventListener('submit', function (e) { var f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault(); var fn = FORM[f.getAttribute('data-form')]; if (fn) fn(f); });
  document.addEventListener('change', function (e) {
    var el = e.target.closest('[data-in]'); if (!el) return; var k = el.getAttribute('data-in');
    if (k === 'role') run(async function () { await S.update('profiles', { id: el.getAttribute('data-id') }, { role: el.value }); st.extra.profiles = await S.select('profiles', {}); render(); }, 'Role změněna.');
    if (k === 'inqDate') { keepInq(el.form); inq.state = null; if (!inq.date) { render(); return; } S.rpc('availability', { p_from: inq.date, p_to: inq.date }).then(function (r) { inq.state = r && r[0] ? r[0].state : null; }).catch(function () { inq.state = null; }).finally(function () { if (st.role === 'out' && st.auth === 'inq' && !document.querySelector('form[data-form="inquiry"] :focus')) render(); else if (st.role === 'out' && st.auth === 'inq') { keepInq(document.querySelector('form[data-form="inquiry"]')); render(); } }); }
    if (k === 'inqNum') { keepInq(el.form); render(); }
    if (k === 'avatar' && el.files && el.files[0]) {
      var file = el.files[0]; if (!/^image\//.test(file.type) || file.size > 12e6) { toast('Vyber prosím obrázek do 12 MB.', true); return; }
      var rd = new FileReader(); rd.onload = function () { var img = new Image(); img.onload = function () {
        var c = document.createElement('canvas'), n = 192, m = Math.min(img.width, img.height); c.width = c.height = n;
        c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, n, n);
        var data = c.toDataURL('image/jpeg', 0.82);
        run(async function () { st.profile = await S.update('profiles', { id: st.me.id }, { avatar: data }); render(); }, 'Fotka uložena.');
      }; img.onerror = function () { toast('Obrázek se nepodařilo načíst.', true); }; img.src = rd.result; }; rd.readAsDataURL(file);
    }
  });
  // rychlé hledání (⌘K): plesy, úkoly, lidé a stránky na jednom místě
  var cmd = document.createElement('div'); cmd.id = 'cmd'; cmd.hidden = true;
  cmd.innerHTML = '<div class="cmdbox" role="dialog" aria-label="Rychlé hledání"><div class="cmdin">' + icon('search', 20) + '<input type="search" placeholder="Hledej ples, úkol, člověka nebo stránku…" aria-label="Hledat" autocomplete="off"><kbd>Esc</kbd></div><div class="cmdres" role="listbox"></div></div>';
  document.body.appendChild(cmd);
  var cmdIn = cmd.querySelector('input'), cmdRes = cmd.querySelector('.cmdres'), cmdIx = 0, cmdList = [];
  function norm(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function cmdItems() {
    var out = [];
    (NAV[st.role] || []).forEach(function (n) { out.push({ t: n[1], s: 'Stránka', i: n[2], c: 'n', h: n[0] }); });
    st.todos.filter(function (t) { return !t.done; }).forEach(function (t) { out.push({ t: t.title, s: 'Můj seznam · ' + (TK[t.kind] || TK.task)[0], i: 'check', c: 'l', h: 'seznam' }); });
    out.push({ t: 'Můj účet', s: 'Profil, fotka, heslo, dvoufázové ověření', i: 'user', c: 'l', h: 'profil', k: 'ucet heslo zabezpeceni 2fa' });
    st.events.forEach(function (e) { out.push({ t: e.title, s: (e.school || '') + ' · ' + U.date(e.date, true) + ' · ' + C.stage(e.stage).short, i: 'cal', c: stageC(e.stage), h: st.role === 'class' ? 'prehled' : 'z/' + e.id, k: e.venue + ' ' + e.code }); });
    st.tasks.filter(function (t) { return !t.done && ev(t.event_id); }).forEach(function (t) { var e = ev(t.event_id); out.push({ t: t.title, s: 'Úkol · ' + e.title + (t.due ? ' · ' + U.date(t.due) : ''), i: 'check', c: AUDC[t.audience], h: (st.role === 'class' ? 'prehled/' : 'z/') + e.id + '/ukoly' }); });
    if (st.role === 'admin') (st.extra.profiles || []).filter(function (x) { return x.email; }).forEach(function (x) { out.push({ t: x.name || x.email, s: 'Člověk · ' + (x.skill || x.email), i: 'user', c: 'v', h: 'lide', k: x.email }); });
    return out;
  }
  function cmdDraw() {
    var q = norm(cmdIn.value.trim()), all = cmdItems();
    cmdList = (q ? all.filter(function (x) { return norm(x.t + ' ' + x.s + ' ' + (x.k || '')).indexOf(q) >= 0; }) : all).slice(0, 8);
    if (cmdIx >= cmdList.length) cmdIx = 0;
    cmdRes.innerHTML = cmdList.length ? cmdList.map(function (x, i) { return '<a class="c-' + x.c + (i === cmdIx ? ' on' : '') + '" href="#/' + esc(x.h) + '" data-cmd="' + i + '" role="option" aria-selected="' + (i === cmdIx) + '"><span class="ic">' + icon(x.i, 16) + '</span><span class="grow"><b>' + esc(x.t) + '</b><span class="small mute">' + esc(x.s) + '</span></span></a>'; }).join('') : '<p class="mute">Nic takového tu není.</p>';
  }
  function openCmd() { if (st.role === 'out' || st.role === 'none') return; cmd.hidden = false; cmdIn.value = ''; cmdIx = 0; cmdDraw(); setTimeout(function () { cmdIn.focus(); }, 30); }
  function closeCmd() { cmd.hidden = true; }
  cmdIn.addEventListener('input', function () { cmdIx = 0; cmdDraw(); });
  cmd.addEventListener('click', function (e) { if (e.target === cmd || e.target.closest('[data-cmd]')) closeCmd(); });
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); undo(); return; }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (cmd.hidden) openCmd(); else closeCmd(); return; }
    if (cmd.hidden) return;
    if (e.key === 'Escape') closeCmd();
    else if (e.key === 'ArrowDown') { e.preventDefault(); cmdIx = Math.min(cmdList.length - 1, cmdIx + 1); cmdDraw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); cmdIx = Math.max(0, cmdIx - 1); cmdDraw(); }
    else if (e.key === 'Enter' && cmdList[cmdIx]) { e.preventDefault(); location.hash = '#/' + cmdList[cmdIx].h; closeCmd(); }
  });
  // světlo, které na kartě sleduje kurzor
  if (window.matchMedia && window.matchMedia('(hover: hover)').matches) {
    var lightRaf = 0, lightEv = null;
    document.addEventListener('pointermove', function (e) { lightEv = e; if (lightRaf) return; lightRaf = requestAnimationFrame(function () { lightRaf = 0; var c = lightEv.target.closest && lightEv.target.closest('.card,.kpi,.kcard'); if (!c) return; var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (lightEv.clientX - r.left) + 'px'); c.style.setProperty('--my', (lightEv.clientY - r.top) + 'px'); }); }, { passive: true });
  }
  document.addEventListener('input', function (e) { if (e.target.getAttribute && e.target.getAttribute('data-in') === 'pwMeter') { var m = document.getElementById('pwmeter'); if (m) m.setAttribute('data-n', strength(e.target.value)); } });
  // můj seznam: změna pořadí přetažením za úchyt (myší i prstem); pořadí se ukládá jako číslo mezi sousedy
  function todoPlace(id, refId, before) {
    var t = st.todos.filter(function (x) { return x.id === id; })[0], sorted = st.todos.filter(function (x) { return x.id !== id; }).sort(function (a, b) { return a.sort - b.sort; });
    var ix = sorted.map(function (x) { return x.id; }).indexOf(refId); if (!t || ix < 0) return;
    var prev = before ? sorted[ix - 1] : sorted[ix], next = before ? sorted[ix] : sorted[ix + 1];
    var val = prev && next ? (prev.sort + next.sort) / 2 : prev ? prev.sort + 1 : next ? next.sort - 1 : 0;
    run(async function () { Object.assign(t, await S.update('todos', { id: id }, { sort: val })); st.todos.sort(function (a, b) { return a.sort - b.sort; }); render(); });
  }
  var drag = null;
  document.addEventListener('pointerdown', function (e) {
    var g = e.target.closest && e.target.closest('[data-grip]'); if (!g) return;
    var row = g.closest('[data-todo]'); if (!row) return; e.preventDefault();
    drag = { id: row.getAttribute('data-todo'), row: row, ref: null, before: true }; row.classList.add('dragging'); try { g.setPointerCapture(e.pointerId); } catch (x) { /* starší prohlížeč */ }
  });
  document.addEventListener('pointermove', function (e) {
    if (!drag) return; e.preventDefault();
    var rows = Array.prototype.slice.call(document.querySelectorAll('#todolist [data-todo]')); rows.forEach(function (r) { r.classList.remove('drop-before', 'drop-after'); });
    for (var i = 0; i < rows.length; i++) { var r = rows[i].getBoundingClientRect(); if (e.clientY >= r.top && e.clientY <= r.bottom && rows[i] !== drag.row) { drag.before = e.clientY < r.top + r.height / 2; drag.ref = rows[i].getAttribute('data-todo'); rows[i].classList.add(drag.before ? 'drop-before' : 'drop-after'); return; } }
    drag.ref = null;
  }, { passive: false });
  function dragEnd() { if (!drag) return; var d = drag; drag = null; d.row.classList.remove('dragging'); document.querySelectorAll('.drop-before,.drop-after').forEach(function (r) { r.classList.remove('drop-before', 'drop-after'); }); if (d.ref) todoPlace(d.id, d.ref, d.before); }
  document.addEventListener('pointerup', dragEnd); document.addEventListener('pointercancel', dragEnd);
  window.addEventListener('hashchange', function () { hops++; todoEdit = null; st.editing = null; st.enroll = null; closeCmd(); render(); });
  // průběžné obnovení: při návratu do aplikace a každou minutu, pokud zrovna nic nepíšeš
  function typing() { var a = document.activeElement; return a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName); }
  async function refresh() { if (st.busy || typing() || st.role === 'out' || document.hidden) return; try { var keep = st.extra; await loadAll(); st.extra = {}; Object.keys(keep).forEach(function (k) { if (k.indexOf('codes:') === 0) st.extra[k] = keep[k]; }); render(); } catch (e) { /* zkusíme příště */ } }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
  setInterval(refresh, 60000);

  render();
  // zkušební režim: adresa s ?ukazka=admin rovnou otevře portál dané role (pro předvedení)
  var want = S.mode === 'demo' && /^\?ukazka=([a-z]+)$/.exec(location.search);
  (want ? S.demoLogin(want[1]) : S.fromLink().then(function (ok) { if (ok) toast('Přihlášeno.'); })).then(loadAll).then(render).catch(function (e) { st.loaded = true; st.role = 'out'; render(); toast(e && e.friendly ? e.message : 'Nepodařilo se načíst data.', true); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { /* bez offline režimu to běží dál */ });
  window.PApp = { state: st, reload: reload };
})();
