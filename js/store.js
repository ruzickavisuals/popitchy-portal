/* Popitchy portál – datová vrstva.
   Dva režimy se stejným rozhraním:
   - cloud: Supabase (REST + přihlášení), pravidla přístupu hlídá databáze
   - demo: data jen v tomto zařízení, slouží k vyzkoušení bez serveru */
(function () {
  'use strict';
  var CFG = window.POPITCHY_CONFIG || {};
  // adresa s ?ukazka=… vždy otevře zkušební režim (ukázka bez ostrých dat)
  var CLOUD = !!(CFG.supabaseUrl && CFG.supabaseKey) && !/^\?ukazka=[a-z]+$/.test(location.search);
  var U = window.PU;

  function fail(msg) { var e = new Error(msg); e.friendly = true; return e; }

  // =====================================================================
  // CLOUD
  // =====================================================================
  var SKEY = 'popitchy-portal-session';
  var session = null;
  try { session = JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { session = null; }
  function saveSession(s) {
    session = s;
    try { if (s) localStorage.setItem(SKEY, JSON.stringify(s)); else localStorage.removeItem(SKEY); } catch (e) { /* soukromé okno */ }
  }
  function keep(data) {
    if (!data || !data.access_token) throw fail('Přihlášení se nepovedlo.');
    saveSession({ access: data.access_token, refresh: data.refresh_token, exp: Date.now() + (data.expires_in || 3600) * 1000, user: { id: data.user.id, email: data.user.email || '', anon: !!data.user.is_anonymous } });
    return session;
  }
  function message(body, status) {
    var m = body && (body.message || body.msg || body.error_description || body.error) || '';
    if (/rate limit|too many/i.test(m) || status === 429) return 'Příliš mnoho pokusů za sebou. Zkus to za chvíli.';
    if (/invalid login credentials/i.test(m)) return 'E-mail nebo heslo nesedí.';
    if (/invalid totp|mfa.*(invalid|failed)|challenge/i.test(m)) return 'Kód z aplikace nesedí. Zkus aktuální.';
    if (/password.*(weak|short|at least|should)/i.test(m)) return 'Heslo je příliš slabé. Použij aspoň 10 znaků.';
    if (/same.*password|different from the old/i.test(m)) return 'Nové heslo musí být jiné než to staré.';
    if (/expired|invalid.*(token|otp)/i.test(m)) return 'Kód nesedí nebo už vypršel. Nech si poslat nový.';
    if (/anonymous sign-ins are disabled/i.test(m)) return 'Vstup kódem třídy ještě není v databázi zapnutý.';
    if (/row-level security|permission denied/i.test(m)) return 'Na tohle nemáš oprávnění.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Nejde se připojit. Zkontroluj internet.';
    return m || 'Něco se nepovedlo. Zkus to prosím znovu.';
  }
  async function http(path, opt, auth) {
    var headers = { apikey: CFG.supabaseKey, 'Content-Type': 'application/json' };
    if (auth !== false) headers.Authorization = 'Bearer ' + (session ? session.access : CFG.supabaseKey);
    if (opt.prefer) headers.Prefer = opt.prefer;
    var res;
    try { res = await fetch(CFG.supabaseUrl + path, { method: opt.method || 'GET', headers: headers, body: opt.body == null ? undefined : JSON.stringify(opt.body) }); }
    catch (e) { throw fail('Nejde se připojit. Zkontroluj internet.'); }
    var text = await res.text(), body = null;
    try { body = text ? JSON.parse(text) : null; } catch (e) { body = null; }
    if (!res.ok) { var err = fail(message(body, res.status)); err.status = res.status; throw err; }
    return body;
  }
  var refreshing = null;
  async function fresh() {
    if (!session || session.exp - Date.now() > 60000) return;
    if (!refreshing) {
      refreshing = http('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: session.refresh } }, false)
        .then(keep).catch(function (e) { if (e.status === 400 || e.status === 401) saveSession(null); throw e; })
        .finally(function () { refreshing = null; });
    }
    await refreshing;
  }
  async function api(path, opt) {
    await fresh();
    try { return await http(path, opt || {}); }
    catch (e) {
      if (e.status === 401 && session) { session.exp = 0; await fresh(); return http(path, opt || {}); }
      throw e;
    }
  }
  function query(q) {
    var parts = ['select=*'];
    Object.keys(q.eq || {}).forEach(function (k) { parts.push(k + '=eq.' + encodeURIComponent(q.eq[k])); });
    Object.keys(q.in || {}).forEach(function (k) { parts.push(k + '=in.(' + q.in[k].map(function (v) { return '"' + String(v).replace(/"/g, '') + '"'; }).join(',') + ')'); });
    if (q.order) parts.push('order=' + q.order);
    if (q.limit) parts.push('limit=' + q.limit);
    return parts.join('&');
  }
  var cloud = {
    mode: 'cloud',
    me: function () { return session ? session.user : null; },
    sendCode: function (email) { return http('/auth/v1/otp?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { method: 'POST', body: { email: email, create_user: true } }, false); },
    // Návrat z odkazu v e-mailu: Supabase vrátí přihlášení v části adresy za křížkem. Převezmeme ho a adresu hned vyčistíme.
    fromLink: async function () {
      var h = location.hash.replace(/^#/, ''); if (h.indexOf('access_token=') < 0 && h.indexOf('error_description=') < 0) return false;
      var q = new URLSearchParams(h); history.replaceState(null, '', location.pathname);
      if (q.get('error_description')) throw fail('Odkaz už neplatí. Nech si poslat nový.');
      var token = q.get('access_token'), user;
      var res = await fetch(CFG.supabaseUrl + '/auth/v1/user', { headers: { apikey: CFG.supabaseKey, Authorization: 'Bearer ' + token } });
      if (!res.ok) throw fail('Odkaz už neplatí. Nech si poslat nový.');
      user = await res.json();
      keep({ access_token: token, refresh_token: q.get('refresh_token'), expires_in: +q.get('expires_in') || 3600, user: user });
      return true;
    },
    verify: async function (email, token) { return keep(await http('/auth/v1/verify', { method: 'POST', body: { type: 'email', email: email, token: token } }, false)); },
    loginPassword: async function (email, password) { return keep(await http('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: email, password: password } }, false)); },
    setPassword: function (password) { return api('/auth/v1/user', { method: 'PUT', body: { password: password } }); },
    // dvoufázové ověření (kód z aplikace typu Authenticator)
    aal: function () { try { return JSON.parse(atob(session.access.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).aal || 'aal1'; } catch (e) { return 'aal1'; } },
    factors: async function () { var u = await api('/auth/v1/user', {}); return (u.factors || []).filter(function (f) { return f.factor_type === 'totp'; }); },
    mfaEnroll: async function () { var old = await cloud.factors(); for (var i = 0; i < old.length; i++) if (old[i].status !== 'verified') await api('/auth/v1/factors/' + old[i].id, { method: 'DELETE' }); var r = await api('/auth/v1/factors', { method: 'POST', body: { factor_type: 'totp', friendly_name: 'pop!tchy ' + Date.now() } }); return { id: r.id, qr: r.totp.qr_code, secret: r.totp.secret }; },
    mfaVerify: async function (id, code) { var c = await api('/auth/v1/factors/' + id + '/challenge', { method: 'POST', body: {} }); var r = await api('/auth/v1/factors/' + id + '/verify', { method: 'POST', body: { challenge_id: c.id, code: code } }); if (r && r.access_token) keep(r); return true; },
    mfaRemove: function (id) { return api('/auth/v1/factors/' + id, { method: 'DELETE' }); },
    logoutAll: async function () { try { await http('/auth/v1/logout?scope=global', { method: 'POST', body: {} }); } catch (e) { /* odhlásíme aspoň zde */ } saveSession(null); },
    anon: async function () { if (session) return session; return keep(await http('/auth/v1/signup', { method: 'POST', body: { data: {} } }, false)); },
    logout: async function () { try { if (session) await http('/auth/v1/logout', { method: 'POST', body: {} }); } catch (e) { /* odhlásíme aspoň místně */ } saveSession(null); },
    select: function (t, q) { q = q || {}; if (q.in) { var k = Object.keys(q.in)[0]; if (k && !q.in[k].length) return Promise.resolve([]); } return api('/rest/v1/' + t + '?' + query(q), {}); },
    insert: async function (t, row) { var r = await api('/rest/v1/' + t, { method: 'POST', body: row, prefer: 'return=representation' }); return Array.isArray(row) ? r : r[0]; },
    ensure: function (t, rows, conflict) { if (!rows.length) return Promise.resolve(); return api('/rest/v1/' + t + '?on_conflict=' + conflict, { method: 'POST', body: rows, prefer: 'resolution=ignore-duplicates,return=minimal' }); },
    update: async function (t, match, patch) {
      var q = Object.keys(match).map(function (k) { return k + '=eq.' + encodeURIComponent(match[k]); }).join('&');
      var r = await api('/rest/v1/' + t + '?' + q, { method: 'PATCH', body: patch, prefer: 'return=representation' });
      if (!r || !r.length) throw fail('Změna se neuložila. Nejspíš na ni nemáš oprávnění.');
      return r[0];
    },
    rpc: function (name, args) { return api('/rest/v1/rpc/' + name, { method: 'POST', body: args || {} }); }
  };

  // =====================================================================
  // DEMO (jen toto zařízení)
  // =====================================================================
  var DKEY = 'popitchy-portal-demo-v1';
  var db = null;
  function load() {
    if (db) return db;
    try { db = JSON.parse(localStorage.getItem(DKEY) || 'null'); } catch (e) { db = null; }
    if (!db || db.v !== 1) { db = window.PSEED(); persist(); }
    db.todos = db.todos || []; db.costs = db.costs || []; db.reviews = db.reviews || []; db.docs = db.docs || [];
    return db;
  }
  function persist() { try { localStorage.setItem(DKEY, JSON.stringify(db)); } catch (e) { /* bez úložiště běží jen do zavření */ } }
  function meDemo() { var d = load(); return d.me ? d.users[d.me] : null; }
  function isAdmin() { var u = meDemo(); return !!u && d_profile(u.id) && d_profile(u.id).role === 'admin'; }
  function d_profile(id) { return load().profiles.filter(function (p) { return p.id === id; })[0]; }
  function kindOf(ev) { var u = meDemo(); if (!u) return null; var m = load().members.filter(function (x) { return x.event_id === ev && x.user_id === u.id && x.status !== 'declined'; })[0]; return m ? m.kind : null; }
  function canSee(ev, aud) { if (isAdmin()) return true; var k = kindOf(ev); return k === 'committee' || k === 'student' ? aud === 'class' : k === aud; }
  // stejná pravidla, jaká v ostrém režimu hlídá databáze
  function visible(t, r) {
    var u = meDemo(); if (!u) return false;
    if (t === 'todos') return r.user_id === u.id; // soukromé i před produkcí
    if (isAdmin()) return true;
    var k;
    switch (t) {
      case 'profiles': return r.id === u.id;
      case 'settings': return true;
      case 'events': return !r.deleted_at && !!kindOf(r.id);
      case 'event_private': return kindOf(r.event_id) === 'committee';
      case 'members': return r.user_id === u.id;
      case 'tasks': return canSee(r.event_id, r.audience);
      case 'messages': return canSee(r.event_id, r.channel) && kindOf(r.event_id) !== 'student';
      case 'deliveries': k = kindOf(r.event_id); return k === 'crew' || k === 'partner' || (r.status === 'published' && (k === 'committee' || k === 'student'));
      case 'payments': return kindOf(r.event_id) === 'committee';
      case 'todos': return r.user_id === u.id;
      case 'reviews': return r.user_id === u.id;
      case 'docs': k = kindOf(r.event_id); return !r.deleted_at && !!k && (r.audience === 'all' || (r.audience === 'class' && (k === 'committee' || k === 'student')) || (r.audience === 'crew' && (k === 'crew' || k === 'partner')));
      default: return false;
    }
  }
  function log(t, op, oldRow, newRow) { var d = load(); d.audit.unshift({ id: d.audit.length + 1, at: new Date().toISOString(), actor: d.me, tbl: t, row_id: (newRow || oldRow).id || (newRow || oldRow).event_id || '', op: op, old: oldRow || null, new: newRow || null }); if (d.audit.length > 400) d.audit.length = 400; }
  function availabilityDemo(from, to) {
    var d = load(), s = d.settings[0], out = [], firm = ['signed', 'deposit', 'ready', 'done', 'closed'], today = U.today();
    for (var day = from; day <= to; day = U.addDays(day, 1)) {
      var evs = d.events.filter(function (e) { return e.date === day && !e.deleted_at; });
      var nf = evs.filter(function (e) { return firm.indexOf(e.stage) >= 0; }).length;
      var nh = evs.filter(function (e) { return (e.stage === 'inquiry' || e.stage === 'offer') && e.hold_until && e.hold_until >= today; }).length;
      var st = day < U.addDays(today, s.lead_days) ? 'past' : d.blocks.some(function (b) { return b.day === day && b.active !== false; }) || nf >= s.capacity ? 'full' : (nf === s.capacity - 1 && s.capacity > 1) ? 'last' : nf + nh >= s.capacity ? 'talks' : 'free';
      out.push({ day: day, state: st });
    }
    return out;
  }
  function code(prefix) { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', o = ''; for (var i = 0; i < 8; i++) { o += a[Math.floor(Math.random() * 32)]; if (i === 3) o += '-'; } return prefix + '-' + o; }
  var RPC = {
    availability: function (a) { return availabilityDemo(a.p_from, a.p_to); },
    submit_inquiry: function (a) {
      var p = a.p, d = load(), s = d.settings[0];
      if (p.web) return 'OK';
      if (!p.title || !p.name || String(p.name).trim().length < 2) throw fail('Doplň třídu a jméno.');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.mail || '')) throw fail('E-mail nevypadá správně.');
      if (p.date && p.date < U.today()) throw fail('Termín je v minulosti.');
      var st = p.date ? availabilityDemo(p.date, p.date)[0].state : null;
      var ev = { id: U.uid(), code: code('P'), title: p.title, school: p.school || '', venue: p.venue || '', date: p.date || null, guests: +p.guests || 0, students: +p.students || 0, stage: 'inquiry', hold_until: p.date && (st === 'free' || st === 'last') ? U.addDays(U.today(), s.hold_days) : null, details: p.details || {}, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), deleted_at: null };
      d.events.push(ev);
      d.event_private.push({ event_id: ev.id, contact: { name: p.name, mail: p.mail, phone: p.phone || '' }, price: p.price || {}, note: p.note || '', source: 'web' });
      log('events', 'INSERT', null, ev); persist(); return ev.code;
    },
    offer_reply: function (a) {
      var d = load(), e = d.events.filter(function (x) { return x.id === a.ev; })[0], p = d.event_private.filter(function (x) { return x.event_id === a.ev; })[0], o = p && p.deal && p.deal.offer;
      if (kindOf(a.ev) !== 'committee') throw fail('Odpovědět může jen plesový výbor.');
      if (!e || e.stage !== 'offer') throw fail('Na nabídku teď odpovědět nejde.');
      if (!o || !o.sent_at) throw fail('Nabídka ještě nebyla odeslána.');
      if (o.reply === 'accepted') throw fail('Nabídka už je schválená.');
      var old = JSON.parse(JSON.stringify(p)), mm = d.members.filter(function (x) { return x.event_id === a.ev && x.user_id === meDemo().id; })[0];
      o.reply = a.p_accept ? 'accepted' : 'rejected'; o.reply_at = new Date().toISOString(); o.reply_by = mm ? mm.label : ''; o.reply_note = String(a.p_note || '').slice(0, 1000);
      log('event_private', 'UPDATE', old, p); persist(); return p.deal;
    },
    sign_contract: function (a) {
      var d = load(), e = d.events.filter(function (x) { return x.id === a.ev; })[0], p = d.event_private.filter(function (x) { return x.event_id === a.ev; })[0], dl = (p && p.deal) || {}, nm = String(a.p_name || '').trim();
      if (kindOf(a.ev) !== 'committee') throw fail('Podepsat může jen plesový výbor.');
      if (nm.length < 5 || nm.length > 120) throw fail('Napiš celé jméno a příjmení.');
      if (!e || e.stage !== 'offer') throw fail('Smlouvu teď podepsat nejde.');
      if (!dl.offer || dl.offer.reply !== 'accepted') throw fail('Nejdřív schvalte nabídku.');
      if (!dl.contract || !dl.contract.text || dl.contract.signed_at) throw fail('Smlouva není připravená, nebo už je podepsaná.');
      var firm = ['signed', 'deposit', 'ready', 'done', 'closed'];
      if (d.events.filter(function (x) { return x.date === e.date && x.id !== e.id && !x.deleted_at && firm.indexOf(x.stage) >= 0; }).length >= d.settings[0].capacity) throw fail('Termín se mezitím zaplnil. Ozvěte se nám, najdeme řešení.');
      var old = JSON.parse(JSON.stringify(e));
      dl.contract.signed_at = new Date().toISOString(); dl.contract.signed_by = nm; dl.contract.signed_uid = meDemo().id; dl.contract.signed_hash = 'ukázka';
      e.stage = 'signed'; e.hold_until = null; log('events', 'UPDATE', old, e);
      [['deposit', 'Záloha 30 %', dl.offer.deposit, U.addDays(U.today(), 7)], ['rest', 'Doplatek po plese', dl.offer.rest, U.addDays(e.date, 14)]].forEach(function (r) { if (!d.payments.some(function (x) { return x.event_id === e.id && x.auto_key === r[0]; })) d.payments.push({ id: U.uid(), event_id: e.id, auto_key: r[0], label: r[1], amount: r[2], due: r[3], paid_at: null }); });
      persist(); return dl;
    },
    make_codes: function (a) { if (!isAdmin()) throw fail('Jen pro produkci.'); var d = load(), c = { committee: code('V'), student: code('S') }; d.codes = d.codes.filter(function (x) { return x.event_id !== a.ev; }); d.codes.push({ event_id: a.ev, kind: 'committee', code: c.committee }, { event_id: a.ev, kind: 'student', code: c.student }); persist(); return c; },
    join_class: function (a) {
      var d = load(), u = meDemo(), c = d.codes.filter(function (x) { return x.code === String(a.p_code || '').trim().toUpperCase(); })[0];
      if (!a.p_name || a.p_name.trim().length < 2) throw fail('Napiš prosím své jméno.');
      if (!c) throw fail('Kód nesedí. Zkontroluj ho prosím.');
      var m = d.members.filter(function (x) { return x.event_id === c.event_id && x.user_id === u.id; })[0];
      if (m) { m.label = a.p_name.trim(); if (m.kind !== 'committee') m.kind = c.kind; }
      else d.members.push({ id: U.uid(), event_id: c.event_id, user_id: u.id, kind: c.kind, label: a.p_name.trim(), job: '', status: 'active', fee: 0, created_at: new Date().toISOString() });
      persist(); return c.event_id;
    },
    event_people: function (a) { if (!isAdmin() && !kindOf(a.ev)) return []; return load().members.filter(function (m) { return m.event_id === a.ev && (m.kind === 'crew' || m.kind === 'partner') && (m.status === 'accepted' || m.status === 'active'); }).map(function (m) { return { label: m.label, job: m.job, kind: m.kind, status: m.status }; }); }
  };
  var DEFAULTS = {
    events: { school: '', venue: '', date: null, guests: 0, students: 0, hold_until: null, details: {}, deleted_at: null, updated_at: new Date().toISOString() },
    tasks: { done: false, done_by: '', done_at: null, due: null, auto_key: null, sort: 0 },
    deliveries: { url: '', status: 'waiting', note: '', submitted_by: '', auto_key: null },
    payments: { paid_at: null, auto_key: null }, blocks: { note: '', active: true },
    todos: { note: '', kind: 'task', prio: 1, done: false, due: null, sort: 0, deleted_at: null },
    costs: { event_id: null, kind: 'other', paid_on: null, deleted_at: null, paid_by: 'a' },
    reviews: { body: '', author: '', publish: false }, docs: { audience: 'class', note: '', deleted_at: null }
  };
  function wait(v) { return new Promise(function (res) { setTimeout(function () { res(v); }, 60); }); }
  function attempt(fn) { return new Promise(function (res, rej) { setTimeout(function () { try { res(fn()); } catch (e) { rej(e); } }, 60); }); }
  var demo = {
    mode: 'demo',
    me: function () { var u = meDemo(); return u ? { id: u.id, email: u.email, anon: !!u.anon } : null; },
    demoUsers: function () { var d = load(); return Object.keys(d.users).map(function (k) { return d.users[k]; }).filter(function (u) { return !u.anon; }); },
    demoLogin: function (id) { load().me = id; persist(); return wait(true); },
    demoCodes: function () { return load().codes; },
    demoReset: function () { db = window.PSEED(); persist(); },
    // zkušební režim jen napodobuje účty: heslo a druhý faktor se ukládají v tomto zařízení, kód je vždy 123456
    loginPassword: function (email, password) { return attempt(function () { var d = load(), u = Object.keys(d.users).map(function (k) { return d.users[k]; }).filter(function (x) { return x.email === email; })[0]; if (!u || !(d.pw || {})[u.id] || d.pw[u.id] !== password) throw fail('E-mail nebo heslo nesedí.'); d.me = u.id; d.aal2 = false; persist(); return true; }); },
    setPassword: function (password) { return attempt(function () { var d = load(); d.pw = d.pw || {}; d.pw[d.me] = password; persist(); return true; }); },
    aal: function () { var d = load(); return !(d.mfa || {})[d.me] || d.aal2 ? 'aal2' : 'aal1'; },
    factors: function () { return attempt(function () { var d = load(), f = (d.mfa || {})[d.me]; return f ? [{ id: 'demo', status: 'verified' }] : []; }); },
    mfaEnroll: function () { return attempt(function () { return { id: 'demo', qr: '', secret: 'UKAZKA-KOD-JE-123456' }; }); },
    mfaVerify: function (id, code) { return attempt(function () { if (code !== '123456') throw fail('Kód z aplikace nesedí. Zkus aktuální.'); var d = load(); d.mfa = d.mfa || {}; d.mfa[d.me] = true; d.aal2 = true; persist(); return true; }); },
    mfaRemove: function () { return attempt(function () { var d = load(); if (d.mfa) delete d.mfa[d.me]; persist(); return true; }); },
    logoutAll: function () { load().me = null; persist(); return wait(true); },
    fromLink: function () { return Promise.resolve(false); },
    sendCode: function (email) { return attempt(function () { var d = load(), u = Object.keys(d.users).map(function (k) { return d.users[k]; }).filter(function (x) { return x.email === email; })[0]; if (!u) { u = { id: U.uid(), email: email }; d.users[u.id] = u; d.profiles.push({ id: u.id, email: email, name: '', phone: '', role: 'none', skill: '', active: true, created_at: new Date().toISOString() }); persist(); } return true; }); },
    verify: function (email, token) { return attempt(function () { if (!/^\d{6}$/.test(token)) throw fail('Kód nesedí nebo už vypršel. Nech si poslat nový.'); var d = load(), u = Object.keys(d.users).map(function (k) { return d.users[k]; }).filter(function (x) { return x.email === email; })[0]; d.me = u.id; persist(); return true; }); },
    anon: function () { return attempt(function () { var d = load(); if (d.me) return true; var u = { id: U.uid(), email: '', anon: true }; d.users[u.id] = u; d.me = u.id; persist(); return true; }); },
    logout: function () { load().me = null; persist(); return wait(true); },
    select: function (t, q) {
      return attempt(function () {
        q = q || {}; var rows = (load()[t] || []).filter(function (r) { return visible(t, r); });
        Object.keys(q.eq || {}).forEach(function (k) { rows = rows.filter(function (r) { return String(r[k]) === String(q.eq[k]); }); });
        Object.keys(q.in || {}).forEach(function (k) { rows = rows.filter(function (r) { return q.in[k].indexOf(r[k]) >= 0; }); });
        if (q.order) { var p = q.order.split('.'), dir = p[1] === 'desc' ? -1 : 1; rows = rows.slice().sort(function (a, b) { return (a[p[0]] > b[p[0]] ? 1 : a[p[0]] < b[p[0]] ? -1 : 0) * dir; }); }
        if (q.limit) rows = rows.slice(0, q.limit);
        return JSON.parse(JSON.stringify(rows));
      });
    },
    insert: function (t, row) {
      return attempt(function () {
        var d = load(), many = Array.isArray(row), u = meDemo();
        var out = (many ? row : [row]).map(function (r) {
          var n = Object.assign({ id: U.uid(), created_at: new Date().toISOString() }, DEFAULTS[t] || {}, r);
          if (t === 'todos') { n.user_id = u.id; d[t] = d[t] || []; d[t].push(n); return n; }
          if (t === 'reviews') { var rk = kindOf(n.event_id), re = d.events.filter(function (x) { return x.id === n.event_id; })[0]; if ((rk !== 'committee' && rk !== 'student') || !re || (re.stage !== 'done' && re.stage !== 'closed') || d.reviews.some(function (x) { return x.event_id === n.event_id && x.user_id === u.id; })) throw fail('Hodnocení teď uložit nejde.'); n.user_id = u.id; d.reviews.push(n); log(t, 'INSERT', null, n); return n; }
          if (t === 'messages') { if (!isAdmin() && !(canSee(n.event_id, n.channel) && kindOf(n.event_id) !== 'student')) throw fail('Na tohle nemáš oprávnění.'); n.author = u.id; }
          else if (!isAdmin()) throw fail('Na tohle nemáš oprávnění.');
          d[t].push(n); log(t, 'INSERT', null, n); return n;
        });
        persist(); return JSON.parse(JSON.stringify(many ? out : out[0]));
      });
    },
    ensure: function (t, rows) {
      return attempt(function () {
        var d = load();
        rows.forEach(function (r) { if (d[t].some(function (x) { return x.event_id === r.event_id && x.auto_key === r.auto_key; })) return; var n = Object.assign({ id: U.uid(), created_at: new Date().toISOString() }, DEFAULTS[t] || {}, r); d[t].push(n); log(t, 'INSERT', null, n); });
        persist();
      });
    },
    update: function (t, match, patch) {
      return attempt(function () {
        var d = load(), row = d[t].filter(function (r) { return Object.keys(match).every(function (k) { return String(r[k]) === String(match[k]); }); })[0];
        if (t === 'reviews') { if (!row || row.user_id !== meDemo().id) throw fail('Změna se neuložila.'); Object.assign(row, patch); persist(); return JSON.parse(JSON.stringify(row)); }
        if (t === 'todos') { if (!row || row.user_id !== meDemo().id) throw fail('Změna se neuložila.'); Object.assign(row, patch); persist(); return JSON.parse(JSON.stringify(row)); }
        if (!row || !(isAdmin() || visible(t, row))) throw fail('Změna se neuložila. Nejspíš na ni nemáš oprávnění.');
        var before = JSON.parse(JSON.stringify(row)), k = row.event_id ? kindOf(row.event_id) : (t === 'events' ? kindOf(row.id) : null);
        if (!isAdmin()) {
          // stejné hlídání jako triggery v databázi
          var allow = { profiles: ['name', 'phone', 'skill', 'avatar'], events: k === 'committee' ? ['details'] : [], members: ['status'], tasks: k === 'student' ? [] : ['done', 'done_by'], deliveries: k === 'crew' && ['approved', 'published'].indexOf(row.status) < 0 ? ['url', 'note', 'submitted_by'] : [] }[t] || [];
          Object.keys(patch).forEach(function (key) { if (allow.indexOf(key) < 0) delete patch[key]; });
          if (!Object.keys(patch).length) throw fail('Změna se neuložila. Nejspíš na ni nemáš oprávnění.');
          if (t === 'deliveries') patch.status = (patch.url != null ? patch.url : row.url) ? 'submitted' : 'waiting';
          if (t === 'tasks') patch.done_at = patch.done ? new Date().toISOString() : null;
        }
        Object.assign(row, patch);
        if (t === 'events' || t === 'deliveries') row.updated_at = new Date().toISOString();
        log(t, 'UPDATE', before, row); persist(); return JSON.parse(JSON.stringify(row));
      });
    },
    rpc: function (name, args) { return attempt(function () { return JSON.parse(JSON.stringify(RPC[name](args || {}))); }); }
  };

  window.PStore = CLOUD ? cloud : demo;
})();
