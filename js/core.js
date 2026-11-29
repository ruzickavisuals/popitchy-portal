/* Popitchy portál – pomocné funkce, ceník, skupiny údajů zakázky a automatizace (co se má stát v které fázi). */
(function () {
  'use strict';
  var U = window.PU = {
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    uid: function () { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); },
    iso: function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
    today: function () { return U.iso(new Date()); },
    parse: function (s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); },
    addDays: function (s, n) { var d = U.parse(s); d.setDate(d.getDate() + n); return U.iso(d); },
    daysTo: function (s) { return Math.round((U.parse(s) - U.parse(U.today())) / 86400000); },
    date: function (s, long) { if (!s) return 'bez termínu'; var d = U.parse(String(s).slice(0, 10)), wd = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'][d.getDay()]; return long ? wd + ' ' + d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear() : d.getDate() + '. ' + (d.getMonth() + 1) + '.'; },
    time: function (s) { var d = new Date(s); return d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); },
    kc: function (n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Kč'; },
    ini: function (s) { return String(s || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); },
    when: function (s) { if (!s) return ''; var n = U.daysTo(s); return n === 0 ? 'dnes' : n === 1 ? 'zítra' : n === -1 ? 'včera' : n > 1 ? 'za ' + n + (n < 5 ? ' dny' : ' dní') : 'před ' + (-n) + (-n < 5 ? ' dny' : ' dny'); },
    safeUrl: function (s) { return /^https:\/\/[^\s"'<>]+$/i.test(String(s || '')) ? String(s) : ''; }
  };

  var P = window.PCORE = {};
  P.STAGES = [
    { id: 'inquiry', label: 'Nová poptávka', short: 'Poptávka' },
    { id: 'offer', label: 'Nabídka odeslána', short: 'Nabídka' },
    { id: 'signed', label: 'Smlouva podepsána', short: 'Smlouva' },
    { id: 'deposit', label: 'Záloha zaplacena', short: 'Záloha' },
    { id: 'ready', label: 'Připraveno na ples', short: 'Připraveno' },
    { id: 'done', label: 'Po plese, zpracování', short: 'Zpracování' },
    { id: 'closed', label: 'Odevzdáno a uzavřeno', short: 'Uzavřeno' }
  ];
  P.stage = function (id) { return id === 'lost' ? { id: 'lost', label: 'Neuskutečněno', short: 'Zrušeno' } : P.STAGES.filter(function (s) { return s.id === id; })[0] || P.STAGES[0]; };
  P.stageIx = function (id) { for (var i = 0; i < P.STAGES.length; i++) if (P.STAGES[i].id === id) return i; return -1; };
  P.FIRM = ['signed', 'deposit', 'ready', 'done', 'closed'];

  // ceník (shodný s webem)
  P.PRICE = { foto: 490, video: 590, both: 990, min: 45, deposit: 0.3 };
  P.BASES = [['both', 'Foto a video'], ['foto', 'Jen fotky'], ['video', 'Jen video']];
  P.ADDONS = [['expres', 'Expres dodání', 5900, false], ['intro', 'Maturitní cinematic intro', 9900, false], ['tablo', 'Portréty na tablo', 250, true], ['grafika', 'Grafika (plakát, vstupenky)', 4900, false]];
  P.PARTNERS = [['fotokoutek', 'Fotokoutek'], ['dj', 'DJ, zvuk a světla'], ['kapela', 'Kapela'], ['moderator', 'Moderátor'], ['vyzdoba', 'Výzdoba sálu']];
  P.price = function (students, d) {
    d = d || {}; var s = d.sluzby || {}, n = Math.max(+students || 0, 0), billed = Math.max(n, P.PRICE.min), per = P.PRICE[s.base || 'both'] || P.PRICE.both;
    var lines = [{ label: (P.BASES.filter(function (b) { return b[0] === (s.base || 'both'); })[0] || P.BASES[0])[1] + ' · ' + billed + ' × ' + per + ' Kč', sum: billed * per }];
    (s.addons || []).forEach(function (id) { var a = P.ADDONS.filter(function (x) { return x[0] === id; })[0]; if (a) lines.push({ label: a[1], sum: a[3] ? a[2] * n : a[2] }); });
    var total = lines.reduce(function (t, l) { return t + l.sum; }, 0);
    return { lines: lines, total: total, deposit: Math.round(total * P.PRICE.deposit), rest: total - Math.round(total * P.PRICE.deposit), perHead: n ? Math.round(total / n) : 0 };
  };

  // Skupiny údajů zakázky. Stejné skupiny plní poptávka, výbor v portálu i produkce.
  // typ: text | long | time | one (jedna volba) | many (více voleb)
  P.GROUPS = [
    { id: 'sluzby', name: 'Služby', icon: 'box', color: 'l', who: 'admin', fields: [
      { id: 'base', label: 'Balíček', type: 'one', options: P.BASES },
      { id: 'addons', label: 'Doplňky', type: 'many', options: P.ADDONS.map(function (a) { return [a[0], a[1]]; }) },
      { id: 'partners', label: 'Zájem o partnery', type: 'many', options: P.PARTNERS }
    ] },
    { id: 'vecer', name: 'Večer', icon: 'clock', color: 'p', who: 'class', fields: [
      { id: 'doors', label: 'Otevření sálu', type: 'time' },
      { id: 'entry', label: 'Nástup maturantů', type: 'time' },
      { id: 'sash', label: 'Šerpování', type: 'time' },
      { id: 'midnight', label: 'Půlnoční překvapení', type: 'time' },
      { id: 'theme', label: 'Téma plesu', type: 'text', ph: 'např. Velký Gatsby' },
      { id: 'program', label: 'Program večera bod po bodu', type: 'long', ph: '18:30 otevření sálu\n20:00 nástup…' }
    ] },
    { id: 'hudba', name: 'Hudba', icon: 'music', color: 'v', who: 'class', fields: [
      { id: 'entrySong', label: 'Písnička na nástup', type: 'text', ph: 'název a interpret' },
      { id: 'must', label: 'Musí zaznít', type: 'long' },
      { id: 'never', label: 'Tohle ne', type: 'long' }
    ] },
    { id: 'misto', name: 'Místo', icon: 'pin', color: 'w', who: 'class', fields: [
      { id: 'contact', label: 'Kontakt na sál (jméno a telefon)', type: 'text' },
      { id: 'access', label: 'Příjezd, parkování, kdy se dá dovnitř', type: 'long' },
      { id: 'layout', label: 'Rozložení sálu a kde bude nástup', type: 'long' }
    ] },
    { id: 'zabery', name: 'Přání na záběry', icon: 'cam', color: 'ok', who: 'class', fields: [
      { id: 'shots', label: 'Co nesmí chybět', type: 'many', options: [['nastup', 'Nástup každého maturanta'], ['serpy', 'Šerpování zblízka'], ['trida', 'Společná fotka třídy'], ['ucitele', 'Fotky s učiteli'], ['rodice', 'Tanec s rodiči'], ['predtanceni', 'Předtančení celé'], ['pulnoc', 'Půlnoční překvapení'], ['parket', 'Parket a párty']] },
      { id: 'avoid', label: 'Co naopak nechcete', type: 'long' },
      { id: 'note', label: 'Další přání', type: 'long' }
    ] }
  ];
  P.briefPct = function (ev) {
    var need = [['vecer', 'entry'], ['vecer', 'program'], ['hudba', 'entrySong'], ['misto', 'contact'], ['zabery', 'shots']], d = ev.details || {}, ok = 0;
    need.forEach(function (n) { var v = (d[n[0]] || {})[n[1]]; if (Array.isArray(v) ? v.length : v) ok++; });
    return Math.round(ok / need.length * 100);
  };

  // ---------------- automatizace: co vznikne v které fázi ----------------
  // audience: admin (produkce) | class (třída) | crew (štáb) | partner
  P.plan = function (ev, priv, settings) {
    var ix = P.stageIx(ev.stage), d = ev.date, made = (ev.created_at || '').slice(0, 10) || U.today();
    var tasks = [], pays = [], dels = [], n = 0;
    function t(key, aud, title, due) { tasks.push({ event_id: ev.id, auto_key: key, audience: aud, title: title, due: due || null, sort: n++ }); }
    if (ev.stage === 'lost' || ix < 0) return { tasks: [], payments: [], deliveries: [] };
    t('a-offer', 'admin', 'Ověřit termín a poslat nabídku', U.addDays(made, 1));
    if (ix >= 1) {
      t('a-codes', 'admin', 'Vytvořit kódy třídy a poslat je výboru', U.addDays(U.today(), 1));
      t('c-sign', 'class', 'Projít nabídku a podepsat smlouvu', ev.hold_until || U.addDays(made, 7));
      t('a-remind', 'admin', 'Připomenout nabídku, rezervace termínu končí', ev.hold_until ? U.addDays(ev.hold_until, -2) : null);
    }
    if (ix >= 2) {
      var price = P.price(ev.students, ev.details), base = U.today();
      t('a-crew', 'admin', 'Obsadit štáb: 2 fotografové a 2 kameramani', U.addDays(base, 14));
      t('c-deposit', 'class', 'Zaplatit zálohu 30 %', U.addDays(base, 7));
      if (d) {
        t('c-brief', 'class', 'Vyplnit zadání večera (program, místo, přání na záběry)', U.addDays(d, -30));
        t('c-song', 'class', 'Poslat písničku na nástup', U.addDays(d, -30));
        t('c-count', 'class', 'Potvrdit konečný počet maturantů', U.addDays(d, -14));
      }
      if (price.total) {
        pays.push({ event_id: ev.id, auto_key: 'deposit', label: 'Záloha 30 %', amount: price.deposit, due: U.addDays(base, 7), paid_at: null });
        pays.push({ event_id: ev.id, auto_key: 'rest', label: 'Doplatek po plese', amount: price.rest, due: d ? U.addDays(d, 14) : null, paid_at: null });
      }
    }
    if (ix >= 3 && d) {
      t('k-confirm', 'crew', 'Potvrdit účast na plese', U.addDays(d, -21));
      t('p-confirm', 'partner', 'Potvrdit účast a čas příjezdu', U.addDays(d, -21));
      t('a-schedule', 'admin', 'Poslat štábu a partnerům harmonogram', U.addDays(d, -7));
    }
    if (ix >= 4 && d) {
      t('k-brief', 'crew', 'Projít zadání večera a přání na záběry', U.addDays(d, -3));
      t('k-gear', 'crew', 'Nabít baterie, vyčistit karty, zkontrolovat techniku', U.addDays(d, -1));
      t('p-arrive', 'partner', 'Být na místě podle harmonogramu', d);
    }
    if (ix >= 5 && d) {
      var due = U.addDays(d, settings.delivery_days);
      t('k-backup', 'crew', 'Zálohovat materiál na dva disky', U.addDays(d, 1));
      t('k-deliver', 'crew', 'Odevzdat hotové výstupy', U.addDays(due, -2));
      t('a-publish', 'admin', 'Zkontrolovat výstupy a zveřejnit je třídě', due);
      t('c-rest', 'class', 'Zaplatit doplatek', U.addDays(d, 14));
      var s = (ev.details || {}).sluzby || {}, b = s.base || 'both';
      if (b !== 'video') dels.push({ event_id: ev.id, auto_key: 'photo', kind: 'photo', title: 'Fotogalerie', due: due });
      if (b !== 'foto') {
        dels.push({ event_id: ev.id, auto_key: 'video', kind: 'video', title: 'Aftermovie', due: due });
        dels.push({ event_id: ev.id, auto_key: 'reel', kind: 'reel', title: 'Reelsko na sítě', due: due });
        dels.push({ event_id: ev.id, auto_key: 'dance', kind: 'dance', title: 'Video z předtančení', due: due });
      }
    }
    if (ix >= 6) t('a-review', 'admin', 'Požádat třídu o hodnocení', U.addDays(U.today(), 3));
    return { tasks: tasks, payments: pays, deliveries: dels };
  };
  // Doplní chybějící automatické úkoly, platby a výstupy. Spouští produkce; opakované spuštění nic nezdvojí.
  P.sync = async function (ev, priv, settings) {
    var pl = P.plan(ev, priv, settings), S = window.PStore;
    await S.ensure('tasks', pl.tasks, 'event_id,auto_key');
    await S.ensure('payments', pl.payments, 'event_id,auto_key');
    await S.ensure('deliveries', pl.deliveries, 'event_id,auto_key');
  };
  // Úkoly, které jsou dosažením fáze splněné samy.
  P.DONE_BY = { offer: ['a-offer'], signed: ['a-offer', 'c-sign', 'a-remind'], deposit: ['a-offer', 'c-sign', 'a-remind', 'c-deposit'], ready: ['a-offer', 'c-sign', 'a-remind', 'c-deposit'], done: ['a-offer', 'c-sign', 'a-remind', 'c-deposit', 'a-schedule'], closed: ['a-offer', 'c-sign', 'a-remind', 'c-deposit', 'a-schedule', 'a-publish', 'k-deliver'] };
  P.settle = async function (ev, tasks, who) {
    var keys = P.DONE_BY[ev.stage] || [], S = window.PStore;
    for (var i = 0; i < tasks.length; i++) { var t = tasks[i]; if (t.event_id === ev.id && !t.done && keys.indexOf(t.auto_key) >= 0) await S.update('tasks', { id: t.id }, { done: true, done_by: who }); }
  };
  // Další krok pro třídu podle fáze.
  P.nextFor = function (ev) {
    return { inquiry: 'Čekáme na potvrzení termínu. Ozveme se do 24 hodin.', offer: 'Projděte nabídku a potvrďte ji, ať vám termín nepropadne.', signed: 'Zaplaťte zálohu a pusťte se do zadání večera.', deposit: 'Doplňte zadání večera, ať štáb ví, co točit.', ready: 'Všechno je připravené. Uvidíme se na plese!', done: 'Zpracováváme fotky a video.', closed: 'Hotovo. Výstupy najdete v záložce Výstupy.', lost: 'Zakázka je zrušená.' }[ev.stage] || '';
  };

  // ---------------- zkušební data ----------------

  // ---------- nabídka, smlouva, platební údaje ----------
  // Český účet (předčíslí-číslo/banka) nebo rovnou IBAN -> IBAN. Když to nedává smysl, vrací prázdný text.
  P.iban = function (acc) {
    var a = String(acc || '').replace(/\s+/g, '').toUpperCase();
    function mod97(str) { var r = 0; for (var i = 0; i < str.length; i++) r = (r * 10 + (str.charCodeAt(i) - 48)) % 97; return r; }
    if (/^CZ\d{22}$/.test(a)) return mod97(a.slice(4) + '1235' + a.slice(2, 4)) === 1 ? a : '';
    var m = /^(?:(\d{1,6})-)?(\d{2,10})\/(\d{4})$/.exec(a); if (!m) return '';
    var bban = m[3] + ('000000' + (m[1] || '')).slice(-6) + ('0000000000' + m[2]).slice(-10);
    var chk = 98 - mod97(bban + '123500');
    return 'CZ' + (chk < 10 ? '0' : '') + chk + bban;
  };
  // Variabilní symbol zakázky: osm číslic odvozených z jejího čísla, pořád stejných.
  P.vs = function (ev) { var s = String(ev.code || ev.id || ''), h = 5381; for (var i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) % 90000000; return String(10000000 + h); };
  // Text pro QR platbu (český standard SPD), který přečte každá bankovní aplikace.
  P.spd = function (iban, amount, vs, msg) {
    var m = String(msg || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 .,\/-]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 60);
    return 'SPD*1.0*ACC:' + iban + '*AM:' + Number(amount || 0).toFixed(2) + '*CC:CZK*X-VS:' + vs + (m ? '*MSG:' + m : '');
  };
  // Návrh smlouvy. Skládá se z nabídky a údajů v Nastavení; před ostrým použitím ho má vidět právník.
  P.contract = function (ev, priv, settings, offer) {
    var is = (settings && settings.issuer) || {}, c = (priv && priv.contact) || {}, dd = (settings && settings.delivery_days) || 14;
    var L = [];
    L.push('SMLOUVA O FOTOGRAFICKÝCH A KAMERAMANSKÝCH SLUŽBÁCH NA MATURITNÍM PLESE');
    L.push('Číslo zakázky: ' + (ev.code || '') + ' · variabilní symbol ' + P.vs(ev));
    L.push('');
    L.push('1. Smluvní strany');
    L.push('Dodavatel: ' + (is.name || 'pop!tchy') + (is.ico ? ', IČO ' + is.ico : '') + (is.address ? ', ' + is.address : '') + '. Dodavatel není plátce DPH.');
    L.push('Objednatel: třída ' + ev.title + (ev.school ? ', ' + ev.school : '') + ', kterou zastupuje ' + (c.name || 'zástupce plesového výboru') + (c.mail ? ', ' + c.mail : '') + (c.phone ? ', ' + c.phone : '') + '.');
    L.push('');
    L.push('2. Co dodáme');
    (offer.lines || []).forEach(function (l) { L.push('- ' + l.label + ': ' + U.kc(l.sum)); });
    L.push('Na ples přijedou dva fotografové a dva kameramani.');
    L.push('');
    L.push('3. Kdy a kde');
    L.push('Ples se koná ' + U.date(ev.date, true) + (ev.venue ? ', místo: ' + ev.venue : '') + '. Počítáme s ' + (offer.students || ev.students || 0) + ' maturanty.');
    L.push('');
    L.push('4. Cena a platby');
    L.push('Celková cena je ' + U.kc(offer.total) + '. Záloha ' + U.kc(offer.deposit) + ' je splatná do 7 dnů od podpisu, doplatek ' + U.kc(offer.rest) + ' do 14 dnů po plese. Platí se převodem na účet dodavatele' + (is.account ? ' ' + is.account : '') + ' s variabilním symbolem ' + P.vs(ev) + '.');
    L.push('Když se konečný počet maturantů změní o víc než 10 %, cena se přepočítá podle ceníku z nabídky.');
    L.push('');
    L.push('5. Dodání');
    L.push('Fotky a video předáme online v portálu do ' + dd + ' dnů od plesu. Objednatel dodá podklady (program, písničku na nástup, přání na záběry) nejpozději 30 dnů před plesem.');
    L.push('');
    L.push('6. Zrušení');
    L.push('Zrušení víc než 60 dnů před plesem: záloha se vrací celá. Zrušení 60 až 14 dnů před plesem: záloha propadá. Zrušení méně než 14 dnů před plesem: objednatel hradí 50 % ceny. Když ples zruší škola nebo úřad, najdeme náhradní termín bez poplatku.');
    L.push('Když dodavatel nemůže přijet z vážných důvodů, zajistí rovnocennou náhradu, nebo vrátí vše zaplacené.');
    L.push('');
    L.push('7. Záznamy a osobní údaje');
    L.push('Fotky a video slouží třídě pro soukromé užití. Ukázky použije dodavatel pro vlastní prezentaci jen se souhlasem třídy, který jde kdykoli odvolat. Osobní údaje zpracovává dodavatel jen kvůli plnění této smlouvy.');
    L.push('');
    L.push('8. Závěr');
    L.push('Smlouva se uzavírá elektronicky v portálu pop!tchy. Podpisem zástupce třídy potvrzuje, že je zletilý a že jedná za třídu. K podpisu se ukládá jméno, čas a otisk tohoto textu.');
    return L.join('\n');
  };

  window.PSEED = function () {
    var now = new Date().toISOString(), t = U.today();
    function u(id, email) { return { id: id, email: email }; }
    var users = { admin: u('admin', 'filip@ukazka.popitchy'), patrik: u('patrik', 'patrik@ukazka.popitchy'), tomas: u('tomas', 'tomas@ukazka.popitchy'), klara: u('klara', 'klara@ukazka.popitchy'), eva: u('eva', 'eva@ukazka.popitchy'), jan: u('jan', 'jan@ukazka.popitchy'), dj: u('dj', 'dj@ukazka.popitchy'), anna: u('anna', 'anna@ukazka.popitchy'), jakub: u('jakub', 'jakub@ukazka.popitchy') };
    function prof(id, name, role, skill) { return { id: id, email: users[id].email, name: name, phone: '', role: role, skill: skill || '', active: true, created_at: now }; }
    function ev(id, title, school, venue, days, students, guests, stage, det) { return { id: id, code: 'P-UKAZ-' + id.toUpperCase().slice(0, 4), title: title, school: school, venue: venue, date: days == null ? null : U.addDays(t, days), guests: guests, students: students, stage: stage, hold_until: stage === 'inquiry' || stage === 'offer' ? U.addDays(t, 5) : null, details: det || { sluzby: { base: 'both', addons: [], partners: [] } }, created_at: now, updated_at: now, deleted_at: null }; }
    var events = [
      ev('e1', '4.B', 'Gymnázium (ukázka)', 'KD Semilasso', 61, 55, 420, 'deposit', { sluzby: { base: 'both', addons: ['expres'], partners: ['dj'] }, vecer: { doors: '18:30', entry: '20:15', theme: 'Velký Gatsby' }, hudba: { entrySong: '' }, misto: {}, zabery: { shots: ['nastup', 'serpy'] } }),
      ev('e2', 'Oktáva', 'Gymnázium C (ukázka)', 'Bobycentrum', 68, 62, 500, 'signed'),
      ev('e3', '4.A', 'SPŠ (ukázka)', 'Hotel International', 75, 48, 380, 'offer'),
      ev('e4', '4.C', 'Obchodní akademie (ukázka)', 'KD Rubín', 61, 51, 400, 'inquiry'),
      ev('e5', '4.D', 'Gymnázium J (ukázka)', 'Dělnický dům', -9, 58, 450, 'done')
    ];
    function priv(id, name, total) { var e = events.filter(function (x) { return x.id === id; })[0]; return { event_id: id, contact: { name: name, mail: name.toLowerCase().split(' ')[0] + '@ukazka.popitchy', phone: '+420 600 000 000' }, price: P.price(e.students, e.details), note: '', source: 'web' }; }
    function m(ev, user, kind, label, job, status, fee) { return { id: U.uid(), event_id: ev, user_id: user, kind: kind, label: label, job: job || '', status: status || 'active', fee: fee || 0, paid_at: null, created_at: now }; }
    var db = {
      v: 1, me: null, users: users,
      profiles: [prof('admin', 'Filip Růžička', 'admin', 'Hlavní kameraman'), prof('patrik', 'Patrik', 'crew', 'Fotograf'), prof('tomas', 'Tomáš', 'crew', 'Kameraman'), prof('klara', 'Klára', 'crew', 'Fotografka'), prof('dj', 'DJ Marek', 'partner', 'DJ, zvuk a světla'), prof('anna', 'Anna', 'none'), prof('jakub', 'Jakub', 'none')],
      invites: [], settings: [{ id: 1, capacity: 2, hold_days: 7, lead_days: 14, delivery_days: 14, issuer: { name: 'pop!tchy (ukázka)', ico: '00000000', address: 'Brno', account: '2000145399/0800', mail: 'produkce@ukazka.popitchy', phone: '' } }],
      events: events,
      event_private: [priv('e1', 'Anna Nováková'), priv('e2', 'Petr Svoboda'), priv('e3', 'Eva Malá'), priv('e4', 'Tereza Dvořáková'), priv('e5', 'Jan Černý')],
      members: [
        m('e1', 'anna', 'committee', 'Anna'), m('e3', 'eva', 'committee', 'Eva Malá'), m('e5', 'jan', 'committee', 'Jan Černý'), m('e1', 'jakub', 'student', 'Jakub'),
        m('e1', 'patrik', 'crew', 'Patrik', 'Hlavní fotograf', 'accepted', 6000), m('e1', 'tomas', 'crew', 'Tomáš', 'Druhá kamera', 'offered', 6000), m('e1', 'dj', 'partner', 'DJ Marek', 'DJ, zvuk a světla', 'offered', 0),
        m('e5', 'patrik', 'crew', 'Patrik', 'Hlavní fotograf', 'accepted', 6000), m('e5', 'klara', 'crew', 'Klára', 'Druhý fotograf', 'accepted', 5000)
      ],
      codes: [{ event_id: 'e1', kind: 'committee', code: 'V-UKAZ-KA4B' }, { event_id: 'e1', kind: 'student', code: 'S-UKAZ-KA4B' }],
      tasks: [], messages: [
        { id: U.uid(), event_id: 'e1', channel: 'class', author: 'admin', author_name: 'Filip (pop!tchy)', body: 'Ahoj, vítejte v portálu. Tady spolu vyřešíme všechno kolem plesu.', created_at: now },
        { id: U.uid(), event_id: 'e1', channel: 'crew', author: 'admin', author_name: 'Filip (pop!tchy)', body: 'Sraz na místě v 17:30, nástup je ve 20:15.', created_at: now }
      ],
      deliveries: [], payments: [], blocks: [], audit: [],
      reviews: [{ id: U.uid(), event_id: 'e5', user_id: 'jan', stars: 5, body: 'Fotky do týdne a video, u kterého brečela i třídní. Všechno jsme řešili v portálu, žádné nahánění.', author: 'Jan, výbor 4.D', publish: true, created_at: now }],
      docs: [{ id: U.uid(), event_id: 'e1', title: 'Harmonogram večera', url: 'https://example.com/harmonogram', audience: 'all', note: 'Poslední verze od výboru', created_at: now, deleted_at: null }, { id: U.uid(), event_id: 'e1', title: 'Plánek sálu a místa pro techniku', url: 'https://example.com/planek', audience: 'crew', note: '', created_at: now, deleted_at: null }],
      costs: [['e1', 'Doprava Brno a zpět', 600, 'travel'], ['e5', 'Doprava', 900, 'travel'], ['e5', 'Půjčení druhého světla', 1200, 'gear'], [null, 'Úložiště na fotky a videa (rok)', 2400, 'other']].map(function (r) { return { id: U.uid(), event_id: r[0], label: r[1], amount: r[2], kind: r[3], paid_on: null, created_at: now, deleted_at: null }; }),
      todos: [['Zavolat do KD Semilasso kvůli příjezdu', 'task', 2, 0, 1], ['Koupit náhradní baterie do blesků', 'task', 1, 1, 3], ['Poslat Patrikovi ukázku barev fotek', 'remind', 1, 2, null], ['Nápad: fotostěna s neonem pop!tchy', 'idea', 0, 3, null], ['Zálohovat disky po víkendu', 'task', 1, 4, 6]].map(function (r) { return { id: U.uid(), user_id: 'admin', title: r[0], note: '', kind: r[1], prio: r[2], done: false, due: r[4] === null ? null : U.addDays(t, r[4]), sort: r[3], created_at: now, deleted_at: null }; })
    };
    db.members.forEach(function (x) { if (x.event_id === 'e5' && x.user_id === 'patrik') x.paid_at = t; });
    db.profiles.push(prof('eva', 'Eva Malá', 'none')); db.profiles.push(prof('jan', 'Jan Černý', 'none'));
    // ukázkové nabídky a smlouvy: 4.A čeká na odpověď třídy, potvrzené plesy mají podepsáno
    db.event_private.forEach(function (p) { var e = events.filter(function (y) { return y.id === p.event_id; })[0]; p.deal = {}; if (e.stage === 'inquiry') return; var pr = P.price(e.students, e.details), o = { sent_at: now, valid_until: e.hold_until || U.addDays(t, 7), lines: pr.lines.map(function (l) { return { label: l.label, sum: l.sum }; }), total: pr.total, deposit: pr.deposit, rest: pr.rest, students: e.students, note: '' };
      p.deal = { offer: o, contract: { text: P.contract(e, p, db.settings[0], o), made_at: now } };
      if (P.FIRM.indexOf(e.stage) >= 0) { o.reply = 'accepted'; o.reply_at = now; o.reply_by = p.contact.name; p.deal.contract.signed_at = now; p.deal.contract.signed_by = p.contact.name; p.deal.contract.signed_hash = 'ukázka'; } });
    // ukázková historie, ať je na přehledu vidět dlaždice Poslední změny
    db.audit = [['payments', 'UPDATE', { label: 'Záloha 30 % · 4.B' }, 2], ['events', 'UPDATE', { title: '4.B', stage: 'deposit' }, 3], ['messages', 'INSERT', { body: 'Sraz na místě v 17:30, nástup je ve 20:15.' }, 5], ['members', 'INSERT', { name: 'Tomáš, fotograf' }, 26], ['tasks', 'UPDATE', { title: 'Vytvořit kódy třídy a poslat je výboru' }, 30], ['events', 'INSERT', { title: '4.C' }, 49]].map(function (r, i) { return { id: 6 - i, at: new Date(Date.now() - r[3] * 3600000).toISOString(), actor: 'admin', tbl: r[0], row_id: '', op: r[1], old: null, new: r[2] }; });
    // automatické úkoly, platby a výstupy podle fáze (stejná logika jako v ostrém režimu)
    events.forEach(function (e) {
      var pl = P.plan(e, null, db.settings[0]);
      pl.tasks.forEach(function (x) { db.tasks.push(Object.assign({ id: U.uid(), done: false, done_by: '', done_at: null, created_at: now }, x)); });
      pl.payments.forEach(function (x) { db.payments.push(Object.assign({ id: U.uid() }, x)); });
      pl.deliveries.forEach(function (x) { db.deliveries.push(Object.assign({ id: U.uid(), url: '', status: 'waiting', note: '', submitted_by: '', updated_at: now }, x)); });
    });
    db.payments.forEach(function (p) { if (p.auto_key === 'deposit' && (p.event_id === 'e1' || p.event_id === 'e5')) p.paid_at = t; });
    db.tasks.forEach(function (x) { var e = events.filter(function (y) { return y.id === x.event_id; })[0]; if ((P.DONE_BY[e.stage] || []).indexOf(x.auto_key) >= 0 || (x.event_id === 'e5' && x.due && x.due < t) || (x.event_id === 'e1' && x.auto_key === 'a-codes')) { x.done = true; x.done_by = 'automaticky'; } });
    // ukázka naléhavosti: jeden úkol po termínu, jeden na dnes
    db.tasks.forEach(function (x) { if (x.event_id === 'e2' && x.auto_key === 'a-crew') x.due = U.addDays(t, -2); if (x.event_id === 'e3' && x.auto_key === 'a-remind') x.due = t; });
    return db;
  };
})();
